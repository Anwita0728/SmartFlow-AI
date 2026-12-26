import { useEffect } from 'react'
import Icon from './Icon.jsx'
import { useTrafficSimulation } from '../pages/TrafficSimulator.jsx'
import { useCity } from '../contexts/CityContext.jsx'

function formatDistance(distanceKm) {
  return distanceKm < 1 ? `${Math.max(1, Math.round(distanceKm * 1000))} m` : `${distanceKm.toFixed(1)} km`
}

function formatEta(seconds) {
  return seconds < 60 ? `${seconds}s` : `${Math.ceil(seconds / 60)} min`
}

export default function EmergencyProximityBanner() {
  const { city } = useCity()
  const { state, dispatch } = useTrafficSimulation()
  const alerts = Object.values(state.proximityAlerts).filter((alert) => alert.active)
  const severityOrder = { immediate: 0, approaching: 1, early: 2 }
  const alert = alerts.sort((left, right) => severityOrder[left.severity] - severityOrder[right.severity])[0]
  const isClearanceVisible = !alert && Boolean(state.clearanceNotice)
  const roadAnnouncement = state.roadAnnouncement

  useEffect(() => {
    if (!state.clearanceNotice) return undefined
    const timer = window.setTimeout(() => dispatch({ type: 'CLEAR_CLEARANCE_NOTICE' }), 8000)
    return () => window.clearTimeout(timer)
  }, [state.clearanceNotice, dispatch])

  useEffect(() => {
    if (!roadAnnouncement) return undefined
    const timer = window.setTimeout(() => dispatch({ type: 'CLEAR_ROAD_ANNOUNCEMENT', id: roadAnnouncement.id }), 12000)
    return () => window.clearTimeout(timer)
  }, [roadAnnouncement, dispatch])

  if (!alert && !isClearanceVisible && !roadAnnouncement) return null

  if (isClearanceVisible) {
    return (
      <aside className="emergency-proximity-banner proximity-clearance" role="status" aria-live="polite">
        <span className="proximity-banner-icon"><Icon name="check" size={18} /></span>
        <span className="proximity-banner-copy"><strong>Ambulance has passed your location</strong><small>Continue carefully and follow traffic signals. · SIMULATED</small></span>
      </aside>
    )
  }

  if (!alert && roadAnnouncement) {
    const reopened = roadAnnouncement.type === 'reopen' || roadAnnouncement.type === 'incident-clear'
    const label = roadAnnouncement.type === 'closure' ? 'ROAD CLOSURE · SIMULATED'
      : roadAnnouncement.type === 'reopen' ? 'ROAD REOPENED · SIMULATED'
        : roadAnnouncement.type === 'incident-clear' ? 'ROAD INCIDENT CLEARED · SIMULATED'
          : 'ROAD CONDITION · SIMULATED'
    return (
      <aside className={`emergency-proximity-banner road-proximity-banner${reopened ? ' road-banner-clear' : ''}`} role="status" aria-live="polite">
        <span className="proximity-banner-icon"><Icon name="route" size={18} /></span>
        <span className="proximity-banner-copy"><strong>{label} · {roadAnnouncement.roadName}</strong><small>{roadAnnouncement.detail}</small></span>
        <span className="proximity-simulated">DEMO</span>
      </aside>
    )
  }

  const road = city.roadSegments.find((edge) => edge.id === alert.edgeId) ??
    city.roadSegments.find((edge) => edge.id === alert.roadId)
  const severityLabel = alert.severity === 'immediate'
    ? 'IMMEDIATE PROXIMITY'
    : alert.severity === 'approaching' ? 'AMBULANCE APPROACHING' : 'EARLY ADVISORY'

  return (
    <aside className={`emergency-proximity-banner proximity-${alert.severity}`} role="region" aria-label="Emergency vehicle proximity alert" aria-live="off">
      <span className="proximity-banner-icon"><Icon name="ambulance" size={20} /></span>
      <span className="proximity-banner-copy">
        <strong aria-live="polite"><i /> {severityLabel} · {alert.driverName}</strong>
        <small>Emergency alert: An ambulance is approaching {road?.name ?? city.intersections.B.name} from the {alert.direction} direction, approximately {formatDistance(alert.distanceKm)} away. Please safely give way and allow the ambulance to pass.</small>
      </span>
      <span className="proximity-banner-metrics"><b>{formatDistance(alert.distanceKm)}</b><small>ETA {formatEta(alert.etaSeconds)}</small></span>
      <span className="proximity-simulated">SIMULATED</span>
    </aside>
  )
}
