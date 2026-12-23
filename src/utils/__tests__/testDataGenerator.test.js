/**
 * Unit Tests for testDataGenerator utility
 */

import { generateTestActivities } from '../testDataGenerator'

describe('testDataGenerator', () => {
  describe('generateTestActivities', () => {
    it('should generate activities from birth date to today', () => {
      const birthDate = new Date()
      birthDate.setMonth(birthDate.getMonth() - 1) // 1 month ago

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])

      expect(activities).toBeDefined()
      expect(Array.isArray(activities)).toBe(true)
      expect(activities.length).toBeGreaterThan(0)
    })

    it('should generate activities with correct structure', () => {
      const birthDate = new Date()
      birthDate.setDate(birthDate.getDate() - 7) // 1 week ago

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])
      const firstActivity = activities[0]

      expect(firstActivity).toHaveProperty('id')
      expect(firstActivity).toHaveProperty('type')
      expect(firstActivity).toHaveProperty('date')
      expect(firstActivity).toHaveProperty('time')
      expect(firstActivity).toHaveProperty('timestamp')
    })

    it('should generate different activity types', () => {
      const birthDate = new Date()
      birthDate.setDate(birthDate.getDate() - 10)

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])
      const types = new Set(activities.map(a => a.type))

      expect(types.has('feeding')).toBe(true)
      expect(types.has('diaper')).toBe(true)
      expect(types.has('sleep')).toBe(true)
    })

    it('should generate feeding activities with realistic amounts in ml', () => {
      const birthDate = new Date()
      birthDate.setDate(birthDate.getDate() - 5)

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])
      const feedings = activities.filter(a => a.type === 'feeding')

      expect(feedings.length).toBeGreaterThan(0)
      feedings.forEach(feeding => {
        expect(feeding.amount).toBeGreaterThan(50) // At least ~2 oz in ml
        expect(feeding.amount).toBeLessThan(300) // Less than ~10 oz in ml
      })
    })

    it('should generate diaper changes with valid types', () => {
      const birthDate = new Date()
      birthDate.setDate(birthDate.getDate() - 3)

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])
      const diapers = activities.filter(a => a.type === 'diaper')

      const validTypes = ['wet', 'dirty', 'mixed']
      diapers.forEach(diaper => {
        expect(validTypes).toContain(diaper.diaperType)
      })
    })

    it('should generate sleep activities with durations', () => {
      const birthDate = new Date()
      birthDate.setDate(birthDate.getDate() - 7)

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])
      const sleeps = activities.filter(a => a.type === 'sleep')

      expect(sleeps.length).toBeGreaterThan(0)
      sleeps.forEach(sleep => {
        expect(sleep.duration).toBeGreaterThan(0)
        expect(sleep.duration).toBeLessThan(500) // Less than ~8 hours
      })
    })

    it('should generate activities in chronological order', () => {
      const birthDate = new Date()
      birthDate.setDate(birthDate.getDate() - 5)

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])

      for (let i = 1; i < activities.length; i++) {
        const prev = new Date(activities[i - 1].timestamp)
        const curr = new Date(activities[i].timestamp)
        expect(prev >= curr).toBe(true) // Should be sorted newest first
      }
    })

    it('should generate realistic daily feeding totals (~24 oz / ~710 ml)', () => {
      const birthDate = new Date()
      birthDate.setDate(birthDate.getDate() - 2) // 2 days for better average

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])
      const feedings = activities.filter(a => a.type === 'feeding')

      const dates = [...new Set(feedings.map(f => f.date))]
      const dailyTotals = dates.map(date => {
        return feedings
          .filter(f => f.date === date)
          .reduce((sum, f) => sum + f.amount, 0)
      })

      // Check that at least one day has a reasonable total
      const hasReasonableTotal = dailyTotals.some(total => total > 300 && total < 1200)
      expect(hasReasonableTotal).toBe(true)

      // Check that all totals are positive
      dailyTotals.forEach(total => {
        expect(total).toBeGreaterThan(0)
      })
    })

    it('should generate varied number of activities per day', () => {
      const birthDate = new Date()
      birthDate.setDate(birthDate.getDate() - 3)

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])

      const dates = [...new Set(activities.map(a => a.date))]
      const dailyCounts = dates.map(date =>
        activities.filter(a => a.date === date).length
      )

      // Should have variation in daily totals due to randomization
      const uniqueCounts = new Set(dailyCounts)
      expect(uniqueCounts.size).toBeGreaterThan(1)
    })

    it('should handle birth date equal to today', () => {
      const today = new Date().toISOString().split('T')[0]

      const activities = generateTestActivities(today)

      expect(activities).toBeDefined()
      expect(Array.isArray(activities)).toBe(true)
    })

    it('should generate unique IDs for each activity', () => {
      const birthDate = new Date()
      birthDate.setDate(birthDate.getDate() - 5)

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])
      const ids = activities.map(a => a.id)
      const uniqueIds = new Set(ids)

      expect(uniqueIds.size).toBe(ids.length)
    })

    it('should fallback to 2 months ago when no birth date provided', () => {
      const activities = generateTestActivities()

      expect(activities).toBeDefined()
      expect(activities.length).toBeGreaterThan(0)

      // Should have roughly 2 months worth of data
      const dates = [...new Set(activities.map(a => a.date))]
      expect(dates.length).toBeGreaterThan(50)
    })

    it('should generate pumping activities with left and right amounts', () => {
      const birthDate = new Date()
      birthDate.setDate(birthDate.getDate() - 7)

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])
      const pumpings = activities.filter(a => a.type === 'pumping')

      if (pumpings.length > 0) {
        pumpings.forEach(pump => {
          expect(pump.leftAmount).toBeGreaterThan(0)
          expect(pump.rightAmount).toBeGreaterThan(0)
          expect(pump.leftAmount).toBeLessThan(150) // Less than ~5 oz
          expect(pump.rightAmount).toBeLessThan(150)
        })
      }
    })

    it('should generate breastfeeding with left and right durations', () => {
      const birthDate = new Date()
      birthDate.setDate(birthDate.getDate() - 5)

      const activities = generateTestActivities(birthDate.toISOString().split('T')[0])
      const breastfeedings = activities.filter(a => a.type === 'breastfeeding')

      expect(breastfeedings.length).toBeGreaterThan(0)
      breastfeedings.forEach(bf => {
        expect(bf.leftDuration).toBeGreaterThanOrEqual(10)
        expect(bf.leftDuration).toBeLessThanOrEqual(17)
        expect(bf.rightDuration).toBeGreaterThanOrEqual(10)
        expect(bf.rightDuration).toBeLessThanOrEqual(17)
      })
    })
  })
})
