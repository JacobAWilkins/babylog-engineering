/**
 * Test Data Generator for Current Baby
 * 
 * Usage:
 * 1. Make sure you're logged in and have a baby selected
 * 2. Open browser console (F12)
 * 3. Copy and paste this ENTIRE file into the console
 * 4. Wait for confirmation message
 * 5. Data will appear immediately (no refresh needed)
 * 
 * This adds 2 months of realistic baby activity data to your CURRENT baby
 */

(function () {
  console.log('🚀 Starting test data generation...')

  // Wait for React to be available
  setTimeout(() => {
    try {
      // Get the current babies from localStorage
      const babiesStr = localStorage.getItem('babies')
      if (!babiesStr) {
        console.error('❌ No babies found in localStorage. Please make sure you have a baby created.')
        return
      }

      const babies = JSON.parse(babiesStr)
      if (babies.length === 0) {
        console.error('❌ No babies found. Please create a baby first.')
        return
      }

      // Get active baby
      const activeBabyId = localStorage.getItem('activeBabyId')
      let targetBaby = babies.find(b => b.id === activeBabyId) || babies[0]

      console.log(`📝 Adding test data to: ${targetBaby.name}`)

      const today = new Date()
      const twoMonthsAgo = new Date(today)
      twoMonthsAgo.setMonth(today.getMonth() - 2)

      const activities = []
      let activityId = Date.now()

      // Helper to format date
      const formatDate = (date) => date.toISOString().split('T')[0]
      const formatTime = (date) => date.toTimeString().slice(0, 5)

      console.log('⏳ Generating activities...')

      // Generate activities for each day
      for (let day = 0; day < 60; day++) {
        const currentDate = new Date(twoMonthsAgo)
        currentDate.setDate(twoMonthsAgo.getDate() + day)

        // Feeding schedule: Every 2-3 hours (8-10 times per day)
        const feedingTimes = [
          { hour: 6, min: 0 }, { hour: 8, min: 30 }, { hour: 11, min: 0 },
          { hour: 13, min: 30 }, { hour: 16, min: 0 }, { hour: 18, min: 30 },
          { hour: 21, min: 0 }, { hour: 23, min: 30 }, { hour: 2, min: 0 }, { hour: 4, min: 30 }
        ]

        feedingTimes.forEach((time, idx) => {
          const feedDate = new Date(currentDate)
          feedDate.setHours(time.hour, time.min, 0, 0)

          // Alternate between breastfeeding and bottle
          if (idx % 3 === 0) {
            // Breastfeeding
            activities.push({
              id: activityId++,
              type: 'breastfeeding',
              date: formatDate(feedDate),
              time: formatTime(feedDate),
              leftDuration: Math.floor(Math.random() * 5) + 8, // 8-12 min
              rightDuration: Math.floor(Math.random() * 5) + 8, // 8-12 min
              notes: idx === 0 ? 'Morning feed' : '',
              timestamp: feedDate.toISOString()
            })
          } else {
            // Bottle feeding
            activities.push({
              id: activityId++,
              type: 'feeding',
              date: formatDate(feedDate),
              time: formatTime(feedDate),
              amount: Math.floor(Math.random() * 2) + 3, // 3-4 oz
              notes: '',
              timestamp: feedDate.toISOString()
            })
          }
        })

        // Diaper changes: 8-10 times per day
        const diaperTimes = [
          { hour: 6, min: 30 }, { hour: 9, min: 0 }, { hour: 11, min: 30 },
          { hour: 14, min: 0 }, { hour: 16, min: 30 }, { hour: 19, min: 0 },
          { hour: 21, min: 30 }, { hour: 0, min: 0 }, { hour: 2, min: 30 }, { hour: 5, min: 0 }
        ]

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

        // Sleep: 4-5 naps per day
        const napTimes = [
          { hour: 7, min: 0, duration: 60 }, // Morning nap
          { hour: 10, min: 0, duration: 90 }, // Mid-morning nap
          { hour: 14, min: 0, duration: 120 }, // Afternoon nap
          { hour: 17, min: 30, duration: 45 }, // Evening catnap
          { hour: 22, min: 0, duration: 240 } // Night sleep (4 hours)
        ]

        napTimes.forEach(({ hour, min, duration }) => {
          const sleepDate = new Date(currentDate)
          sleepDate.setHours(hour, min, 0, 0)

          activities.push({
            id: activityId++,
            type: 'sleep',
            date: formatDate(sleepDate),
            time: formatTime(sleepDate),
            duration: duration + Math.floor(Math.random() * 20) - 10, // +/- 10 min variance
            notes: '',
            timestamp: sleepDate.toISOString()
          })
        })

        // Pumping: 2-3 times per day
        if (day % 1 === 0) {
          const pumpTimes = [
            { hour: 10, min: 0 },
            { hour: 15, min: 0 },
            { hour: 22, min: 0 }
          ]

          pumpTimes.slice(0, Math.random() > 0.3 ? 3 : 2).forEach(time => {
            const pumpDate = new Date(currentDate)
            pumpDate.setHours(time.hour, time.min, 0, 0)

            activities.push({
              id: activityId++,
              type: 'pumping',
              date: formatDate(pumpDate),
              time: formatTime(pumpDate),
              leftAmount: (Math.random() * 1.5 + 2).toFixed(1), // 2-3.5 oz
              rightAmount: (Math.random() * 1.5 + 2).toFixed(1), // 2-3.5 oz
              notes: '',
              timestamp: pumpDate.toISOString()
            })
          })
        }

        // Mood tracking: 2 times per day
        const moods = ['happy', 'fussy', 'calm', 'crying']
        const moodTimes = [{ hour: 12, min: 0 }, { hour: 20, min: 0 }]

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

        // Temperature: Once a week
        if (day % 7 === 0) {
          const tempDate = new Date(currentDate)
          tempDate.setHours(18, 0, 0, 0)

          activities.push({
            id: activityId++,
            type: 'temperature',
            date: formatDate(tempDate),
            time: formatTime(tempDate),
            temperature: (97.5 + Math.random() * 1.5).toFixed(1), // 97.5-99°F
            notes: 'Weekly check',
            timestamp: tempDate.toISOString()
          })
        }

        // Growth measurements: Once a week
        if (day % 7 === 0) {
          const growthDate = new Date(currentDate)
          growthDate.setHours(10, 0, 0, 0)

          // Progressive weight gain
          const baseWeight = 7.5 // Starting weight in lbs
          const weightGain = (day / 60) * 2 // Gain ~2 lbs over 2 months

          activities.push({
            id: activityId++,
            type: 'growth',
            date: formatDate(growthDate),
            time: formatTime(growthDate),
            weight: (baseWeight + weightGain + Math.random() * 0.2 - 0.1).toFixed(1),
            length: (20 + (day / 60) * 2 + Math.random() * 0.5).toFixed(1), // 20-22 inches
            headCircumference: (14.5 + (day / 60) * 1 + Math.random() * 0.2).toFixed(1), // 14.5-15.5 inches
            notes: 'Weekly measurement',
            timestamp: growthDate.toISOString()
          })
        }

        // Medication: Daily vitamin D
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

        // Other activities: Bath, tummy time, etc.
        if (day % 2 === 0) {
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

        if (day % 1 === 0) {
          const tummyDate = new Date(currentDate)
          tummyDate.setHours(15, 30, 0, 0)

          activities.push({
            id: activityId++,
            type: 'other',
            date: formatDate(tummyDate),
            time: formatTime(tummyDate),
            otherActivityType: 'tummyTime',
            duration: Math.floor(Math.random() * 5) + 3, // 3-7 minutes
            notes: 'Daily tummy time',
            timestamp: tummyDate.toISOString()
          })
        }
      }

      console.log(`✅ Generated ${activities.length} activities`)

      // Sort activities by timestamp (most recent first)
      const allActivities = [...(targetBaby.activities || []), ...activities].sort((a, b) =>
        new Date(b.timestamp) - new Date(a.timestamp)
      )

      // Update the target baby with new activities
      targetBaby.activities = allActivities
      targetBaby.updated_at = new Date().toISOString()

      // Update in the babies array
      const updatedBabies = babies.map(b =>
        b.id === targetBaby.id ? targetBaby : b
      )

      // Save back to localStorage
      localStorage.setItem('babies', JSON.stringify(updatedBabies))

      console.log(`✅ Added ${activities.length} NEW activities to ${targetBaby.name}`)
      console.log(`📊 Total activities now: ${allActivities.length}`)
      console.log(`📊 New activity breakdown:`)
      console.log(`   - Feeding: ${activities.filter(a => a.type === 'feeding').length}`)
      console.log(`   - Breastfeeding: ${activities.filter(a => a.type === 'breastfeeding').length}`)
      console.log(`   - Diaper: ${activities.filter(a => a.type === 'diaper').length}`)
      console.log(`   - Sleep: ${activities.filter(a => a.type === 'sleep').length}`)
      console.log(`   - Pumping: ${activities.filter(a => a.type === 'pumping').length}`)
      console.log(`   - Mood: ${activities.filter(a => a.type === 'mood').length}`)
      console.log(`   - Temperature: ${activities.filter(a => a.type === 'temperature').length}`)
      console.log(`   - Growth: ${activities.filter(a => a.type === 'growth').length}`)
      console.log(`   - Medication: ${activities.filter(a => a.type === 'medication').length}`)
      console.log(`   - Other: ${activities.filter(a => a.type === 'other').length}`)
      console.log(`\n✨ SUCCESS! Data has been added to localStorage.`)
      console.log(`📱 Now MANUALLY refresh your page (F5 or Cmd+R) to see the data.`)
      console.log(`⚠️  If you're logged in with Supabase, the sync will happen automatically after refresh.`)

    } catch (error) {
      console.error('❌ Error generating test data:', error)
    }
  }, 500)
})()

// Auto-execute
console.log('📦 Test data generator loaded and running...')
