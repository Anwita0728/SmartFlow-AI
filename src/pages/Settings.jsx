import { useState } from 'react'
import PageFrame, { PagePanel } from '../components/PageFrame.jsx'
import { useCity } from '../contexts/CityContext.jsx'
import { INDIAN_ADMIN } from '../data/indianCities.js'

const preferences = [
  { id: 'critical', label: 'Critical incident alerts', detail: 'Notify your team about high-priority city incidents.', enabled: true },
  { id: 'signal', label: 'Signal health monitoring', detail: 'Receive a notice when an intersection signal goes offline.', enabled: true },
  { id: 'community', label: 'Community report summaries', detail: 'A daily digest of verified local contributions.', enabled: false },
  { id: 'weekly', label: 'Weekly operations report', detail: 'Send a city performance summary every Monday.', enabled: true },
]

export default function Settings() {
  const { city, cities, setCity } = useCity()
  const [settings, setSettings] = useState(preferences)
  const [saved, setSaved] = useState(false)

  function toggleSetting(id) {
    setSettings((current) => current.map((setting) => setting.id === id ? { ...setting, enabled: !setting.enabled } : setting))
    setSaved(false)
  }

  return (
    <PageFrame eyebrow="WORKSPACE / PREFERENCES" title="Settings" description="Configure city workspace preferences and operational notifications.">
      <section className="workspace-grid">
        <PagePanel eyebrow="ACCOUNT" title="Administrator profile">
          <div className="profile-settings"><span className="profile-settings-avatar">{INDIAN_ADMIN.initials}</span><span><strong>{INDIAN_ADMIN.name}</strong><small>{INDIAN_ADMIN.role} · {city.name}</small></span><button className="workspace-action">Edit profile</button></div>
          <div className="settings-info-row"><span>Workspace</span><strong>{city.name} City Operations</strong></div>
          <div className="settings-info-row"><span>Time zone</span><strong>Asia/Kolkata · IST (UTC+05:30)</strong></div>
        </PagePanel>
        <PagePanel eyebrow="NOTIFICATIONS" title="Alert preferences">
          {settings.map((setting) => <label className="settings-toggle" key={setting.id}><span><strong>{setting.label}</strong><small>{setting.detail}</small></span><input type="checkbox" checked={setting.enabled} onChange={() => toggleSetting(setting.id)} aria-label={setting.label} /></label>)}
          <div className="settings-save-row"><span className="settings-save-state">{saved ? 'Preferences saved.' : ''}</span><button className="workspace-action" onClick={() => setSaved(true)}>Save preferences</button></div>
        </PagePanel>
      </section>
      <section className="workspace-grid">
        <PagePanel eyebrow="CITY OPERATIONS" title="Workspace defaults">
          <label className="workspace-field">Demonstration city<select value={city.id} onChange={(event) => setCity(event.target.value)}>{cities.map((option) => <option key={option.id} value={option.id}>{option.name}, {option.state}</option>)}</select></label>
          <label className="settings-toggle"><span><strong>Reduce motion</strong><small>Use simplified transitions across the dashboard.</small></span><input type="checkbox" /></label>
        </PagePanel>
        <PagePanel eyebrow="SECURITY" title="Access and privacy"><div className="workspace-list"><div className="workspace-list-row"><span className="workspace-row-copy"><strong>Two-factor authentication</strong><small>Required for city administrator accounts</small></span><span className="report-status-pill">Enabled</span></div><div className="workspace-list-row"><span className="workspace-row-copy"><strong>Last sign-in</strong><small>Today · This device</small></span><span className="workspace-row-meta">Secure</span></div></div></PagePanel>
      </section>
    </PageFrame>
  )
}
