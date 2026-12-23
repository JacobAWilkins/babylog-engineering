/**
 * LegalModal Component
 * 
 * Modal for displaying Privacy Policy and Terms of Service
 * Allows users to view and accept legal documents
 */

import { useState } from 'react'
import PrivacyPolicy from './PrivacyPolicy'
import TermsOfService from './TermsOfService'
import './LegalModal.css'

export default function LegalModal({ isOpen, onClose, onAccept, type = 'privacy' }) {
  const [accepted, setAccepted] = useState(false)

  const handleAccept = () => {
    if (accepted) {
      onAccept()
      setAccepted(false)
    }
  }

  if (!isOpen) return null

  const title = type === 'privacy' ? 'Privacy Policy' : 'Terms of Service'
  const content = type === 'privacy' ? <PrivacyPolicy /> : <TermsOfService />

  return (
    <>
      <div className="legal-modal-overlay" onClick={onClose} />
      <div className="legal-modal">
        <div className="legal-modal-header">
          <h2>{title}</h2>
          <button className="legal-modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="legal-modal-content">
          {content}
        </div>

        <div className="legal-modal-footer">
          <label className="legal-checkbox">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
            />
            <span>I accept the {type === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}</span>
          </label>

          <div className="legal-modal-actions">
            <button className="btn-cancel" onClick={onClose}>
              Close
            </button>
            <button
              className="btn-accept"
              onClick={handleAccept}
              disabled={!accepted}
            >
              Accept
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
