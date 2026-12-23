import { getTodayString } from '../utils/dateTime'
import { useState, useEffect, useRef } from 'react'
import './SettingsModal.css'
import { requestNotificationPermission, canShowNotifications } from '../utils/notifications'
import { isPremium, getSubscriptionTier, setSubscriptionTier } from '../utils/subscriptionUtils'
import { SUBSCRIPTION_TIERS } from '../constants/subscription'
import { generateTestActivities } from '../utils/testDataGenerator'

const THEMES = [
  { id: 'light', name: 'Light', icon: '☀️' },
  { id: 'dark', name: 'Dark', icon: '🌙' },
  { id: 'pastel', name: 'Pastel', icon: '🎨' },
  { id: 'ocean', name: 'Ocean', icon: '🌊' },
]

const TEMPERATURE_UNITS = [
  { id: 'F', name: 'Fahrenheit (°F)' },
  { id: 'C', name: 'Celsius (°C)' },
]

const WEIGHT_UNITS = [
  { id: 'lbs', name: 'Pounds (lbs)' },
  { id: 'kg', name: 'Kilograms (kg)' },
]

function SettingsModal({
  isOpen,
  onClose,
  babyName,
  babyGender,
  onBabyNameChange,
  onBabyGenderChange,
  theme,
  onThemeChange,
  volumeUnit,
  onVolumeUnitChange,
  babyBirthDate,
  onBabyBirthDateChange,
  temperatureUnit,
  onTemperatureUnitChange,
  weightUnit,
  onWeightUnitChange,
  enableNotifications,
  onNotificationsChange,
  notificationSettings,
  onNotificationSettingsChange,
  onUpgrade,
  onManageCaregivers,
  onDeleteBaby,
  canDeleteBaby = false,
  activities = [],
  onImport,
  onLoadTestData,
  onClearAllActivities,
}) {
  const [localBabyName, setLocalBabyName] = useState(babyName)
  const [showNotificationDetails, setShowNotificationDetails] = useState(false)
  const [permissionStatus, setPermissionStatus] = useState('default')
  const babyNameInputRef = useRef(null)
  const isUserPremium = isPremium()
  const subscriptionTier = getSubscriptionTier()

  const handleLoadTestData = () => {
    if (window.confirm('This will add test activities from the baby\'s birth date to today. Continue?')) {
      const testActivities = generateTestActivities(babyBirthDate)
      onLoadTestData(testActivities)
      alert(`Successfully added ${testActivities.length} test activities!`)
      onClose()
    }
  }

  const handleClearAllActivities = () => {
    if (window.confirm('⚠️ This will DELETE ALL activities for the current baby. This cannot be undone. Are you sure?')) {
      if (window.confirm('Are you ABSOLUTELY sure? This will permanently delete all activity data!')) {
        onClearAllActivities()
        alert('All activities have been deleted.')
        onClose()
      }
    }
  }

  const handleCancelSubscription = () => {
    if (window.confirm('Are you sure you want to cancel your Premium subscription? You will lose access to all premium features.')) {
      setSubscriptionTier(SUBSCRIPTION_TIERS.FREE)
      alert('Premium subscription cancelled. You now have a free account.')
      window.location.reload()
    }
  }

  useEffect(() => {
    setLocalBabyName(babyName)
  }, [babyName])

  useEffect(() => {
    if ('Notification' in window) {
      setPermissionStatus(Notification.permission)
    }
  }, [])

  // Auto-focus and select baby name input when modal opens
  useEffect(() => {
    if (isOpen && babyNameInputRef.current) {
      babyNameInputRef.current.focus()
      babyNameInputRef.current.select()
    }
  }, [isOpen])

  const handleEnableNotifications = async (checked) => {
    if (checked) {
      const granted = await requestNotificationPermission()
      if (granted) {
        onNotificationsChange(true)
        setPermissionStatus('granted')
        setShowNotificationDetails(true)
        // Also update the notificationSettings.enabled
        const updated = {
          ...notificationSettings,
          enabled: true,
        }
        onNotificationSettingsChange(updated)
      } else {
        alert('Please enable notifications in your browser settings to use this feature.')
        onNotificationsChange(false)
      }
    } else {
      onNotificationsChange(false)
      setShowNotificationDetails(false)
      // Also update the notificationSettings.enabled
      const updated = {
        ...notificationSettings,
        enabled: false,
      }
      onNotificationSettingsChange(updated)
    }
  }

  const updateNotificationSetting = (category, field, value) => {
    const updated = {
      ...notificationSettings,
      [category]: {
        ...notificationSettings[category],
        [field]: value,
      },
    }
    onNotificationSettingsChange(updated)
  }

  const handleSave = () => {
    const trimmedName = localBabyName.trim()
    if (trimmedName) {
      onBabyNameChange(trimmedName)
    }
    onClose()
  }

  const handleExportData = () => {
    const data = {
      babyName,
      babyBirthDate,
      activities,
      exportDate: new Date().toISOString(),
    }

    const dataStr = JSON.stringify(data, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `baby-tracker-backup-${getTodayString()}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleImportData = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json'
    input.onchange = (e) => {
      const file = e.target.files[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target.result)
            if (data.activities && Array.isArray(data.activities)) {
              if (confirm('Replace this profile’s activities with the selected backup?')) {
                onImport(data)
                onClose()
              }
            }
          } catch (error) {
            alert('Could not read this backup. Check the file format.')
          }
        }
        reader.readAsText(file)
      }
    }
    input.click()
  }

  if (!isOpen) return null

  return (
    <div className="settings-modal-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="settings-content">
          {/* Baby Information */}
          <div className="settings-section">
            <h3>👶 Baby Information</h3>
            <div className="setting-item">
              <label>Baby's Name</label>
              <input
                ref={babyNameInputRef}
                type="text"
                value={localBabyName}
                onChange={(e) => setLocalBabyName(e.target.value)}
                placeholder="Enter baby's name"
              />
            </div>
            <div className="setting-item">
              <label>Birth Date</label>
              <input
                type="date"
                value={babyBirthDate || ''}
                onChange={(e) => onBabyBirthDateChange(e.target.value)}
              />
              {babyBirthDate && (
                <p className="hint">
                  Age: {calculateAge(babyBirthDate)}
                </p>
              )}
            </div>
            <div className="setting-item">
              <label>Sex</label>
              <div className="gender-selector">
                <label className={`gender-option ${babyGender === 'boy' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="gender"
                    value="boy"
                    checked={babyGender === 'boy'}
                    onChange={(e) => onBabyGenderChange(e.target.value)}
                  />
                  <span className="gender-icon">👦</span>
                  <span>Boy</span>
                </label>
                <label className={`gender-option ${babyGender === 'girl' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="gender"
                    value="girl"
                    checked={babyGender === 'girl'}
                    onChange={(e) => onBabyGenderChange(e.target.value)}
                  />
                  <span className="gender-icon">👧</span>
                  <span>Girl</span>
                </label>
              </div>
            </div>
          </div>

          {/* Theme Settings */}
          <div className="settings-section">
            <h3>🎨 Appearance</h3>
            <div className="setting-item">
              <label>Color Theme</label>
              <div className="theme-grid">
                {THEMES.map(t => (
                  <button
                    key={t.id}
                    className={`theme-btn ${theme === t.id ? 'active' : ''}`}
                    onClick={() => onThemeChange(t.id)}
                    title={t.name}
                  >
                    <span className={`theme-preview theme-${t.id}`}></span>
                    <span>{t.icon}</span>
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Unit Settings */}
          <div className="settings-section">
            <h3>📏 Units of Measure</h3>
            <div className="setting-item">
              <label>Volume (Milk/Feeding)</label>
              <div className="unit-options">
                {['ml', 'oz'].map(unit => (
                  <label key={unit} className="radio-label">
                    <input
                      type="radio"
                      name="volumeUnit"
                      value={unit}
                      checked={volumeUnit === unit}
                      onChange={(e) => onVolumeUnitChange(e.target.value)}
                    />
                    <span>{unit === 'ml' ? 'Milliliters (ml)' : 'Fluid Ounces (fl oz)'}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="setting-item">
              <label>Temperature</label>
              <div className="unit-options">
                {TEMPERATURE_UNITS.map(unit => (
                  <label key={unit.id} className="radio-label">
                    <input
                      type="radio"
                      name="temperatureUnit"
                      value={unit.id}
                      checked={temperatureUnit === unit.id}
                      onChange={(e) => onTemperatureUnitChange(e.target.value)}
                    />
                    <span>{unit.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="setting-item">
              <label>Weight</label>
              <div className="unit-options">
                {WEIGHT_UNITS.map(unit => (
                  <label key={unit.id} className="radio-label">
                    <input
                      type="radio"
                      name="weightUnit"
                      value={unit.id}
                      checked={weightUnit === unit.id}
                      onChange={(e) => onWeightUnitChange(e.target.value)}
                    />
                    <span>{unit.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Notifications */}
          <div className="settings-section">
            <h3>🔔 Notifications</h3>

            <div className="setting-item">
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={enableNotifications}
                  onChange={(e) => handleEnableNotifications(e.target.checked)}
                />
                <span className="toggle-switch"></span>
                <span>Enable Notifications</span>
              </label>
              {permissionStatus === 'denied' && (
                <p className="hint error-hint">
                  ⚠️ Notifications are blocked. Please enable them in your browser settings.
                </p>
              )}
              {!enableNotifications && (
                <p className="hint">Get smart reminders for baby care activities</p>
              )}
            </div>

            {enableNotifications && (
              <>
                <button
                  className="btn-expand"
                  onClick={() => setShowNotificationDetails(!showNotificationDetails)}
                >
                  {showNotificationDetails ? '▼' : '▶'} Customize Notification Settings
                </button>

                {showNotificationDetails && (
                  <div className="notification-details">
                    {/* Feeding Reminders */}
                    <div className="notification-category">
                      <label className="category-toggle">
                        <input
                          type="checkbox"
                          checked={notificationSettings.feeding.enabled}
                          onChange={(e) => updateNotificationSetting('feeding', 'enabled', e.target.checked)}
                        />
                        <span className="toggle-switch"></span>
                        <span className="category-title">🍼 Feeding Reminders</span>
                      </label>

                      {notificationSettings.feeding.enabled && (
                        <div className="category-options">
                          <div className="option-row">
                            <label>Remind me every</label>
                            <select
                              value={notificationSettings.feeding.interval}
                              onChange={(e) => updateNotificationSetting('feeding', 'interval', Number(e.target.value))}
                            >
                              <option value="2">2 hours</option>
                              <option value="2.5">2.5 hours</option>
                              <option value="3">3 hours</option>
                              <option value="3.5">3.5 hours</option>
                              <option value="4">4 hours</option>
                            </select>
                          </div>
                          <div className="option-row">
                            <label className="checkbox-label">
                              <input
                                type="checkbox"
                                checked={notificationSettings.feeding.sound}
                                onChange={(e) => updateNotificationSetting('feeding', 'sound', e.target.checked)}
                              />
                              <span>Play sound</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Diaper Reminders */}
                    <div className="notification-category">
                      <label className="category-toggle">
                        <input
                          type="checkbox"
                          checked={notificationSettings.diaper.enabled}
                          onChange={(e) => updateNotificationSetting('diaper', 'enabled', e.target.checked)}
                        />
                        <span className="toggle-switch"></span>
                        <span className="category-title">👶 Diaper Check Reminders</span>
                      </label>

                      {notificationSettings.diaper.enabled && (
                        <div className="category-options">
                          <div className="option-row">
                            <label>Remind me every</label>
                            <select
                              value={notificationSettings.diaper.interval}
                              onChange={(e) => updateNotificationSetting('diaper', 'interval', Number(e.target.value))}
                            >
                              <option value="1.5">1.5 hours</option>
                              <option value="2">2 hours</option>
                              <option value="2.5">2.5 hours</option>
                              <option value="3">3 hours</option>
                            </select>
                          </div>
                          <div className="option-row">
                            <label className="checkbox-label">
                              <input
                                type="checkbox"
                                checked={notificationSettings.diaper.sound}
                                onChange={(e) => updateNotificationSetting('diaper', 'sound', e.target.checked)}
                              />
                              <span>Play sound</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Sleep Reminders */}
                    <div className="notification-category">
                      <label className="category-toggle">
                        <input
                          type="checkbox"
                          checked={notificationSettings.sleep.enabled}
                          onChange={(e) => updateNotificationSetting('sleep', 'enabled', e.target.checked)}
                        />
                        <span className="toggle-switch"></span>
                        <span className="category-title">😴 Sleep & Bedtime</span>
                      </label>

                      {notificationSettings.sleep.enabled && (
                        <div className="category-options">
                          <div className="option-row">
                            <label className="checkbox-label">
                              <input
                                type="checkbox"
                                checked={notificationSettings.sleep.bedtimeReminder}
                                onChange={(e) => updateNotificationSetting('sleep', 'bedtimeReminder', e.target.checked)}
                              />
                              <span>Bedtime reminder</span>
                            </label>
                          </div>
                          {notificationSettings.sleep.bedtimeReminder && (
                            <div className="option-row">
                              <label>Bedtime</label>
                              <input
                                type="time"
                                value={notificationSettings.sleep.bedtime}
                                onChange={(e) => updateNotificationSetting('sleep', 'bedtime', e.target.value)}
                              />
                            </div>
                          )}
                          <div className="option-row">
                            <label className="checkbox-label">
                              <input
                                type="checkbox"
                                checked={notificationSettings.sleep.sound}
                                onChange={(e) => updateNotificationSetting('sleep', 'sound', e.target.checked)}
                              />
                              <span>Play sound</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Milestone Notifications */}
                    <div className="notification-category">
                      <label className="category-toggle">
                        <input
                          type="checkbox"
                          checked={notificationSettings.milestones.enabled}
                          onChange={(e) => updateNotificationSetting('milestones', 'enabled', e.target.checked)}
                        />
                        <span className="toggle-switch"></span>
                        <span className="category-title">🎉 Milestone Celebrations</span>
                      </label>

                      {notificationSettings.milestones.enabled && (
                        <div className="category-options">
                          <p className="option-hint">Get notified about age milestones and achievements</p>
                          <div className="option-row">
                            <label className="checkbox-label">
                              <input
                                type="checkbox"
                                checked={notificationSettings.milestones.sound}
                                onChange={(e) => updateNotificationSetting('milestones', 'sound', e.target.checked)}
                              />
                              <span>Play sound</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Multi-Caregiver Access */}
          <div className="settings-section">
            <h3>👥 Caregiver Access</h3>
            <div className="setting-item">
              <p className="hint">Share access with partner, family, or daycare providers</p>
              <button
                className="btn btn-primary"
                onClick={onManageCaregivers}
              >
                👥 Manage Caregivers
              </button>
            </div>
          </div>

          {/* Data Management */}
          <div className="settings-section">
            <h3>💾 Data Management</h3>
            <div className="setting-item">
              <p className="hint">Backup and restore your baby tracking data</p>
              <div className="button-group">
                <button className="btn btn-secondary" onClick={handleExportData}>
                  📥 Export Data
                </button>
                <button className="btn btn-secondary" onClick={handleImportData}>
                  📤 Import Data
                </button>
              </div>
            </div>
          </div>

          {/* Subscription Management */}
          <div className="settings-section">
            <h3>✨ Subscription</h3>
            <div className="setting-item">
              {isUserPremium ? (
                <>
                  <div className="subscription-status premium">
                    <div className="status-badge">
                      <span className="badge-icon">✨</span>
                      <span className="badge-text">Premium Active</span>
                    </div>
                    <p className="hint">You have access to all premium features</p>
                  </div>
                  <button
                    className="btn btn-danger btn-cancel-subscription"
                    onClick={handleCancelSubscription}
                  >
                    Cancel Subscription
                  </button>
                </>
              ) : (
                <>
                  <div className="subscription-status free">
                    <div className="status-badge">
                      <span className="badge-icon">🆓</span>
                      <span className="badge-text">Free Plan</span>
                    </div>
                    <p className="hint">Upgrade to unlock all features</p>
                  </div>
                  {onUpgrade && (
                    <button
                      className="btn btn-primary btn-upgrade-subscription"
                      onClick={onUpgrade}
                    >
                      ✨ Upgrade to Premium
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* About */}
          <div className="settings-section">
            <h3>ℹ️ About</h3>
            <div className="setting-item">
              <p className="hint">BabyLog v1.0.0</p>
              <p className="hint">A professional baby activity tracking application</p>
            </div>
          </div>

          {/* Developer Tools */}
          <div className="settings-section">
            <h3>🛠️ Developer Tools</h3>
            <div className="setting-item">
              <p className="hint">Generate test data from baby's birth date to today (~24 oz daily feeding average)</p>
              <button
                className="btn btn-secondary"
                onClick={handleLoadTestData}
                style={{ marginBottom: '10px' }}
              >
                📊 Load Test Data
              </button>
            </div>
            <div className="setting-item">
              <p className="hint">Delete all activities for the current baby (cannot be undone)</p>
              <button
                className="btn btn-danger"
                onClick={handleClearAllActivities}
              >
                🗑️ Delete All Activities
              </button>
            </div>
          </div>

          {/* Delete Baby */}
          {canDeleteBaby && onDeleteBaby && (
            <div className="settings-section danger-section">
              <h3>⚠️ Danger Zone</h3>
              <div className="setting-item">
                <p className="hint">Permanently delete this baby's profile and all associated data. This action cannot be undone.</p>
                <button
                  className="btn btn-danger btn-delete-baby-settings"
                  onClick={onDeleteBaby}
                >
                  🗑️ Delete {babyName}'s Profile
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="settings-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            Save Settings
          </button>
        </div>
      </div>
    </div>
  )
}

function calculateAge(birthDate) {
  const birth = new Date(birthDate)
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

  if (years === 0) {
    if (months === 0) {
      const daysDiff = Math.floor((today - birth) / (1000 * 60 * 60 * 24))
      return `${daysDiff} day${daysDiff !== 1 ? 's' : ''} old`
    }
    return `${months} month${months !== 1 ? 's' : ''} old`
  }

  return `${years} year${years !== 1 ? 's' : ''} and ${months} month${months !== 1 ? 's' : ''} old`
}

export default SettingsModal
