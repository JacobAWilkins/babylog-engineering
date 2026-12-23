/**
 * Notification Utility
 * 
 * Handles browser notifications for baby tracking activities:
 * - Feeding reminders
 * - Diaper change reminders
 * - Sleep time reminders
 * - Medication reminders
 * - Doctor appointment reminders
 */

// Default notification preferences
export const DEFAULT_NOTIFICATION_SETTINGS = {
  enabled: false,
  feeding: {
    enabled: true,
    interval: 3, // hours
    sound: true,
  },
  diaper: {
    enabled: true,
    interval: 2.5, // hours
    sound: true,
  },
  sleep: {
    enabled: true,
    bedtimeReminder: true,
    bedtime: '20:00', // 8 PM default
    sound: true,
  },
  medication: {
    enabled: true,
    sound: true,
    reminders: [], // Array of {name, time, days}
  },
  appointments: {
    enabled: true,
    advanceNotice: 24, // hours before appointment
    sound: true,
  },
  milestones: {
    enabled: true,
    sound: false,
  },
}

/**
 * Request notification permission from the browser
 */
export async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    console.warn('This browser does not support notifications')
    return false
  }

  if (Notification.permission === 'granted') {
    return true
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission()
    return permission === 'granted'
  }

  return false
}

/**
 * Check if notifications are supported and permitted
 */
export function canShowNotifications() {
  return (
    'Notification' in window &&
    Notification.permission === 'granted'
  )
}

/**
 * Show a notification
 */
export function showNotification(title, options = {}) {
  if (!canShowNotifications()) {
    console.warn('Notifications not available')
    return null
  }

  const defaultOptions = {
    icon: '/baby-icon.png',
    badge: '/baby-badge.png',
    vibrate: [200, 100, 200],
    requireInteraction: false,
    ...options,
  }

  try {
    const notification = new Notification(title, defaultOptions)

    // Auto-close after 10 seconds if not requiring interaction
    if (!defaultOptions.requireInteraction) {
      setTimeout(() => notification.close(), 10000)
    }

    return notification
  } catch (error) {
    console.error('Error showing notification')
    return null
  }
}

/**
 * Calculate time until next feeding reminder
 */
export function getNextFeedingTime(lastFeedingTime, intervalHours) {
  if (!lastFeedingTime) return null

  const lastFeeding = new Date(lastFeedingTime)
  const nextFeeding = new Date(lastFeeding.getTime() + intervalHours * 60 * 60 * 1000)

  return nextFeeding
}

/**
 * Calculate time until next diaper change reminder
 */
export function getNextDiaperTime(lastDiaperTime, intervalHours) {
  if (!lastDiaperTime) return null

  const lastDiaper = new Date(lastDiaperTime)
  const nextDiaper = new Date(lastDiaper.getTime() + intervalHours * 60 * 60 * 1000)

  return nextDiaper
}

/**
 * Check if it's bedtime
 */
export function isBedtime(bedtimeString) {
  const now = new Date()
  const [hours, minutes] = bedtimeString.split(':').map(Number)

  const bedtime = new Date()
  bedtime.setHours(hours, minutes, 0, 0)

  const currentTime = now.getHours() * 60 + now.getMinutes()
  const bedtimeMinutes = hours * 60 + minutes

  // Check if within 15 minutes of bedtime
  const diff = Math.abs(currentTime - bedtimeMinutes)
  return diff <= 15
}

/**
 * Schedule feeding reminder
 */
export function scheduleFeedingReminder(lastActivity, settings, onReminder) {
  if (!settings.enabled || !settings.feeding.enabled) return null

  const lastFeeding = lastActivity?.timestamp
  if (!lastFeeding) return null

  const nextTime = getNextFeedingTime(lastFeeding, settings.feeding.interval)
  const now = Date.now()

  if (nextTime && nextTime > now) {
    const delay = nextTime - now
    return setTimeout(() => {
      if (canShowNotifications()) {
        const notification = showNotification('🍼 Feeding Time', {
          body: `It's been ${settings.feeding.interval} hours since last feeding`,
          tag: 'feeding-reminder',
          requireInteraction: true,
        })

        if (settings.feeding.sound && notification) {
          playNotificationSound()
        }
      }
      onReminder?.('feeding')
    }, delay)
  }

  return null
}

/**
 * Schedule diaper change reminder
 */
export function scheduleDiaperReminder(lastActivity, settings, onReminder) {
  if (!settings.enabled || !settings.diaper.enabled) return null

  const lastDiaper = lastActivity?.timestamp
  if (!lastDiaper) return null

  const nextTime = getNextDiaperTime(lastDiaper, settings.diaper.interval)
  const now = Date.now()

  if (nextTime && nextTime > now) {
    const delay = nextTime - now
    return setTimeout(() => {
      if (canShowNotifications()) {
        const notification = showNotification('👶 Diaper Check', {
          body: `Time to check diaper - been ${settings.diaper.interval} hours`,
          tag: 'diaper-reminder',
          requireInteraction: true,
        })

        if (settings.diaper.sound && notification) {
          playNotificationSound()
        }
      }
      onReminder?.('diaper')
    }, delay)
  }

  return null
}

/**
 * Schedule bedtime reminder
 */
export function scheduleBedtimeReminder(settings, onReminder) {
  if (!settings.enabled || !settings.sleep.enabled || !settings.sleep.bedtimeReminder) {
    return null
  }

  const checkBedtime = () => {
    if (isBedtime(settings.sleep.bedtime)) {
      if (canShowNotifications()) {
        const notification = showNotification('😴 Bedtime Reminder', {
          body: `It's ${settings.sleep.bedtime} - time to start bedtime routine`,
          tag: 'bedtime-reminder',
          requireInteraction: true,
        })

        if (settings.sleep.sound && notification) {
          playNotificationSound()
        }
      }
      onReminder?.('bedtime')
    }
  }

  // Check every 5 minutes
  return setInterval(checkBedtime, 5 * 60 * 1000)
}

/**
 * Schedule medication reminders
 */
export function scheduleMedicationReminders(settings, onReminder) {
  if (!settings.enabled || !settings.medication.enabled) return []

  const timers = []

  settings.medication.reminders.forEach((med) => {
    const [hours, minutes] = med.time.split(':').map(Number)
    const now = new Date()
    const scheduledTime = new Date()
    scheduledTime.setHours(hours, minutes, 0, 0)

    // If time has passed today, schedule for tomorrow
    if (scheduledTime <= now) {
      scheduledTime.setDate(scheduledTime.getDate() + 1)
    }

    const delay = scheduledTime - now

    const timer = setTimeout(() => {
      // Check if today is in the days array
      const today = now.toLocaleDateString('en-US', { weekday: 'long' })
      if (!med.days || med.days.length === 0 || med.days.includes(today)) {
        if (canShowNotifications()) {
          const notification = showNotification('💊 Medication Reminder', {
            body: `Time for ${med.name}`,
            tag: `medication-${med.name}`,
            requireInteraction: true,
          })

          if (settings.medication.sound && notification) {
            playNotificationSound()
          }
        }
        onReminder?.('medication', med)
      }
    }, delay)

    timers.push(timer)
  })

  return timers
}

/**
 * Play notification sound
 */
function playNotificationSound() {
  // Create a simple beep sound
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)

    oscillator.frequency.value = 800
    oscillator.type = 'sine'

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)

    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + 0.5)
  } catch (error) {
    console.warn('Could not play notification sound')
  }
}

/**
 * Load notification settings from localStorage
 */
export function loadNotificationSettings(actor) {
  try {
    const saved = localStorage.getItem('notificationSettings:' + actor)
    if (saved) {
      return { ...DEFAULT_NOTIFICATION_SETTINGS, ...JSON.parse(saved) }
    }
  } catch (error) {
    console.error('Error loading notification settings')
  }
  return DEFAULT_NOTIFICATION_SETTINGS
}

/**
 * Save notification settings to localStorage
 */
export function saveNotificationSettings(settings, actor) {
  try {
    localStorage.setItem('notificationSettings:' + actor, JSON.stringify(settings))
  } catch (error) {
    console.error('Error saving notification settings')
  }
}

/**
 * Get time until next reminder
 */
export function getTimeUntilReminder(lastActivityTime, intervalHours) {
  if (!lastActivityTime) return null

  const nextTime = new Date(lastActivityTime).getTime() + intervalHours * 60 * 60 * 1000
  const now = Date.now()
  const diff = nextTime - now

  if (diff <= 0) return 'Overdue'

  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}
