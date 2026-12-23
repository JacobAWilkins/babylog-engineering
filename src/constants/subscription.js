// Subscription tiers
export const SUBSCRIPTION_TIERS = {
  FREE: 'free',
  PREMIUM: 'premium'
}

// Subscription plans
export const SUBSCRIPTION_PLANS = {
  MONTHLY: {
    id: 'premium_monthly',
    name: 'Premium Monthly',
    price: 4.99,
    interval: 'month',
    tier: SUBSCRIPTION_TIERS.PREMIUM
  },
  YEARLY: {
    id: 'premium_yearly',
    name: 'Premium Yearly',
    price: 39.99,
    interval: 'year',
    tier: SUBSCRIPTION_TIERS.PREMIUM,
    savings: '33%'
  }
}

// Feature limits by tier
export const FEATURE_LIMITS = {
  [SUBSCRIPTION_TIERS.FREE]: {
    maxBabies: 1,
    maxPhotos: 50,
    cloudSync: false,
    advancedAnalytics: false,
    pdfReports: false,
    familySharing: false,
    growthPercentiles: false,
    healthPredictions: false
  },
  [SUBSCRIPTION_TIERS.PREMIUM]: {
    maxBabies: Infinity,
    maxPhotos: Infinity,
    cloudSync: true,
    advancedAnalytics: true,
    pdfReports: true,
    familySharing: true,
    growthPercentiles: true,
    healthPredictions: true
  }
}

// Premium features list for marketing
export const PREMIUM_FEATURES = [
  {
    icon: '👶',
    title: 'Multiple Babies',
    description: 'Track unlimited babies in one account'
  },
  {
    icon: '🧠',
    title: 'AI Health Insights',
    description: 'Advanced predictive analytics with health scoring, pattern recognition, and anomaly detection'
  },
  {
    icon: '😴',
    title: 'Smart Sleep Predictions',
    description: 'AI-powered sleep schedule with wake windows, drowsy alerts, and predictive notifications'
  },
  {
    icon: '📈',
    title: 'Advanced Analytics',
    description: 'Smart insights, trend forecasts, correlations, and pattern discovery with professional reports'
  },
  {
    icon: '☁️',
    title: 'Cloud Sync & Backup',
    description: 'Never lose your data, access from any device'
  },
  {
    icon: '📄',
    title: 'PDF & CSV Export',
    description: 'Generate professional reports and export data for pediatricians'
  },
  {
    icon: '👨‍👩‍👧',
    title: 'Family Sharing',
    description: 'Share access with caregivers and family'
  },
  {
    icon: '📸',
    title: 'Unlimited Photos',
    description: 'Store all your precious memories'
  },
  {
    icon: '📏',
    title: 'Growth Percentiles',
    description: 'WHO growth chart comparisons'
  }
]
