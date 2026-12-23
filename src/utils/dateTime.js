/**
 * Date and Time Utilities
 * Functions for date formatting and time calculations
 */

/**
 * Format a date string to a human-readable format
 * @param {string} dateString - Date in YYYY-MM-DD format
 * @returns {string} Formatted date (e.g., "Friday, January 31, 2026")
 */
export const formatDate = (dateString) => {
  const date = new Date(dateString + 'T00:00:00')
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Format a date for date input (YYYY-MM-DD)
 * @param {string} dateString - Date string
 * @returns {string} Formatted as YYYY-MM-DD
 */
export const formatDateForInput = (dateString) => {
  const date = new Date(dateString + 'T00:00:00')
  return date.toISOString().split('T')[0]
}

/**
 * Get today's date as YYYY-MM-DD string in local timezone
 * @returns {string} Today's date
 */
export const getTodayString = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Calculate time elapsed since a given timestamp
 * @param {string} activityDate - Date in YYYY-MM-DD format
 * @param {string} activityTime - Time in HH:MM format
 * @returns {string} Human-readable time difference (e.g., "3h ago")
 */
export const getTimeSinceActivity = (activityDate, activityTime = '00:00') => {
  const activityTimestamp = new Date(activityDate + 'T' + activityTime)
  const now = new Date()
  const diffMs = now - activityTimestamp
  const diffMinutes = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMinutes < 1) return 'Just now'
  if (diffMinutes < 60) return `${diffMinutes}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return `${diffDays}d ago`
}

/**
 * Get the previous day's date
 * @param {string} dateString - Date in YYYY-MM-DD format
 * @returns {string} Previous day's date in YYYY-MM-DD format
 */
export const getPreviousDay = (dateString) => {
  const date = new Date(dateString + 'T00:00:00')
  date.setDate(date.getDate() - 1)
  return date.toISOString().split('T')[0]
}

/**
 * Get the next day's date
 * @param {string} dateString - Date in YYYY-MM-DD format
 * @returns {string} Next day's date in YYYY-MM-DD format
 */
export const getNextDay = (dateString) => {
  const date = new Date(dateString + 'T00:00:00')
  date.setDate(date.getDate() + 1)
  return date.toISOString().split('T')[0]
}

/**
 * Calculate age in months from birth date
 * @param {string} birthDate - Birth date in YYYY-MM-DD format
 * @returns {number} Age in months
 */
export const calculateAgeInMonths = (birthDate) => {
  if (!birthDate) return 0

  const birth = new Date(birthDate + 'T00:00:00')
  const now = new Date()

  const years = now.getFullYear() - birth.getFullYear()
  const months = now.getMonth() - birth.getMonth()

  return years * 12 + months
}

/**
 * Format time from 24-hour to 12-hour format with AM/PM
 * @param {string} timeString - Time in HH:MM format (24-hour)
 * @returns {string} Time in 12-hour format with AM/PM (e.g., "2:30 PM")
 */
export const formatTime = (timeString) => {
  if (!timeString) return ''
  const [hours, minutes] = timeString.split(':')
  const hour = parseInt(hours)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12
  return `${displayHour}:${minutes} ${ampm}`
}
