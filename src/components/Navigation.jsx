import './Navigation.css'
import { isPremium } from '../utils/subscriptionUtils'

/**
 * Navigation Component - Modern navigation system for the app
 * Features both sidebar (desktop) and bottom nav (mobile)
 */
function Navigation({ currentPage, onNavigate, onSettings, onLogout, onUpgrade }) {
  const isUserPremium = isPremium()
  const navItems = [
    { id: 'home', icon: '🏠', label: 'Home', title: 'Dashboard' },
    { id: 'analytics', icon: '📊', label: 'Analytics', title: 'Analytics & Charts' },
    { id: 'growth', icon: '📏', label: 'Growth', title: 'Growth Charts' },
    { id: 'health', icon: '💊', label: 'Health', title: 'Health Tracker' },
    { id: 'milestones', icon: '🎯', label: 'Milestones', title: 'Milestone Tracker' },
    { id: 'photos', icon: '📸', label: 'Photos', title: 'Photo Timeline' },
    { id: 'ai-insights', icon: '🧠', label: 'AI Insights', title: 'AI Health Predictions', premium: true },
    { id: 'sleep-predictor', icon: '😴', label: 'Smart Sleep', title: 'Smart Sleep Predictions', premium: true },
  ]

  return (
    <>
      {/* Desktop Sidebar Navigation */}
      <aside className="sidebar-nav">
        <div className="sidebar-content">
          <div className="sidebar-header">
            <div className="logo">
              <span className="logo-icon">👶</span>
              <span className="logo-text">BabyLog</span>
            </div>
          </div>

          <nav className="sidebar-menu">
            {navItems.map(item => (
              <button
                key={item.id}
                className={`nav-item ${currentPage === item.id ? 'active' : ''} ${item.premium && !isUserPremium ? 'premium-locked' : ''}`}
                onClick={() => {
                  if (item.premium && !isUserPremium) {
                    if (onUpgrade) onUpgrade()
                  } else {
                    onNavigate(item.id)
                  }
                }}
                title={item.premium && !isUserPremium ? `${item.title} (Premium Only)` : item.title}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
                {item.premium && !isUserPremium && <span className="premium-lock">🔒</span>}
              </button>
            ))}
          </nav>

          <div className="sidebar-footer">
            <button
              className="nav-item settings"
              onClick={onSettings}
              title="Settings"
              aria-label="Open settings"
            >
              <span className="nav-icon">⚙️</span>
              <span className="nav-label">Settings</span>
            </button>
            <button
              className="nav-item logout"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign out of your account"
            >
              <span className="nav-icon">🚪</span>
              <span className="nav-label">Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav" aria-label="Primary navigation">
        {navItems.map(item => (
          <button
            key={item.id}
            className={`bottom-nav-item ${currentPage === item.id ? 'active' : ''} ${item.premium && !isUserPremium ? 'premium-locked' : ''}`}
            onClick={() => {
              if (item.premium && !isUserPremium) {
                if (onUpgrade) onUpgrade()
              } else {
                onNavigate(item.id)
              }
            }}
            title={item.premium && !isUserPremium ? `${item.title} (Premium Only)` : item.title}
            aria-label={item.title}
            aria-current={currentPage === item.id ? 'page' : undefined}
          >
            <span className="bottom-nav-icon">
              {item.icon}
              {item.premium && !isUserPremium && <span className="mini-lock">🔒</span>}
            </span>
            <span className="bottom-nav-label">{item.label}</span>
          </button>
        ))}
        <button
          className="bottom-nav-item"
          onClick={onSettings}
          title="Settings"
          aria-label="Open settings"
        >
          <span className="bottom-nav-icon">⚙️</span>
          <span className="bottom-nav-label">Settings</span>
        </button>
      </nav>
    </>
  )
}

export default Navigation
