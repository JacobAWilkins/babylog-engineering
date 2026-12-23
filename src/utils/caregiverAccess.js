/**
 * Helper functions to fetch data with caregiver access
 * Since RLS causes infinite recursion with multi-table checks,
 * we handle caregiver access at the app level
 */

import { supabase } from '../lib/supabaseClient'

/**
 * Fetch all babies user has access to (owned + caregiver access)
 */
export const fetchBabiesWithCaregiverAccess = async (userId) => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  try {
    // Step 1: Get babies user owns
    const { data: ownedBabies, error: ownedError } = await supabase
      .from('babies')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })

    if (ownedError) throw ownedError

    // Step 2: Get baby IDs user has caregiver access to
    const { data: caregiverAccess, error: caregiverError } = await supabase
      .from('caregivers')
      .select('baby_id')
      .eq('user_id', userId)
      .eq('status', 'active')

    if (caregiverError) throw caregiverError

    const caregiverBabyIds = caregiverAccess?.map(c => c.baby_id) || []

    // Step 3: Get babies user has caregiver access to
    let sharedBabies = []
    if (caregiverBabyIds.length > 0) {
      const { data: shared, error: sharedError } = await supabase
        .from('babies')
        .select('*')
        .in('id', caregiverBabyIds)
        .order('created_at', { ascending: true })

      if (sharedError) throw sharedError
      sharedBabies = shared || []
    }

    // Step 4: Combine, deduplicate, and sort by creation date
    const allBabies = [...(ownedBabies || []), ...sharedBabies]
    const uniqueBabies = Array.from(
      new Map(allBabies.map(baby => [baby.id, baby])).values()
    )

    // Sort by created_at to maintain creation order
    uniqueBabies.sort((a, b) => {
      const dateA = new Date(a.created_at || 0)
      const dateB = new Date(b.created_at || 0)
      return dateA - dateB
    })

    return { success: true, data: uniqueBabies }
  } catch (error) {
    console.error('Error fetching babies with caregiver access')
    return { success: false, error: error.message }
  }
}

/**
 * Fetch all activities for babies user has access to
 * @param {string} userId - User ID
 * @param {Array} babyIds - Array of baby IDs
 * @param {boolean} includePhotos - Whether to include photos column
 */
export const fetchActivitiesWithCaregiverAccess = async (userId, babyIds, includePhotos = false) => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  try {
    if (!babyIds || babyIds.length === 0) {
      return { success: true, data: [] }
    }

    // CRITICAL: Exclude photos by default to reduce egress by 90%+
    const columns = includePhotos
      ? '*'
      : 'id,user_id,baby_id,type,date,time,duration,amount,notes,logged_by,logged_at,data,created_at,updated_at'

    // Fetch all activities for these babies
    const { data, error } = await supabase
      .from('activities')
      .select(columns)
      .in('baby_id', babyIds)
      .order('date', { ascending: false })

    if (error) throw error

    // Map snake_case to camelCase and restore data from JSONB column
    const mappedData = (data || []).map(activity => ({
      ...activity,
      ...(activity.data || {}), // Spread the JSONB data field (diaperType, mood, etc.)
      photos: includePhotos ? (activity.photos || []) : [],
      loggedBy: activity.logged_by,
      loggedAt: activity.logged_at
    }))

    return { success: true, data: mappedData }
  } catch (error) {
    console.error('Error fetching activities with caregiver access')
    return { success: false, error: error.message }
  }
}
