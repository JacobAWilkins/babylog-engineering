/**
 * Photo Collage Generator - Create monthly photo collages
 */

/**
 * Generate a photo collage from multiple images
 * @param {Array} photos - Array of photo objects with base64 images
 * @param {Object} options - Collage options
 * @returns {Promise<string>} Base64 encoded collage image
 */
export const generateCollage = async (photos, options = {}) => {
  const {
    width = 1200,
    height = 1600,
    backgroundColor = '#ffffff',
    padding = 20,
    title = '',
    maxPhotos = 12
  } = options

  // Limit number of photos
  const photosToUse = photos.slice(0, maxPhotos)

  if (photosToUse.length === 0) {
    throw new Error('No photos provided')
  }

  // Create canvas
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  // Fill background
  ctx.fillStyle = backgroundColor
  ctx.fillRect(0, 0, width, height)

  // Add title if provided
  let titleHeight = 0
  if (title) {
    titleHeight = 80
    ctx.fillStyle = '#333333'
    ctx.font = 'bold 36px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(title, width / 2, 50)
  }

  // Calculate grid layout
  const layout = calculateCollageLayout(photosToUse.length)
  const availableHeight = height - titleHeight - (padding * 2)
  const availableWidth = width - (padding * 2)

  const cellWidth = (availableWidth - (layout.cols - 1) * padding) / layout.cols
  const cellHeight = (availableHeight - (layout.rows - 1) * padding) / layout.rows

  // Load and draw images
  await Promise.all(
    photosToUse.map((photo, index) => {
      return new Promise((resolve, reject) => {
        const img = new Image()

        img.onload = () => {
          const row = Math.floor(index / layout.cols)
          const col = index % layout.cols

          const x = padding + col * (cellWidth + padding)
          const y = titleHeight + padding + row * (cellHeight + padding)

          // Draw image maintaining aspect ratio
          drawImageCentered(ctx, img, x, y, cellWidth, cellHeight)
          resolve()
        }

        img.onerror = () => reject(new Error(`Failed to load image ${index}`))
        img.src = photo.image || photo.thumbnail
      })
    })
  )

  // Convert to base64
  return canvas.toDataURL('image/jpeg', 0.9)
}

/**
 * Calculate optimal grid layout for number of photos
 * @param {number} count - Number of photos
 * @returns {Object} Layout with rows and cols
 */
const calculateCollageLayout = (count) => {
  const layouts = {
    1: { rows: 1, cols: 1 },
    2: { rows: 1, cols: 2 },
    3: { rows: 2, cols: 2 },
    4: { rows: 2, cols: 2 },
    5: { rows: 2, cols: 3 },
    6: { rows: 2, cols: 3 },
    7: { rows: 3, cols: 3 },
    8: { rows: 3, cols: 3 },
    9: { rows: 3, cols: 3 },
    10: { rows: 3, cols: 4 },
    11: { rows: 3, cols: 4 },
    12: { rows: 3, cols: 4 }
  }

  return layouts[Math.min(count, 12)] || { rows: 4, cols: 4 }
}

/**
 * Draw image centered in a rectangle maintaining aspect ratio
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Image} img - Image to draw
 * @param {number} x - X position
 * @param {number} y - Y position
 * @param {number} maxWidth - Maximum width
 * @param {number} maxHeight - Maximum height
 */
const drawImageCentered = (ctx, img, x, y, maxWidth, maxHeight) => {
  const imgAspect = img.width / img.height
  const boxAspect = maxWidth / maxHeight

  let drawWidth, drawHeight, drawX, drawY

  if (imgAspect > boxAspect) {
    // Image is wider than box
    drawWidth = maxWidth
    drawHeight = maxWidth / imgAspect
    drawX = x
    drawY = y + (maxHeight - drawHeight) / 2
  } else {
    // Image is taller than box
    drawHeight = maxHeight
    drawWidth = maxHeight * imgAspect
    drawX = x + (maxWidth - drawWidth) / 2
    drawY = y
  }

  // Draw image
  ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight)

  // Draw border
  ctx.strokeStyle = '#dddddd'
  ctx.lineWidth = 2
  ctx.strokeRect(x, y, maxWidth, maxHeight)
}

/**
 * Generate monthly summary collage with stats
 * @param {Array} photos - Array of photo objects
 * @param {Object} monthStats - Monthly statistics
 * @param {string} monthName - Month name (e.g., "January 2026")
 * @returns {Promise<string>} Base64 encoded collage
 */
export const generateMonthlyMemoryCollage = async (photos, monthStats, monthName) => {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1800
  const ctx = canvas.getContext('2d')

  // Background gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
  gradient.addColorStop(0, '#f8f9ff')
  gradient.addColorStop(1, '#fff5f8')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Title
  ctx.fillStyle = '#333333'
  ctx.font = 'bold 48px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(monthName, canvas.width / 2, 60)

  // Stats section
  const statsY = 120
  ctx.font = '18px Arial, sans-serif'
  ctx.fillStyle = '#666666'

  const stats = [
    `📸 ${photos.length} Photos`,
    `🍼 ${monthStats.feedings || 0} Feedings`,
    `💩 ${monthStats.diapers || 0} Diapers`,
    `😴 ${monthStats.sleepHours || 0}h Sleep`
  ]

  stats.forEach((stat, index) => {
    ctx.fillText(stat, 150 + index * 250, statsY)
  })

  // Photos grid
  const gridStartY = 180
  const photosToShow = photos.slice(0, 9)
  const cellSize = 360
  const spacing = 20

  await Promise.all(
    photosToShow.map((photo, index) => {
      return new Promise((resolve, reject) => {
        const img = new Image()

        img.onload = () => {
          const row = Math.floor(index / 3)
          const col = index % 3

          const x = 30 + col * (cellSize + spacing)
          const y = gridStartY + row * (cellSize + spacing)

          drawImageCentered(ctx, img, x, y, cellSize, cellSize)
          resolve()
        }

        img.onerror = () => resolve() // Skip failed images
        img.src = photo.image || photo.thumbnail
      })
    })
  )

  // Footer
  ctx.font = 'italic 16px Arial, sans-serif'
  ctx.fillStyle = '#999999'
  ctx.fillText('Created with BabyLog 💕', canvas.width / 2, canvas.height - 30)

  return canvas.toDataURL('image/jpeg', 0.9)
}
