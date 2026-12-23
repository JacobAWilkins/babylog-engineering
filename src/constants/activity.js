/**
 * Activity Constants
 * Centralized definitions for all activity types and their metadata
 */

export const ACTIVITY_TYPES = {
  FEEDING: 'feeding',
  BREASTFEEDING: 'breastfeeding',
  DIAPER: 'diaper',
  PUMPING: 'pumping',
  SLEEP: 'sleep',
  TEMPERATURE: 'temperature',
  GROWTH: 'growth',
  MOOD: 'mood',
  MEDICATION: 'medication',
  OTHER: 'other',
}

export const ACTIVITY_CONFIG = {
  [ACTIVITY_TYPES.FEEDING]: {
    label: 'Feeding (Bottle)',
    icon: '🍼',
    metricType: 'amount',
    defaultColor: 'primary',
  },
  [ACTIVITY_TYPES.BREASTFEEDING]: {
    label: 'Breastfeeding',
    icon: '🤱',
    metricType: 'duration',
    defaultColor: 'secondary',
  },
  [ACTIVITY_TYPES.DIAPER]: {
    label: 'Diaper Changes',
    icon: '💩',
    metricType: 'count',
    defaultColor: 'secondary',
  },
  [ACTIVITY_TYPES.PUMPING]: {
    label: 'Milk Pumping',
    icon: '💪',
    metricType: 'amount',
    defaultColor: 'accent',
  },
  [ACTIVITY_TYPES.SLEEP]: {
    label: 'Sleep',
    icon: '😴',
    metricType: 'duration',
    defaultColor: 'info',
  },
  [ACTIVITY_TYPES.TEMPERATURE]: {
    label: 'Temperature',
    icon: '🌡️',
    metricType: 'value',
    defaultColor: 'warning',
  },
  [ACTIVITY_TYPES.GROWTH]: {
    label: 'Growth',
    icon: '📏',
    metricType: 'value',
    defaultColor: 'success',
  },
  [ACTIVITY_TYPES.MOOD]: {
    label: 'Mood',
    icon: '😊',
    metricType: 'value',
    defaultColor: 'info',
  },
  [ACTIVITY_TYPES.MEDICATION]: {
    label: 'Medication',
    icon: '💊',
    metricType: 'amount',
    defaultColor: 'warning',
  },
  [ACTIVITY_TYPES.OTHER]: {
    label: 'Other Activities',
    icon: '🎯',
    metricType: 'count',
    defaultColor: 'info',
  },
}

export const DEFAULT_PINNED_ACTIVITIES = [
  ACTIVITY_TYPES.FEEDING,
  ACTIVITY_TYPES.DIAPER,
  ACTIVITY_TYPES.PUMPING,
  ACTIVITY_TYPES.SLEEP,
]

export const DIAPER_TYPES = {
  WET: 'wet',
  DIRTY: 'dirty',
  MIXED: 'mixed',
  DRY: 'dry',
}

export const DIAPER_EMOJIS = {
  [DIAPER_TYPES.WET]: '💧',
  [DIAPER_TYPES.DIRTY]: '💩',
  [DIAPER_TYPES.MIXED]: '🟫',
  [DIAPER_TYPES.DRY]: '🏜️',
}

export const MOOD_LABELS = {
  happy: '😊 Happy',
  sad: '😢 Sad',
  fussy: '😤 Fussy',
  calm: '😌 Calm',
}

export const OTHER_ACTIVITY_TYPES = {
  BATH: 'bath',
  TUMMY_TIME: 'tummy_time',
  PLAYTIME: 'playtime',
  OUTDOOR: 'outdoor',
  TV_SCREEN_TIME: 'tv_screen_time',
  READING: 'reading',
  MUSIC: 'music',
  MASSAGE: 'massage',
  NAIL_CARE: 'nail_care',
  DOCTOR_VISIT: 'doctor_visit',
  VACCINATION: 'vaccination',
  TEETH_BRUSHING: 'teeth_brushing',
}

export const OTHER_ACTIVITY_CONFIG = {
  [OTHER_ACTIVITY_TYPES.BATH]: {
    label: 'Bath Time',
    icon: '🛁',
  },
  [OTHER_ACTIVITY_TYPES.TUMMY_TIME]: {
    label: 'Tummy Time',
    icon: '🤸',
  },
  [OTHER_ACTIVITY_TYPES.PLAYTIME]: {
    label: 'Playtime',
    icon: '🧸',
  },
  [OTHER_ACTIVITY_TYPES.OUTDOOR]: {
    label: 'Outdoor Time',
    icon: '🌳',
  },
  [OTHER_ACTIVITY_TYPES.TV_SCREEN_TIME]: {
    label: 'Screen Time',
    icon: '📺',
  },
  [OTHER_ACTIVITY_TYPES.READING]: {
    label: 'Reading/Story Time',
    icon: '📚',
  },
  [OTHER_ACTIVITY_TYPES.MUSIC]: {
    label: 'Music/Singing',
    icon: '🎵',
  },
  [OTHER_ACTIVITY_TYPES.MASSAGE]: {
    label: 'Baby Massage',
    icon: '💆',
  },
  [OTHER_ACTIVITY_TYPES.NAIL_CARE]: {
    label: 'Nail Trimming',
    icon: '✂️',
  },
  [OTHER_ACTIVITY_TYPES.DOCTOR_VISIT]: {
    label: 'Doctor Visit',
    icon: '👨‍⚕️',
  },
  [OTHER_ACTIVITY_TYPES.VACCINATION]: {
    label: 'Vaccination',
    icon: '💉',
  },
  [OTHER_ACTIVITY_TYPES.TEETH_BRUSHING]: {
    label: 'Teeth Brushing',
    icon: '🪥',
  },
}
