import { useState } from 'react'
import { mlToOz, lbsToKg } from '../utils/analytics'
import { formatTime } from '../utils/dateTime'
import { ACTIVITY_CONFIG, DIAPER_TYPES, DIAPER_EMOJIS, ACTIVITY_TYPES, OTHER_ACTIVITY_CONFIG } from '../constants/activity'
import './ActivityHistory.css'

function ActivityHistory({ activities, selectedDate, onDeleteActivity, onEditActivity, volumeUnit = 'oz', weightUnit = 'lbs' }) {
  const [selectedFilter, setSelectedFilter] = useState(null)

  let todayActivities = activities
    .filter(activity => activity.date === selectedDate)
    .sort((a, b) => {
      const timeA = a.time || '00:00'
      const timeB = b.time || '00:00'
      return timeB.localeCompare(timeA)
    })

  // Apply type filter if selected
  if (selectedFilter) {
    todayActivities = todayActivities.filter(activity => activity.type === selectedFilter)
  }

  const getActivityDetails = (activity) => {
    switch (activity.type) {
      case 'feeding': {
        if (!activity.amount) return 'Completed'
        const feedingAmount = volumeUnit === 'oz' ? mlToOz(activity.amount) : activity.amount
        return `${feedingAmount}${volumeUnit}`
      }
      case 'breastfeeding': {
        const parts = []
        if (activity.leftDuration) {
          parts.push(`L: ${activity.leftDuration}min`)
        }
        if (activity.rightDuration) {
          parts.push(`R: ${activity.rightDuration}min`)
        }
        if (parts.length > 0) {
          return parts.join(' | ')
        }
        return 'Completed'
      }
      case 'diaper': {
        const diaperLabels = {
          wet: 'Wet',
          dirty: 'Dirty',
          mixed: 'Mixed',
          dry: 'Dry',
        }
        const type = activity.diaperType || DIAPER_TYPES.MIXED
        return `${DIAPER_EMOJIS[type]} ${diaperLabels[type]}`
      }
      case 'pumping': {
        const pumpParts = []
        if (activity.leftDuration || activity.leftAmount) {
          const leftAmt = activity.leftAmount ? (volumeUnit === 'oz' ? mlToOz(activity.leftAmount) : activity.leftAmount) : ''
          const leftDur = activity.leftDuration ? `${activity.leftDuration}min` : ''
          pumpParts.push(`L: ${[leftDur, leftAmt && `${leftAmt}${volumeUnit}`].filter(Boolean).join(', ')}`)
        }
        if (activity.rightDuration || activity.rightAmount) {
          const rightAmt = activity.rightAmount ? (volumeUnit === 'oz' ? mlToOz(activity.rightAmount) : activity.rightAmount) : ''
          const rightDur = activity.rightDuration ? `${activity.rightDuration}min` : ''
          pumpParts.push(`R: ${[rightDur, rightAmt && `${rightAmt}${volumeUnit}`].filter(Boolean).join(', ')}`)
        }
        if (pumpParts.length > 0) {
          const total = activity.amount ? (volumeUnit === 'oz' ? mlToOz(activity.amount) : activity.amount) : null
          return pumpParts.join(' | ') + (total ? ` (Total: ${total}${volumeUnit})` : '')
        }
        const pumpAmount = volumeUnit === 'oz' ? mlToOz(activity.amount) : activity.amount
        return `${pumpAmount}${volumeUnit}`
      }
      case 'sleep': {
        const hours = Math.floor(activity.duration / 60)
        const mins = activity.duration % 60
        return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
      }
      case 'temperature':
        return `${activity.temperature}°F`
      case 'growth': {
        const growthParts = []
        if (activity.weight) {
          const weightDisplay = weightUnit === 'kg' ? lbsToKg(activity.weight) : activity.weight
          growthParts.push(`${weightDisplay}${weightUnit}`)
        }
        if (activity.length) {
          growthParts.push(`${activity.length}"`)
        }
        if (activity.headCircumference) {
          growthParts.push(`${activity.headCircumference}" HC`)
        }
        if (activity.bmi) {
          growthParts.push(`BMI: ${activity.bmi}`)
        }
        return growthParts.length > 0 ? growthParts.join(' • ') : 'Recorded'
      }
      case 'mood':
        return `${ACTIVITY_CONFIG.mood.icon} ${activity.mood.charAt(0).toUpperCase() + activity.mood.slice(1)}`
      case 'medication':
        return activity.medicationName && activity.amount
          ? `${activity.medicationName} - ${activity.amount}`
          : activity.medicationName
            ? activity.medicationName
            : activity.amount
              ? activity.amount
              : 'Recorded'
      case 'other': {
        const otherConfig = OTHER_ACTIVITY_CONFIG[activity.otherActivityType]
        return otherConfig ? `${otherConfig.icon} ${otherConfig.label}` : 'Other Activity'
      }
      default:
        return 'Recorded'
    }
  }

  return (
    <div className="activity-history">
      <div className="activity-history-header">
        <h3>Activity Log</h3>
      </div>

      <div className="activity-filter-container">
        <button
          className={`filter-btn ${selectedFilter === null ? 'active' : ''}`}
          onClick={() => setSelectedFilter(null)}
        >
          All Activities
        </button>
        {Object.values(ACTIVITY_TYPES).map(type => (
          <button
            key={type}
            className={`filter-btn ${selectedFilter === type ? 'active' : ''}`}
            onClick={() => setSelectedFilter(type)}
            title={ACTIVITY_CONFIG[type]?.label}
          >
            {ACTIVITY_CONFIG[type]?.icon || '•'}
          </button>
        ))}
      </div>

      {todayActivities.length === 0 ? (
        <div className="empty-state">
          <p>No activities recorded for this date yet.</p>
          <p className="empty-hint">Add your first activity to get started!</p>
        </div>
      ) : (
        <div className="activities-list">
          {todayActivities.map(activity => (
            <div key={activity.id} className="activity-item">
              <div className="activity-item-left">
                <span className="activity-item-icon">
                  {ACTIVITY_CONFIG[activity.type]?.icon || '•'}
                </span>
                <div className="activity-item-details">
                  <div className="activity-item-title">
                    {ACTIVITY_CONFIG[activity.type]?.label || activity.type}
                    {activity.milestone && <span className="milestone-tag">🎉 {activity.milestone}</span>}
                  </div>
                  <div className="activity-item-meta">
                    <span className="time">{formatTime(activity.time)}</span>
                    {activity.loggedBy && (
                      <span className="logged-by">👤 {activity.loggedBy}</span>
                    )}
                    {activity.notes && <span className="notes">{activity.notes}</span>}
                  </div>
                  {activity.photos && activity.photos.length > 0 && (
                    <div className="activity-photos">
                      {activity.photos.map((photo) => (
                        <div key={photo.id} className="activity-photo-thumb">
                          <img src={photo.thumbnail} alt={photo.caption || 'Photo'} />
                        </div>
                      ))}
                      {activity.photos.length > 3 && (
                        <div className="photo-count-badge">+{activity.photos.length - 3}</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="activity-item-right">
                <span className="activity-item-value">
                  {getActivityDetails(activity)}
                </span>
                <button
                  className="btn-edit"
                  onClick={() => onEditActivity && onEditActivity(activity)}
                  title="Edit"
                  aria-label={`Edit ${ACTIVITY_CONFIG[activity.type]?.label || activity.type} activity`}
                >
                  ✎
                </button>
                <button
                  className="btn-delete"
                  onClick={() => onDeleteActivity(activity.id)}
                  title="Delete"
                  aria-label={`Delete ${ACTIVITY_CONFIG[activity.type]?.label || activity.type} activity`}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default ActivityHistory
