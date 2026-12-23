/**
 * Activity Utilities
 * Functions for activity data manipulation and formatting
 */

import { ACTIVITY_CONFIG, DIAPER_EMOJIS } from '../constants/activity'

/**
 * Get the emoji sequence for diaper breakdown
 * @param {Object} diaperBreakdown - Object with diaper type counts
 * @returns {string} Emoji string representation
 */
export const getDiaperEmojiString = (diaperBreakdown) => {
  if (!diaperBreakdown) return ''

  let emojis = ''

  // Handle wet diapers
  if (diaperBreakdown.wet) {
    emojis += DIAPER_EMOJIS.wet.repeat(diaperBreakdown.wet)
  }

  // Handle dirty diapers
  if (diaperBreakdown.dirty) {
    emojis += DIAPER_EMOJIS.dirty.repeat(diaperBreakdown.dirty)
  }

  // Handle both
  if (diaperBreakdown.both) {
    emojis += DIAPER_EMOJIS.both.repeat(diaperBreakdown.both)
  }

  return emojis
}

/**
 * Get the color for an activity type
 * @param {string} activityType - Type of activity
 * @returns {string} Hex color code
 */
export const getActivityColor = (activityType) => {
  return ACTIVITY_CONFIG[activityType]?.color || '#6366f1'
}

/**
 * Get the icon for an activity type
 * @param {string} activityType - Type of activity
 * @returns {string} Icon/emoji string
 */
export const getActivityIcon = (activityType) => {
  return ACTIVITY_CONFIG[activityType]?.icon || '•'
}

/**
 * Get the label for an activity type
 * @param {string} activityType - Type of activity
 * @returns {string} Human-readable label
 */
export const getActivityLabel = (activityType) => {
  return ACTIVITY_CONFIG[activityType]?.label || activityType
}

/**
 * Determine if the milk type is bottle (breast milk expressed or formula)
 * @param {string} milkType - Type of milk
 * @returns {boolean} True if bottle milk
 */
export const isBottleMilk = (milkType) => {
  return milkType === 'expressed' || milkType === 'formula'
}

/**
 * Calculate total baby age in various units
 * @param {string} birthDate - Birth date in YYYY-MM-DD format
 * @returns {Object} Age breakdown in days, weeks, months, and years
 */
export const calculateBabyAge = (birthDate) => {
  const today = new Date()
  const birth = new Date(birthDate + 'T00:00:00')
  const diffTime = today - birth
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

  return {
    days: diffDays,
    weeks: Math.floor(diffDays / 7),
    months: Math.floor(diffDays / 30),
    years: Math.floor(diffDays / 365),
  }
}

/**
 * Filter activities by date
 * @param {Array} activities - Array of activity objects
 * @param {string} filterDate - Date to filter by in YYYY-MM-DD format
 * @returns {Array} Filtered activities
 */
export const filterActivitiesByDate = (activities, filterDate) => {
  return activities.filter(activity => activity.date === filterDate)
}

/**
 * Sort activities by time (newest first)
 * @param {Array} activities - Array of activity objects
 * @returns {Array} Sorted activities
 */
export const sortActivitiesByTime = (activities) => {
  return [...activities].sort((a, b) => {
    const timeA = new Date(`${a.date}T${a.time}`)
    const timeB = new Date(`${b.date}T${b.time}`)
    return timeB - timeA
  })
}

/**
 * Group activities by type
 * @param {Array} activities - Array of activity objects
 * @returns {Object} Activities grouped by type
 */
export const groupActivitiesByType = (activities) => {
  return activities.reduce((acc, activity) => {
    const type = activity.type
    if (!acc[type]) {
      acc[type] = []
    }
    acc[type].push(activity)
    return acc
  }, {})
}
