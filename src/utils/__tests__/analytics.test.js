/**
 * Unit Tests for analytics utility functions
 */

import {
  mlToOz,
  ozToMl,
  kgToLbs,
  lbsToKg
} from '../analytics'

describe('analytics utilities', () => {
  describe('Volume conversions', () => {
    describe('mlToOz', () => {
      it('should convert milliliters to ounces correctly', () => {
        expect(mlToOz(30)).toBe('1.0')
        expect(mlToOz(60)).toBe('2.0')
        expect(mlToOz(120)).toBe('4.1')
      })

      it('should handle zero and decimal values', () => {
        expect(mlToOz(0)).toBe('0.0')
        expect(mlToOz(15)).toBe('0.5')
      })

      it('should return string with 1 decimal place', () => {
        const result = mlToOz(100)
        expect(result).toMatch(/^\d+\.\d$/)
      })
    })

    describe('ozToMl', () => {
      it('should convert ounces to milliliters correctly', () => {
        expect(ozToMl(1)).toBe('29.6')
        expect(ozToMl(4)).toBe('118.3')
        expect(ozToMl(8)).toBe('236.6')
      })

      it('should handle decimal ounces', () => {
        expect(ozToMl(2.5)).toBe('73.9')
      })

      it('should return string with 1 decimal place', () => {
        const result = ozToMl(3)
        expect(result).toMatch(/^\d+\.\d$/)
      })

      it('should be inverse of mlToOz (approximately)', () => {
        const ml = 100
        const oz = parseFloat(mlToOz(ml))
        const backToMl = parseFloat(ozToMl(oz))
        // Allow a 1ml tolerance due to rounding
        expect(Math.abs(backToMl - ml)).toBeLessThanOrEqual(1)
      })
    })
  })

  describe('Weight conversions', () => {
    describe('kgToLbs', () => {
      it('should convert kilograms to pounds correctly', () => {
        expect(kgToLbs(1)).toBe('2.20')
        expect(kgToLbs(5)).toBe('11.02')
        expect(kgToLbs(10)).toBe('22.05')
      })

      it('should handle decimal values', () => {
        expect(kgToLbs(3.5)).toBe('7.72')
      })

      it('should return string with 2 decimal places', () => {
        const result = kgToLbs(7)
        expect(result).toMatch(/^\d+\.\d{2}$/)
      })
    })

    describe('lbsToKg', () => {
      it('should convert pounds to kilograms correctly', () => {
        expect(lbsToKg(1)).toBe('0.45')
        expect(lbsToKg(10)).toBe('4.54')
        expect(lbsToKg(20)).toBe('9.07')
      })

      it('should be inverse of kgToLbs (approximately)', () => {
        const kg = 5
        const lbs = parseFloat(kgToLbs(kg))
        const backToKg = parseFloat(lbsToKg(lbs))
        expect(backToKg).toBeCloseTo(kg, 1)
      })
    })
  })

  describe('Integration tests', () => {
    it('should handle realistic baby feeding conversions', () => {
      const activities = [
        { amount: ozToMl(4) },
        { amount: ozToMl(5) },
        { amount: ozToMl(4.5) },
        { amount: ozToMl(5.5) }
      ].map(a => ({ ...a, amount: parseFloat(a.amount) }))

      const total = activities.reduce((sum, a) => sum + a.amount, 0)
      const totalOz = parseFloat(mlToOz(total))

      expect(totalOz).toBeCloseTo(19, 0)
    })

    it('should track growth measurements over time', () => {
      const weights = [7.5, 8.0, 8.5, 9.0, 9.5] // lbs
      const weightsInKg = weights.map(w => parseFloat(lbsToKg(w)))

      const trend = weightsInKg[weightsInKg.length - 1] - weightsInKg[0]
      expect(trend).toBeGreaterThan(0)
    })
  })
})
