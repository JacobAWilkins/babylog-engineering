/**
 * ActivityTimer Component
 * 
 * Timer for tracking breastfeeding and pumping durations
 * Features:
 * - Start/pause/resume/stop functionality for left and right breast
 * - Visual time display (MM:SS format)
 * - Amount input for each side
 * - Save button to log activity with duration and amount
 * - Automatic total calculation
 */

import { useState, useEffect } from 'react'
import { handleNumberInputWheel } from '../utils/inputUtils'
import './ActivityTimer.css'

function ActivityTimer({ onTimerSave, activityType = 'breastfeeding', volumeUnit = 'oz' }) {
  const [leftSeconds, setLeftSeconds] = useState(0)
  const [rightSeconds, setRightSeconds] = useState(0)
  const [leftRunning, setLeftRunning] = useState(false)
  const [rightRunning, setRightRunning] = useState(false)
  const [leftAmount, setLeftAmount] = useState('')
  const [rightAmount, setRightAmount] = useState('')

  // Timer intervals
  useEffect(() => {
    let interval
    if (leftRunning) {
      interval = setInterval(() => {
        setLeftSeconds(prev => prev + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [leftRunning])

  useEffect(() => {
    let interval
    if (rightRunning) {
      interval = setInterval(() => {
        setRightSeconds(prev => prev + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [rightRunning])

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
    }
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const resetTimer = () => {
    setLeftSeconds(0)
    setRightSeconds(0)
    setLeftRunning(false)
    setRightRunning(false)
    setLeftAmount('')
    setRightAmount('')
  }

  const saveTimer = () => {
    if (leftSeconds === 0 && rightSeconds === 0) {
      alert('Please time at least one side')
      return
    }

    onTimerSave({
      type: activityType,
      leftDuration: leftSeconds,
      rightDuration: rightSeconds,
      leftAmount: leftAmount ? parseFloat(leftAmount) : 0,
      rightAmount: rightAmount ? parseFloat(rightAmount) : 0,
    })

    resetTimer()
  }

  const getTotalAmount = () => {
    const left = parseFloat(leftAmount) || 0
    const right = parseFloat(rightAmount) || 0
    return left + right
  }

  const activityLabel = activityType === 'pumping' ? 'Pumping' : 'Breastfeeding'

  return (
    <div className="activity-timer">
      <h3>{activityLabel} Timer</h3>

      <div className="timer-sides">
        {/* Left Breast */}
        <div className="timer-side">
          <h4>Left Breast</h4>
          <div className="timer-display">
            <span className="timer-time">{formatTime(leftSeconds)}</span>
          </div>
          <div className="timer-controls">
            {!leftRunning && leftSeconds === 0 && (
              <button className="timer-btn timer-btn-start" onClick={() => setLeftRunning(true)}>
                Start
              </button>
            )}
            {leftRunning && (
              <button className="timer-btn timer-btn-pause" onClick={() => setLeftRunning(false)}>
                Pause
              </button>
            )}
            {!leftRunning && leftSeconds > 0 && (
              <>
                <button className="timer-btn timer-btn-resume" onClick={() => setLeftRunning(true)}>
                  Resume
                </button>
                <button className="timer-btn timer-btn-stop" onClick={() => setLeftSeconds(0)}>
                  Reset
                </button>
              </>
            )}
          </div>
          {activityType === 'pumping' && (
            <div className="timer-amount-input">
              <label>Amount ({volumeUnit})</label>
              <input
                type="number"
                min="0"
                step={volumeUnit === 'oz' ? '0.1' : '5'}
                placeholder={volumeUnit === 'oz' ? 'e.g., 2.0' : 'e.g., 60'}
                value={leftAmount}
                onChange={(e) => setLeftAmount(e.target.value)}
                onWheel={(e) => {
                  handleNumberInputWheel(e)
                  e.currentTarget.blur()
                }}
              />
            </div>
          )}
        </div>

        {/* Right Breast */}
        <div className="timer-side">
          <h4>Right Breast</h4>
          <div className="timer-display">
            <span className="timer-time">{formatTime(rightSeconds)}</span>
          </div>
          <div className="timer-controls">
            {!rightRunning && rightSeconds === 0 && (
              <button className="timer-btn timer-btn-start" onClick={() => setRightRunning(true)}>
                Start
              </button>
            )}
            {rightRunning && (
              <button className="timer-btn timer-btn-pause" onClick={() => setRightRunning(false)}>
                Pause
              </button>
            )}
            {!rightRunning && rightSeconds > 0 && (
              <>
                <button className="timer-btn timer-btn-resume" onClick={() => setRightRunning(true)}>
                  Resume
                </button>
                <button className="timer-btn timer-btn-stop" onClick={() => setRightSeconds(0)}>
                  Reset
                </button>
              </>
            )}
          </div>
          {activityType === 'pumping' && (
            <div className="timer-amount-input">
              <label>Amount ({volumeUnit})</label>
              <input
                type="number"
                min="0"
                step={volumeUnit === 'oz' ? '0.1' : '5'}
                placeholder={volumeUnit === 'oz' ? 'e.g., 2.0' : 'e.g., 60'}
                value={rightAmount}
                onChange={(e) => setRightAmount(e.target.value)}
                onWheel={(e) => {
                  handleNumberInputWheel(e)
                  e.currentTarget.blur()
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Total Display */}
      {activityType === 'pumping' && getTotalAmount() > 0 && (
        <div className="timer-total">
          <strong>Total Amount:</strong> {getTotalAmount().toFixed(volumeUnit === 'oz' ? 1 : 0)}{volumeUnit}
        </div>
      )}

      {/* Action Buttons */}
      <div className="timer-actions">
        <button className="timer-btn timer-btn-save" onClick={saveTimer}>
          Save as {activityLabel} Activity
        </button>
        <button className="timer-btn timer-btn-cancel" onClick={resetTimer}>
          Reset All
        </button>
      </div>
    </div>
  )
}

export default ActivityTimer
