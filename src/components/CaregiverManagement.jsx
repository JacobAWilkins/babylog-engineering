import { useState, useEffect, useReducer } from 'react'
import {
  getCaregivers,
  inviteCaregiver,
  updateCaregiverPermission,
  removeCaregiver,
  subscribeToCaregivers,
  PERMISSION_LEVELS,
  PERMISSION_LABELS,
  PERMISSION_DESCRIPTIONS,
  CAREGIVER_ROLES,
  hasPermission
} from '../utils/caregiverUtils'
import './CaregiverManagement.css'

function CaregiverManagement(props) {
  return <CaregiverPanel key={props.babyId} {...props} />
}

function CaregiverPanel({ babyId, babyName, currentUserPermission = PERMISSION_LEVELS.ADMIN, onClose, isPremium, onUpgrade }) {
  const [caregivers, setCaregivers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showInviteForm, setShowInviteForm] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [inviteRole, setInviteRole] = useState('Partner')
  const [invitePermission, setInvitePermission] = useState(PERMISSION_LEVELS.EDIT)
  const [inviting, setInviting] = useState(false)
  const [error, setError] = useState(null)

  const [revision, loadCaregivers] = useReducer(value => value + 1, 0)

  useEffect(() => {
    if (!babyId) {
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError(null)
    getCaregivers(babyId)
      .then(data => { if (active) setCaregivers(data) })
      .catch(() => { if (active) setError('Failed to load caregivers') })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [babyId, revision])

  useEffect(() => {
    if (!babyId) return
    const subscription = subscribeToCaregivers(babyId, () => loadCaregivers())
    return () => { subscription?.unsubscribe() }
  }, [babyId])

  const handleInvite = async (e) => {
    e.preventDefault()
    if (!inviteEmail.trim() || !inviteName.trim()) return

    if (!isPremium) {
      if (onUpgrade) onUpgrade()
      return
    }

    setInviting(true)
    setError(null)

    try {
      await inviteCaregiver(babyId, inviteEmail, invitePermission, inviteRole, inviteName)
      setInviteEmail('')
      setInviteName('')
      setInviteRole('Partner')
      setInvitePermission(PERMISSION_LEVELS.EDIT)
      setShowInviteForm(false)
      loadCaregivers()
    } catch (err) {
      setError(err.message || 'Failed to send invitation')
    } finally {
      setInviting(false)
    }
  }

  const handleUpdatePermission = async (caregiverId, newPermission) => {
    if (!hasPermission(currentUserPermission, PERMISSION_LEVELS.ADMIN)) {
      setError('You need admin permission to change caregiver permissions')
      return
    }

    try {
      await updateCaregiverPermission(caregiverId, newPermission)
      loadCaregivers()
    } catch (err) {
      setError('Failed to update permission')
    }
  }

  const handleRemove = async (caregiverId) => {
    if (!hasPermission(currentUserPermission, PERMISSION_LEVELS.ADMIN)) {
      setError('You need admin permission to remove caregivers')
      return
    }

    if (!confirm('Are you sure you want to remove this caregiver?')) return

    try {
      await removeCaregiver(caregiverId)
      loadCaregivers()
    } catch (err) {
      setError('Failed to remove caregiver')
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      active: { label: 'Active', className: 'status-active' },
      pending: { label: 'Pending', className: 'status-pending' },
      inactive: { label: 'Inactive', className: 'status-inactive' }
    }
    const badge = badges[status] || badges.inactive
    return <span className={`status-badge ${badge.className}`}>{badge.label}</span>
  }

  const canManageCaregivers = hasPermission(currentUserPermission, PERMISSION_LEVELS.ADMIN)

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal caregiver-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>👥 Caregiver Access</h2>
            <p className="modal-subtitle">Share {babyName}'s data with other caregivers</p>
          </div>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {error && (
            <div className="error-message">
              <span>⚠️ {error}</span>
              <button onClick={() => setError(null)}>✕</button>
            </div>
          )}

          {!isPremium && (
            <div className="premium-notice">
              <span className="premium-icon">✨</span>
              <div>
                <strong>Premium Feature</strong>
                <p>Multi-caregiver access is available with a premium subscription</p>
              </div>
              <button className="btn btn-primary" onClick={onUpgrade}>
                Upgrade
              </button>
            </div>
          )}

          {/* Invite Form */}
          {canManageCaregivers && (
            <div className="invite-section">
              {!showInviteForm ? (
                <button
                  className="btn btn-primary"
                  onClick={() => setShowInviteForm(true)}
                  disabled={!isPremium}
                >
                  <span>+ Invite Caregiver</span>
                </button>
              ) : (
                <form onSubmit={handleInvite} className="invite-form">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Name</label>
                      <input
                        type="text"
                        value={inviteName}
                        onChange={(e) => setInviteName(e.target.value)}
                        placeholder="Caregiver's name"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Email</label>
                      <input
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="caregiver@example.com"
                        required
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Role</label>
                      <select
                        value={inviteRole}
                        onChange={(e) => setInviteRole(e.target.value)}
                      >
                        {Object.entries(CAREGIVER_ROLES).map(([key, label]) => (
                          <option key={key} value={label}>{label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Permission Level</label>
                      <select
                        value={invitePermission}
                        onChange={(e) => setInvitePermission(e.target.value)}
                      >
                        {Object.entries(PERMISSION_LABELS).map(([level, label]) => (
                          <option key={level} value={level}>{label}</option>
                        ))}
                      </select>
                      <small className="help-text">
                        {PERMISSION_DESCRIPTIONS[invitePermission]}
                      </small>
                    </div>
                  </div>
                  <div className="form-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setShowInviteForm(false)
                        setInviteEmail('')
                        setInviteName('')
                        setError(null)
                      }}
                      disabled={inviting}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={inviting}
                    >
                      {inviting ? 'Sending...' : 'Send Invitation'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Caregivers List */}
          <div className="caregivers-list">
            {loading ? (
              <div className="loading-state">Loading caregivers...</div>
            ) : caregivers.length === 0 ? (
              <div className="empty-state">
                <p>👥 No caregivers yet</p>
                <p className="empty-state-subtitle">
                  Invite family members, partners, or daycare providers to collaborate
                </p>
              </div>
            ) : (
              <div className="caregiver-cards">
                {caregivers.map((caregiver) => (
                  <div key={caregiver.id} className="caregiver-card">
                    <div className="caregiver-info">
                      <div className="caregiver-avatar">
                        {caregiver.name ? caregiver.name[0].toUpperCase() : '?'}
                      </div>
                      <div className="caregiver-details">
                        <div className="caregiver-name-row">
                          <strong>{caregiver.name}</strong>
                          {getStatusBadge(caregiver.status)}
                        </div>
                        <div className="caregiver-email">{caregiver.email}</div>
                        <div className="caregiver-role">{caregiver.role}</div>
                      </div>
                    </div>
                    <div className="caregiver-actions">
                      {canManageCaregivers ? (
                        <>
                          <select
                            value={caregiver.permission}
                            onChange={(e) => handleUpdatePermission(caregiver.id, e.target.value)}
                            className="permission-select"
                          >
                            {Object.entries(PERMISSION_LABELS).map(([level, label]) => (
                              <option key={level} value={level}>{label}</option>
                            ))}
                          </select>
                          <button
                            className="btn-icon btn-danger"
                            onClick={() => handleRemove(caregiver.id)}
                            title="Remove caregiver"
                          >
                            🗑️
                          </button>
                        </>
                      ) : (
                        <span className="permission-label">
                          {PERMISSION_LABELS[caregiver.permission]}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Permission Info */}
          <div className="permission-info">
            <h3>Permission Levels</h3>
            <div className="permission-descriptions">
              {Object.entries(PERMISSION_DESCRIPTIONS).map(([level, description]) => (
                <div key={level} className="permission-item">
                  <strong>{PERMISSION_LABELS[level]}</strong>
                  <p>{description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CaregiverManagement
