import {
  Bell,
  ChevronDown,
  Home,
  Maximize2,
  MapPin,
  Menu,
  Power,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import kloudspotLogo from '../assets/kloudspot-logo.png'
import { useAuth } from '../auth/AuthContext'
import { useWorkspace } from '../context/WorkspaceContext'
import { formatAlertTimestamp } from '../utils/format'

const navItems = [
  { to: '/overview', label: 'Overview', icon: Home },
  { to: '/entries', label: 'Crowd Entries', icon: Maximize2 },
]

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [lang, setLang] = useState('En')
  const { logout } = useAuth()
  const {
    sites,
    siteId,
    setSiteId,
    socketStatus,
    alerts,
    unreadAlerts,
    clearUnreadAlerts,
    simState,
    simBusy,
    isAdmin,
    startSimulation,
    stopSimulation,
  } = useWorkspace()
  const navigate = useNavigate()

  const signOut = () => {
    logout()
    navigate('/login')
  }

  const openAlerts = () => {
    setAlertsOpen(true)
    clearUnreadAlerts()
  }

  return (
    <div className={`app-layout figma-layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <img className="logo-mark" src={kloudspotLogo} alt="Kloudspot" />
          <span className="brand-text">kloudspot</span>
          <button
            type="button"
            className="sidebar-collapse-btn"
            aria-label="Toggle sidebar"
            onClick={() => {
              if (menuOpen) setMenuOpen(false)
              else setSidebarCollapsed((prev) => !prev)
            }}
          >
            <Menu size={18} />
          </button>
        </div>

        <nav>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={label}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}
        </nav>

        <button className="logout-button" onClick={signOut} title="Logout">
          <Power size={18} />
          <span className="nav-label">Logout</span>
        </button>
      </aside>

      {menuOpen && (
        <button
          className="backdrop"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <button
            className="menu-button"
            aria-label="Open navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="workspace-title">Crowd Solutions</div>
          <span className="header-divider" />

          <label className="site-picker">
            <MapPin size={16} />
            <select
              aria-label="Current site"
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              disabled={!sites.length}
            >
              {sites.length ? (
                sites.map((site) => (
                  <option key={site.siteId} value={site.siteId}>
                    {site.name}
                  </option>
                ))
              ) : (
                <option value="">Loading sites…</option>
              )}
            </select>
            <ChevronDown size={15} />
          </label>

          <div className="topbar-spacer" />

          <span
            className={`sim-pill ${socketStatus === 'live' ? 'running' : ''}`}
            title={`Socket.IO: ${socketStatus}`}
          >
            <i className={`sim-dot ${socketStatus === 'live' ? 'live' : ''}`} />
            {socketStatus === 'live'
              ? 'Live'
              : socketStatus === 'connecting'
                ? 'Connecting…'
                : socketStatus === 'reconnecting'
                  ? 'Reconnecting…'
                  : 'Offline'}
          </span>

          {isAdmin && (
            <button
              type="button"
              className={`sim-pill ${simState === 'running' ? 'running' : ''}`}
              onClick={simState === 'running' ? stopSimulation : startSimulation}
              disabled={simBusy}
            >
              {simState === 'running' ? 'Stop Sim' : 'Start Sim'}
            </button>
          )}

          <div className="language-picker" role="group" aria-label="Language">
            <button
              type="button"
              className={lang === 'En' ? 'active' : ''}
              onClick={() => setLang('En')}
            >
              En
            </button>
            <button
              type="button"
              className={lang === 'Ar' ? 'active' : ''}
              onClick={() => setLang('Ar')}
            >
              ع
            </button>
          </div>

          <button
            type="button"
            className="notification-button"
            aria-label="Open alerts"
            onClick={openAlerts}
          >
            <Bell size={20} />
            {(unreadAlerts > 0 || alerts.length > 0) && <i />}
          </button>

          <div className="user-avatar" title="Signed in user">
            KS
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>
      </main>

      {alertsOpen && (
        <>
          <button
            type="button"
            className="alerts-backdrop"
            aria-label="Close alerts"
            onClick={() => setAlertsOpen(false)}
          />
          <aside className="alerts-drawer" aria-label="Alerts">
            <header>
              <h2>Alerts</h2>
              <button
                type="button"
                aria-label="Close alerts"
                onClick={() => setAlertsOpen(false)}
              >
                <X size={20} />
              </button>
            </header>

            {alerts.length ? (
              <div className="alert-list">
                {alerts.map((alert, idx) => (
                  <article
                    key={alert.id}
                    className={`alert-card ${idx === 0 ? 'latest' : ''}`}
                  >
                    <small>{formatAlertTimestamp(alert.timestamp)}</small>
                    <strong>{alert.title}</strong>
                    <p>
                      <MapPin size={13} />
                      <span>{alert.zoneName}</span>
                    </p>
                    <span className={`severity ${alert.severity}`}>
                      {alert.severity}
                    </span>
                  </article>
                ))}
              </div>
            ) : (
              <div className="alerts-empty">
                <p>No live alerts received yet.</p>
                <p>
                  Socket status: <strong>{socketStatus}</strong>
                </p>
                {isAdmin && simState !== 'running' && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={startSimulation}
                    disabled={simBusy}
                  >
                    Start live simulation
                  </button>
                )}
              </div>
            )}
          </aside>
        </>
      )}
    </div>
  )
}
