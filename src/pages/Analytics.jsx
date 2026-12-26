import { useEffect, useState } from 'react'
import PageFrame, { PagePanel } from '../components/PageFrame.jsx'
import { useCity } from '../contexts/CityContext.jsx'
import { weatherService } from '../services/weatherService.js'

const periods = {
  Today: ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00'],
  Week: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
  Month: ['WEEK 1', 'WEEK 2', 'WEEK 3', 'WEEK 4'],
}

export default function Analytics() {
  const { city } = useCity()
  const [range, setRange] = useState('Today')
  const [metric, setMetric] = useState('Traffic volume')
  const [weather, setWeather] = useState(city.weather)
  useEffect(() => {
    let active = true
    weatherService.getWeather(city.id).then((result) => {
      if (active && result) setWeather({
        temperatureC: result.temperatureC,
        condition: result.condition,
        advisory: result.advisory,
      })
    }).catch(() => undefined)
    return () => { active = false }
  }, [city.id])

  return (
    <PageFrame eyebrow="CITY INTELLIGENCE / DEMO ANALYTICS" title="Traffic analytics" description={`Illustrative traffic, signal, and incident metrics for ${city.name}. No live or historical city feeds are connected.`}>
      <section className="workspace-grid three">
        <div className="workspace-stat"><span>Average speed</span><strong>{city.metrics.averageSpeed} km/h</strong><small>Simulated · illustrative only</small></div>
        <div className="workspace-stat"><span>Trips in sample</span><strong>{city.metrics.trips}</strong><small>Across {city.metrics.roads} simulated road links</small></div>
        <div className="workspace-stat"><span>Weather sample</span><strong>{weather.temperatureC}°C</strong><small>{weather.condition} · demonstration only</small></div>
      </section>
      <PagePanel eyebrow="SIMULATED NETWORK PERFORMANCE" title={metric} action={<div className="workspace-segmented">{Object.keys(periods).map((item) => <button className={range === item ? 'selected' : ''} key={item} onClick={() => setRange(item)}>{item}</button>)}</div>}>
        <div className="workspace-toolbar"><div className="workspace-segmented">{['Traffic volume', 'Average speed', 'Incidents'].map((item) => <button className={metric === item ? 'selected' : ''} key={item} onClick={() => setMetric(item)}>{item}</button>)}</div><span className="chart-period-value">{city.metrics.trips} <small>sample vehicles · {range.toLowerCase()}</small></span></div>
        <div className="analytics-chart-large"><div className="chart-y-labels"><span>12k</span><span>9k</span><span>6k</span><span>3k</span><span>0</span></div><div className="chart-plot"><div className="chart-gridlines"><i /><i /><i /><i /><i /></div><svg className="traffic-chart" viewBox="0 0 760 180" preserveAspectRatio="none" aria-label={`${range} ${metric} chart`}><defs><linearGradient id="analyticsFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#55d6c2" stopOpacity=".23" /><stop offset="100%" stopColor="#55d6c2" stopOpacity="0" /></linearGradient></defs><path d="M0 146 C32 144 38 137 63 139 S97 129 122 132 S158 113 184 120 S218 103 244 109 S278 92 306 100 S340 114 367 99 S401 76 428 85 S461 105 489 82 S522 61 550 72 S582 88 611 63 S647 48 672 58 S714 34 760 29 L760 180 L0 180Z" fill="url(#analyticsFill)" /><path className="chart-line" d="M0 146 C32 144 38 137 63 139 S97 129 122 132 S158 113 184 120 S218 103 244 109 S278 92 306 100 S340 114 367 99 S401 76 428 85 S461 105 489 82 S522 61 550 72 S582 88 611 63 S647 48 672 58 S714 34 760 29" /><circle cx="760" cy="29" r="4.5" className="chart-current" /></svg><div className="chart-x-labels">{periods[range].map((label) => <span key={label}>{label}</span>)}</div></div></div>
      </PagePanel>
      <section className="workspace-grid">
        <PagePanel eyebrow="SIMULATED FLOW DISTRIBUTION" title="Peak traffic by corridor"><div className="bar-metric-list">{city.corridors.map(({ name, value }) => <div className="bar-metric" key={name}><span>{name}</span><div><i style={{ width: `${value}%` }} /></div><strong>{value}%</strong></div>)}</div></PagePanel>
        <PagePanel eyebrow="DEMONSTRATION RESPONSE QUALITY" title="Sample service metrics"><div className="workspace-list">{[['Incident acknowledgment', '96%', 'DEMO'], ['Community verification', '94%', 'DEMO'], ['Signal availability', `${city.metrics.signalHealth}%`, 'DEMO']].map(([label, value, trend]) => <div className="workspace-list-row" key={label}><span className="workspace-row-copy"><strong>{label}</strong><small>Illustrative sample only · not historical</small></span><strong className="service-metric">{value}</strong><span className="workspace-row-meta">{trend}</span></div>)}</div></PagePanel>
      </section>
    </PageFrame>
  )
}
