import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import PageFrame, { PageAction, PagePanel } from '../components/PageFrame.jsx'
import { useCity } from '../contexts/CityContext.jsx'
import { citizenReportService } from '../services/citizenReportService.js'

export default function CitizenReporting() {
  const { city } = useCity()
  const [reportsByCity, setReportsByCity] = useState({})
  const [submittedCities, setSubmittedCities] = useState([])
  useEffect(() => {
    let active = true
    citizenReportService.getReports(city.id).then((reportsFromService) => {
      if (active && Array.isArray(reportsFromService)) {
        setReportsByCity((current) => current[city.id]
          ? current
          : { ...current, [city.id]: reportsFromService })
      }
    }).catch(() => undefined)
    return () => { active = false }
  }, [city.id])
  const sampleReports = city.citizenReports.map((report) => ({ ...report, cityId: city.id, demoSample: true }))
  const reports = reportsByCity[city.id] ?? sampleReports
  const [draft, setDraft] = useState({ type: 'Road obstruction', location: '', details: '' })
  const submitted = submittedCities.includes(city.id)

  function submitReport(event) {
    event.preventDefault()
    citizenReportService.submitReport(city.id, {
      type: draft.type,
      location: draft.location.trim(),
      details: draft.details,
    }).then((submittedReport) => {
      setReportsByCity((current) => ({
        ...current,
        [city.id]: [{ ...submittedReport, time: 'now', demoSample: false }, ...(current[city.id] ?? sampleReports)],
      }))
      setDraft({ type: 'Road obstruction', location: '', details: '' })
      setSubmittedCities((current) => current.includes(city.id) ? current : [...current, city.id])
    }).catch(() => {
      setSubmittedCities((current) => current)
    })
  }

  return (
    <PageFrame eyebrow="COMMUNITY / SIMULATED CITIZEN REPORTS" title="Citizen reporting" description={`Submit a sample report for ${city.name}. Demonstration reports do not describe verified real-world events.`}>
      <section className="workspace-grid three">
        <div className="workspace-stat"><span>Sample reports</span><strong>{city.metrics.communityReports}</strong><small>Fictional demonstration dataset</small></div>
        <div className="workspace-stat"><span>Verified sample reports</span><strong>94%</strong><small>Verification flow demonstration</small></div>
        <div className="workspace-stat"><span>Your contributions</span><strong>{reports.filter((report) => !report.demoSample).length}</strong><small>Submitted in this session</small></div>
      </section>
      <section className="workspace-grid report-page-grid">
        <PagePanel eyebrow="NEW CONTRIBUTION" title="Share a city update">
          <p className="form-intro">Fictional Indian contributor profiles are used in the sample feed. New submissions enter review.</p>
          {submitted && <p className="inline-success"><Icon name="check" size={14} /> Report submitted for review.</p>}
          <form className="workspace-form single-column-form" onSubmit={submitReport}>
            <label>Report type<select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })}><option>Road obstruction</option><option>Traffic congestion</option><option>Flooding</option><option>Signal issue</option><option>Clear road update</option></select></label>
            <label>Location<input required value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder="Street, landmark or intersection" /></label>
            <label>Details<textarea value={draft.details} onChange={(event) => setDraft({ ...draft, details: event.target.value })} placeholder="What should the city team know?" rows="3" /></label>
            <div className="workspace-form-footer"><PageAction type="submit" icon="send">Submit report</PageAction></div>
          </form>
        </PagePanel>
        <PagePanel eyebrow="RECENT CONTRIBUTIONS" title="Community feed">
          <div className="workspace-list">{reports.map((report) => <div className="workspace-list-row" key={report.id}><span className={`workspace-row-icon ${report.status === 'Verified' ? '' : 'warning'}`}><Icon name={report.status === 'Verified' ? 'check' : 'clock'} size={15} /></span><span className="workspace-row-copy"><strong>{report.type}{report.demoSample && <span className="severity-tag clear">DEMO</span>}</strong><small><Icon name="pin" size={11} /> {report.location}</small></span><span className="report-status-pill">{report.status}</span><span className="workspace-row-meta">{report.time}</span></div>)}</div>
        </PagePanel>
      </section>
    </PageFrame>
  )
}
