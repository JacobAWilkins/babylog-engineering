/**
 * Test Data Generator - generates realistic baby activity data from birth to today
 * This is meant to be used directly in the app, not in the browser console
 */

// Convert oz to ml for storage (app stores volumes in ml internally)
const ozToMl = (oz) => parseFloat((oz * 29.5735).toFixed(1))

export function generateTestActivities(birthDate = null) {
  const today = new Date()
  const startDate = birthDate ? new Date(birthDate) : new Date()
  if (!birthDate) {
    startDate.setMonth(startDate.getMonth() - 2)
  }

  // Calculate number of days from birth/start to today
  const totalDays = Math.floor((today - startDate) / (1000 * 60 * 60 * 24))

  const activities = []
  let activityId = Date.now()

  // Helper to format date
  const formatDate = (date) => date.toISOString().split('T')[0]
  const formatTime = (date) => date.toTimeString().slice(0, 5)

  // Generate activities for each day from birth to today
  for (let day = 0; day <= totalDays; day++) {
    const currentDate = new Date(startDate)
    currentDate.setDate(startDate.getDate() + day)

    // Daily feeding target: ~24 oz with some randomness
    const dailyTargetOz = 22 + Math.random() * 4 // 22-26 oz per day
    const numBottleFeedings = 6 // Mix of bottle and breastfeeding
    const avgBottleAmountOz = dailyTargetOz / numBottleFeedings

    // Feeding schedule: Every 2-3 hours (8-10 times per day, randomized)
    const allFeedingTimes = [
      { hour: 6, min: 0 }, { hour: 8, min: 30 }, { hour: 11, min: 0 },
      { hour: 13, min: 30 }, { hour: 16, min: 0 }, { hour: 18, min: 30 },
      { hour: 21, min: 0 }, { hour: 23, min: 30 }, { hour: 2, min: 0 }, { hour: 4, min: 30 }
    ]
    const numFeedings = Math.floor(Math.random() * 3) + 8 // 8-10 feedings
    const feedingTimes = allFeedingTimes.slice(0, numFeedings)

    feedingTimes.forEach((time, idx) => {
      const feedDate = new Date(currentDate)
      feedDate.setHours(time.hour, time.min, 0, 0)

      if (idx % 3 === 0) {
        // Breastfeeding - realistic durations
        activities.push({
          id: activityId++,
          type: 'breastfeeding',
          date: formatDate(feedDate),
          time: formatTime(feedDate),
          leftDuration: Math.floor(Math.random() * 8) + 10, // 10-17 min
          rightDuration: Math.floor(Math.random() * 8) + 10, // 10-17 min
          notes: idx === 0 ? 'Morning feed' : '',
          timestamp: feedDate.toISOString()
        })
      } else {
        // Bottle feeding - amount varies to hit daily target (~24 oz)
        const amountOz = avgBottleAmountOz + (Math.random() * 2 - 1) // +/- 1 oz variation
        const roundedOz = Math.max(2, Math.round(amountOz * 2) / 2) // Round to 0.5 oz, minimum 2 oz
        activities.push({
          id: activityId++,
          type: 'feeding',
          date: formatDate(feedDate),
          time: formatTime(feedDate),
          amount: ozToMl(roundedOz), // Convert to ml for storage
          notes: '',
          timestamp: feedDate.toISOString()
        })
      }
    })

    // Diaper changes: 6-9 per day (randomized)
    const allDiaperTimes = [
      { hour: 6, min: 30 }, { hour: 9, min: 0 }, { hour: 11, min: 30 },
      { hour: 14, min: 0 }, { hour: 16, min: 30 }, { hour: 19, min: 0 },
      { hour: 21, min: 30 }, { hour: 0, min: 0 }, { hour: 2, min: 30 }
    ]
    const numDiapers = Math.floor(Math.random() * 4) + 6 // 6-9 diapers
    const diaperTimes = allDiaperTimes.slice(0, numDiapers)

    const diaperTypes = ['wet', 'dirty', 'mixed']
    diaperTimes.forEach((time, idx) => {
      const diaperDate = new Date(currentDate)
      diaperDate.setHours(time.hour, time.min, 0, 0)

      activities.push({
        id: activityId++,
        type: 'diaper',
        date: formatDate(diaperDate),
        time: formatTime(diaperDate),
        diaperType: diaperTypes[idx % 3],
        notes: '',
        timestamp: diaperDate.toISOString()
      })
    })

    // Sleep: 3-5 naps per day (randomized) with varied durations
    const allNapTimes = [
      { hour: 7, min: 0, duration: 60 },
      { hour: 10, min: 0, duration: 90 },
      { hour: 14, min: 0, duration: 120 },
      { hour: 17, min: 30, duration: 45 },
      { hour: 22, min: 0, duration: 240 }
    ]
    const numNaps = Math.floor(Math.random() * 3) + 3 // 3-5 naps
    const napTimes = allNapTimes.slice(0, numNaps)

    napTimes.forEach(({ hour, min, duration }) => {
      const sleepDate = new Date(currentDate)
      sleepDate.setHours(hour, min, 0, 0)

      // Add more variation to sleep duration (+/- 30 min)
      const variance = Math.floor(Math.random() * 61) - 30 // -30 to +30 min
      activities.push({
        id: activityId++,
        type: 'sleep',
        date: formatDate(sleepDate),
        time: formatTime(sleepDate),
        duration: Math.max(15, duration + variance), // Minimum 15 min
        notes: '',
        timestamp: sleepDate.toISOString()
      })
    })

    // Pumping: 1-3 sessions per day (randomized)
    const allPumpTimes = [
      { hour: 10, min: 0 },
      { hour: 15, min: 0 },
      { hour: 22, min: 0 }
    ]
    const numPumpSessions = Math.floor(Math.random() * 3) + 1 // 1-3 sessions
    const pumpTimes = allPumpTimes.slice(0, numPumpSessions)

    pumpTimes.forEach(time => {
      const pumpDate = new Date(currentDate)
      pumpDate.setHours(time.hour, time.min, 0, 0)

      // Realistic pumping amounts: 2-4 oz per side
      const leftPumpOz = 2 + Math.random() * 2 // 2-4 oz
      const rightPumpOz = 2 + Math.random() * 2 // 2-4 oz

      activities.push({
        id: activityId++,
        type: 'pumping',
        date: formatDate(pumpDate),
        time: formatTime(pumpDate),
        leftAmount: ozToMl(Math.round(leftPumpOz * 2) / 2), // Convert to ml
        rightAmount: ozToMl(Math.round(rightPumpOz * 2) / 2), // Convert to ml
        notes: '',
        timestamp: pumpDate.toISOString()
      })
    })

    // Mood: 1-3 times per day (randomized)
    const moods = ['happy', 'fussy', 'calm', 'crying']
    const allMoodTimes = [{ hour: 10, min: 0 }, { hour: 15, min: 0 }, { hour: 20, min: 0 }]
    const numMoodChecks = Math.floor(Math.random() * 3) + 1 // 1-3 checks
    const moodTimes = allMoodTimes.slice(0, numMoodChecks)

    moodTimes.forEach(time => {
      const moodDate = new Date(currentDate)
      moodDate.setHours(time.hour, time.min, 0, 0)

      activities.push({
        id: activityId++,
        type: 'mood',
        date: formatDate(moodDate),
        time: formatTime(moodDate),
        mood: moods[Math.floor(Math.random() * moods.length)],
        notes: '',
        timestamp: moodDate.toISOString()
      })
    })

    // Temperature (weekly)
    if (day % 7 === 0) {
      const tempDate = new Date(currentDate)
      tempDate.setHours(18, 0, 0, 0)

      activities.push({
        id: activityId++,
        type: 'temperature',
        date: formatDate(tempDate),
        time: formatTime(tempDate),
        temperature: (97.5 + Math.random() * 1.5).toFixed(1),
        notes: 'Weekly check',
        timestamp: tempDate.toISOString()
      })
    }

    // Growth (weekly)
    if (day % 7 === 0) {
      const growthDate = new Date(currentDate)
      growthDate.setHours(10, 0, 0, 0)

      const baseWeight = 7.5
      const weightGain = (day / 60) * 2

      activities.push({
        id: activityId++,
        type: 'growth',
        date: formatDate(growthDate),
        time: formatTime(growthDate),
        weight: (baseWeight + weightGain + Math.random() * 0.2 - 0.1).toFixed(1),
        length: (20 + (day / 60) * 2 + Math.random() * 0.5).toFixed(1),
        headCircumference: (14.5 + (day / 60) * 1 + Math.random() * 0.2).toFixed(1),
        notes: 'Weekly measurement',
        timestamp: growthDate.toISOString()
      })
    }

    // Medication (daily)
    const medDate = new Date(currentDate)
    medDate.setHours(9, 0, 0, 0)

    activities.push({
      id: activityId++,
      type: 'medication',
      date: formatDate(medDate),
      time: formatTime(medDate),
      medicationName: 'Vitamin D Drops',
      medicationAmount: '400 IU',
      notes: '',
      timestamp: medDate.toISOString()
    })

    // Bath (60-80% of days)
    if (Math.random() > 0.3) {
      const bathDate = new Date(currentDate)
      bathDate.setHours(19, 0, 0, 0)

      activities.push({
        id: activityId++,
        type: 'other',
        date: formatDate(bathDate),
        time: formatTime(bathDate),
        otherActivityType: 'bath',
        notes: 'Evening bath time',
        timestamp: bathDate.toISOString()
      })
    }

    // Tummy time (daily)
    const tummyDate = new Date(currentDate)
    tummyDate.setHours(15, 30, 0, 0)

    activities.push({
      id: activityId++,
      type: 'other',
      date: formatDate(tummyDate),
      time: formatTime(tummyDate),
      otherActivityType: 'tummyTime',
      duration: Math.floor(Math.random() * 5) + 3,
      notes: 'Daily tummy time',
      timestamp: tummyDate.toISOString()
    })
  }

  return activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
}
