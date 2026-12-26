import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import PageFrame, { PagePanel } from '../components/PageFrame.jsx'
import { useCity } from '../contexts/CityContext.jsx'

export default function RoadAlerts() {
  const { city } = useCity()
  const [filter, setFilter] = useState('All')
  const [reviewedByCity, setReviewedByCity] = useState({})
  const filtered = city.scenarios.filter((alert) => filter === 'All' || alert.severity === filter)
  const reviewed = reviewedByCity[city.id] ?? []

  return (
    <PageFrame eyebrow="INDIAN ROAD CONDITIONS / SIMULATIONS" title="Road alerts" description={`Demonstration scenarios for ${city.name}; these are not active or verified real-world incidents.`}>
      <section className="workspace-grid three">
        <div className="workspace-stat"><span>Demo scenarios</span><strong>{String(city.scenarios.length).padStart(2, '0')}</strong><small>Illustrative cases only</small></div>
        <div className="workspace-stat"><span>High priority cases</span><strong>{String(city.scenarios.filter((alert) => alert.severity === 'High' || alert.severity === 'Critical').length).padStart(2, '0')}</strong><small>Simulated response examples</small></div>
        <div className="workspace-stat"><span>Road links in model</span><strong>{city.metrics.roads}</strong><small>{city.name} demonstration network</small></div>
      </section>
      <PagePanel eyebrow="SCENARIO LIBRARY" title={`${city.name} road-condition examples`} action={<div className="workspace-segmented">{['All', 'Critical', 'High', 'Medium'].map((item) => <button key={item} className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div>}>
        <div className="workspace-list">{filtered.map((alert) => <div className="workspace-list-row" key={alert.id}><span className={`workspace-row-icon ${alert.severity === 'High' || alert.severity === 'Critical' ? 'urgent' : 'warning'}`}><Icon name={alert.icon} size={16} /></span><span className="workspace-row-copy"><strong>{alert.title} <span className={`severity-tag ${alert.severity.toLowerCase()}`}>{alert.severity}</span><span className="severity-tag">SIMULATED</span></strong><small>{alert.location} · {alert.detail}</small></span><span className="workspace-row-meta">{alert.time}</span><button className="acknowledge-link" onClick={() => setReviewedByCity((current) => ({ ...current, [city.id]: reviewed.includes(alert.id) ? reviewed.filter((id) => id !== alert.id) : [...reviewed, alert.id] }))}>{reviewed.includes(alert.id) ? 'Reviewed' : 'Review'}</button></div>)}</div>
      </PagePanel>
    </PageFrame>
  )
}
