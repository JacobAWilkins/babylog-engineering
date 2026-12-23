/**
 * Doctor Visit Report PDF Generator
 * 
 * Generates comprehensive medical reports for pediatrician visits
 * Includes growth data, vaccinations, medications, feeding/sleep patterns, and milestones
 */

import jsPDF from 'jspdf'

/**
 * Calculate age in months and days
 */
function calculateAge(birthDate) {
  const birth = new Date(birthDate)
  const now = new Date()

  let years = now.getFullYear() - birth.getFullYear()
  let months = now.getMonth() - birth.getMonth()
  let days = now.getDate() - birth.getDate()

  if (days < 0) {
    months--
    const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0)
    days += prevMonth.getDate()
  }

  if (months < 0) {
    years--
    months += 12
  }

  const totalMonths = years * 12 + months

  if (totalMonths < 1) {
    return `${days} day${days !== 1 ? 's' : ''}`
  } else if (totalMonths < 24) {
    return `${totalMonths} month${totalMonths !== 1 ? 's' : ''}`
  } else {
    return `${years} year${years !== 1 ? 's' : ''}, ${months} month${months !== 1 ? 's' : ''}`
  }
}

/**
 * Format date for display
 */
function formatDate(dateString) {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/**
 * Get activities within date range
 */
function getActivitiesInRange(activities, startDate, endDate) {
  if (!activities || activities.length === 0) return []

  const start = new Date(startDate)
  const end = new Date(endDate)
  end.setHours(23, 59, 59, 999)

  return activities.filter(activity => {
    const activityDate = new Date(activity.date)
    return activityDate >= start && activityDate <= end
  })
}

/**
 * Calculate feeding statistics
 */
function calculateFeedingStats(activities) {
  const feedings = activities.filter(a => a.type === 'feeding' || a.type === 'bottle' || a.type === 'nursing')

  if (feedings.length === 0) return null

  const totalFeedings = feedings.length
  const avgPerDay = totalFeedings / Math.max(1, (activities.length > 0 ?
    Math.ceil((new Date(activities[0].date) - new Date(activities[activities.length - 1].date)) / (1000 * 60 * 60 * 24)) : 1))

  const bottleFeedings = feedings.filter(f => f.type === 'bottle')
  const totalVolume = bottleFeedings.reduce((sum, f) => sum + (parseFloat(f.amount) || 0), 0)
  const avgBottleAmount = bottleFeedings.length > 0 ? totalVolume / bottleFeedings.length : 0

  const nursingFeedings = feedings.filter(f => f.type === 'nursing')
  const totalNursingDuration = nursingFeedings.reduce((sum, f) => sum + (parseInt(f.duration) || 0), 0)
  const avgNursingDuration = nursingFeedings.length > 0 ? totalNursingDuration / nursingFeedings.length : 0

  return {
    totalFeedings,
    avgPerDay: avgPerDay.toFixed(1),
    bottleCount: bottleFeedings.length,
    avgBottleAmount: avgBottleAmount.toFixed(1),
    nursingCount: nursingFeedings.length,
    avgNursingDuration: Math.round(avgNursingDuration)
  }
}

/**
 * Calculate sleep statistics
 */
function calculateSleepStats(activities) {
  const sleeps = activities.filter(a => a.type === 'sleep')

  if (sleeps.length === 0) return null

  const totalSleeps = sleeps.length
  const totalHours = sleeps.reduce((sum, s) => {
    const duration = parseFloat(s.duration) || 0
    return sum + duration
  }, 0)

  const avgSleepDuration = totalSleeps > 0 ? totalHours / totalSleeps : 0
  const avgHoursPerDay = totalHours / Math.max(1, (activities.length > 0 ?
    Math.ceil((new Date(activities[0].date) - new Date(activities[activities.length - 1].date)) / (1000 * 60 * 60 * 24)) : 1))

  return {
    totalSleeps,
    avgSleepDuration: avgSleepDuration.toFixed(1),
    avgHoursPerDay: avgHoursPerDay.toFixed(1),
    totalHours: totalHours.toFixed(1)
  }
}

/**
 * Get latest growth measurements from activities
 */
function getLatestGrowthData(activities) {
  if (!activities || activities.length === 0) return null

  const growthActivities = activities.filter(a => a.type === 'growth')
  if (growthActivities.length === 0) return null

  const sorted = [...growthActivities].sort((a, b) => new Date(b.date) - new Date(a.date))
  const latest = sorted[0]

  return {
    date: latest.date,
    weight: latest.weight,
    weightUnit: latest.weightUnit || 'lbs',
    weightPercentile: latest.weightPercentile,
    length: latest.length,
    lengthUnit: latest.lengthUnit || 'in',
    lengthPercentile: latest.lengthPercentile,
    headCircumference: latest.headCircumference,
    headUnit: latest.headUnit || 'in',
    headPercentile: latest.headPercentile
  }
}

/**
 * Get current medications
 */
function getCurrentMedications(healthData) {
  if (!healthData || !healthData.medications || healthData.medications.length === 0) return []

  return healthData.medications
    .filter(med => med.status !== 'discontinued')
    .sort((a, b) => new Date(b.startDate) - new Date(a.startDate))
}

/**
 * Get vaccination history
 */
function getVaccinations(healthData) {
  if (!healthData || !healthData.vaccinations || healthData.vaccinations.length === 0) return []

  return [...healthData.vaccinations].sort((a, b) => new Date(b.date) - new Date(a.date))
}

/**
 * Get recent symptoms
 */
function getRecentSymptoms(healthData, startDate) {
  if (!healthData || !healthData.symptoms || healthData.symptoms.length === 0) return []

  const start = new Date(startDate)
  return healthData.symptoms
    .filter(symptom => new Date(symptom.date) >= start)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
}

/**
 * Generate Doctor Visit PDF Report
 */
export function generateDoctorVisitPDF(reportData) {
  const {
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
  } = reportData

  const pdf = new jsPDF()
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 20
  const contentWidth = pageWidth - (margin * 2)
  let yPos = margin

  const age = calculateAge(babyBirthDate)
  const rangeActivities = getActivitiesInRange(activities, dateRange.startDate, dateRange.endDate)

  // Helper function to check page overflow and add new page if needed
  const checkPageOverflow = (requiredSpace = 20) => {
    if (yPos + requiredSpace > pageHeight - margin) {
      pdf.addPage()
      yPos = margin
      return true
    }
    return false
  }

  // Helper function to add section header
  const addSectionHeader = (title, icon = '') => {
    checkPageOverflow(15)
    pdf.setFillColor(59, 130, 246)
    pdf.rect(margin, yPos, contentWidth, 10, 'F')
    pdf.setTextColor(255, 255, 255)
    pdf.setFontSize(12)
    pdf.setFont('helvetica', 'bold')
    pdf.text(`${icon} ${title}`, margin + 5, yPos + 7)
    yPos += 15
    pdf.setTextColor(0, 0, 0)
    pdf.setFont('helvetica', 'normal')
  }

  // Header
  pdf.setFillColor(37, 99, 235)
  pdf.rect(0, 0, pageWidth, 40, 'F')

  pdf.setTextColor(255, 255, 255)
  pdf.setFontSize(20)
  pdf.setFont('helvetica', 'bold')
  pdf.text('Doctor Visit Report', margin, 20)

  pdf.setFontSize(10)
  pdf.setFont('helvetica', 'normal')
  pdf.text(`Generated: ${formatDate(new Date().toISOString())}`, margin, 30)
  pdf.text(`Visit Date: ${formatDate(visitDate)}`, pageWidth - margin - 60, 30)

  yPos = 50

  // Patient Information
  pdf.setFillColor(243, 244, 246)
  pdf.rect(margin, yPos, contentWidth, 35, 'F')

  pdf.setTextColor(17, 24, 39)
  pdf.setFontSize(14)
  pdf.setFont('helvetica', 'bold')
  pdf.text('Patient Information', margin + 5, yPos + 10)

  pdf.setFontSize(10)
  pdf.setFont('helvetica', 'normal')
  pdf.text(`Name: ${babyName}`, margin + 5, yPos + 18)
  pdf.text(`Age: ${age}`, margin + 5, yPos + 25)
  pdf.text(`Date of Birth: ${formatDate(babyBirthDate)}`, margin + 5, yPos + 32)
  pdf.text(`Sex: ${babyGender || 'Not specified'}`, pageWidth - margin - 60, yPos + 18)
  pdf.text(`Report Period: ${formatDate(dateRange.startDate)} - ${formatDate(dateRange.endDate)}`,
    pageWidth - margin - 60, yPos + 25)

  yPos += 45

  // Growth & Development Section
  if (selectedSections.growth) {
    const growth = getLatestGrowthData(activities)
    if (growth) {
      addSectionHeader('Growth & Development', '📏')

      pdf.setFontSize(10)
      pdf.text(`Last Measured: ${formatDate(growth.date)}`, margin, yPos)
      yPos += 8

      // Growth table
      const growthData = [
        ['Measurement', 'Value', 'Percentile'],
        [`Weight`, `${growth.weight} ${growth.weightUnit}`, growth.weightPercentile ? `${growth.weightPercentile}th` : 'N/A'],
        [`Length`, `${growth.length} ${growth.lengthUnit}`, growth.lengthPercentile ? `${growth.lengthPercentile}th` : 'N/A'],
        [`Head Circumference`, `${growth.headCircumference} ${growth.headUnit}`, growth.headPercentile ? `${growth.headPercentile}th` : 'N/A']
      ]

      let tableY = yPos
      const colWidths = [60, 50, 50]
      const rowHeight = 8

      growthData.forEach((row, i) => {
        let xPos = margin

        if (i === 0) {
          pdf.setFillColor(243, 244, 246)
          pdf.rect(margin, tableY, contentWidth, rowHeight, 'F')
          pdf.setFont('helvetica', 'bold')
        } else {
          pdf.setFont('helvetica', 'normal')
        }

        row.forEach((cell, j) => {
          pdf.text(cell, xPos + 3, tableY + 5.5)
          xPos += colWidths[j]
        })

        tableY += rowHeight
      })

      yPos = tableY + 10
    }
  }

  // Vaccinations Section
  if (selectedSections.vaccines) {
    const vaccines = getVaccinations(healthData)
    if (vaccines && vaccines.length > 0) {
      addSectionHeader('Vaccination History', '💉')

      pdf.setFontSize(9)
      vaccines.slice(0, 8).forEach((vaccine, index) => {
        checkPageOverflow(8)
        const status = vaccine.received ? '✓' : '○'
        const statusColor = vaccine.received ? [34, 197, 94] : [156, 163, 175]

        pdf.setTextColor(...statusColor)
        pdf.text(status, margin, yPos + 5)
        pdf.setTextColor(0, 0, 0)

        pdf.text(`${vaccine.name}`, margin + 10, yPos + 5)

        if (vaccine.received && vaccine.date) {
          pdf.setTextColor(107, 114, 128)
          pdf.text(`Given: ${formatDate(vaccine.date)}`, margin + 90, yPos + 5)
        } else if (vaccine.dueDate) {
          pdf.setTextColor(239, 68, 68)
          pdf.text(`Due: ${formatDate(vaccine.dueDate)}`, margin + 90, yPos + 5)
        }
        pdf.setTextColor(0, 0, 0)

        yPos += 7
      })

      yPos += 8
    }
  }

  // Current Medications Section
  if (selectedSections.medications) {
    const medications = getCurrentMedications(healthData)
    if (medications && medications.length > 0) {
      addSectionHeader('Current Medications', '💊')

      pdf.setFontSize(9)
      medications.forEach((med) => {
        checkPageOverflow(15)

        pdf.setFont('helvetica', 'bold')
        pdf.text(med.name, margin, yPos + 5)
        pdf.setFont('helvetica', 'normal')

        pdf.setFontSize(8)
        pdf.setTextColor(107, 114, 128)

        if (med.dosage) {
          pdf.text(`Dosage: ${med.dosage}`, margin, yPos + 10)
        }
        if (med.frequency) {
          pdf.text(`Frequency: ${med.frequency}`, margin + 70, yPos + 10)
        }
        if (med.startDate) {
          pdf.text(`Started: ${formatDate(med.startDate)}`, margin + 140, yPos + 10)
        }

        pdf.setTextColor(0, 0, 0)
        pdf.setFontSize(9)

        yPos += 16
      })

      yPos += 5
    }
  }

  // Allergies Section
  if (selectedSections.allergies) {
    const allergies = healthData?.allergies || []
    if (allergies.length > 0) {
      addSectionHeader('Allergies & Reactions', '⚠️')

      pdf.setFontSize(9)
      allergies.forEach((allergy) => {
        checkPageOverflow(12)

        pdf.setFont('helvetica', 'bold')
        pdf.text(allergy.allergen, margin, yPos + 5)
        pdf.setFont('helvetica', 'normal')

        if (allergy.reaction) {
          pdf.setFontSize(8)
          pdf.setTextColor(107, 114, 128)
          pdf.text(`Reaction: ${allergy.reaction}`, margin, yPos + 10)
          pdf.setTextColor(0, 0, 0)
          pdf.setFontSize(9)
        }

        yPos += 14
      })

      yPos += 5
    }
  }

  // Medical Conditions Section
  if (selectedSections.conditions) {
    const conditions = healthData?.conditions || []
    if (conditions.length > 0) {
      addSectionHeader('Medical Conditions', '🏥')

      pdf.setFontSize(9)
      conditions.forEach((condition) => {
        checkPageOverflow(12)

        pdf.setFont('helvetica', 'bold')
        pdf.text(condition.name, margin, yPos + 5)
        pdf.setFont('helvetica', 'normal')

        if (condition.diagnosedDate) {
          pdf.setFontSize(8)
          pdf.setTextColor(107, 114, 128)
          pdf.text(`Diagnosed: ${formatDate(condition.diagnosedDate)}`, margin, yPos + 10)
          pdf.setTextColor(0, 0, 0)
          pdf.setFontSize(9)
        }

        yPos += 14
      })

      yPos += 5
    }
  }

  // Recent Symptoms Section
  if (selectedSections.symptoms) {
    const symptoms = getRecentSymptoms(healthData, dateRange.startDate)
    if (symptoms && symptoms.length > 0) {
      addSectionHeader('Recent Symptoms', '🌡️')

      pdf.setFontSize(9)
      symptoms.slice(0, 6).forEach((symptom) => {
        checkPageOverflow(12)

        pdf.text(`${formatDate(symptom.date)}:`, margin, yPos + 5)
        pdf.setFont('helvetica', 'bold')
        pdf.text(symptom.symptom, margin + 30, yPos + 5)
        pdf.setFont('helvetica', 'normal')

        if (symptom.severity) {
          const severityColors = { mild: [34, 197, 94], moderate: [251, 191, 36], severe: [239, 68, 68] }
          const color = severityColors[symptom.severity.toLowerCase()] || [107, 114, 128]
          pdf.setTextColor(...color)
          pdf.text(`[${symptom.severity}]`, margin + 80, yPos + 5)
          pdf.setTextColor(0, 0, 0)
        }

        yPos += 7
      })

      yPos += 8
    }
  }

  // Feeding Patterns Section
  if (selectedSections.feeding && rangeActivities.length > 0) {
    const feedingStats = calculateFeedingStats(rangeActivities)
    if (feedingStats) {
      addSectionHeader('Feeding Patterns', '🍼')

      pdf.setFontSize(10)
      pdf.text(`Total Feedings: ${feedingStats.totalFeedings}`, margin, yPos + 5)
      pdf.text(`Average per Day: ${feedingStats.avgPerDay}`, margin + 70, yPos + 5)
      yPos += 10

      if (feedingStats.bottleCount > 0) {
        pdf.text(`Bottle Feedings: ${feedingStats.bottleCount}`, margin, yPos + 5)
        pdf.text(`Average Amount: ${feedingStats.avgBottleAmount} ${volumeUnit}`, margin + 70, yPos + 5)
        yPos += 10
      }

      if (feedingStats.nursingCount > 0) {
        pdf.text(`Nursing Sessions: ${feedingStats.nursingCount}`, margin, yPos + 5)
        pdf.text(`Average Duration: ${feedingStats.avgNursingDuration} min`, margin + 70, yPos + 5)
        yPos += 10
      }

      yPos += 5
    }
  }

  // Sleep Patterns Section
  if (selectedSections.sleep && rangeActivities.length > 0) {
    const sleepStats = calculateSleepStats(rangeActivities)
    if (sleepStats) {
      addSectionHeader('Sleep Patterns', '😴')

      pdf.setFontSize(10)
      pdf.text(`Total Sleep Sessions: ${sleepStats.totalSleeps}`, margin, yPos + 5)
      pdf.text(`Total Hours: ${sleepStats.totalHours}`, margin + 70, yPos + 5)
      yPos += 10

      pdf.text(`Average Session Duration: ${sleepStats.avgSleepDuration} hours`, margin, yPos + 5)
      pdf.text(`Average per Day: ${sleepStats.avgHoursPerDay} hours`, margin + 70, yPos + 5)
      yPos += 15
    }
  }

  // Developmental Milestones Section
  if (selectedSections.milestones && milestoneData) {
    addSectionHeader('Developmental Milestones', '🎯')

    // Get recently achieved milestones
    const completed = milestoneData.completed || {}
    const recentMilestones = Object.entries(completed)
      .filter(([id, data]) => {
        if (!data || !data.achievedDate) return false
        return new Date(data.achievedDate) >= new Date(dateRange.startDate)
      })
      .map(([id, data]) => ({
        id,
        milestone: data.milestone || id,
        achievedDate: data.achievedDate,
        notes: data.notes
      }))
      .sort((a, b) => new Date(b.achievedDate) - new Date(a.achievedDate))
      .slice(0, 8)

    if (recentMilestones.length > 0) {
      pdf.setFontSize(9)
      pdf.setFont('helvetica', 'normal')
      pdf.text('Recently Achieved:', margin, yPos + 5)
      yPos += 10

      recentMilestones.forEach((milestone) => {
        checkPageOverflow(8)
        pdf.text('✓', margin, yPos + 5)
        pdf.text(milestone.milestone, margin + 8, yPos + 5)
        pdf.setTextColor(107, 114, 128)
        pdf.setFontSize(8)
        pdf.text(formatDate(milestone.achievedDate), margin + 120, yPos + 5)
        pdf.setTextColor(0, 0, 0)
        pdf.setFontSize(9)
        yPos += 7
      })

      yPos += 8
    } else {
      pdf.setFontSize(9)
      pdf.setTextColor(107, 114, 128)
      pdf.text('No milestones recorded in this period.', margin, yPos + 5)
      pdf.setTextColor(0, 0, 0)
      yPos += 15
    }
  }

  // Questions & Concerns Section
  if (selectedSections.concerns && additionalNotes) {
    addSectionHeader('Questions & Concerns for Doctor', '📝')

    pdf.setFontSize(9)
    const lines = pdf.splitTextToSize(additionalNotes, contentWidth - 10)
    lines.forEach((line) => {
      checkPageOverflow(7)
      pdf.text(line, margin + 5, yPos + 5)
      yPos += 6
    })

    yPos += 10
  }

  // Footer on each page
  const totalPages = pdf.internal.getNumberOfPages()
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i)
    pdf.setFontSize(8)
    pdf.setTextColor(156, 163, 175)
    pdf.text(
      `Page ${i} of ${totalPages} | Generated by BabyLog for ${babyName}`,
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' }
    )
  }

  return pdf
}

/**
 * Download Doctor Visit PDF
 */
export function downloadDoctorVisitPDF(pdf, babyName, visitDate) {
  const fileName = `${babyName.replace(/\s+/g, '_')}_Doctor_Visit_${visitDate.replace(/-/g, '')}.pdf`
  pdf.save(fileName)
}

/**
 * Share Doctor Visit PDF
 */
export async function shareDoctorVisitPDF(pdf, babyName, visitDate) {
  try {
    const pdfBlob = pdf.output('blob')
    const fileName = `${babyName.replace(/\s+/g, '_')}_Doctor_Visit_${visitDate.replace(/-/g, '')}.pdf`

    if (navigator.share && navigator.canShare) {
      const file = new File([pdfBlob], fileName, { type: 'application/pdf' })

      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Doctor Visit Report - ${babyName}`,
          text: `Medical report for ${babyName}'s doctor visit on ${visitDate}`
        })
        return { success: true }
      }
    }

    // Fallback: download if sharing not supported
    downloadDoctorVisitPDF(pdf, babyName, visitDate)
    return { success: true, message: 'Sharing not supported. Downloaded instead.' }

  } catch (error) {
    if (error.name === 'AbortError') {
      return { success: false, message: 'Share cancelled' }
    }
    return { success: false, message: error.message }
  }
}
