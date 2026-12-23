/**
 * Photo Utilities - Handle photo storage, compression, and management
 */

/**
 * Compress and convert image to base64
 * @param {File} file - Image file to compress
 * @param {number} maxWidth - Maximum width of compressed image
 * @param {number} quality - JPEG quality (0-1)
 * @returns {Promise<string>} Base64 encoded image
 */
export const compressImage = (file, maxWidth = 1200, quality = 0.85) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      const img = new Image()

      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.width
        let height = img.height

        // Calculate new dimensions maintaining aspect ratio
        if (width > maxWidth) {
          height = (height * maxWidth) / width
          width = maxWidth
        }

        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        // Convert to base64
        const base64 = canvas.toDataURL('image/jpeg', quality)
        resolve(base64)
      }

      img.onerror = () => reject(new Error('Failed to load image'))
      img.src = e.target.result
    }

    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

/**
 * Create thumbnail from image
 * @param {string} base64Image - Base64 encoded image
 * @param {number} size - Thumbnail size
 * @returns {Promise<string>} Base64 encoded thumbnail
 */
export const createThumbnail = (base64Image, size = 200) => {
  return new Promise((resolve, reject) => {
    const img = new Image()

    img.onload = () => {
      const canvas = document.createElement('canvas')
      const aspectRatio = img.width / img.height

      let width, height
      if (aspectRatio > 1) {
        width = size
        height = size / aspectRatio
      } else {
        height = size
        width = size * aspectRatio
      }

      canvas.width = width
      canvas.height = height

      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)

      const thumbnail = canvas.toDataURL('image/jpeg', 0.7)
      resolve(thumbnail)
    }

    img.onerror = () => reject(new Error('Failed to create thumbnail'))
    img.src = base64Image
  })
}

/**
 * Validate image file
 * @param {File} file - File to validate
 * @param {number} maxSizeMB - Maximum file size in MB
 * @returns {Object} Validation result
 */
export const validateImageFile = (file, maxSizeMB = 10) => {
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  const maxSizeBytes = maxSizeMB * 1024 * 1024

  if (!file) {
    return { valid: false, error: 'No file selected' }
  }

  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Please select a valid image (JPG, PNG, or WebP)' }
  }

  if (file.size > maxSizeBytes) {
    return { valid: false, error: `Image size must be less than ${maxSizeMB}MB` }
  }

  return { valid: true }
}

/**
 * Generate photo metadata
 * @param {Object} options - Photo metadata options
 * @returns {Object} Photo metadata object
 */
export const generatePhotoMetadata = ({ activityId, activityType, milestone = null, caption = '' }) => {
  return {
    id: `photo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    activityId,
    activityType,
    milestone,
    caption,
    tags: []
  }
}

/**
 * Save photos to localStorage
 * @param {Array} photos - Array of photo objects
 */
export const savePhotosToStorage = (photos) => {
  try {
    localStorage.setItem('babylog_photos', JSON.stringify(photos))
  } catch (error) {
    console.error('Error saving photos')
    // If quota exceeded, try to clean up old photos
    if (error.name === 'QuotaExceededError') {
      console.warn('Storage quota exceeded. Consider using external storage.')
    }
  }
}

/**
 * Load photos from localStorage
 * @returns {Array} Array of photo objects
 */
export const loadPhotosFromStorage = () => {
  try {
    const stored = localStorage.getItem('babylog_photos')
    return stored ? JSON.parse(stored) : []
  } catch (error) {
    console.error('Error loading photos')
    return []
  }
}

/**
 * Group photos by date
 * @param {Array} photos - Array of photo objects with activities
 * @returns {Object} Photos grouped by date
 */
export const groupPhotosByDate = (photos) => {
  return photos.reduce((grouped, photo) => {
    const date = photo.date || new Date(photo.timestamp).toISOString().split('T')[0]
    if (!grouped[date]) {
      grouped[date] = []
    }
    grouped[date].push(photo)
    return grouped
  }, {})
}

/**
 * Group photos by month
 * @param {Array} photos - Array of photo objects
 * @returns {Object} Photos grouped by month (YYYY-MM)
 */
export const groupPhotosByMonth = (photos) => {
  return photos.reduce((grouped, photo) => {
    const date = photo.date || new Date(photo.timestamp).toISOString().split('T')[0]
    const month = date.substring(0, 7) // YYYY-MM
    if (!grouped[month]) {
      grouped[month] = []
    }
    grouped[month].push(photo)
    return grouped
  }, {})
}

/**
 * Filter photos by date range
 * @param {Array} photos - Array of photo objects
 * @param {string} startDate - Start date (YYYY-MM-DD)
 * @param {string} endDate - End date (YYYY-MM-DD)
 * @returns {Array} Filtered photos
 */
export const filterPhotosByDateRange = (photos, startDate, endDate) => {
  return photos.filter(photo => {
    const photoDate = photo.date || new Date(photo.timestamp).toISOString().split('T')[0]
    return photoDate >= startDate && photoDate <= endDate
  })
}

/**
 * Get week start date
 * @param {string} date - Date string (YYYY-MM-DD)
 * @returns {string} Week start date (Monday)
 */
export const getWeekStartDate = (date) => {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // Adjust to Monday
  const monday = new Date(d.setDate(diff))
  return monday.toISOString().split('T')[0]
}

/**
 * Get month date range
 * @param {string} yearMonth - Year-month string (YYYY-MM)
 * @returns {Object} Start and end dates
 */
export const getMonthDateRange = (yearMonth) => {
  const [year, month] = yearMonth.split('-').map(Number)
  const startDate = new Date(year, month - 1, 1)
  const endDate = new Date(year, month, 0)

  return {
    start: startDate.toISOString().split('T')[0],
    end: endDate.toISOString().split('T')[0]
  }
}

/**
 * Calculate storage usage
 * @param {Array} photos - Array of photo objects
 * @returns {Object} Storage statistics
 */
export const calculateStorageUsage = (photos) => {
  const totalSize = photos.reduce((sum, photo) => {
    const imageSize = photo.image ? photo.image.length : 0
    const thumbnailSize = photo.thumbnail ? photo.thumbnail.length : 0
    return sum + imageSize + thumbnailSize
  }, 0)

  const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(2)

  return {
    photoCount: photos.length,
    totalSize,
    totalSizeMB,
    averageSizeMB: photos.length > 0 ? (totalSize / photos.length / (1024 * 1024)).toFixed(2) : 0
  }
}
