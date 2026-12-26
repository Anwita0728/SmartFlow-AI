import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import PageFrame, { PagePanel } from '../components/PageFrame.jsx'
import { useTrafficSimulation } from './TrafficSimulator.jsx'
import { useCity } from '../contexts/CityContext.jsx'
import { formatIndianNumber } from '../data/indianCities.js'

export default function AutomationLogs() {
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const { state: simulation } = useTrafficSimulation()
  const { city } = useCity()
  const liveEvents = simulation.logs.map((event) => ({
    ...event,
    category: event.type === 'emergency' ? 'Emergency' : event.type === 'safety' || event.type === 'warning' ? 'Safety' : event.type === 'input' || event.type === 'decision' ? 'Signals' : 'System',
    source: 'simulator',
  }))
  const demoEvents = city.scenarios.slice(0, 5).map((scenario, index) => ({
    id: scenario.id,
    title: `Demo scenario loaded · ${scenario.title}`,
    detail: `${scenario.location} · ${scenario.detail}`,
    time: `Scenario ${String(index + 1).padStart(2, '0')}`,
    type: scenario.severity === 'Critical' ? 'emergency' : scenario.severity === 'High' ? 'warning' : 'system',
    category: scenario.severity === 'Critical' ? 'Emergency' : 'System',
    source: 'demo',
  }))
  const allEvents = [...liveEvents, ...demoEvents]
  const filtered = allEvents.filter((event) => (filter === 'All' || event.category === filter) && `${event.title} ${event.detail}`.toLowerCase().includes(query.toLowerCase()))

  return (
    <PageFrame eyebrow="PLATFORM / SIMULATION AUDIT TRAIL" title="Automation logs" description={`Review IST-timestamped simulator decisions and clearly labelled ${city.name} demonstration scenarios.`}>
      <section className="workspace-grid three">
        <div className="workspace-stat"><span>Sample automated actions</span><strong>{formatIndianNumber(1248 + simulation.logs.length)}</strong><small>Including {simulation.logs.length} simulator events</small></div>
        <div className="workspace-stat"><span>Safety checks passed</span><strong>100%</strong><small>Signal interlocks active</small></div>
        <div className="workspace-stat"><span>Workflows active</span><strong>18</strong><small>Monitoring 24/7</small></div>
      </section>
      <PagePanel eyebrow="RECENT SIMULATION EVENTS" title="Workflow event history" action={<label className="log-search"><Icon name="chart" size={14} /><input aria-label="Search automation logs" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search events" /></label>}>
        <div className="workspace-toolbar"><span className="list-help">{filtered.length} events shown · Demo scenarios are not production alerts</span><div className="workspace-segmented">{['All', 'Signals', 'Emergency', 'Safety', 'System'].map((item) => <button key={item} className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div></div>
        <div className="activity-timeline">{filtered.map((event) => <div className={`activity-event event-${event.type}`} key={`${event.source ?? 'workflow'}-${event.id}`}><i /><span><strong>{event.title}</strong><p>{event.detail}</p></span><time>{event.time}</time></div>)}{filtered.length === 0 && <div className="workspace-empty">No workflow events match your search.</div>}</div>
      </PagePanel>
    </PageFrame>
  )
}
