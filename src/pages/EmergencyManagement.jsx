import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import PageFrame, { PagePanel } from '../components/PageFrame.jsx'
import { useTrafficSimulation } from './TrafficSimulator.jsx'
import { useCity } from '../contexts/CityContext.jsx'
import { findConnectedRoute } from '../data/trafficRouting.js'

export default function EmergencyManagement() {
  const { city } = useCity()
  const [incidentsByCity, setIncidentsByCity] = useState({})
  const [filter, setFilter] = useState('All')
  const { state: simulation, dispatch } = useTrafficSimulation()
  const incidents = incidentsByCity[city.id] ?? city.incidents
  const filteredIncidents = incidents.filter((incident) => filter === 'All' || incident.severity === filter)
  const ambulanceBusy = Boolean(simulation.emergencyDirection || (simulation.ambulanceJourney && !simulation.ambulanceJourney.completed))

  function updateDriver(driverId, updates) {
    dispatch({ type: 'UPDATE_DRIVER', driverId, updates })
  }

  function dispatchUnit(id) {
    setIncidentsByCity((current) => ({
      ...current,
      [city.id]: (current[city.id] ?? city.incidents).map((incident) => incident.id === id ? { ...incident, state: incident.state === 'Dispatched' ? 'Responding' : 'Dispatched' } : incident),
    }))
  }

  return (
    <PageFrame eyebrow="EMERGENCY RESPONSE / SIMULATION" title="Emergency Management" description={`Practice response coordination with fictional ${city.name} incidents and shared ambulance signal priority.`}>
      <section className="workspace-grid three">
        <div className="workspace-stat"><span>Demo response cases</span><strong>{incidents.length.toString().padStart(2, '0')}</strong><small>Sample scenarios · {city.name}</small></div>
        <div className="workspace-stat"><span>Sample dispatch time</span><strong>04:32</strong><small>Illustrative response metric</small></div>
        <div className="workspace-stat"><span>Demo units available</span><strong>12</strong><small>Police, fire & medical</small></div>
      </section>
      <PagePanel className="emergency-response-panel" eyebrow="SHARED SIGNAL SIMULATION" title="Ambulance priority control">
        <div className="emergency-simulation-status">
          <span className={`sim-status-pill${simulation.simulationRunning ? ' sim-status-running' : ''}`}><span />{simulation.simulationRunning ? 'SIMULATION RUNNING' : 'SIMULATION PAUSED'}</span>
          <strong>{simulation.activeDirection} approach · {simulation.signalPhase} · {simulation.remainingTime}s{simulation.signalPhase === 'all-red' ? ' clearance' : ''}</strong>
        </div>
        <div className="ambulance-route-config">
          <label>SIMULATED DESTINATION
            <select value={simulation.ambulanceDestination} disabled={ambulanceBusy} onChange={(event) => dispatch({ type: 'SET_AMBULANCE_CONFIG', destinationNode: event.target.value })}>
              {city.intersectionIds.filter((id) => id !== 'B').map((id) => <option key={id} value={id}>{id} · {city.intersections[id].name}</option>)}
            </select>
          </label>
          <label>SIMULATED SPEED <strong>{simulation.ambulanceSpeedKph} km/h</strong>
            <input type="range" min="20" max="80" step="5" value={simulation.ambulanceSpeedKph} disabled={ambulanceBusy} onChange={(event) => dispatch({ type: 'SET_AMBULANCE_CONFIG', speedKph: Number(event.target.value) })} />
          </label>
        </div>
        <div className="emergency-priority-actions">
          {['North', 'East', 'South', 'West'].map((direction) => <button className={`workspace-action${simulation.emergencyDirection === direction ? ' selected-priority' : ''}`} disabled={ambulanceBusy} key={direction} onClick={() => dispatch({ type: 'REQUEST_AMBULANCE', direction })}><span>✚</span> Ambulance from {direction}</button>)}
          {ambulanceBusy && <span className="emergency-priority-state">{simulation.ambulancePending ? `Priority waiting from ${simulation.emergencyDirection}` : simulation.ambulanceGranted ? `Protected signal · ${simulation.emergencyDirection}` : `Ambulance en route to ${city.intersections[simulation.ambulanceJourney.destinationNode].name}`}</span>}
        </div>
        <p className="emergency-simulation-note">Signal phase, countdown and ambulance requests stay synchronized with the Traffic Signal Simulator. All incident records are simulated examples.</p>
        {simulation.ambulanceJourney && !simulation.ambulanceJourney.completed && <div className="ambulance-journey-summary" aria-live="polite">
          <span><small>ROUTE</small><strong>{simulation.ambulanceJourney.routeNodes.join(' → ')}</strong></span>
          <span><small>PROGRESS</small><strong>{simulation.ambulanceJourney.progressKm.toFixed(2)} / {simulation.ambulanceJourney.totalDistanceKm.toFixed(1)} km</strong></span>
          <span><small>SIMULATED SPEED</small><strong>{simulation.ambulanceJourney.speedKph} km/h</strong></span>
        </div>}
      </PagePanel>
      <PagePanel eyebrow="PROXIMITY ALERT DEMONSTRATION" title="Simulated nearby drivers">
        <p className="driver-simulator-intro">Configure fictional driver locations on the connected road network. Alerts match only the ambulance road or a shared planned-route segment. All distances are simulated, not live GPS data.</p>
        <div className="simulated-driver-list">
          {simulation.drivers.map((driver) => {
            const plan = findConnectedRoute(driver.origin, driver.destination, simulation, city)
            const roadName = city.roadSegments.find((edge) => edge.id === driver.roadId)?.name ?? driver.roadId
            const alert = simulation.proximityAlerts[driver.id]
            return <article className={`simulated-driver-card${alert?.active ? ' driver-alert-active' : ''}`} key={driver.id}>
              <div className="simulated-driver-heading">
                <div><strong>{driver.name}</strong><small>{roadName} · {driver.positionPercent}% along road</small></div>
                <button type="button" className={`driver-enable-toggle${driver.enabled ? ' enabled' : ''}`} aria-pressed={driver.enabled} onClick={() => updateDriver(driver.id, { enabled: !driver.enabled })}>{driver.enabled ? 'MONITORING' : 'PAUSED'}</button>
              </div>
              <div className="driver-config-grid">
                <label>Current road
                  <select value={driver.roadId} onChange={(event) => updateDriver(driver.id, { roadId: event.target.value, positionPercent: 50 })}>
                    {city.roadSegments.map((road) => <option key={road.id} value={road.id}>{road.id} · {road.name}</option>)}
                  </select>
                </label>
                <label>Planned from
                  <select value={driver.origin} onChange={(event) => updateDriver(driver.id, { origin: event.target.value })}>
                    {city.intersectionIds.map((id) => <option key={id} value={id}>{id} · {city.intersections[id].name}</option>)}
                  </select>
                </label>
                <label>Planned destination
                  <select value={driver.destination} onChange={(event) => updateDriver(driver.id, { destination: event.target.value })}>
                    {city.intersectionIds.map((id) => <option key={id} value={id}>{id} · {city.intersections[id].name}</option>)}
                  </select>
                </label>
                <label>Maximum alert range
                  <select value={driver.notificationRadiusKm} onChange={(event) => updateDriver(driver.id, { notificationRadiusKm: Number(event.target.value) })}>
                    {[1, 2, 3].map((radius) => <option key={radius} value={radius}>{radius} km</option>)}
                  </select>
                </label>
              </div>
              <label className="driver-position-range">Location on current road <strong>{driver.positionPercent}%</strong>
                <input type="range" min="0" max="100" step="5" value={driver.positionPercent} onChange={(event) => updateDriver(driver.id, { positionPercent: Number(event.target.value) })} />
              </label>
              <div className="driver-route-summary">
                <span>PLANNED ROUTE</span><strong>{plan ? `${plan.nodes.join(' → ')} · ${plan.distanceKm.toFixed(1)} km` : 'No open connected route'}</strong>
                {alert?.active && <b className={`proximity-severity severity-${alert.severity}`}>{alert.severity === 'immediate' ? 'IMMEDIATE ·' : alert.severity === 'approaching' ? 'APPROACHING ·' : 'EARLY ADVISORY ·'} {Math.round(alert.distanceKm * 1000)} m · {alert.etaSeconds}s ETA</b>}
              </div>
            </article>
          })}
        </div>
        <div className="proximity-threshold-note"><span>DEFAULT ALERT TIERS</span><strong>1 km · Early advisory</strong><strong>500 m · Approaching warning</strong><strong>200 m · Immediate warning</strong></div>
      </PagePanel>
      <PagePanel eyebrow="SIMULATED RESPONSE QUEUE" title="Incident drills" action={<div className="workspace-segmented">{['All', 'Critical', 'Warning'].map((item) => <button className={filter === item ? 'selected' : ''} key={item} onClick={() => setFilter(item)}>{item}</button>)}</div>}>
        <div className="workspace-list">{filteredIncidents.length ? filteredIncidents.map((incident) => <div className="workspace-list-row" key={incident.id}><span className={`workspace-row-icon ${incident.severity === 'Critical' ? 'urgent' : 'warning'}`}><Icon name={incident.icon} size={16} /></span><span className="workspace-row-copy"><strong>{incident.title} <span className={`severity-tag ${incident.severity.toLowerCase()}`}>{incident.severity}</span><span className="severity-tag">SIMULATED</span></strong><small>{incident.location} · {incident.time}</small></span><button className="workspace-action" onClick={() => dispatchUnit(incident.id)}>{incident.state === 'Dispatched' ? 'Unit dispatched' : 'Dispatch unit'}<Icon name="arrow" size={13} /></button></div>) : <div className="workspace-empty">No incidents match this filter.</div>}</div>
      </PagePanel>
      <PagePanel eyebrow="SAMPLE FIELD OPERATIONS" title="Available response teams">
        <div className="workspace-list">
          {city.responseUnits.map(([name, location, eta]) => <div className="workspace-list-row" key={name}><span className="workspace-row-icon"><Icon name="route" size={16} /></span><span className="workspace-row-copy"><strong>{name}</strong><small>{location}</small></span><span className="workspace-row-control"><i className="tiny-dot dot-green" /> Demo available</span><span className="workspace-row-meta">ETA {eta}</span></div>)}
        </div>
      </PagePanel>
    </PageFrame>
  )
}
