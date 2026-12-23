/**
 * AddBabyModal Component
 * 
 * Professional modal for adding new baby profiles
 * Replaces browser prompts with clean UI
 */

import { useState } from 'react'
import './AddBabyModal.css'

// Get today's date in YYYY-MM-DD format for date input max attribute
const getTodayString = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default function AddBabyModal({ isOpen, onClose, onAddBaby }) {
  const [name, setName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [gender, setGender] = useState('boy')
  const [photoUrl, setPhotoUrl] = useState('')
  const [photoPreview, setPhotoPreview] = useState(null)
  const [errors, setErrors] = useState({})

  const handleSubmit = (e) => {
    e.preventDefault()

    // Validation
    const newErrors = {}
    if (!name.trim()) {
      newErrors.name = 'Baby name is required'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    // Add baby
    onAddBaby(name.trim(), birthDate, gender, photoUrl)

    // Reset and close
    setName('')
    setBirthDate('')
    setGender('boy')
    setPhotoUrl('')
    setPhotoPreview(null)
    setErrors({})
    onClose()
  }

  const handleClose = () => {
    setName('')
    setBirthDate('')
    setGender('boy')
    setPhotoUrl('')
    setPhotoPreview(null)
    setErrors({})
    onClose()
  }

  const handlePhotoChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      // Validate file size (limit to 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrors({ ...errors, photo: 'Image size should be less than 5MB' })
        return
      }

      // Convert image to base64
      const reader = new FileReader()
      reader.onload = (event) => {
        const base64Image = event.target.result
        setPhotoUrl(base64Image)
        setPhotoPreview(base64Image)
        setErrors({ ...errors, photo: null })
      }
      reader.readAsDataURL(file)
    }
  }

  const handleRemovePhoto = () => {
    setPhotoUrl('')
    setPhotoPreview(null)
  }

  if (!isOpen) return null

  return (
    <>
      <div className="modal-overlay" onClick={handleClose} />
      <div className="add-baby-modal">
        <div className="modal-header">
          <h2>Add New Baby</h2>
          <button className="modal-close" onClick={handleClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="add-baby-form">
          <div className="form-group">
            <label htmlFor="baby-name">Baby's Name *</label>
            <input
              id="baby-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter baby's name"
              autoFocus
              className={errors.name ? 'error' : ''}
            />
            {errors.name && <span className="error-message">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="baby-birthdate">Birth Date (Optional)</label>
            <input
              id="baby-birthdate"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              max={getTodayString()}
            />
            <span className="form-hint">Used to calculate age and milestones</span>
          </div>

          <div className="form-group">
            <label>Sex</label>
            <div className="gender-selector">
              <label className={`gender-option ${gender === 'boy' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="gender"
                  value="boy"
                  checked={gender === 'boy'}
                  onChange={(e) => setGender(e.target.value)}
                />
                <span className="gender-icon">👦</span>
                <span>Boy</span>
              </label>
              <label className={`gender-option ${gender === 'girl' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="gender"
                  value="girl"
                  checked={gender === 'girl'}
                  onChange={(e) => setGender(e.target.value)}
                />
                <span className="gender-icon">👧</span>
                <span>Girl</span>
              </label>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="baby-photo">Profile Picture (Optional)</label>
            {photoPreview ? (
              <div className="photo-preview-container">
                <img src={photoPreview} alt="Baby preview" className="photo-preview" />
                <button type="button" className="btn-remove-photo" onClick={handleRemovePhoto}>
                  ✕ Remove
                </button>
              </div>
            ) : (
              <div className="photo-upload-area">
                <input
                  id="baby-photo"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
                <label htmlFor="baby-photo" className="photo-upload-label">
                  <span className="upload-icon">📷</span>
                  <span>Click to upload photo</span>
                </label>
              </div>
            )}
            {errors.photo && <span className="error-message">{errors.photo}</span>}
            <span className="form-hint">Max size: 5MB</span>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-cancel" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="btn-add-baby">
              Add Baby
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
