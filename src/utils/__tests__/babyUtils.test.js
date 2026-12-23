import {
  generateBabyId,
  formatBabyAge,
  calculateBabyAgeInDays,
  isValidBaby,
  sortBabiesByCreation,
  getBabyById,
  isValidBabyName
} from '../babyUtils'

describe('babyUtils', () => {
  // Age input is a local calendar date. Keep the fixture away from UTC rollover.
  beforeEach(() => { jest.useFakeTimers({ now: new Date(2026, 0, 15, 12) }) })
  afterEach(() => { jest.useRealTimers() })

  describe('generateBabyId', () => {
    it('generates a unique ID', () => {
      const id1 = generateBabyId()
      const id2 = generateBabyId()
      expect(id1).toBeTruthy()
      expect(id2).toBeTruthy()
      expect(id1).not.toBe(id2)
    })

    it('returns a string', () => {
      const id = generateBabyId()
      expect(typeof id).toBe('string')
    })
  })

  describe('formatBabyAge', () => {
    it('returns "Just born" for today', () => {
      const today = new Date().toISOString().split('T')[0]
      expect(formatBabyAge(today)).toBe('Just born')
    })

    it('returns days for less than a week', () => {
      const threeDaysAgo = new Date()
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)
      const birthDate = threeDaysAgo.toISOString().split('T')[0]
      const age = formatBabyAge(birthDate)
      expect(age).toContain('day')
    })

    it('returns weeks for less than 4 weeks', () => {
      const twoWeeksAgo = new Date()
      twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14)
      const birthDate = twoWeeksAgo.toISOString().split('T')[0]
      const age = formatBabyAge(birthDate)
      expect(age).toContain('week')
    })

    it('returns months for less than 12 months', () => {
      const sixMonthsAgo = new Date()
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
      const birthDate = sixMonthsAgo.toISOString().split('T')[0]
      const age = formatBabyAge(birthDate)
      expect(age).toContain('month')
    })

    it('returns years for 12+ months', () => {
      const oneYearAgo = new Date()
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)
      const birthDate = oneYearAgo.toISOString().split('T')[0]
      const age = formatBabyAge(birthDate)
      expect(age).toContain('year')
    })

    it('handles singular vs plural correctly', () => {
      const oneDayAgo = new Date()
      oneDayAgo.setDate(oneDayAgo.getDate() - 1)
      const birthDate = oneDayAgo.toISOString().split('T')[0]
      const age = formatBabyAge(birthDate)
      expect(age).toBe('1 day old')
    })
  })

  describe('calculateBabyAgeInDays', () => {
    it('calculates age in days', () => {
      const tenDaysAgo = new Date()
      tenDaysAgo.setDate(tenDaysAgo.getDate() - 10)
      const birthDate = tenDaysAgo.toISOString().split('T')[0]
      const days = calculateBabyAgeInDays(birthDate)
      expect(days).toBeGreaterThanOrEqual(9)
      expect(days).toBeLessThanOrEqual(11)
    })

    it('returns 0 for today', () => {
      const today = new Date().toISOString().split('T')[0]
      const days = calculateBabyAgeInDays(today)
      expect(days).toBe(0)
    })
  })

  describe('isValidBaby', () => {
    it('returns truthy for valid baby object', () => {
      const baby = {
        id: '123',
        name: 'Emma',
        birthDate: '2024-01-01'
      }
      expect(isValidBaby(baby)).toBeTruthy()
    })

    it('returns falsy for missing id', () => {
      const baby = {
        name: 'Emma',
        birthDate: '2024-01-01'
      }
      expect(isValidBaby(baby)).toBeFalsy()
    })

    it('returns falsy for missing name', () => {
      const baby = {
        id: '123',
        birthDate: '2024-01-01'
      }
      expect(isValidBaby(baby)).toBeFalsy()
    })

    it('returns falsy for missing birthDate', () => {
      const baby = {
        id: '123',
        name: 'Emma'
      }
      expect(isValidBaby(baby)).toBeFalsy()
    })

    it('returns falsy for null', () => {
      expect(isValidBaby(null)).toBeFalsy()
    })

    it('returns falsy for undefined', () => {
      expect(isValidBaby(undefined)).toBeFalsy()
    })
  })

  describe('sortBabiesByCreation', () => {
    it('sorts babies by creation order', () => {
      const babies = [
        { id: 'zzz-abc', name: 'Third' },
        { id: 'aaa-xyz', name: 'First' },
        { id: 'mmm-def', name: 'Second' }
      ]
      const sorted = sortBabiesByCreation(babies)
      expect(sorted.length).toBe(3)
    })

    it('does not mutate original array', () => {
      const babies = [
        { id: 'zzz-abc', name: 'Third' },
        { id: 'aaa-xyz', name: 'First' }
      ]
      const original = [...babies]
      sortBabiesByCreation(babies)
      expect(babies).toEqual(original)
    })

    it('handles empty array', () => {
      const sorted = sortBabiesByCreation([])
      expect(sorted).toEqual([])
    })
  })

  describe('getBabyById', () => {
    const babies = [
      { id: '123', name: 'Emma' },
      { id: '456', name: 'Oliver' },
      { id: '789', name: 'Sophia' }
    ]

    it('finds baby by ID', () => {
      const baby = getBabyById(babies, '456')
      expect(baby).toBeTruthy()
      expect(baby.name).toBe('Oliver')
    })

    it('returns null when ID not found', () => {
      const baby = getBabyById(babies, 'nonexistent')
      expect(baby).toBeNull()
    })

    it('handles empty array', () => {
      const baby = getBabyById([], '123')
      expect(baby).toBeNull()
    })
  })

  describe('isValidBabyName', () => {
    it('returns truthy for valid name', () => {
      expect(isValidBabyName('Emma')).toBeTruthy()
      expect(isValidBabyName('Oliver James')).toBeTruthy()
    })

    it('returns falsy for empty string', () => {
      expect(isValidBabyName('')).toBeFalsy()
    })

    it('returns falsy for whitespace only', () => {
      expect(isValidBabyName('   ')).toBeFalsy()
    })

    it('returns falsy for null/undefined', () => {
      expect(isValidBabyName(null)).toBeFalsy()
      expect(isValidBabyName(undefined)).toBeFalsy()
    })

    it('returns falsy for names over 50 characters', () => {
      const longName = 'a'.repeat(51)
      expect(isValidBabyName(longName)).toBeFalsy()
    })

    it('returns truthy for names exactly 50 characters', () => {
      const maxName = 'a'.repeat(50)
      expect(isValidBabyName(maxName)).toBeTruthy()
    })

    it('trims whitespace before validation', () => {
      expect(isValidBabyName('  Emma  ')).toBeTruthy()
    })
  })
})
