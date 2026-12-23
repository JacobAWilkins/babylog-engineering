import './PageHeader.css'
import BabySelector from './BabySelector'
import { isPremium } from '../utils/subscriptionUtils'

/**
 * PageHeader Component - Simple header for page content area
 * Works in conjunction with the main Navigation component
 */
function PageHeader({
  title,
  subtitle,
  babies,
  activeBabyId,
  onSelectBaby,
  onAddBaby,
  showBabySelector = true,
  actions = [],
  onUpgrade
}) {
  const isUserPremium = isPremium()

  return (
    <div className="page-header">
      <div className="page-header-content">
        <div className="page-header-left">
          <div className="page-title-section">
            <h1 className="page-title">{title}</h1>
            {subtitle && <p className="page-subtitle">{subtitle}</p>}
          </div>

          {showBabySelector && babies && babies.length > 0 && (
            <BabySelector
              babies={babies}
              activeBabyId={activeBabyId}
              onSelectBaby={onSelectBaby}
              onAddBaby={onAddBaby}
            />
          )}
        </div>

        <div className="page-header-actions">
          {!isUserPremium && onUpgrade && (
            <button
              className="page-action-btn btn-upgrade"
              onClick={onUpgrade}
              title="Upgrade to Premium"
              aria-label="Upgrade to Premium"
            >
              <span className="action-icon">✨</span>
              <span className="action-label">Premium</span>
            </button>
          )}
          {isUserPremium && (
            <span className="premium-badge-page">✨ Premium</span>
          )}
          {actions.length > 0 && actions.map((action) => (
            <button
              key={action.title}
              className={`page-action-btn ${action.className || ''}`}
              onClick={action.onClick}
              title={action.title}
              aria-label={action.title}
            >
              <span className="action-icon">{action.icon}</span>
              {action.label && <span className="action-label">{action.label}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default PageHeader
