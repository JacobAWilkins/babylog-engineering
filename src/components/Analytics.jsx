import { getTodayString } from '../utils/dateTime'
import { useState } from 'react'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ComposedChart, ReferenceLine
} from 'recharts'
import {
  aggregateByDate, getWeekDateRange, getMonthDateRange, getAllTimeeDateRange,
  getActivityLabel, getActivityIcon
} from '../utils/analytics'
import { ACTIVITY_CONFIG, MOOD_LABELS } from '../constants/activity'
import PageHeader from './PageHeader'
import AdvancedAnalytics from './AdvancedAnalytics'
import './Analytics.css'

// Map of trackable activities with their metadata and metric types
const TRACKABLE_ACTIVITIES = [
  { id: 'feeding', label: ACTIVITY_CONFIG.feeding.label, icon: ACTIVITY_CONFIG.feeding.icon, metricType: 'amount' },
  { id: 'breastfeeding', label: ACTIVITY_CONFIG.breastfeeding.label, icon: ACTIVITY_CONFIG.breastfeeding.icon, metricType: 'duration' },
  { id: 'diaper', label: ACTIVITY_CONFIG.diaper.label, icon: ACTIVITY_CONFIG.diaper.icon, metricType: 'count' },
  { id: 'pumping', label: ACTIVITY_CONFIG.pumping.label, icon: ACTIVITY_CONFIG.pumping.icon, metricType: 'amount' },
  { id: 'sleep', label: ACTIVITY_CONFIG.sleep.label, icon: ACTIVITY_CONFIG.sleep.icon, metricType: 'duration' },
  { id: 'temperature', label: ACTIVITY_CONFIG.temperature.label, icon: ACTIVITY_CONFIG.temperature.icon, metricType: 'value' },
  { id: 'growth', label: ACTIVITY_CONFIG.growth.label, icon: ACTIVITY_CONFIG.growth.icon, metricType: 'value' },
  { id: 'mood', label: ACTIVITY_CONFIG.mood.label, icon: ACTIVITY_CONFIG.mood.icon, metricType: 'value' },
  { id: 'medication', label: ACTIVITY_CONFIG.medication.label, icon: ACTIVITY_CONFIG.medication.icon, metricType: 'amount' },
]

function Analytics({ activities, volumeUnit = 'oz', onNavigateGrowth, babies, activeBabyId, onSelectBaby, onAddBaby, isPremium, onUpgrade }) {
  const [viewType, setViewType] = useState('week')
  const [selectedActivity, setSelectedActivity] = useState('feeding')
  const [baseDate, setBaseDate] = useState(new Date().toISOString().split('T')[0])
  const [showAdvanced, setShowAdvanced] = useState(false)

  const volumeUnitLabel = volumeUnit === 'ml' ? 'ml' : 'oz'

  const convertVolume = (ml) => {
    if (volumeUnit === 'ml') return Math.round(ml)
    return Math.round(ml / 29.5735)  // Convert ml to oz
  }

  const dateRange = viewType === 'week'
    ? getWeekDateRange(baseDate)
    : viewType === 'month'
      ? getMonthDateRange(baseDate)
      : getAllTimeeDateRange(activities)

  const chartData = aggregateByDate(activities, selectedActivity, dateRange)
  const activityInfo = TRACKABLE_ACTIVITIES.find(a => a.id === selectedActivity)

  // Convert chart data for display based on volumeUnit
  const displayChartData = chartData.map(item => ({
    ...item,
    total: activityInfo?.metricType === 'amount' ? convertVolume(item.total) : item.total
  }))

  const handlePrevious = () => {
    const d = new Date(baseDate)
    if (viewType === 'week') {
      d.setDate(d.getDate() - 7)
    } else {
      d.setMonth(d.getMonth() - 1)
    }
    setBaseDate(d.toISOString().split('T')[0])
  }

  const handleNext = () => {
    const d = new Date(baseDate)
    if (viewType === 'week') {
      d.setDate(d.getDate() + 7)
    } else {
      d.setMonth(d.getMonth() + 1)
    }
    setBaseDate(d.toISOString().split('T')[0])
  }

  const handleToday = () => {
    setBaseDate(getTodayString())
  }

  // Format date for chart display (MM/DD)
  const formatChartDate = (dateStr) => {
    const [year, month, day] = dateStr.split('-')
    return `${month}/${day}`
  }

  const getChartLabel = () => {
    if (viewType === 'all') {
      return 'All Time'
    }
    if (viewType === 'week') {
      const { startDate, endDate } = getWeekDateRange(baseDate)
      const [startYear, startMonth, startDay] = startDate.split('-')
      const [endYear, endMonth, endDay] = endDate.split('-')
      const startFormatted = new Date(parseInt(startYear), parseInt(startMonth) - 1, parseInt(startDay)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      const endFormatted = new Date(parseInt(endYear), parseInt(endMonth) - 1, parseInt(endDay)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      return `Week of ${startFormatted} - ${endFormatted}`
    } else {
      const [year, month] = baseDate.split('-')
      const d = new Date(parseInt(year), parseInt(month) - 1, 1)
      return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(d)
    }
  }

  const stats = {
    total: chartData.reduce((sum, d) => sum + d.count, 0),
    average: chartData.length > 0 ? (chartData.reduce((sum, d) => sum + d.count, 0) / chartData.length).toFixed(1) : 0,
    maxDaily: chartData.length > 0 ? Math.max(...chartData.map(d => d.count)) : 0,
    minDaily: chartData.filter(d => d.count > 0).length > 0 ? Math.min(...chartData.filter(d => d.count > 0).map(d => d.count)) : 0,
    totalAmount: chartData.reduce((sum, d) => sum + d.total, 0),
    maxAmount: chartData.length > 0 ? Math.max(...chartData.map(d => d.total)) : 0,
    minAmount: chartData.filter(d => d.total > 0).length > 0 ? Math.min(...chartData.filter(d => d.total > 0).map(d => d.total)) : 0,
    averageAmount: chartData.filter(d => d.total > 0).length > 0 ? (chartData.filter(d => d.total > 0).reduce((sum, d) => sum + d.total, 0) / chartData.filter(d => d.total > 0).length).toFixed(1) : 0,
    // For value-type activities (temperature, mood, growth)
    allReadings: selectedActivity === 'temperature'
      ? activities.filter(a => a.type === 'temperature' && a.date >= dateRange.startDate && a.date <= dateRange.endDate)
      : selectedActivity === 'growth'
        ? activities.filter(a => a.type === 'growth' && a.date >= dateRange.startDate && a.date <= dateRange.endDate).sort((a, b) => new Date(b.date) - new Date(a.date))
        : [],
  }

  // Calculate temperature-specific stats
  const temperatureReadings = stats.allReadings
  const tempStats = temperatureReadings.length > 0
    ? {
      latest: temperatureReadings[temperatureReadings.length - 1]?.temperature || 0,
      highest: Math.max(...temperatureReadings.map(r => r.temperature)),
      lowest: Math.min(...temperatureReadings.map(r => r.temperature)),
      average: (temperatureReadings.reduce((sum, r) => sum + r.temperature, 0) / temperatureReadings.length).toFixed(1),
      count: temperatureReadings.length,
    }
    : { latest: 0, highest: 0, lowest: 0, average: 0, count: 0 }

  // Calculate growth-specific stats
  const growthReadings = selectedActivity === 'growth' ? stats.allReadings : []
  const growthStats = growthReadings.length > 0
    ? {
      latest: growthReadings[0],
      oldest: growthReadings[growthReadings.length - 1],
      weightGain: growthReadings.length > 1
        ? (growthReadings[0].weight - growthReadings[growthReadings.length - 1].weight).toFixed(1)
        : null,
      lengthGain: growthReadings.length > 1 && growthReadings[0].length && growthReadings[growthReadings.length - 1].length
        ? (growthReadings[0].length - growthReadings[growthReadings.length - 1].length).toFixed(1)
        : null,
      headGain: growthReadings.length > 1 && growthReadings[0].headCircumference && growthReadings[growthReadings.length - 1].headCircumference
        ? (growthReadings[0].headCircumference - growthReadings[growthReadings.length - 1].headCircumference).toFixed(1)
        : null,
      count: growthReadings.length,
    }
    : { latest: null, oldest: null, weightGain: null, lengthGain: null, headGain: null, count: 0 }

  // Calculate mood-specific stats
  const moodReadings = selectedActivity === 'mood'
    ? activities.filter(a => a.type === 'mood' && a.date >= dateRange.startDate && a.date <= dateRange.endDate).sort((a, b) => new Date(b.date) - new Date(a.date))
    : []

  const moodStats = moodReadings.length > 0
    ? (() => {
      const moodCounts = { happy: 0, sad: 0, fussy: 0, calm: 0 }
      moodReadings.forEach(entry => {
        if (entry.mood && Object.prototype.hasOwnProperty.call(moodCounts, entry.mood)) {
          moodCounts[entry.mood]++
        }
      })
      const mostCommon = Object.entries(moodCounts).reduce((a, b) => b[1] > a[1] ? b : a)
      const lastMood = moodReadings[0]?.mood || null
      return {
        latest: lastMood,
        mostCommon: mostCommon[0],
        mostCommonCount: mostCommon[1],
        happy: moodCounts.happy,
        sad: moodCounts.sad,
        fussy: moodCounts.fussy,
        calm: moodCounts.calm,
        count: moodReadings.length,
      }
    })()
    : { latest: null, mostCommon: null, mostCommonCount: 0, happy: 0, sad: 0, fussy: 0, calm: 0, count: 0 }

  // Calculate medication-specific stats
  const medicationReadings = selectedActivity === 'medication'
    ? activities.filter(a => a.type === 'medication' && a.date >= dateRange.startDate && a.date <= dateRange.endDate)
    : []

  const medicationStats = medicationReadings.length > 0
    ? (() => {
      const medCounts = {}
      medicationReadings.forEach(entry => {
        if (entry.medicationName) {
          medCounts[entry.medicationName] = (medCounts[entry.medicationName] || 0) + 1
        }
      })

      // Create chart data aggregated by date and medication
      const medsByDate = {}
      medicationReadings.forEach(entry => {
        if (!medsByDate[entry.date]) {
          medsByDate[entry.date] = {}
        }
        medsByDate[entry.date][entry.medicationName] = (medsByDate[entry.date][entry.medicationName] || 0) + 1
      })

      const chartData = Object.entries(medsByDate).map(([date, meds]) => ({
        date,
        ...meds
      })).sort((a, b) => a.date.localeCompare(b.date))

      const allMedNames = Object.keys(medCounts).sort((a, b) => medCounts[b] - medCounts[a])

      return {
        byMedication: Object.entries(medCounts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
        total: medicationReadings.length,
        chartData,
        allMedNames,
      }
    })()
    : { byMedication: [], total: 0, chartData: [], allMedNames: [] }

  // Prepare growth milestone data for separate charts
  const growthChartData = {
    weight: growthReadings.map((entry, idx) => ({
      date: entry.date,
      value: entry.weight,
      percentile: entry.weightPercentile || null,
      order: growthReadings.length - idx,
    })).reverse(),
    length: growthReadings
      .filter(e => e.length)
      .map((entry, idx) => ({
        date: entry.date,
        value: entry.length,
        percentile: entry.lengthPercentile || null,
        order: growthReadings.filter(e => e.length).length - idx,
      }))
      .reverse(),
    head: growthReadings
      .filter(e => e.headCircumference)
      .map((entry, idx) => ({
        date: entry.date,
        value: entry.headCircumference,
        percentile: entry.headPercentile || null,
        order: growthReadings.filter(e => e.headCircumference).length - idx,
      }))
      .reverse(),
    bmi: growthReadings
      .filter(e => e.bmi)
      .map((entry, idx) => ({
        date: entry.date,
        value: entry.bmi,
        percentile: entry.bmiPercentile || null,
        category: entry.bmiCategory || null,
        order: growthReadings.filter(e => e.bmi).length - idx,
      }))
      .reverse(),
  }

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Track and visualize your baby's activities over time"
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={onSelectBaby}
        onAddBaby={onAddBaby}
      />
      <main className="analytics-main">
        <div className="analytics-container">
          {/* Activity Selection & Time Period */}
          <section className="analytics-section">
            <div className="controls-grid">
              <div className="control-group">
                <h3>Activity</h3>
                <div className="activity-selector">
                  {TRACKABLE_ACTIVITIES.map(activity => (
                    <button
                      key={activity.id}
                      className={`activity-select-btn ${selectedActivity === activity.id ? 'active' : ''}`}
                      onClick={() => setSelectedActivity(activity.id)}
                    >
                      <span className="icon">{activity.icon}</span>
                      <span className="label">{activity.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="control-group">
                <h3>Time Period</h3>
                <div className="date-controls">
                  <div className="view-type-selector">
                    <button
                      className={`view-btn ${viewType === 'week' ? 'active' : ''}`}
                      onClick={() => setViewType('week')}
                    >
                      Weekly
                    </button>
                    <button
                      className={`view-btn ${viewType === 'month' ? 'active' : ''}`}
                      onClick={() => setViewType('month')}
                    >
                      Monthly
                    </button>
                    <button
                      className={`view-btn ${viewType === 'all' ? 'active' : ''}`}
                      onClick={() => setViewType('all')}
                    >
                      All Time
                    </button>
                  </div>
                  {viewType !== 'all' && (
                    <div className="date-nav">
                      <button className="btn-nav" onClick={handlePrevious}>← Prev</button>
                      <span className="date-label">{getChartLabel()}</span>
                      <button className="btn-nav" onClick={handleNext}>Next →</button>
                      <button className="btn-today" onClick={handleToday}>Today</button>
                    </div>
                  )}
                  {viewType === 'all' && (
                    <div className="date-nav">
                      <span className="date-label">{getChartLabel()}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Summary & Chart Grid */}
          <div className="summary-chart-grid">
            {/* Stats Cards */}
            <section className="analytics-section">
              <h3>Summary</h3>
              <div className="stats-cards">
                {selectedActivity === 'temperature' ? (
                  <>
                    <div className="stat-card-item">
                      <div className="stat-label">Latest Temperature</div>
                      <div className="stat-value">{tempStats.latest}°F</div>
                    </div>
                    <div className="stat-card-item">
                      <div className="stat-label">Average Temperature</div>
                      <div className="stat-value">{tempStats.average}°F</div>
                    </div>
                    <div className="stat-card-item">
                      <div className="stat-label">Highest Temperature</div>
                      <div className="stat-value">{tempStats.highest}°F</div>
                    </div>
                    <div className="stat-card-item">
                      <div className="stat-label">Lowest Temperature</div>
                      <div className="stat-value">{tempStats.lowest}°F</div>
                    </div>
                    <div className="stat-card-item">
                      <div className="stat-label">Total Readings</div>
                      <div className="stat-value">{tempStats.count}</div>
                    </div>
                  </>
                ) : selectedActivity === 'growth' ? (
                  <>
                    <div className="stat-card-item">
                      <div className="stat-label">Latest Weight</div>
                      <div className="stat-value">{growthStats.latest?.weight}lbs</div>
                    </div>
                    {growthStats.weightGain !== null && (
                      <div className="stat-card-item">
                        <div className="stat-label">Weight Gain</div>
                        <div className="stat-value">{growthStats.weightGain}lbs</div>
                      </div>
                    )}
                    {growthStats.latest?.length && (
                      <div className="stat-card-item">
                        <div className="stat-label">Latest Length</div>
                        <div className="stat-value">{growthStats.latest.length}"</div>
                      </div>
                    )}
                    {growthStats.lengthGain !== null && (
                      <div className="stat-card-item">
                        <div className="stat-label">Length Gain</div>
                        <div className="stat-value">{growthStats.lengthGain}"</div>
                      </div>
                    )}
                    {growthStats.latest?.headCircumference && (
                      <div className="stat-card-item">
                        <div className="stat-label">Latest Head Circumference</div>
                        <div className="stat-value">{growthStats.latest.headCircumference}"</div>
                      </div>
                    )}
                    {growthStats.headGain !== null && (
                      <div className="stat-card-item">
                        <div className="stat-label">Head Circumference Gain</div>
                        <div className="stat-value">{growthStats.headGain}"</div>
                      </div>
                    )}
                    {growthStats.latest?.bmi && (
                      <div className="stat-card-item">
                        <div className="stat-label">Latest BMI</div>
                        <div className="stat-value">{growthStats.latest.bmi.toFixed(1)}</div>
                      </div>
                    )}
                    {growthStats.latest?.bmiCategory && (
                      <div className="stat-card-item">
                        <div className="stat-label">BMI Category</div>
                        <div className="stat-value">{growthStats.latest.bmiCategory}</div>
                      </div>
                    )}
                    <div className="stat-card-item">
                      <div className="stat-label">Total Measurements</div>
                      <div className="stat-value">{growthStats.count}</div>
                    </div>
                  </>
                ) : selectedActivity === 'mood' ? (
                  <>
                    {moodStats.count > 0 ? (
                      <>
                        <div className="stat-card-item">
                          <div className="stat-label">Latest Mood</div>
                          <div className="stat-value">
                            {moodStats.latest ? MOOD_LABELS[moodStats.latest] : 'No data'}
                          </div>
                        </div>
                        <div className="stat-card-item">
                          <div className="stat-label">Most Common Mood</div>
                          <div className="stat-value">
                            {MOOD_LABELS[moodStats.mostCommon]} ({moodStats.mostCommonCount})
                          </div>
                        </div>
                        <div className="stat-card-item">
                          <div className="stat-label">😊 Happy</div>
                          <div className="stat-value">{moodStats.happy}</div>
                        </div>
                        <div className="stat-card-item">
                          <div className="stat-label">😌 Calm</div>
                          <div className="stat-value">{moodStats.calm}</div>
                        </div>
                        <div className="stat-card-item">
                          <div className="stat-label">😤 Fussy</div>
                          <div className="stat-value">{moodStats.fussy}</div>
                        </div>
                        <div className="stat-card-item">
                          <div className="stat-label">😢 Sad</div>
                          <div className="stat-value">{moodStats.sad}</div>
                        </div>
                        <div className="stat-card-item">
                          <div className="stat-label">Total Mood Entries</div>
                          <div className="stat-value">{moodStats.count}</div>
                        </div>
                      </>
                    ) : (
                      <div className="stat-card-item">
                        <div className="stat-label">No mood data</div>
                        <div className="stat-value">-</div>
                      </div>
                    )}
                  </>
                ) : selectedActivity === 'medication' ? (
                  <>
                    {medicationStats.total > 0 ? (
                      <>
                        <div className="stat-card-item">
                          <div className="stat-label">Total Dosages</div>
                          <div className="stat-value">{medicationStats.total}</div>
                        </div>
                        {medicationStats.byMedication.map((med) => (
                          <div key={med.name} className="stat-card-item">
                            <div className="stat-label">{med.name}</div>
                            <div className="stat-value">{med.count}</div>
                          </div>
                        ))}
                      </>
                    ) : (
                      <div className="stat-card-item">
                        <div className="stat-label">No medication data</div>
                        <div className="stat-value">-</div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="stat-card-item">
                      <div className="stat-label">Total Activities</div>
                      <div className="stat-value">{stats.total}</div>
                    </div>
                    <div className="stat-card-item">
                      <div className="stat-label">Daily Average</div>
                      <div className="stat-value">{stats.average}</div>
                    </div>
                    {selectedActivity === 'diaper' && (
                      <>
                        <div className="stat-card-item">
                          <div className="stat-label">Max Daily Total</div>
                          <div className="stat-value">{stats.maxDaily}</div>
                        </div>
                        <div className="stat-card-item">
                          <div className="stat-label">Min Daily Total</div>
                          <div className="stat-value">{stats.minDaily}</div>
                        </div>
                      </>
                    )}
                    {activityInfo?.metricType !== 'count' && (
                      <>
                        <div className="stat-card-item">
                          <div className="stat-label">Total Amount</div>
                          <div className="stat-value">
                            {activityInfo?.metricType === 'amount' ? `${convertVolume(stats.totalAmount)}${volumeUnitLabel}` : `${Math.floor(stats.totalAmount)}m`}
                          </div>
                        </div>
                        <div className="stat-card-item">
                          <div className="stat-label">Max Daily Amount</div>
                          <div className="stat-value">
                            {activityInfo?.metricType === 'amount' ? `${convertVolume(stats.maxAmount)}${volumeUnitLabel}` : `${Math.floor(stats.maxAmount)}m`}
                          </div>
                        </div>
                        <div className="stat-card-item">
                          <div className="stat-label">Min Daily Amount</div>
                          <div className="stat-value">
                            {activityInfo?.metricType === 'amount' ? `${convertVolume(stats.minAmount)}${volumeUnitLabel}` : `${Math.floor(stats.minAmount)}m`}
                          </div>
                        </div>
                        <div className="stat-card-item">
                          <div className="stat-label">Avg Daily Amount</div>
                          <div className="stat-value">
                            {activityInfo?.metricType === 'amount' ? `${convertVolume(stats.averageAmount)}${volumeUnitLabel}` : `${Math.floor(stats.averageAmount)}m`}
                          </div>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            </section>

            {/* Chart */}
            <section className="analytics-section chart-section">
              <h3>
                {activityInfo?.icon} Over Time
              </h3>

              {selectedActivity === 'medication' ? (
                medicationStats.chartData.length > 0 ? (
                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={medicationStats.chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e0e6ed" />
                        <XAxis
                          dataKey="date"
                          stroke="#7f8c8d"
                          tick={{ fontSize: 12 }}
                          tickFormatter={formatChartDate}
                        />
                        <YAxis stroke="#7f8c8d" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#fff',
                            border: '1px solid #e0e6ed',
                            borderRadius: '8px',
                          }}
                          formatter={(value) => value ? `${value} dose(s)` : '-'}
                        />
                        <Legend />
                        {medicationStats.allMedNames.map((medName, idx) => {
                          const colors = ['#a78bfa', '#f472b6', '#4f46e5', '#ec4899', '#8b5cf6', '#06b6d4']
                          const color = colors[idx % colors.length]
                          return (
                            <Line
                              key={medName}
                              type="monotone"
                              dataKey={medName}
                              stroke={color}
                              strokeWidth={2}
                              dot={{ fill: color, r: 4 }}
                              name={medName}
                              connectNulls
                            />
                          )
                        })}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="empty-chart">
                    <p>No medication data available for this period</p>
                  </div>
                )
              ) : selectedActivity === 'growth' ? (
                <div className="growth-charts-container">
                  {/* WHO Growth Charts Callout */}
                  <div className="growth-chart-callout">
                    <div className="callout-content">
                      <h4>📏 View WHO Growth Percentile Charts</h4>
                      <p>
                        See your baby's growth plotted against WHO standards with detailed percentile curves,
                        growth insights, and health recommendations.
                      </p>
                      <button className="btn-primary growth-chart-btn" onClick={onNavigateGrowth}>
                        Open WHO Growth Charts →
                      </button>
                    </div>
                  </div>

                  {/* Weight Chart */}
                  {growthChartData.weight.length > 0 && (
                    <div className="growth-chart">
                      <h4>Weight (lbs)</h4>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={growthChartData.weight}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e0e6ed" />
                          <XAxis
                            dataKey="date"
                            stroke="#7f8c8d"
                            tick={{ fontSize: 12 }}
                            tickFormatter={formatChartDate}
                          />
                          <YAxis stroke="#7f8c8d" yAxisId="left" />
                          <YAxis stroke="#a8a8a8" yAxisId="right" orientation="right" />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#fff',
                              border: '1px solid #e0e6ed',
                              borderRadius: '8px',
                            }}
                            formatter={(value, name) => {
                              if (name === 'percentile') return `${value}th percentile`
                              return `${value} lbs`
                            }}
                          />
                          <ReferenceLine yAxisId="right" y={25} stroke="#e5e7eb" strokeWidth={1} strokeDasharray="3 3" />
                          <ReferenceLine yAxisId="right" y={50} stroke="#d1d5db" strokeWidth={2} label={{ value: '50th', position: 'insideRight', offset: -5, fill: '#9ca3af', fontSize: 11 }} />
                          <ReferenceLine yAxisId="right" y={75} stroke="#e5e7eb" strokeWidth={1} strokeDasharray="3 3" />
                          <Legend />
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="value"
                            stroke="#6366f1"
                            name="Weight"
                            strokeWidth={2}
                            dot={{ fill: '#6366f1', r: 4 }}
                          />
                          {growthChartData.weight.some(d => d.percentile) && (
                            <Line
                              yAxisId="right"
                              type="monotone"
                              dataKey="percentile"
                              stroke="#ec4899"
                              name="Percentile"
                              strokeWidth={2}
                              dot={{ fill: '#ec4899', r: 4 }}
                              strokeDasharray="5 5"
                            />
                          )}
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* Length Chart */}
                  {growthChartData.length.length > 0 && (
                    <div className="growth-chart">
                      <h4>Length (inches)</h4>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={growthChartData.length}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e0e6ed" />
                          <XAxis
                            dataKey="date"
                            stroke="#7f8c8d"
                            tick={{ fontSize: 12 }}
                            tickFormatter={formatChartDate}
                          />
                          <YAxis stroke="#7f8c8d" yAxisId="left" />
                          <YAxis stroke="#a8a8a8" yAxisId="right" orientation="right" />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#fff',
                              border: '1px solid #e0e6ed',
                              borderRadius: '8px',
                            }}
                            formatter={(value, name) => {
                              if (name === 'percentile') return `${value}th percentile`
                              return `${value}"`
                            }}
                          />
                          <ReferenceLine yAxisId="right" y={25} stroke="#e5e7eb" strokeWidth={1} strokeDasharray="3 3" />
                          <ReferenceLine yAxisId="right" y={50} stroke="#d1d5db" strokeWidth={2} label={{ value: '50th', position: 'insideRight', offset: -5, fill: '#9ca3af', fontSize: 11 }} />
                          <ReferenceLine yAxisId="right" y={75} stroke="#e5e7eb" strokeWidth={1} strokeDasharray="3 3" />
                          <Legend />
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="value"
                            stroke="#06b6d4"
                            name="Length"
                            strokeWidth={2}
                            dot={{ fill: '#06b6d4', r: 4 }}
                          />
                          {growthChartData.length.some(d => d.percentile) && (
                            <Line
                              yAxisId="right"
                              type="monotone"
                              dataKey="percentile"
                              stroke="#f59e0b"
                              name="Percentile"
                              strokeWidth={2}
                              dot={{ fill: '#f59e0b', r: 4 }}
                              strokeDasharray="5 5"
                            />
                          )}
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* Head Circumference Chart */}
                  {growthChartData.head.length > 0 && (
                    <div className="growth-chart">
                      <h4>Head Circumference (inches)</h4>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={growthChartData.head}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e0e6ed" />
                          <XAxis
                            dataKey="date"
                            stroke="#7f8c8d"
                            tick={{ fontSize: 12 }}
                            tickFormatter={formatChartDate}
                          />
                          <YAxis stroke="#7f8c8d" yAxisId="left" />
                          <YAxis stroke="#a8a8a8" yAxisId="right" orientation="right" />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#fff',
                              border: '1px solid #e0e6ed',
                              borderRadius: '8px',
                            }}
                            formatter={(value, name) => {
                              if (name === 'percentile') return `${value}th percentile`
                              return `${value}"`
                            }}
                          />
                          <ReferenceLine yAxisId="right" y={25} stroke="#e5e7eb" strokeWidth={1} strokeDasharray="3 3" />
                          <ReferenceLine yAxisId="right" y={50} stroke="#d1d5db" strokeWidth={2} label={{ value: '50th', position: 'insideRight', offset: -5, fill: '#9ca3af', fontSize: 11 }} />
                          <ReferenceLine yAxisId="right" y={75} stroke="#e5e7eb" strokeWidth={1} strokeDasharray="3 3" />
                          <Legend />
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="value"
                            stroke="#10b981"
                            name="Head Circumference"
                            strokeWidth={2}
                            dot={{ fill: '#10b981', r: 4 }}
                          />
                          {growthChartData.head.some(d => d.percentile) && (
                            <Line
                              yAxisId="right"
                              type="monotone"
                              dataKey="percentile"
                              stroke="#8b5cf6"
                              name="Percentile"
                              strokeWidth={2}
                              dot={{ fill: '#8b5cf6', r: 4 }}
                              strokeDasharray="5 5"
                            />
                          )}
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* BMI Chart */}
                  {growthChartData.bmi.length > 0 && (
                    <div className="growth-chart">
                      <h4>BMI</h4>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={growthChartData.bmi}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e0e6ed" />
                          <XAxis
                            dataKey="date"
                            stroke="#7f8c8d"
                            tick={{ fontSize: 12 }}
                            tickFormatter={formatChartDate}
                          />
                          <YAxis stroke="#7f8c8d" yAxisId="left" />
                          <YAxis stroke="#a8a8a8" yAxisId="right" orientation="right" />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#fff',
                              border: '1px solid #e0e6ed',
                              borderRadius: '8px',
                            }}
                            formatter={(value, name) => {
                              if (name === 'percentile') return `${value}th percentile`
                              return `${parseFloat(value).toFixed(1)}`
                            }}
                          />
                          <ReferenceLine yAxisId="right" y={25} stroke="#e5e7eb" strokeWidth={1} strokeDasharray="3 3" />
                          <ReferenceLine yAxisId="right" y={50} stroke="#d1d5db" strokeWidth={2} label={{ value: '50th', position: 'insideRight', offset: -5, fill: '#9ca3af', fontSize: 11 }} />
                          <ReferenceLine yAxisId="right" y={75} stroke="#e5e7eb" strokeWidth={1} strokeDasharray="3 3" />
                          <Legend />
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="value"
                            stroke="#f97316"
                            name="BMI"
                            strokeWidth={2}
                            dot={{ fill: '#f97316', r: 4 }}
                          />
                          {growthChartData.bmi.some(d => d.percentile) && (
                            <Line
                              yAxisId="right"
                              type="monotone"
                              dataKey="percentile"
                              stroke="#ef4444"
                              name="Percentile"
                              strokeWidth={2}
                              dot={{ fill: '#ef4444', r: 4 }}
                              strokeDasharray="5 5"
                            />
                          )}
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {chartData.length === 0 ? (
                    <div className="empty-chart">
                      <p>No data available for this period</p>
                    </div>
                  ) : (
                    <div className="chart-container">
                      <ResponsiveContainer width="100%" height={300}>
                        {activityInfo?.metricType === 'count' ? (
                          <BarChart data={displayChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e0e6ed" />
                            <XAxis
                              dataKey="date"
                              stroke="#7f8c8d"
                              tick={{ fontSize: 12 }}
                              tickFormatter={formatChartDate}
                            />
                            <YAxis stroke="#7f8c8d" />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#fff',
                                border: '1px solid #e0e6ed',
                                borderRadius: '8px',
                              }}
                            />
                            <Bar dataKey="count" fill="#ff6b9d" radius={[8, 8, 0, 0]} />
                          </BarChart>
                        ) : (
                          <ComposedChart data={displayChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e0e6ed" />
                            <XAxis
                              dataKey="date"
                              stroke="#7f8c8d"
                              tick={{ fontSize: 12 }}
                              tickFormatter={formatChartDate}
                            />
                            <YAxis stroke="#7f8c8d" />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#fff',
                                border: '1px solid #e0e6ed',
                                borderRadius: '8px',
                              }}
                            />
                            <Legend />
                            <Line
                              type="monotone"
                              dataKey="count"
                              stroke="#ff6b9d"
                              name="Count"
                              strokeWidth={2}
                              dot={{ fill: '#ff6b9d', r: 4 }}
                            />
                            <Bar
                              dataKey="total"
                              fill="#c06c84"
                              name={activityInfo?.metricType === 'amount' ? `Amount (${volumeUnitLabel})` : 'Duration (min)'}
                              radius={[8, 8, 0, 0]}
                            />
                          </ComposedChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          {/* Diaper Breakdown - Only show for diaper activity */}
          {selectedActivity === 'diaper' && (
            <section className="analytics-section">
              <h2>Diaper Type Breakdown</h2>
              <div className="diaper-breakdown">
                {(() => {
                  const filtered = activities.filter(a =>
                    a.type === 'diaper' &&
                    a.date >= dateRange.startDate &&
                    a.date <= dateRange.endDate
                  )

                  // Calculate daily stats for each diaper type
                  const getDailyStats = (diaperType) => {
                    const dailyCount = {}
                    filtered.filter(a => a.diaperType === diaperType).forEach(a => {
                      if (!dailyCount[a.date]) {
                        dailyCount[a.date] = 0
                      }
                      dailyCount[a.date]++
                    })
                    const counts = Object.values(dailyCount)
                    return {
                      total: counts.reduce((sum, c) => sum + c, 0),
                      average: counts.length > 0 ? (counts.reduce((sum, c) => sum + c, 0) / counts.length).toFixed(1) : 0,
                      max: counts.length > 0 ? Math.max(...counts) : 0,
                      min: counts.length > 0 ? Math.min(...counts) : 0,
                    }
                  }

                  const counts = {
                    wet: filtered.filter(a => a.diaperType === 'wet').length,
                    dirty: filtered.filter(a => a.diaperType === 'dirty').length,
                    mixed: filtered.filter(a => a.diaperType === 'mixed').length,
                    dry: filtered.filter(a => a.diaperType === 'dry').length,
                  }
                  const total = filtered.length

                  return (
                    <div className="breakdown-items">
                      {[
                        { type: 'wet', label: 'Wet', emoji: '💧', color: '#4ecdc4' },
                        { type: 'dirty', label: 'Dirty', emoji: '💩', color: '#ff9999' },
                        { type: 'mixed', label: 'Mixed', emoji: '💧💩', color: '#ffb366' },
                        { type: 'dry', label: 'Dry', emoji: '✨', color: '#b3d9ff' },
                      ].map(item => {
                        const stats = getDailyStats(item.type)
                        return (
                          <div key={item.type} className="breakdown-item">
                            <div className="breakdown-header">
                              <span className="breakdown-emoji">{item.emoji}</span>
                              <span className="breakdown-label">{item.label}</span>
                            </div>
                            <div className="breakdown-stats">
                              <div className="breakdown-count">{counts[item.type]}</div>
                              <div className="breakdown-bar">
                                <div
                                  className="breakdown-fill"
                                  style={{
                                    width: total > 0 ? `${(counts[item.type] / total) * 100}%` : '0%',
                                    backgroundColor: item.color,
                                  }}
                                />
                              </div>
                              <div className="breakdown-percent">
                                {total > 0 ? `${((counts[item.type] / total) * 100).toFixed(1)}%` : '0%'}
                              </div>
                            </div>
                            {counts[item.type] > 0 && (
                              <div className="diaper-stats-mini">
                                <span className="stat-mini">Avg: {stats.average}</span>
                                <span className="stat-mini">Max: {stats.max}</span>
                                <span className="stat-mini">Min: {stats.min}</span>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )
                })()}
              </div>
            </section>
          )}

          {/* Advanced Analytics Section - Premium */}
          <section className="analytics-section">
            <div className="advanced-analytics-toggle">
              <button
                className={`btn-advanced ${showAdvanced ? 'active' : ''}`}
                onClick={() => {
                  if (!isPremium) {
                    onUpgrade()
                  } else {
                    setShowAdvanced(!showAdvanced)
                  }
                }}
              >
                {!isPremium && <span className="premium-lock">✨</span>}
                <span>{showAdvanced ? '📊 Hide' : '📈 Show'} Advanced Analytics</span>
                {!isPremium && <span className="premium-badge-small">Premium</span>}
              </button>
            </div>

            {showAdvanced && isPremium && (
              <AdvancedAnalytics
                selectedBaby={babies?.find(b => b.id === activeBabyId)}
                activities={activities}
              />
            )}

            {showAdvanced && !isPremium && (
              <div className="premium-gate-analytics">
                <div className="gate-content">
                  <div className="gate-icon">✨</div>
                  <h3>Unlock Advanced Analytics</h3>
                  <p>Get AI-powered insights, trend analysis, and professional reports</p>
                  <div className="gate-features">
                    <div className="gate-feature">
                      <span className="feature-icon">🧠</span>
                      <div className="feature-text">
                        <strong>Smart Insights</strong>
                        <p>AI discovers patterns in your data</p>
                      </div>
                    </div>
                    <div className="gate-feature">
                      <span className="feature-icon">📈</span>
                      <div className="feature-text">
                        <strong>Trend Forecasts</strong>
                        <p>Predict future patterns and changes</p>
                      </div>
                    </div>
                    <div className="gate-feature">
                      <span className="feature-icon">📊</span>
                      <div className="feature-text">
                        <strong>Period Comparisons</strong>
                        <p>Week-over-week analysis</p>
                      </div>
                    </div>
                    <div className="gate-feature">
                      <span className="feature-icon">📥</span>
                      <div className="feature-text">
                        <strong>Data Export</strong>
                        <p>CSV and PDF reports for doctors</p>
                      </div>
                    </div>
                  </div>
                  <button
                    className="btn-premium-upgrade"
                    onClick={onUpgrade}
                  >
                    <span className="upgrade-icon">✨</span>
                    Upgrade to Premium
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Detailed Table */}
          <section className="analytics-section">
            <h2>Detailed View</h2>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Count</th>
                    {activityInfo?.metricType !== 'count' && (
                      <th>{activityInfo?.metricType === 'amount' ? `Total (${volumeUnitLabel})` : 'Duration (min)'}</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {chartData.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="empty-cell">No data available</td>
                    </tr>
                  ) : (
                    chartData.map((row) => (
                      <tr key={row.date} className={row.count === 0 ? 'empty-row' : ''}>
                        <td className="date-cell">
                          {new Date(row.date + 'T00:00:00').toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </td>
                        <td className="count-cell">{row.count}</td>
                        {activityInfo?.metricType !== 'count' && (
                          <td className="amount-cell">
                            {row.total > 0 ? convertVolume(row.total) : '-'}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </>
  )
}

export default Analytics
