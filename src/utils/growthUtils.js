/**
 * Growth Utilities
 * Functions for calculating growth percentiles, z-scores, and trends
 */

import {
  getPercentileData,
  MEASUREMENT_TYPES,
} from '../constants/growthData'

/**
 * Calculate baby's age in months from birth date
 * @param {string} birthDate - Birth date in YYYY-MM-DD format
 * @param {string} measurementDate - Measurement date in YYYY-MM-DD format (optional, defaults to today)
 * @returns {number} Age in months (rounded to nearest month)
 */
export function calculateAgeInMonths(birthDate, measurementDate = null) {
  if (!birthDate) return 0

  const birth = new Date(birthDate)
  const measurement = measurementDate ? new Date(measurementDate) : new Date()

  const months = (measurement.getFullYear() - birth.getFullYear()) * 12 +
    (measurement.getMonth() - birth.getMonth())

  // Round to nearest month for percentile lookup
  return Math.max(0, Math.round(months))
}

/**
 * Get percentile value for a specific measurement
 * Uses linear interpolation if age falls between data points
 * @param {number} ageInMonths - Baby's age in months
 * @param {string} percentile - Percentile key (p5, p25, p50, p75, p95)
 * @param {object} percentileData - Percentile data object
 * @returns {number} Percentile value
 */
export function getPercentileValue(ageInMonths, percentile, percentileData) {
  // If exact age exists in data, return it
  if (percentileData[ageInMonths]) {
    return percentileData[ageInMonths][percentile]
  }

  // Find surrounding ages for interpolation
  const ages = Object.keys(percentileData).map(Number).sort((a, b) => a - b)
  const lowerAge = ages.filter(age => age <= ageInMonths).pop()
  const upperAge = ages.filter(age => age > ageInMonths)[0]

  // If age is beyond our data range, return closest value
  if (lowerAge === undefined) return percentileData[ages[0]][percentile]
  if (upperAge === undefined) return percentileData[ages[ages.length - 1]][percentile]

  // Linear interpolation
  const lowerValue = percentileData[lowerAge][percentile]
  const upperValue = percentileData[upperAge][percentile]
  const ratio = (ageInMonths - lowerAge) / (upperAge - lowerAge)

  return lowerValue + (upperValue - lowerValue) * ratio
}

/**
 * Calculate which percentile a measurement falls into
 * @param {number} value - Measurement value
 * @param {number} ageInMonths - Baby's age in months
 * @param {object} percentileData - Percentile data object
 * @returns {object} { percentile: number, category: string }
 */
export function calculatePercentile(value, ageInMonths, percentileData) {
  const p5 = getPercentileValue(ageInMonths, 'p5', percentileData)
  const p25 = getPercentileValue(ageInMonths, 'p25', percentileData)
  const p50 = getPercentileValue(ageInMonths, 'p50', percentileData)
  const p75 = getPercentileValue(ageInMonths, 'p75', percentileData)
  const p95 = getPercentileValue(ageInMonths, 'p95', percentileData)

  let percentile, category

  if (value < p5) {
    percentile = Math.round((value / p5) * 5)
    category = 'below-5th'
  } else if (value < p25) {
    percentile = 5 + Math.round(((value - p5) / (p25 - p5)) * 20)
    category = '5th-25th'
  } else if (value < p50) {
    percentile = 25 + Math.round(((value - p25) / (p50 - p25)) * 25)
    category = '25th-50th'
  } else if (value < p75) {
    percentile = 50 + Math.round(((value - p50) / (p75 - p50)) * 25)
    category = '50th-75th'
  } else if (value < p95) {
    percentile = 75 + Math.round(((value - p75) / (p95 - p75)) * 20)
    category = '75th-95th'
  } else {
    percentile = Math.min(99, 95 + Math.round(((value - p95) / p95) * 4))
    category = 'above-95th'
  }

  return {
    percentile: Math.max(1, Math.min(99, percentile)),
    category,
    isUnderweight: category === 'below-5th',
    isOverweight: category === 'above-95th',
    isHealthy: !['below-5th', 'above-95th'].includes(category),
  }
}

/**
 * Get percentile ranking for a baby's measurement
 * @param {number} value - Measurement value (kg for weight, cm for length/head)
 * @param {number} ageInMonths - Baby's age in months
 * @param {string} measurementType - Type of measurement (weight, length, head)
 * @param {string} gender - Baby's gender (male/female)
 * @returns {object} Percentile information
 */
export function getGrowthPercentile(value, ageInMonths, measurementType, gender = 'male') {
  const percentileData = getPercentileData(measurementType, gender)
  return calculatePercentile(value, ageInMonths, percentileData)
}

/**
 * Generate chart data for percentile curves
 * @param {string} measurementType - Type of measurement
 * @param {string} gender - Baby's gender
 * @param {number} maxAgeMonths - Maximum age to show (default 24)
 * @returns {array} Chart data with percentile curves
 */
export function generatePercentileChartData(measurementType, gender = 'male', maxAgeMonths = 24) {
  const percentileData = getPercentileData(measurementType, gender)
  const ages = Object.keys(percentileData).map(Number).filter(age => age <= maxAgeMonths).sort((a, b) => a - b)

  return ages.map(age => ({
    age,
    ageLabel: age === 0 ? 'Birth' : age === 1 ? '1 mo' : `${age} mo`,
    p5: percentileData[age].p5,
    p25: percentileData[age].p25,
    p50: percentileData[age].p50,
    p75: percentileData[age].p75,
    p95: percentileData[age].p95,
  }))
}

/**
 * Extract growth measurements from activities
 * @param {array} activities - Array of activity objects
 * @param {string} birthDate - Baby's birth date
 * @returns {object} { weights: [], lengths: [], heads: [] }
 */
export function extractGrowthMeasurements(activities, birthDate) {
  const growthActivities = activities.filter(a => a.type === 'growth')

  const measurements = {
    weights: [],
    lengths: [],
    heads: [],
  }

  growthActivities.forEach(activity => {
    const ageInMonths = calculateAgeInMonths(birthDate, activity.date)

    if (activity.weight) {
      // Weight is stored in lbs, convert to kg for percentile calculations
      const weightInLbs = parseFloat(activity.weight)
      if (!isNaN(weightInLbs)) {
        measurements.weights.push({
          date: activity.date,
          age: ageInMonths,
          value: weightInLbs / 2.20462, // Convert lbs to kg
          originalValue: weightInLbs, // Keep original for display
          notes: activity.notes,
        })
      }
    }

    if (activity.height || activity.length) {
      // Length/height is stored in inches, convert to cm for percentile calculations
      const lengthInInches = parseFloat(activity.height || activity.length)
      if (!isNaN(lengthInInches)) {
        measurements.lengths.push({
          date: activity.date,
          age: ageInMonths,
          value: lengthInInches * 2.54, // Convert inches to cm
          originalValue: lengthInInches, // Keep original for display
          notes: activity.notes,
        })
      }
    }

    if (activity.headCircumference || activity.head) {
      // Head circumference is stored in inches, convert to cm for percentile calculations
      const headInInches = parseFloat(activity.headCircumference || activity.head)
      if (!isNaN(headInInches)) {
        measurements.heads.push({
          date: activity.date,
          age: ageInMonths,
          value: headInInches * 2.54, // Convert inches to cm
          originalValue: headInInches, // Keep original for display
          notes: activity.notes,
        })
      }
    }
  })

  // Sort by age
  measurements.weights.sort((a, b) => a.age - b.age)
  measurements.lengths.sort((a, b) => a.age - b.age)
  measurements.heads.sort((a, b) => a.age - b.age)

  return measurements
}

/**
 * Calculate growth velocity (rate of growth)
 * @param {array} measurements - Array of measurement objects with age and value
 * @returns {object} Growth velocity statistics
 */
export function calculateGrowthVelocity(measurements) {
  if (measurements.length < 2) {
    return { average: 0, trend: 'insufficient-data' }
  }

  const velocities = []
  for (let i = 1; i < measurements.length; i++) {
    const timeDiff = measurements[i].age - measurements[i - 1].age
    if (timeDiff > 0) {
      const valueDiff = measurements[i].value - measurements[i - 1].value
      const velocity = valueDiff / timeDiff // per month
      velocities.push(velocity)
    }
  }

  if (velocities.length === 0) {
    return { average: 0, trend: 'insufficient-data' }
  }

  const average = velocities.reduce((sum, v) => sum + v, 0) / velocities.length
  const recent = velocities[velocities.length - 1]

  // Determine trend
  let trend = 'stable'
  if (recent > average * 1.2) trend = 'accelerating'
  else if (recent < average * 0.8) trend = 'slowing'

  return {
    average,
    recent,
    trend,
    velocities,
  }
}

/**
 * Get growth insights and recommendations
 * @param {array} measurements - Array of measurements
 * @param {number} ageInMonths - Current age in months
 * @param {string} measurementType - Type of measurement
 * @param {string} gender - Baby's gender
 * @returns {object} Insights and recommendations
 */
export function getGrowthInsights(measurements, ageInMonths, measurementType, gender) {
  if (measurements.length === 0) {
    return {
      status: 'no-data',
      message: 'No measurements recorded yet. Start tracking to see growth trends!',
      recommendations: [],
    }
  }

  const latest = measurements[measurements.length - 1]
  const percentileInfo = getGrowthPercentile(latest.value, latest.age, measurementType, gender)
  const velocity = calculateGrowthVelocity(measurements)

  const insights = {
    percentile: percentileInfo.percentile,
    category: percentileInfo.category,
    isHealthy: percentileInfo.isHealthy,
    trend: velocity.trend,
    message: '',
    recommendations: [],
  }

  // Generate message based on percentile
  if (percentileInfo.percentile >= 50) {
    insights.message = `Your baby is in the ${percentileInfo.percentile}th percentile for ${measurementType}, which is above average.`
  } else if (percentileInfo.percentile >= 25) {
    insights.message = `Your baby is in the ${percentileInfo.percentile}th percentile for ${measurementType}, which is within the healthy average range.`
  } else if (percentileInfo.percentile >= 5) {
    insights.message = `Your baby is in the ${percentileInfo.percentile}th percentile for ${measurementType}, which is below average but still within the normal range.`
  } else {
    insights.message = `Your baby is in the ${percentileInfo.percentile}th percentile for ${measurementType}, which is below the 5th percentile.`
  }

  // Add recommendations
  if (percentileInfo.isUnderweight && measurementType === MEASUREMENT_TYPES.WEIGHT) {
    insights.recommendations.push('Consider discussing feeding frequency with your pediatrician')
    insights.recommendations.push('Track feeding amounts to ensure adequate nutrition')
  }

  if (percentileInfo.isOverweight && measurementType === MEASUREMENT_TYPES.WEIGHT) {
    insights.recommendations.push('Monitor growth trends at regular checkups')
    insights.recommendations.push('Continue tracking measurements for your pediatrician')
  }

  if (velocity.trend === 'slowing') {
    insights.recommendations.push('Growth velocity appears to be slowing - discuss with your doctor')
  }

  if (velocity.trend === 'accelerating') {
    insights.recommendations.push('Growth velocity is increasing - this may indicate a growth spurt')
  }

  if (measurements.length < 3) {
    insights.recommendations.push('Record more measurements over time for better trend analysis')
  }

  return insights
}

/**
 * Convert weight between units
 * @param {number} value - Weight value
 * @param {string} fromUnit - Current unit (kg/lbs)
 * @param {string} toUnit - Target unit (kg/lbs)
 * @returns {number} Converted value
 */
export function convertWeight(value, fromUnit, toUnit) {
  if (fromUnit === toUnit) return value

  if (fromUnit === 'lbs' && toUnit === 'kg') {
    return value / 2.20462
  }

  if (fromUnit === 'kg' && toUnit === 'lbs') {
    return value * 2.20462
  }

  return value
}

/**
 * Convert length between units
 * @param {number} value - Length value
 * @param {string} fromUnit - Current unit (cm/in)
 * @param {string} toUnit - Target unit (cm/in)
 * @returns {number} Converted value
 */
export function convertLength(value, fromUnit, toUnit) {
  if (fromUnit === toUnit) return value

  if (fromUnit === 'in' && toUnit === 'cm') {
    return value * 2.54
  }

  if (fromUnit === 'cm' && toUnit === 'in') {
    return value / 2.54
  }

  return value
}

/**
 * Format measurement value for display
 * @param {number} value - Measurement value
 * @param {string} measurementType - Type of measurement
 * @param {string} unit - Display unit
 * @returns {string} Formatted value with unit
 */
export function formatMeasurement(value, measurementType, unit) {
  if (value === null || value === undefined) return 'N/A'

  const roundedValue = Math.round(value * 10) / 10

  switch (measurementType) {
    case MEASUREMENT_TYPES.WEIGHT:
      return `${roundedValue} ${unit || 'kg'}`
    case MEASUREMENT_TYPES.LENGTH:
      return `${roundedValue} ${unit || 'in'}`
    case MEASUREMENT_TYPES.HEAD:
      return `${roundedValue} ${unit || 'in'}`
    default:
      return `${roundedValue}`
  }
}
