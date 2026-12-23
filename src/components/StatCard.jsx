import './StatCard.css'

function StatCard({ icon, label, value, subText, color = 'primary', onClick }) {
  // Handle both string and array formats for subText
  const subTextItems = Array.isArray(subText) ? subText : subText ? [subText] : []

  return (
    <div
      className={`stat-card stat-card--${color}`}
      onClick={onClick}
      role="button"
      tabIndex="0"
      style={{ cursor: onClick ? 'pointer' : 'default' }}
      onKeyPress={(e) => { if (onClick && (e.key === 'Enter' || e.key === ' ')) onClick() }}
    >
      <div className="stat-label">{label}</div>
      <div className="stat-main">
        <div className="stat-icon">{icon}</div>
        <div className="stat-content">
          <div className="stat-value">{value}</div>
          {subTextItems.length > 0 && (
            <div className="stat-subtext-container">
              {subTextItems.map((text, idx) => (
                <div key={idx} className="stat-subtext">{text}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default StatCard
