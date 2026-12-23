import { SUBSCRIPTION_TIERS, FEATURE_LIMITS } from '../constants/subscription'

/**
 * Get subscription tier from localStorage
 */
export const getSubscriptionTier = () => {
  try { return localStorage.getItem('subscriptionTier') || SUBSCRIPTION_TIERS.FREE }
  catch { return SUBSCRIPTION_TIERS.FREE }
}

/**
 * Set subscription tier in localStorage
 */
export const setSubscriptionTier = (tier) => {
  localStorage.setItem('subscriptionTier', tier)
  // Also save subscription date
  localStorage.setItem('subscriptionDate', new Date().toISOString())
}

/**
 * Check if user has premium subscription
 */
export const isPremium = () => {
  return getSubscriptionTier() === SUBSCRIPTION_TIERS.PREMIUM
}

/**
 * Check if feature is available for current tier
 */
export const hasFeatureAccess = (feature) => {
  const tier = getSubscriptionTier()
  const limits = FEATURE_LIMITS[tier]
  return limits[feature] === true || limits[feature] === Infinity
}

/**
 * Get feature limit for current tier
 */
export const getFeatureLimit = (feature) => {
  const tier = getSubscriptionTier()
  return FEATURE_LIMITS[tier][feature]
}

/**
 * Check if user can add more babies
 */
export const canAddBaby = (currentBabyCount) => {
  const maxBabies = getFeatureLimit('maxBabies')
  return currentBabyCount < maxBabies
}

/**
 * Check if user can add more photos
 */
export const canAddPhoto = (currentPhotoCount) => {
  const maxPhotos = getFeatureLimit('maxPhotos')
  return currentPhotoCount < maxPhotos
}

/**
 * Get remaining feature quota
 */
export const getRemainingQuota = (feature, currentCount) => {
  const limit = getFeatureLimit(feature)
  if (limit === Infinity) return Infinity
  return Math.max(0, limit - currentCount)
}
