import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import PageFrame, { PageAction, PagePanel } from '../components/PageFrame.jsx'
import { useCity } from '../contexts/CityContext.jsx'
import { findConnectedRoutes } from '../data/roadNetworkSimulation.js'
import { useTrafficSimulation } from './TrafficSimulator.jsx'

export default function RoutePlanner() {
  const { city } = useCity()
  const { state: simulation } = useTrafficSimulation()
  const [tripsByCity, setTripsByCity] = useState({})
  const trip = tripsByCity[city.id] ?? {
    origin: city.intersections.A.name,
    destination: city.intersections.F.name,
    avoidTolls: false,
    planned: false,
    selected: null,
    started: false,
  }
  const originId = city.intersectionIds.find((id) => city.intersections[id].name === trip.origin) ?? 'A'
  const destinationId = city.intersectionIds.find((id) => city.intersections[id].name === trip.destination) ?? 'F'
  const routes = findConnectedRoutes(originId, destinationId, simulation, city, 3).map((route) => ({
    ...route,
    id: route.nodes.join('-'),
    name: route.edges.map((edge) => edge.name).join(' · '),
    via: route.nodes.map((id) => city.intersections[id].name).join(' → '),
    time: Math.max(1, Math.round(route.minutes)),
    distance: `${route.distanceKm.toFixed(1)} km`,
    status: route.edges.some((edge) => edge.accident || edge.waterlogging || edge.construction)
      ? 'Incident-aware route'
      : 'Available simulated route',
  }))
  function updateTrip(changes) {
    setTripsByCity((current) => ({
      ...current,
      [city.id]: { ...trip, ...changes },
    }))
  }

  return (
    <PageFrame eyebrow="MOBILITY / SIMULATED ROUTE INTELLIGENCE" title="Alternative Route Planner" description={`${city.name} route suggestions use the connected demonstration network. Distances are in kilometres; this is not turn-by-turn navigation.`}>
      <PagePanel eyebrow="PLAN A JOURNEY" title="Your trip">
        <form className="workspace-form" onSubmit={(event) => { event.preventDefault(); updateTrip({ planned: true, selected: routes[0]?.id ?? null, started: false }) }}>
          <label>Starting point<select required value={trip.origin} onChange={(event) => updateTrip({ origin: event.target.value })}>{city.intersectionIds.map((id) => <option key={id}>{city.intersections[id].name}</option>)}</select></label>
          <label>Destination<select required value={trip.destination} onChange={(event) => updateTrip({ destination: event.target.value })}>{city.intersectionIds.map((id) => <option key={id}>{city.intersections[id].name}</option>)}</select></label>
          <label className="route-preference"><span>Route preference</span><select><option>Fastest arrival</option><option>Fewest turns</option><option>Safest streets</option></select></label>
          <label className="workspace-row-control toll-toggle"><input type="checkbox" checked={trip.avoidTolls} onChange={(event) => updateTrip({ avoidTolls: event.target.checked })} /> Avoid toll roads</label>
          <div className="workspace-form-footer"><PageAction type="submit" icon="route">Find routes</PageAction></div>
        </form>
      </PagePanel>
      <PagePanel eyebrow="SIMULATED ROUTE OPTIONS" title={trip.planned ? `Routes to ${trip.destination}` : 'Recommended routes'} action={<span className="live-pill"><i /> DEMO TRAFFIC</span>}>
        {trip.started && <p className="inline-success"><Icon name="check" size={14} /> Route preview started in the simulation.</p>}
        <div className="route-options">{routes.map((route, index) => <button type="button" className={`route-card${(trip.selected ?? routes[0]?.id) === route.id ? ' selected' : ''}`} key={route.id} onClick={() => updateTrip({ selected: route.id, started: false })}><span className="route-card-top"><strong>{index === 0 ? 'Fastest available · ' : ''}{route.name}</strong><span>{route.time} min</span></span><span className="route-steps"><i />{trip.origin} <Icon name="chevron" size={12} /> {route.via} <Icon name="chevron" size={12} /> {trip.destination}</span><span className="route-card-bottom"><span>{route.distance} · {route.status}</span>{(trip.selected ?? routes[0]?.id) === route.id && <b>SELECTED</b>}</span></button>)}</div>
        {!routes.length && <div className="workspace-empty">No available route connects these points while respecting current road closures.</div>}
        <div className="route-start-row"><span><Icon name="clock" size={14} /> ETA uses current simulated road traffic, incidents and signals</span><PageAction onClick={() => updateTrip({ started: true })} icon="arrow" disabled={!routes.length}>Preview route</PageAction></div>
      </PagePanel>
    </PageFrame>
  )
}
