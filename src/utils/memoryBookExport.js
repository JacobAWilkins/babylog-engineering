/**
 * Memory Book Export - Generate PDF baby book
 */

import { getTodayString } from './dateTime'

/**
 * Generate a simple PDF-like memory book export
 * Note: For a full PDF solution, you would integrate jsPDF library
 * This creates an HTML export that can be printed to PDF
 */
export const generateMemoryBookHTML = (activities, photos, babyProfile, dateRange) => {
  const { start, end } = dateRange
  const photosWithActivity = photos.map(photo => {
    const activity = activities.find(a => a.id === photo.activityId)
    return { ...photo, activity }
  })

  const milestonePhotos = photosWithActivity.filter(p => p.milestone)
  const regularPhotos = photosWithActivity.filter(p => !p.milestone)

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${babyProfile.name}'s Memory Book</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Georgia', serif;
      line-height: 1.6;
      color: #333;
      background: #fff;
    }
    
    .page {
      max-width: 8.5in;
      margin: 0 auto;
      padding: 0.75in;
      background: white;
      page-break-after: always;
    }
    
    .cover-page {
      height: 11in;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }
    
    .cover-page h1 {
      font-size: 48px;
      margin-bottom: 20px;
      font-weight: bold;
    }
    
    .cover-page .baby-name {
      font-size: 72px;
      margin: 30px 0;
      font-family: 'Brush Script MT', cursive;
    }
    
    .cover-page .date-range {
      font-size: 24px;
      margin-top: 20px;
      opacity: 0.9;
    }
    
    .cover-page .photo-count {
      font-size: 18px;
      margin-top: 40px;
      opacity: 0.8;
    }
    
    h2 {
      font-size: 32px;
      margin-bottom: 30px;
      color: #667eea;
      border-bottom: 3px solid #667eea;
      padding-bottom: 10px;
    }
    
    h3 {
      font-size: 24px;
      margin: 30px 0 15px 0;
      color: #764ba2;
    }
    
    .milestone-section {
      margin: 40px 0;
    }
    
    .milestone-item {
      margin: 30px 0;
      padding: 20px;
      background: #f8f9ff;
      border-left: 4px solid #ffc107;
      border-radius: 8px;
    }
    
    .milestone-title {
      font-size: 20px;
      font-weight: bold;
      color: #333;
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    
    .milestone-date {
      font-size: 14px;
      color: #666;
      margin-bottom: 15px;
    }
    
    .milestone-photo {
      width: 100%;
      max-width: 500px;
      height: auto;
      border-radius: 8px;
      margin: 15px 0;
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    }
    
    .milestone-caption {
      font-style: italic;
      color: #555;
      margin-top: 10px;
    }
    
    .photo-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 20px;
      margin: 30px 0;
    }
    
    .photo-item {
      break-inside: avoid;
    }
    
    .photo-item img {
      width: 100%;
      height: auto;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    
    .photo-item .caption {
      font-size: 14px;
      color: #666;
      margin-top: 8px;
      text-align: center;
    }
    
    .stats-summary {
      background: #f5f5f5;
      padding: 20px;
      border-radius: 8px;
      margin: 30px 0;
    }
    
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 15px;
      margin-top: 15px;
    }
    
    .stat-box {
      text-align: center;
      padding: 15px;
      background: white;
      border-radius: 6px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.05);
    }
    
    .stat-value {
      font-size: 28px;
      font-weight: bold;
      color: #667eea;
    }
    
    .stat-label {
      font-size: 12px;
      color: #666;
      text-transform: uppercase;
      margin-top: 5px;
    }
    
    .footer {
      text-align: center;
      margin-top: 50px;
      padding-top: 20px;
      border-top: 1px solid #ddd;
      color: #999;
      font-size: 12px;
    }
    
    @media print {
      .page {
        margin: 0;
        padding: 0.5in;
      }
      
      @page {
        size: letter;
        margin: 0;
      }
    }
  </style>
</head>
<body>
  <!-- Cover Page -->
  <div class="page cover-page">
    <h1>💕 Memory Book 💕</h1>
    <div class="baby-name">${babyProfile.name}</div>
    <div class="date-range">${formatDate(start)} - ${formatDate(end)}</div>
    <div class="photo-count">${photos.length} Precious Moments Captured</div>
  </div>
  
  <!-- Milestones Page -->
  ${milestonePhotos.length > 0 ? `
  <div class="page">
    <h2>🎉 Special Milestones</h2>
    <div class="milestone-section">
      ${milestonePhotos.map(photo => `
        <div class="milestone-item">
          <div class="milestone-title">
            🌟 ${photo.milestone}
          </div>
          <div class="milestone-date">
            ${formatDate(photo.activityDate)} • ${formatTime(photo.activityTime)}
          </div>
          ${photo.image ? `<img src="${photo.image}" alt="${photo.milestone}" class="milestone-photo">` : ''}
          ${photo.caption ? `<div class="milestone-caption">"${photo.caption}"</div>` : ''}
        </div>
      `).join('')}
    </div>
  </div>
  ` : ''}
  
  <!-- Photos Page -->
  ${regularPhotos.length > 0 ? `
  <div class="page">
    <h2>📸 Photo Memories</h2>
    <div class="photo-grid">
      ${regularPhotos.slice(0, 16).map(photo => `
        <div class="photo-item">
          ${photo.image ? `<img src="${photo.image}" alt="Memory">` : ''}
          <div class="caption">
            ${formatDate(photo.activityDate)}
            ${photo.caption ? `<br>"${photo.caption}"` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  </div>
  ` : ''}
  
  <!-- Stats Summary Page -->
  <div class="page">
    <h2>📊 Summary</h2>
    <div class="stats-summary">
      <h3>Activity Statistics</h3>
      <div class="stats-grid">
        <div class="stat-box">
          <div class="stat-value">${activities.filter(a => a.type === 'feeding' || a.type === 'breastfeeding').length}</div>
          <div class="stat-label">Feedings</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${activities.filter(a => a.type === 'diaper').length}</div>
          <div class="stat-label">Diaper Changes</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${activities.filter(a => a.type === 'sleep').length}</div>
          <div class="stat-label">Sleep Sessions</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${photos.length}</div>
          <div class="stat-label">Photos</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${milestonePhotos.length}</div>
          <div class="stat-label">Milestones</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${Math.ceil((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24))}</div>
          <div class="stat-label">Days</div>
        </div>
      </div>
    </div>
    
    <div class="footer">
      Created with BabyLog 💕<br>
      ${new Date().toLocaleDateString()}
    </div>
  </div>
</body>
</html>
  `

  return html
}

/**
 * Format date helper
 */
const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

/**
 * Format time helper
 */
const formatTime = (timeStr) => {
  if (!timeStr) return ''
  const [hours, minutes] = timeStr.split(':')
  const hour = parseInt(hours)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12
  return `${displayHour}:${minutes} ${ampm}`
}

/**
 * Export memory book to new window for printing
 */
export const exportMemoryBook = (activities, photos, babyProfile, dateRange) => {
  const html = generateMemoryBookHTML(activities, photos, babyProfile, dateRange)
  const printWindow = window.open('', '_blank')
  printWindow.document.write(html)
  printWindow.document.close()

  // Wait for images to load before printing
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.print()
    }, 500)
  }
}

/**
 * Download memory book as HTML file
 */
export const downloadMemoryBookHTML = (activities, photos, babyProfile, dateRange) => {
  const html = generateMemoryBookHTML(activities, photos, babyProfile, dateRange)
  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${babyProfile.name}-memory-book-${getTodayString()}.html`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
