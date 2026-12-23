import './DashboardCustomizer.css'

const AVAILABLE_ACTIVITIES = [
  { id: 'feeding', label: 'Feedings', icon: '🍼' },
  { id: 'diaper', label: 'Diaper Changes', icon: '💩' },
  { id: 'pumping', label: 'Milk Pumped', icon: '💪' },
  { id: 'sleep', label: 'Sleep', icon: '😴' },
  { id: 'breastfeeding', label: 'Breastfeeding', icon: '🤱' },
  { id: 'temperature', label: 'Temperature', icon: '🌡️' },
  { id: 'growth', label: 'Growth', icon: '📏' },
  { id: 'mood', label: 'Mood', icon: '😊' },
  { id: 'medication', label: 'Medication', icon: '💊' },
  { id: 'other', label: 'Other Activities', icon: '🎯' },
]

function DashboardCustomizer({ pinnedActivities, onSave, onClose }) {
  const handleTogglePin = (activityId) => {
    if (pinnedActivities.includes(activityId)) {
      // Remove if already pinned
      onSave(pinnedActivities.filter(id => id !== activityId))
    } else {
      // Add if not at max (4 activities)
      if (pinnedActivities.length < 4) {
        onSave([...pinnedActivities, activityId])
      }
    }
  }

  return (
    <div className="dashboard-customizer-overlay" onClick={onClose}>
      <div className="dashboard-customizer-modal" onClick={(e) => e.stopPropagation()}>
        <div className="customizer-header">
          <h2>Customize Dashboard</h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="customizer-content">
          <p className="customizer-description">
            Select up to 4 activity types to display on your dashboard
          </p>
          <p className="customizer-count">
            Selected: <span className={pinnedActivities.length === 4 ? 'full' : ''}>{pinnedActivities.length}</span> / 4
          </p>

          <div className="activity-grid">
            {AVAILABLE_ACTIVITIES.map(activity => (
              <button
                key={activity.id}
                className={`activity-option ${pinnedActivities.includes(activity.id) ? 'selected' : ''}`}
                onClick={() => handleTogglePin(activity.id)}
                disabled={!pinnedActivities.includes(activity.id) && pinnedActivities.length >= 4}
              >
                <div className="activity-option-icon">{activity.icon}</div>
                <div className="activity-option-label">{activity.label}</div>
                {pinnedActivities.includes(activity.id) && (
                  <div className="activity-option-pin">📌</div>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="customizer-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  )
}

export default DashboardCustomizer
