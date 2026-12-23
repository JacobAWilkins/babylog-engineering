import './PremiumModal.css'
import { SUBSCRIPTION_PLANS, PREMIUM_FEATURES, SUBSCRIPTION_TIERS } from '../constants/subscription'
import { setSubscriptionTier } from '../utils/subscriptionUtils'

function PremiumModal({ onClose, onUpgrade }) {
  const handleUpgrade = (plan) => {
    // In a real app, this would integrate with Stripe or another payment processor
    // For demo purposes, we'll just set the tier to premium
    alert(`This would redirect to payment for ${plan.name} at $${plan.price}/${plan.interval}.\n\nFor demo purposes, upgrading to Premium!`)

    setSubscriptionTier(SUBSCRIPTION_TIERS.PREMIUM)

    if (onUpgrade) {
      onUpgrade(plan)
    }

    onClose()
  }

  return (
    <div className="premium-modal-overlay" onClick={onClose}>
      <div className="premium-modal" onClick={(e) => e.stopPropagation()}>
        <button className="premium-modal-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        <div className="premium-header">
          <div className="premium-badge">✨ Premium</div>
          <h2>Unlock All Features</h2>
          <p>Get the most out of your baby tracking experience</p>
        </div>

        <div className="premium-pricing">
          <div className="pricing-card">
            <div className="pricing-interval">Monthly</div>
            <div className="pricing-amount">
              <sup>$</sup>{SUBSCRIPTION_PLANS.MONTHLY.price}
            </div>
            <div className="pricing-period">per month</div>
            <button
              className="btn btn-primary"
              onClick={() => handleUpgrade(SUBSCRIPTION_PLANS.MONTHLY)}
            >
              Get Monthly
            </button>
          </div>

          <div className="pricing-card recommended">
            <div className="pricing-interval">Yearly</div>
            <div className="pricing-amount">
              <sup>$</sup>{SUBSCRIPTION_PLANS.YEARLY.price}
            </div>
            <div className="pricing-period">per year</div>
            <div className="pricing-savings">Save {SUBSCRIPTION_PLANS.YEARLY.savings}</div>
            <button
              className="btn btn-primary"
              onClick={() => handleUpgrade(SUBSCRIPTION_PLANS.YEARLY)}
            >
              Get Yearly
            </button>
          </div>
        </div>

        <div className="premium-features">
          <h3>Everything in Premium</h3>
          <div className="features-grid">
            {PREMIUM_FEATURES.map((feature, index) => (
              <div key={index} className="feature-item">
                <div className="feature-icon">{feature.icon}</div>
                <div className="feature-content">
                  <h4>{feature.title}</h4>
                  <p>{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="premium-footer">
          <p>7-day money-back guarantee • Cancel anytime</p>
          <p>
            <a href="#terms">Terms of Service</a> • <a href="#privacy">Privacy Policy</a>
          </p>
        </div>
      </div>
    </div>
  )
}

export default PremiumModal
