/**
 * Multi-Caregiver Access Utilities
 * Functions for managing shared access and permissions
 */

import { supabase } from '../lib/supabaseClient'

// Permission levels
export const PERMISSION_LEVELS = {
  VIEW_ONLY: 'view_only',
  EDIT: 'edit',
  ADMIN: 'admin'
}

// Permission level labels
export const PERMISSION_LABELS = {
  [PERMISSION_LEVELS.VIEW_ONLY]: 'View Only',
  [PERMISSION_LEVELS.EDIT]: 'Can Edit',
  [PERMISSION_LEVELS.ADMIN]: 'Admin'
}

// Permission level descriptions
export const PERMISSION_DESCRIPTIONS = {
  [PERMISSION_LEVELS.VIEW_ONLY]: 'Can view all data but cannot make changes',
  [PERMISSION_LEVELS.EDIT]: 'Can add, edit, and delete activities',
  [PERMISSION_LEVELS.ADMIN]: 'Full access including managing other caregivers'
}

// Caregiver role labels
export const CAREGIVER_ROLES = {
  PARENT: 'Parent',
  PARTNER: 'Partner',
  GRANDPARENT: 'Grandparent',
  NANNY: 'Nanny/Babysitter',
  DAYCARE: 'Daycare Provider',
  OTHER: 'Other'
}

/**
 * Check if user has permission to perform an action
 * @param {string} userPermission - User's permission level
 * @param {string} requiredPermission - Required permission level
 * @returns {boolean} Whether user has permission
 */
export const hasPermission = (userPermission, requiredPermission) => {
  const levels = [PERMISSION_LEVELS.VIEW_ONLY, PERMISSION_LEVELS.EDIT, PERMISSION_LEVELS.ADMIN]
  const userLevel = levels.indexOf(userPermission)
  const requiredLevel = levels.indexOf(requiredPermission)
  return userLevel >= requiredLevel
}

/**
 * Get all caregivers for a baby
 * @param {string} babyId - Baby ID
 * @returns {Promise<Array>} List of caregivers
 */
export const getCaregivers = async (babyId) => {
  if (!supabase) return []

  try {
    const { data, error } = await supabase
      .from('caregivers')
      .select('*')
      .eq('baby_id', babyId)
      .order('created_at', { ascending: true })

    if (error) throw error
    return data || []
  } catch (error) {
    console.error('Error fetching caregivers')
    return []
  }
}

/**
 * Invite a caregiver to share access
 * @param {string} babyId - Baby ID
 * @param {string} email - Caregiver's email
 * @param {string} permission - Permission level
 * @param {string} role - Caregiver role
 * @param {string} name - Caregiver name
 * @returns {Promise<Object>} Created caregiver invitation
 */
export const inviteCaregiver = async (babyId, email, permission, role, name) => {
  if (!supabase) throw new Error('Supabase not initialized')

  try {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data, error } = await supabase.rpc('manage_caregiver', {
      request: { action: 'invite', baby_id: babyId, email, name, role, permission }
    })

    if (error) throw error

    // TODO: Send email invitation

    return data
  } catch (error) {
    console.error('Error inviting caregiver')
    throw error
  }
}

/**
 * Update caregiver permission level
 * @param {string} caregiverId - Caregiver ID
 * @param {string} permission - New permission level
 * @returns {Promise<Object>} Updated caregiver
 */
export const updateCaregiverPermission = async (caregiverId, permission) => {
  if (!supabase) throw new Error('Supabase not initialized')

  try {
    const { data, error } = await supabase.rpc('manage_caregiver', {
      request: { action: 'change', id: caregiverId, permission }
    })

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error updating caregiver permission')
    throw error
  }
}

/**
 * Remove a caregiver
 * @param {string} caregiverId - Caregiver ID
 * @returns {Promise<boolean>} Success status
 */
export const removeCaregiver = async (caregiverId) => {
  if (!supabase) throw new Error('Supabase not initialized')

  try {
    const { error } = await supabase.rpc('manage_caregiver', {
      request: { action: 'revoke', id: caregiverId }
    })

    if (error) throw error
    return true
  } catch (error) {
    console.error('Error removing caregiver')
    throw error
  }
}

/**
 * Accept caregiver invitation
 * @param {string} invitationId - Invitation ID
 * @param {string} userId - User ID accepting the invitation
 * @returns {Promise<Object>} Updated caregiver
 */
export const acceptInvitation = async (invitationId, userId) => {
  if (!supabase) throw new Error('Supabase not initialized')

  try {
    const { data, error } = await supabase.rpc('manage_caregiver', {
      request: { action: 'accept', id: invitationId }
    })

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error accepting invitation')
    throw error
  }
}

/**
 * Get pending invitations for a user
 * @param {string} email - User's email
 * @returns {Promise<Array>} List of pending invitations
 */
export const getPendingInvitations = async (email) => {
  if (!supabase) return []

  try {
    const { data, error } = await supabase
      .from('caregivers')
      .select('*')
      .eq('email', email.toLowerCase())
      .eq('status', 'pending')
      .order('invited_at', { ascending: false })

    if (error) throw error
    return data || []
  } catch (error) {
    console.error('Error fetching pending invitations')
    return []
  }
}

/**
 * Get caregiver info for current user and baby
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @returns {Promise<Object|null>} Caregiver info or null
 */
export const getCurrentCaregiver = async (userId, babyId) => {
  if (!supabase || !userId || !babyId) return null

  try {
    const { data, error } = await supabase
      .from('caregivers')
      .select('*')
      .eq('user_id', userId)
      .eq('baby_id', babyId)
      .eq('status', 'active')
      .single()

    if (error && error.code !== 'PGRST116') throw error // Ignore "not found" error
    return data
  } catch (error) {
    console.error('Error fetching current caregiver')
    return null
  }
}

/**
 * Subscribe to caregiver changes
 * @param {string} babyId - Baby ID
 * @param {Function} callback - Callback function
 * @returns {Object} Subscription object
 */
export const subscribeToCaregivers = (babyId, callback) => {
  if (!supabase) return null

  const subscription = supabase
    .channel(`caregivers:${babyId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'caregivers',
      filter: `baby_id=eq.${babyId}`
    }, callback)
    .subscribe()

  return subscription
}
