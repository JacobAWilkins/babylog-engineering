/**
 * Analytics Utilities
 * 
 * This module provides:
 * - Unit conversion functions (ml ↔ oz)
 * - Data aggregation and analysis functions
 * - Date range helpers for charts
 * - Activity type labels and icons
 * 
 * All amounts are stored internally in ml to ensure consistency
 */

import { getTodayString } from './dateTime'

// ============================================
// UNIT CONVERSION
// ============================================

/**
 * Convert milliliters to fluid ounces
 * 1 fl oz = 29.5735 ml
 * @param {number} ml - Milliliters
 * @returns {number} Ounces (rounded to 1 decimal)
 */
export const mlToOz = (ml) => (ml / 29.5735).toFixed(1)

/**
 * Convert fluid ounces to milliliters
 * @param {number} oz - Fluid ounces
 * @returns {number} Milliliters (rounded to 1 decimal)
 */
export const ozToMl = (oz) => (oz * 29.5735).toFixed(1)

/**
 * Convert kilograms to pounds
 * 1 kg = 2.20462 lbs
 * @param {number} kg - Kilograms
 * @returns {number} Pounds (rounded to 2 decimals)
 */
export const kgToLbs = (kg) => (kg * 2.20462).toFixed(2)

/**
 * Convert pounds to kilograms
 * @param {number} lbs - Pounds
 * @returns {number} Kilograms (rounded to 2 decimals)
 */
export const lbsToKg = (lbs) => (lbs / 2.20462).toFixed(2)

/**
 * Format amount with unit suffix
 * @param {number} ml - Amount in milliliters
 * @param {string} unit - Display unit ('ml' or 'oz')
 * @returns {string} Formatted string like "4.2 oz" or "120 ml"
 */
export const formatAmount = (ml, unit = 'oz') => {
  if (!ml) return ''
  const value = unit === 'oz' ? mlToOz(ml) : ml
  return `${value}${unit}`
}

/**
 * Calculate BMI (Body Mass Index) for children using WHO standards
 * BMI = weight (kg) / height (m)²
 * @param {number} weightLbs - Weight in pounds
 * @param {number} lengthInches - Length/height in inches
 * @returns {number|null} BMI rounded to 1 decimal, or null if unable to calculate
 */
export const calculateBMI = (weightLbs, lengthInches) => {
  if (!weightLbs || !lengthInches) return null

  // Convert pounds to kilograms
  const weightKg = parseFloat(lbsToKg(weightLbs))

  // Convert inches to meters
  const lengthMeters = lengthInches * 0.0254

  // BMI formula: weight (kg) / height (m)²
  const bmi = weightKg / (lengthMeters * lengthMeters)

  return parseFloat(bmi.toFixed(1))
}

/**
 * Get WHO BMI percentile category for child (0-5 years)
 * @param {number} bmi - Calculated BMI value
 * @returns {string} Category: 'Underweight', 'Normal', 'Overweight', or 'Obese'
 */
export const getBMICategory = (bmi) => {
  if (!bmi) return null

  // WHO child growth standards (2006) for children under 5
  // Categories based on BMI-for-age percentiles
  if (bmi < 14.9) return 'Underweight'
  if (bmi < 18.4) return 'Normal'
  if (bmi < 21.0) return 'Overweight'
  return 'Obese'
}

// ============================================
// DATA AGGREGATION
// ============================================

/**
 * Get all activities of a specific type within a date range
 * @param {Array} activities - All activities
 * @param {string} activityType - Type to filter by (e.g., 'feeding')
 * @param {Object} dateRange - { startDate, endDate } in YYYY-MM-DD format
 * @returns {Array} Filtered activities
 */
export const getActivityCounts = (activities, activityType, dateRange) => {
  const { startDate, endDate } = dateRange
  const filtered = activities.filter(a =>
    a.type === activityType &&
    a.date >= startDate &&
    a.date <= endDate
  )

  return filtered
}

/**
 * Aggregate activities by date for charting
 * Initializes all dates in range with 0 count/total, then fills in actual data
 * @param {Array} activities - All activities
 * @param {string} activityType - Type to analyze
 * @param {Object} dateRange - { startDate, endDate } in YYYY-MM-DD format
 * @returns {Object} Object with dates as keys, containing count and total
 */
export const aggregateByDate = (activities, activityType, dateRange) => {
  const { startDate, endDate } = dateRange
  const data = {}

  // Initialize all dates in range with zero values
  // Use local time to avoid timezone issues
  const start = new Date(startDate + 'T00:00:00')
  const end = new Date(endDate + 'T00:00:00')
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0]
    data[dateStr] = { date: dateStr, count: 0, total: 0 }
  }

  // Filter activities by type and date range
  const filtered = activities.filter(a =>
    a.type === activityType &&
    a.date >= startDate &&
    a.date <= endDate
  )

  // Aggregate data - count activities and sum amounts/durations
  filtered.forEach(activity => {
    if (data[activity.date]) {
      data[activity.date].count++
      if (activity.amount) {
        data[activity.date].total += parseFloat(activity.amount)
      }
      if (activity.duration) {
        data[activity.date].total += parseFloat(activity.duration)
      }
      // For breastfeeding, sum left and right durations
      if (activityType === 'breastfeeding') {
        const leftDur = activity.leftDuration ? parseFloat(activity.leftDuration) : 0
        const rightDur = activity.rightDuration ? parseFloat(activity.rightDuration) : 0
        data[activity.date].total += leftDur + rightDur
      }
    }
  })

  return Object.values(data).sort((a, b) => a.date.localeCompare(b.date))
}

// ============================================
// DATE RANGE HELPERS
// ============================================

/**
 * Get date range for a week (Sunday-Saturday)
 * @param {string} date - Date in YYYY-MM-DD format
 * @returns {Object} { startDate, endDate } for the week containing this date
 */
export const getWeekDateRange = (date) => {
  const d = new Date(date + 'T00:00:00')
  const day = d.getDay()
  const diff = d.getDate() - day
  const weekStart = new Date(d)
  weekStart.setDate(diff)
  const startDate = weekStart.toISOString().split('T')[0]

  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)
  const endDate = weekEnd.toISOString().split('T')[0]

  return { startDate, endDate }
}

/**
 * Get date range for a month
 * @param {string} date - Date in YYYY-MM-DD format
 * @returns {Object} { startDate, endDate } for the month containing this date
 */
export const getMonthDateRange = (date) => {
  const d = new Date(date + 'T00:00:00')
  const year = d.getFullYear()
  const month = d.getMonth()

  const firstDay = new Date(year, month, 1)
  const startDate = firstDay.toISOString().split('T')[0]

  const lastDay = new Date(year, month + 1, 0)
  const endDate = lastDay.toISOString().split('T')[0]

  return { startDate, endDate }
}

/**
 * Get date range for all time (from earliest date to today)
 * @param {Array} activities - Array of activity objects
 * @returns {Object} { startDate, endDate } spanning entire activity history
 */
export const getAllTimeeDateRange = (activities) => {
  if (activities.length === 0) {
    const today = getTodayString()
    return { startDate: today, endDate: today }
  }

  // Find the earliest date in activities
  const startDate = activities.reduce((earliest, activity) => {
    return activity.date < earliest ? activity.date : earliest
  }, activities[0].date)

  // Today is the end date
  const endDate = getTodayString()

  return { startDate, endDate }
}

// ============================================
// LABEL AND ICON HELPERS
// ============================================

/**
 * Format date for display on charts (e.g., "Jan 15")
 * @param {string} dateStr - Date in YYYY-MM-DD format
 * @returns {string} Formatted date string
 */
export const getWeekLabel = (dateStr) => {
  const date = new Date(dateStr + 'T00:00:00')
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date)
}

/**
 * Get human-readable label for activity type
 * @param {string} type - Activity type
 * @returns {string} Display label
 */
export const getActivityLabel = (type) => {
  const labels = {
    feeding: 'Bottle Feeding',
    breastfeeding: 'Breastfeeding',
    diaper: 'Diaper Changes',
    pumping: 'Milk Pumping',
    sleep: 'Sleep',
    temperature: 'Temperature',
    weight: 'Weight',
    mood: 'Mood',
  }
  return labels[type] || type
}

/**
 * Get emoji icon for activity type
 * @param {string} type - Activity type
 * @returns {string} Emoji icon
 */
export const getActivityIcon = (type) => {
  const icons = {
    feeding: '🍼',
    breastfeeding: '🤱',
    diaper: '💩',
    pumping: '💪',
    sleep: '😴',
    temperature: '🌡️',
    weight: '⚖️',
    mood: '😊',
  }
  return icons[type] || '📊'
}
