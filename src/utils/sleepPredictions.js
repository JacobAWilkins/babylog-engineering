/**
 * Smart Sleep Predictions & Wake Windows
 * Premium feature for predicting sleep schedules and optimizing sleep timing
 */

/**
 * Calculate wake windows based on baby's age
 * Wake windows are the optimal time a baby can be awake between sleep periods
 */
export const getAgeAppropriateWakeWindows = (birthDate) => {
  if (!birthDate) return { min: 60, max: 120, recommended: 90 }

  const ageMonths = calculateAgeInMonths(birthDate)

  // Wake windows in minutes based on age
  if (ageMonths < 1) {
    return { min: 30, max: 60, recommended: 45, napCount: 6 }
  } else if (ageMonths < 2) {
    return { min: 45, max: 90, recommended: 60, napCount: 5 }
  } else if (ageMonths < 3) {
    return { min: 60, max: 90, recommended: 75, napCount: 4 }
  } else if (ageMonths < 6) {
    return { min: 75, max: 120, recommended: 90, napCount: 4 }
  } else if (ageMonths < 9) {
    return { min: 120, max: 180, recommended: 150, napCount: 3 }
  } else if (ageMonths < 12) {
    return { min: 150, max: 240, recommended: 180, napCount: 2 }
  } else if (ageMonths < 18) {
    return { min: 240, max: 360, recommended: 300, napCount: 1 }
  } else {
    return { min: 300, max: 420, recommended: 360, napCount: 1 }
  }
}

/**
 * Calculate age in months
 */
function calculateAgeInMonths(birthDate) {
  const birth = new Date(birthDate)
  const now = new Date()
  const months = (now.getFullYear() - birth.getFullYear()) * 12 +
    (now.getMonth() - birth.getMonth())
  return Math.max(0, months)
}

/**
 * Analyze sleep patterns from recent activities
 */
export const analyzeSleepPatterns = (activities, birthDate) => {
  const sleepActivities = activities
    .filter(a => a.type === 'sleep')
    .sort((a, b) => new Date(b.date + 'T' + b.time) - new Date(a.date + 'T' + a.time))
    .slice(0, 20) // Last 20 sleep sessions

  if (sleepActivities.length < 3) {
    return {
      confidence: 'low',
      hasEnoughData: false,
      message: 'Need at least 3 sleep records for predictions'
    }
  }

  // Separate naps from night sleep
  const nightSleeps = []
  const naps = []

  sleepActivities.forEach(sleep => {
    const hour = parseInt(sleep.time.split(':')[0])
    if (hour >= 19 || hour <= 6) {
      nightSleeps.push(sleep)
    } else {
      naps.push(sleep)
    }
  })

  // Calculate average bedtime
  let avgBedtimeMinutes = null
  if (nightSleeps.length > 0) {
    const bedtimes = nightSleeps.map(sleep => {
      const [hours, minutes] = sleep.time.split(':').map(Number)
      return hours * 60 + minutes
    })
    avgBedtimeMinutes = bedtimes.reduce((sum, time) => sum + time, 0) / bedtimes.length
  }

  // Calculate average nap times
  const napTimes = naps.map(nap => {
    const [hours, minutes] = nap.time.split(':').map(Number)
    return hours * 60 + minutes
  })

  // Find most common nap times (cluster within 30 min)
  const napClusters = findTimeClusters(napTimes, 30)

  // Calculate average sleep duration
  const durations = sleepActivities
    .filter(s => s.duration)
    .map(s => parseFloat(s.duration))
  const avgDuration = durations.length > 0
    ? durations.reduce((sum, d) => sum + d, 0) / durations.length
    : 0

  return {
    confidence: sleepActivities.length > 10 ? 'high' : 'moderate',
    hasEnoughData: true,
    avgBedtimeMinutes,
    avgBedtime: avgBedtimeMinutes ? minutesToTime(avgBedtimeMinutes) : null,
    napClusters: napClusters.map(cluster => ({
      time: minutesToTime(cluster.avgTime),
      frequency: cluster.count,
      timeMinutes: cluster.avgTime
    })),
    avgDuration: Math.round(avgDuration),
    totalSessions: sleepActivities.length,
    nightSleepCount: nightSleeps.length,
    napCount: naps.length
  }
}

/**
 * Predict next sleep time based on last wake time and wake windows
 */
export const predictNextSleep = (activities, birthDate) => {
  const sleepActivities = activities
    .filter(a => a.type === 'sleep')
    .sort((a, b) => new Date(b.date + 'T' + b.time) - new Date(a.date + 'T' + a.time))

  if (sleepActivities.length === 0) {
    return {
      hasPrediction: false,
      message: 'No sleep data available'
    }
  }

  // Get last sleep session
  const lastSleep = sleepActivities[0]
  const lastSleepStart = new Date(lastSleep.date + 'T' + lastSleep.time)
  const sleepDuration = parseFloat(lastSleep.duration) || 60
  const lastWakeTime = new Date(lastSleepStart.getTime() + sleepDuration * 60000)

  // Check if last wake time is in the future (currently sleeping)
  const now = new Date()
  const isCurrentlySleeping = lastWakeTime > now

  if (isCurrentlySleeping) {
    return {
      hasPrediction: true,
      isCurrentlySleeping: true,
      wakeTime: lastWakeTime,
      nextSleepTime: null,
      minutesUntilWake: Math.round((lastWakeTime - now) / 60000),
      minutesAwake: 0,
      message: 'Baby is currently sleeping',
      recommendation: {
        type: 'sleeping',
        icon: '😴',
        message: 'Baby is currently sleeping',
        color: '#10b981'
      }
    }
  }

  // Get wake window for baby's age
  const wakeWindow = getAgeAppropriateWakeWindows(birthDate)

  // Calculate time awake
  const minutesAwake = Math.round((now - lastWakeTime) / 60000)

  // Predict next sleep based on wake window
  const nextSleepTime = new Date(lastWakeTime.getTime() + wakeWindow.recommended * 60000)
  const minutesUntilNextSleep = Math.round((nextSleepTime - now) / 60000)

  // Determine if in drowsy window (last 15 min of wake window)
  const drowsyWindowStart = new Date(lastWakeTime.getTime() + (wakeWindow.recommended - 15) * 60000)
  const isDrowsyWindow = now >= drowsyWindowStart && now <= nextSleepTime

  // Determine if overtired (past recommended wake window)
  const isOvertired = minutesAwake > wakeWindow.recommended

  // Get sleep pattern predictions
  const patterns = analyzeSleepPatterns(activities, birthDate)

  // Determine if it's nap time or bedtime based on current time
  const currentHour = now.getHours()
  const isNapTime = currentHour >= 7 && currentHour < 19
  const isBedtime = currentHour >= 19 || currentHour < 7

  return {
    hasPrediction: true,
    isCurrentlySleeping: false,
    lastWakeTime,
    nextSleepTime,
    minutesUntilNextSleep: Math.max(0, minutesUntilNextSleep),
    minutesAwake,
    wakeWindow,
    isDrowsyWindow,
    isOvertired,
    isNapTime,
    isBedtime,
    patterns,
    recommendation: getRecommendation(minutesAwake, wakeWindow, isDrowsyWindow, isOvertired)
  }
}

/**
 * Get sleep recommendation based on current state
 */
function getRecommendation(minutesAwake, wakeWindow, isDrowsyWindow, isOvertired) {
  if (isOvertired) {
    return {
      type: 'urgent',
      icon: '⚠️',
      message: 'Baby is overtired! Put down for sleep immediately',
      color: '#ef4444'
    }
  } else if (isDrowsyWindow) {
    return {
      type: 'drowsy',
      icon: '😴',
      message: 'Optimal drowsy window! Great time to start sleep routine',
      color: '#f59e0b'
    }
  } else if (minutesAwake < wakeWindow.min) {
    return {
      type: 'too-early',
      icon: '⏰',
      message: `Too early for sleep. Wait ${wakeWindow.min - minutesAwake} more minutes`,
      color: '#3b82f6'
    }
  } else {
    return {
      type: 'ready-soon',
      icon: '🌙',
      message: `Sleep time approaching in ${wakeWindow.recommended - minutesAwake} minutes`,
      color: '#8b5cf6'
    }
  }
}

/**
 * Schedule sleep prediction notifications
 */
export const scheduleSleepNotifications = (prediction, notificationSettings) => {
  if (!prediction.hasPrediction || !prediction.nextSleepTime) {
    return { scheduled: false }
  }

  const now = new Date()
  const notifications = []

  // 30-minute warning
  const thirtyMinWarning = new Date(prediction.nextSleepTime.getTime() - 30 * 60000)
  if (thirtyMinWarning > now && notificationSettings?.sleep?.predictiveReminders) {
    notifications.push({
      time: thirtyMinWarning,
      type: '30min',
      message: `Sleep time in 30 minutes - start winding down`
    })
  }

  // 15-minute warning
  const fifteenMinWarning = new Date(prediction.nextSleepTime.getTime() - 15 * 60000)
  if (fifteenMinWarning > now && notificationSettings?.sleep?.predictiveReminders) {
    notifications.push({
      time: fifteenMinWarning,
      type: '15min',
      message: `Sleep time in 15 minutes - begin sleep routine`
    })
  }

  // Drowsy window alert
  if (prediction.isDrowsyWindow && notificationSettings?.sleep?.drowsyAlerts) {
    notifications.push({
      time: now,
      type: 'drowsy',
      message: prediction.recommendation.message,
      immediate: true
    })
  }

  // Overtired alert
  if (prediction.isOvertired && notificationSettings?.sleep?.overtiredAlerts) {
    notifications.push({
      time: now,
      type: 'overtired',
      message: prediction.recommendation.message,
      immediate: true,
      urgent: true
    })
  }

  return {
    scheduled: true,
    notifications
  }
}

/**
 * Find time clusters (times that occur within threshold minutes of each other)
 */
function findTimeClusters(times, thresholdMinutes) {
  if (times.length === 0) return []

  const sorted = [...times].sort((a, b) => a - b)
  const clusters = []
  let currentCluster = [sorted[0]]

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] - currentCluster[currentCluster.length - 1] <= thresholdMinutes) {
      currentCluster.push(sorted[i])
    } else {
      if (currentCluster.length >= 2) {
        const avgTime = currentCluster.reduce((sum, t) => sum + t, 0) / currentCluster.length
        clusters.push({ avgTime: Math.round(avgTime), count: currentCluster.length })
      }
      currentCluster = [sorted[i]]
    }
  }

  // Don't forget the last cluster
  if (currentCluster.length >= 2) {
    const avgTime = currentCluster.reduce((sum, t) => sum + t, 0) / currentCluster.length
    clusters.push({ avgTime: Math.round(avgTime), count: currentCluster.length })
  }

  return clusters.sort((a, b) => b.count - a.count)
}

/**
 * Convert minutes to HH:MM time string
 */
function minutesToTime(minutes) {
  const hours24 = Math.floor(minutes / 60)
  const mins = Math.round(minutes % 60)
  const ampm = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = hours24 % 12 || 12
  return `${hours12}:${mins.toString().padStart(2, '0')} ${ampm}`
}

/**
 * Get optimal bedtime suggestion based on patterns
 */
export const suggestOptimalBedtime = (patterns, birthDate) => {
  if (!patterns.hasEnoughData || !patterns.avgBedtimeMinutes) {
    const ageMonths = calculateAgeInMonths(birthDate)
    // Default bedtime suggestions by age
    if (ageMonths < 3) return '20:00'
    if (ageMonths < 6) return '19:30'
    if (ageMonths < 12) return '19:00'
    return '19:30'
  }

  return patterns.avgBedtime
}

/**
 * Calculate sleep debt (difference from recommended total sleep)
 */
export const calculateSleepDebt = (activities, birthDate) => {
  const last24Hours = activities.filter(a => {
    if (a.type !== 'sleep') return false
    const activityDate = new Date(a.date + 'T' + a.time)
    const hoursDiff = (new Date() - activityDate) / (1000 * 60 * 60)
    return hoursDiff <= 24
  })

  const totalSleep = last24Hours.reduce((sum, sleep) => {
    return sum + (parseFloat(sleep.duration) || 0)
  }, 0)

  const ageMonths = calculateAgeInMonths(birthDate)
  const recommendedSleep = getRecommendedDailySleep(ageMonths)

  const debt = recommendedSleep - totalSleep

  return {
    totalSleep: Math.round(totalSleep),
    recommended: recommendedSleep,
    debt: Math.round(debt),
    percentage: Math.round((totalSleep / recommendedSleep) * 100),
    status: debt <= 0 ? 'good' : debt <= 60 ? 'slight' : 'significant'
  }
}

/**
 * Get recommended daily sleep in minutes by age
 */
function getRecommendedDailySleep(ageMonths) {
  if (ageMonths < 1) return 840 // 14 hours
  if (ageMonths < 3) return 840 // 14 hours
  if (ageMonths < 6) return 780 // 13 hours
  if (ageMonths < 12) return 720 // 12 hours
  if (ageMonths < 18) return 720 // 12 hours
  return 660 // 11 hours
}
