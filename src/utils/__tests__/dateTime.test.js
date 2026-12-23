/**
 * Unit Tests for dateTime utility functions
 */

import {
  getTodayString,
  formatDate,
  formatDateForInput,
  getTimeSinceActivity,
  getPreviousDay,
  getNextDay,
  calculateAgeInMonths,
  formatTime
} from '../dateTime'

describe('dateTime utilities', () => {
  describe('getTodayString', () => {
    it('should return today\'s date in YYYY-MM-DD format', () => {
      const result = getTodayString()
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/
      expect(result).toMatch(dateRegex)
    })

    it('should return the same date when called multiple times on the same day', () => {
      const first = getTodayString()
      const second = getTodayString()
      expect(first).toBe(second)
    })
  })

  describe('formatDate', () => {
    it('should format ISO date string correctly', () => {
      const result = formatDate('2024-01-15')
      expect(result).toContain('January')
      expect(result).toContain('15')
      expect(result).toContain('2024')
    })

    it('should handle different months', () => {
      const dec = formatDate('2024-12-25')
      expect(dec).toContain('December')
      const mar = formatDate('2024-03-01')
      expect(mar).toContain('March')
    })

    it('should handle single digit days', () => {
      const result = formatDate('2024-01-05')
      expect(result).toContain('January')
      expect(result).toContain('5')
      expect(result).toContain('2024')
    })

    it('should handle invalid dates', () => {
      const result = formatDate('')
      expect(result).toContain('Invalid')
    })
  })

  describe('formatDateForInput', () => {
    it('should format date for input field', () => {
      const result = formatDateForInput('2024-01-15')
      expect(result).toBe('2024-01-15')
    })
  })

  describe('getTimeSinceActivity', () => {
    it('should return time since activity', () => {
      const today = new Date()
      const dateStr = today.toISOString().split('T')[0]
      const result = getTimeSinceActivity(dateStr, '12:00')
      expect(typeof result).toBe('string')
    })
  })

  describe('getPreviousDay', () => {
    it('should return previous day', () => {
      const result = getPreviousDay('2024-01-15')
      expect(result).toBe('2024-01-14')
    })

    it('should handle month boundary', () => {
      const result = getPreviousDay('2024-02-01')
      expect(result).toBe('2024-01-31')
    })
  })

  describe('getNextDay', () => {
    it('should return next day', () => {
      const result = getNextDay('2024-01-15')
      expect(result).toBe('2024-01-16')
    })

    it('should handle month boundary', () => {
      const result = getNextDay('2024-01-31')
      expect(result).toBe('2024-02-01')
    })
  })

  describe('calculateAgeInMonths', () => {
    it('should calculate age in months', () => {
      const birthDate = new Date()
      birthDate.setMonth(birthDate.getMonth() - 3)
      const result = calculateAgeInMonths(birthDate.toISOString().split('T')[0])
      expect(result).toBeGreaterThanOrEqual(2)
      expect(result).toBeLessThanOrEqual(4)
    })

    it('should return 0 for newborns', () => {
      const birthDate = new Date()
      const result = calculateAgeInMonths(birthDate.toISOString().split('T')[0])
      expect(result).toBe(0)
    })
  })

  describe('formatTime', () => {
    it('should format morning time to 12-hour format', () => {
      expect(formatTime('09:30')).toBe('9:30 AM')
    })

    it('should format afternoon time to 12-hour format', () => {
      expect(formatTime('14:45')).toBe('2:45 PM')
    })

    it('should format midnight correctly', () => {
      expect(formatTime('00:00')).toBe('12:00 AM')
    })

    it('should format noon correctly', () => {
      expect(formatTime('12:00')).toBe('12:00 PM')
    })

    it('should handle empty string', () => {
      expect(formatTime('')).toBe('')
    })

    it('should handle null/undefined', () => {
      expect(formatTime(null)).toBe('')
      expect(formatTime(undefined)).toBe('')
    })
  })
})
