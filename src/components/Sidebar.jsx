import { Link, NavLink } from 'react-router-dom'
import Icon from './Icon.jsx'
import { navigationItems } from './navigation.js'
import { INDIAN_ADMIN } from '../data/indianCities.js'

export default function Sidebar({ collapsed, onToggleCollapse }) {
  return (
    <aside className="sidebar">
      <Link className="brand" to="/" aria-label="SmartFlow home">
        <span className="brand-mark"><span /><span /><span /></span>
        <span className="brand-name">smart<span>flow</span><small>URBAN INTELLIGENCE</small></span>
      </Link>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        {navigationItems.map((item) => (
          <NavLink key={item.path} to={item.path} end={item.path === '/'} aria-label={item.label} title={item.title} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <Icon name={item.icon} size={19} /><span className="nav-label">{item.label}</span>
            {item.badge && <span className="nav-live">{item.badge}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-spacer" />
      <div className="community-card">
        <div className="community-icon"><Icon name="users" size={17} /></div>
        <div className="community-copy"><strong>City together</strong><span>Make every trip better.</span></div>
        <Icon name="chevron" size={15} className="community-arrow" />
      </div>
      <button className="profile-row" type="button">
        <span className="avatar">{INDIAN_ADMIN.initials}</span>
        <span className="profile-copy"><strong>{INDIAN_ADMIN.name}</strong><small>{INDIAN_ADMIN.role}</small></span>
        <Icon name="more" size={18} className="profile-more" />
      </button>
      <button className="collapse-button" onClick={onToggleCollapse} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}><Icon name="chevron" size={16} /></button>
    </aside>
  )
}
