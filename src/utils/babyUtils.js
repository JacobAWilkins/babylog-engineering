/**
 * Baby Utilities
 * Functions for baby data manipulation and calculations
 */

/**
 * Generate a unique identifier for a baby
 * Uses timestamp + random string for uniqueness
 * @returns {string} Unique baby ID
 */
export const generateBabyId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substring(2)
}

/**
 * Calculate baby's age in a human-readable format
 * @param {string} birthDate - Birth date in YYYY-MM-DD format
 * @returns {string} Age display (e.g., "2 months old")
 */
export const formatBabyAge = (birthDate) => {
  const today = new Date()
  const birth = new Date(birthDate + 'T00:00:00')
  const diffTime = today - birth
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays < 1) return 'Just born'
  if (diffDays < 7) return `${diffDays} day${diffDays === 1 ? '' : 's'} old`

  const weeks = Math.floor(diffDays / 7)
  if (weeks < 4) return `${weeks} week${weeks === 1 ? '' : 's'} old`

  const months = Math.floor(diffDays / 30)
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} old`

  const years = Math.floor(diffDays / 365)
  return `${years} year${years === 1 ? '' : 's'} old`
}

/**
 * Calculate baby's exact age in days
 * @param {string} birthDate - Birth date in YYYY-MM-DD format
 * @returns {number} Age in days
 */
export const calculateBabyAgeInDays = (birthDate) => {
  const today = new Date()
  const birth = new Date(birthDate + 'T00:00:00')
  const diffTime = today - birth
  return Math.floor(diffTime / (1000 * 60 * 60 * 24))
}

/**
 * Check if a baby's data has valid required fields
 * @param {Object} baby - Baby data object
 * @returns {boolean} True if baby data is valid
 */
export const isValidBaby = (baby) => {
  return baby && baby.id && baby.name && baby.birthDate
}

/**
 * Sort babies by creation order (oldest first)
 * @param {Array} babies - Array of baby objects
 * @returns {Array} Sorted babies
 */
export const sortBabiesByCreation = (babies) => {
  return [...babies].sort((a, b) => {
    const aTime = parseInt(a.id.split('-')[0], 36) || 0
    const bTime = parseInt(b.id.split('-')[0], 36) || 0
    return aTime - bTime
  })
}

/**
 * Get a baby by ID from a list
 * @param {Array} babies - Array of baby objects
 * @param {string} babyId - ID to search for
 * @returns {Object|null} Baby object or null if not found
 */
export const getBabyById = (babies, babyId) => {
  return babies.find(b => b.id === babyId) || null
}

/**
 * Validate baby name (not empty, not just whitespace)
 * @param {string} name - Baby name to validate
 * @returns {boolean} True if name is valid
 */
export const isValidBabyName = (name) => {
  return name && name.trim().length > 0 && name.length <= 50
}
