import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import PageFrame, { PagePanel } from '../components/PageFrame.jsx'
import RoadNetworkPanel from '../components/RoadNetworkPanel.jsx'
import TrafficMapCanvas from '../components/TrafficMapCanvas.jsx'
import { useCity } from '../contexts/CityContext.jsx'

export default function TrafficMap() {
  const [layers, setLayers] = useState({ traffic: true, incidents: true, weather: true, routes: true })
  const [selectedRoadId, setSelectedRoadId] = useState('BE')
  const { city } = useCity()

  function toggleLayer(layer) {
    setLayers((current) => ({ ...current, [layer]: !current[layer] }))
  }

  return (
    <PageFrame eyebrow="SIMULATED CITY NETWORK" title="Traffic simulation map" description={`${city.mapDisclosure}. All traffic, weather and incident markers are demonstration data.`}>
      <section className="traffic-map-layout">
        <PagePanel className="workspace-map">
          <div className="workspace-map-controls">
            <span className="live-pill"><i /> SIMULATED CONDITIONS</span>
            <button className={`map-layer-button${layers.traffic ? ' layer-on' : ''}`} aria-pressed={layers.traffic} onClick={() => toggleLayer('traffic')}><i /> Traffic</button>
            <button className={`map-layer-button${layers.incidents ? ' layer-on' : ''}`} aria-pressed={layers.incidents} onClick={() => toggleLayer('incidents')}><i /> Incidents</button>
            <button className={`map-layer-button${layers.weather ? ' layer-on' : ''}`} aria-pressed={layers.weather} onClick={() => toggleLayer('weather')}><i /> Weather</button>
            <button className={`map-layer-button${layers.routes ? ' layer-on' : ''}`} aria-pressed={layers.routes} onClick={() => toggleLayer('routes')}><i /> Routes</button>
          </div>
          <TrafficMapCanvas layers={layers} selectedRoadId={selectedRoadId} onSelectRoad={setSelectedRoadId} />
        </PagePanel>
        <PagePanel eyebrow="DEMO SCENARIOS" title={`${city.name} road conditions`}>
          <div className="workspace-list">{city.mapEvents.map((event) => <div className="workspace-list-row" key={event.title}><span className={`workspace-row-icon ${event.type}`}><Icon name={event.icon} size={16} /></span><span className="workspace-row-copy"><strong>{event.title}</strong><small>{event.location}</small></span><span className="workspace-row-meta">{event.time}</span></div>)}</div>
          <div className="workspace-map-summary"><span><i className="tiny-dot dot-cyan" /> {city.metrics.roads} simulated roads</span><span>Sample data · not live</span></div>
        </PagePanel>
      </section>
      <RoadNetworkPanel selectedRoadId={selectedRoadId} onSelectRoad={setSelectedRoadId} />
    </PageFrame>
  )
}
