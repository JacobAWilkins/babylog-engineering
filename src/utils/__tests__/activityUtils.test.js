import {
  getDiaperEmojiString,
  getActivityColor,
  getActivityIcon,
  getActivityLabel,
  isBottleMilk,
  calculateBabyAge,
  filterActivitiesByDate,
  sortActivitiesByTime,
  groupActivitiesByType
} from '../activityUtils'

describe('activityUtils', () => {
  describe('getDiaperEmojiString', () => {
    it('returns empty string for null/undefined', () => {
      expect(getDiaperEmojiString(null)).toBe('')
      expect(getDiaperEmojiString(undefined)).toBe('')
    })

    it('returns wet emoji for wet diapers', () => {
      const result = getDiaperEmojiString({ wet: 2 })
      expect(result).toBeTruthy()
      expect(result.length).toBeGreaterThan(0)
    })

    it('returns dirty emoji for dirty diapers', () => {
      const result = getDiaperEmojiString({ dirty: 1 })
      expect(result).toBeTruthy()
    })

    it('handles mixed diaper types', () => {
      const result = getDiaperEmojiString({ wet: 1, dirty: 1 })
      expect(result).toBeTruthy()
    })
  })

  describe('getActivityColor', () => {
    it('returns color for feeding', () => {
      const color = getActivityColor('feeding')
      expect(color).toBeTruthy()
      expect(color).toMatch(/^#/)
    })

    it('returns color for diaper', () => {
      const color = getActivityColor('diaper')
      expect(color).toBeTruthy()
      expect(color).toMatch(/^#/)
    })

    it('returns default color for unknown type', () => {
      const color = getActivityColor('unknown')
      expect(color).toBe('#6366f1')
    })
  })

  describe('getActivityIcon', () => {
    it('returns icon for feeding', () => {
      const icon = getActivityIcon('feeding')
      expect(icon).toBeTruthy()
    })

    it('returns icon for sleep', () => {
      const icon = getActivityIcon('sleep')
      expect(icon).toBeTruthy()
    })

    it('returns default icon for unknown type', () => {
      const icon = getActivityIcon('unknown')
      expect(icon).toBe('•')
    })
  })

  describe('getActivityLabel', () => {
    it('returns label for feeding', () => {
      const label = getActivityLabel('feeding')
      expect(label).toBeTruthy()
      expect(typeof label).toBe('string')
    })

    it('returns activity type as label for unknown type', () => {
      const label = getActivityLabel('custom')
      expect(label).toBe('custom')
    })
  })

  describe('isBottleMilk', () => {
    it('returns true for expressed milk', () => {
      expect(isBottleMilk('expressed')).toBe(true)
    })

    it('returns true for formula', () => {
      expect(isBottleMilk('formula')).toBe(true)
    })

    it('returns false for breast', () => {
      expect(isBottleMilk('breast')).toBe(false)
    })

    it('returns false for other values', () => {
      expect(isBottleMilk('other')).toBe(false)
      expect(isBottleMilk(null)).toBe(false)
    })
  })

  describe('calculateBabyAge', () => {
    it('calculates age correctly', () => {
      const oneYearAgo = new Date()
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)
      const birthDate = oneYearAgo.toISOString().split('T')[0]

      const age = calculateBabyAge(birthDate)
      expect(age.days).toBeGreaterThan(350)
      expect(age.weeks).toBeGreaterThan(50)
      expect(age.months).toBeGreaterThan(10)
      expect(age.years).toBeGreaterThanOrEqual(0)
    })

    it('returns all age units', () => {
      const birthDate = '2024-01-01'
      const age = calculateBabyAge(birthDate)

      expect(age).toHaveProperty('days')
      expect(age).toHaveProperty('weeks')
      expect(age).toHaveProperty('months')
      expect(age).toHaveProperty('years')
    })
  })

  describe('filterActivitiesByDate', () => {
    const activities = [
      { id: '1', type: 'feeding', date: '2024-01-15', time: '10:00' },
      { id: '2', type: 'diaper', date: '2024-01-16', time: '11:00' },
      { id: '3', type: 'sleep', date: '2024-01-15', time: '12:00' }
    ]

    it('filters activities by specific date', () => {
      const filtered = filterActivitiesByDate(activities, '2024-01-15')
      expect(filtered.length).toBe(2)
      expect(filtered.every(a => a.date === '2024-01-15')).toBe(true)
    })

    it('returns empty array when no activities match', () => {
      const filtered = filterActivitiesByDate(activities, '2024-01-20')
      expect(filtered.length).toBe(0)
    })

    it('handles empty activities array', () => {
      const filtered = filterActivitiesByDate([], '2024-01-15')
      expect(filtered).toEqual([])
    })
  })

  describe('sortActivitiesByTime', () => {
    const activities = [
      { id: '1', type: 'feeding', date: '2024-01-15', time: '10:00' },
      { id: '2', type: 'diaper', date: '2024-01-16', time: '11:00' },
      { id: '3', type: 'sleep', date: '2024-01-15', time: '12:00' }
    ]

    it('sorts activities newest first', () => {
      const sorted = sortActivitiesByTime(activities)
      expect(sorted[0].id).toBe('2') // 2024-01-16 11:00
      expect(sorted[2].id).toBe('1') // 2024-01-15 10:00
    })

    it('does not mutate original array', () => {
      const original = [...activities]
      sortActivitiesByTime(activities)
      expect(activities).toEqual(original)
    })

    it('handles empty array', () => {
      const sorted = sortActivitiesByTime([])
      expect(sorted).toEqual([])
    })
  })

  describe('groupActivitiesByType', () => {
    const activities = [
      { id: '1', type: 'feeding', date: '2024-01-15' },
      { id: '2', type: 'diaper', date: '2024-01-15' },
      { id: '3', type: 'feeding', date: '2024-01-16' },
      { id: '4', type: 'sleep', date: '2024-01-15' }
    ]

    it('groups activities by type', () => {
      const grouped = groupActivitiesByType(activities)
      expect(grouped.feeding.length).toBe(2)
      expect(grouped.diaper.length).toBe(1)
      expect(grouped.sleep.length).toBe(1)
    })

    it('returns empty object for empty array', () => {
      const grouped = groupActivitiesByType([])
      expect(grouped).toEqual({})
    })

    it('preserves activity data in groups', () => {
      const grouped = groupActivitiesByType(activities)
      expect(grouped.feeding[0].id).toBe('1')
      expect(grouped.feeding[1].id).toBe('3')
    })
  })
})
