import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import TrafficMapCanvas from '../components/TrafficMapCanvas.jsx'
import { useTrafficSimulation } from './TrafficSimulator.jsx'
import { useCity } from '../contexts/CityContext.jsx'
import { formatIndianDate, INDIAN_ADMIN } from '../data/indianCities.js'

export default function Dashboard() {
  const navigate = useNavigate()
  const { state: simulation } = useTrafficSimulation()
  const { city } = useCity()
  const [range, setRange] = useState('Today')
  const [dismissedByCity, setDismissedByCity] = useState({})
  const [reportOpen, setReportOpen] = useState(false)
  const [reportDraft, setReportDraft] = useState({ title: '', location: '', details: '' })
  const [reportsByCity, setReportsByCity] = useState({})
  const sampleReports = city.citizenReports.map((report) => ({ ...report, cityId: city.id, demoSample: true }))
  const reports = reportsByCity[city.id] ?? sampleReports
  const dismissed = dismissedByCity[city.id] ?? []
  const visibleIncidents = city.incidents
    .map((incident) => ({ ...incident, type: incident.severity === 'Critical' ? 'critical' : 'warning', label: `${incident.severity.toUpperCase()} · SIMULATED` }))
    .filter((incident) => !dismissed.includes(incident.id))
  const automationEvents = [
    ...simulation.logs.slice(0, 2),
    { title: 'Demo advisory routed', detail: `${city.scenarios[2].title} · sample alert sent for review`, time: 'Scenario 03', type: 'warning' },
  ].slice(0, 3)

  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-pulse" /> {formatIndianDate()} · IST <span className="eyebrow-divider">/</span> SIMULATED CITY OPERATIONS</div>
          <h1>Good morning, {INDIAN_ADMIN.name.split(' ')[0]}<span>.</span></h1>
          <p className="welcome-subtitle">Here’s what’s happening across your city today.</p>
        </div>
        <button className="outline-button"><Icon name="clock" size={16} /> Last 24 hours <Icon name="down" size={14} /></button>
      </section>

      <section className="metrics-grid" aria-label="City overview metrics">
        <article className="metric-card metric-alert"><div className="metric-top"><span className="metric-icon red-icon"><Icon name="alert" size={18} /></span><span className="metric-trend trend-down"><Icon name="arrow" size={13} /> DEMO</span></div><div className="metric-value">{String(city.scenarios.length).padStart(2, '0')}<span className="metric-unit"> cases</span></div><div className="metric-label">Response scenarios</div><div className="metric-foot"><span className="tiny-dot dot-red" /> Demonstration cases only</div></article>
        <article className="metric-card"><div className="metric-top"><span className="metric-icon cyan-icon"><Icon name="route" size={18} /></span><span className="metric-trend trend-up"><Icon name="arrow" size={13} /> DEMO</span></div><div className="metric-value">{city.metrics.averageSpeed}<span className="metric-unit"> km/h</span></div><div className="metric-label">Average traffic speed</div><div className="metric-foot"><span className="tiny-dot dot-cyan" /> Across {city.metrics.roads} simulated road links</div></article>
        <article className="metric-card"><div className="metric-top"><span className="metric-icon green-icon"><Icon name="signal" size={18} /></span><span className="metric-trend trend-up"><Icon name="arrow" size={13} /> DEMO</span></div><div className="metric-value">{city.metrics.signalHealth}<span className="metric-unit">%</span></div><div className="metric-label">Signal health simulation</div><div className="metric-foot"><span className="tiny-dot dot-green" /> {city.metrics.signalsOnline} of {city.metrics.signalsOnline + city.metrics.signalsReview + city.metrics.signalsOffline} demo signals online</div></article>
        <article className="metric-card"><div className="metric-top"><span className="metric-icon violet-icon"><Icon name="users" size={18} /></span><span className="metric-trend trend-up"><Icon name="arrow" size={13} /> DEMO</span></div><div className="metric-value">{city.metrics.communityReports}</div><div className="metric-label">Sample community reports</div><div className="metric-foot"><span className="tiny-dot dot-violet" /> <strong>+{city.metrics.weeklyReports}</strong> sample contributions this week</div></article>
      </section>

      <section className="main-grid">
        <article className="panel map-panel">
          <div className="panel-heading"><div><div className="section-kicker">SIMULATED CITY NETWORK</div><h2>Traffic map <span className="live-pill"><i /> DEMO</span></h2></div><div className="map-actions"><button className="map-filter"><span className="filter-dot" /> All activity <Icon name="down" size={13} /></button><button className="icon-button panel-more" aria-label="Map options"><Icon name="more" size={18} /></button></div></div>
          <TrafficMapCanvas />
        </article>

        <aside className="panel incidents-panel">
        <div className="panel-heading incident-heading"><div><div className="section-kicker">SIMULATED SCENARIOS</div><h2>Response queue <span className="incident-count">{visibleIncidents.length.toString().padStart(2, '0')}</span></h2></div><button className="text-link" onClick={() => navigate('/emergency')}>View all <Icon name="chevron" size={14} /></button></div>
          <div className="incident-list">
            {visibleIncidents.length === 0 ? <div className="all-clear"><span><Icon name="check" size={21} /></span><strong>All clear for now</strong><small>New reports will appear here.</small></div> : visibleIncidents.map((incident) => (
              <article className={`incident-card ${incident.type}`} key={incident.id}>
                <span className="incident-icon"><Icon name={incident.icon} size={17} /></span>
                <div className="incident-content"><div className="incident-meta"><span className="severity-label">{incident.label}</span><time>{incident.time}</time></div><h3>{incident.title}</h3><p><Icon name="pin" size={13} /> {incident.location}</p><div className="incident-actions"><button className="dispatch-button" onClick={() => setDismissedByCity((current) => ({ ...current, [city.id]: [...dismissed, incident.id] }))}><Icon name="check" size={14} /> Acknowledge</button><button className="incident-more" aria-label={`More options for ${incident.title}`}><Icon name="more" size={17} /></button></div></div>
              </article>
            ))}
          </div>
          <div className="environment-summary" aria-label="Simulated weather and waterlogging scenarios">
            <button className="environment-card weather-warning" type="button" onClick={() => navigate('/alerts')}>
              <span className="environment-icon"><Icon name="sun" size={15} /></span>
              <span><strong>WEATHER SIMULATION</strong><small>{city.weather.condition} · {city.weather.temperatureC}°C</small></span>
              <Icon name="chevron" size={13} />
            </button>
            <button className="environment-card water-warning" type="button" onClick={() => navigate('/alerts')}>
              <span className="environment-icon"><Icon name="alert" size={15} /></span>
              <span><strong>MONSOON SCENARIO</strong><small>{city.intersections.D.name} · waterlogging drill</small></span>
              <Icon name="chevron" size={13} />
            </button>
          </div>
          <button className="all-incidents" onClick={() => navigate('/emergency')}>Open incident center <Icon name="arrow" size={14} /></button>
        </aside>
      </section>

      <section className="lower-grid">
        <article className="panel analytics-panel">
          <div className="panel-heading analytics-heading"><div><div className="section-kicker">TRAFFIC INSIGHTS</div><h2>City flow analytics</h2></div><div className="range-tabs" role="group" aria-label="Analytics time range">{['Today', 'Week', 'Month'].map((item) => <button key={item} onClick={() => setRange(item)} className={range === item ? 'selected' : ''}>{item}</button>)}</div></div>
          <div className="chart-summary"><strong>Traffic volume</strong><span><i /> Vehicle count <em>·</em> <b>Simulated data</b></span></div>
          <div className="chart-area"><div className="chart-y-labels"><span>12k</span><span>9k</span><span>6k</span><span>3k</span><span>0</span></div><div className="chart-plot">
            <div className="chart-gridlines"><i /><i /><i /><i /><i /></div>
            <svg className="traffic-chart" key={range} viewBox="0 0 760 180" preserveAspectRatio="none" aria-label={`${range} traffic volume chart`}>
              <defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#55d6c2" stopOpacity=".23" /><stop offset="100%" stopColor="#55d6c2" stopOpacity="0" /></linearGradient></defs>
              <path className="chart-fill" d="M0 146 C32 144 38 137 63 139 S97 129 122 132 S158 113 184 120 S218 103 244 109 S278 92 306 100 S340 114 367 99 S401 76 428 85 S461 105 489 82 S522 61 550 72 S582 88 611 63 S647 48 672 58 S714 34 760 29 L760 180 L0 180Z" />
              <path className="chart-line" pathLength="1" d="M0 146 C32 144 38 137 63 139 S97 129 122 132 S158 113 184 120 S218 103 244 109 S278 92 306 100 S340 114 367 99 S401 76 428 85 S461 105 489 82 S522 61 550 72 S582 88 611 63 S647 48 672 58 S714 34 760 29" />
              <circle cx="760" cy="29" r="4.5" className="chart-current" />
            </svg>
            <div className="chart-x-labels">{(range === 'Today' ? ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00'] : range === 'Week' ? ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] : ['WEEK 1', 'WEEK 2', 'WEEK 3', 'WEEK 4']).map((label) => <span key={label}>{label}</span>)}</div>
          </div></div>
          <div className="dashboard-density">
            <div className="dashboard-density-heading"><strong>Simulated approach density</strong><span>{city.intersections.B.name}</span></div>
            <div className="dashboard-density-grid">
              {Object.entries(simulation.densities).map(([direction, density]) => (
                <div className={`dashboard-density-row${density >= 75 ? ' density-high' : density >= 50 ? ' density-medium' : ''}`} key={direction}>
                  <span>{direction}</span><div><i style={{ width: `${density}%` }} /></div><strong>{density}%</strong>
                </div>
              ))}
            </div>
          </div>
        </article>
        <article className="panel signals-panel">
          <div className="panel-heading"><div><div className="section-kicker">NETWORK HEALTH</div><h2>Traffic signals</h2></div><button className="text-link" onClick={() => navigate('/traffic-simulator')}>Manage <Icon name="chevron" size={14} /></button></div>
          <div className="signal-health"><div className="signal-donut"><div><strong>{city.metrics.signalHealth}<span>%</span></strong><small>SIMULATED</small></div></div><div className="signal-stats"><div><i className="dot-green" /><span>Operational</span><strong>{city.metrics.signalsOnline}</strong></div><div><i className="dot-orange" /><span>Needs review</span><strong>{String(city.metrics.signalsReview).padStart(2, '0')}</strong></div><div><i className="dot-red" /><span>Offline</span><strong>{String(city.metrics.signalsOffline).padStart(2, '0')}</strong></div></div></div>
          <div className="signal-footer"><span className="tiny-dot dot-cyan" /> Demonstration values <span>·</span> No live feed</div>
        </article>
      </section>

      <section className="bottom-grid">
        <article className="panel reports-panel">
          <div className="panel-heading"><div><div className="section-kicker">FROM YOUR NEIGHBORS</div><h2>Community activity</h2></div><div className="report-heading-actions"><button className="new-report-button" onClick={() => setReportOpen(true)}>+ Report</button><button className="text-link" onClick={() => navigate('/citizen-reporting')}>See all <Icon name="chevron" size={14} /></button></div></div>
          <div className="report-list">{reports.map((report) => <div className="report-row" key={report.id}><span className={`report-avatar ${report.avatar}`}>{report.initials}</span><div className="report-copy"><strong>{report.name} <span>{report.action}</span> {report.title}</strong><small><Icon name="pin" size={12} /> {report.location}</small></div><span className="report-time">{report.time}</span>{report.verified ? <span className="verified"><Icon name="check" size={12} /></span> : <span className="report-pending">Review</span>}</div>)}</div>
        </article>
        <article className="panel gamification-panel">
          <div className="achievement-glow" /><div className="achievement-top"><span className="achievement-icon"><Icon name="trophy" size={20} /></span><span className="achievement-tag">CITY CHAMPION</span><Icon name="arrow" size={15} className="achievement-arrow" /></div>
          <div className="achievement-title">You’re making<br />a difference, {INDIAN_ADMIN.name.split(' ')[0]}.</div><div className="achievement-copy">Your team helped keep {city.name} moving in this demo.</div><div className="progress-label"><span>Weekly impact</span><strong>72<span>%</span></strong></div><div className="progress-track"><i /></div><div className="achievement-footer"><span><Icon name="users" size={14} /> Top 8% of demo teams</span><span>+240 pts</span></div>
        </article>
        <article className="panel dashboard-automation-panel">
          <div className="panel-heading dashboard-automation-heading">
            <div><div className="section-kicker">SIMULATED WORKFLOWS</div><h2>Automation activity</h2></div>
            <button className="text-link" onClick={() => navigate('/automation-logs')} aria-label="Open all automation logs"><Icon name="arrow" size={14} /></button>
          </div>
          <div className="dashboard-automation-list">
            {automationEvents.map((event, index) => (
              <div className={`dashboard-automation-event${event.type === 'emergency' ? ' urgent' : event.type === 'warning' ? ' warning' : ''}`} key={`${event.title}-${index}`}>
                <span className="dashboard-automation-marker"><i /></span>
                <span className="dashboard-automation-copy"><strong>{event.title}</strong><small>{event.detail}</small></span>
                <time>{event.time}</time>
              </div>
            ))}
          </div>
        </article>
      </section>
      <footer className="dashboard-footer"><span>SMARTFLOW <b>AI</b> <i>·</i> CITY INTELLIGENCE PLATFORM</span><span><i className="tiny-dot dot-cyan" /> Simulated data only <em>·</em> No live city feed</span></footer>

      {reportOpen && <div className="modal-backdrop" onClick={() => setReportOpen(false)}><section className="report-modal" role="dialog" aria-modal="true" aria-labelledby="report-modal-title" onClick={(event) => event.stopPropagation()}>
        <div className="report-modal-header"><div><div className="section-kicker">COMMUNITY CONTRIBUTION</div><h2 id="report-modal-title">Report a city update</h2></div><button className="icon-button" onClick={() => setReportOpen(false)} aria-label="Close report form"><Icon name="close" size={17} /></button></div>
        <p className="report-modal-intro">Share what you’re seeing to help your neighbors move safely.</p>
        <form onSubmit={(event) => { event.preventDefault(); const title = reportDraft.title.trim(); const location = reportDraft.location.trim(); if (!title || !location) return; setReportsByCity((current) => ({ ...current, [city.id]: [{ id: `report-${Date.now()}`, name: INDIAN_ADMIN.name, action: 'reported', title, location, time: 'now', initials: INDIAN_ADMIN.initials, avatar: 'avatar-blue', verified: false, cityId: city.id, demoSample: false }, ...(current[city.id] ?? sampleReports)] })); setReportDraft({ title: '', location: '', details: '' }); setReportOpen(false) }}>
          <label>What’s happening?<input required value={reportDraft.title} onChange={(event) => setReportDraft({ ...reportDraft, title: event.target.value })} placeholder="e.g. Road obstruction" /></label>
          <label>Location<input required value={reportDraft.location} onChange={(event) => setReportDraft({ ...reportDraft, location: event.target.value })} placeholder="Street, landmark or intersection" /></label>
          <label>Additional details <span className="optional-label">OPTIONAL</span><textarea value={reportDraft.details} onChange={(event) => setReportDraft({ ...reportDraft, details: event.target.value })} placeholder="Add context that could help the city respond…" rows="3" /></label>
          <div className="report-modal-actions"><button type="button" className="modal-cancel" onClick={() => setReportOpen(false)}>Cancel</button><button type="submit" className="modal-submit"><Icon name="send" size={14} /> Submit report</button></div>
        </form>
      </section></div>}
    </>
  )
}
