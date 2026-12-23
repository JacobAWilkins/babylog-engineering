/**
 * App Component - Main application container
 * 
 * This is the root component of the BabyLog application. It manages:
 * - Global state for all activities, settings, and UI state
 * - Page navigation (home vs analytics)
 * - Theme and unit preferences
 * - Actor-scoped IndexedDB persistence
 * - Setup mode for first-time users
 * 
 * The app follows a React hooks pattern with centralized state management.
 */

import { useState, useEffect, useRef } from 'react'
import './App.css'
import Dashboard from './components/Dashboard'
import ActivityForm from './components/ActivityForm'
import ActivityHistory from './components/ActivityHistory'
import BabyProfile from './components/BabyProfile'
import Analytics from './components/Analytics'
import SettingsModal from './components/SettingsModal'
import HealthTracker from './components/HealthTracker'
import Auth from './components/Auth'
import Navigation from './components/Navigation'
import PageHeader from './components/PageHeader'
import AddBabyModal from './components/AddBabyModal'
import DashboardCustomizer from './components/DashboardCustomizer'
import ReportModal from './components/ReportModal'
import GrowthChart from './components/GrowthChart'
import MilestoneTracker from './components/MilestoneTracker'
import PhotoTimeline from './components/PhotoTimeline'
import useReminders from './hooks/useReminders'
import PhotoGallery from './components/PhotoGallery'
import CollageGenerator from './components/CollageGenerator'
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  loadNotificationSettings,
  saveNotificationSettings,
  showNotification
} from './utils/notifications'
import { exportMemoryBook } from './utils/memoryBookExport'
import { getTodayString } from './utils/dateTime'
import { supabase } from './lib/supabaseClient'
import { Analytics as VercelAnalytics } from '@vercel/analytics/react'
import PremiumModal from './components/PremiumModal'
import HealthInsights from './components/HealthInsights'
import SleepPredictor from './components/SleepPredictor'
import { getSubscriptionTier, isPremium, canAddBaby, canAddPhoto, getFeatureLimit } from './utils/subscriptionUtils'
import SyncStatus from './components/SyncStatus'
import CaregiverManagement from './components/CaregiverManagement'
import { getCurrentCaregiver } from './utils/caregiverUtils'
import { startSync } from './utils/cloudSync'
import { clearAllCachedImages } from './utils/imageCache'

// Utility function to generate unique IDs
const generateId = () => crypto.randomUUID()

// Helper function to ensure babies are always sorted by creation date
const sortBabiesByCreation = (babiesArray) => {
  return [...babiesArray].sort((a, b) => {
    const dateA = new Date(a.created_at || 0)
    const dateB = new Date(b.created_at || 0)
    return dateA - dateB
  })
}

// Optional preferences cannot be allowed to interrupt a ledger commit.
function readPreference(key) {
  try { return localStorage.getItem(key) } catch { return null }
}
function savePreference(key, value) {
  try { localStorage.setItem(key, value) } catch { /* keep the in-memory preference */ }
}

function App() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const engine = useRef(null)

  useEffect(() => {
    if (!supabase) return
    let actor
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (actor !== next?.user?.id) {
        engine.current?.stop()
        engine.current = null
        clearAllCachedImages()
        actor = next?.user?.id
      } else if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') {
        void engine.current?.retry(true)
      }
      setSession(next)
      setAuthLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) {
    return (
      <div className="app">
        <div className="auth-container">
          <div className="auth-card">
            <h1>BabyLog</h1>
            <p className="auth-subtitle">Supabase is not configured.</p>
            <div className="auth-note">
              Add <strong>VITE_SUPABASE_URL</strong> and <strong>VITE_SUPABASE_ANON_KEY</strong> to your .env file.
            </div>
          </div>
        </div>
        <VercelAnalytics />
      </div>
    )
  }

  if (authLoading) {
    return (
      <div className="app">
        <div className="auth-container">
          <div className="auth-card">
            <h1>BabyLog</h1>
            <p className="auth-subtitle">Loading...</p>
          </div>
        </div>
        <VercelAnalytics />
      </div>
    )
  }

  if (!session) {
    return (
      <>
        <Auth />
        <VercelAnalytics />
      </>
    )
  }

  return <Account key={session.user.id} session={session} engine={engine} />
}

function Account({ session, engine }) {
  const actor = session.user.id
  const accountSync = useRef(null)
  const [state, setState] = useState({ ready: false, online: navigator.onLine, queue: [], babies: [], busy: true })
  useEffect(() => {
    const sync = startSync(actor, setState)
    accountSync.current = sync
    engine.current = sync
    return () => {
      accountSync.current = null
      sync.stop()
    }
  }, [actor, engine])

  const { babies } = state
  const setBabies = next => accountSync.current?.save(state.revision, next)
  const [chosen, setActiveBabyId] = useState(() => readPreference('activeBaby:' + actor))
  const activeBabyId = babies.some(b => b.id === chosen) ? chosen : babies[0]?.id
  useEffect(() => {
    if (activeBabyId) {
      savePreference('activeBaby:' + actor, activeBabyId)
    }
  }, [actor, activeBabyId])

  // Get active baby and its data
  const activeBaby = babies.find(b => b.id === activeBabyId) || babies[0]
  const activities = activeBaby?.activities || []
  const babyName = activeBaby?.name || ''
  const babyBirthDate = activeBaby?.birthDate || ''
  const healthData = activeBaby?.healthData || { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] }
  const milestoneData = activeBaby?.milestoneData || { completed: {}, notes: {}, customMilestones: [] }

  const [selectedDate, setSelectedDate] = useState(getTodayString())  // Currently selected date for viewing/adding activities
  const [showForm, setShowForm] = useState(false)  // Toggle for activity form visibility
  const [preSelectedActivityType, setPreSelectedActivityType] = useState(null)  // Pre-selected activity type when clicking stat cards
  const [showAddBabyModal, setShowAddBabyModal] = useState(false)  // Add baby modal visibility
  // UI state
  const [currentPage, setCurrentPage] = useState('home')  // Current page: 'home' or 'analytics'
  const [showSettings, setShowSettings] = useState(false)  // Settings modal visibility
  const [showDashboardCustomizer, setShowDashboardCustomizer] = useState(false)  // Dashboard customizer modal visibility
  const [showReport, setShowReport] = useState(false)  // Report modal visibility
  const [showPremiumModal, setShowPremiumModal] = useState(false)  // Premium upgrade modal visibility
  const [showCaregiverManagement, setShowCaregiverManagement] = useState(false)  // Caregiver management modal
  const [theme, setTheme] = useState('light')  // Theme preference: 'light', 'dark', 'pastel', 'ocean'
  const [editingActivity, setEditingActivity] = useState(null)
  const editingRevision = useRef(null)  // Activity being edited

  // Caregiver state
  const [currentCaregiver, setCurrentCaregiver] = useState(null)  // Current caregiver info

  // Subscription state
  const [subscriptionTier, setSubscriptionTierState] = useState(() => getSubscriptionTier())
  const isUserPremium = isPremium()

  // Photo feature state
  const [selectedPhoto, setSelectedPhoto] = useState(null)  // Photo for gallery view
  const [showPhotoGallery, setShowPhotoGallery] = useState(false)  // Photo gallery modal visibility
  const [showCollageGenerator, setShowCollageGenerator] = useState(false)  // Collage generator modal visibility
  const [collagePhotos, setCollagePhotos] = useState([])  // Photos for collage
  const [collageMonth, setCollageMonth] = useState('')  // Month for collage

  // Unit preferences
  const [volumeUnit, setVolumeUnit] = useState('oz')  // Volume unit: 'ml' or 'oz'
  const [temperatureUnit, setTemperatureUnit] = useState('F')  // Temperature unit: 'F' or 'C'
  const [weightUnit, setWeightUnit] = useState('lbs')  // Weight unit: 'lbs' or 'kg'

  // Feature flags
  const [enableNotifications, setEnableNotifications] = useState(false)  // Notifications toggle
  const [notificationSettings, setNotificationSettings] = useState(DEFAULT_NOTIFICATION_SETTINGS)

  // Refs
  const formRef = useRef(null)  // Ref to activity form for scrolling

  // ============================================
  // INITIALIZATION - Load from localStorage
  // ============================================

  useEffect(() => {
    const savedVolumeUnit = readPreference('volumeUnit')
    const savedTheme = readPreference('theme')
    const savedTemperatureUnit = readPreference('temperatureUnit')
    const savedWeightUnit = readPreference('weightUnit')
    const savedNotifications = readPreference('enableNotifications:' + actor)

    // Restore unit preferences
    if (savedVolumeUnit) {
      setVolumeUnit(savedVolumeUnit)
    }

    if (savedTheme) {
      setTheme(savedTheme)
      applyTheme(savedTheme)
    } else {
      applyTheme('light')
    }

    if (savedTemperatureUnit) {
      setTemperatureUnit(savedTemperatureUnit)
    }

    if (savedWeightUnit) {
      setWeightUnit(savedWeightUnit)
    }

    if (savedNotifications) {
      setEnableNotifications(savedNotifications === 'true')
    }

    // Load notification settings
    const loadedSettings = loadNotificationSettings(actor)
    setNotificationSettings(loadedSettings)
  }, [actor])

  // ============================================
  // Save volume unit preference
  useEffect(() => {
    savePreference('volumeUnit', volumeUnit)
  }, [volumeUnit])

  // Save theme and apply CSS variables for styling
  useEffect(() => {
    savePreference('theme', theme)
    applyTheme(theme)
  }, [theme])

  // ============================================
  useEffect(() => {
    let current = true
    setCurrentCaregiver(null)
    if (activeBabyId) {
      getCurrentCaregiver(actor, activeBabyId).then(caregiver => {
        if (current) setCurrentCaregiver(caregiver)
      }).catch(() => {})
    }
    return () => { current = false }
  }, [actor, activeBabyId])

  // Save temperature unit preference
  useEffect(() => {
    savePreference('temperatureUnit', temperatureUnit)
  }, [temperatureUnit])

  useEffect(() => {
    savePreference('weightUnit', weightUnit)
  }, [weightUnit])

  useEffect(() => {
    savePreference('enableNotifications:' + actor, JSON.stringify(enableNotifications))
  }, [enableNotifications, actor])

  // Save notification settings
  useEffect(() => {
    saveNotificationSettings(notificationSettings, actor)
  }, [notificationSettings, actor])

  useReminders(enableNotifications, notificationSettings, activeBaby)

  // ============================================
  // SCROLL BEHAVIOR
  // ============================================

  /**
   * Scroll to activity form when it's opened
   * Provides smooth scrolling for better UX
   */
  useEffect(() => {
    if (showForm && formRef.current) {
      setTimeout(() => {
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    }
  }, [showForm])

  // ============================================
  // THEME SYSTEM
  // ============================================

  /**
   * Apply theme colors by updating CSS variables
   * @param {string} themeName - Theme name: 'light', 'dark', 'pastel', or 'ocean'
   * 
   * CSS variables updated:
   * - Color variables (primary, text, background)
   * - Shadow effects
   * These variables are used throughout the app via var(--variable-name)
   */
  const applyTheme = (themeName) => {
    const root = document.documentElement
    const themes = {
      light: {
        '--primary-color': '#ff69b4',
        '--primary-color-light': 'rgba(255, 105, 180, 0.1)',
        '--bg-primary': '#ffffff',
        '--bg-secondary': '#f9f9f9',
        '--bg-tertiary': '#f5f5f5',
        '--text-primary': '#333333',
        '--text-secondary': '#999999',
        '--border-color': '#eeeeee',
        '--shadow': '0 2px 8px rgba(0, 0, 0, 0.1)',
      },
      dark: {
        '--primary-color': '#ff69b4',
        '--primary-color-light': 'rgba(255, 105, 180, 0.2)',
        '--bg-primary': '#1a1a1a',
        '--bg-secondary': '#2d2d2d',
        '--bg-tertiary': '#3a3a3a',
        '--text-primary': '#ffffff',
        '--text-secondary': '#b0b0b0',
        '--border-color': '#444444',
        '--shadow': '0 2px 8px rgba(0, 0, 0, 0.3)',
      },
      pastel: {
        '--primary-color': '#ff69b4',
        '--primary-color-light': 'rgba(255, 105, 180, 0.1)',
        '--bg-primary': '#fff5f7',
        '--bg-secondary': '#fffbfc',
        '--bg-tertiary': '#fff0f3',
        '--text-primary': '#4a3f5e',
        '--text-secondary': '#8b7fa0',
        '--border-color': '#f0e5f0',
        '--shadow': '0 2px 8px rgba(255, 105, 180, 0.1)',
      },
      ocean: {
        '--primary-color': '#667eea',
        '--primary-color-light': 'rgba(102, 126, 234, 0.1)',
        '--bg-primary': '#f0f4ff',
        '--bg-secondary': '#f5f8ff',
        '--bg-tertiary': '#eef2ff',
        '--text-primary': '#1a2b5f',
        '--text-secondary': '#5a6f99',
        '--border-color': '#d9e3ff',
        '--shadow': '0 2px 8px rgba(102, 126, 234, 0.15)',
      },
    }

    const selectedTheme = themes[themeName] || themes.light
    Object.entries(selectedTheme).forEach(([key, value]) => {
      root.style.setProperty(key, value)
    })
  }

  // ============================================
  // EVENT HANDLERS
  // ============================================

  /**
   * Navigate to previous day
   */
  const handlePreviousDay = () => {
    const date = new Date(selectedDate + 'T00:00:00')
    date.setDate(date.getDate() - 1)
    setSelectedDate(date.toISOString().split('T')[0])
  }

  /**
   * Navigate to next day
   */
  const handleNextDay = () => {
    const date = new Date(selectedDate + 'T00:00:00')
    date.setDate(date.getDate() + 1)
    setSelectedDate(date.toISOString().split('T')[0])
  }

  /**
   * Add a new activity to the activities list
   * @param {Object} activity - Activity object with type, amount, duration, etc.
   * Creates a unique ID and timestamp for the activity before storing
   */
  const handleAddActivity = (activity) => {
    if (!activeBaby) return

    // If editing, update existing activity
    if (editingActivity) {
      if (editingRevision.current !== state.revision) {
        alert('Records changed while editing. Reopen the activity before saving.')
        return false
      }
      setBabies(babies.map(baby =>
        baby.id === activeBabyId
          ? {
            ...baby,
            activities: baby.activities.map(act =>
              act.id === editingActivity.id
                ? {
                  ...editingActivity,
                  ...activity,
                  id: editingActivity.id,  // Keep the original ID
                  timestamp: editingActivity.timestamp  // Keep original timestamp
                }
                : act
            )
          }
          : baby
      ))
      setEditingActivity(null)
    } else {
      // Add new activity
      const newActivity = {
        id: generateId(),
        ...activity,
        date: activity.date || selectedDate,
        timestamp: new Date().toISOString(),
      }

      // Update the active baby's activities
      setBabies(babies.map(baby =>
        baby.id === activeBabyId
          ? { ...baby, activities: [newActivity, ...baby.activities] }
          : baby
      ))
    }
    setShowForm(false)
  }

  /**
   * Update an existing activity
   * @param {Object} activity - Updated activity object
   */
  const handleUpdateActivity = (activity) => {
    handleAddActivity(activity)
  }

  /**
   * Set up form for editing an activity
   * @param {Object} activity - Activity to edit
   */
  const handleEditActivity = (activity) => {
    editingRevision.current = state.revision
    setEditingActivity(activity)
    setPreSelectedActivityType(activity.type)
    setShowForm(true)
  }

  /**
   * Remove an activity by its ID
   * @param {number} id - Activity ID to delete
   */
  const handleDeleteActivity = (id) => {
    if (!activeBaby) return

    // Update local state
    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, activities: baby.activities.filter(activity => activity.id !== id) }
        : baby
    ))
  }

  /**
   * Add a new medication for the active baby
   * @param {Object} medication - Medication object with name and defaultAmount
   */
  const handleAddMedication = (medication) => {
    if (!activeBaby) return

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? {
          ...baby,
          healthData: {
            ...baby.healthData,
            medications: [...(baby.healthData?.medications || []), medication]
          }
        }
        : baby
    ))
  }

  /**
   * Complete setup process and create first baby
   * @param {string} name - Baby's name
   * @param {string} birthDate - Baby's birth date
   * @param {string} photoUrl - Baby's profile photo (optional)
   */
  const handleSetupComplete = (name, birthDate, gender = 'boy', photoUrl = '') => {
    const babyId = generateId()
    const newBaby = {
      id: babyId,
      name: name,
      birthDate: birthDate || '',
      gender: gender || 'boy',
      photoUrl: photoUrl || '',
      activities: [],
      healthData: { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] },
      milestoneData: { completed: {}, notes: {}, customMilestones: [] },
      pinnedActivities: ['feeding', 'diaper', 'pumping', 'sleep']
    }

    setBabies([newBaby])
    setActiveBabyId(babyId)
  }

  /**
   * Add a new baby profile
   * @param {string} name - Baby's name
   * @param {string} birthDate - Baby's birth date (optional)
   * @param {string} gender - Baby's gender (optional)
   * @param {string} photoUrl - Baby's profile photo (optional)
   */
  const handleAddBaby = (name, birthDate = '', gender = 'boy', photoUrl = '') => {
    const babyId = generateId()
    const now = new Date().toISOString()
    const newBaby = {
      id: babyId,
      name: name,
      birthDate: birthDate,
      gender: gender,
      photoUrl: photoUrl || '',
      activities: [],
      healthData: { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] },
      milestoneData: { completed: {}, notes: {}, customMilestones: [] },
      pinnedActivities: ['feeding', 'diaper', 'pumping', 'sleep'],
      created_at: now,
      updated_at: now
    }

    setBabies(sortBabiesByCreation([...babies, newBaby]))
    setActiveBabyId(babyId)
  }

  /**
   * Open add baby modal
   */
  const handleOpenAddBaby = () => {
    // Check if user can add more babies
    if (!canAddBaby(babies.length)) {
      setShowPremiumModal(true)
      return
    }
    setShowAddBabyModal(true)
  }

  /**
   * Switch to a different baby
   * @param {string} babyId - ID of baby to switch to
   */
  const handleSelectBaby = (babyId) => {
    setEditingActivity(null)
    setShowForm(false)
    setActiveBabyId(babyId)
  }

  /**
   * Update baby profile information
   * @param {string} name - Updated baby name
   * @param {string} birthDate - Updated birth date
   * @param {string} gender - Baby's gender (boy/girl)
   */
  const handleUpdateBabyProfile = (name, birthDate, gender) => {
    if (!activeBaby) return

    const updates = { name: name, birthDate: birthDate }
    if (gender !== undefined) {
      updates.gender = gender
    }

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, ...updates }
        : baby
    ))
  }

  /**
   * Update baby photo
   * @param {string} photoUrl - Updated photo URL (base64)
   */
  const handleUpdateBabyPhoto = (photoUrl) => {
    if (!activeBaby) return

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, photoUrl: photoUrl || '' }
        : baby
    ))
  }

  /**
   * Delete a baby and all associated data
   * @param {string} babyId - ID of baby to delete
   */
  const handleDeleteBaby = (babyId) => {
    if (!babyId) return

    const babyToDelete = babies.find(b => b.id === babyId)
    if (!babyToDelete) return

    const confirmMessage = `Are you sure you want to delete ${babyToDelete.name}? This will permanently delete all activities, health data, and milestones for this baby. This action cannot be undone.`

    if (!confirm(confirmMessage)) return

    // Remove from local state
    const updatedBabies = babies.filter(b => b.id !== babyId)
    setBabies(sortBabiesByCreation(updatedBabies))

    // If deleted baby was active, switch to another baby
    if (activeBabyId === babyId) {
      if (updatedBabies.length > 0) {
        setActiveBabyId(updatedBabies[0].id)
      } else {
        // No babies left - enter setup mode
        setActiveBabyId(null)
      }
    }
  }

  /**
   * Update milestone data for active baby
   * @param {Object} milestoneData - Updated milestone data
   */
  const handleUpdateMilestones = (milestoneData) => {
    if (!activeBaby) return

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, milestoneData }
        : baby
    ))
  }

  const handleUpdateHealthData = (newHealthData) => {
    if (!activeBaby) return

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, healthData: newHealthData }
        : baby
    ))
  }

  const handleUpdatePinnedActivities = (pinnedActivities) => {
    if (!activeBaby) return

    setBabies(babies.map(baby =>
      baby.id === activeBabyId
        ? { ...baby, pinnedActivities: pinnedActivities }
        : baby
    ))
  }

  const handleSignOut = async () => {
    if (!supabase) return
    if (state.unsaved && !confirm('Unsaved changes will be lost. Sign out anyway?')) return
    accountSync.current?.stop()
    const { error } = await supabase.auth.signOut()
    if (error) window.location.reload()
  }

  // ============================================
  // CONDITIONAL RENDERING
  const status = <SyncStatus state={state}
    onManualSync={() => accountSync.current?.retry()}
    onReconcile={op => accountSync.current?.reconcile(op, state.revision)}
    onDiscard={() => accountSync.current?.discardDraft()} />
  if (state.unsaved && state.localError) return (
    <div className="app">
      {status}
      <div className="auth-container">
        <div className="auth-card">
          <h1>Unsaved change</h1>
          <p>This edit is only in this tab. Retry before closing, or download a private copy.</p>
          <button onClick={handleSignOut}>Sign out</button>
        </div>
      </div>
    </div>
  )
  if (!state.ready) return (
    <div className="app">
      {status}
      <div className="auth-container">
        <div className="auth-card">
          <h1>BabyLog</h1>
          <p>{state.online ? 'Waiting for account data.' : 'No offline data for this account. Reconnect to load.'}</p>
          <button onClick={handleSignOut}>Sign out</button>
        </div>
      </div>
    </div>
  )

  // Show setup screen if first time user (no baby name set)
  if (!babies.length) {
    return (
      <div className="app">
        {status}
        <div className="setup-container">
          <div className="setup-card">
            <h1>BabyLog</h1>
            <p>Welcome! Let's get started by naming your little one.</p>
            <SetupForm onComplete={handleSetupComplete} />
            {state.online && !state.queue.length && (
              <button className="auth-toggle" disabled={state.busy || state.saving} onClick={() => {
                if (confirm('Import your older cloud backup as new records?')) accountSync.current?.restoreLegacy()
              }}>Restore older account backup</button>
            )}
            <button className="auth-toggle" onClick={handleSignOut}>Sign out</button>
          </div>
        </div>
        <VercelAnalytics />
      </div>
    )
  }

  // Render analytics page with new navigation
  const renderAnalyticsPage = () => (
    <div className="page-content">
      <Analytics
        activities={activities}
        volumeUnit={volumeUnit}
        onNavigateGrowth={() => setCurrentPage('growth')}
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={handleSelectBaby}
        onAddBaby={handleOpenAddBaby}
        isPremium={isPremium}
        onUpgrade={() => setShowPremiumModal(true)}
      />
    </div>
  )

  // Render growth chart page with new navigation
  const renderGrowthPage = () => (
    <div className="page-content">
      <GrowthChart
        activities={activities}
        birthDate={babyBirthDate}
        gender={activeBaby?.gender || 'boy'}
        weightUnit={weightUnit}
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={handleSelectBaby}
        onAddBaby={handleOpenAddBaby}
      />
    </div>
  )

  // Render milestone tracker page with new navigation
  const renderMilestonesPage = () => (
    <div className="page-content">
      <PageHeader
        title="Milestone Tracker"
        subtitle="Track your baby's developmental milestones"
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={handleSelectBaby}
        onAddBaby={handleOpenAddBaby}
        onUpgrade={() => setShowPremiumModal(true)}
      />
      <div className="page-body">
        <MilestoneTracker
          milestoneData={milestoneData}
          onUpdateMilestones={handleUpdateMilestones}
          babyBirthDate={babyBirthDate}
          babyName={babyName}
        />
      </div>
    </div>
  )

  // Render health tracker page with new navigation
  const renderHealthPage = () => (
    <div className="page-content">
      <PageHeader
        title="Health & Medical"
        subtitle="Track medications, symptoms, and health records"
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={handleSelectBaby}
        onAddBaby={handleOpenAddBaby}
      />
      <div className="page-body">
        <HealthTracker
          healthData={healthData}
          onUpdateHealth={handleUpdateHealthData}
          activities={activities}
          babyName={babyName}
          babyBirthDate={babyBirthDate}
          babyGender={activeBaby?.gender || 'male'}
          milestoneData={milestoneData}
          volumeUnit={volumeUnit}
          weightUnit={weightUnit}
          isPremium={isUserPremium}
          onUpgrade={() => setShowPremiumModal(true)}
        />
      </div>
    </div>
  )

  // Render photos page with new navigation
  const renderPhotosPage = () => (
    <div className="page-content">
      <PageHeader
        title="Photo Timeline"
        subtitle="View all photos from your baby's activities"
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={handleSelectBaby}
        onAddBaby={handleOpenAddBaby}
      />
      <div className="page-body">
        <PhotoTimeline
          activities={activities}
          onPhotoClick={(photo, allPhotos) => {
            // Handle photo click - could open PhotoGallery modal
          }}
          onGenerateCollage={(photos) => {
            // Handle collage generation
          }}
        />
      </div>
    </div>
  )

  // Render AI Health Insights page (Premium only)
  const renderAIInsightsPage = () => {
    const isUserPremium = isPremium()

    if (!isUserPremium) {
      return (
        <div className="page-content">
          <div className="premium-gate">
            <div className="premium-gate-content">
              <div className="gate-icon">🧠✨</div>
              <h2>AI Health Predictions</h2>
              <p className="gate-description">
                Unlock powerful AI-driven insights and predictions for your baby's health patterns
              </p>
              <div className="gate-features">
                <div className="gate-feature">
                  <span className="feature-icon">🔮</span>
                  <div>
                    <strong>Predictive Analytics</strong>
                    <p>Know when your baby will need feeding, diaper changes, and more</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">📊</span>
                  <div>
                    <strong>Pattern Recognition</strong>
                    <p>Identify trends in sleep, feeding, and growth patterns</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">⚠️</span>
                  <div>
                    <strong>Health Anomaly Detection</strong>
                    <p>Early alerts for potential health concerns</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">💯</span>
                  <div>
                    <strong>Overall Health Score</strong>
                    <p>Comprehensive assessment based on all activities</p>
                  </div>
                </div>
              </div>
              <button
                className="btn-premium-upgrade"
                onClick={() => setShowPremiumModal(true)}
              >
                <span className="upgrade-icon">✨</span>
                Upgrade to Premium
              </button>
              <p className="gate-note">Join thousands of parents using AI to better care for their babies</p>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="page-content">
        <HealthInsights
          selectedBaby={activeBaby}
          activities={activities}
        />
      </div>
    )
  }

  // Render Sleep Predictor page (Premium only)
  const renderSleepPredictorPage = () => {
    const isUserPremium = isPremium()

    if (!isUserPremium) {
      return (
        <div className="page-content">
          <div className="premium-gate">
            <div className="premium-gate-content">
              <div className="gate-icon">😴🧠</div>
              <h2>Smart Sleep Predictions</h2>
              <p className="gate-description">
                AI-powered sleep schedule optimization with predictive notifications and wake window tracking
              </p>
              <div className="gate-features">
                <div className="gate-feature">
                  <span className="feature-icon">⏰</span>
                  <div>
                    <strong>Predictive Sleep Schedule</strong>
                    <p>Predict next nap and bedtime based on patterns and wake windows</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">🔔</span>
                  <div>
                    <strong>Smart Notifications</strong>
                    <p>Get alerts 15-30 minutes before predicted sleep time</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">😴</span>
                  <div>
                    <strong>Drowsy Window Alerts</strong>
                    <p>Optimize sleep success with perfect timing notifications</p>
                  </div>
                </div>
                <div className="gate-feature">
                  <span className="feature-icon">📊</span>
                  <div>
                    <strong>Age-Appropriate Wake Windows</strong>
                    <p>Smart tracking based on baby's age and recent sleep patterns</p>
                  </div>
                </div>
              </div>
              <button
                className="btn-premium-upgrade"
                onClick={() => setShowPremiumModal(true)}
              >
                <span className="upgrade-icon">✨</span>
                Upgrade to Premium
              </button>
              <p className="gate-note">Get better sleep for both you and your baby with AI predictions</p>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="page-content">
        <SleepPredictor
          selectedBaby={activeBaby}
          activities={activities}
          notificationSettings={notificationSettings}
          onUpdateNotifications={(settings) => {
            setNotificationSettings(settings)
          }}
        />
      </div>
    )
  }

  const handleGenerateCollage = (photos, month) => {
    setCollagePhotos(photos)
    setCollageMonth(month)
    setShowCollageGenerator(true)
  }

  const handleExportMemoryBook = () => {
    // Get all photos from activities
    const allPhotos = []
    activities.forEach(activity => {
      if (activity.photos && activity.photos.length > 0) {
        activity.photos.forEach(photo => {
          allPhotos.push({
            ...photo,
            activityDate: activity.date,
            activityTime: activity.time,
            milestone: activity.milestone
          })
        })
      }
    })

    // Get date range (earliest to latest activity)
    const dates = activities.map(a => a.date).sort()
    const dateRange = {
      start: dates[0] || selectedDate,
      end: dates[dates.length - 1] || selectedDate
    }

    const babyProfile = {
      name: babyName,
      birthDate: babyBirthDate,
      photoUrl: activeBaby?.photoUrl
    }

    exportMemoryBook(activities, allPhotos, babyProfile, dateRange)
  }

  // ============================================
  // MAIN APP RENDER
  // ============================================


  // ============================================
  // MAIN APP RENDER
  // ============================================

  // Render the current page based on currentPage state
  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'analytics':
        return renderAnalyticsPage()
      case 'ai-insights':
        return renderAIInsightsPage()
      case 'sleep-predictor':
        return renderSleepPredictorPage()
      case 'milestones':
        return renderMilestonesPage()
      case 'growth':
        return renderGrowthPage()
      case 'health':
        return renderHealthPage()
      case 'photos':
        return renderPhotosPage()
      default: // 'home'
        return (
          <div className="page-content">
            <PageHeader
              title="Dashboard"
              subtitle={`Track ${babyName}'s activities`}
              babies={babies}
              activeBabyId={activeBabyId}
              onSelectBaby={handleSelectBaby}
              onAddBaby={handleOpenAddBaby}
              onUpgrade={() => setShowPremiumModal(true)}
            />
            <main className="app-main">
              <div className="container">
                <div className="header-section">
                  <BabyProfile
                    babyName={babyName}
                    babyBirthDate={babyBirthDate}
                    babyPhotoUrl={activeBaby?.photoUrl || ''}
                    onImageUpdate={handleUpdateBabyPhoto}
                    babyId={activeBabyId}
                  />
                  <Dashboard
                    activities={activities}
                    selectedDate={selectedDate}
                    babyName={babyName}
                    babyBirthDate={babyBirthDate}
                    babyGender={activeBaby?.gender || 'boy'}
                    volumeUnit={volumeUnit}
                    weightUnit={weightUnit}
                    pinnedActivities={activeBaby?.pinnedActivities || ['feeding', 'diaper', 'pumping', 'sleep']}
                    onCardClick={(type) => {
                      setPreSelectedActivityType(type)
                      setShowForm(true)
                    }}
                    onPinnedActivitiesChange={(newOrder) => {
                      const updatedBabies = babies.map(baby =>
                        baby.id === activeBabyId
                          ? { ...baby, pinnedActivities: newOrder }
                          : baby
                      )
                      setBabies(updatedBabies)
                    }}
                    onCustomize={() => setShowDashboardCustomizer(true)}
                    onOpenReport={() => setShowReport(true)}
                  />
                </div>

                <div className="controls-section">
                  <div className="controls-row">
                    <div className="date-selector">
                      <button className="btn-nav-prev" onClick={handlePreviousDay} title="Previous day">
                        ‹
                      </button>
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                      />
                      <button className="btn-nav-next" onClick={handleNextDay} title="Next day">
                        ›
                      </button>
                    </div>
                    <button
                      className="btn btn-primary"
                      onClick={() => setShowForm(!showForm)}
                    >
                      {showForm ? '✕ Cancel' : '+ Add Activity'}
                    </button>
                  </div>
                </div>

                {showForm && <ActivityForm
                  ref={formRef}
                  onAddActivity={handleAddActivity}
                  selectedDate={selectedDate}
                  volumeUnit={volumeUnit}
                  onVolumeUnitChange={setVolumeUnit}
                  temperatureUnit={temperatureUnit}
                  onTemperatureUnitChange={setTemperatureUnit}
                  weightUnit={weightUnit}
                  onWeightUnitChange={setWeightUnit}
                  medications={healthData?.medications || []}
                  onAddMedication={handleAddMedication}
                  preSelectedType={preSelectedActivityType}
                  editingActivity={editingActivity}
                  activities={activities}
                  onUpgrade={() => setShowPremiumModal(true)}
                  currentCaregiverName={currentCaregiver?.name || null}
                  activeBabyId={activeBabyId}
                />}

                <ActivityHistory
                  activities={activities}
                  selectedDate={selectedDate}
                  onDeleteActivity={handleDeleteActivity}
                  onEditActivity={handleEditActivity}
                  volumeUnit={volumeUnit}
                  weightUnit={weightUnit}
                />
              </div>
            </main>
          </div>
        )
    }
  }

  return (
    <div className="app app-with-nav" inert={state.saving ? '' : undefined}>
      <Navigation
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        onSettings={() => setShowSettings(true)}
        onLogout={handleSignOut}
        onUpgrade={() => setShowPremiumModal(true)}
      />

      {status}

      <div className="app-content">
        {renderCurrentPage()}
      </div>

      <SettingsModal
        activities={activities}
        onImport={data => setBabies(babies.map(baby => baby.id !== activeBabyId ? baby : {
          ...baby, name: data.babyName || baby.name, birthDate: data.babyBirthDate || baby.birthDate,
          activities: data.activities,
        }))}
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        babyName={babyName}
        babyGender={activeBaby?.gender || 'boy'}
        onBabyNameChange={(name) => handleUpdateBabyProfile(name, babyBirthDate, activeBaby?.gender)}
        theme={theme}
        onThemeChange={setTheme}
        volumeUnit={volumeUnit}
        onVolumeUnitChange={setVolumeUnit}
        babyBirthDate={babyBirthDate}
        onBabyBirthDateChange={(birthDate) => handleUpdateBabyProfile(babyName, birthDate, activeBaby?.gender)}
        onBabyGenderChange={(gender) => handleUpdateBabyProfile(babyName, babyBirthDate, gender)}
        temperatureUnit={temperatureUnit}
        onTemperatureUnitChange={setTemperatureUnit}
        weightUnit={weightUnit}
        onWeightUnitChange={setWeightUnit}
        enableNotifications={enableNotifications}
        onNotificationsChange={setEnableNotifications}
        notificationSettings={notificationSettings}
        onNotificationSettingsChange={setNotificationSettings}
        onUpgrade={() => {
          setShowSettings(false)
          setShowPremiumModal(true)
        }}
        onManageCaregivers={() => {
          setShowSettings(false)
          setShowCaregiverManagement(true)
        }}
        onDeleteBaby={() => {
          handleDeleteBaby(activeBabyId)
          setShowSettings(false)
        }}
        canDeleteBaby={babies.length > 1}
        onLoadTestData={(testActivities) => {
          setBabies(babies.map(baby =>
            baby.id === activeBabyId
              ? {
                ...baby,
                activities: [...testActivities, ...(baby.activities || [])].sort((a, b) =>
                  new Date(b.timestamp) - new Date(a.timestamp)
                )
              }
              : baby
          ))
        }}
        onClearAllActivities={() => {
          setBabies(babies.map(baby =>
            baby.id === activeBabyId
              ? { ...baby, activities: [] }
              : baby
          ))
        }}
      />

      <AddBabyModal
        isOpen={showAddBabyModal}
        onClose={() => setShowAddBabyModal(false)}
        onAddBaby={handleAddBaby}
      />

      {showDashboardCustomizer && (
        <DashboardCustomizer
          pinnedActivities={activeBaby?.pinnedActivities || ['feeding', 'diaper', 'pumping', 'sleep']}
          onSave={handleUpdatePinnedActivities}
          onClose={() => setShowDashboardCustomizer(false)}
        />
      )}

      {showReport && (
        <ReportModal
          activities={activities}
          babyName={babyName}
          onClose={() => setShowReport(false)}
          volumeUnit={volumeUnit}
          weightUnit={weightUnit}
          isPremium={isUserPremium}
          onUpgrade={() => setShowPremiumModal(true)}
        />
      )}

      {showPremiumModal && (
        <PremiumModal
          onClose={() => setShowPremiumModal(false)}
          onUpgrade={(plan) => {
            setSubscriptionTierState(getSubscriptionTier())
            // Refresh the page to apply premium features
            window.location.reload()
          }}
        />
      )}

      {showPhotoGallery && selectedPhoto && (
        <PhotoGallery
          photo={selectedPhoto}
          allPhotos={selectedPhoto.allPhotos || []}
          onClose={() => setShowPhotoGallery(false)}
          onDelete={(photo) => {
            // Handle photo deletion
            const updatedActivities = activities.map(activity => {
              if (activity.photos && activity.photos.length > 0) {
                return {
                  ...activity,
                  photos: activity.photos.filter(p => p.id !== photo.id)
                }
              }
              return activity
            })
            setBabies(babies.map(baby =>
              baby.id === activeBabyId ? { ...baby, activities: updatedActivities } : baby
            ))
            setShowPhotoGallery(false)
          }}
        />
      )}

      {showCollageGenerator && (
        <CollageGenerator
          photos={collagePhotos}
          selectedMonth={collageMonth}
          onClose={() => setShowCollageGenerator(false)}
          babyName={babyName}
        />
      )}

      {showCaregiverManagement && (
        <CaregiverManagement
          babyId={activeBabyId}
          babyName={babyName}
          currentUserPermission={currentCaregiver?.permission || 'admin'}
          onClose={() => setShowCaregiverManagement(false)}
          isPremium={isUserPremium}
          onUpgrade={() => {
            setShowCaregiverManagement(false)
            setShowPremiumModal(true)
          }}
        />
      )}

      <VercelAnalytics />
    </div>
  )
}

function SetupForm({ onComplete }) {
  const [name, setName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [gender, setGender] = useState('boy')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (name.trim()) {
      onComplete(name.trim(), birthDate, gender)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="setup-form">
      <input
        type="text"
        placeholder="Enter your baby's name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoFocus
        required
      />
      <div className="input-group">
        <label htmlFor="birth-date">Birth Date (Optional)</label>
        <input
          id="birth-date"
          type="date"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
        />
      </div>
      <div className="input-group">
        <label>Sex</label>
        <div className="gender-options">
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
      <button type="submit" className="btn btn-primary">Get Started</button>
    </form>
  )
}

export default App
