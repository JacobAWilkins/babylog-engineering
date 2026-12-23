import React, { useState, useEffect } from 'react'
import './SleepPredictor.css'
import {
  predictNextSleep,
  analyzeSleepPatterns,
  getAgeAppropriateWakeWindows,
  calculateSleepDebt,
  suggestOptimalBedtime,
  scheduleSleepNotifications
} from '../utils/sleepPredictions'
import { showNotification } from '../utils/notifications'

function SleepPredictor({ selectedBaby, activities, notificationSettings, onUpdateNotifications }) {

  const [prediction, setPrediction] = useState(null)
  const [patterns, setPatterns] = useState(null)
  const [sleepDebt, setSleepDebt] = useState(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [notificationsEnabled, setNotificationsEnabled] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const updatePredictions = () => {
    console.log('updatePredictions called')
    if (!selectedBaby) {
      console.log('No selected baby, returning early')
      return
    }

    try {
      const pred = predictNextSleep(activities || [], selectedBaby.birthDate)
      const patt = analyzeSleepPatterns(activities || [], selectedBaby.birthDate)
      const debt = calculateSleepDebt(activities || [], selectedBaby.birthDate)

      setPrediction(pred)
      setPatterns(patt)
      setSleepDebt(debt)
      setIsLoading(false)

      // Schedule notifications if enabled
      if (notificationsEnabled && pred.hasPrediction) {
        const scheduled = scheduleSleepNotifications(pred, notificationSettings)

        // Show immediate notifications
        scheduled.notifications?.forEach(notif => {
          if (notif.immediate) {
            showNotification('Sleep Alert', {
              body: notif.message,
              icon: pred.recommendation?.icon || '😴',
              tag: 'sleep-prediction'
            })
          }
        })
      }
    } catch (error) {
      console.error('Error updating sleep predictions')
      setPrediction({ hasPrediction: false, message: 'Error loading predictions' })
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (selectedBaby && activities) {
      updatePredictions()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBaby, activities])

  // Auto-refresh every minute
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      updatePredictions()
    }, 60000) // 1 minute

    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh, selectedBaby, activities])

  const toggleNotifications = () => {
    const newState = !notificationsEnabled
    setNotificationsEnabled(newState)

    if (newState && onUpdateNotifications) {
      onUpdateNotifications({
        ...notificationSettings,
        sleep: {
          ...notificationSettings?.sleep,
          predictiveReminders: true,
          drowsyAlerts: true,
          overtiredAlerts: true
        }
      })
    }
  }

  if (!selectedBaby) {
    return (
      <div className="sleep-predictor">
        <div className="no-baby-selected">
          <div className="sleep-icon">😴</div>
          <h2>Smart Sleep Predictions</h2>
          <p>Select a baby to view AI-powered sleep schedule predictions</p>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="sleep-predictor">
        <div className="loading-state">
          <div className="sleep-icon">😴</div>
          <h3>Analyzing sleep patterns...</h3>
          <p>Processing your baby's sleep data</p>
        </div>
      </div>
    )
  }

  if (!prediction || !prediction.hasPrediction) {
    return (
      <div className="sleep-predictor">
        <div className="no-data-state">
          <div className="sleep-icon">📊</div>
          <h3>Not Enough Data</h3>
          <p>Track at least 3 sleep sessions to see predictions</p>
        </div>
      </div>
    )
  }

  const wakeWindow = prediction.wakeWindow || getAgeAppropriateWakeWindows(selectedBaby.birthDate)

  return (
    <div className="sleep-predictor">
      <div className="predictor-header">
        <div className="header-content">
          <div className="premium-badge-sleep">
            <span>✨</span>
            <span>Premium Feature</span>
          </div>
          <h2>🌙 Smart Sleep Predictions</h2>
          <p className="subtitle">AI-powered sleep schedule optimization for {selectedBaby.name}</p>
        </div>

        <div className="header-actions">
          <button
            className={`btn-toggle-notifications ${notificationsEnabled ? 'active' : ''}`}
            onClick={toggleNotifications}
            title={notificationsEnabled ? 'Notifications enabled' : 'Enable notifications'}
          >
            <span className="icon">{notificationsEnabled ? '🔔' : '🔕'}</span>
            <span className="label">
              {notificationsEnabled ? 'Notifications On' : 'Notifications Off'}
            </span>
          </button>

          <button
            className="btn-refresh"
            onClick={updatePredictions}
            title="Refresh predictions"
          >
            🔄
          </button>
        </div>
      </div>

      {/* Current Status Card */}
      <div className={`status-card status-${prediction.recommendation.type}`}>
        <div className="status-icon">{prediction.recommendation.icon}</div>
        <div className="status-content">
          <div className="status-label">Current Status</div>
          <div className="status-message">{prediction.recommendation.message}</div>
          <div className="status-details">
            {prediction.isCurrentlySleeping ? (
              <span>Baby is sleeping • Wakes in {prediction.minutesUntilWake} min</span>
            ) : (
              <span>Awake for {prediction.minutesAwake} min • Wake window: {wakeWindow.min}-{wakeWindow.max} min</span>
            )}
          </div>
        </div>
      </div>

      {/* Next Sleep Prediction */}
      {!prediction.isCurrentlySleeping && prediction.nextSleepTime && (
        <div className="prediction-card">
          <h3>⏰ Next Sleep Time</h3>
          <div className="prediction-content">
            <div className="prediction-time">
              {prediction.nextSleepTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
            <div className="prediction-countdown">
              {prediction.minutesUntilNextSleep > 0 ? (
                <span>in {prediction.minutesUntilNextSleep} minutes</span>
              ) : (
                <span className="overdue">Ready for sleep now!</span>
              )}
            </div>
            <div className="prediction-type">
              {prediction.isNapTime ? '💤 Nap Time' : '🌙 Bedtime'}
            </div>
          </div>

          {/* Wake Window Progress */}
          <div className="wake-window-progress">
            <div className="progress-label">
              <span>Wake Window Progress</span>
              <span>{prediction.minutesAwake} / {wakeWindow.recommended} min</span>
            </div>
            <div className="progress-bar">
              <div
                className={`progress-fill ${prediction.isDrowsyWindow ? 'drowsy' : ''} ${prediction.isOvertired ? 'overtired' : ''}`}
                style={{
                  width: `${Math.min(100, (prediction.minutesAwake / wakeWindow.recommended) * 100)}%`
                }}
              >
                {prediction.isDrowsyWindow && <span className="drowsy-indicator">😴 Drowsy Window</span>}
              </div>
            </div>
            <div className="progress-markers">
              <span className="marker min">Min: {wakeWindow.min}m</span>
              <span className="marker optimal">Optimal: {wakeWindow.recommended}m</span>
              <span className="marker max">Max: {wakeWindow.max}m</span>
            </div>
          </div>
        </div>
      )}

      {/* Sleep Patterns */}
      {patterns && patterns.hasEnoughData && (
        <div className="patterns-section">
          <h3>📊 Sleep Patterns</h3>
          <div className="patterns-grid">
            <div className="pattern-card">
              <div className="pattern-label">Predicted Bedtime</div>
              <div className="pattern-value">{suggestOptimalBedtime(patterns, selectedBaby.birthDate)}</div>
              <div className="pattern-note">Based on {patterns.nightSleepCount} nights</div>
            </div>

            <div className="pattern-card">
              <div className="pattern-label">Avg Sleep Duration</div>
              <div className="pattern-value">{patterns.avgDuration} min</div>
              <div className="pattern-note">{patterns.totalSessions} sessions tracked</div>
            </div>

            <div className="pattern-card">
              <div className="pattern-label">Daily Naps</div>
              <div className="pattern-value">{wakeWindow.napCount} naps</div>
              <div className="pattern-note">Age-appropriate for {selectedBaby.name}</div>
            </div>

            {sleepDebt && (
              <div className={`pattern-card debt-${sleepDebt.status}`}>
                <div className="pattern-label">Sleep Status</div>
                <div className="pattern-value">{sleepDebt.percentage}%</div>
                <div className="pattern-note">
                  {sleepDebt.debt > 0
                    ? `${sleepDebt.debt} min below recommended`
                    : 'Meeting sleep needs!'}
                </div>
              </div>
            )}
          </div>

          {/* Common Nap Times */}
          {patterns.napClusters && patterns.napClusters.length > 0 && (
            <div className="nap-times">
              <h4>🕐 Common Nap Times</h4>
              <div className="nap-times-list">
                {patterns.napClusters.map((cluster, index) => (
                  <div key={index} className="nap-time-badge">
                    <span className="time">{cluster.time}</span>
                    <span className="frequency">({cluster.frequency}x)</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tips Section */}
      <div className="tips-section">
        <h3>💡 Sleep Optimization Tips</h3>
        <div className="tips-list">
          <div className="tip-item">
            <span className="tip-icon">⏰</span>
            <div className="tip-content">
              <strong>Watch for Sleep Cues</strong>
              <p>Yawning, eye rubbing, fussiness - put baby down at first signs</p>
            </div>
          </div>
          <div className="tip-item">
            <span className="tip-icon">🌡️</span>
            <div className="tip-content">
              <strong>Optimal Sleep Environment</strong>
              <p>Cool room (68-72°F), dark, white noise, comfortable clothing</p>
            </div>
          </div>
          <div className="tip-item">
            <span className="tip-icon">📅</span>
            <div className="tip-content">
              <strong>Consistent Routine</strong>
              <p>Same bedtime routine signals sleep time to baby's brain</p>
            </div>
          </div>
          {prediction.isOvertired && (
            <div className="tip-item urgent">
              <span className="tip-icon">⚠️</span>
              <div className="tip-content">
                <strong>Overtired Alert</strong>
                <p>Baby is past optimal wake window - expect harder settling</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Auto-refresh toggle */}
      <div className="footer-actions">
        <label className="auto-refresh-toggle">
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
          />
          <span>Auto-refresh every minute</span>
        </label>
      </div>
    </div>
  )
}

export default SleepPredictor
