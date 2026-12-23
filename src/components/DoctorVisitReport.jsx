/**
 * Doctor Visit Report Component
 * 
 * Professional medical report for pediatrician visits including:
 * - Growth measurements and percentiles
 * - Vaccination history
 * - Medications and allergies
 * - Recent symptoms and health concerns
 * - Feeding, sleep, and activity patterns
 * - Developmental milestones
 */

import { useState, useEffect } from 'react'
import { generateDoctorVisitPDF, downloadDoctorVisitPDF, shareDoctorVisitPDF } from '../utils/doctorReportGenerator'
import { getTodayString } from '../utils/dateTime'
import './DoctorVisitReport.css'

function DoctorVisitReport({
  activities,
  healthData,
  milestoneData,
  babyName,
  babyBirthDate,
  babyGender,
  onClose,
  volumeUnit = 'oz',
  weightUnit = 'lbs'
}) {
  const [reportPeriod, setReportPeriod] = useState('last30days')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')
  const [useCustomRange, setUseCustomRange] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedSections, setSelectedSections] = useState({
    growth: true,
    vaccines: true,
    medications: true,
    allergies: true,
    conditions: true,
    symptoms: true,
    feeding: true,
    sleep: true,
    milestones: true,
    concerns: true
  })
  const [additionalNotes, setAdditionalNotes] = useState('')
  const [visitDate, setVisitDate] = useState(getTodayString())

  const reportPeriods = {
    last7days: { label: 'Last 7 Days', days: 7 },
    last14days: { label: 'Last 14 Days', days: 14 },
    last30days: { label: 'Last 30 Days', days: 30 },
    last60days: { label: 'Last 2 Months', days: 60 },
    last90days: { label: 'Last 3 Months', days: 90 },
    custom: { label: 'Custom Range', days: null }
  }

  const getDateRange = () => {
    if (useCustomRange || reportPeriod === 'custom') {
      if (!customStartDate || !customEndDate) {
        alert('Please select both start and end dates')
        return null
      }
      return { startDate: customStartDate, endDate: customEndDate }
    }

    const period = reportPeriods[reportPeriod]
    const endDate = getTodayString()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - period.days)
    return {
      startDate: startDate.toISOString().split('T')[0],
      endDate
    }
  }

  const handleToggleSection = (section) => {
    setSelectedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }))
  }

  const handleSelectAll = () => {
    const allSelected = Object.values(selectedSections).every(v => v)
    const newState = {}
    Object.keys(selectedSections).forEach(key => {
      newState[key] = !allSelected
    })
    setSelectedSections(newState)
  }

  const handleGenerate = async (action = 'download') => {
    const dateRange = getDateRange()
    if (!dateRange) return

    setIsGenerating(true)
    try {
      const reportData = {
        babyName,
        babyBirthDate,
        babyGender,
        visitDate,
        dateRange,
        activities,
        healthData,
        milestoneData,
        selectedSections,
        additionalNotes,
        volumeUnit,
        weightUnit
      }

      const pdf = generateDoctorVisitPDF(reportData)

      if (action === 'download') {
        downloadDoctorVisitPDF(pdf, babyName, visitDate)
        onClose()
      } else if (action === 'share') {
        const result = await shareDoctorVisitPDF(pdf, babyName, visitDate)
        if (result.success) {
          onClose()
        } else if (result.message !== 'Share cancelled') {
          alert(result.message)
        }
      } else if (action === 'print') {
        window.open(pdf.output('bloburl'), '_blank')
      }
    } catch (error) {
      alert(`Error generating report: ${error.message}`)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="doctor-report-overlay" onClick={onClose}>
      <div className="doctor-report-modal" onClick={(e) => e.stopPropagation()}>
        <div className="doctor-report-header">
          <div className="header-content">
            <h2>🏥 Doctor Visit Report</h2>
            <p>Generate a comprehensive medical report for your pediatrician</p>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="doctor-report-body">
          {/* Visit Information */}
          <div className="report-section">
            <h3>Visit Information</h3>
            <div className="form-group">
              <label>Visit Date</label>
              <input
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="date-input"
              />
            </div>
          </div>

          {/* Reporting Period */}
          <div className="report-section">
            <h3>Data Collection Period</h3>
            <p className="section-description">Select the time period for activity and health data</p>

            <div className="period-buttons">
              {Object.entries(reportPeriods).map(([key, period]) => (
                <button
                  key={key}
                  className={`period-btn ${reportPeriod === key && !useCustomRange ? 'active' : ''}`}
                  onClick={() => {
                    setReportPeriod(key)
                    setUseCustomRange(key === 'custom')
                  }}
                >
                  {period.label}
                </button>
              ))}
            </div>

            {(useCustomRange || reportPeriod === 'custom') && (
              <div className="custom-date-range">
                <div className="date-input-group">
                  <label>Start Date</label>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="date-input"
                  />
                </div>
                <div className="date-input-group">
                  <label>End Date</label>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="date-input"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Report Sections */}
          <div className="report-section">
            <div className="section-header-with-action">
              <h3>Include in Report</h3>
              <button
                className="select-all-btn"
                onClick={handleSelectAll}
              >
                {Object.values(selectedSections).every(v => v) ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            <p className="section-description">Choose which sections to include</p>

            <div className="sections-grid">
              <label className="section-checkbox">
                <input
                  type="checkbox"
                  checked={selectedSections.growth}
                  onChange={() => handleToggleSection('growth')}
                />
                <span className="checkbox-content">
                  <span className="checkbox-icon">📏</span>
                  <span className="checkbox-label">
                    <strong>Growth & Development</strong>
                    <small>Weight, length, head circumference, percentiles</small>
                  </span>
                </span>
              </label>

              <label className="section-checkbox">
                <input
                  type="checkbox"
                  checked={selectedSections.vaccines}
                  onChange={() => handleToggleSection('vaccines')}
                />
                <span className="checkbox-content">
                  <span className="checkbox-icon">💉</span>
                  <span className="checkbox-label">
                    <strong>Vaccination History</strong>
                    <small>Completed and upcoming vaccinations</small>
                  </span>
                </span>
              </label>

              <label className="section-checkbox">
                <input
                  type="checkbox"
                  checked={selectedSections.medications}
                  onChange={() => handleToggleSection('medications')}
                />
                <span className="checkbox-content">
                  <span className="checkbox-icon">💊</span>
                  <span className="checkbox-label">
                    <strong>Current Medications</strong>
                    <small>Active prescriptions and dosages</small>
                  </span>
                </span>
              </label>

              <label className="section-checkbox">
                <input
                  type="checkbox"
                  checked={selectedSections.allergies}
                  onChange={() => handleToggleSection('allergies')}
                />
                <span className="checkbox-content">
                  <span className="checkbox-icon">⚠️</span>
                  <span className="checkbox-label">
                    <strong>Allergies & Reactions</strong>
                    <small>Known allergies and adverse reactions</small>
                  </span>
                </span>
              </label>

              <label className="section-checkbox">
                <input
                  type="checkbox"
                  checked={selectedSections.conditions}
                  onChange={() => handleToggleSection('conditions')}
                />
                <span className="checkbox-content">
                  <span className="checkbox-icon">🏥</span>
                  <span className="checkbox-label">
                    <strong>Medical Conditions</strong>
                    <small>Diagnosed conditions and ongoing care</small>
                  </span>
                </span>
              </label>

              <label className="section-checkbox">
                <input
                  type="checkbox"
                  checked={selectedSections.symptoms}
                  onChange={() => handleToggleSection('symptoms')}
                />
                <span className="checkbox-content">
                  <span className="checkbox-icon">🌡️</span>
                  <span className="checkbox-label">
                    <strong>Recent Symptoms</strong>
                    <small>Symptoms and health concerns</small>
                  </span>
                </span>
              </label>

              <label className="section-checkbox">
                <input
                  type="checkbox"
                  checked={selectedSections.feeding}
                  onChange={() => handleToggleSection('feeding')}
                />
                <span className="checkbox-content">
                  <span className="checkbox-icon">🍼</span>
                  <span className="checkbox-label">
                    <strong>Feeding Patterns</strong>
                    <small>Feeding frequency, amounts, and trends</small>
                  </span>
                </span>
              </label>

              <label className="section-checkbox">
                <input
                  type="checkbox"
                  checked={selectedSections.sleep}
                  onChange={() => handleToggleSection('sleep')}
                />
                <span className="checkbox-content">
                  <span className="checkbox-icon">😴</span>
                  <span className="checkbox-label">
                    <strong>Sleep Patterns</strong>
                    <small>Sleep duration, schedule, and quality</small>
                  </span>
                </span>
              </label>

              <label className="section-checkbox">
                <input
                  type="checkbox"
                  checked={selectedSections.milestones}
                  onChange={() => handleToggleSection('milestones')}
                />
                <span className="checkbox-content">
                  <span className="checkbox-icon">🎯</span>
                  <span className="checkbox-label">
                    <strong>Developmental Milestones</strong>
                    <small>Achieved milestones and progress</small>
                  </span>
                </span>
              </label>

              <label className="section-checkbox">
                <input
                  type="checkbox"
                  checked={selectedSections.concerns}
                  onChange={() => handleToggleSection('concerns')}
                />
                <span className="checkbox-content">
                  <span className="checkbox-icon">📝</span>
                  <span className="checkbox-label">
                    <strong>Questions & Concerns</strong>
                    <small>Additional notes for discussion</small>
                  </span>
                </span>
              </label>
            </div>
          </div>

          {/* Additional Notes */}
          {selectedSections.concerns && (
            <div className="report-section">
              <h3>Questions & Concerns for Doctor</h3>
              <p className="section-description">Add any questions or concerns you'd like to discuss</p>
              <textarea
                className="notes-textarea"
                placeholder="Examples:
• Questions about developmental progress
• Concerns about feeding or sleep patterns
• Observations about behavior or health
• Topics for discussion during the visit"
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                rows={6}
              />
            </div>
          )}
        </div>

        <div className="doctor-report-footer">
          <div className="footer-actions">
            <button
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isGenerating}
            >
              Cancel
            </button>
            <div className="primary-actions">
              <button
                className="btn btn-outline"
                onClick={() => handleGenerate('print')}
                disabled={isGenerating}
                aria-label="Print report"
              >
                🖨️ Print
              </button>
              <button
                className="btn btn-outline"
                onClick={() => handleGenerate('share')}
                disabled={isGenerating}
                aria-label="Share report"
              >
                📤 Share
              </button>
              <button
                className="btn btn-primary"
                onClick={() => handleGenerate('download')}
                disabled={isGenerating}
                aria-label="Download report as PDF"
              >
                {isGenerating ? '⏳ Generating...' : '⬇️ Download PDF'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DoctorVisitReport
