/**
 * Report Generation Utilities
 * 
 * Handles PDF report generation with activity summaries,
 * date range filtering, and data visualization
 */

import jsPDF from 'jspdf'
import { mlToOz, lbsToKg } from './analytics'
import { formatDate } from './dateTime'

/**
 * Date range presets for report generation
 */
export const DATE_RANGE_PRESETS = {
  last7days: {
    label: 'Last 7 Days',
    getValue: () => {
      const end = new Date()
      const start = new Date(end)
      start.setDate(start.getDate() - 6)
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      }
    }
  },
  last30days: {
    label: 'Last 30 Days',
    getValue: () => {
      const end = new Date()
      const start = new Date(end)
      start.setDate(start.getDate() - 29)
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      }
    }
  },
  last3months: {
    label: 'Last 3 Months',
    getValue: () => {
      const end = new Date()
      const start = new Date(end)
      start.setMonth(start.getMonth() - 3)
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      }
    }
  },
  last6months: {
    label: 'Last 6 Months',
    getValue: () => {
      const end = new Date()
      const start = new Date(end)
      start.setMonth(start.getMonth() - 6)
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      }
    }
  },
  allTime: {
    label: 'All Time',
    getValue: (activities) => {
      if (activities.length === 0) {
        const today = new Date().toISOString().split('T')[0]
        return { startDate: today, endDate: today }
      }
      const startDate = activities.reduce((earliest, activity) => {
        return activity.date < earliest ? activity.date : earliest
      }, activities[0].date)
      const endDate = new Date().toISOString().split('T')[0]
      return { startDate, endDate }
    }
  }
}

/**
 * Get activities within a date range
 */
export const getActivitiesByDateRange = (activities, startDate, endDate) => {
  return activities.filter(a =>
    a.date >= startDate && a.date <= endDate
  )
}

/**
 * Calculate summary statistics for activities in a date range
 */
export const calculateReportStats = (activities, volumeUnit = 'oz', weightUnit = 'lbs') => {
  const stats = {
    totalActivities: activities.length,
    feeding: {
      count: 0,
      totalAmount: 0,
      averageAmount: 0
    },
    breastfeeding: {
      count: 0,
      totalDuration: 0,
      averageDuration: 0
    },
    pumping: {
      count: 0,
      totalAmount: 0,
      averageAmount: 0
    },
    diaper: {
      count: 0,
      types: { wet: 0, dirty: 0, mixed: 0, dry: 0 }
    },
    sleep: {
      count: 0,
      totalDuration: 0,
      averageDuration: 0
    },
    temperature: {
      count: 0,
      readings: []
    },
    growth: {
      count: 0,
      entries: []
    },
    mood: {
      count: 0,
      entries: []
    }
  }

  activities.forEach(activity => {
    switch (activity.type) {
      case 'feeding':
        stats.feeding.count++
        if (activity.amount) {
          stats.feeding.totalAmount += parseFloat(activity.amount)
        }
        break
      case 'breastfeeding': {
        stats.breastfeeding.count++
        const leftDur = parseFloat(activity.leftDuration || 0)
        const rightDur = parseFloat(activity.rightDuration || 0)
        stats.breastfeeding.totalDuration += leftDur + rightDur
        break
      }
      case 'pumping':
        stats.pumping.count++
        if (activity.amount) {
          stats.pumping.totalAmount += parseFloat(activity.amount)
        }
        break
      case 'diaper':
        stats.diaper.count++
        if (activity.diaperType) {
          stats.diaper.types[activity.diaperType]++
        }
        break
      case 'sleep':
        stats.sleep.count++
        if (activity.duration) {
          stats.sleep.totalDuration += parseFloat(activity.duration)
        }
        break
      case 'temperature':
        stats.temperature.count++
        stats.temperature.readings.push(activity.temperature)
        break
      case 'growth':
        stats.growth.count++
        stats.growth.entries.push(activity)
        break
      case 'mood':
        stats.mood.count++
        stats.mood.entries.push(activity)
        break
      default:
        break
    }
  })

  // Calculate averages
  if (stats.feeding.count > 0) {
    stats.feeding.averageAmount = stats.feeding.totalAmount / stats.feeding.count
  }
  if (stats.breastfeeding.count > 0) {
    stats.breastfeeding.averageDuration = stats.breastfeeding.totalDuration / stats.breastfeeding.count
  }
  if (stats.pumping.count > 0) {
    stats.pumping.averageAmount = stats.pumping.totalAmount / stats.pumping.count
  }
  if (stats.sleep.count > 0) {
    stats.sleep.averageDuration = stats.sleep.totalDuration / stats.sleep.count
  }

  return stats
}

/**
 * Format amount for display with proper unit conversion
 */
const formatAmount = (ml, volumeUnit) => {
  if (!ml) return '—'
  const value = volumeUnit === 'oz' ? mlToOz(ml) : ml
  return `${value}${volumeUnit}`
}

/**
 * Format weight for display with proper unit conversion
 */
const formatWeight = (lbs, weightUnit) => {
  if (!lbs) return '—'
  const value = weightUnit === 'kg' ? lbsToKg(lbs) : lbs
  return `${value}${weightUnit}`
}

/**
 * Generate PDF report from activities
 */
export const generatePDFReport = (activities, babyName, dateRange, volumeUnit = 'oz', weightUnit = 'lbs') => {
  const pdf = new jsPDF()
  let yPosition = 20

  // Set up fonts
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(18)
  pdf.text(`${babyName}'s Activity Report`, 20, yPosition)

  yPosition += 12
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(11)
  pdf.text(
    `${formatDate(dateRange.startDate)} to ${formatDate(dateRange.endDate)}`,
    20,
    yPosition
  )

  yPosition += 15

  // Get activities in range
  const rangeActivities = getActivitiesByDateRange(
    activities,
    dateRange.startDate,
    dateRange.endDate
  )

  // Calculate stats
  const stats = calculateReportStats(rangeActivities, volumeUnit, weightUnit)

  // Title for summary
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(13)
  pdf.text('Summary', 20, yPosition)
  yPosition += 8

  // Summary section
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(10)
  pdf.text(`Total Activities: ${stats.totalActivities}`, 20, yPosition)
  yPosition += 6
  pdf.text(`Date Range: ${Math.ceil((new Date(dateRange.endDate) - new Date(dateRange.startDate)) / (1000 * 60 * 60 * 24)) + 1} days`, 20, yPosition)
  yPosition += 12

  // Activity details
  const addActivitySection = (title, data, volumeUnit = 'oz', weightUnit = 'lbs') => {
    if (data.count === 0) return

    if (yPosition > 250) {
      pdf.addPage()
      yPosition = 20
    }

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.text(`${title}`, 20, yPosition)
    yPosition += 6

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)

    // Custom formatting for different activity types
    if (title === 'Bottle Feeding') {
      pdf.text(`Count: ${data.count} feedings`, 25, yPosition)
      yPosition += 5
      if (data.totalAmount > 0) {
        pdf.text(`Total: ${data.totalAmount.toFixed(0)} ml (${mlToOz(data.totalAmount)} ${volumeUnit})`, 25, yPosition)
        yPosition += 5
      }
      if (data.averageAmount > 0) {
        pdf.text(`Average per feeding: ${data.averageAmount.toFixed(0)} ml (${mlToOz(data.averageAmount)} ${volumeUnit})`, 25, yPosition)
        yPosition += 5
      }
    } else if (title === 'Breastfeeding') {
      pdf.text(`Count: ${data.count} sessions`, 25, yPosition)
      yPosition += 5
      if (data.totalDuration > 0) {
        const hours = Math.floor(data.totalDuration / 60)
        const mins = Math.round(data.totalDuration % 60)
        pdf.text(`Total duration: ${hours}h ${mins}m`, 25, yPosition)
        yPosition += 5
      }
      if (data.averageDuration > 0) {
        pdf.text(`Average per session: ${Math.round(data.averageDuration)} minutes`, 25, yPosition)
        yPosition += 5
      }
    } else if (title === 'Pumping') {
      pdf.text(`Count: ${data.count} sessions`, 25, yPosition)
      yPosition += 5
      if (data.totalAmount > 0) {
        pdf.text(`Total: ${data.totalAmount.toFixed(0)} ml (${mlToOz(data.totalAmount)} ${volumeUnit})`, 25, yPosition)
        yPosition += 5
      }
      if (data.averageAmount > 0) {
        pdf.text(`Average per session: ${data.averageAmount.toFixed(0)} ml (${mlToOz(data.averageAmount)} ${volumeUnit})`, 25, yPosition)
        yPosition += 5
      }
    } else if (title === 'Sleep') {
      pdf.text(`Count: ${data.count} naps`, 25, yPosition)
      yPosition += 5
      if (data.totalDuration > 0) {
        const hours = Math.floor(data.totalDuration / 60)
        const mins = Math.round(data.totalDuration % 60)
        pdf.text(`Total: ${hours}h ${mins}m`, 25, yPosition)
        yPosition += 5
      }
      if (data.averageDuration > 0) {
        const avgMins = Math.round(data.averageDuration)
        pdf.text(`Average per nap: ${avgMins} minutes`, 25, yPosition)
        yPosition += 5
      }
    } else if (title === 'Diaper Changes') {
      pdf.text(`Total: ${data.count} changes`, 25, yPosition)
      yPosition += 5
      if (data.types) {
        pdf.text(`Wet: ${data.types.wet} | Dirty: ${data.types.dirty} | Mixed: ${data.types.mixed} | Dry: ${data.types.dry}`, 25, yPosition)
        yPosition += 5
      }
    }

    yPosition += 5
  }

  // Add sections for each activity type
  addActivitySection('Bottle Feeding', stats.feeding, volumeUnit, weightUnit)
  addActivitySection('Breastfeeding', stats.breastfeeding, volumeUnit, weightUnit)
  addActivitySection('Pumping', stats.pumping, volumeUnit, weightUnit)
  addActivitySection('Diaper Changes', stats.diaper, volumeUnit, weightUnit)
  addActivitySection('Sleep', stats.sleep, volumeUnit, weightUnit)

  if (stats.temperature.count > 0) {
    if (yPosition > 250) {
      pdf.addPage()
      yPosition = 20
    }
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.text('Temperature', 20, yPosition)
    yPosition += 6
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    const avgTemp = (stats.temperature.readings.reduce((a, b) => a + parseFloat(b), 0) / stats.temperature.count).toFixed(1)
    pdf.text(`Readings: ${stats.temperature.count} | Average: ${avgTemp}°F`, 25, yPosition)
    yPosition += 10
  }

  if (stats.growth.count > 0) {
    if (yPosition > 250) {
      pdf.addPage()
      yPosition = 20
    }
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.text('Growth', 20, yPosition)
    yPosition += 6
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    const latestGrowth = stats.growth.entries[stats.growth.entries.length - 1]
    if (latestGrowth) {
      if (latestGrowth.weight) {
        pdf.text(`Weight: ${formatWeight(latestGrowth.weight, weightUnit)}`, 25, yPosition)
        yPosition += 4
      }
      if (latestGrowth.length) {
        pdf.text(`Length: ${latestGrowth.length}"`, 25, yPosition)
        yPosition += 4
      }
      if (latestGrowth.headCircumference) {
        pdf.text(`Head Circumference: ${latestGrowth.headCircumference}"`, 25, yPosition)
        yPosition += 4
      }
      if (latestGrowth.bmi) {
        pdf.text(`BMI: ${latestGrowth.bmi}`, 25, yPosition)
        yPosition += 4
      }
    }
    yPosition += 5
  }

  if (stats.mood.count > 0) {
    if (yPosition > 250) {
      pdf.addPage()
      yPosition = 20
    }
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.text('Mood', 20, yPosition)
    yPosition += 6
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    const latestMood = stats.mood.entries[stats.mood.entries.length - 1]
    if (latestMood) {
      pdf.text(`Latest: ${latestMood.mood.charAt(0).toUpperCase() + latestMood.mood.slice(1)}`, 25, yPosition)
    }
  }

  return pdf
}

/**
 * Share PDF report using Web Share API
 */
export const sharePDFReport = async (pdf, babyName, dateRange) => {
  try {
    const pdfBlob = pdf.output('blob')
    const fileName = `${babyName}-report-${dateRange.startDate}-to-${dateRange.endDate}.pdf`

    // Check if Web Share API is available
    if (navigator.share) {
      await navigator.share({
        title: `${babyName}'s Activity Report`,
        text: `Activity report from ${formatDate(dateRange.startDate)} to ${formatDate(dateRange.endDate)}`,
        files: [new File([pdfBlob], fileName, { type: 'application/pdf' })]
      })
      return { success: true, message: 'Report shared successfully' }
    } else {
      // Fallback: download the file
      downloadPDFReport(pdf, babyName, dateRange)
      return { success: true, message: 'Report downloaded (Web Share not supported)' }
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      return { success: false, message: 'Share cancelled' }
    }
    return { success: false, message: `Error sharing report: ${error.message}` }
  }
}

/**
 * Download PDF report directly
 */
export const downloadPDFReport = (pdf, babyName, dateRange) => {
  const fileName = `${babyName}-report-${dateRange.startDate}-to-${dateRange.endDate}.pdf`
  pdf.save(fileName)
}

/**
 * Generate Medical Report PDF
 * Includes health data like medications, allergies, conditions, symptoms, vaccines, and growth
 */
export const generateMedicalReportPDF = (babyName, healthData, activities, volumeUnit = 'oz', weightUnit = 'lbs') => {
  const pdf = new jsPDF()
  let yPosition = 20

  // Helper function to check if page is full
  const addPageIfNeeded = (minSpace = 30) => {
    if (yPosition > 270 - minSpace) {
      pdf.addPage()
      yPosition = 20
    }
  }

  // Header
  pdf.setFontSize(24)
  pdf.setTextColor(40, 80, 140)
  pdf.text('Medical Report', 20, yPosition)
  yPosition += 15

  pdf.setFontSize(11)
  pdf.setTextColor(100, 100, 100)
  const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  pdf.text(`Generated: ${today}`, 20, yPosition)
  yPosition += 5
  pdf.text(`Patient: ${babyName}`, 20, yPosition)
  yPosition += 15

  // Current Growth & Vital Stats
  if (activities && activities.length > 0) {
    addPageIfNeeded(40)
    pdf.setFontSize(12)
    pdf.setTextColor(40, 80, 140)
    pdf.text('Current Health Status', 20, yPosition)
    yPosition += 8

    pdf.setFontSize(10)
    pdf.setTextColor(0, 0, 0)

    // Find most recent growth entry
    const growthEntries = activities.filter(a => a.type === 'growth').sort((a, b) => new Date(b.date) - new Date(a.date))
    if (growthEntries.length > 0) {
      const latest = growthEntries[0]
      const latestDate = new Date(latest.date).toLocaleDateString()

      pdf.text(`Weight: ${latest.weight} ${weightUnit} (as of ${latestDate})`, 25, yPosition)
      yPosition += 5

      if (latest.length) {
        pdf.text(`Length: ${latest.length}"`, 25, yPosition)
        yPosition += 5
      }

      if (latest.headCircumference) {
        pdf.text(`Head Circumference: ${latest.headCircumference}"`, 25, yPosition)
        yPosition += 5
      }

      if (latest.bmi) {
        const bmiStatus = latest.bmiCategory ? ` (${latest.bmiCategory})` : ''
        pdf.text(`BMI: ${latest.bmi.toFixed(1)}${bmiStatus}`, 25, yPosition)
        yPosition += 5
      }
    }

    // Find most recent temperature
    const tempEntries = activities.filter(a => a.type === 'temperature').sort((a, b) => new Date(b.date) - new Date(a.date))
    if (tempEntries.length > 0) {
      const latestTemp = tempEntries[0]
      const latestDate = new Date(latestTemp.date).toLocaleDateString()
      pdf.text(`Last Temperature: ${latestTemp.temperature}°F (${latestDate})`, 25, yPosition)
      yPosition += 5
    }

    yPosition += 5
  }

  // Current Medications
  if (healthData.medications && healthData.medications.length > 0) {
    addPageIfNeeded(40)
    pdf.setFontSize(12)
    pdf.setTextColor(40, 80, 140)
    pdf.text('Current Medications', 20, yPosition)
    yPosition += 8

    pdf.setFontSize(9)
    pdf.setTextColor(0, 0, 0)

    healthData.medications.forEach((med, idx) => {
      addPageIfNeeded(15)
      pdf.text(`${idx + 1}. ${med.name}`, 25, yPosition)
      yPosition += 4

      const details = []
      if (med.dosage) details.push(`Dosage: ${med.dosage}`)
      if (med.frequency) details.push(`Frequency: ${med.frequency}`)
      if (med.startDate) details.push(`Started: ${new Date(med.startDate).toLocaleDateString()}`)

      if (details.length > 0) {
        pdf.setFontSize(8)
        pdf.text(details.join(' • '), 28, yPosition)
        yPosition += 3
        pdf.setFontSize(9)
      }
      yPosition += 3
    })

    yPosition += 5
  }

  // Allergies
  if (healthData.allergies && healthData.allergies.length > 0) {
    addPageIfNeeded(40)
    pdf.setFontSize(12)
    pdf.setTextColor(40, 80, 140)
    pdf.text('Known Allergies', 20, yPosition)
    yPosition += 8

    pdf.setFontSize(9)
    pdf.setTextColor(0, 0, 0)

    healthData.allergies.forEach((allergy, idx) => {
      addPageIfNeeded(10)
      const reaction = allergy.reaction ? ` - Reaction: ${allergy.reaction}` : ''
      pdf.text(`${idx + 1}. ${allergy.name}${reaction}`, 25, yPosition)
      yPosition += 5
    })

    yPosition += 5
  }

  // Medical Conditions
  if (healthData.conditions && healthData.conditions.length > 0) {
    addPageIfNeeded(40)
    pdf.setFontSize(12)
    pdf.setTextColor(40, 80, 140)
    pdf.text('Medical Conditions', 20, yPosition)
    yPosition += 8

    pdf.setFontSize(9)
    pdf.setTextColor(0, 0, 0)

    healthData.conditions.forEach((condition, idx) => {
      addPageIfNeeded(10)
      const diagnosed = condition.diagnosed ? ` - Diagnosed: ${new Date(condition.diagnosed).toLocaleDateString()}` : ''
      pdf.text(`${idx + 1}. ${condition.name}${diagnosed}`, 25, yPosition)
      yPosition += 5
    })

    yPosition += 5
  }

  // Vaccinations
  if (healthData.vaccines && healthData.vaccines.length > 0) {
    addPageIfNeeded(40)
    pdf.setFontSize(12)
    pdf.setTextColor(40, 80, 140)
    pdf.text('Vaccinations', 20, yPosition)
    yPosition += 8

    pdf.setFontSize(9)
    pdf.setTextColor(0, 0, 0)

    healthData.vaccines.forEach((vaccine, idx) => {
      addPageIfNeeded(15)
      const givenDate = vaccine.givenDate ? new Date(vaccine.givenDate).toLocaleDateString() : 'Not yet given'
      const nextDue = vaccine.nextDueDate ? ` • Next Due: ${new Date(vaccine.nextDueDate).toLocaleDateString()}` : ''
      pdf.text(`${idx + 1}. ${vaccine.name}`, 25, yPosition)
      yPosition += 4
      pdf.setFontSize(8)
      pdf.text(`Given: ${givenDate}${nextDue}`, 28, yPosition)
      yPosition += 3
      pdf.setFontSize(9)
      yPosition += 2
    })

    yPosition += 5
  }

  // Recent Symptoms (if any)
  if (healthData.symptoms && healthData.symptoms.length > 0) {
    addPageIfNeeded(40)
    pdf.setFontSize(12)
    pdf.setTextColor(40, 80, 140)
    pdf.text('Recent Symptoms', 20, yPosition)
    yPosition += 8

    pdf.setFontSize(9)
    pdf.setTextColor(0, 0, 0)

    healthData.symptoms.slice(0, 10).forEach((symptom, idx) => {
      addPageIfNeeded(10)
      const symptomDate = new Date(symptom.date).toLocaleDateString()
      pdf.text(`${idx + 1}. ${symptom.name} (${symptom.severity}) - ${symptomDate}`, 25, yPosition)
      yPosition += 5
    })

    yPosition += 5
  }

  // Footer
  pdf.setFontSize(8)
  pdf.setTextColor(150, 150, 150)
  pdf.text('This medical report was generated from baby tracker data. Please consult with a healthcare provider for medical advice.', 20, 285)

  return pdf
}

/**
 * Download Medical Report PDF
 */
export const downloadMedicalReportPDF = (pdf, babyName) => {
  const today = new Date().toISOString().split('T')[0]
  const fileName = `${babyName}-medical-report-${today}.pdf`
  pdf.save(fileName)
}

/**
 * Share Medical Report PDF
 */
export const shareMedicalReportPDF = async (pdf, babyName) => {
  if (!navigator.share) {
    // Fallback: download the file
    downloadMedicalReportPDF(pdf, babyName)
    return { success: true, message: 'Report downloaded (Web Share not supported)' }
  }

  try {
    const blob = pdf.output('blob')

    await navigator.share({
      files: [new File([blob], `${babyName}-medical-report.pdf`, { type: 'application/pdf' })],
      title: `${babyName} Medical Report`,
      text: 'Medical report for sharing with healthcare providers'
    })

    return { success: true, message: 'Report shared successfully' }
  } catch (error) {
    if (error.name === 'AbortError') {
      return { success: false, message: 'Share cancelled' }
    }
    return { success: false, message: `Error sharing report: ${error.message}` }
  }
}
