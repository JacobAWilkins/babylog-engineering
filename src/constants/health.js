/**
 * Health Tracker Constants
 * Configuration for health tracking features
 */

export const HEALTH_TABS = {
  OVERVIEW: 'overview',
  MEDICATIONS: 'medications',
  SYMPTOMS: 'symptoms',
  ALLERGIES: 'allergies',
  CONDITIONS: 'conditions',
  VACCINES: 'vaccines',
}

export const MEDICATION_FREQUENCIES = {
  ONCE: 'once',
  DAILY: 'daily',
  TWICE_DAILY: 'twice-daily',
  THREE_TIMES: 'three-times',
  EVERY_4_HOURS: 'every-4-hours',
  EVERY_6_HOURS: 'every-6-hours',
  EVERY_8_HOURS: 'every-8-hours',
  AS_NEEDED: 'as-needed',
  WEEKLY: 'weekly',
}

export const SYMPTOM_SEVERITY = {
  MILD: 'mild',
  MODERATE: 'moderate',
  SEVERE: 'severe',
}

export const SYMPTOM_SEVERITY_COLORS = {
  mild: '#4CAF50',    // Green
  moderate: '#FFC107', // Amber
  severe: '#F44336',   // Red
}

export const COMMON_SYMPTOMS = [
  'Fever',
  'Cough',
  'Runny Nose',
  'Sneezing',
  'Vomiting',
  'Diarrhea',
  'Constipation',
  'Rash',
  'Eczema',
  'Jaundice',
  'Excessive Crying',
  'Poor Appetite',
  'Lethargy',
]

export const COMMON_ALLERGIES = [
  'Peanuts',
  'Tree Nuts',
  'Milk',
  'Eggs',
  'Wheat',
  'Soy',
  'Fish',
  'Shellfish',
  'Sesame',
]

export const COMMON_CONDITIONS = [
  'Eczema',
  'Asthma',
  'Food Allergy',
  'Lactose Intolerance',
  'Celiac Disease',
  'Colic',
  'GERD',
  'Reflux',
]

export const ALLERGY_SEVERITY_LEVELS = [
  'Mild',
  'Moderate',
  'Severe',
  'Life-threatening',
]

export const COMMON_VACCINES = [
  'Hepatitis B',
  'Rotavirus',
  'Diphtheria, Tetanus, Pertussis (DTaP)',
  'Haemophilus influenzae type b (Hib)',
  'Pneumococcal (PCV)',
  'Inactivated Poliovirus (IPV)',
  'Influenza (Flu)',
  'Measles, Mumps, Rubella (MMR)',
  'Varicella (Chickenpox)',
  'Hepatitis A',
]
