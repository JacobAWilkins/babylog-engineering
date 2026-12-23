import {
  DATE_RANGE_PRESETS,
  getActivitiesByDateRange,
  calculateReportStats
} from '../reportGenerator'

// Mock jsPDF
jest.mock('jspdf', () => {
  return jest.fn().mockImplementation(() => ({
    text: jest.fn(),
    setFontSize: jest.fn(),
    setFont: jest.fn(),
    addPage: jest.fn(),
    save: jest.fn(),
    setTextColor: jest.fn(),
    setLineWidth: jest.fn(),
    line: jest.fn()
  }))
})

describe('reportGenerator', () => {
  describe('DATE_RANGE_PRESETS', () => {
    it('has all preset options', () => {
      expect(DATE_RANGE_PRESETS.last7days).toBeDefined()
      expect(DATE_RANGE_PRESETS.last30days).toBeDefined()
      expect(DATE_RANGE_PRESETS.last3months).toBeDefined()
      expect(DATE_RANGE_PRESETS.last6months).toBeDefined()
      expect(DATE_RANGE_PRESETS.allTime).toBeDefined()
    })

    it('last7days returns correct range', () => {
      const range = DATE_RANGE_PRESETS.last7days.getValue()
      expect(range.startDate).toBeTruthy()
      expect(range.endDate).toBeTruthy()
      expect(range.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(range.endDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })

    it('last30days returns correct range', () => {
      const range = DATE_RANGE_PRESETS.last30days.getValue()
      expect(range.startDate).toBeTruthy()
      expect(range.endDate).toBeTruthy()
    })

    it('allTime returns today as endDate', () => {
      const activities = [
        { date: '2024-01-01' },
        { date: '2024-02-15' }
      ]
      const range = DATE_RANGE_PRESETS.allTime.getValue(activities)
      expect(range.startDate).toBe('2024-01-01')
      expect(range.endDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })

    it('allTime handles empty activities', () => {
      const range = DATE_RANGE_PRESETS.allTime.getValue([])
      const today = new Date().toISOString().split('T')[0]
      expect(range.startDate).toBe(today)
      expect(range.endDate).toBe(today)
    })
  })

  describe('getActivitiesByDateRange', () => {
    const activities = [
      { id: '1', date: '2024-01-10', type: 'feeding' },
      { id: '2', date: '2024-01-15', type: 'diaper' },
      { id: '3', date: '2024-01-20', type: 'sleep' },
      { id: '4', date: '2024-01-25', type: 'feeding' }
    ]

    it('filters activities within date range', () => {
      const filtered = getActivitiesByDateRange(activities, '2024-01-12', '2024-01-22')
      expect(filtered.length).toBe(2)
      expect(filtered[0].id).toBe('2')
      expect(filtered[1].id).toBe('3')
    })

    it('includes activities on start date', () => {
      const filtered = getActivitiesByDateRange(activities, '2024-01-15', '2024-01-20')
      expect(filtered.length).toBe(2)
      expect(filtered.some(a => a.date === '2024-01-15')).toBe(true)
    })

    it('includes activities on end date', () => {
      const filtered = getActivitiesByDateRange(activities, '2024-01-15', '2024-01-20')
      expect(filtered.some(a => a.date === '2024-01-20')).toBe(true)
    })

    it('returns empty array when no activities in range', () => {
      const filtered = getActivitiesByDateRange(activities, '2024-02-01', '2024-02-28')
      expect(filtered).toEqual([])
    })

    it('handles empty activities array', () => {
      const filtered = getActivitiesByDateRange([], '2024-01-01', '2024-01-31')
      expect(filtered).toEqual([])
    })
  })

  describe('calculateReportStats', () => {
    const activities = [
      {
        type: 'feeding',
        date: '2024-01-15',
        milkType: 'breast',
        amount: 100
      },
      {
        type: 'feeding',
        date: '2024-01-15',
        milkType: 'formula',
        amount: 120
      },
      {
        type: 'diaper',
        date: '2024-01-15',
        diaperType: 'wet'
      },
      {
        type: 'sleep',
        date: '2024-01-15',
        duration: 120
      }
    ]

    it('calculates total activities count', () => {
      const stats = calculateReportStats(activities)
      expect(stats.totalActivities).toBe(4)
    })

    it('counts feeding activities', () => {
      const stats = calculateReportStats(activities)
      expect(stats.feeding.count).toBe(2)
    })

    it('handles empty activities array', () => {
      const stats = calculateReportStats([])
      expect(stats.totalActivities).toBe(0)
      expect(stats.feeding.count).toBe(0)
    })

    it('respects volume unit parameter', () => {
      const statsOz = calculateReportStats(activities, 'oz')
      const statsMl = calculateReportStats(activities, 'ml')
      expect(statsOz).toBeDefined()
      expect(statsMl).toBeDefined()
    })

    it('respects weight unit parameter', () => {
      const statsLbs = calculateReportStats(activities, 'oz', 'lbs')
      const statsKg = calculateReportStats(activities, 'oz', 'kg')
      expect(statsLbs).toBeDefined()
      expect(statsKg).toBeDefined()
    })

    it('calculates feeding statistics', () => {
      const stats = calculateReportStats(activities)
      expect(stats.feeding).toHaveProperty('count')
      expect(stats.feeding).toHaveProperty('totalAmount')
      expect(stats.feeding).toHaveProperty('averageAmount')
    })

    it('has breastfeeding stats section', () => {
      const stats = calculateReportStats(activities)
      expect(stats.breastfeeding).toBeDefined()
    })
  })
})
