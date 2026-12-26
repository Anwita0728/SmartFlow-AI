import { useState } from 'react'
import Icon from './Icon.jsx'
import { useTrafficSimulation } from '../pages/TrafficSimulator.jsx'
import { useCity } from '../contexts/CityContext.jsx'
import { findConnectedRoutes } from '../data/trafficRouting.js'
import './TrafficMapCanvas.css'

const DEFAULT_LAYERS = { traffic: true, incidents: true, weather: true, routes: true }
const DIRECTIONS = ['North', 'East', 'South', 'West']

function signalForNode(id, simulation, intersections) {
  if (id !== 'B') return intersections[id].signal
  return simulation.signalPhase === 'all-red' ? 'red' : simulation.signalPhase
}

function densityForNode(id, simulation, intersections) {
  if (id !== 'B') return intersections[id].density
  const values = Object.values(simulation.densities)
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
}

function vehiclesForNode(id, simulation, intersections) {
  if (id !== 'B') return intersections[id].vehicles
  const simulatorQueue = DIRECTIONS.reduce((sum, direction) => sum + simulation.vehicleQueues[direction].filter((vehicle) => !vehicle.entered).length, 0)
  const roadQueue = simulation.roadVehicles.filter((vehicle) =>
    vehicle.toNode === 'B' && vehicle.waitSeconds > 0,
  ).length
  return simulatorQueue + roadQueue
}

function routePath(route, intersections) {
  return route.nodes.map((node, index) => `${index === 0 ? 'M' : 'L'} ${intersections[node].x} ${intersections[node].y}`).join(' ')
}

function roadTrafficClass(road) {
  if (road.closed || !road.available) return 'closed'
  if (road.density <= 30) return 'light'
  if (road.density <= 60) return 'moderate'
  if (road.density <= 80) return 'heavy'
  return 'severe'
}

function roadVehiclePosition(vehicle, road, intersections) {
  const from = intersections[vehicle.fromNode]
  const to = intersections[vehicle.toNode]
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy) || 1
  const leftX = dy / length
  const leftY = -dx / length
  const laneOffset = vehicle.fromNode === road.from ? 8 : -8
  return {
    x: from.x + dx * vehicle.progress + leftX * laneOffset,
    y: from.y + dy * vehicle.progress + leftY * laneOffset,
    angle: Math.atan2(dy, dx) * (180 / Math.PI),
  }
}

function pointAlongJourney(journey, city, intersections) {
  if (!journey.started) {
    if (journey.originNode && journey.originNode !== 'B') return intersections[journey.originNode]
    return {
      North: { x: 500, y: 110 },
      East: { x: 580, y: 170 },
      South: { x: 500, y: 230 },
      West: { x: 420, y: 170 },
    }[journey.direction] ?? intersections.B
  }
  let remainingKm = journey.progressKm
  for (let index = 0; index < journey.routeEdges.length; index += 1) {
    const edge = city.roadSegments.find((segment) => segment.id === journey.routeEdges[index])
    if (!edge) continue
    if (remainingKm <= edge.distanceKm || index === journey.routeEdges.length - 1) {
      const fraction = Math.min(1, remainingKm / edge.distanceKm)
      const from = intersections[journey.routeNodes[index]]
      const to = intersections[journey.routeNodes[index + 1]]
      return { x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction }
    }
    remainingKm -= edge.distanceKm
  }
  return intersections[journey.destinationNode]
}

function keyActivate(event, callback) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    callback()
  }
}

function IntersectionNode({ id, selected, signal, onSelect, intersection }) {
  const { x, y, name } = intersection
  return (
    <g
      className={`city-intersection-node${selected ? ' node-selected' : ''}`}
      transform={`translate(${x} ${y})`}
      role="button"
      tabIndex="0"
      aria-label={`Intersection ${id}, ${name}, ${signal} signal`}
      aria-pressed={selected}
      onClick={onSelect}
      onKeyDown={(event) => keyActivate(event, onSelect)}
    >
      <circle className="node-hit-area" r="31" />
      <circle className="node-core" r="23" />
      <text className="node-letter" textAnchor="middle" y="6">{id}</text>
      <circle className={`node-signal signal-${signal}`} cx="18" cy="-19" r="6" />
      <text className="node-road-name" textAnchor="middle" y="43">{name}</text>
    </g>
  )
}

function HazardMarker({ className, label, x, y, target, onSelect, children }) {
  return (
    <g
      className={`city-hazard-marker ${className}`}
      transform={`translate(${x} ${y})`}
      role="button"
      tabIndex="0"
      aria-label={label}
      onClick={() => onSelect(target)}
      onKeyDown={(event) => keyActivate(event, () => onSelect(target))}
    >
      <circle className="hazard-hit-area" r="21" />
      {children}
    </g>
  )
}

export default function TrafficMapCanvas({ layers = DEFAULT_LAYERS, selectedRoadId, onSelectRoad }) {
  const { state: simulation } = useTrafficSimulation()
  const { city } = useCity()
  const intersections = city.intersections
  const [selectedNode, setSelectedNode] = useState('B')
  const [start, setStart] = useState('A')
  const [destination, setDestination] = useState('F')
  const [routeIndex, setRouteIndex] = useState(0)
  const [zoom, setZoom] = useState(1)
  const routes = findConnectedRoutes(start, destination, simulation, city)
  const selectedRoute = routes[Math.min(routeIndex, Math.max(routes.length - 1, 0))]
  const node = intersections[selectedNode]
  const density = densityForNode(selectedNode, simulation, intersections)
  const signal = signalForNode(selectedNode, simulation, intersections)
  const vehicleCount = vehiclesForNode(selectedNode, simulation, intersections)
  const expectedGreen = selectedNode === 'B'
    ? 8 + Math.round((simulation.densities[simulation.activeDirection] / 100) * 20)
    : node.green
  const countdown = selectedNode === 'B' ? simulation.remainingTime : node.countdown
  const ambulanceStatus = selectedNode === 'B' && simulation.ambulanceJourney && !simulation.ambulanceJourney.completed
    ? simulation.ambulanceJourney.direction
      ? `En route · ${simulation.ambulanceJourney.direction}`
      : 'En route · no intersection priority'
    : selectedNode === 'B' && simulation.emergencyDirection
      ? `${simulation.ambulancePending ? 'Priority waiting' : simulation.ambulanceGranted ? 'Priority active' : 'Clearing'} · ${simulation.emergencyDirection}`
      : 'Standby'
  const roadById = Object.fromEntries(simulation.roadNetwork.map((road) => [road.id, road]))

  function updateStart(value) {
    setStart(value)
    setRouteIndex(0)
  }

  function updateDestination(value) {
    setDestination(value)
    setRouteIndex(0)
  }

  return (
    <div className="traffic-map-module">
      <div className="city-map-route-toolbar">
        <div className="city-map-source">
          <span className="city-map-live-dot" />
          <span><strong>{city.name.toUpperCase()} ROAD NETWORK</strong><small>Simplified simulation · not to scale</small></span>
        </div>
        <div className="city-map-route-points" aria-label="Route endpoints">
          <label>FROM
            <select value={start} onChange={(event) => updateStart(event.target.value)} aria-label="Route starting intersection">
              {city.intersectionIds.map((id) => <option value={id} key={id}>{id} · {intersections[id].name}</option>)}
            </select>
          </label>
          <Icon name="route" size={15} />
          <label>TO
            <select value={destination} onChange={(event) => updateDestination(event.target.value)} aria-label="Route destination intersection">
              {city.intersectionIds.map((id) => <option value={id} key={id}>{id} · {intersections[id].name}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className={`map-canvas city-network-map${layers.traffic ? '' : ' traffic-muted'}${layers.incidents ? '' : ' incidents-muted'}${layers.weather ? '' : ' weather-muted'}${layers.routes ? '' : ' routes-muted'}`} role="region" aria-label={`Interactive simulated ${city.name} city road network`}>
        <div className="city-map-status"><span className="city-map-live-dot" /> {city.name.toUpperCase()} · 6 INTERSECTIONS <i>SIMULATION</i></div>
        <svg className="city-map-svg" viewBox="0 0 1000 600" role="group" aria-label="Six connected city intersections" style={{ transform: `scale(${zoom})` }}>
          <defs>
            <pattern id="blueprint-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M32 0H0V32" fill="none" stroke="rgba(99,155,198,.075)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect className="city-map-ground" width="1000" height="600" />
          <rect width="1000" height="600" fill="url(#blueprint-grid)" />

          <g className="city-buildings" aria-hidden="true">
            <rect x="62" y="31" width="80" height="88" rx="4" />
            <rect x="218" y="31" width="226" height="88" rx="4" />
            <rect x="557" y="31" width="226" height="88" rx="4" />
            <rect x="858" y="31" width="80" height="88" rx="4" />
            <rect x="62" y="235" width="76" height="132" rx="4" />
            <rect x="220" y="244" width="228" height="126" rx="4" />
            <rect className="city-park" x="558" y="244" width="225" height="126" rx="7" />
            <rect x="860" y="235" width="78" height="132" rx="4" />
            <rect x="62" y="490" width="80" height="79" rx="4" />
            <rect x="218" y="490" width="226" height="79" rx="4" />
            <rect x="557" y="490" width="226" height="79" rx="4" />
            <rect x="858" y="490" width="80" height="79" rx="4" />
            <path className="building-detail" d="M77 49h50M77 64h50M77 79h50M77 94h50M234 50h184M234 68h184M234 86h184M234 104h184M873 49h50M873 64h50M873 79h50M873 94h50M77 509h50M77 526h50M77 543h50M234 509h184M234 526h184M234 543h184M873 509h50M873 526h50M873 543h50" />
            <path className="park-path" d="M576 340 625 263M653 358 705 257M731 352 755 292" />
            <circle className="park-tree" cx="590" cy="276" r="9" /><circle className="park-tree" cx="680" cy="327" r="9" /><circle className="park-tree" cx="749" cy="273" r="9" />
            <text x="247" y="57" className="place-label">{city.hospital.toUpperCase()}</text>
            <text x="247" y="82" className="place-sub-label">HOSPITAL · EMERGENCY ACCESS</text>
            <text x="602" y="285" className="place-label">{city.park.toUpperCase()}</text>
            <text x="602" y="305" className="place-sub-label">GREEN SPACE</text>
            <text x="67" y="224" className="district-label">{city.districts[0]}</text>
            <text x="868" y="224" className="district-label">{city.districts[1]}</text>
            <text x="68" y="480" className="district-label">{city.districts[2]}</text>
            <text x="867" y="480" className="district-label">{city.districts[3]}</text>
          </g>

          <g className="city-roads">
            <path className="street-outline" d="M80 170H920M80 440H920M160 80V530M500 80V530M840 80V530" />
            <path className="street-surface" d="M80 170H920M80 440H920M160 80V530M500 80V530M840 80V530" />
            <path className="lane-marking" d="M80 170H920M80 440H920M160 80V530M500 80V530M840 80V530" />
            <path className="crossing-stripes" d="M136 145v50m12-50v50m12-50v50m12-50v50m12-50v50m288-50v50m12-50v50m12-50v50m12-50v50m12-50v50m288-50v50m12-50v50m12-50v50m12-50v50m12-50v50M136 415v50m12-50v50m12-50v50m12-50v50m12-50v50m288-50v50m12-50v50m12-50v50m12-50v50m12-50v50m288-50v50m12-50v50m12-50v50m12-50v50m12-50v50" />
            {city.roadSegments.map((edge) => {
              const startPoint = intersections[edge.from]
              const endPoint = intersections[edge.to]
              const road = roadById[edge.id] ?? edge
              const trafficClass = roadTrafficClass(road)
              const selected = edge.id === selectedRoadId
              const label = `${road.name}, ${intersections[road.from].name} to ${intersections[road.to].name}, ${road.currentVehicleCount ?? 0} vehicles, ${road.density ?? edge.density}% density, ${road.status ?? 'simulated'}`
              return <g className={`road-segment${selected ? ' road-selected' : ''}${road.closed || !road.available ? ' road-closed' : ''}`} key={edge.id}>
                <path
                  className={`traffic-overlay traffic-${trafficClass}`}
                  d={`M${startPoint.x} ${startPoint.y} L${endPoint.x} ${endPoint.y}`}
                  role="button"
                  tabIndex="0"
                  aria-label={`Select road ${label}`}
                  aria-pressed={selected}
                  onClick={() => onSelectRoad?.(edge.id)}
                  onKeyDown={(event) => keyActivate(event, () => onSelectRoad?.(edge.id))}
                >
                  <title>{`${road.name} · ${road.currentVehicleCount ?? 0}/${road.capacity ?? '—'} vehicles · ${road.density ?? edge.density}% density · ${road.status ?? 'simulated'}`}</title>
                </path>
                {layers.traffic && simulation.roadVehicles
                  .filter((vehicle) => vehicle.roadId === edge.id)
                  .map((vehicle) => {
                    const position = roadVehiclePosition(vehicle, edge, intersections)
                    return <g className={`map-road-vehicle vehicle-${vehicle.type}`} key={vehicle.id} transform={`translate(${position.x} ${position.y}) rotate(${position.angle})`} aria-hidden="true">
                      <rect className="map-road-vehicle-body" x="-6" y="-3.5" width="12" height="7" rx="2" />
                    </g>
                  })}
                {layers.traffic && (road.closed || !road.available
                  ? [0.12, 0.88]
                  : Object.entries(road.directions ?? {}).filter(([, state]) => state.closed)
                    .map(([key]) => key === `${edge.from}>${edge.to}` ? 0.12 : 0.88)
                ).map((progress) => {
                  const x = startPoint.x + (endPoint.x - startPoint.x) * progress
                  const y = startPoint.y + (endPoint.y - startPoint.y) * progress
                  const angle = Math.atan2(endPoint.y - startPoint.y, endPoint.x - startPoint.x) * (180 / Math.PI)
                  return <g className="road-barricade" key={progress} transform={`translate(${x} ${y}) rotate(${angle})`} aria-label={`Barricade on ${road.name}`}>
                    <rect x="-12" y="-4" width="24" height="8" rx="1" />
                    <path d="M-8-4v8m8-8v8m8-8v8" />
                  </g>
                })}
              </g>
            })}
          </g>

          <g className="road-name-labels" aria-hidden="true">
            {city.roadSegments.map((edge) => {
              const labelWidth = Math.max(88, Math.min(164, edge.name.length * 5.2 + 16))
              return <g transform={`translate(${edge.x} ${edge.y})${edge.rotate ? ` rotate(${edge.rotate})` : ''}`} key={edge.id}>
                <rect width={labelWidth} height="18" rx="5" />
                <text x="8" y="12">{edge.name.toUpperCase()}</text>
              </g>
            })}
          </g>

          {layers.routes && routes.map((route, index) => index !== routeIndex && (
            <path className="recommended-route route-alternative" d={routePath(route, intersections)} key={route.nodes.join('')} />
          ))}
          {layers.routes && selectedRoute && <path className="recommended-route route-primary" d={routePath(selectedRoute, intersections)} />}
          {simulation.ambulanceJourney && !simulation.ambulanceJourney.completed && <>
            <path className="emergency-route-highlight" d={routePath({ nodes: simulation.ambulanceJourney.routeNodes }, intersections)} />
            <path className="emergency-route-progress" d={routePath({ nodes: simulation.ambulanceJourney.routeNodes }, intersections)} pathLength="1" style={{ '--route-progress': Math.min(1, simulation.ambulanceJourney.progressKm / simulation.ambulanceJourney.totalDistanceKm) }} />
          </>}

          {layers.routes && <>
            <g className="route-endpoint route-start" transform={`translate(${intersections[start].x} ${intersections[start].y + 58})`} aria-label={`Route starts at intersection ${start}`}>
              <circle r="9" /><text textAnchor="middle" y="3">{start}</text><text className="endpoint-word" textAnchor="middle" y="22">START</text>
            </g>
            <g className="route-endpoint route-destination" transform={`translate(${intersections[destination].x} ${intersections[destination].y + 58})`} aria-label={`Route destination intersection ${destination}`}>
              <circle r="9" /><text textAnchor="middle" y="3">{destination}</text><text className="endpoint-word" textAnchor="middle" y="22">DEST</text>
            </g>
          </>}

          {city.hazards.map((hazard) => {
            if (hazard.type === 'weather' && !layers.weather) return null
            if (hazard.type !== 'weather' && !layers.incidents) return null
            const className = `hazard-${hazard.type}`
            return <HazardMarker className={className} label={hazard.label} x={hazard.x} y={hazard.y} target={hazard.target} onSelect={setSelectedNode} key={hazard.id}>
              {hazard.type === 'accident' && <><circle r="14" /><path d="M0-7 7 7H-7Z" /><path d="M0-3v5m0 2v.1" /></>}
              {hazard.type === 'water' && <><circle r="14" /><path d="M0-8C-3-3-6 0-6 4a6 6 0 0 0 12 0c0-4-3-7-6-12Z" /></>}
              {hazard.type === 'closure' && <><rect x="-13" y="-12" width="26" height="24" rx="5" /><path d="m-6-5 12 10m0-10L-6 5" /><text textAnchor="middle" y="25">SIM CLOSE</text></>}
              {hazard.type === 'weather' && <><circle r="14" /><path d="M-7 2a4 4 0 0 1 4-4 5 5 0 0 1 9 2 3 3 0 0 1 1 6h-12a3 3 0 0 1-2-4Z" /><path d="m-3 9-1 3m6-3-1 3" /></>}
            </HazardMarker>
          })}

          {simulation.ambulanceJourney && !simulation.ambulanceJourney.completed
            ? (() => {
              const position = pointAlongJourney(simulation.ambulanceJourney, city, intersections)
              return <g className="map-ambulance map-ambulance-active" transform={`translate(${position.x - 18} ${position.y - 11})`} aria-label={`Simulated ambulance on route to ${intersections[simulation.ambulanceJourney.destinationNode].name}`}>
                <title>{`${simulation.ambulanceJourney.speedKph} km/h · ${simulation.ambulanceJourney.progressKm.toFixed(2)} of ${simulation.ambulanceJourney.totalDistanceKm.toFixed(1)} km`}</title>
                <rect width="36" height="21" rx="5" /><path className="ambulance-cross" d="M11 6v9m-4.5-4.5h9" /><text x="21" y="14">EMS</text>
              </g>
            })()
            : simulation.emergencyDirection
            ? <g className={`map-ambulance map-ambulance-active`} transform={`translate(${simulation.emergencyDirection === 'North' ? 500 : simulation.emergencyDirection === 'South' ? 500 : simulation.emergencyDirection === 'East' ? 580 : 420} ${simulation.emergencyDirection === 'North' ? 110 : simulation.emergencyDirection === 'South' ? 230 : 170})`} aria-label={`Ambulance priority ${simulation.emergencyDirection}`}>
                <rect width="36" height="21" rx="5" /><path className="ambulance-cross" d="M11 6v9m-4.5-4.5h9" /><text x="21" y="14">EMS</text>
              </g>
            : <g className="map-ambulance map-ambulance-standby" transform="translate(690 430)" aria-label="Ambulance unit 04 on standby">
                <rect width="36" height="21" rx="5" /><path className="ambulance-cross" d="M11 6v9m-4.5-4.5h9" /><text x="21" y="14">EMS</text>
              </g>}

          {simulation.drivers.filter((driver) => driver.enabled).map((driver, index) => {
            const edge = city.roadSegments.find((segment) => segment.id === driver.roadId)
            if (!edge) return null
            const from = intersections[edge.from]
            const to = intersections[edge.to]
            const fraction = driver.positionPercent / 100
            const x = from.x + (to.x - from.x) * fraction
            const y = from.y + (to.y - from.y) * fraction
            return <g className={`map-driver-marker${simulation.proximityAlerts[driver.id]?.active ? ' map-driver-alert' : ''}`} transform={`translate(${x} ${y})`} key={driver.id} aria-label={`Simulated driver ${driver.name} on ${edge.name}`}>
              <title>{`${driver.name} · simulated driver location`}</title>
              <circle r="9" /><text textAnchor="middle" y="3">{`D${index + 1}`}</text>
            </g>
          })}

          {city.intersectionIds.map((id) => (
            <IntersectionNode id={id} key={id} intersection={intersections[id]} selected={selectedNode === id} signal={signalForNode(id, simulation, intersections)} onSelect={() => setSelectedNode(id)} />
          ))}
        </svg>
        <div className="city-map-zoom" aria-label="Map zoom controls">
          <button type="button" aria-label="Zoom in" onClick={() => setZoom((current) => Math.min(1.45, Number((current + 0.15).toFixed(2))))} disabled={zoom >= 1.45}>+</button>
          <button type="button" aria-label="Zoom out" onClick={() => setZoom((current) => Math.max(1, Number((current - 0.15).toFixed(2))))} disabled={zoom <= 1}>−</button>
          <button type="button" aria-label="Reset map view" onClick={() => setZoom(1)}>RESET</button>
        </div>
      </div>

      <div className="city-map-info">
        <section className="map-selected-intersection" aria-live="polite">
          <div className="map-selected-heading">
            <span className="map-selected-code">{selectedNode}</span>
            <span><small>SELECTED INTERSECTION · SIMULATED</small><strong>{node.name}</strong><em>{node.roads}</em></span>
            <span className={`map-signal-status signal-${signal}`}><i />{signal.toUpperCase()}</span>
          </div>
          <div className="map-intersection-metrics">
            <span><small>VEHICLES</small><strong>{vehicleCount}</strong></span>
            <span><small>DENSITY</small><strong>{density}%</strong></span>
            <span><small>COUNTDOWN</small><strong>{countdown}s</strong></span>
            <span><small>EXPECTED GREEN</small><strong>{expectedGreen}s</strong></span>
            <span><small>AMBULANCE</small><strong className={selectedNode === 'B' && simulation.emergencyDirection ? 'priority-active' : ''}>{ambulanceStatus}</strong></span>
          </div>
          <div className="map-nearby-warnings">
            <span className={node.incident.includes('No nearby') ? 'warning-clear' : 'warning-incident'}><i />{node.incident}</span>
            <span className="warning-weather"><i />{node.weather}</span>
          </div>
        </section>

        <section className="map-route-options" aria-label="Connected-network route recommendations">
          <div className="map-route-options-heading"><strong>CONNECTED ROUTES</strong><small>Simulated hazards affect ETA</small></div>
          {routes.length ? routes.map((route, index) => (
            <button type="button" className={`map-route-option${routeIndex === index ? ' route-option-selected' : ''}`} key={route.nodes.join('')} onClick={() => setRouteIndex(index)} aria-pressed={routeIndex === index}>
              <span><strong>{index === 0 ? 'BEST ROUTE' : `ALTERNATIVE ${index}`}</strong><small>{route.nodes.join('  ›  ')}</small></span>
              <b>{route.minutes.toFixed(1)} min</b>
            </button>
          )) : <p className="map-no-routes">No open route connects these intersections.</p>}
        </section>
      </div>

      <div className="city-map-legend" aria-label="Map legend">
        <strong>LEGEND</strong>
        <span><i className="legend-traffic-light" /> Low</span>
        <span><i className="legend-traffic-moderate" /> Moderate</span>
        <span><i className="legend-traffic-heavy" /> Heavy</span>
        <span><i className="legend-traffic-severe" /> Severe</span>
        <span><i className="legend-traffic-closed" /> Closed</span>
        <span><i className="legend-route" /> Recommended</span>
        <span><i className="legend-route-alt" /> Alternative</span>
        <span><i className="legend-emergency-route" /> Ambulance route</span>
        <span><i className="legend-driver" /> Simulated driver</span>
      </div>
    </div>
  )
}
