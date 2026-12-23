import { useState, forwardRef, useEffect } from 'react'
import { ozToMl, mlToOz, kgToLbs, lbsToKg, calculateBMI } from '../utils/analytics'
import { ACTIVITY_CONFIG, DIAPER_TYPES, MOOD_LABELS, OTHER_ACTIVITY_CONFIG } from '../constants/activity'
import { handleNumberInputWheel } from '../utils/inputUtils'
import { compressImage, createThumbnail, validateImageFile } from '../utils/photoUtils'
import { uploadPhotoToStorage, deletePhotoFromStorage } from '../utils/storageService'
import { canAddPhoto } from '../utils/subscriptionUtils'
import { supabase } from '../lib/supabaseClient'
import ActivityTimer from './ActivityTimer'
import './ActivityForm.css'

/**
 * Build activity types array from ACTIVITY_CONFIG for form display
 */
const ACTIVITY_TYPES = [
  { id: 'feeding', label: ACTIVITY_CONFIG.feeding.label, emoji: ACTIVITY_CONFIG.feeding.icon },
  { id: 'breastfeeding', label: ACTIVITY_CONFIG.breastfeeding.label, emoji: ACTIVITY_CONFIG.breastfeeding.icon },
  { id: 'diaper', label: ACTIVITY_CONFIG.diaper.label, emoji: ACTIVITY_CONFIG.diaper.icon },
  { id: 'pumping', label: ACTIVITY_CONFIG.pumping.label, emoji: ACTIVITY_CONFIG.pumping.icon },
  { id: 'sleep', label: ACTIVITY_CONFIG.sleep.label, emoji: ACTIVITY_CONFIG.sleep.icon },
  { id: 'temperature', label: ACTIVITY_CONFIG.temperature.label, emoji: ACTIVITY_CONFIG.temperature.icon },
  { id: 'growth', label: ACTIVITY_CONFIG.growth.label, emoji: ACTIVITY_CONFIG.growth.icon },
  { id: 'mood', label: ACTIVITY_CONFIG.mood.label, emoji: ACTIVITY_CONFIG.mood.icon },
  { id: 'medication', label: ACTIVITY_CONFIG.medication.label, emoji: ACTIVITY_CONFIG.medication.icon },
  { id: 'other', label: ACTIVITY_CONFIG.other.label, emoji: ACTIVITY_CONFIG.other.icon },
]

/**
 * @param {Function} onAddActivity - Callback when activity is submitted
 * @param {string} selectedDate - Current selected date (YYYY-MM-DD)
 * @param {string} volumeUnit - Volume unit preference ('ml' or 'oz')
 * @param {Function} onVolumeUnitChange - Callback to toggle volume unit
 * @param {string} temperatureUnit - Temperature unit preference ('F' or 'C')
 * @param {Function} onTemperatureUnitChange - Callback to toggle temperature unit
 * @param {string} preSelectedType - Pre-selected activity type (e.g., from clicking a stat card)
 */
/**
 * @param {Function} onAddActivity - Callback when activity is submitted
 * @param {string} selectedDate - Current selected date (YYYY-MM-DD)
 * @param {string} volumeUnit - Volume unit preference ('ml' or 'oz')
 * @param {Function} onVolumeUnitChange - Callback to toggle volume unit
 * @param {string} temperatureUnit - Temperature unit preference ('F' or 'C')
 * @param {Function} onTemperatureUnitChange - Callback to toggle temperature unit
 * @param {string} weightUnit - Weight unit preference ('lbs' or 'kg')
 * @param {Function} onWeightUnitChange - Callback to toggle weight unit
 * @param {string} preSelectedType - Pre-selected activity type (e.g., from clicking a stat card)
 */
const ActivityForm = forwardRef(function ActivityForm({
  onAddActivity,
  selectedDate,
  volumeUnit = 'oz',
  onVolumeUnitChange,
  temperatureUnit = 'F',
  onTemperatureUnitChange,
  weightUnit = 'lbs',
  onWeightUnitChange,
  medications = [],
  onAddMedication,
  preSelectedType,
  editingActivity = null,
  activities = [],
  onUpgrade,
  currentCaregiverName = null, // Name of current caregiver logging activities
  activeBabyId = null // Current baby ID for photo uploads
}, ref) {
  // Form state - type-specific fields
  const [type, setType] = useState(editingActivity?.type || preSelectedType || 'feeding')
  const [amount, setAmount] = useState('')
  const [duration, setDuration] = useState('')
  const [temperature, setTemperature] = useState('')
  const [weight, setWeight] = useState('')
  const [length, setLength] = useState('')
  const [headCircumference, setHeadCircumference] = useState('')
  const [mood, setMood] = useState('happy')
  const [diaperType, setDiaperType] = useState('mixed')
  const [notes, setNotes] = useState(editingActivity?.notes || '')
  const [time, setTime] = useState(editingActivity?.time || new Date().toTimeString().slice(0, 5))
  const [showTimer, setShowTimer] = useState(false)

  // Other activity subtype
  const [otherActivityType, setOtherActivityType] = useState(editingActivity?.otherActivityType || 'bath')

  // Photo upload state
  const [photos, setPhotos] = useState(editingActivity?.photos || [])
  const [photoCaption, setPhotoCaption] = useState('')
  const [milestone, setMilestone] = useState(editingActivity?.milestone || '')
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [showPhotoSection, setShowPhotoSection] = useState(false)

  // Medication-specific fields
  const [selectedMedicationId, setSelectedMedicationId] = useState('')
  const [medicationAmount, setMedicationAmount] = useState('')
  const [showNewMedicationForm, setShowNewMedicationForm] = useState(false)
  const [newMedicationName, setNewMedicationName] = useState('')
  const [newMedicationDosage, setNewMedicationDosage] = useState('')

  // Left/Right breast tracking for breastfeeding and pumping
  const [leftDuration, setLeftDuration] = useState('')
  const [rightDuration, setRightDuration] = useState('')
  const [leftAmount, setLeftAmount] = useState('')
  const [rightAmount, setRightAmount] = useState('')

  // Initialize form fields when editing activity
  useEffect(() => {
    if (editingActivity) {
      setType(editingActivity.type)
      setTime(editingActivity.time)
      setNotes(editingActivity.notes || '')
      setPhotos(editingActivity.photos || [])
      setMilestone(editingActivity.milestone || '')

      // Set type-specific fields
      switch (editingActivity.type) {
        case 'feeding':
          if (editingActivity.amount) {
            const displayAmount = volumeUnit === 'oz' ? mlToOz(editingActivity.amount) : editingActivity.amount
            setAmount(displayAmount.toString())
          }
          break
        case 'breastfeeding':
          setLeftDuration(editingActivity.leftDuration?.toString() || '')
          setRightDuration(editingActivity.rightDuration?.toString() || '')
          break
        case 'pumping':
          if (editingActivity.amount) {
            const displayAmount = volumeUnit === 'oz' ? mlToOz(editingActivity.amount) : editingActivity.amount
            setAmount(displayAmount.toString())
          }
          setLeftDuration(editingActivity.leftDuration?.toString() || '')
          setRightDuration(editingActivity.rightDuration?.toString() || '')
          if (editingActivity.leftAmount) {
            const displayLeftAmount = volumeUnit === 'oz' ? mlToOz(editingActivity.leftAmount) : editingActivity.leftAmount
            setLeftAmount(displayLeftAmount.toString())
          }
          if (editingActivity.rightAmount) {
            const displayRightAmount = volumeUnit === 'oz' ? mlToOz(editingActivity.rightAmount) : editingActivity.rightAmount
            setRightAmount(displayRightAmount.toString())
          }
          break
        case 'sleep':
          setDuration(editingActivity.duration?.toString() || '')
          break
        case 'temperature':
          setTemperature(editingActivity.temperature?.toString() || '')
          break
        case 'growth':
          if (editingActivity.weight) {
            const displayWeight = weightUnit === 'kg' ? lbsToKg(editingActivity.weight) : editingActivity.weight
            setWeight(displayWeight.toString())
          }
          setLength(editingActivity.length?.toString() || '')
          setHeadCircumference(editingActivity.headCircumference?.toString() || '')
          break
        case 'mood':
          setMood(editingActivity.mood || 'happy')
          break
        case 'diaper':
          setDiaperType(editingActivity.diaperType || 'mixed')
          break
        case 'medication':
          setSelectedMedicationId(editingActivity.medicationId || '')
          setMedicationAmount(editingActivity.amount || '')
          break
        case 'other':
          setOtherActivityType(editingActivity.otherActivityType || 'bath')
          break
        default:
          break
      }
    }
  }, [editingActivity, volumeUnit, weightUnit])

  // Auto-fill medication amount when a medication is selected
  useEffect(() => {
    if (selectedMedicationId && type === 'medication') {
      const selectedMed = medications.find(m => m.id === selectedMedicationId)
      if (selectedMed?.dosage) {
        setMedicationAmount(current => current || selectedMed.dosage)
      }
    }
  }, [selectedMedicationId, type, medications])

  // Auto-fill form fields from last activity of selected type
  useEffect(() => {
    // Skip if editing an existing activity
    if (editingActivity) return

    // Find the last activity of the current type
    const lastActivity = activities
      .filter(a => a.type === type)
      .sort((a, b) => {
        const dateTimeA = new Date(`${a.date}T${a.time}`)
        const dateTimeB = new Date(`${b.date}T${b.time}`)
        return dateTimeB - dateTimeA
      })[0]

    if (!lastActivity) return

    // Auto-fill based on activity type
    switch (type) {
      case 'feeding':
        if (lastActivity.amount) {
          const displayAmount = volumeUnit === 'oz' ? mlToOz(lastActivity.amount) : lastActivity.amount
          setAmount(displayAmount.toString())
        }
        break
      case 'breastfeeding':
        if (lastActivity.leftDuration) setLeftDuration(lastActivity.leftDuration.toString())
        if (lastActivity.rightDuration) setRightDuration(lastActivity.rightDuration.toString())
        break
      case 'pumping':
        if (lastActivity.leftDuration) setLeftDuration(lastActivity.leftDuration.toString())
        if (lastActivity.rightDuration) setRightDuration(lastActivity.rightDuration.toString())
        if (lastActivity.leftAmount) {
          const displayLeftAmount = volumeUnit === 'oz' ? mlToOz(lastActivity.leftAmount) : lastActivity.leftAmount
          setLeftAmount(displayLeftAmount.toString())
        }
        if (lastActivity.rightAmount) {
          const displayRightAmount = volumeUnit === 'oz' ? mlToOz(lastActivity.rightAmount) : lastActivity.rightAmount
          setRightAmount(displayRightAmount.toString())
        }
        if (lastActivity.amount) {
          const displayAmount = volumeUnit === 'oz' ? mlToOz(lastActivity.amount) : lastActivity.amount
          setAmount(displayAmount.toString())
        }
        break
      case 'sleep':
        if (lastActivity.duration) setDuration(lastActivity.duration.toString())
        break
      case 'temperature':
        if (lastActivity.temperature) setTemperature(lastActivity.temperature.toString())
        break
      case 'growth':
        if (lastActivity.weight) {
          const displayWeight = weightUnit === 'kg' ? lbsToKg(lastActivity.weight) : lastActivity.weight
          setWeight(displayWeight.toString())
        }
        if (lastActivity.length) setLength(lastActivity.length.toString())
        if (lastActivity.headCircumference) setHeadCircumference(lastActivity.headCircumference.toString())
        break
      case 'mood':
        if (lastActivity.mood) setMood(lastActivity.mood)
        break
      case 'diaper':
        if (lastActivity.diaperType) setDiaperType(lastActivity.diaperType)
        break
      case 'medication':
        if (lastActivity.medicationId) setSelectedMedicationId(lastActivity.medicationId)
        if (lastActivity.amount) setMedicationAmount(lastActivity.amount)
        break
      case 'other':
        if (lastActivity.otherActivityType) setOtherActivityType(lastActivity.otherActivityType)
        break
      default:
        break
    }
  }, [type, activities, editingActivity, volumeUnit, weightUnit])

  const handleTimerSave = (timerData) => {
    // Set the left/right duration and amount from timer
    if (timerData.leftDuration) {
      setLeftDuration(Math.ceil(timerData.leftDuration / 60))
    }
    if (timerData.rightDuration) {
      setRightDuration(Math.ceil(timerData.rightDuration / 60))
    }
    if (timerData.leftAmount !== undefined) {
      setLeftAmount(timerData.leftAmount)
    }
    if (timerData.rightAmount !== undefined) {
      setRightAmount(timerData.rightAmount)
    }
    setShowTimer(false)
  }

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files)

    if (files.length === 0) return

    // Count total photos across all activities
    const totalPhotos = activities.reduce((count, activity) => {
      return count + (activity.photos?.length || 0)
    }, 0)

    // Check photo limit for free users
    if (!canAddPhoto(totalPhotos)) {
      alert('You have reached the 50-photo limit for free accounts. Upgrade to Premium for unlimited photo storage!')
      if (onUpgrade) {
        onUpgrade()
      }
      e.target.value = ''
      return
    }

    // Check if adding these photos would exceed the limit
    if (!canAddPhoto(totalPhotos + files.length - 1)) {
      const remaining = 50 - totalPhotos
      alert(`You can only add ${remaining} more photo${remaining !== 1 ? 's' : ''} on the free plan. Upgrade to Premium for unlimited storage!`)
      if (onUpgrade) {
        onUpgrade()
      }
      e.target.value = ''
      return
    }

    // Limit to 5 photos per activity
    if (photos.length + files.length > 5) {
      alert('Maximum 5 photos per activity')
      return
    }

    setUploadingPhoto(true)

    try {
      // Get current user and baby ID
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        alert('Please sign in to upload photos')
        return
      }

      // Use the provided baby ID or fall back to first activity's baby_id
      const babyId = activeBabyId || activities[0]?.baby_id || 'default'

      const newPhotos = []

      for (const file of files) {
        // Validate file
        const validation = validateImageFile(file)
        if (!validation.valid) {
          alert(validation.error)
          continue
        }

        // Upload original image to Supabase Storage
        const uploadResult = await uploadPhotoToStorage(user.id, babyId, file)

        if (!uploadResult.success) {
          console.error('Upload failed')
          alert(`Failed to upload ${file.name}: ${uploadResult.error}`)
          continue
        }

        // Create thumbnail for faster loading
        const compressedImage = await compressImage(file, 1200, 0.85)
        const thumbnailBase64 = await createThumbnail(compressedImage, 200)

        // Persist the private path and local preview only.
        const photo = {
          id: `photo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          storagePath: uploadResult.path, // Store path for deletion
          thumbnail: thumbnailBase64, // Keep thumbnail as base64 for fast preview
          caption: photoCaption,
          timestamp: new Date().toISOString(),
          fileName: file.name,
          size: uploadResult.size,
          type: uploadResult.type
        }

        newPhotos.push(photo)
      }

      setPhotos([...photos, ...newPhotos])
      setPhotoCaption('')

    } catch (error) {
      console.error('Error uploading photo')
      alert('Failed to upload photo. Please try again.')
    } finally {
      setUploadingPhoto(false)
      // Reset file input
      e.target.value = ''
    }
  }

  const handleRemovePhoto = async (photoId) => {
    const photoToRemove = photos.find(p => p.id === photoId)

    // Delete from Supabase Storage if it has a storage path
    if (photoToRemove?.storagePath) {
      await deletePhotoFromStorage(photoToRemove.storagePath)
    }

    setPhotos(photos.filter(p => p.id !== photoId))
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!type) {
      alert('Please select an activity type')
      return
    }

    // Build activity object with type-specific fields
    const activity = {
      type,
      date: selectedDate,
      time,
      notes,
    }

    // Feeding: Store amount (convert oz to ml if needed)
    if (type === 'feeding') {
      if (amount) {
        // Always store as ml internally, convert if user selected oz
        const amountInMl = volumeUnit === 'oz' ? ozToMl(amount) : amount
        activity.amount = amountInMl
      }
    }
    // Breastfeeding: Store only duration for left/right breast
    if (type === 'breastfeeding') {
      if (leftDuration) activity.leftDuration = parseInt(leftDuration)
      if (rightDuration) activity.rightDuration = parseInt(rightDuration)
    }
    // Pumping: Store amount (convert oz to ml if needed)
    if (type === 'pumping') {
      if (amount) {
        const amountInMl = volumeUnit === 'oz' ? ozToMl(amount) : amount
        activity.amount = amountInMl
      }
      // Add left/right breast data for pumping
      if (leftDuration) activity.leftDuration = parseInt(leftDuration)
      if (rightDuration) activity.rightDuration = parseInt(rightDuration)
      if (leftAmount) {
        const leftAmountInMl = volumeUnit === 'oz' ? ozToMl(leftAmount) : leftAmount
        activity.leftAmount = parseFloat(leftAmountInMl)
      }
      if (rightAmount) {
        const rightAmountInMl = volumeUnit === 'oz' ? ozToMl(rightAmount) : rightAmount
        activity.rightAmount = parseFloat(rightAmountInMl)
      }
      // Calculate total from left and right if available
      if (activity.leftAmount || activity.rightAmount) {
        activity.amount = (activity.leftAmount || 0) + (activity.rightAmount || 0)
      }
    }
    // Sleep: Store duration in minutes
    if (type === 'sleep') {
      if (duration) activity.duration = duration
    }
    // Temperature: Store temperature reading
    if (type === 'temperature') {
      if (temperature) activity.temperature = temperature
    }
    // Growth: Store growth measurements (weight in lbs, length and head in inches)
    if (type === 'growth') {
      // At least one field is required
      if (!weight && !length && !headCircumference) {
        alert('Please enter at least one growth measurement (weight, length, or head circumference)')
        return
      }
      if (weight) {
        // Always store as lbs internally, convert from kg if needed
        const weightInLbs = weightUnit === 'kg' ? kgToLbs(weight) : weight
        activity.weight = parseFloat(weightInLbs)
      }
      if (length) {
        activity.length = parseFloat(length)
      }
      if (headCircumference) {
        activity.headCircumference = parseFloat(headCircumference)
      }
      // Calculate BMI if both weight and length are provided
      if (weight && length) {
        const weightInLbs = weightUnit === 'kg' ? kgToLbs(weight) : weight
        const bmi = calculateBMI(parseFloat(weightInLbs), parseFloat(length))
        if (bmi) {
          activity.bmi = bmi
        }
      }
    }
    // Mood: Store mood selection
    if (type === 'mood') {
      activity.mood = mood
    }
    // Diaper: Store diaper type (wet, dirty, mixed, dry)
    if (type === 'diaper') {
      activity.diaperType = diaperType
    }
    // Medication: Store selected medication and amount
    if (type === 'medication') {
      if (!selectedMedicationId) {
        alert('Please select a medication')
        return
      }
      const selectedMed = medications.find(m => m.id === selectedMedicationId)
      if (!selectedMed) {
        alert('Invalid medication selected')
        return
      }
      activity.medicationId = selectedMedicationId
      activity.medicationName = selectedMed.name
      activity.amount = medicationAmount || selectedMed.dosage
    }
    // Other: Store selected other activity type
    if (type === 'other') {
      activity.otherActivityType = otherActivityType
    }
    // Add photos and milestone if present
    if (photos.length > 0) {
      activity.photos = photos
    }
    if (milestone) {
      activity.milestone = milestone
    }

    // Add caregiver attribution
    if (currentCaregiverName) {
      activity.loggedBy = currentCaregiverName
      activity.loggedAt = new Date().toISOString()
    }

    // Send activity to parent component
    if (onAddActivity(activity) === false) return

    // Reset form fields
    setAmount('')
    setDuration('')
    setTemperature('')
    setWeight('')
    setLength('')
    setHeadCircumference('')
    setDiaperType('mixed')
    setNotes('')
    setTime(new Date().toTimeString().slice(0, 5))
    setLeftDuration('')
    setRightDuration('')
    setLeftAmount('')
    setRightAmount('')
    setSelectedMedicationId('')
    setMedicationAmount('')
    setShowNewMedicationForm(false)
    setNewMedicationName('')
    setNewMedicationDosage('')
    setOtherActivityType('bath')
    setPhotos([])
    setPhotoCaption('')
    setMilestone('')
  }

  const handleTypeChange = (newType) => {
    // Clear all type-specific fields when changing type
    setAmount('')
    setDuration('')
    setTemperature('')
    setWeight('')
    setLength('')
    setHeadCircumference('')
    setMood('happy')
    setDiaperType('mixed')
    setLeftDuration('')
    setRightDuration('')
    setLeftAmount('')
    setRightAmount('')
    setSelectedMedicationId('')
    setMedicationAmount('')
    setOtherActivityType('bath')

    // Set the new type (this will trigger the auto-fill useEffect)
    setType(newType)
  }

  const activityType = ACTIVITY_TYPES.find(a => a.id === type)

  return (
    <form ref={ref} className="activity-form" onSubmit={handleSubmit}>
      <h3>{editingActivity ? '✎ Edit Activity' : '+ Add Activity'}</h3>

      <div className="form-section">
        <label>Activity Type</label>
        <div className="activity-types">
          {ACTIVITY_TYPES.map(a => (
            <button
              key={a.id}
              type="button"
              className={`activity-btn ${type === a.id ? 'active' : ''}`}
              onClick={() => handleTypeChange(a.id)}
            >
              <span className="activity-icon">{a.emoji}</span>
              <span className="activity-label">{a.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="form-section">
        <label>Time</label>
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          required
        />
      </div>

      {type === 'breastfeeding' && (
        <>
          <div className="form-section">
            <label>Left Breast</label>
            <div className="breast-input-group">
              <label htmlFor="left-duration">Duration (min)</label>
              <input
                id="left-duration"
                type="number"
                min="0"
                step="1"
                placeholder="e.g., 10"
                value={leftDuration}
                onChange={(e) => setLeftDuration(e.target.value)}
                onWheel={(e) => {
                  handleNumberInputWheel(e)
                  e.currentTarget.blur()
                }}
              />
            </div>
          </div>

          <div className="form-section">
            <label>Right Breast</label>
            <div className="breast-input-group">
              <label htmlFor="right-duration">Duration (min)</label>
              <input
                id="right-duration"
                type="number"
                min="0"
                step="1"
                placeholder="e.g., 10"
                value={rightDuration}
                onChange={(e) => setRightDuration(e.target.value)}
                onWheel={(e) => {
                  handleNumberInputWheel(e)
                  e.currentTarget.blur()
                }}
              />
            </div>
          </div>
        </>
      )}

      {type === 'feeding' && (
        <div className="form-section">
          <div className="label-with-toggle">
            <label>Amount ({volumeUnit})</label>
            <button
              type="button"
              className="unit-toggle"
              onClick={() => onVolumeUnitChange && onVolumeUnitChange(volumeUnit === 'oz' ? 'ml' : 'oz')}
              title="Toggle unit"
            >
              {volumeUnit === 'oz' ? 'Switch to ml' : 'Switch to oz'}
            </button>
          </div>
          <input
            type="number"
            min="0"
            step={volumeUnit === 'oz' ? '0.1' : '5'}
            placeholder={volumeUnit === 'oz' ? 'e.g., 4.2' : 'e.g., 120'}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onWheel={(e) => {
              handleNumberInputWheel(e)
              e.currentTarget.blur()
            }}
          />
        </div>
      )}

      {type === 'pumping' && (
        <>
          <div className="form-section">
            <label>Left Breast</label>
            <div className="breast-tracking-row">
              <div className="breast-input-group">
                <label htmlFor="pump-left-duration">Duration (min)</label>
                <input
                  id="pump-left-duration"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g., 15"
                  value={leftDuration}
                  onChange={(e) => setLeftDuration(e.target.value)}
                  onWheel={(e) => {
                    handleNumberInputWheel(e)
                    e.currentTarget.blur()
                  }}
                />
              </div>
              <div className="breast-input-group">
                <label htmlFor="pump-left-amount">Amount ({volumeUnit})</label>
                <input
                  id="pump-left-amount"
                  type="number"
                  min="0"
                  step={volumeUnit === 'oz' ? '0.1' : '5'}
                  placeholder={volumeUnit === 'oz' ? 'e.g., 3.0' : 'e.g., 90'}
                  value={leftAmount}
                  onChange={(e) => setLeftAmount(e.target.value)}
                  onWheel={(e) => {
                    handleNumberInputWheel(e)
                    e.currentTarget.blur()
                  }}
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <label>Right Breast</label>
            <div className="breast-tracking-row">
              <div className="breast-input-group">
                <label htmlFor="pump-right-duration">Duration (min)</label>
                <input
                  id="pump-right-duration"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g., 15"
                  value={rightDuration}
                  onChange={(e) => setRightDuration(e.target.value)}
                  onWheel={(e) => {
                    handleNumberInputWheel(e)
                    e.currentTarget.blur()
                  }}
                />
              </div>
              <div className="breast-input-group">
                <label htmlFor="pump-right-amount">Amount ({volumeUnit})</label>
                <input
                  id="pump-right-amount"
                  type="number"
                  min="0"
                  step={volumeUnit === 'oz' ? '0.1' : '5'}
                  placeholder={volumeUnit === 'oz' ? 'e.g., 3.0' : 'e.g., 90'}
                  value={rightAmount}
                  onChange={(e) => setRightAmount(e.target.value)}
                  onWheel={(e) => {
                    handleNumberInputWheel(e)
                    e.currentTarget.blur()
                  }}
                />
              </div>
            </div>
          </div>

          {(leftAmount || rightAmount) && (
            <div className="form-section total-display">
              <strong>Total Amount:</strong> {' '}
              {volumeUnit === 'oz'
                ? ((parseFloat(leftAmount) || 0) + (parseFloat(rightAmount) || 0)).toFixed(1)
                : Math.round((parseFloat(leftAmount) || 0) + (parseFloat(rightAmount) || 0))
              }{volumeUnit}
            </div>
          )}

          <div className="form-section">
            <div className="label-with-toggle">
              <label>Volume Unit</label>
              <button
                type="button"
                className="unit-toggle"
                onClick={() => onVolumeUnitChange && onVolumeUnitChange(volumeUnit === 'oz' ? 'ml' : 'oz')}
                title="Toggle unit"
              >
                {volumeUnit === 'oz' ? 'Switch to ml' : 'Switch to oz'}
              </button>
            </div>
          </div>
        </>
      )}

      {type === 'sleep' && (
        <div className="form-section">
          <label>Duration (minutes)</label>
          <input
            type="number"
            min="0"
            step="5"
            placeholder="e.g., 60"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            onWheel={(e) => {
              handleNumberInputWheel(e)
              e.currentTarget.blur()
            }}
            required
          />
        </div>
      )}

      {type === 'diaper' && (
        <div className="form-section">
          <label>Diaper Type</label>
          <div className="diaper-selector">
            {Object.values(DIAPER_TYPES).map(dt => (
              <button
                key={dt}
                type="button"
                className={`diaper-btn ${diaperType === dt ? 'active' : ''}`}
                onClick={() => setDiaperType(dt)}
              >
                <span className="diaper-emoji">
                  {dt === 'wet' && '💧'}
                  {dt === 'dirty' && '💩'}
                  {dt === 'mixed' && '💧💩'}
                  {dt === 'dry' && '✨'}
                </span>
                <span>{dt.charAt(0).toUpperCase() + dt.slice(1)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {type === 'temperature' && (
        <div className="form-section">
          <div className="label-with-toggle">
            <label>Temperature (°{temperatureUnit})</label>
            <button
              type="button"
              className="unit-toggle"
              onClick={() => onTemperatureUnitChange && onTemperatureUnitChange(temperatureUnit === 'F' ? 'C' : 'F')}
              title="Toggle unit"
            >
              {temperatureUnit === 'F' ? 'Switch to °C' : 'Switch to °F'}
            </button>
          </div>
          <input
            type="number"
            min={temperatureUnit === 'F' ? '95' : '35'}
            max={temperatureUnit === 'F' ? '105' : '41'}
            step="0.1"
            placeholder={temperatureUnit === 'F' ? 'e.g., 98.6' : 'e.g., 37.0'}
            value={temperature}
            onChange={(e) => setTemperature(e.target.value)}
            onWheel={(e) => {
              handleNumberInputWheel(e)
              e.currentTarget.blur()
            }}
            required
          />
        </div>
      )}

      {type === 'growth' && (
        <>
          <div className="form-section">
            <div className="label-with-toggle">
              <label>Weight ({weightUnit})</label>
              <button
                type="button"
                className="unit-toggle"
                onClick={() => onWeightUnitChange && onWeightUnitChange(weightUnit === 'lbs' ? 'kg' : 'lbs')}
                title="Toggle unit"
              >
                {weightUnit === 'lbs' ? 'Switch to kg' : 'Switch to lbs'}
              </button>
            </div>
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder={weightUnit === 'lbs' ? 'e.g., 8.5' : 'e.g., 3.9'}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              onWheel={(e) => {
                handleNumberInputWheel(e)
                e.currentTarget.blur()
              }}
            />
          </div>

          <div className="form-section">
            <label>Length (inches)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="e.g., 20.5"
              value={length}
              onChange={(e) => setLength(e.target.value)}
              onWheel={(e) => {
                handleNumberInputWheel(e)
                e.currentTarget.blur()
              }}
            />
          </div>

          <div className="form-section">
            <label>Head Circumference (inches)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="e.g., 14.5"
              value={headCircumference}
              onChange={(e) => setHeadCircumference(e.target.value)}
              onWheel={(e) => {
                handleNumberInputWheel(e)
                e.currentTarget.blur()
              }}
            />
          </div>

          {weight && length && (
            <div className="form-section" style={{ backgroundColor: '#f0f8ff', padding: '10px', borderRadius: '4px', marginTop: '10px' }}>
              <small style={{ color: '#0066cc', fontWeight: 'bold' }}>
                📊 BMI: {calculateBMI(weightUnit === 'kg' ? kgToLbs(weight) : weight, length)}
              </small>
            </div>
          )}

          <div className="form-section">
            <small style={{ color: '#666' }}>At least one measurement is required</small>
          </div>
        </>
      )}

      {type === 'mood' && (
        <div className="form-section">
          <label>Mood</label>
          <div className="mood-selector">
            {Object.entries(MOOD_LABELS).map(([moodKey, moodLabel]) => (
              <button
                key={moodKey}
                type="button"
                className={`mood-btn ${mood === moodKey ? 'active' : ''}`}
                onClick={() => setMood(moodKey)}
              >
                <span className="mood-emoji">
                  {moodKey === 'happy' && '😊'}
                  {moodKey === 'calm' && '😌'}
                  {moodKey === 'fussy' && '😤'}
                  {moodKey === 'sleeping' && '😴'}
                </span>
                <span>{moodLabel}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {(type === 'breastfeeding' || type === 'pumping') && (
        <div className="form-section">
          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={() => setShowTimer(!showTimer)}
          >
            {showTimer ? 'Hide Timer' : 'Use Timer ⏱️'}
          </button>
          {showTimer && (
            <ActivityTimer
              onTimerSave={handleTimerSave}
              activityType={type}
              volumeUnit={volumeUnit}
            />
          )}
        </div>
      )}

      {type === 'medication' && (
        <>
          {!showNewMedicationForm ? (
            <>
              <div className="form-section">
                <label>Select Medication</label>
                <select
                  value={selectedMedicationId}
                  onChange={(e) => {
                    setSelectedMedicationId(e.target.value)
                  }}
                >
                  <option value="">-- Choose a medication --</option>
                  {medications.map(med => (
                    <option key={med.id} value={med.id}>
                      {med.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedMedicationId && (
                <div className="form-section">
                  <label>Amount</label>
                  <input
                    type="text"
                    placeholder={`Default: ${medications.find(m => m.id === selectedMedicationId)?.dosage || 'No default'}`}
                    value={medicationAmount}
                    onChange={(e) => setMedicationAmount(e.target.value)}
                  />
                  <small style={{ color: '#666', marginTop: '4px', display: 'block' }}>
                    Default dosage: {medications.find(m => m.id === selectedMedicationId)?.dosage || 'Not set'}
                  </small>
                </div>
              )}

              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={() => setShowNewMedicationForm(true)}
              >
                + Add New Medication
              </button>
            </>
          ) : (
            <>
              <div className="form-section">
                <label>Medication Name</label>
                <input
                  type="text"
                  placeholder="e.g., Ibuprofen, Acetaminophen"
                  value={newMedicationName}
                  onChange={(e) => setNewMedicationName(e.target.value)}
                />
              </div>

              <div className="form-section">
                <label>Dosage</label>
                <input
                  type="text"
                  step="0.1"
                  placeholder="e.g., 5ml, 100mg"
                  value={newMedicationDosage}
                  onChange={(e) => setNewMedicationDosage(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="btn btn-success btn-block"
                onClick={() => {
                  if (!newMedicationName || !newMedicationDosage) {
                    alert('Please fill in medication name and dosage')
                    return
                  }
                  const newMed = {
                    id: `med_${Date.now()}`,
                    name: newMedicationName,
                    dosage: newMedicationDosage
                  }
                  onAddMedication(newMed)
                  setSelectedMedicationId(newMed.id)
                  setMedicationAmount(newMed.dosage)
                  setShowNewMedicationForm(false)
                  setNewMedicationName('')
                  setNewMedicationDosage('')
                }}
              >
                Create Medication
              </button>

              <button
                type="button"
                className="btn btn-outline btn-block"
                onClick={() => {
                  setShowNewMedicationForm(false)
                  setNewMedicationName('')
                  setNewMedicationDosage('')
                }}
              >
                Cancel
              </button>
            </>
          )}
        </>
      )}

      {type === 'other' && (
        <div className="form-section">
          <label>Activity Type</label>
          <div className="other-activity-selector">
            {Object.entries(OTHER_ACTIVITY_CONFIG).map(([key, config]) => (
              <button
                key={key}
                type="button"
                className={`other-activity-btn ${otherActivityType === key ? 'active' : ''}`}
                onClick={() => setOtherActivityType(key)}
              >
                <span className="activity-icon">{config.icon}</span>
                <span className="activity-label">{config.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Photo & Milestone Section - Collapsible */}
      <div className="form-section photo-milestone-section">
        <button
          type="button"
          className="photo-section-toggle"
          onClick={() => setShowPhotoSection(!showPhotoSection)}
        >
          <span>📸 Add Photos & Milestones</span>
          {photos.length > 0 && <span className="photo-badge">{photos.length}</span>}
          <span className="toggle-icon">{showPhotoSection ? '▼' : '▶'}</span>
        </button>

        {showPhotoSection && (
          <div className="photo-section-content">
            <input
              type="file"
              id="photo-upload"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              multiple
              onChange={handlePhotoUpload}
              style={{ display: 'none' }}
              disabled={uploadingPhoto || photos.length >= 5}
            />
            <button
              type="button"
              onClick={() => document.getElementById('photo-upload').click()}
              className="btn-upload-compact"
              disabled={uploadingPhoto || photos.length >= 5}
            >
              {uploadingPhoto ? '⏳ Uploading...' : `📷 Add Photo (${photos.length}/5)`}
            </button>

            {photos.length > 0 && (
              <div className="photo-previews">
                {photos.map((photo) => (
                  <div key={photo.id} className="photo-preview">
                    <img src={photo.thumbnail} alt="Preview" />
                    <button
                      type="button"
                      className="btn-remove-photo"
                      onClick={() => handleRemovePhoto(photo.id)}
                      title="Remove photo"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            {photos.length > 0 && (
              <input
                type="text"
                placeholder="Add a caption for these photos..."
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                className="photo-caption-input"
              />
            )}

            <input
              type="text"
              placeholder="🎉 Add milestone tag (e.g., First smile, First steps...)"
              value={milestone}
              onChange={(e) => setMilestone(e.target.value)}
              className="milestone-input"
            />
          </div>
        )}
        <small style={{ color: '#666', marginTop: '4px', display: 'block' }}>
          Tag this activity with a special milestone moment
        </small>
      </div>

      <div className="form-section">
        <label>Notes (optional)</label>
        <textarea
          placeholder="Any additional notes..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows="2"
        />
      </div>

      <button type="submit" className="btn btn-primary btn-block">
        {editingActivity ? '💾 Save Changes' : '➕ Save Activity'}
      </button>
    </form>
  )
})

ActivityForm.displayName = 'ActivityForm'

export default ActivityForm
