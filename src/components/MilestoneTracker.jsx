import { useState, useMemo } from 'react'
import { MILESTONE_CATEGORIES, CATEGORY_CONFIG, AGE_RANGES, STANDARD_MILESTONES, getMilestonesByAge } from '../constants/milestones'
import { calculateAgeInMonths, getTodayString } from '../utils/dateTime'
import './MilestoneTracker.css'

function MilestoneTracker({ milestoneData = {}, onUpdateMilestones, babyBirthDate, babyName = 'Baby' }) {
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedAgeRange, setSelectedAgeRange] = useState('all')
  const [showAddMilestone, setShowAddMilestone] = useState(false)
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'timeline'

  // Custom milestone form state
  const [customTitle, setCustomTitle] = useState('')
  const [customDescription, setCustomDescription] = useState('')
  const [customCategory, setCustomCategory] = useState(MILESTONE_CATEGORIES.CUSTOM)
  const [customAgeRange, setCustomAgeRange] = useState('0-2')

  const babyAgeMonths = babyBirthDate ? calculateAgeInMonths(babyBirthDate) : 0

  // Merge standard milestones with custom ones
  const allMilestones = useMemo(() => {
    const customMilestones = milestoneData.customMilestones || []
    return [...STANDARD_MILESTONES, ...customMilestones]
  }, [milestoneData.customMilestones])

  // Filter milestones
  const filteredMilestones = useMemo(() => {
    let filtered = allMilestones

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(m => m.category === selectedCategory)
    }

    if (selectedAgeRange !== 'all') {
      filtered = filtered.filter(m => m.ageRange === selectedAgeRange)
    }

    return filtered
  }, [allMilestones, selectedCategory, selectedAgeRange])

  // Calculate statistics
  const stats = useMemo(() => {
    const completed = allMilestones.filter(m =>
      milestoneData.completed?.[m.id]
    ).length

    const relevant = getMilestonesByAge(babyAgeMonths).filter(m =>
      !m.category.includes('custom')
    )

    const completedRelevant = relevant.filter(m =>
      milestoneData.completed?.[m.id]
    ).length

    return {
      total: allMilestones.length,
      completed,
      completionRate: allMilestones.length > 0 ? Math.round((completed / allMilestones.length) * 100) : 0,
      relevantTotal: relevant.length,
      relevantCompleted: completedRelevant,
      relevantRate: relevant.length > 0 ? Math.round((completedRelevant / relevant.length) * 100) : 0
    }
  }, [allMilestones, milestoneData.completed, babyAgeMonths])

  const handleToggleMilestone = (milestoneId) => {
    const completed = { ...(milestoneData.completed || {}) }

    if (completed[milestoneId]) {
      delete completed[milestoneId]
    } else {
      completed[milestoneId] = {
        date: getTodayString(),
        timestamp: Date.now()
      }
    }

    onUpdateMilestones({ ...milestoneData, completed })
  }

  const handleAddNote = (milestoneId, note) => {
    const notes = { ...(milestoneData.notes || {}) }
    notes[milestoneId] = note
    onUpdateMilestones({ ...milestoneData, notes })
  }

  const handleAddCustomMilestone = () => {
    if (!customTitle.trim()) return

    const customMilestones = [...(milestoneData.customMilestones || [])]
    const newMilestone = {
      id: `custom_${Date.now()}`,
      ageRange: customAgeRange,
      category: customCategory,
      title: customTitle,
      description: customDescription,
      expectedMonths: AGE_RANGES.find(r => r.id === customAgeRange)?.minMonths || 0,
      isCustom: true
    }

    customMilestones.push(newMilestone)
    onUpdateMilestones({ ...milestoneData, customMilestones })

    // Reset form
    setCustomTitle('')
    setCustomDescription('')
    setCustomCategory(MILESTONE_CATEGORIES.CUSTOM)
    setCustomAgeRange('0-2')
    setShowAddMilestone(false)
  }

  const handleDeleteCustomMilestone = (milestoneId) => {
    const customMilestones = (milestoneData.customMilestones || []).filter(m => m.id !== milestoneId)
    const completed = { ...(milestoneData.completed || {}) }
    const notes = { ...(milestoneData.notes || {}) }

    delete completed[milestoneId]
    delete notes[milestoneId]

    onUpdateMilestones({ ...milestoneData, customMilestones, completed, notes })
  }

  const getMilestoneStatus = (milestone) => {
    const isCompleted = !!milestoneData.completed?.[milestone.id]
    const isRelevant = babyAgeMonths >= milestone.expectedMonths - 2 &&
      babyAgeMonths <= milestone.expectedMonths + 4
    const isUpcoming = babyAgeMonths < milestone.expectedMonths - 2
    const isDelayed = babyAgeMonths > milestone.expectedMonths + 4 && !isCompleted

    return { isCompleted, isRelevant, isUpcoming, isDelayed }
  }

  return (
    <div className="milestone-tracker">
      {/* Statistics Cards */}
      <div className="milestone-stats">
        <div className="stat-card milestone-stat">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <div className="stat-label">Overall Progress</div>
            <div className="stat-value">{stats.completionRate}%</div>
            <div className="stat-subtext">{stats.completed} of {stats.total} milestones</div>
          </div>
        </div>

        <div className="stat-card milestone-stat">
          <div className="stat-icon">🎯</div>
          <div className="stat-content">
            <div className="stat-label">Age-Appropriate</div>
            <div className="stat-value">{stats.relevantRate}%</div>
            <div className="stat-subtext">{stats.relevantCompleted} of {stats.relevantTotal} reached</div>
          </div>
        </div>

        <div className="stat-card milestone-stat">
          <div className="stat-icon">👶</div>
          <div className="stat-content">
            <div className="stat-label">Baby's Age</div>
            <div className="stat-value">{babyAgeMonths}m</div>
            <div className="stat-subtext">{Math.floor(babyAgeMonths / 12)}y {babyAgeMonths % 12}mo</div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="milestone-controls">
        <div className="control-group">
          <label>View Mode</label>
          <div className="view-mode-selector">
            <button
              className={viewMode === 'grid' ? 'active' : ''}
              onClick={() => setViewMode('grid')}
            >
              📋 Grid
            </button>
            <button
              className={viewMode === 'timeline' ? 'active' : ''}
              onClick={() => setViewMode('timeline')}
            >
              📅 Timeline
            </button>
          </div>
        </div>

        <div className="control-group">
          <label>Category</label>
          <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
              <option key={key} value={key}>
                {config.icon} {config.label}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label>Age Range</label>
          <select value={selectedAgeRange} onChange={(e) => setSelectedAgeRange(e.target.value)}>
            <option value="all">All Ages</option>
            {AGE_RANGES.map(range => (
              <option key={range.id} value={range.id}>{range.label}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary" onClick={() => setShowAddMilestone(!showAddMilestone)}>
          {showAddMilestone ? '✕ Cancel' : '+ Add Custom Milestone'}
        </button>
      </div>

      {/* Add Custom Milestone Form */}
      {showAddMilestone && (
        <div className="add-milestone-form">
          <h3>Add Custom Milestone</h3>
          <div className="form-grid">
            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., First tooth"
              />
            </div>

            <div className="form-group">
              <label>Category</label>
              <select value={customCategory} onChange={(e) => setCustomCategory(e.target.value)}>
                {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
                  <option key={key} value={key}>
                    {config.icon} {config.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Age Range</label>
              <select value={customAgeRange} onChange={(e) => setCustomAgeRange(e.target.value)}>
                {AGE_RANGES.map(range => (
                  <option key={range.id} value={range.id}>{range.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group full-width">
              <label>Description</label>
              <textarea
                value={customDescription}
                onChange={(e) => setCustomDescription(e.target.value)}
                placeholder="Add details about this milestone..."
                rows="3"
              />
            </div>
          </div>

          <div className="form-actions">
            <button className="btn btn-secondary" onClick={() => setShowAddMilestone(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleAddCustomMilestone}>
              Add Milestone
            </button>
          </div>
        </div>
      )}

      {/* Milestones Display */}
      {viewMode === 'grid' ? (
        <div className="milestones-grid">
          {filteredMilestones.map(milestone => {
            const { isCompleted, isRelevant, isUpcoming, isDelayed } = getMilestoneStatus(milestone)
            const config = CATEGORY_CONFIG[milestone.category]
            const completedData = milestoneData.completed?.[milestone.id]
            const note = milestoneData.notes?.[milestone.id]

            return (
              <div
                key={milestone.id}
                className={`milestone-card ${isCompleted ? 'completed' : ''} ${isRelevant ? 'relevant' : ''} ${isUpcoming ? 'upcoming' : ''} ${isDelayed ? 'delayed' : ''}`}
                style={{ '--category-color': config.color }}
              >
                <div className="milestone-header">
                  <div className="milestone-category">
                    <span className="category-icon">{config.icon}</span>
                    <span className="category-label">{config.label}</span>
                  </div>
                  <div className="milestone-actions">
                    <button
                      className={`btn-complete ${isCompleted ? 'completed' : ''}`}
                      onClick={() => handleToggleMilestone(milestone.id)}
                      title={isCompleted ? 'Mark as incomplete' : 'Mark as complete'}
                    >
                      {isCompleted ? '✓' : '○'}
                    </button>
                    {milestone.isCustom && (
                      <button
                        className="btn-delete"
                        onClick={() => handleDeleteCustomMilestone(milestone.id)}
                        title="Delete custom milestone"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>

                <h4 className="milestone-title">{milestone.title}</h4>
                <p className="milestone-description">{milestone.description}</p>

                <div className="milestone-meta">
                  <span className="milestone-age">
                    {AGE_RANGES.find(r => r.id === milestone.ageRange)?.label}
                  </span>
                  {isCompleted && completedData && (
                    <span className="milestone-completed-date">
                      ✓ {new Date(completedData.date).toLocaleDateString()}
                    </span>
                  )}
                </div>

                {isCompleted && (
                  <div className="milestone-note-section">
                    <textarea
                      className="milestone-note-input"
                      placeholder="Add a note or memory..."
                      value={note || ''}
                      onChange={(e) => handleAddNote(milestone.id, e.target.value)}
                      rows="2"
                    />
                  </div>
                )}

                {isDelayed && !isCompleted && (
                  <div className="milestone-warning">
                    ⚠️ Consider discussing with pediatrician
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="milestones-timeline">
          {AGE_RANGES.map(range => {
            const rangeMilestones = filteredMilestones.filter(m => m.ageRange === range.id)
            if (rangeMilestones.length === 0) return null

            const isCurrentRange = babyAgeMonths >= range.minMonths && babyAgeMonths <= range.maxMonths

            return (
              <div key={range.id} className={`timeline-section ${isCurrentRange ? 'current' : ''}`}>
                <div className="timeline-header">
                  <h3>{range.label}</h3>
                  {isCurrentRange && <span className="current-badge">Current Age</span>}
                </div>

                <div className="timeline-milestones">
                  {rangeMilestones.map(milestone => {
                    const { isCompleted } = getMilestoneStatus(milestone)
                    const config = CATEGORY_CONFIG[milestone.category]

                    return (
                      <div key={milestone.id} className={`timeline-item ${isCompleted ? 'completed' : ''}`}>
                        <div className="timeline-marker" style={{ backgroundColor: config.color }}>
                          {isCompleted ? '✓' : config.icon}
                        </div>
                        <div className="timeline-content">
                          <div className="timeline-title">
                            {milestone.title}
                            {milestone.isCustom && <span className="custom-badge">Custom</span>}
                          </div>
                          <div className="timeline-description">{milestone.description}</div>
                          {isCompleted && milestoneData.completed?.[milestone.id] && (
                            <div className="timeline-completed">
                              Achieved on {new Date(milestoneData.completed[milestone.id].date).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                        <button
                          className="timeline-complete-btn"
                          onClick={() => handleToggleMilestone(milestone.id)}
                        >
                          {isCompleted ? 'Undo' : 'Complete'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {filteredMilestones.length === 0 && (
        <div className="no-milestones">
          <div className="no-milestones-icon">🎯</div>
          <h3>No milestones found</h3>
          <p>Try adjusting your filters or add a custom milestone</p>
        </div>
      )}
    </div>
  )
}

export default MilestoneTracker
