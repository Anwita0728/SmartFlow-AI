import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Header from './Header.jsx'
import Sidebar from './Sidebar.jsx'
import VoiceAssistant from './VoiceAssistant.jsx'
import EmergencyProximityBanner from './EmergencyProximityBanner.jsx'
import { TrafficSimulationProvider } from '../pages/TrafficSimulator.jsx'
import { CityProvider } from '../contexts/CityContext.jsx'

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <CityProvider>
      <TrafficSimulationProvider>
        <div className={`app-shell${collapsed ? ' sidebar-collapsed' : ''}`}>
          <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed(!collapsed)} />
          <div className="main-column">
            <Header />
            <EmergencyProximityBanner />
            <main className="dashboard"><Outlet /></main>
          </div>
          <VoiceAssistant />
        </div>
      </TrafficSimulationProvider>
    </CityProvider>
  )
}
