/**
 * Pagination utilities for efficient data fetching
 */

import { supabase } from '../lib/supabaseClient'

const DEFAULT_PAGE_SIZE = 50
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

// In-memory cache for paginated queries
const queryCache = new Map()

/**
 * Clear all cached queries
 */
export const clearQueryCache = () => {
  queryCache.clear()
}

/**
 * Get cached query result if still valid
 */
const getCachedQuery = (cacheKey) => {
  const cached = queryCache.get(cacheKey)
  if (!cached) return null

  const now = Date.now()
  if (now - cached.timestamp > CACHE_DURATION) {
    queryCache.delete(cacheKey)
    return null
  }

  return cached.data
}

/**
 * Set query result in cache
 */
const setCachedQuery = (cacheKey, data) => {
  queryCache.set(cacheKey, {
    data,
    timestamp: Date.now()
  })
}

/**
 * Fetch activities with pagination
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID (optional, fetch for all babies if not provided)
 * @param {Object} options - Pagination options
 * @returns {Promise<Object>} Paginated activities result
 */
export const fetchActivitiesPaginated = async (userId, babyId = null, options = {}) => {
  const {
    page = 0,
    pageSize = DEFAULT_PAGE_SIZE,
    startDate = null,
    endDate = null,
    types = null, // Array of activity types to filter
    useCache = true,
    includePhotos = false // CRITICAL: Exclude photos by default to reduce egress
  } = options

  if (!supabase) {
    return { activities: [], hasMore: false, total: 0 }
  }

  try {
    // Create cache key
    const cacheKey = `activities_${userId}_${babyId}_${page}_${pageSize}_${startDate}_${endDate}_${types?.join(',')}_${includePhotos}`

    // Check cache
    if (useCache) {
      const cached = getCachedQuery(cacheKey)
      if (cached) {
        return cached
      }
    }

    // CRITICAL: Exclude photos column to reduce egress by 90%+
    // Photos can be 500KB-2MB per activity with base64
    const columns = includePhotos
      ? '*'
      : 'id,user_id,baby_id,type,date,time,duration,amount,notes,logged_by,logged_at,data,created_at,updated_at'

    // Build query
    let query = supabase
      .from('activities')
      .select(columns, { count: 'exact' })
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('time', { ascending: false })

    // Add baby filter if specified
    if (babyId) {
      query = query.eq('baby_id', babyId)
    }

    // Add date range filters
    if (startDate) {
      query = query.gte('date', startDate)
    }
    if (endDate) {
      query = query.lte('date', endDate)
    }

    // Add type filter
    if (types && types.length > 0) {
      query = query.in('type', types)
    }

    // Add pagination
    const from = page * pageSize
    const to = from + pageSize - 1
    query = query.range(from, to)

    // Execute query
    const { data, error, count } = await query

    if (error) throw error

    // Transform data to match local format
    const activities = (data || []).map(activity => ({
      id: activity.id,
      baby_id: activity.baby_id,
      type: activity.type,
      date: activity.date,
      time: activity.time,
      duration: activity.duration,
      amount: activity.amount,
      notes: activity.notes,
      photos: includePhotos ? (activity.photos || []) : [], // Empty array if not included
      loggedBy: activity.logged_by,
      loggedAt: activity.logged_at,
      ...activity.data // Spread extra fields from JSONB
    }))

    const result = {
      activities,
      hasMore: (from + activities.length) < count,
      total: count,
      page,
      pageSize
    }

    // Cache result
    if (useCache) {
      setCachedQuery(cacheKey, result)
    }

    return result
  } catch (error) {
    console.error('Error fetching paginated activities')
    return { activities: [], hasMore: false, total: 0, page, pageSize }
  }
}

/**
 * Fetch recent activities (last 7 days) with limit
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @param {number} limit - Maximum number of activities to fetch
 * @param {boolean} includePhotos - Whether to include photos column
 * @returns {Promise<Array>} Recent activities
 */
export const fetchRecentActivities = async (userId, babyId, limit = 100, includePhotos = false) => {
  if (!supabase) return []

  try {
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const startDate = sevenDaysAgo.toISOString().split('T')[0]

    // CRITICAL: Exclude photos to reduce egress
    const columns = includePhotos
      ? '*'
      : 'id,user_id,baby_id,type,date,time,duration,amount,notes,logged_by,logged_at,data,created_at,updated_at'

    const { data, error } = await supabase
      .from('activities')
      .select(columns)
      .eq('user_id', userId)
      .eq('baby_id', babyId)
      .gte('date', startDate)
      .order('date', { ascending: false })
      .order('time', { ascending: false })
      .limit(limit)

    if (error) throw error

    // Transform data
    return (data || []).map(activity => ({
      id: activity.id,
      baby_id: activity.baby_id,
      type: activity.type,
      date: activity.date,
      time: activity.time,
      duration: activity.duration,
      amount: activity.amount,
      notes: activity.notes,
      photos: includePhotos ? (activity.photos || []) : [],
      loggedBy: activity.logged_by,
      loggedAt: activity.logged_at,
      ...activity.data
    }))
  } catch (error) {
    console.error('Error fetching recent activities')
    return []
  }
}

/**
 * Fetch activities by date range (optimized for analytics)
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @param {string} startDate - Start date (YYYY-MM-DD)
 * @param {string} endDate - End date (YYYY-MM-DD)
 * @param {Array} types - Activity types to fetch (optional)
 * @param {boolean} includePhotos - Whether to include photos column
 * @returns {Promise<Array>} Activities in date range
 */
export const fetchActivitiesByDateRange = async (userId, babyId, startDate, endDate, types = null, includePhotos = false) => {
  if (!supabase) return []

  try {
    // Create cache key
    const cacheKey = `range_${userId}_${babyId}_${startDate}_${endDate}_${types?.join(',')}_${includePhotos}`

    // Check cache
    const cached = getCachedQuery(cacheKey)
    if (cached) {
      return cached
    }

    // CRITICAL: Exclude photos to reduce egress
    const columns = includePhotos
      ? '*'
      : 'id,user_id,baby_id,type,date,time,duration,amount,notes,logged_by,logged_at,data,created_at,updated_at'

    let query = supabase
      .from('activities')
      .select(columns)
      .eq('user_id', userId)
      .eq('baby_id', babyId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false })
      .order('time', { ascending: false })

    // Add type filter if specified
    if (types && types.length > 0) {
      query = query.in('type', types)
    }

    const { data, error } = await query

    if (error) throw error

    // Transform data
    const activities = (data || []).map(activity => ({
      id: activity.id,
      baby_id: activity.baby_id,
      type: activity.type,
      date: activity.date,
      time: activity.time,
      duration: activity.duration,
      amount: activity.amount,
      notes: activity.notes,
      photos: includePhotos ? (activity.photos || []) : [],
      loggedBy: activity.logged_by,
      loggedAt: activity.logged_at,
      ...activity.data
    }))

    // Cache result
    setCachedQuery(cacheKey, activities)

    return activities
  } catch (error) {
    console.error('Error fetching activities by date range')
    return []
  }
}

/**
 * Count activities by type (optimized query)
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @param {string} startDate - Start date (optional)
 * @param {string} endDate - End date (optional)
 * @returns {Promise<Object>} Activity counts by type
 */
export const getActivityCounts = async (userId, babyId, startDate = null, endDate = null) => {
  if (!supabase) return {}

  try {
    let query = supabase
      .from('activities')
      .select('type')
      .eq('user_id', userId)
      .eq('baby_id', babyId)

    if (startDate) query = query.gte('date', startDate)
    if (endDate) query = query.lte('date', endDate)

    const { data, error } = await query

    if (error) throw error

    // Count by type
    const counts = {}
    data.forEach(activity => {
      counts[activity.type] = (counts[activity.type] || 0) + 1
    })

    return counts
  } catch (error) {
    console.error('Error getting activity counts')
    return {}
  }
}
