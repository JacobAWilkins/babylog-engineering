/**
 * BabySelector Component
 * 
 * Dropdown selector for switching between multiple babies
 * Includes add baby functionality
 * 
 * Features:
 * - Clean dropdown UI with baby name and age
 * - Add new baby button
 * - Smooth transitions
 * - Responsive design
 */

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import './BabySelector.css'

/**
 * Calculate baby's age from birth date
 * @param {string} birthDate - Birth date in YYYY-MM-DD format
 * @returns {string} Age string (e.g., "3 months", "1 year 2 months")
 */
const calculateAge = (birthDate) => {
  if (!birthDate) return ''

  const birth = new Date(birthDate)
  const today = new Date()

  let years = today.getFullYear() - birth.getFullYear()
  let months = today.getMonth() - birth.getMonth()
  const days = today.getDate() - birth.getDate()

  if (days < 0) {
    months--
  }

  if (months < 0) {
    years--
    months += 12
  }

  if (years === 0 && months === 0) {
    const daysDiff = Math.floor((today - birth) / (1000 * 60 * 60 * 24))
    return daysDiff === 1 ? '1 day' : `${daysDiff} days`
  }

  if (years === 0) {
    return months === 1 ? '1 month' : `${months} months`
  }

  if (months === 0) {
    return years === 1 ? '1 year' : `${years} years`
  }

  return `${years}y ${months}m`
}

/**
 * @param {Array} babies - Array of baby objects
 * @param {string} activeBabyId - ID of currently active baby
 * @param {Function} onSelectBaby - Callback when baby is selected
 * @param {Function} onAddBaby - Callback to add new baby
 */
export default function BabySelector({ babies, activeBabyId, onSelectBaby, onAddBaby }) {
  const [isOpen, setIsOpen] = useState(false)
  const [dropdownStyle, setDropdownStyle] = useState({})
  const triggerRef = useRef(null)

  useEffect(() => {
    if (isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setDropdownStyle({
        top: `${rect.bottom + 8}px`,
        left: `${rect.left}px`,
      })
    }
  }, [isOpen])

  if (!babies || babies.length === 0) {
    return null
  }

  const activeBaby = babies.find(b => b.id === activeBabyId) || babies[0]

  const handleSelect = (babyId) => {
    onSelectBaby(babyId)
    setIsOpen(false)
  }

  const handleAddBaby = () => {
    setIsOpen(false)
    onAddBaby()
  }

  return (
    <div className="baby-selector">
      <button
        ref={triggerRef}
        className="baby-selector-trigger"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Select baby"
      >
        <div className="baby-selector-current">
          <span className="baby-avatar">
            {activeBaby.photoUrl ? (
              <img src={activeBaby.photoUrl} alt={activeBaby.name} className="baby-avatar-img" />
            ) : (
              activeBaby.name?.[0]?.toUpperCase() || '👶'
            )}
          </span>
          <div className="baby-info">
            <span className="baby-name">{activeBaby.name || 'Unnamed Baby'}</span>
            {activeBaby.birthDate && (
              <span className="baby-age">{calculateAge(activeBaby.birthDate)}</span>
            )}
          </div>
        </div>
        <span className={`dropdown-arrow ${isOpen ? 'open' : ''}`}>▼</span>
      </button>

      {isOpen && createPortal(
        <>
          <div className="baby-selector-overlay" onClick={() => setIsOpen(false)} />
          <div className="baby-selector-dropdown" style={dropdownStyle}>
            <div className="baby-selector-header">
              <span>Select Baby</span>
              {babies.length > 1 && (
                <span className="baby-count">{babies.length} babies</span>
              )}
            </div>

            <div className="baby-selector-list">
              {babies.map((baby) => (
                <button
                  key={baby.id}
                  className={`baby-selector-item ${baby.id === activeBabyId ? 'active' : ''}`}
                  onClick={() => handleSelect(baby.id)}
                >
                  <span className="baby-avatar">
                    {baby.photoUrl ? (
                      <img src={baby.photoUrl} alt={baby.name} className="baby-avatar-img" />
                    ) : (
                      baby.name?.[0]?.toUpperCase() || '👶'
                    )}
                  </span>
                  <div className="baby-info">
                    <span className="baby-name">{baby.name || 'Unnamed Baby'}</span>
                    {baby.birthDate && (
                      <span className="baby-age">{calculateAge(baby.birthDate)}</span>
                    )}
                  </div>
                  {baby.id === activeBabyId && (
                    <span className="active-indicator">✓</span>
                  )}
                </button>
              ))}
            </div>

            <button className="add-baby-btn" onClick={handleAddBaby}>
              <span className="add-icon">+</span>
              Add Another Baby
            </button>
          </div>
        </>,
        document.body
      )}
    </div>
  )
}
