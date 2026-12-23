/**
 * Image URL Caching Service
 * Caches image URLs and signed URLs to reduce Supabase egress
 */

// In-memory cache for image URLs
const imageUrlCache = new Map()
const CACHE_DURATION = 50 * 60 * 1000 // 50 minutes (signed URLs expire in 1 hour)

/**
 * Get cached image URL if still valid
 * @param {string} key - Cache key (typically storage path)
 * @returns {string|null} Cached URL or null
 */
export const getCachedImageUrl = (key) => {
  if (!key) return null

  const cached = imageUrlCache.get(key)
  if (!cached) return null

  const now = Date.now()
  if (now - cached.timestamp > CACHE_DURATION) {
    imageUrlCache.delete(key)
    return null
  }

  return cached.url
}

/**
 * Set image URL in cache
 * @param {string} key - Cache key (typically storage path)
 * @param {string} url - Image URL to cache
 */
export const setCachedImageUrl = (key, url) => {
  if (!key || !url) return

  imageUrlCache.set(key, {
    url,
    timestamp: Date.now()
  })
}

/**
 * Clear specific image from cache
 * @param {string} key - Cache key to clear
 */
export const clearCachedImage = (key) => {
  imageUrlCache.delete(key)
}

/**
 * Clear all cached images
 */
export const clearAllCachedImages = () => {
  imageUrlCache.clear()
}

/**
 * Get cache size
 * @returns {number} Number of cached images
 */
export const getCacheSize = () => {
  return imageUrlCache.size
}

/**
 * Preload images into cache
 * @param {Array} images - Array of {key, url} objects
 */
export const preloadImages = (images) => {
  images.forEach(({ key, url }) => {
    if (key && url) {
      setCachedImageUrl(key, url)
    }
  })
}

/**
 * Clean expired entries from cache
 */
export const cleanExpiredCache = () => {
  const now = Date.now()
  let cleanedCount = 0

  for (const [key, value] of imageUrlCache.entries()) {
    if (now - value.timestamp > CACHE_DURATION) {
      imageUrlCache.delete(key)
      cleanedCount++
    }
  }

  return cleanedCount
}

/**
 * Get cache statistics
 * @returns {Object} Cache stats
 */
export const getCacheStats = () => {
  const now = Date.now()
  let validCount = 0
  let expiredCount = 0

  for (const value of imageUrlCache.values()) {
    if (now - value.timestamp > CACHE_DURATION) {
      expiredCount++
    } else {
      validCount++
    }
  }

  return {
    total: imageUrlCache.size,
    valid: validCount,
    expired: expiredCount
  }
}

// Automatically clean cache every 10 minutes
setInterval(cleanExpiredCache, 10 * 60 * 1000)
