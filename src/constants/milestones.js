// Milestone Categories
export const MILESTONE_CATEGORIES = {
  PHYSICAL: 'physical',
  COGNITIVE: 'cognitive',
  SOCIAL: 'social',
  LANGUAGE: 'language',
  CUSTOM: 'custom'
}

export const CATEGORY_CONFIG = {
  [MILESTONE_CATEGORIES.PHYSICAL]: {
    label: 'Physical',
    icon: '🏃',
    color: '#6366f1',
    description: 'Motor skills and physical development'
  },
  [MILESTONE_CATEGORIES.COGNITIVE]: {
    label: 'Cognitive',
    icon: '🧠',
    color: '#ec4899',
    description: 'Learning, thinking, and problem-solving'
  },
  [MILESTONE_CATEGORIES.SOCIAL]: {
    label: 'Social & Emotional',
    icon: '💝',
    color: '#06b6d4',
    description: 'Social interaction and emotional development'
  },
  [MILESTONE_CATEGORIES.LANGUAGE]: {
    label: 'Language',
    icon: '💬',
    color: '#10b981',
    description: 'Communication and language skills'
  },
  [MILESTONE_CATEGORIES.CUSTOM]: {
    label: 'Custom',
    icon: '⭐',
    color: '#f59e0b',
    description: 'Your personalized milestones'
  }
}

// Age ranges in months
export const AGE_RANGES = [
  { id: '0-2', label: '0-2 months', minMonths: 0, maxMonths: 2 },
  { id: '2-4', label: '2-4 months', minMonths: 2, maxMonths: 4 },
  { id: '4-6', label: '4-6 months', minMonths: 4, maxMonths: 6 },
  { id: '6-9', label: '6-9 months', minMonths: 6, maxMonths: 9 },
  { id: '9-12', label: '9-12 months', minMonths: 9, maxMonths: 12 },
  { id: '12-18', label: '12-18 months', minMonths: 12, maxMonths: 18 },
  { id: '18-24', label: '18-24 months', minMonths: 18, maxMonths: 24 },
  { id: '24-36', label: '24-36 months', minMonths: 24, maxMonths: 36 }
]

// Standard developmental milestones by age range
export const STANDARD_MILESTONES = [
  // 0-2 months
  { id: 'm1', ageRange: '0-2', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Lifts head briefly', description: 'Can lift head briefly when on tummy', expectedMonths: 1 },
  { id: 'm2', ageRange: '0-2', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Brings hands to mouth', description: 'Moves hands to mouth area', expectedMonths: 2 },
  { id: 'm3', ageRange: '0-2', category: MILESTONE_CATEGORIES.SOCIAL, title: 'Begins to smile', description: 'Shows social smile at people', expectedMonths: 2 },
  { id: 'm4', ageRange: '0-2', category: MILESTONE_CATEGORIES.COGNITIVE, title: 'Follows objects with eyes', description: 'Tracks moving objects with eyes', expectedMonths: 2 },
  { id: 'm5', ageRange: '0-2', category: MILESTONE_CATEGORIES.LANGUAGE, title: 'Coos and makes sounds', description: 'Makes cooing and gurgling sounds', expectedMonths: 2 },

  // 2-4 months
  { id: 'm6', ageRange: '2-4', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Holds head steady', description: 'Holds head steady when held upright', expectedMonths: 3 },
  { id: 'm7', ageRange: '2-4', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Pushes up on arms', description: 'Pushes up when lying on tummy', expectedMonths: 3 },
  { id: 'm8', ageRange: '2-4', category: MILESTONE_CATEGORIES.SOCIAL, title: 'Smiles spontaneously', description: 'Smiles spontaneously at people', expectedMonths: 3 },
  { id: 'm9', ageRange: '2-4', category: MILESTONE_CATEGORIES.COGNITIVE, title: 'Reaches for toys', description: 'Reaches for and grasps toys', expectedMonths: 4 },
  { id: 'm10', ageRange: '2-4', category: MILESTONE_CATEGORIES.LANGUAGE, title: 'Babbles', description: 'Begins to babble and copy sounds', expectedMonths: 4 },

  // 4-6 months
  { id: 'm11', ageRange: '4-6', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Rolls over', description: 'Rolls from tummy to back and back to tummy', expectedMonths: 5 },
  { id: 'm12', ageRange: '4-6', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Sits with support', description: 'Sits with support or props', expectedMonths: 5 },
  { id: 'm13', ageRange: '4-6', category: MILESTONE_CATEGORIES.COGNITIVE, title: 'Explores with hands and mouth', description: 'Uses hands and mouth to explore objects', expectedMonths: 5 },
  { id: 'm14', ageRange: '4-6', category: MILESTONE_CATEGORIES.SOCIAL, title: 'Recognizes familiar faces', description: 'Knows familiar faces and strangers', expectedMonths: 6 },
  { id: 'm15', ageRange: '4-6', category: MILESTONE_CATEGORIES.LANGUAGE, title: 'Responds to name', description: 'Responds to own name', expectedMonths: 6 },

  // 6-9 months
  { id: 'm16', ageRange: '6-9', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Sits without support', description: 'Sits without support', expectedMonths: 7 },
  { id: 'm17', ageRange: '6-9', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Crawls', description: 'Begins to crawl', expectedMonths: 8 },
  { id: 'm18', ageRange: '6-9', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Pulls to stand', description: 'Pulls self to standing position', expectedMonths: 9 },
  { id: 'm19', ageRange: '6-9', category: MILESTONE_CATEGORIES.COGNITIVE, title: 'Plays peek-a-boo', description: 'Enjoys playing peek-a-boo', expectedMonths: 7 },
  { id: 'm20', ageRange: '6-9', category: MILESTONE_CATEGORIES.LANGUAGE, title: 'Says "mama" and "dada"', description: 'Uses simple words like "mama" and "dada"', expectedMonths: 8 },

  // 9-12 months
  { id: 'm21', ageRange: '9-12', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Stands alone', description: 'Stands alone without support', expectedMonths: 11 },
  { id: 'm22', ageRange: '9-12', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Takes first steps', description: 'Takes a few steps without support', expectedMonths: 12 },
  { id: 'm23', ageRange: '9-12', category: MILESTONE_CATEGORIES.COGNITIVE, title: 'Uses objects correctly', description: 'Uses objects correctly (drinks from cup)', expectedMonths: 10 },
  { id: 'm24', ageRange: '9-12', category: MILESTONE_CATEGORIES.SOCIAL, title: 'Shows separation anxiety', description: 'May be clingy with familiar adults', expectedMonths: 9 },
  { id: 'm25', ageRange: '9-12', category: MILESTONE_CATEGORIES.LANGUAGE, title: 'Says simple words', description: 'Says several simple words', expectedMonths: 12 },

  // 12-18 months
  { id: 'm26', ageRange: '12-18', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Walks well', description: 'Walks well without falling', expectedMonths: 14 },
  { id: 'm27', ageRange: '12-18', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Runs', description: 'Begins to run', expectedMonths: 16 },
  { id: 'm28', ageRange: '12-18', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Climbs stairs', description: 'Walks up stairs with help', expectedMonths: 17 },
  { id: 'm29', ageRange: '12-18', category: MILESTONE_CATEGORIES.COGNITIVE, title: 'Points to objects', description: 'Points to things when asked', expectedMonths: 14 },
  { id: 'm30', ageRange: '12-18', category: MILESTONE_CATEGORIES.LANGUAGE, title: 'Says 10-20 words', description: 'Uses 10-20 words regularly', expectedMonths: 18 },

  // 18-24 months
  { id: 'm31', ageRange: '18-24', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Kicks a ball', description: 'Kicks ball forward', expectedMonths: 20 },
  { id: 'm32', ageRange: '18-24', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Throws overhand', description: 'Throws ball overhand', expectedMonths: 22 },
  { id: 'm33', ageRange: '18-24', category: MILESTONE_CATEGORIES.COGNITIVE, title: 'Sorts shapes', description: 'Sorts shapes and colors', expectedMonths: 22 },
  { id: 'm34', ageRange: '18-24', category: MILESTONE_CATEGORIES.SOCIAL, title: 'Plays alongside others', description: 'Plays alongside other children', expectedMonths: 20 },
  { id: 'm35', ageRange: '18-24', category: MILESTONE_CATEGORIES.LANGUAGE, title: 'Two-word phrases', description: 'Uses two-word phrases', expectedMonths: 22 },

  // 24-36 months
  { id: 'm36', ageRange: '24-36', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Jumps with both feet', description: 'Jumps in place with both feet', expectedMonths: 28 },
  { id: 'm37', ageRange: '24-36', category: MILESTONE_CATEGORIES.PHYSICAL, title: 'Pedals tricycle', description: 'Pedals a tricycle', expectedMonths: 30 },
  { id: 'm38', ageRange: '24-36', category: MILESTONE_CATEGORIES.COGNITIVE, title: 'Understands concepts', description: 'Understands "same" and "different"', expectedMonths: 30 },
  { id: 'm39', ageRange: '24-36', category: MILESTONE_CATEGORIES.SOCIAL, title: 'Takes turns', description: 'Takes turns in games', expectedMonths: 32 },
  { id: 'm40', ageRange: '24-36', category: MILESTONE_CATEGORIES.LANGUAGE, title: 'Speaks in sentences', description: 'Uses 3-4 word sentences', expectedMonths: 30 }
]

export const getMilestonesByAge = (ageInMonths) => {
  return STANDARD_MILESTONES.filter(milestone => {
    const range = AGE_RANGES.find(r => r.id === milestone.ageRange)
    return range && ageInMonths >= range.minMonths && ageInMonths <= range.maxMonths
  })
}

export const getMilestonesByCategory = (category) => {
  return STANDARD_MILESTONES.filter(m => m.category === category)
}
