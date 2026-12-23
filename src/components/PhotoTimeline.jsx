import { useState, useMemo } from 'react'
import { formatDate, formatTime, getTodayString } from '../utils/dateTime'
import { groupPhotosByDate, groupPhotosByMonth, getWeekStartDate, filterPhotosByDateRange, getMonthDateRange } from '../utils/photoUtils'
import { ACTIVITY_CONFIG, OTHER_ACTIVITY_CONFIG } from '../constants/activity'
import './PhotoTimeline.css'

function PhotoTimeline({ activities, onPhotoClick, onGenerateCollage }) {
  const [viewMode, setViewMode] = useState('daily') // 'daily', 'weekly', 'monthly'
  const [selectedDate, setSelectedDate] = useState(getTodayString())
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().substring(0, 7))

  // Extract all photos from activities
  const allPhotos = useMemo(() => {
    const photos = []
    activities.forEach(activity => {
      if (activity.photos && activity.photos.length > 0) {
        activity.photos.forEach(photo => {
          photos.push({
            ...photo,
            activityId: activity.id,
            activityType: activity.type,
            activityDate: activity.date,
            activityTime: activity.time,
            milestone: activity.milestone,
            notes: activity.notes,
            otherActivityType: activity.otherActivityType
          })
        })
      }
    })
    return photos.sort((a, b) => {
      const dateA = new Date(a.activityDate + 'T' + (a.activityTime || '00:00'))
      const dateB = new Date(b.activityDate + 'T' + (b.activityTime || '00:00'))
      return dateB - dateA // Most recent first
    })
  }, [activities])

  // Group photos based on view mode
  const groupedPhotos = useMemo(() => {
    if (viewMode === 'daily') {
      return groupPhotosByDate(allPhotos)
    } else if (viewMode === 'weekly') {
      const grouped = {}
      allPhotos.forEach(photo => {
        const weekStart = getWeekStartDate(photo.activityDate)
        if (!grouped[weekStart]) {
          grouped[weekStart] = []
        }
        grouped[weekStart].push(photo)
      })
      return grouped
    } else if (viewMode === 'monthly') {
      return groupPhotosByMonth(allPhotos)
    }
    return {}
  }, [allPhotos, viewMode])

  // Get photos for current selection
  const displayPhotos = useMemo(() => {
    if (viewMode === 'daily') {
      return groupedPhotos[selectedDate] || []
    } else if (viewMode === 'weekly') {
      const weekStart = getWeekStartDate(selectedDate)
      return groupedPhotos[weekStart] || []
    } else if (viewMode === 'monthly') {
      return groupedPhotos[selectedMonth] || []
    }
    return []
  }, [groupedPhotos, viewMode, selectedDate, selectedMonth])

  const getActivityIcon = (photo) => {
    if (photo.activityType === 'other' && photo.otherActivityType) {
      return OTHER_ACTIVITY_CONFIG[photo.otherActivityType]?.icon || '🎯'
    }
    return ACTIVITY_CONFIG[photo.activityType]?.icon || '📝'
  }

  const getActivityLabel = (photo) => {
    if (photo.activityType === 'other' && photo.otherActivityType) {
      return OTHER_ACTIVITY_CONFIG[photo.otherActivityType]?.label || 'Other'
    }
    return ACTIVITY_CONFIG[photo.activityType]?.label || photo.activityType
  }

  const handlePrevious = () => {
    if (viewMode === 'daily') {
      const date = new Date(selectedDate)
      date.setDate(date.getDate() - 1)
      setSelectedDate(date.toISOString().split('T')[0])
    } else if (viewMode === 'weekly') {
      const date = new Date(selectedDate)
      date.setDate(date.getDate() - 7)
      setSelectedDate(date.toISOString().split('T')[0])
    } else if (viewMode === 'monthly') {
      const [year, month] = selectedMonth.split('-').map(Number)
      const date = new Date(year, month - 2, 1) // Go back one month
      setSelectedMonth(date.toISOString().substring(0, 7))
    }
  }

  const handleNext = () => {
    if (viewMode === 'daily') {
      const date = new Date(selectedDate)
      date.setDate(date.getDate() + 1)
      setSelectedDate(date.toISOString().split('T')[0])
    } else if (viewMode === 'weekly') {
      const date = new Date(selectedDate)
      date.setDate(date.getDate() + 7)
      setSelectedDate(date.toISOString().split('T')[0])
    } else if (viewMode === 'monthly') {
      const [year, month] = selectedMonth.split('-').map(Number)
      const date = new Date(year, month, 1) // Go forward one month
      setSelectedMonth(date.toISOString().substring(0, 7))
    }
  }

  const handleToday = () => {
    const today = getTodayString()
    setSelectedDate(today)
    setSelectedMonth(today.substring(0, 7))
  }

  const getDateRangeLabel = () => {
    if (viewMode === 'daily') {
      return formatDate(selectedDate)
    } else if (viewMode === 'weekly') {
      const weekStart = new Date(getWeekStartDate(selectedDate))
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekEnd.getDate() + 6)
      return `${formatDate(weekStart.toISOString().split('T')[0])} - ${formatDate(weekEnd.toISOString().split('T')[0])}`
    } else if (viewMode === 'monthly') {
      const [year, month] = selectedMonth.split('-').map(Number)
      const monthName = new Date(year, month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      return monthName
    }
    return ''
  }

  return (
    <div className="photo-timeline">
      <div className="timeline-header">
        <h2>📸 Photo Timeline</h2>
        <div className="timeline-stats">
          <span className="stat-badge">{allPhotos.length} Total Photos</span>
          <span className="stat-badge">{Object.keys(groupedPhotos).length} {viewMode === 'daily' ? 'Days' : viewMode === 'weekly' ? 'Weeks' : 'Months'}</span>
        </div>
      </div>

      <div className="timeline-controls">
        <div className="view-mode-selector">
          <button
            className={`view-mode-btn ${viewMode === 'daily' ? 'active' : ''}`}
            onClick={() => setViewMode('daily')}
          >
            Daily
          </button>
          <button
            className={`view-mode-btn ${viewMode === 'weekly' ? 'active' : ''}`}
            onClick={() => setViewMode('weekly')}
          >
            Weekly
          </button>
          <button
            className={`view-mode-btn ${viewMode === 'monthly' ? 'active' : ''}`}
            onClick={() => setViewMode('monthly')}
          >
            Monthly
          </button>
        </div>

        <div className="date-navigation">
          <button className="nav-btn" onClick={handlePrevious} title="Previous">
            ‹
          </button>
          <div className="photo-date-label">{getDateRangeLabel()}</div>
          <button className="nav-btn" onClick={handleNext} title="Next">
            ›
          </button>
          <button className="photo-btn-today" onClick={handleToday}>
            Today
          </button>
        </div>

        {displayPhotos.length > 0 && viewMode === 'monthly' && (
          <button
            className="btn-generate-collage"
            onClick={() => onGenerateCollage && onGenerateCollage(displayPhotos, selectedMonth)}
          >
            🎨 Generate Monthly Collage
          </button>
        )}
      </div>

      {displayPhotos.length === 0 ? (
        <div className="no-photos">
          <div className="no-photos-icon">📷</div>
          <p>No photos for this {viewMode === 'daily' ? 'day' : viewMode === 'weekly' ? 'week' : 'month'}</p>
          <small>Add photos to activities to see them here</small>
        </div>
      ) : (
        <div className="photo-grid">
          {displayPhotos.map((photo) => (
            <div
              key={photo.id}
              className="photo-card"
              onClick={() => onPhotoClick && onPhotoClick(photo)}
            >
              <div className="photo-image-container">
                <img src={photo.thumbnail || photo.image} alt={photo.caption || 'Baby photo'} />
                {photo.milestone && (
                  <div className="milestone-badge">🎉 {photo.milestone}</div>
                )}
              </div>
              <div className="photo-info">
                <div className="photo-meta">
                  <span className="activity-tag">
                    {getActivityIcon(photo)} {getActivityLabel(photo)}
                  </span>
                  <span className="photo-time">
                    {new Date(photo.activityDate + 'T' + (photo.activityTime || '00:00')).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </span>
                </div>
                {photo.caption && (
                  <p className="photo-caption">{photo.caption}</p>
                )}
                {photo.notes && !photo.caption && (
                  <p className="photo-notes">{photo.notes.substring(0, 60)}{photo.notes.length > 60 ? '...' : ''}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default PhotoTimeline
