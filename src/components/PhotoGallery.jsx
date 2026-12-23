import { usePhotoSource } from '../utils/usePhotoSource'
import { useState, useEffect, useCallback } from 'react'
import { ACTIVITY_CONFIG, OTHER_ACTIVITY_CONFIG } from '../constants/activity'
import { formatDate } from '../utils/dateTime'
import './PhotoGallery.css'

function PhotoGallery({ photo, allPhotos = [], onClose, onDelete }) {
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    if (photo && allPhotos.length > 0) {
      const index = allPhotos.findIndex(p => p.id === photo.id)
      if (index !== -1) {
        setCurrentIndex(index)
      }
    }
  }, [photo, allPhotos])

  const currentPhoto = allPhotos[currentIndex] || photo

  const handlePrevious = useCallback(() => {
    setCurrentIndex(index => Math.max(0, index - 1))
  }, [])

  const handleNext = useCallback(() => {
    setCurrentIndex(index => index < allPhotos.length - 1 ? index + 1 : index)
  }, [allPhotos.length])

  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'ArrowLeft') handlePrevious()
      if (e.key === 'ArrowRight') handleNext()
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyPress)
    return () => document.removeEventListener('keydown', handleKeyPress)
  }, [handlePrevious, handleNext, onClose])

  const source = usePhotoSource(currentPhoto)
  if (!currentPhoto) return null

  const getActivityIcon = () => {
    if (currentPhoto.activityType === 'other' && currentPhoto.otherActivityType) {
      return OTHER_ACTIVITY_CONFIG[currentPhoto.otherActivityType]?.icon || '🎯'
    }
    return ACTIVITY_CONFIG[currentPhoto.activityType]?.icon || '📝'
  }

  const getActivityLabel = () => {
    if (currentPhoto.activityType === 'other' && currentPhoto.otherActivityType) {
      return OTHER_ACTIVITY_CONFIG[currentPhoto.otherActivityType]?.label || 'Other'
    }
    return ACTIVITY_CONFIG[currentPhoto.activityType]?.label || currentPhoto.activityType
  }

  const photoDate = currentPhoto.activityDate ? formatDate(currentPhoto.activityDate) : new Date(currentPhoto.timestamp).toLocaleDateString()
  const photoTime = currentPhoto.activityTime
    ? new Date(`2000-01-01T${currentPhoto.activityTime}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : new Date(currentPhoto.timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

  return (
    <div className="photo-gallery-overlay" onClick={onClose}>
      <div className="photo-gallery-modal" onClick={(e) => e.stopPropagation()}>
        <button className="btn-close-gallery" onClick={onClose} title="Close (Esc)">
          ✕
        </button>

        <div className="gallery-content">
          <div className="gallery-image-container">
            {allPhotos.length > 1 && currentIndex > 0 && (
              <button className="gallery-nav-btn prev" onClick={handlePrevious} title="Previous (←)">
                ‹
              </button>
            )}

            <img src={source} alt={currentPhoto.caption || 'Baby photo'} />

            {allPhotos.length > 1 && currentIndex < allPhotos.length - 1 && (
              <button className="gallery-nav-btn next" onClick={handleNext} title="Next (→)">
                ›
              </button>
            )}

            {currentPhoto.milestone && (
              <div className="gallery-milestone-badge">
                🎉 {currentPhoto.milestone}
              </div>
            )}
          </div>

          <div className="gallery-info">
            <div className="gallery-header">
              <div className="gallery-meta">
                <span className="gallery-activity-tag">
                  {getActivityIcon()} {getActivityLabel()}
                </span>
                <span className="gallery-datetime">
                  {photoDate} • {photoTime}
                </span>
              </div>

              {allPhotos.length > 1 && (
                <div className="gallery-counter">
                  {currentIndex + 1} / {allPhotos.length}
                </div>
              )}
            </div>

            {currentPhoto.caption && (
              <div className="gallery-caption">
                <h3>📝 Caption</h3>
                <p>{currentPhoto.caption}</p>
              </div>
            )}

            {currentPhoto.notes && (
              <div className="gallery-notes">
                <h3>💭 Activity Notes</h3>
                <p>{currentPhoto.notes}</p>
              </div>
            )}

            <div className="gallery-actions">
              <a
                href={source}
                download={`baby-photo-${currentPhoto.activityDate || new Date(currentPhoto.timestamp).toISOString().split('T')[0]}.jpg`}
                className="btn-gallery-action"
              >
                📥 Download
              </a>

              {onDelete && (
                <button
                  className="btn-gallery-action danger"
                  onClick={() => {
                    if (window.confirm('Are you sure you want to delete this photo?')) {
                      onDelete(currentPhoto)
                      if (allPhotos.length === 1) {
                        onClose()
                      } else {
                        if (currentIndex >= allPhotos.length - 1) {
                          setCurrentIndex(currentIndex - 1)
                        }
                      }
                    }
                  }}
                >
                  🗑️ Delete
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PhotoGallery
