/**
 * Supabase Storage Service - Handle photo uploads to Supabase Storage buckets
 */

import { supabase } from '../lib/supabaseClient'

const BUCKET_NAME = 'baby-photos'

/**
 * Upload photo to Supabase Storage
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @param {File} file - Image file to upload
 * @returns {Promise<Object>} Upload result with URL
 */
export const uploadPhotoToStorage = async (userId, babyId, file) => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  try {
    // Generate unique filename
    const fileExt = file.name.split('.').pop().toLowerCase()
    const fileName = `${userId}/${babyId}/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`

    // Upload file
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(fileName, file, {
        cacheControl: '60',
        upsert: false
      })

    if (error) throw error

    return {
      success: true,
      path: data.path,
      fileName: file.name,
      size: file.size,
      type: file.type
    }
  } catch (error) {
    console.error('Error uploading photo')
    return { success: false, error: error.message }
  }
}

/**
 * Upload base64 image to Supabase Storage
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @param {string} base64Data - Base64 encoded image
 * @param {string} fileName - Original filename
 * @returns {Promise<Object>} Upload result with URL
 */
export const uploadBase64ToStorage = async (userId, babyId, base64Data, fileName = 'image.jpg') => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  try {
    // Convert base64 to blob
    const base64Response = await fetch(base64Data)
    const blob = await base64Response.blob()

    // Create file from blob
    const file = new File([blob], fileName, { type: blob.type })

    // Upload using the file upload function
    return await uploadPhotoToStorage(userId, babyId, file)
  } catch (error) {
    console.error('Error uploading base64 image')
    return { success: false, error: error.message }
  }
}

/**
 * Delete photo from Supabase Storage
 * Also clears from cache
 * @param {string} path - Storage path of the photo
 * @returns {Promise<Object>} Delete result
 */
export const deletePhotoFromStorage = async (path) => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  try {
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([path])

    if (error) throw error


    return { success: true }
  } catch (error) {
    console.error('Error deleting photo')
    return { success: false, error: error.message }
  }
}

// Request a short-lived capability at display time. Never persist it in the outbox.
export async function getSignedUrl(path) {
  if (!supabase || !path) return null
  try {
    const { data, error } = await supabase.storage.from(BUCKET_NAME).createSignedUrl(path, 300)
    return error ? null : data.signedUrl
  } catch {
    return null
  }
}

/**
 * List all photos for a baby
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @returns {Promise<Array>} List of photo files
 */
export const listBabyPhotos = async (userId, babyId) => {
  if (!supabase) return []

  try {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .list(`${userId}/${babyId}`)

    if (error) throw error

    return data || []
  } catch (error) {
    console.error('Error listing photos')
    return []
  }
}

/**
 * Delete all photos for a baby
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @returns {Promise<Object>} Delete result
 */
export const deleteBabyPhotos = async (userId, babyId) => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  try {
    const photos = await listBabyPhotos(userId, babyId)
    const paths = photos.map(photo => `${userId}/${babyId}/${photo.name}`)

    if (paths.length === 0) {
      return { success: true }
    }

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove(paths)

    if (error) throw error

    return { success: true, deletedCount: paths.length }
  } catch (error) {
    console.error('Error deleting baby photos')
    return { success: false, error: error.message }
  }
}

/**
 * Calculate storage usage for a user
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Storage statistics
 */
export const getStorageUsage = async (userId) => {
  if (!supabase) return { totalSize: 0, fileCount: 0 }

  try {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .list(userId, {
        limit: 1000,
        sortBy: { column: 'created_at', order: 'desc' }
      })

    if (error) throw error

    const totalSize = data.reduce((sum, file) => sum + (file.metadata?.size || 0), 0)
    const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(2)

    return {
      fileCount: data.length,
      totalSize,
      totalSizeMB
    }
  } catch (error) {
    console.error('Error getting storage usage')
    return { totalSize: 0, fileCount: 0, totalSizeMB: '0' }
  }
}
