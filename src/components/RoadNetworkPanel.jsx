import { useMemo, useState } from 'react'
import { useCity } from '../contexts/CityContext.jsx'
import { findConnectedRoutes, roadDirectionId, summarizeRoadNetwork } from '../data/roadNetworkSimulation.js'
import { useTrafficSimulation } from '../pages/TrafficSimulator.jsx'
import './RoadNetworkPanel.css'

const FILTERS = ['All roads', 'Open roads', 'Closed roads', 'Congested roads', 'Accident-affected', 'Waterlogged']
const SCENARIOS = [
  ['normal', 'Normal traffic'],
  ['morning-rush', 'Morning rush hour'],
  ['evening-rush', 'Evening rush hour'],
  ['major-accident', 'Major road accident'],
  ['single-closure', 'Single road closure'],
  ['multiple-closures', 'Multiple road closures'],
  ['heavy-rainfall', 'Heavy rainfall'],
  ['waterlogging', 'Waterlogging'],
  ['festival-congestion', 'Festival congestion'],
  ['ambulance-emergency', 'Ambulance emergency'],
]
const CLOSURE_REASONS = [
  'Road accident',
  'Construction work',
  'Waterlogging',
  'Maintenance',
  'Public event',
  'Emergency situation',
  'Other',
]

function roadMatchesFilter(road, filter) {
  if (filter === 'Open roads') return road.available
  if (filter === 'Closed roads') return road.closed || !road.available
  if (filter === 'Congested roads') return road.density >= 61
  if (filter === 'Accident-affected') return road.accident
  if (filter === 'Waterlogged') return road.waterlogging
  return true
}

function trafficClass(density, closed) {
  if (closed) return 'road-density-closed'
  if (density <= 30) return 'road-density-low'
  if (density <= 60) return 'road-density-moderate'
  if (density <= 80) return 'road-density-high'
  return 'road-density-severe'
}

export default function RoadNetworkPanel({ selectedRoadId, onSelectRoad }) {
  const { state, dispatch } = useTrafficSimulation()
  const { city } = useCity()
  const [filter, setFilter] = useState('All roads')
  const [sort, setSort] = useState({ key: 'density', descending: true })
  const [reason, setReason] = useState('Construction work')
  const [closureMode, setClosureMode] = useState('temporary')
  const [durationMinutes, setDurationMinutes] = useState(5)
  const [directionSelection, setDirectionSelection] = useState('')
  const selectedRoad = state.roadNetwork.find((road) => road.id === selectedRoadId) ?? state.roadNetwork[0]
  const directions = selectedRoad
    ? [roadDirectionId(selectedRoad.from, selectedRoad.to), roadDirectionId(selectedRoad.to, selectedRoad.from)]
    : []
  const direction = directions.includes(directionSelection) ? directionSelection : directions[0]
  const [directionFrom, directionTo] = (direction ?? '').split('>')
  const selectedDirectionClosed = Boolean(selectedRoad?.closedDirections.includes(direction))
  const directionCapacityValue = selectedRoad?.directions?.[direction]?.capacity ?? 0
  const directionBlocked = Boolean(selectedRoad?.blockedLanesByDirection?.[direction])
  const routeOptions = selectedRoad
    ? findConnectedRoutes(selectedRoad.from, selectedRoad.to, state, city, 3)
      .filter((route) => !route.edges.some((edge) => edge.id === selectedRoad.id))
    : []
  const networkSummary = summarizeRoadNetwork(state.roadNetwork)
  const tableRows = useMemo(() => {
    const rows = state.roadNetwork.filter((road) => roadMatchesFilter(road, filter))
    return rows.sort((left, right) => {
      const a = left[sort.key]
      const b = right[sort.key]
      const comparison = typeof a === 'number' && typeof b === 'number'
        ? a - b
        : String(a ?? '').localeCompare(String(b ?? ''))
      return sort.descending ? -comparison : comparison
    })
  }, [state.roadNetwork, filter, sort])
  const activeAmbulance = Boolean(state.emergencyDirection || (state.ambulanceJourney && !state.ambulanceJourney.completed))
  const analytics = state.roadClosureAnalytics
  const afterMetrics = networkSummary
  const affectedRoadCount = state.roadNetwork.filter((road) =>
    road.closed || road.density >= 61 || road.activeIncidents.length > 0,
  ).length

  function setSortKey(key) {
    setSort((current) => current.key === key
      ? { ...current, descending: !current.descending }
      : { key, descending: key === 'density' })
  }

  function closeSelectedRoad(directionId) {
    dispatch({
      type: 'CLOSE_ROAD',
      roadId: selectedRoad.id,
      reason,
      mode: closureMode,
      durationMinutes: Number(durationMinutes),
      direction: directionId,
    })
  }

  function ambulanceApproach() {
    const adjacentNode = selectedRoad.from === 'B'
      ? selectedRoad.to
      : selectedRoad.to === 'B' ? selectedRoad.from : null
    if (adjacentNode === 'A') return 'West'
    if (adjacentNode === 'C') return 'East'
    if (adjacentNode === 'E') return 'South'
    if (directionFrom === 'A' && directionTo === 'B') return 'West'
    if (directionFrom === 'C' && directionTo === 'B') return 'East'
    if (directionFrom === 'E' && directionTo === 'B') return 'South'
    return 'West'
  }

  return (
    <section className="road-simulation-workspace" aria-label="Connected road traffic simulation">
      <section className="road-simulation-toolbar panel">
        <div className="road-simulation-status">
          <span className={`road-run-indicator${state.simulationRunning ? ' is-running' : ''}`} />
          <span><strong>{state.simulationRunning ? 'ROAD SIMULATION RUNNING' : 'ROAD SIMULATION PAUSED'}</strong><small>Shared clock · {state.timeScale}x · {state.roadVehicles.length} vehicles on the network</small></span>
        </div>
        <div className="road-simulation-actions">
          {state.simulationRunning
            ? <button type="button" className="road-action-button pause" onClick={() => dispatch({ type: 'PAUSE' })}>Pause</button>
            : <button type="button" className="road-action-button primary" onClick={() => dispatch({ type: 'START' })}>Start / Resume</button>}
          <button type="button" className="road-action-button" onClick={() => dispatch({ type: 'RESET' })}>Reset</button>
          <label className="road-speed-control">SPEED
            <select aria-label="Simulation speed" value={state.timeScale} onChange={(event) => dispatch({ type: 'SET_TIME_SCALE', value: Number(event.target.value) })}>
              {[1, 2, 5].map((speed) => <option value={speed} key={speed}>{speed}x</option>)}
            </select>
          </label>
        </div>
      </section>

      <div className="road-scenario-panel panel">
        <div className="road-section-heading"><span><small>ONE-CLICK DEMONSTRATIONS</small><strong>Traffic scenarios</strong></span><span className="road-data-note">Simulated Lucknow data · not live</span></div>
        <div className="road-scenario-list">
          {SCENARIOS.map(([id, label]) => <button type="button" key={id} className={state.roadScenario === id ? 'selected' : ''} onClick={() => dispatch({ type: 'SET_ROAD_SCENARIO', scenario: id })}>{label}</button>)}
        </div>
      </div>

      <div className="road-details-grid">
        <article className="road-info-panel panel">
          <div className="road-section-heading"><span><small>SELECTED ROAD · {selectedRoad.id}</small><strong>{selectedRoad.name}</strong></span><span className={`road-status-badge ${trafficClass(selectedRoad.density, selectedRoad.closed || !selectedRoad.available)}`}>{selectedRoad.status}</span></div>
          <div className="road-connection-line"><span>{selectedRoad.from} · {city.intersections[selectedRoad.from].name}</span><i /> <span>{selectedRoad.to} · {city.intersections[selectedRoad.to].name}</span></div>
          <div className="road-metric-grid">
            <span><small>VEHICLES / CAPACITY</small><strong>{selectedRoad.currentVehicleCount} / {selectedRoad.capacity}</strong></span>
            <span><small>TRAFFIC DENSITY</small><strong className={trafficClass(selectedRoad.density, selectedRoad.closed)}>{selectedRoad.density}%</strong></span>
            <span><small>AVERAGE SPEED</small><strong>{selectedRoad.averageSpeedKph} km/h</strong></span>
            <span><small>TRAVEL TIME</small><strong>{selectedRoad.estimatedTravelTimeMinutes ?? '—'} min</strong></span>
            <span><small>DISTANCE · LANES</small><strong>{selectedRoad.distanceKm.toFixed(1)} km · {selectedRoad.lanes}</strong></span>
            <span><small>DIRECTIONAL FLOW</small><strong>{selectedRoad.directions[roadDirectionId(selectedRoad.from, selectedRoad.to)].vehicleCount} / {selectedRoad.directions[roadDirectionId(selectedRoad.to, selectedRoad.from)].vehicleCount}</strong></span>
          </div>
          <div className="road-active-incidents">
            <small>ACTIVE INCIDENTS</small>
            {selectedRoad.activeIncidents.length
              ? selectedRoad.activeIncidents.map((incident) => <span key={incident}>{incident}</span>)
              : <span className="incident-clear">No active simulated incidents</span>}
            {selectedRoad.closureReason && <span className="incident-closure">{selectedRoad.closureReason} · {selectedRoad.closureMode}</span>}
          </div>
          <div className="road-alternative-routes">
            <strong>AVAILABLE ALTERNATIVE ROUTES</strong>
            {routeOptions.length
              ? routeOptions.map((route) => <span key={route.nodes.join('')}><i />{route.nodes.join(' → ')} · {route.minutes.toFixed(1)} min</span>)
              : <span className="no-alternative">{selectedRoad.closed || !selectedRoad.available ? 'No available route between these intersections.' : 'No lower-cost alternative route is currently available.'}</span>}
          </div>
        </article>

        <article className="road-controls-panel panel">
          <div className="road-section-heading"><span><small>OPERATOR ACTIONS</small><strong>Road controls</strong></span></div>
          <label className="road-control-field">Direction
            <select aria-label="Road direction" value={direction} onChange={(event) => setDirectionSelection(event.target.value)}>
              {directions.map((item) => <option key={item} value={item}>{item.replace('>', ' → ')}</option>)}
            </select>
          </label>
          <div className="road-control-grid">
            <button type="button" onClick={() => dispatch({ type: 'INCREASE_ROAD_TRAFFIC', roadId: selectedRoad.id, from: directionFrom })}>Increase traffic</button>
            <button type="button" onClick={() => dispatch({ type: 'DECREASE_ROAD_TRAFFIC', roadId: selectedRoad.id, from: directionFrom })}>Decrease traffic</button>
            <button type="button" className="danger" onClick={() => closeSelectedRoad()} disabled={selectedRoad.closed}>Close road</button>
            <button type="button" onClick={() => dispatch({ type: 'REOPEN_ROAD', roadId: selectedRoad.id })} disabled={!selectedRoad.closed && !selectedRoad.closedDirections.length}>Reopen road</button>
            <button type="button" disabled={selectedRoad.closed} onClick={() => selectedDirectionClosed
              ? dispatch({ type: 'REOPEN_ROAD', roadId: selectedRoad.id, direction })
              : closeSelectedRoad(direction)}>{selectedDirectionClosed ? 'Reopen direction' : 'Close one direction'}</button>
            <button type="button" onClick={() => dispatch({ type: 'SET_ROAD_LANE_BLOCK', roadId: selectedRoad.id, direction, blocked: !directionBlocked })}>{directionBlocked ? 'Unblock lane' : 'Block individual lane'}</button>
            <button type="button" onClick={() => dispatch({ type: 'SET_ROAD_INCIDENT', roadId: selectedRoad.id, incident: 'accident', enabled: true })}>Simulate accident</button>
            <button type="button" onClick={() => dispatch({ type: 'SET_ROAD_INCIDENT', roadId: selectedRoad.id, incident: 'construction', enabled: true })}>Simulate construction</button>
            <button type="button" onClick={() => dispatch({ type: 'SET_ROAD_INCIDENT', roadId: selectedRoad.id, incident: 'water', enabled: true })}>Simulate waterlogging</button>
            <button type="button" onClick={() => dispatch({ type: 'CLEAR_ROAD_INCIDENT', roadId: selectedRoad.id })}>Clear incident</button>
            <button type="button" onClick={() => dispatch({ type: 'ADD_ROAD_AMBULANCE', roadId: selectedRoad.id, direction: ambulanceApproach() })} disabled={activeAmbulance}>Add ambulance</button>
          </div>
          <div className="road-closure-options">
            <label>Closure reason
              <select value={reason} onChange={(event) => setReason(event.target.value)}>
                {CLOSURE_REASONS.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Duration
              <select value={closureMode} onChange={(event) => setClosureMode(event.target.value)}>
                <option value="temporary">Temporary</option>
                <option value="indefinite">Indefinite</option>
              </select>
            </label>
            {closureMode === 'temporary' && <label>Minutes
              <input type="number" min="1" max="120" value={durationMinutes} onChange={(event) => setDurationMinutes(Math.min(120, Math.max(1, Number(event.target.value) || 1)))} />
            </label>}
          </div>
          <small className="road-control-footnote">Directional capacity: {directionCapacityValue} vehicles · closed roads are excluded from route search.</small>
        </article>
      </div>

      <article className="road-table-panel panel">
        <div className="road-section-heading road-table-heading"><span><small>CONNECTED NETWORK · LIVE SIMULATION</small><strong>Road segment monitor</strong></span>
          <label className="road-filter-control">Filter
            <select aria-label="Filter road segments" value={filter} onChange={(event) => setFilter(event.target.value)}>
              {FILTERS.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
        <div className="road-table-scroll">
          <table className="road-network-table">
            <thead><tr>
              {[
                ['name', 'Road name'], ['from', 'From'], ['to', 'To'], ['currentVehicleCount', 'Vehicles'],
                ['capacity', 'Capacity'], ['density', 'Density'], ['averageSpeedKph', 'Speed'],
                ['estimatedTravelTimeMinutes', 'Travel time'], ['status', 'Status'],
              ].map(([key, label]) => <th key={key}><button type="button" onClick={() => setSortKey(key)}>{label}{sort.key === key ? (sort.descending ? ' ↓' : ' ↑') : ''}</button></th>)}
              <th>Actions</th>
            </tr></thead>
            <tbody>
              {tableRows.map((road) => <tr key={road.id} className={road.id === selectedRoad.id ? 'selected' : ''} onClick={() => onSelectRoad(road.id)}>
                <td><strong>{road.name}</strong><small>{road.id} · {road.distanceKm.toFixed(1)} km</small></td>
                <td>{road.from} · {city.intersections[road.from].name}</td>
                <td>{road.to} · {city.intersections[road.to].name}</td>
                <td>{road.currentVehicleCount}</td>
                <td>{road.capacity}</td>
                <td><span className={`road-density-value ${trafficClass(road.density, road.closed || !road.available)}`}>{road.density}%</span></td>
                <td>{road.averageSpeedKph} km/h</td>
                <td>{road.estimatedTravelTimeMinutes ?? '—'} min</td>
                <td><span className={`road-status-badge ${trafficClass(road.density, road.closed || !road.available)}`}>{road.status}</span></td>
                <td><button type="button" className="road-row-action" onClick={(event) => { event.stopPropagation(); onSelectRoad(road.id); dispatch({ type: road.closed ? 'REOPEN_ROAD' : 'CLOSE_ROAD', roadId: road.id, reason, mode: closureMode, durationMinutes: Number(durationMinutes) }) }}>{road.closed ? 'Reopen' : 'Close'}</button></td>
              </tr>)}
              {!tableRows.length && <tr><td colSpan="10" className="road-table-empty">No roads match this filter.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="road-table-footer">Density = vehicles ÷ capacity × 100 · Directional counts remain separate · {state.completedRoadTrips} simulated trips completed</div>
      </article>

      {analytics && <article className="road-analytics-panel panel">
        <div className="road-section-heading"><span><small>ROAD CLOSURE IMPACT · ACTUAL SIMULATED STATE</small><strong>Before and after comparison</strong></span><span className="road-analytics-id">ROAD {analytics.roadId}</span></div>
        <div className="road-analytics-grid">
          {[
            ['Network traffic density', analytics.before.density, afterMetrics.density, '%'],
            ['Average waiting time', analytics.before.averageWaitingSeconds, afterMetrics.averageWaitingSeconds, ' sec'],
            ['Average vehicle speed', analytics.before.averageSpeedKph, afterMetrics.averageSpeedKph, ' km/h'],
            ['Average travel time', analytics.before.averageTravelMinutes, afterMetrics.averageTravelMinutes, ' min'],
          ].map(([label, before, after, unit]) => <div className="road-analytics-metric" key={label}><small>{label}</small><span><b>{before}{unit}</b><i>→</i><strong>{after}{unit}</strong></span></div>)}
          <div className="road-analytics-metric"><small>Vehicles diverted</small><strong>{analytics.divertedVehicles}</strong></div>
          <div className="road-analytics-metric"><small>Affected roads</small><strong>{affectedRoadCount}</strong></div>
          <div className="road-analytics-metric"><small>Congested intersections</small><strong>{afterMetrics.congestedIntersectionCount}</strong></div>
        </div>
      </article>}
    </section>
  )
}
