import { useState } from 'react'
import './Dashboard.css'
import { mlToOz, lbsToKg } from '../utils/analytics'
import { formatDate, getTimeSinceActivity } from '../utils/dateTime'
import { getDiaperEmojiString, getActivityIcon } from '../utils/activityUtils'
import { ACTIVITY_CONFIG, DEFAULT_PINNED_ACTIVITIES, DIAPER_TYPES } from '../constants/activity'
import { getGrowthPercentile, calculateAgeInMonths } from '../utils/growthUtils'
import { MEASUREMENT_TYPES } from '../constants/growthData'
import StatCard from './StatCard'

function Dashboard({ activities, selectedDate, babyName, babyBirthDate, babyGender = 'boy', volumeUnit = 'oz', weightUnit = 'lbs', onCardClick, pinnedActivities = DEFAULT_PINNED_ACTIVITIES, onCustomize, onOpenReport, onPinnedActivitiesChange }) {
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [orderedActivities, setOrderedActivities] = useState(pinnedActivities)

  // Update ordered activities when pinnedActivities prop changes
  if (JSON.stringify(orderedActivities) !== JSON.stringify(pinnedActivities)) {
    setOrderedActivities(pinnedActivities)
  }

  // Map boy/girl to male/female for WHO data
  const whoGender = babyGender === 'girl' ? 'female' : 'male'
  const todayActivities = activities.filter(activity => activity.date === selectedDate)

  // Helper to get time since last activity of a given type
  const getTimeSinceLastActivity = (activityType) => {
    const allActivities = activities.filter(a => a.type === activityType)
    if (allActivities.length === 0) return null

    // Get the most recent activity
    const lastActivity = allActivities.reduce((latest, current) => {
      const latestTime = new Date(latest.date + 'T' + (latest.time || '00:00'))
      const currentTime = new Date(current.date + 'T' + (current.time || '00:00'))
      return currentTime > latestTime ? current : latest
    })

    return getTimeSinceActivity(lastActivity.date, lastActivity.time || '00:00')
  }

  // Calculate stats for selected date
  const stats = {
    feedings: todayActivities.filter(a => a.type === 'feeding').length,
    totalMilk: todayActivities
      .filter(a => a.type === 'feeding')
      .reduce((sum, a) => sum + (parseFloat(a.amount) || 0), 0),
    diaperChanges: todayActivities.filter(a => a.type === 'diaper').length,
    diaperTypes: {
      wet: todayActivities.filter(a => a.type === 'diaper' && a.diaperType === DIAPER_TYPES.wet).length,
      dirty: todayActivities.filter(a => a.type === 'diaper' && a.diaperType === DIAPER_TYPES.dirty).length,
      mixed: todayActivities.filter(a => a.type === 'diaper' && a.diaperType === DIAPER_TYPES.mixed).length,
      dry: todayActivities.filter(a => a.type === 'diaper' && a.diaperType === DIAPER_TYPES.dry).length,
    },
    pumpedMilk: todayActivities
      .filter(a => a.type === 'pumping')
      .reduce((sum, a) => sum + (parseFloat(a.amount) || 0), 0),
    sleepMinutes: todayActivities
      .filter(a => a.type === 'sleep')
      .reduce((sum, a) => sum + (parseFloat(a.duration) || 0), 0),
    temperature: todayActivities.find(a => a.type === 'temperature')?.temperature || null,
    growth: todayActivities.find(a => a.type === 'growth'),
    mood: todayActivities.find(a => a.type === 'mood'),
    medications: todayActivities.filter(a => a.type === 'medication'),
  }

  const sleepHours = Math.floor(stats.sleepMinutes / 60)
  const sleepMins = stats.sleepMinutes % 60
  const displayMilk = volumeUnit === 'oz' ? mlToOz(stats.totalMilk) : stats.totalMilk
  const displayPumpedMilk = volumeUnit === 'oz' ? mlToOz(stats.pumpedMilk) : stats.pumpedMilk

  // Format diaper breakdown with emojis and counts
  const getDiaperBreakdown = () => {
    const parts = []
    if (stats.diaperTypes.wet > 0) parts.push(`💧${stats.diaperTypes.wet}`)
    if (stats.diaperTypes.dirty > 0) parts.push(`💩${stats.diaperTypes.dirty}`)
    if (stats.diaperTypes.mixed > 0) parts.push(`🟫${stats.diaperTypes.mixed}`)
    if (stats.diaperTypes.dry > 0) parts.push(`🏜️${stats.diaperTypes.dry}`)
    return parts.length > 0 ? parts.join(' • ') : 'No details'
  }

  // Drag and drop handlers
  const handleDragStart = (e, index) => {
    setDraggedIndex(index)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = (e, dropIndex) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === dropIndex) return

    const newOrder = [...orderedActivities]
    const [draggedItem] = newOrder.splice(draggedIndex, 1)
    newOrder.splice(dropIndex, 0, draggedItem)

    setOrderedActivities(newOrder)
    setDraggedIndex(null)

    if (onPinnedActivitiesChange) {
      onPinnedActivitiesChange(newOrder)
    }
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
  }

  // Render a card based on activity type
  const renderCard = (activityType, index) => {
    switch (activityType) {
      case 'feeding':
        return (
          <div
            key={activityType}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            style={{ cursor: 'move' }}
          >
            <StatCard
              icon="🍼"
              label="Feedings"
              value={stats.feedings}
              subText={[`${displayMilk}${volumeUnit} total`, `${getTimeSinceLastActivity('feeding') || 'Never'}`]}
              color="primary"
              onClick={() => onCardClick && onCardClick('feeding')}
            />
          </div>
        )
      case 'diaper':
        return (
          <div
            key={activityType}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            style={{ cursor: 'move' }}
          >
            <StatCard
              icon="💩"
              label="Diaper Changes"
              value={stats.diaperChanges}
              subText={[`${getDiaperBreakdown()}`, `${getTimeSinceLastActivity('diaper') || 'Never'}`]}
              color="secondary"
              onClick={() => onCardClick && onCardClick('diaper')}
            />
          </div>
        )
      case 'pumping':
        return (
          <div
            key={activityType}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            style={{ cursor: 'move' }}
          >
            <StatCard
              icon="💪"
              label="Milk Pumped"
              value={`${displayPumpedMilk}${volumeUnit}`}
              subText={`${getTimeSinceLastActivity('pumping') || 'Never'}`}
              color="accent"
              onClick={() => onCardClick && onCardClick('pumping')}
            />
          </div>
        )
      case 'sleep':
        return (
          <div
            key={activityType}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            style={{ cursor: 'move' }}
          >
            <StatCard
              icon="😴"
              label="Sleep"
              value={sleepHours > 0 ? `${sleepHours}h ${sleepMins}m` : `${sleepMins}m`}
              subText={`${getTimeSinceLastActivity('sleep') || 'Never'}`}
              color="info"
              onClick={() => onCardClick && onCardClick('sleep')}
            />
          </div>
        )
      case 'breastfeeding':
        return (
          <div
            key={activityType}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            style={{ cursor: 'move' }}
          >
            <StatCard
              icon="🤱"
              label="Breastfeeding"
              value={`${todayActivities.filter(a => a.type === 'breastfeeding').reduce((sum, a) => sum + (parseFloat(a.leftDuration || 0) + parseFloat(a.rightDuration || 0)), 0) || 0}m`}
              subText={[`${todayActivities.filter(a => a.type === 'breastfeeding').length} session(s)`, `${getTimeSinceLastActivity('breastfeeding') || 'Never'}`]}
              color="secondary"
              onClick={() => onCardClick && onCardClick('breastfeeding')}
            />
          </div>
        )
      case 'temperature':
        return (
          <div
            key={activityType}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            style={{ cursor: 'move' }}
          >
            <StatCard
              icon="🌡️"
              label="Temperature"
              value={stats.temperature ? `${stats.temperature}°F` : '—'}
              subText={[`${getTimeSinceLastActivity('temperature') || 'Never'}`, stats.temperature ? `${parseFloat(stats.temperature) <= 100.4 ? 'Normal' : 'Elevated'}` : 'Not recorded']}
              color="warning"
              onClick={() => onCardClick && onCardClick('temperature')}
            />
          </div>
        )
      case 'growth': {
        if (!stats.growth) {
          return (
            <div
              key={activityType}
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              style={{ cursor: 'move' }}
            >
              <StatCard
                icon="📏"
                label="Growth"
                value="—"
                subText={`${getTimeSinceLastActivity('growth') || 'Not recorded'}`}
                color="success"
                onClick={() => onCardClick && onCardClick('growth')}
              />
            </div>
          )
        }

        const ageInMonths = calculateAgeInMonths(babyBirthDate, stats.growth.date)
        let percentileText = ''

        if (stats.growth.weight && babyBirthDate) {
          const weightValue = parseFloat(stats.growth.weight)
          const weightInKg = weightUnit === 'kg' ? weightValue : weightValue / 2.20462
          const percentileInfo = getGrowthPercentile(weightInKg, ageInMonths, MEASUREMENT_TYPES.WEIGHT, whoGender)
          percentileText = `${percentileInfo.percentile}th percentile`
        }

        const weightValue = parseFloat(stats.growth.weight)
        const lengthValue = parseFloat(stats.growth.length || stats.growth.height)
        const headValue = parseFloat(stats.growth.headCircumference || stats.growth.head)

        return (
          <div
            key={activityType}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            style={{ cursor: 'move' }}
          >
            <StatCard
              icon="📏"
              label="Growth"
              value={!isNaN(weightValue) ? `${(weightUnit === 'kg' ? lbsToKg(weightValue) : weightValue).toFixed(1)}${weightUnit}` : '—'}
              subText={[
                percentileText,
                !isNaN(lengthValue) ? `${lengthValue.toFixed(1)}"` : '',
                !isNaN(headValue) ? `${headValue.toFixed(1)}" HC` : ''
              ].filter(Boolean).join(' • ') || 'Recorded'}
              color="success"
              onClick={() => onCardClick && onCardClick('growth')}
            />
          </div>
        )
      }
      case 'mood':
        return (
          <div
            key={activityType}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            style={{ cursor: 'move' }}
          >
            <StatCard
              icon="😊"
              label="Mood"
              value={stats.mood ? stats.mood.mood.charAt(0).toUpperCase() + stats.mood.mood.slice(1) : '—'}
              subText={`${getTimeSinceLastActivity('mood') || 'Never'}`}
              color="accent"
              onClick={() => onCardClick && onCardClick('mood')}
            />
          </div>
        )
      case 'medication':
        return (
          <div
            key={activityType}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            style={{ cursor: 'move' }}
          >
            <StatCard
              icon="💊"
              label="Medication"
              value={stats.medications.length}
              subText={[`${stats.medications.length} dose(s) today`, `${getTimeSinceLastActivity('medication') || 'Never'}`]}
              color="primary"
              onClick={() => onCardClick && onCardClick('medication')}
            />
          </div>
        )
      case 'other':
        return (
          <div
            key={activityType}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            style={{ cursor: 'move' }}
          >
            <StatCard
              icon="🎯"
              label="Other Activities"
              value={todayActivities.filter(a => a.type === 'other').length}
              subText={[`${todayActivities.filter(a => a.type === 'other').length} activities today`, `${getTimeSinceLastActivity('other') || 'Never'}`]}
              color="info"
              onClick={() => onCardClick && onCardClick('other')}
            />
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2 className="dashboard-title">Summary</h2>
        <p className="dashboard-date">{formatDate(selectedDate)}</p>
        <div className="dashboard-buttons">
          <button className="btn-customize" onClick={() => onOpenReport && onOpenReport()} title="Generate report" aria-label="Generate activity report">📤</button>
          <button className="btn-customize" onClick={onCustomize} title="Customize dashboard" aria-label="Customize pinned activities on dashboard">⚙️</button>
        </div>
      </div>
      <div className="stats-grid">
        {orderedActivities.map((activityType, index) => renderCard(activityType, index))}
      </div>
    </div>
  )
}

export default Dashboard