import { usePhotoSource } from '../utils/usePhotoSource'
/**
 * BabyProfile Component
 * 
 * Displays baby information including:
 * - Baby photo with upload/edit/delete functionality
 * - Baby name
 * - Current age (automatically calculated from birth date)
 * - Birth date
 * 
 * Features:
 * - Photo stored in Supabase Storage
 * - Image size validation (max 5MB)
 */

import { useState, useEffect } from 'react'
import { uploadPhotoToStorage, deletePhotoFromStorage } from '../utils/storageService'
import { supabase } from '../lib/supabaseClient'
import './BabyProfile.css'

function BabyProfile({ babyName, babyBirthDate, babyPhotoUrl, onImageUpdate, babyId }) {
  const [showUploadModal, setShowUploadModal] = useState(false)
  const source = usePhotoSource(babyPhotoUrl)
  const [age, setAge] = useState('')
  const [uploading, setUploading] = useState(false)

  // Calculate age whenever birth date changes
  useEffect(() => {
    if (babyBirthDate) {
      setAge(calculateAge(babyBirthDate))
    }
  }, [babyBirthDate])

  const handleImageChange = async (e) => {
    const file = e.target.files[0]
    if (file) {
      // Validate file size (limit to 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB')
        return
      }

      setUploading(true)

      try {
        // Get current user
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          alert('Please sign in to upload photos')
          return
        }

        // Delete old photo if exists
        if (babyPhotoUrl && typeof babyPhotoUrl === 'object' && babyPhotoUrl.storagePath) {
          await deletePhotoFromStorage(babyPhotoUrl.storagePath)
        }

        // Upload new photo
        const uploadResult = await uploadPhotoToStorage(user.id, babyId, file)

        if (!uploadResult.success) {
          alert(`Upload failed: ${uploadResult.error}`)
          return
        }

        // Update with photo storage path
        onImageUpdate?.({
          storagePath: uploadResult.path
        })

        setShowUploadModal(false)
      } catch (error) {
        console.error('Error uploading photo')
        alert('Failed to upload photo. Please try again.')
      } finally {
        setUploading(false)
      }
    }
  }

  /**
   * Remove baby photo
   */
  const handleRemoveImage = async () => {
    if (confirm('Remove baby photo?')) {
      // Delete from storage if it's a storage photo
      if (babyPhotoUrl && typeof babyPhotoUrl === 'object' && babyPhotoUrl.storagePath) {
        await deletePhotoFromStorage(babyPhotoUrl.storagePath)
      }

      onImageUpdate?.(null)
    }
  }

  return (
    <div className="baby-profile">
      <div className="profile-container">
        <h2 className="baby-name">{babyName || 'Your Baby'}</h2>

        <div className="profile-content">
          <div className="profile-photo-container">
            {babyPhotoUrl ? (
              <div className="profile-photo-wrapper">
                <img
                  src={source}
                  alt={babyName}
                  className="profile-photo"
                />
                <button
                  className="btn-change-photo"
                  onClick={() => setShowUploadModal(true)}
                  title="Change photo"
                  disabled={uploading}
                >
                  {uploading ? '⏳' : '📷'}
                </button>
                <button
                  className="btn-remove-photo"
                  onClick={handleRemoveImage}
                  title="Remove photo"
                  disabled={uploading}
                >
                  ✕
                </button>
              </div>
            ) : (
              <button
                className="btn-upload-photo"
                onClick={() => setShowUploadModal(true)}
                disabled={uploading}
              >
                <div className="upload-icon">{uploading ? '⏳' : '📸'}</div>
                <div className="upload-text">{uploading ? 'Uploading...' : 'Add Photo'}</div>
              </button>
            )}
          </div>

          <div className="profile-info">
            {age && (
              <div className="age-display">
                <div className="age-label">Age</div>
                <div className="age-value">{age}</div>
              </div>
            )}
            {babyBirthDate && (
              <div className="birth-date">
                Born: {parseDateString(babyBirthDate).toLocaleDateString('en-US', {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {showUploadModal && (
        <div className="upload-modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="upload-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Upload Baby Photo</h3>
            <p>Choose a photo to display</p>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="file-input"
              id="photo-input"
            />
            <label htmlFor="photo-input" className="btn btn-primary">
              Choose Photo
            </label>
            <button
              className="btn btn-secondary"
              onClick={() => setShowUploadModal(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Parse date string (YYYY-MM-DD format) in local timezone
 * Avoids timezone offset issues that occur with new Date(dateString)
 * @param {string} dateString - Date in format YYYY-MM-DD
 * @returns {Date} Date object in local timezone
 */
function parseDateString(dateString) {
  const [year, month, day] = dateString.split('-')
  return new Date(year, month - 1, day)
}

/**
 * Calculate baby's current age from birth date
 * Returns formatted string like "8 months, 15 days old" or "1 year, 3 months old"
 * @param {string} birthDate - Birth date in YYYY-MM-DD format
 * @returns {string} Formatted age string
 */
function calculateAge(birthDate) {
  const birth = parseDateString(birthDate)
  const today = new Date()
  let months = today.getMonth() - birth.getMonth()
  let years = today.getFullYear() - birth.getFullYear()
  const days = today.getDate() - birth.getDate()

  if (days < 0) {
    months--
  }

  if (months < 0) {
    years--
    months += 12
  }

  if (years === 0 && months === 0) {
    const daysDiff = Math.floor((today - birth) / (1000 * 60 * 60 * 24))
    if (daysDiff === 0) return 'Born today!'
    if (daysDiff === 1) return '1 day old'
    return `${daysDiff} days old`
  }

  if (years === 0) {
    if (months === 1) return '1 month old'
    return `${months} months old`
  }

  if (months === 0) {
    if (years === 1) return '1 year old'
    return `${years} years old`
  }

  const yearText = years === 1 ? 'year' : 'years'
  const monthText = months === 1 ? 'month' : 'months'
  return `${years} ${yearText}, ${months} ${monthText} old`
}

export default BabyProfile
