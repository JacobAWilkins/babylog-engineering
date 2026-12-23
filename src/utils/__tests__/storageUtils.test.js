import {
  STORAGE_KEYS,
  getStorageItem,
  setStorageItem,
  removeStorageItem,
  clearAllStorage,
  isValidActivity,
  isValidDateString,
  isValidTimeString,
  isValidEmail
} from '../storageUtils'

// Mock cloudSync module
jest.mock('../cloudSync', () => ({
  syncActivitiesToCloud: jest.fn().mockResolvedValue(true),
  syncBabiesToCloud: jest.fn().mockResolvedValue(true),
  isOnline: jest.fn().mockReturnValue(true)
}))

describe('storageUtils', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
  })

  describe('STORAGE_KEYS', () => {
    it('has all required storage keys', () => {
      expect(STORAGE_KEYS.BABIES).toBe('babyTrackerBabies')
      expect(STORAGE_KEYS.ACTIVITIES).toBe('babyTrackerActivities')
      expect(STORAGE_KEYS.PREFERENCES).toBe('babyTrackerPreferences')
      expect(STORAGE_KEYS.ACTIVE_BABY).toBe('babyTrackerActiveBaby')
      expect(STORAGE_KEYS.VOLUME_UNIT).toBe('babyTrackerVolumeUnit')
      expect(STORAGE_KEYS.TEMPERATURE_UNIT).toBe('babyTrackerTemperatureUnit')
      expect(STORAGE_KEYS.AUTH_USER).toBe('babyTrackerAuthUser')
    })
  })

  describe('getStorageItem', () => {
    it('retrieves and parses stored item', () => {
      const data = { name: 'Emma', age: 6 }
      localStorage.setItem('test', JSON.stringify(data))

      const result = getStorageItem('test')
      expect(result).toEqual(data)
    })

    it('returns default value when item does not exist', () => {
      const result = getStorageItem('nonexistent', { default: true })
      expect(result).toEqual({ default: true })
    })

    it('returns null as default when not specified', () => {
      const result = getStorageItem('nonexistent')
      expect(result).toBeNull()
    })

    it('handles JSON parse errors gracefully', () => {
      localStorage.setItem('invalid', 'not-json{')
      const result = getStorageItem('invalid', 'fallback')
      expect(result).toBe('fallback')
    })
  })

  describe('setStorageItem', () => {
    it('stores item as JSON', () => {
      const data = { name: 'Emma' }
      const success = setStorageItem('test', data)

      expect(success).toBe(true)
      expect(localStorage.getItem('test')).toBe(JSON.stringify(data))
    })

    it('handles primitive values', () => {
      setStorageItem('string', 'hello')
      setStorageItem('number', 42)
      setStorageItem('boolean', true)

      expect(getStorageItem('string')).toBe('hello')
      expect(getStorageItem('number')).toBe(42)
      expect(getStorageItem('boolean')).toBe(true)
    })

    it('handles arrays', () => {
      const arr = [1, 2, 3]
      setStorageItem('array', arr)
      expect(getStorageItem('array')).toEqual(arr)
    })

    it('returns true on success', () => {
      const result = setStorageItem('test', { data: true })
      expect(result).toBe(true)
    })
  })

  describe('removeStorageItem', () => {
    it('removes item from storage', () => {
      localStorage.setItem('test', 'value')
      const success = removeStorageItem('test')

      expect(success).toBe(true)
      expect(localStorage.getItem('test')).toBeNull()
    })

    it('returns true even if item does not exist', () => {
      const success = removeStorageItem('nonexistent')
      expect(success).toBe(true)
    })
  })

  describe('clearAllStorage', () => {
    beforeEach(() => {
      localStorage.setItem(STORAGE_KEYS.BABIES, 'babies')
      localStorage.setItem(STORAGE_KEYS.ACTIVITIES, 'activities')
      localStorage.setItem(STORAGE_KEYS.AUTH_USER, 'user')
      localStorage.setItem(STORAGE_KEYS.PREFERENCES, 'prefs')
    })

    it('clears all storage keys', () => {
      const success = clearAllStorage()

      expect(success).toBe(true)
      expect(localStorage.getItem(STORAGE_KEYS.BABIES)).toBeNull()
      expect(localStorage.getItem(STORAGE_KEYS.ACTIVITIES)).toBeNull()
      expect(localStorage.getItem(STORAGE_KEYS.AUTH_USER)).toBeNull()
    })

    it('preserves keys specified in keysToKeep', () => {
      clearAllStorage([STORAGE_KEYS.AUTH_USER])

      expect(localStorage.getItem(STORAGE_KEYS.AUTH_USER)).toBe('user')
      expect(localStorage.getItem(STORAGE_KEYS.BABIES)).toBeNull()
      expect(localStorage.getItem(STORAGE_KEYS.ACTIVITIES)).toBeNull()
    })

    it('handles empty keysToKeep array', () => {
      const success = clearAllStorage([])
      expect(success).toBe(true)
    })
  })

  describe('isValidActivity', () => {
    it('returns true for valid activity', () => {
      const activity = {
        type: 'feeding',
        date: '2024-01-15',
        time: '10:00'
      }
      expect(isValidActivity(activity)).toBeTruthy()
    })

    it('returns falsy for missing type', () => {
      const activity = {
        date: '2024-01-15'
      }
      expect(isValidActivity(activity)).toBeFalsy()
    })

    it('returns falsy for missing date', () => {
      const activity = {
        type: 'feeding'
      }
      expect(isValidActivity(activity)).toBeFalsy()
    })

    it('returns falsy for invalid date format', () => {
      const activity = {
        type: 'feeding',
        date: '01/15/2024' // Wrong format
      }
      expect(isValidActivity(activity)).toBeFalsy()
    })

    it('returns falsy for non-string date', () => {
      const activity = {
        type: 'feeding',
        date: 20240115
      }
      expect(isValidActivity(activity)).toBeFalsy()
    })

    it('returns falsy for null', () => {
      expect(isValidActivity(null)).toBeFalsy()
    })
  })

  describe('isValidDateString', () => {
    it('returns true for valid date', () => {
      expect(isValidDateString('2024-01-15')).toBeTruthy()
      expect(isValidDateString('2024-12-31')).toBeTruthy()
    })

    it('returns false for invalid format', () => {
      expect(isValidDateString('01/15/2024')).toBeFalsy()
      expect(isValidDateString('2024-1-15')).toBeFalsy()
      expect(isValidDateString('15-01-2024')).toBeFalsy()
    })

    it('returns false for null/undefined', () => {
      expect(isValidDateString(null)).toBeFalsy()
      expect(isValidDateString(undefined)).toBeFalsy()
    })

    it('returns false for empty string', () => {
      expect(isValidDateString('')).toBeFalsy()
    })
  })

  describe('isValidTimeString', () => {
    it('returns true for valid 24-hour time', () => {
      expect(isValidTimeString('10:30')).toBeTruthy()
      expect(isValidTimeString('00:00')).toBeTruthy()
      expect(isValidTimeString('23:59')).toBeTruthy()
    })

    it('accepts single digit hours', () => {
      expect(isValidTimeString('9:30')).toBeTruthy()
      expect(isValidTimeString('0:00')).toBeTruthy()
    })

    it('returns false for invalid format', () => {
      expect(isValidTimeString('10:30:00')).toBeFalsy()
      expect(isValidTimeString('10-30')).toBeFalsy()
      expect(isValidTimeString('1030')).toBeFalsy()
    })

    it('returns false for invalid hours', () => {
      expect(isValidTimeString('24:00')).toBeFalsy()
      expect(isValidTimeString('25:30')).toBeFalsy()
    })

    it('returns false for invalid minutes', () => {
      expect(isValidTimeString('10:60')).toBeFalsy()
      expect(isValidTimeString('10:99')).toBeFalsy()
    })

    it('returns false for null/undefined', () => {
      expect(isValidTimeString(null)).toBeFalsy()
      expect(isValidTimeString(undefined)).toBeFalsy()
    })
  })

  describe('isValidEmail', () => {
    it('returns true for valid email', () => {
      expect(isValidEmail('user@example.com')).toBeTruthy()
      expect(isValidEmail('test.user@domain.co.uk')).toBeTruthy()
      expect(isValidEmail('user+tag@example.com')).toBeTruthy()
    })

    it('returns false for missing @', () => {
      expect(isValidEmail('userexample.com')).toBeFalsy()
    })

    it('returns false for missing domain', () => {
      expect(isValidEmail('user@')).toBeFalsy()
    })

    it('returns false for missing TLD', () => {
      expect(isValidEmail('user@domain')).toBeFalsy()
    })

    it('returns false for spaces', () => {
      expect(isValidEmail('user @example.com')).toBeFalsy()
      expect(isValidEmail('user@example .com')).toBeFalsy()
    })

    it('returns false for null/undefined', () => {
      expect(isValidEmail(null)).toBeFalsy()
      expect(isValidEmail(undefined)).toBeFalsy()
    })

    it('returns false for empty string', () => {
      expect(isValidEmail('')).toBeFalsy()
    })
  })
})
