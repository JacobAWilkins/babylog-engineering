/**
 * Advanced Analytics Utilities for Premium Users
 * Provides statistical analysis, predictions, correlations, and insights
 */

/**
 * Calculate rolling average for time-series data
 */
export const getRollingAverage = (data, windowSize = 7) => {
  if (!data || data.length < windowSize) return data

  return data.map((_, index, arr) => {
    if (index < windowSize - 1) return null

    const window = arr.slice(index - windowSize + 1, index + 1)
    const sum = window.reduce((acc, val) => acc + (val.value || 0), 0)

    return {
      date: arr[index].date,
      value: sum / windowSize,
      original: arr[index].value
    }
  }).filter(item => item !== null)
}

/**
 * Detect anomalies using standard deviation
 */
export const detectAnomalies = (data, threshold = 2) => {
  if (!data || data.length < 3) return []

  const values = data.map(d => d.value)
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const variance = values.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / values.length
  const stdDev = Math.sqrt(variance)

  return data.filter(item => {
    const zScore = Math.abs((item.value - mean) / stdDev)
    return zScore > threshold
  }).map(item => ({
    ...item,
    severity: Math.abs((item.value - mean) / stdDev) > 3 ? 'high' : 'medium',
    deviation: item.value - mean
  }))
}

/**
 * Calculate correlation between two data series
 */
export const calculateCorrelation = (series1, series2) => {
  if (!series1 || !series2 || series1.length !== series2.length || series1.length < 2) {
    return { coefficient: 0, strength: 'none', direction: 'none' }
  }

  const n = series1.length
  const sum1 = series1.reduce((a, b) => a + b, 0)
  const sum2 = series2.reduce((a, b) => a + b, 0)
  const sum1Sq = series1.reduce((a, b) => a + b * b, 0)
  const sum2Sq = series2.reduce((a, b) => a + b * b, 0)
  const pSum = series1.reduce((acc, val, i) => acc + val * series2[i], 0)

  const num = pSum - (sum1 * sum2 / n)
  const den = Math.sqrt((sum1Sq - sum1 * sum1 / n) * (sum2Sq - sum2 * sum2 / n))

  if (den === 0) return { coefficient: 0, strength: 'none', direction: 'none' }

  const coefficient = num / den

  let strength = 'none'
  const abs = Math.abs(coefficient)
  if (abs >= 0.7) strength = 'strong'
  else if (abs >= 0.4) strength = 'moderate'
  else if (abs >= 0.2) strength = 'weak'

  const direction = coefficient > 0 ? 'positive' : coefficient < 0 ? 'negative' : 'none'

  return { coefficient, strength, direction }
}

/**
 * Analyze sleep and feeding correlations
 */
export const correlateSleepAndFeeding = (activities) => {
  const sleepByDay = {}
  const feedingByDay = {}

  activities.forEach(activity => {
    const date = activity.date

    if (activity.type === 'sleep') {
      sleepByDay[date] = (sleepByDay[date] || 0) + (parseFloat(activity.duration) || 0)
    }

    if (activity.type === 'feeding') {
      feedingByDay[date] = (feedingByDay[date] || 0) + (parseFloat(activity.amount) || 0)
    }
  })

  const dates = Object.keys(sleepByDay).filter(d => feedingByDay[d])
  const sleepValues = dates.map(d => sleepByDay[d])
  const feedingValues = dates.map(d => feedingByDay[d])

  return calculateCorrelation(sleepValues, feedingValues)
}

/**
 * Detect trend in data (increasing, decreasing, stable)
 */
export const detectTrend = (data) => {
  if (!data || data.length < 3) return { direction: 'insufficient', slope: 0 }

  // Simple linear regression
  const n = data.length
  const xValues = data.map((_, i) => i)
  const yValues = data.map(d => d.value)

  const sumX = xValues.reduce((a, b) => a + b, 0)
  const sumY = yValues.reduce((a, b) => a + b, 0)
  const sumXY = xValues.reduce((acc, x, i) => acc + x * yValues[i], 0)
  const sumXX = xValues.reduce((acc, x) => acc + x * x, 0)

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)

  let direction = 'stable'
  if (slope > 0.1) direction = 'increasing'
  else if (slope < -0.1) direction = 'decreasing'

  return { direction, slope, confidence: n > 10 ? 'high' : n > 5 ? 'medium' : 'low' }
}

/**
 * Forecast next values using simple linear regression
 */
export const forecastNextWeek = (historicalData, daysToForecast = 7) => {
  if (!historicalData || historicalData.length < 3) return []

  const trend = detectTrend(historicalData)
  const recentAvg = historicalData.slice(-7).reduce((acc, d) => acc + d.value, 0) / Math.min(7, historicalData.length)

  const forecasts = []
  const lastDate = new Date(historicalData[historicalData.length - 1].date)

  for (let i = 1; i <= daysToForecast; i++) {
    const forecastDate = new Date(lastDate)
    forecastDate.setDate(forecastDate.getDate() + i)

    const predictedValue = recentAvg + (trend.slope * i)

    forecasts.push({
      date: forecastDate.toISOString().split('T')[0],
      value: Math.max(0, predictedValue),
      isForecast: true,
      confidence: trend.confidence
    })
  }

  return forecasts
}

/**
 * Generate smart insights from activity patterns
 */
export const generateSmartInsights = (activities, baby) => {
  const insights = []

  // Sleep insights
  const sleepActivities = activities.filter(a => a.type === 'sleep')
  if (sleepActivities.length >= 7) {
    const recentSleep = sleepActivities.slice(-7)
    const avgDuration = recentSleep.reduce((acc, s) => acc + (parseFloat(s.duration) || 0), 0) / recentSleep.length
    const totalDaily = recentSleep.reduce((acc, s) => acc + (parseFloat(s.duration) || 0), 0) / 7

    if (totalDaily > 660) { // 11 hours
      insights.push({
        type: 'positive',
        category: 'sleep',
        icon: '😴',
        message: `Excellent sleep! Baby averages ${(totalDaily / 60).toFixed(1)} hours/day`,
        metric: totalDaily,
        trend: 'good'
      })
    } else if (totalDaily < 540) { // 9 hours
      insights.push({
        type: 'warning',
        category: 'sleep',
        icon: '⚠️',
        message: `Sleep may be insufficient. Currently ${(totalDaily / 60).toFixed(1)} hours/day`,
        metric: totalDaily,
        trend: 'concerning'
      })
    }

    // Sleep consistency
    const durations = recentSleep.map(s => parseFloat(s.duration) || 0)
    const variance = durations.reduce((acc, d) => acc + Math.pow(d - avgDuration, 2), 0) / durations.length
    const stdDev = Math.sqrt(variance)

    if (stdDev < 30) {
      insights.push({
        type: 'positive',
        category: 'sleep',
        icon: '✅',
        message: 'Sleep duration is very consistent - great routine!',
        metric: stdDev,
        trend: 'good'
      })
    }
  }

  // Feeding insights
  const feedingActivities = activities.filter(a => a.type === 'feeding')
  if (feedingActivities.length >= 10) {
    const recent = feedingActivities.slice(-14)
    const older = feedingActivities.slice(-28, -14)

    if (older.length > 0) {
      const recentAvg = recent.reduce((acc, f) => acc + (parseFloat(f.amount) || 0), 0) / recent.length
      const olderAvg = older.reduce((acc, f) => acc + (parseFloat(f.amount) || 0), 0) / older.length
      const change = ((recentAvg - olderAvg) / olderAvg) * 100

      if (Math.abs(change) > 15) {
        insights.push({
          type: change > 0 ? 'info' : 'warning',
          category: 'feeding',
          icon: change > 0 ? '📈' : '📉',
          message: `Feeding amount ${change > 0 ? 'increased' : 'decreased'} by ${Math.abs(change).toFixed(0)}% in past 2 weeks`,
          metric: change,
          trend: change > 0 ? 'increasing' : 'decreasing'
        })
      }
    }
  }

  // Correlation insights
  const correlation = correlateSleepAndFeeding(activities)
  if (correlation.strength !== 'none' && Math.abs(correlation.coefficient) > 0.3) {
    insights.push({
      type: 'info',
      category: 'pattern',
      icon: '🔍',
      message: `${correlation.strength} ${correlation.direction} correlation between sleep and feeding detected`,
      metric: correlation.coefficient,
      trend: 'pattern'
    })
  }

  // Diaper insights
  const diaperActivities = activities.filter(a => a.type === 'diaper')
  if (diaperActivities.length >= 7) {
    const recent = diaperActivities.slice(-7)
    const wetCount = recent.filter(d => d.diaperType === 'wet' || d.diaperType === 'both').length

    if (wetCount < 4) {
      insights.push({
        type: 'warning',
        category: 'hydration',
        icon: '💧',
        message: `Only ${wetCount} wet diapers in past week - monitor hydration`,
        metric: wetCount,
        trend: 'concerning'
      })
    }
  }

  return insights
}

/**
 * Compare two time periods
 */
export const comparePeriods = (currentPeriod, previousPeriod, metric) => {
  if (!currentPeriod.length || !previousPeriod.length) {
    return { change: 0, percentage: 0, direction: 'no-change' }
  }

  const currentAvg = currentPeriod.reduce((acc, item) => acc + item.value, 0) / currentPeriod.length
  const previousAvg = previousPeriod.reduce((acc, item) => acc + item.value, 0) / previousPeriod.length

  const change = currentAvg - previousAvg
  const percentage = previousAvg !== 0 ? (change / previousAvg) * 100 : 0

  let direction = 'no-change'
  if (percentage > 5) direction = 'increase'
  else if (percentage < -5) direction = 'decrease'

  return {
    change,
    percentage,
    direction,
    current: currentAvg,
    previous: previousAvg
  }
}

/**
 * Calculate percentile ranking
 */
export const calculatePercentile = (value, dataset) => {
  if (!dataset || dataset.length === 0) return 50

  const sorted = [...dataset].sort((a, b) => a - b)
  const index = sorted.findIndex(v => v >= value)

  if (index === -1) return 100
  if (index === 0) return 0

  return Math.round((index / sorted.length) * 100)
}

/**
 * Analyze sleep quality score
 */
export const calculateSleepQualityScore = (sleepActivities, birthDate) => {
  if (!sleepActivities || sleepActivities.length < 3) {
    return { score: 0, factors: [] }
  }

  const recent = sleepActivities.slice(-7)
  let score = 0
  const factors = []

  // Factor 1: Total sleep duration (0-30 points)
  const totalSleep = recent.reduce((acc, s) => acc + (parseFloat(s.duration) || 0), 0)
  const avgDaily = totalSleep / Math.min(7, recent.length)

  if (avgDaily >= 660) { // 11+ hours
    score += 30
    factors.push({ name: 'Duration', score: 30, status: 'excellent' })
  } else if (avgDaily >= 540) { // 9+ hours
    score += 20
    factors.push({ name: 'Duration', score: 20, status: 'good' })
  } else {
    score += 10
    factors.push({ name: 'Duration', score: 10, status: 'needs-improvement' })
  }

  // Factor 2: Consistency (0-25 points)
  const durations = recent.map(s => parseFloat(s.duration) || 0)
  const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length
  const variance = durations.reduce((acc, d) => acc + Math.pow(d - avgDuration, 2), 0) / durations.length
  const stdDev = Math.sqrt(variance)

  if (stdDev < 20) {
    score += 25
    factors.push({ name: 'Consistency', score: 25, status: 'excellent' })
  } else if (stdDev < 40) {
    score += 15
    factors.push({ name: 'Consistency', score: 15, status: 'good' })
  } else {
    score += 5
    factors.push({ name: 'Consistency', score: 5, status: 'needs-improvement' })
  }

  // Factor 3: Night sleep consolidation (0-25 points)
  const nightSleeps = recent.filter(s => {
    const hour = parseInt(s.time.split(':')[0])
    return hour >= 19 || hour < 6
  })

  if (nightSleeps.length > 0) {
    const longestNight = Math.max(...nightSleeps.map(s => parseFloat(s.duration) || 0))

    if (longestNight >= 360) { // 6+ hours
      score += 25
      factors.push({ name: 'Consolidation', score: 25, status: 'excellent' })
    } else if (longestNight >= 240) { // 4+ hours
      score += 15
      factors.push({ name: 'Consolidation', score: 15, status: 'good' })
    } else {
      score += 5
      factors.push({ name: 'Consolidation', score: 5, status: 'needs-improvement' })
    }
  }

  // Factor 4: Regularity (0-20 points)
  const bedtimes = nightSleeps.map(s => {
    const [hour, minute] = s.time.split(':').map(Number)
    return hour * 60 + minute
  })

  if (bedtimes.length >= 3) {
    const avgBedtime = bedtimes.reduce((a, b) => a + b, 0) / bedtimes.length
    const bedtimeVariance = bedtimes.reduce((acc, t) => acc + Math.pow(t - avgBedtime, 2), 0) / bedtimes.length
    const bedtimeStdDev = Math.sqrt(bedtimeVariance)

    if (bedtimeStdDev < 30) { // Within 30 min
      score += 20
      factors.push({ name: 'Regularity', score: 20, status: 'excellent' })
    } else if (bedtimeStdDev < 60) {
      score += 12
      factors.push({ name: 'Regularity', score: 12, status: 'good' })
    } else {
      score += 5
      factors.push({ name: 'Regularity', score: 5, status: 'needs-improvement' })
    }
  }

  return {
    score: Math.min(100, score),
    factors,
    grade: score >= 80 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : 'D'
  }
}

/**
 * Export data to CSV format
 */
export const exportToCSV = (activities, baby) => {
  const headers = ['Date', 'Time', 'Type', 'Duration/Amount', 'Notes', 'Baby']
  const rows = activities.map(activity => [
    activity.date,
    activity.time,
    activity.type,
    activity.duration || activity.amount || activity.diaperType || '',
    activity.notes || '',
    baby?.name || ''
  ])

  const csvContent = [headers, ...rows]
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n')

  return csvContent
}
