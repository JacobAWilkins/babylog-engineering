import { useState } from 'react'
import { HEALTH_TABS, MEDICATION_FREQUENCIES, SYMPTOM_SEVERITY, SYMPTOM_SEVERITY_COLORS } from '../constants/health'
import { generateMedicalReportPDF, downloadMedicalReportPDF, shareMedicalReportPDF } from '../utils/reportGenerator'
import { getTodayString } from '../utils/dateTime'
import DoctorVisitReport from './DoctorVisitReport'
import './HealthTracker.css'

function HealthTracker({ healthData, onUpdateHealth, activities = [], babyName = 'Baby', babyBirthDate, babyGender, milestoneData = [], volumeUnit = 'oz', weightUnit = 'lbs', isPremium = false, onUpgrade }) {
  const [showModal, setShowModal] = useState(false)
  const [showDoctorReport, setShowDoctorReport] = useState(false)
  const [activeTab, setActiveTab] = useState(HEALTH_TABS.OVERVIEW)
  const [editingIndex, setEditingIndex] = useState(null)
  const [isGeneratingReport, setIsGeneratingReport] = useState(false)

  // Form states
  const [medicationName, setMedicationName] = useState('')
  const [medicationDosage, setMedicationDosage] = useState('')
  const [medicationFrequency, setMedicationFrequency] = useState(MEDICATION_FREQUENCIES.DAILY)
  const [medicationStartDate, setMedicationStartDate] = useState('')

  const [symptom, setSymptom] = useState('')
  const [symptomSeverity, setSymptomSeverity] = useState(SYMPTOM_SEVERITY.MILD)
  const [symptomDate, setSymptomDate] = useState(getTodayString())

  const [allergy, setAllergy] = useState('')
  const [allergyReaction, setAllergyReaction] = useState('')

  const [condition, setCondition] = useState('')
  const [conditionDiagnosed, setConditionDiagnosed] = useState('')

  const [vaccineName, setVaccineName] = useState('')
  const [vaccineGivenDate, setVaccineGivenDate] = useState(getTodayString())
  const [vaccineNextDueDate, setVaccineNextDueDate] = useState('')

  const handleAddMedication = () => {
    if (medicationName.trim()) {
      const updatedMeds = [...(healthData.medications || [])]
      if (editingIndex !== null) {
        updatedMeds[editingIndex] = {
          id: updatedMeds[editingIndex].id || `med_${Date.now()}`,
          name: medicationName,
          dosage: medicationDosage,
          frequency: medicationFrequency,
          startDate: medicationStartDate,
        }
        setEditingIndex(null)
      } else {
        updatedMeds.push({
          id: `med_${Date.now()}`,
          name: medicationName,
          dosage: medicationDosage,
          frequency: medicationFrequency,
          startDate: medicationStartDate,
        })
      }
      onUpdateHealth({ ...healthData, medications: updatedMeds })
      setMedicationName('')
      setMedicationDosage('')
      setMedicationFrequency(MEDICATION_FREQUENCIES.DAILY)
      setMedicationStartDate('')
      setShowModal(false)
    }
  }

  const handleRemoveMedication = (index) => {
    const updatedMeds = healthData.medications.filter((_, i) => i !== index)
    onUpdateHealth({ ...healthData, medications: updatedMeds })
  }

  const handleAddSymptom = () => {
    if (symptom.trim()) {
      const updatedSymptoms = [...(healthData.symptoms || [])]
      if (editingIndex !== null) {
        updatedSymptoms[editingIndex] = {
          name: symptom,
          severity: symptomSeverity,
          date: symptomDate,
        }
        setEditingIndex(null)
      } else {
        updatedSymptoms.push({
          name: symptom,
          severity: symptomSeverity,
          date: symptomDate,
        })
      }
      onUpdateHealth({ ...healthData, symptoms: updatedSymptoms })
      setSymptom('')
      setSymptomSeverity(SYMPTOM_SEVERITY.MILD)
      setSymptomDate(getTodayString())
      setShowModal(false)
    }
  }

  const handleRemoveSymptom = (index) => {
    const updatedSymptoms = healthData.symptoms.filter((_, i) => i !== index)
    onUpdateHealth({ ...healthData, symptoms: updatedSymptoms })
  }

  const handleAddAllergy = () => {
    if (allergy.trim()) {
      const updatedAllergies = [...(healthData.allergies || [])]
      if (editingIndex !== null) {
        updatedAllergies[editingIndex] = {
          name: allergy,
          reaction: allergyReaction,
        }
        setEditingIndex(null)
      } else {
        updatedAllergies.push({
          name: allergy,
          reaction: allergyReaction,
        })
      }
      onUpdateHealth({ ...healthData, allergies: updatedAllergies })
      setAllergy('')
      setAllergyReaction('')
      setShowModal(false)
    }
  }

  const handleRemoveAllergy = (index) => {
    const updatedAllergies = healthData.allergies.filter((_, i) => i !== index)
    onUpdateHealth({ ...healthData, allergies: updatedAllergies })
  }

  const handleAddCondition = () => {
    if (condition.trim()) {
      const updatedConditions = [...(healthData.conditions || [])]
      if (editingIndex !== null) {
        updatedConditions[editingIndex] = {
          name: condition,
          diagnosed: conditionDiagnosed,
        }
        setEditingIndex(null)
      } else {
        updatedConditions.push({
          name: condition,
          diagnosed: conditionDiagnosed,
        })
      }
      onUpdateHealth({ ...healthData, conditions: updatedConditions })
      setCondition('')
      setConditionDiagnosed('')
      setShowModal(false)
    }
  }

  const handleRemoveCondition = (index) => {
    const updatedConditions = healthData.conditions.filter((_, i) => i !== index)
    onUpdateHealth({ ...healthData, conditions: updatedConditions })
  }

  const handleAddVaccine = () => {
    if (vaccineName.trim()) {
      const updatedVaccines = [...(healthData.vaccines || [])]
      if (editingIndex !== null) {
        updatedVaccines[editingIndex] = {
          name: vaccineName,
          givenDate: vaccineGivenDate,
          nextDueDate: vaccineNextDueDate,
        }
        setEditingIndex(null)
      } else {
        updatedVaccines.push({
          name: vaccineName,
          givenDate: vaccineGivenDate,
          nextDueDate: vaccineNextDueDate,
        })
      }
      onUpdateHealth({ ...healthData, vaccines: updatedVaccines })
      setVaccineName('')
      setVaccineGivenDate(getTodayString())
      setVaccineNextDueDate('')
      setShowModal(false)
    }
  }

  const handleRemoveVaccine = (index) => {
    const updatedVaccines = healthData.vaccines.filter((_, i) => i !== index)
    onUpdateHealth({ ...healthData, vaccines: updatedVaccines })
  }

  // Generate and download medical report
  const handleDownloadMedicalReport = () => {
    if (!isPremium) {
      if (onUpgrade) onUpgrade()
      return
    }
    setIsGeneratingReport(true)
    try {
      const pdf = generateMedicalReportPDF(babyName, healthData, activities, volumeUnit, weightUnit)
      downloadMedicalReportPDF(pdf, babyName)
    } catch (error) {
      alert(`Error generating report: ${error.message}`)
    } finally {
      setIsGeneratingReport(false)
    }
  }

  // Generate and share medical report
  const handleShareMedicalReport = async () => {
    if (!isPremium) {
      if (onUpgrade) onUpgrade()
      return
    }
    setIsGeneratingReport(true)
    try {
      const pdf = generateMedicalReportPDF(babyName, healthData, activities, volumeUnit, weightUnit)
      const result = await shareMedicalReportPDF(pdf, babyName)

      if (result.success) {
        // Only close on success, not on cancellation
      } else if (result.message !== 'Share cancelled') {
        alert(result.message)
      }
    } catch (error) {
      alert(`Error generating report: ${error.message}`)
    } finally {
      setIsGeneratingReport(false)
    }
  }

  // Edit handlers
  const handleEditMedication = (index) => {
    const med = healthData.medications[index]
    setMedicationName(med.name)
    setMedicationDosage(med.dosage || '')
    setMedicationFrequency(med.frequency || MEDICATION_FREQUENCIES.DAILY)
    setMedicationStartDate(med.startDate || '')
    setEditingIndex(index)
    setActiveTab(HEALTH_TABS.MEDICATIONS)
    setShowModal(true)
  }

  const handleEditSymptom = (index) => {
    const symp = healthData.symptoms[index]
    setSymptom(symp.name)
    setSymptomSeverity(symp.severity || SYMPTOM_SEVERITY.MILD)
    setSymptomDate(symp.date || getTodayString())
    setEditingIndex(index)
    setActiveTab(HEALTH_TABS.SYMPTOMS)
    setShowModal(true)
  }

  const handleEditAllergy = (index) => {
    const allrg = healthData.allergies[index]
    setAllergy(allrg.name)
    setAllergyReaction(allrg.reaction || '')
    setEditingIndex(index)
    setActiveTab(HEALTH_TABS.ALLERGIES)
    setShowModal(true)
  }

  const handleEditCondition = (index) => {
    const cond = healthData.conditions[index]
    setCondition(cond.name)
    setConditionDiagnosed(cond.diagnosed || '')
    setEditingIndex(index)
    setActiveTab(HEALTH_TABS.CONDITIONS)
    setShowModal(true)
  }

  const handleEditVaccine = (index) => {
    const vacc = healthData.vaccines[index]
    setVaccineName(vacc.name)
    setVaccineGivenDate(vacc.givenDate || getTodayString())
    setVaccineNextDueDate(vacc.nextDueDate || '')
    setEditingIndex(index)
    setActiveTab(HEALTH_TABS.VACCINES)
    setShowModal(true)
  }

  const getSeverityColor = (severity) => {
    return SYMPTOM_SEVERITY_COLORS[severity] || '#999'
  }

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div className="health-tracker">
      <div className="health-header">
        <h2>Summary</h2>
        <div className="health-header-buttons">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Add Health Info
          </button>
          <button
            className="btn btn-doctor"
            onClick={() => {
              if (!isPremium) {
                if (onUpgrade) onUpgrade()
                return
              }
              setShowDoctorReport(true)
            }}
            title={isPremium ? "Generate comprehensive doctor visit report" : "Generate comprehensive doctor visit report (Premium Only)"}
          >
            🏥 Doctor Visit Report
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleShareMedicalReport}
            disabled={isGeneratingReport}
            title={isPremium ? "Share medical report with healthcare providers" : "Share medical report with healthcare providers (Premium Only)"}
          >
            📤
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleDownloadMedicalReport}
            disabled={isGeneratingReport}
            title={isPremium ? "Download medical report as PDF" : "Download medical report as PDF (Premium Only)"}
          >
            ⬇️
          </button>
        </div>
      </div>

      <div className="health-overview">
        {healthData.medications && healthData.medications.length > 0 && (
          <div
            className="health-card"
            onClick={() => scrollToSection('medications-section')}
            style={{ cursor: 'pointer' }}
          >
            <div className="health-card-icon">💊</div>
            <div className="health-card-content">
              <div className="health-card-count">{healthData.medications.length}</div>
              <div className="health-card-label">Medications</div>
            </div>
          </div>
        )}

        {healthData.allergies && healthData.allergies.length > 0 && (
          <div
            className="health-card"
            onClick={() => scrollToSection('allergies-section')}
            style={{ cursor: 'pointer' }}
          >
            <div className="health-card-icon">⚠️</div>
            <div className="health-card-content">
              <div className="health-card-count">{healthData.allergies.length}</div>
              <div className="health-card-label">Allergies</div>
            </div>
          </div>
        )}

        {healthData.conditions && healthData.conditions.length > 0 && (
          <div
            className="health-card"
            onClick={() => scrollToSection('conditions-section')}
            style={{ cursor: 'pointer' }}
          >
            <div className="health-card-icon">🏥</div>
            <div className="health-card-content">
              <div className="health-card-count">{healthData.conditions.length}</div>
              <div className="health-card-label">Conditions</div>
            </div>
          </div>
        )}

        {healthData.symptoms && healthData.symptoms.length > 0 && (
          <div
            className="health-card"
            onClick={() => scrollToSection('symptoms-section')}
            style={{ cursor: 'pointer' }}
          >
            <div className="health-card-icon">🌡️</div>
            <div className="health-card-content">
              <div className="health-card-count">{healthData.symptoms.length}</div>
              <div className="health-card-label">Symptoms</div>
            </div>
          </div>
        )}

        {healthData.vaccines && healthData.vaccines.length > 0 && (
          <div
            className="health-card"
            onClick={() => scrollToSection('vaccines-section')}
            style={{ cursor: 'pointer' }}
          >
            <div className="health-card-icon">💉</div>
            <div className="health-card-content">
              <div className="health-card-count">{healthData.vaccines.length}</div>
              <div className="health-card-label">Vaccines</div>
            </div>
          </div>
        )}
      </div>

      <div className="health-details">
        {healthData.medications && healthData.medications.length > 0 && (
          <div className="health-section" id="medications-section">
            <h3>💊 Current Medications</h3>
            <div className="health-list">
              {healthData.medications.map((med, idx) => (
                <div key={med.id} className="health-item">
                  <div className="health-item-content">
                    <div className="health-item-title">{med.name}</div>
                    <div className="health-item-meta">
                      {med.dosage && <span>{med.dosage}</span>}
                      <span>{med.frequency}</span>
                      {med.startDate && <span>Since {new Date(med.startDate).toLocaleDateString()}</span>}
                    </div>
                  </div>
                  <div className="health-item-actions">
                    <button
                      className="health-item-edit"
                      onClick={() => handleEditMedication(idx)}
                      title="Edit"
                    >
                      ✎
                    </button>
                    <button
                      className="health-item-remove"
                      onClick={() => handleRemoveMedication(idx)}
                      title="Remove"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {healthData.allergies && healthData.allergies.length > 0 && (
          <div className="health-section" id="allergies-section">
            <h3>⚠️ Known Allergies</h3>
            <div className="health-list">
              {healthData.allergies.map((allergy, idx) => (
                <div key={`${allergy.name}-${idx}`} className="health-item">
                  <div className="health-item-content">
                    <div className="health-item-title">{allergy.name}</div>
                    {allergy.reaction && <div className="health-item-meta">{allergy.reaction}</div>}
                  </div>
                  <div className="health-item-actions">
                    <button
                      className="health-item-edit"
                      onClick={() => handleEditAllergy(idx)}
                      title="Edit"
                    >
                      ✎
                    </button>
                    <button
                      className="health-item-remove"
                      onClick={() => handleRemoveAllergy(idx)}
                      title="Remove"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {healthData.conditions && healthData.conditions.length > 0 && (
          <div className="health-section" id="conditions-section">
            <h3>🏥 Medical Conditions</h3>
            <div className="health-list">
              {healthData.conditions.map((cond, idx) => (
                <div key={`${cond.name}-${idx}`} className="health-item">
                  <div className="health-item-content">
                    <div className="health-item-title">{cond.name}</div>
                    {cond.diagnosed && <div className="health-item-meta">Diagnosed: {cond.diagnosed}</div>}
                  </div>
                  <div className="health-item-actions">
                    <button
                      className="health-item-edit"
                      onClick={() => handleEditCondition(idx)}
                      title="Edit"
                    >
                      ✎
                    </button>
                    <button
                      className="health-item-remove"
                      onClick={() => handleRemoveCondition(idx)}
                      title="Remove"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {healthData.symptoms && healthData.symptoms.length > 0 && (
          <div className="health-section" id="symptoms-section">
            <h3>🌡️ Recent Symptoms</h3>
            <div className="health-list">
              {healthData.symptoms.map((sym, idx) => (
                <div key={`${sym.name}-${sym.date}-${idx}`} className="health-item">
                  <div className="health-item-content">
                    <div className="health-item-title">{sym.name}</div>
                    <div className="health-item-meta">
                      <span style={{ color: getSeverityColor(sym.severity) }}>
                        {sym.severity.charAt(0).toUpperCase() + sym.severity.slice(1)}
                      </span>
                      <span>{new Date(sym.date).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="health-item-actions">
                    <button
                      className="health-item-edit"
                      onClick={() => handleEditSymptom(idx)}
                      title="Edit"
                    >
                      ✎
                    </button>
                    <button
                      className="health-item-remove"
                      onClick={() => handleRemoveSymptom(idx)}
                      title="Remove"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {healthData.vaccines && healthData.vaccines.length > 0 && (
          <div className="health-section" id="vaccines-section">
            <h3>💉 Vaccination Records</h3>
            <div className="health-list">
              {healthData.vaccines.map((vaccine, idx) => (
                <div key={`${vaccine.name}-${vaccine.givenDate}-${idx}`} className="health-item">
                  <div className="health-item-content">
                    <div className="health-item-title">{vaccine.name}</div>
                    <div className="health-item-meta">
                      <span>Given: {new Date(vaccine.givenDate).toLocaleDateString()}</span>
                      {vaccine.nextDueDate && <span>Next due: {new Date(vaccine.nextDueDate).toLocaleDateString()}</span>}
                    </div>
                  </div>
                  <div className="health-item-actions">
                    <button
                      className="health-item-edit"
                      onClick={() => handleEditVaccine(idx)}
                      title="Edit"
                    >
                      ✎
                    </button>
                    <button
                      className="health-item-remove"
                      onClick={() => handleRemoveVaccine(idx)}
                      title="Remove"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="health-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="health-modal" onClick={(e) => e.stopPropagation()}>
            <div className="health-modal-header">
              <h2>Add Health Information</h2>
              <button className="health-modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <div className="health-tabs">
              <button
                className={`health-tab ${activeTab === HEALTH_TABS.MEDICATIONS ? 'active' : ''}`}
                onClick={() => setActiveTab(HEALTH_TABS.MEDICATIONS)}
              >
                💊 Medications
              </button>
              <button
                className={`health-tab ${activeTab === HEALTH_TABS.ALLERGIES ? 'active' : ''}`}
                onClick={() => setActiveTab(HEALTH_TABS.ALLERGIES)}
              >
                ⚠️ Allergies
              </button>
              <button
                className={`health-tab ${activeTab === HEALTH_TABS.CONDITIONS ? 'active' : ''}`}
                onClick={() => setActiveTab(HEALTH_TABS.CONDITIONS)}
              >
                🏥 Conditions
              </button>
              <button
                className={`health-tab ${activeTab === HEALTH_TABS.SYMPTOMS ? 'active' : ''}`}
                onClick={() => setActiveTab(HEALTH_TABS.SYMPTOMS)}
              >
                🌡️ Symptoms
              </button>
              <button
                className={`health-tab ${activeTab === HEALTH_TABS.VACCINES ? 'active' : ''}`}
                onClick={() => setActiveTab(HEALTH_TABS.VACCINES)}
              >
                💉 Vaccines
              </button>
            </div>

            <div className="health-modal-content">
              {activeTab === HEALTH_TABS.MEDICATIONS && (
                <div className="health-form-section">
                  <label>Medication Name</label>
                  <input
                    type="text"
                    value={medicationName}
                    onChange={(e) => setMedicationName(e.target.value)}
                    placeholder="e.g., Ibuprofen"
                  />

                  <label>Dosage</label>
                  <input
                    type="text"
                    value={medicationDosage}
                    onChange={(e) => setMedicationDosage(e.target.value)}
                    placeholder="e.g., 100mg"
                  />

                  <label>Frequency</label>
                  <select value={medicationFrequency} onChange={(e) => setMedicationFrequency(e.target.value)}>
                    <option value="once">Once</option>
                    <option value="daily">Daily</option>
                    <option value="twice-daily">Twice Daily</option>
                    <option value="three-times-daily">Three Times Daily</option>
                    <option value="as-needed">As Needed</option>
                  </select>

                  <label>Start Date</label>
                  <input
                    type="date"
                    value={medicationStartDate}
                    onChange={(e) => setMedicationStartDate(e.target.value)}
                  />

                  <button className="btn btn-primary" onClick={handleAddMedication}>
                    {editingIndex !== null ? 'Update Medication' : 'Add Medication'}
                  </button>
                </div>
              )}

              {activeTab === HEALTH_TABS.ALLERGIES && (
                <div className="health-form-section">
                  <label>Allergen</label>
                  <input
                    type="text"
                    value={allergy}
                    onChange={(e) => setAllergy(e.target.value)}
                    placeholder="e.g., Peanuts, Dairy, Penicillin"
                  />

                  <label>Reaction</label>
                  <input
                    type="text"
                    value={allergyReaction}
                    onChange={(e) => setAllergyReaction(e.target.value)}
                    placeholder="e.g., Rash, Anaphylaxis"
                  />

                  <button className="btn btn-primary" onClick={handleAddAllergy}>
                    {editingIndex !== null ? 'Update Allergy' : 'Add Allergy'}
                  </button>
                </div>
              )}

              {activeTab === HEALTH_TABS.CONDITIONS && (
                <div className="health-form-section">
                  <label>Medical Condition</label>
                  <input
                    type="text"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    placeholder="e.g., Eczema, Reflux, Jaundice"
                  />

                  <label>Diagnosed Date</label>
                  <input
                    type="date"
                    value={conditionDiagnosed}
                    onChange={(e) => setConditionDiagnosed(e.target.value)}
                  />

                  <button className="btn btn-primary" onClick={handleAddCondition}>
                    {editingIndex !== null ? 'Update Condition' : 'Add Condition'}
                  </button>
                </div>
              )}

              {activeTab === HEALTH_TABS.SYMPTOMS && (
                <div className="health-form-section">
                  <label>Symptom</label>
                  <input
                    type="text"
                    value={symptom}
                    onChange={(e) => setSymptom(e.target.value)}
                    placeholder="e.g., Cough, Fever, Diarrhea"
                  />

                  <label>Severity</label>
                  <select value={symptomSeverity} onChange={(e) => setSymptomSeverity(e.target.value)}>
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                  </select>

                  <label>Date</label>
                  <input
                    type="date"
                    value={symptomDate}
                    onChange={(e) => setSymptomDate(e.target.value)}
                  />

                  <button className="btn btn-primary" onClick={handleAddSymptom}>
                    {editingIndex !== null ? 'Update Symptom' : 'Add Symptom'}
                  </button>
                </div>
              )}

              {activeTab === HEALTH_TABS.VACCINES && (
                <div className="health-form-section">
                  <label>Vaccine Name</label>
                  <input
                    type="text"
                    value={vaccineName}
                    onChange={(e) => setVaccineName(e.target.value)}
                    placeholder="e.g., Pfizer, Moderna, DPT, Rotavirus"
                  />

                  <label>Date Given</label>
                  <input
                    type="date"
                    value={vaccineGivenDate}
                    onChange={(e) => setVaccineGivenDate(e.target.value)}
                  />

                  <label>Next Due Date</label>
                  <input
                    type="date"
                    value={vaccineNextDueDate}
                    onChange={(e) => setVaccineNextDueDate(e.target.value)}
                  />

                  <button className="btn btn-primary" onClick={handleAddVaccine}>
                    {editingIndex !== null ? 'Update Vaccine' : 'Add Vaccine'}
                  </button>
                </div>
              )}
            </div>

            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
              Close
            </button>
          </div>
        </div>
      )}

      {showDoctorReport && (
        <DoctorVisitReport
          activities={activities}
          healthData={healthData}
          milestoneData={milestoneData}
          babyName={babyName}
          babyBirthDate={babyBirthDate}
          babyGender={babyGender}
          volumeUnit={volumeUnit}
          weightUnit={weightUnit}
          onClose={() => setShowDoctorReport(false)}
        />
      )}
    </div>
  )
}

export default HealthTracker

