import './Header.css'
import BabySelector from './BabySelector'
import { isPremium } from '../utils/subscriptionUtils'

/**
 * Header Component - Unified navigation header for all pages
 * Provides consistent styling and navigation across the app
 */
function Header({
  title,
  babies,
  activeBabyId,
  onSelectBaby,
  onAddBaby,
  actions = [],
  showBabySelector = true,
  onUpgrade
}) {
  const isUserPremium = isPremium()

  return (
    <header className="app-header">
      <div className="header-container">
        {/* Left section: Title and Baby Selector */}
        <div className="header-left">
          <h1 className="header-title">{title}</h1>
          {showBabySelector && babies && babies.length > 0 && (
            <BabySelector
              babies={babies}
              activeBabyId={activeBabyId}
              onSelectBaby={onSelectBaby}
              onAddBaby={onAddBaby}
            />
          )}
        </div>

        {/* Right section: Action buttons */}
        <div className="header-actions">
          {!isUserPremium && onUpgrade && (
            <button
              className="header-btn btn-upgrade"
              onClick={onUpgrade}
              title="Upgrade to Premium"
              aria-label="Upgrade to Premium"
            >
              ✨ Premium
            </button>
          )}
          {isUserPremium && (
            <span className="premium-badge-header">✨ Premium</span>
          )}
          {actions.length > 0 && actions.map((action, idx) => (
            <button
              key={idx}
              className={`header-btn ${action.className || ''}`}
              onClick={action.onClick}
              title={action.title}
              aria-label={action.title}
            >
              {action.icon}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}

export default Header
