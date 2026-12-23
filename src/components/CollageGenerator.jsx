import { useState } from 'react'
import { generateCollage, generateMonthlyMemoryCollage } from '../utils/collageGenerator'
import { groupPhotosByMonth, getMonthDateRange } from '../utils/photoUtils'
import './CollageGenerator.css'

function CollageGenerator({ photos, selectedMonth, onClose, babyName = 'Baby' }) {
  const [generating, setGenerating] = useState(false)
  const [collageImage, setCollageImage] = useState(null)
  const [error, setError] = useState(null)

  const handleGenerate = async () => {
    setGenerating(true)
    setError(null)

    try {
      const [year, month] = selectedMonth.split('-').map(Number)
      const monthName = new Date(year, month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

      // Get activity stats for the month (you can enhance this with actual data)
      const monthStats = {
        feedings: 0,
        diapers: 0,
        sleepHours: 0
      }

      const collage = await generateMonthlyMemoryCollage(photos, monthStats, monthName)
      setCollageImage(collage)

    } catch (err) {
      console.error('Error generating collage')
      setError('Failed to generate collage. Please try again.')
    } finally {
      setGenerating(false)
    }
  }

  const handleDownload = () => {
    if (!collageImage) return

    const link = document.createElement('a')
    link.href = collageImage
    link.download = `${babyName}-memory-collage-${selectedMonth}.jpg`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="collage-generator-overlay" onClick={onClose}>
      <div className="collage-generator-modal" onClick={(e) => e.stopPropagation()}>
        <div className="collage-header">
          <h2>🎨 Monthly Memory Collage</h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="collage-content">
          {!collageImage ? (
            <div className="collage-preview-empty">
              <div className="collage-info">
                <div className="collage-icon">📸</div>
                <h3>Create Your Memory Collage</h3>
                <p>Generate a beautiful photo collage from {photos.length} photos in this month</p>
                <ul className="collage-features">
                  <li>✨ Automatically arranged photos</li>
                  <li>📊 Monthly statistics included</li>
                  <li>🎨 Professional layout</li>
                  <li>📥 High-quality downloadable image</li>
                </ul>
              </div>

              <button
                className="btn-generate"
                onClick={handleGenerate}
                disabled={generating}
              >
                {generating ? '⏳ Generating Collage...' : '🎨 Generate Collage'}
              </button>

              {error && (
                <div className="error-message">
                  ⚠️ {error}
                </div>
              )}
            </div>
          ) : (
            <div className="collage-preview">
              <div className="collage-image-container">
                <img src={collageImage} alt="Memory collage" />
              </div>

              <div className="collage-actions">
                <button className="btn-download" onClick={handleDownload}>
                  📥 Download Collage
                </button>
                <button className="btn-regenerate" onClick={handleGenerate} disabled={generating}>
                  {generating ? '⏳ Regenerating...' : '🔄 Regenerate'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default CollageGenerator
