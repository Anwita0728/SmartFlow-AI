import Icon from './Icon.jsx'
import './PageFrame.css'

export default function PageFrame({ eyebrow, title, description, children, action }) {
  return (
    <div className="operational-page">
      <section className="page-intro">
        <div>
          {eyebrow && <div className="eyebrow"><span className="eyebrow-pulse" /> {eyebrow}</div>}
          <h1>{title}<span>.</span></h1>
          {description && <p className="welcome-subtitle">{description}</p>}
        </div>
        {action && <div className="page-intro-action">{action}</div>}
      </section>
      {children}
      <footer className="dashboard-footer"><span>SMARTFLOW <b>AI</b> <i>·</i> CITY INTELLIGENCE PLATFORM</span><span><i className="tiny-dot dot-green" /> All systems operational</span></footer>
    </div>
  )
}

export function PagePanel({ eyebrow, title, action, children, className = '' }) {
  return (
    <section className={`panel workspace-panel ${className}`}>
      {(eyebrow || title || action) && <div className="workspace-panel-header"><div>{eyebrow && <div className="section-kicker">{eyebrow}</div>}{title && <h2>{title}</h2>}</div>{action}</div>}
      {children}
    </section>
  )
}

export function PageAction({ children, onClick, icon = 'arrow', type = 'button', disabled = false }) {
  return <button className="workspace-action" type={type} onClick={onClick} disabled={disabled}>{children}{icon && <Icon name={icon} size={14} />}</button>
}
