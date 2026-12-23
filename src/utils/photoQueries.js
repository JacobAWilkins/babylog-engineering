/**
 * Photo-only query utilities
 * Fetch photos separately to minimize egress on routine queries
 */

import { supabase } from '../lib/supabaseClient'

/**
 * Fetch photos for specific activities
 * Use this to load photos on-demand (e.g., when user opens photo view)
 * @param {Array} activityIds - Array of activity IDs
 * @returns {Promise<Object>} Map of activityId -> photos array
 */
export const fetchPhotosForActivities = async (activityIds) => {
  if (!supabase || !activityIds || activityIds.length === 0) {
    return {}
  }

  try {
    const { data, error } = await supabase
      .from('activities')
      .select('id, photos')
      .in('id', activityIds)

    if (error) throw error

    // Create map of activityId -> photos
    const photosMap = {}
    data.forEach(activity => {
      photosMap[activity.id] = activity.photos || []
    })

    return photosMap
  } catch (error) {
    console.error('Error fetching photos')
    return {}
  }
}

/**
 * Fetch photos for a single activity
 * @param {string} activityId - Activity ID
 * @returns {Promise<Array>} Photos array
 */
export const fetchPhotosForActivity = async (activityId) => {
  if (!supabase || !activityId) {
    return []
  }

  try {
    const { data, error } = await supabase
      .from('activities')
      .select('photos')
      .eq('id', activityId)
      .single()

    if (error) throw error

    return data?.photos || []
  } catch (error) {
    console.error('Error fetching photos')
    return []
  }
}

/**
 * Fetch all photo URLs for a baby (lightweight - URLs only, not base64)
 * Use this for photo galleries / timelines
 * @param {string} babyId - Baby ID
 * @param {string} startDate - Optional start date
 * @param {string} endDate - Optional end date
 * @returns {Promise<Array>} Array of {activityId, date, photos} objects
 */
export const fetchPhotoMetadataForBaby = async (babyId, startDate = null, endDate = null) => {
  if (!supabase || !babyId) {
    return []
  }

  try {
    let query = supabase
      .from('activities')
      .select('id, date, time, type, photos')
      .eq('baby_id', babyId)
      .not('photos', 'is', null)
      .order('date', { ascending: false })

    if (startDate) {
      query = query.gte('date', startDate)
    }
    if (endDate) {
      query = query.lte('date', endDate)
    }

    const { data, error } = await query

    if (error) throw error

    // Filter to only activities with photos
    return (data || [])
      .filter(activity => activity.photos && activity.photos.length > 0)
      .map(activity => ({
        activityId: activity.id,
        date: activity.date,
        time: activity.time,
        type: activity.type,
        photos: activity.photos
      }))
  } catch (error) {
    console.error('Error fetching photo metadata')
    return []
  }
}

/**
 * Count total photos for a baby (very lightweight - count only)
 * @param {string} babyId - Baby ID
 * @returns {Promise<number>} Total photo count
 */
export const countPhotosForBaby = async (babyId) => {
  if (!supabase || !babyId) {
    return 0
  }

  try {
    const { data, error } = await supabase
      .from('activities')
      .select('photos')
      .eq('baby_id', babyId)
      .not('photos', 'is', null)

    if (error) throw error

    // Count total photos across all activities
    const totalPhotos = (data || []).reduce((count, activity) => {
      return count + (activity.photos?.length || 0)
    }, 0)

    return totalPhotos
  } catch (error) {
    console.error('Error counting photos')
    return 0
  }
}
