/**
 * AI Health Predictions & Insights
 * Advanced analytics and predictive modeling for baby health patterns
 */

import { calculateAgeInMonths } from './growthUtils'
import { getTimeSinceActivity } from './dateTime'

/**
 * Analyze feeding patterns and predict next feeding time
 */
export const analyzeFeedingPatterns = (activities, babyBirthDate) => {
  const feedings = activities
    .filter(a => a.type === 'feeding' || a.type === 'breastfeeding')
    .sort((a, b) => new Date(b.date + 'T' + b.time) - new Date(a.date + 'T' + a.time))
    .slice(0, 20) // Last 20 feedings

  if (feedings.length < 3) {
    return { confidence: 'low', message: 'Need more data for predictions' }
  }

  // Calculate average interval between feedings
  const intervals = []
  for (let i = 0; i < feedings.length - 1; i++) {
    const current = new Date(feedings[i].date + 'T' + feedings[i].time)
    const next = new Date(feedings[i + 1].date + 'T' + feedings[i + 1].time)
    const diffMinutes = (current - next) / (1000 * 60)
    intervals.push(diffMinutes)
  }

  const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length
  const stdDev = Math.sqrt(intervals.map(x => Math.pow(x - avgInterval, 2)).reduce((a, b) => a + b) / intervals.length)

  // Predict next feeding
  const lastFeeding = new Date(feedings[0].date + 'T' + feedings[0].time)
  const predictedNext = new Date(lastFeeding.getTime() + avgInterval * 60000)
  const minutesUntil = (predictedNext - new Date()) / (1000 * 60)

  // Detect time-of-day patterns
  const hourlyPattern = new Array(24).fill(0)
  feedings.forEach(f => {
    const hour = parseInt(f.time.split(':')[0])
    hourlyPattern[hour]++
  })
  const peakHours = hourlyPattern
    .map((count, hour) => ({ hour, count }))
    .filter(h => h.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)

  // Calculate feeding efficiency (amount per feeding)
  const feedingVolumes = feedings
    .filter(f => f.amount > 0)
    .map(f => parseFloat(f.amount))
  const avgVolume = feedingVolumes.length > 0
    ? feedingVolumes.reduce((a, b) => a + b, 0) / feedingVolumes.length
    : 0

  const consistency = stdDev < 30 ? 'high' : stdDev < 60 ? 'moderate' : 'low'
  const confidence = feedings.length > 10 && consistency !== 'low' ? 'high' :
    feedings.length > 5 ? 'moderate' : 'low'

  return {
    confidence,
    avgInterval: Math.round(avgInterval),
    consistency,
    predictedNextFeeding: minutesUntil > 0 ? predictedNext : null,
    minutesUntilNext: Math.max(0, Math.round(minutesUntil)),
    isOverdue: minutesUntil < -30,
    peakFeedingHours: peakHours.map(h => `${h.hour}:00`),
    avgVolume: Math.round(avgVolume),
    pattern: detectFeedingPattern(intervals),
    insights: generateFeedingInsights(avgInterval, consistency, avgVolume, calculateAgeInMonths(babyBirthDate))
  }
}

/**
 * Analyze sleep patterns and quality
 */
export const analyzeSleepPatterns = (activities, babyBirthDate) => {
  const sleeps = activities
    .filter(a => a.type === 'sleep')
    .sort((a, b) => new Date(b.date + 'T' + b.time) - new Date(a.date + 'T' + a.time))
    .slice(0, 30) // Last 30 sleep sessions

  if (sleeps.length < 3) {
    return { confidence: 'low', message: 'Need more data for sleep analysis' }
  }

  const durations = sleeps.map(s => parseFloat(s.duration) || 0)
  const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length

  // Classify sleep sessions (nap vs night sleep)
  const nightSleeps = sleeps.filter(s => {
    const hour = parseInt(s.time.split(':')[0])
    return hour >= 19 || hour <= 6
  })
  const naps = sleeps.filter(s => {
    const hour = parseInt(s.time.split(':')[0])
    return hour > 6 && hour < 19
  })

  const avgNightSleep = nightSleeps.length > 0
    ? nightSleeps.reduce((sum, s) => sum + (parseFloat(s.duration) || 0), 0) / nightSleeps.length
    : 0

  const avgNapDuration = naps.length > 0
    ? naps.reduce((sum, s) => sum + (parseFloat(s.duration) || 0), 0) / naps.length
    : 0

  // Total sleep in last 24 hours
  const last24h = sleeps.filter(s => {
    const sleepDate = new Date(s.date + 'T' + s.time)
    const hoursDiff = (new Date() - sleepDate) / (1000 * 60 * 60)
    return hoursDiff <= 24
  })
  const totalSleepLast24h = last24h.reduce((sum, s) => sum + (parseFloat(s.duration) || 0), 0)

  // Age-appropriate sleep recommendations
  const ageMonths = calculateAgeInMonths(babyBirthDate)
  const recommendedSleep = getRecommendedSleep(ageMonths)

  const sleepQuality = totalSleepLast24h >= recommendedSleep.min ? 'good' :
    totalSleepLast24h >= recommendedSleep.min * 0.8 ? 'moderate' : 'poor'

  return {
    confidence: sleeps.length > 10 ? 'high' : 'moderate',
    avgDuration: Math.round(avgDuration),
    avgNightSleep: Math.round(avgNightSleep),
    avgNapDuration: Math.round(avgNapDuration),
    napsPerDay: Math.round(naps.length / 7), // Average naps per day
    totalSleepLast24h: Math.round(totalSleepLast24h),
    recommendedSleep: `${recommendedSleep.min}-${recommendedSleep.max} min`,
    sleepQuality,
    insights: generateSleepInsights(avgNightSleep, totalSleepLast24h, recommendedSleep, ageMonths)
  }
}

/**
 * Analyze diaper patterns for hydration and digestion health
 */
export const analyzeDiaperPatterns = (activities) => {
  const diapers = activities
    .filter(a => a.type === 'diaper')
    .sort((a, b) => new Date(b.date + 'T' + b.time) - new Date(a.date + 'T' + a.time))
    .slice(0, 30)

  if (diapers.length < 3) {
    return { confidence: 'low', message: 'Need more data' }
  }

  // Count by type
  const wetCount = diapers.filter(d => d.diaperType === 'wet').length
  const dirtyCount = diapers.filter(d => d.diaperType === 'dirty').length
  const mixedCount = diapers.filter(d => d.diaperType === 'mixed').length

  // Changes per day
  const daySpan = Math.max(1, Math.ceil(
    (new Date(diapers[0].date) - new Date(diapers[diapers.length - 1].date)) / (1000 * 60 * 60 * 24)
  ))
  const changesPerDay = diapers.length / daySpan

  // Hydration assessment (wet diapers)
  const wetPerDay = (wetCount + mixedCount) / daySpan
  const hydrationStatus = wetPerDay >= 6 ? 'excellent' :
    wetPerDay >= 4 ? 'good' : 'needs attention'

  // Digestion pattern (dirty diapers)
  const dirtyPerDay = (dirtyCount + mixedCount) / daySpan

  return {
    confidence: diapers.length > 10 ? 'high' : 'moderate',
    changesPerDay: Math.round(changesPerDay * 10) / 10,
    wetPerDay: Math.round(wetPerDay * 10) / 10,
    dirtyPerDay: Math.round(dirtyPerDay * 10) / 10,
    hydrationStatus,
    insights: generateDiaperInsights(wetPerDay, dirtyPerDay, hydrationStatus)
  }
}

/**
 * Analyze growth trajectory and predict future growth
 */
export const analyzeGrowthTrajectory = (activities, babyBirthDate) => {
  const growthEntries = activities
    .filter(a => a.type === 'growth' && a.weight)
    .sort((a, b) => new Date(a.date) - new Date(b.date))

  if (growthEntries.length < 2) {
    return { confidence: 'low', message: 'Need at least 2 growth measurements' }
  }

  const weights = growthEntries.map(g => ({
    date: new Date(g.date),
    weight: parseFloat(g.weight)
  }))

  // Calculate growth rate (lbs per week)
  const firstEntry = weights[0]
  const lastEntry = weights[weights.length - 1]
  const weeksDiff = (lastEntry.date - firstEntry.date) / (1000 * 60 * 60 * 24 * 7)
  const weightGain = lastEntry.weight - firstEntry.weight
  const weeklyGainRate = weeksDiff > 0 ? weightGain / weeksDiff : 0

  // Predict weight in 1 month
  const predictedWeight = lastEntry.weight + (weeklyGainRate * 4)

  // Assess growth rate against norms
  const ageMonths = calculateAgeInMonths(babyBirthDate)
  const expectedWeeklyGain = getExpectedWeeklyGain(ageMonths)
  const growthStatus = weeklyGainRate >= expectedWeeklyGain * 0.8 ? 'on track' :
    weeklyGainRate >= expectedWeeklyGain * 0.5 ? 'slow but acceptable' : 'needs monitoring'

  return {
    confidence: growthEntries.length > 3 ? 'high' : 'moderate',
    totalGain: Math.round(weightGain * 10) / 10,
    weeklyGainRate: Math.round(weeklyGainRate * 100) / 100,
    predictedWeightIn1Month: Math.round(predictedWeight * 10) / 10,
    growthStatus,
    insights: generateGrowthInsights(weeklyGainRate, expectedWeeklyGain, growthStatus)
  }
}

/**
 * Detect anomalies in health patterns
 */
export const detectHealthAnomalies = (activities, babyBirthDate) => {
  const anomalies = []

  // Check temperature readings
  const temps = activities
    .filter(a => a.type === 'temperature' && a.temperature)
    .sort((a, b) => new Date(b.date + 'T' + (b.time || '12:00')) - new Date(a.date + 'T' + (a.time || '12:00')))
    .slice(0, 10)

  if (temps.length > 0) {
    const latestTemp = parseFloat(temps[0].temperature)
    if (latestTemp >= 100.4) {
      anomalies.push({
        type: 'fever',
        severity: latestTemp >= 102 ? 'high' : 'moderate',
        message: `Elevated temperature detected: ${latestTemp}°F`,
        recommendation: 'Monitor closely and consult pediatrician if fever persists'
      })
    }
  }

  // Check feeding frequency (last 24h)
  const recentFeedings = activities.filter(a => {
    if (a.type !== 'feeding' && a.type !== 'breastfeeding') return false
    const activityDate = new Date(a.date + 'T' + (a.time || '12:00'))
    const hoursDiff = (new Date() - activityDate) / (1000 * 60 * 60)
    return hoursDiff <= 24
  })

  const ageMonths = calculateAgeInMonths(babyBirthDate)
  const expectedFeedings = ageMonths < 1 ? 8 : ageMonths < 3 ? 7 : ageMonths < 6 ? 6 : 5

  if (recentFeedings.length < expectedFeedings - 2) {
    anomalies.push({
      type: 'feeding',
      severity: 'moderate',
      message: `Lower than expected feeding frequency: ${recentFeedings.length} in 24h`,
      recommendation: 'Ensure baby is getting adequate nutrition'
    })
  }

  // Check wet diapers (last 24h)
  const recentWetDiapers = activities.filter(a => {
    if (a.type !== 'diaper') return false
    if (a.diaperType !== 'wet' && a.diaperType !== 'mixed') return false
    const activityDate = new Date(a.date + 'T' + (a.time || '12:00'))
    const hoursDiff = (new Date() - activityDate) / (1000 * 60 * 60)
    return hoursDiff <= 24
  }).length

  if (recentWetDiapers < 4) {
    anomalies.push({
      type: 'hydration',
      severity: recentWetDiapers < 2 ? 'high' : 'moderate',
      message: `Low wet diaper count: ${recentWetDiapers} in 24h`,
      recommendation: 'Check hydration levels, ensure adequate feeding'
    })
  }

  return {
    hasAnomalies: anomalies.length > 0,
    count: anomalies.length,
    anomalies,
    overallStatus: anomalies.some(a => a.severity === 'high') ? 'needs attention' :
      anomalies.length > 0 ? 'monitor' : 'normal'
  }
}

/**
 * Generate comprehensive health score
 */
export const calculateHealthScore = (feedingAnalysis, sleepAnalysis, diaperAnalysis) => {
  let score = 100

  // Feeding score impact
  if (feedingAnalysis.confidence !== 'low') {
    if (feedingAnalysis.isOverdue) score -= 15
    if (feedingAnalysis.consistency === 'low') score -= 10
  }

  // Sleep score impact
  if (sleepAnalysis.confidence !== 'low') {
    if (sleepAnalysis.sleepQuality === 'poor') score -= 20
    else if (sleepAnalysis.sleepQuality === 'moderate') score -= 10
  }

  // Diaper/hydration score impact
  if (diaperAnalysis.confidence !== 'low') {
    if (diaperAnalysis.hydrationStatus === 'needs attention') score -= 15
    else if (diaperAnalysis.hydrationStatus === 'good') score -= 5
  }

  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F'
  const status = score >= 80 ? 'excellent' : score >= 65 ? 'good' : score >= 50 ? 'fair' : 'needs attention'

  return {
    score: Math.max(0, Math.round(score)),
    grade,
    status
  }
}

// Helper functions

function detectFeedingPattern(intervals) {
  const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length
  if (avg < 120) return 'cluster feeding'
  if (avg < 180) return 'frequent feeding'
  if (avg < 240) return 'regular schedule'
  return 'extended intervals'
}

function generateFeedingInsights(avgInterval, consistency, avgVolume, ageMonths) {
  const insights = []

  const expectedInterval = ageMonths < 1 ? 180 : ageMonths < 3 ? 210 : ageMonths < 6 ? 240 : 300

  if (avgInterval < expectedInterval - 30) {
    insights.push('Baby is feeding more frequently than average - normal for growth spurts')
  } else if (avgInterval > expectedInterval + 60) {
    insights.push('Extended feeding intervals - ensure baby is getting enough nutrition')
  } else {
    insights.push('Feeding schedule is well-established and age-appropriate')
  }

  if (consistency === 'high') {
    insights.push('Highly consistent feeding pattern indicates good routine')
  }

  if (avgVolume > 0) {
    const expectedVolume = ageMonths < 1 ? 3 : ageMonths < 3 ? 4 : ageMonths < 6 ? 5 : 6
    if (avgVolume >= expectedVolume) {
      insights.push('Feeding amounts are adequate for age')
    }
  }

  return insights
}

function generateSleepInsights(avgNightSleep, totalLast24h, recommended, ageMonths) {
  const insights = []

  if (totalLast24h >= recommended.min) {
    insights.push('Total sleep duration meets recommended guidelines')
  } else {
    insights.push(`Consider increasing sleep time - ${Math.round(recommended.min - totalLast24h)} min below recommended`)
  }

  if (avgNightSleep >= 360 && ageMonths >= 3) {
    insights.push('Excellent consolidated night sleep - keep up the routine')
  } else if (avgNightSleep < 240 && ageMonths >= 6) {
    insights.push('Night sleep could be improved - consider sleep training methods')
  }

  return insights
}

function generateDiaperInsights(wetPerDay, dirtyPerDay, hydrationStatus) {
  const insights = []

  if (hydrationStatus === 'excellent') {
    insights.push('Excellent hydration levels based on wet diaper frequency')
  } else if (hydrationStatus === 'needs attention') {
    insights.push('⚠️ Monitor hydration - wet diaper count is below optimal')
  }

  if (dirtyPerDay < 1) {
    insights.push('Lower than average bowel movements - monitor for constipation')
  } else if (dirtyPerDay > 5) {
    insights.push('Frequent bowel movements - may indicate dietary changes or sensitivity')
  }

  return insights
}

function generateGrowthInsights(actual, expected, status) {
  const insights = []

  if (status === 'on track') {
    insights.push('Growth rate is healthy and within expected range')
  } else if (status === 'slow but acceptable') {
    insights.push('Growth is slower than average but still acceptable - monitor closely')
  } else {
    insights.push('⚠️ Growth rate below expected - consult with pediatrician')
  }

  const percentOfExpected = (actual / expected) * 100
  insights.push(`Current growth rate is ${Math.round(percentOfExpected)}% of expected average`)

  return insights
}

function getRecommendedSleep(ageMonths) {
  if (ageMonths < 1) return { min: 840, max: 1020 } // 14-17 hours
  if (ageMonths < 3) return { min: 840, max: 960 } // 14-16 hours
  if (ageMonths < 6) return { min: 780, max: 900 } // 13-15 hours
  if (ageMonths < 12) return { min: 720, max: 840 } // 12-14 hours
  return { min: 660, max: 840 } // 11-14 hours
}

function getExpectedWeeklyGain(ageMonths) {
  if (ageMonths < 3) return 0.5 // 0.5 lbs per week
  if (ageMonths < 6) return 0.35 // 0.35 lbs per week
  return 0.25 // 0.25 lbs per week
}
