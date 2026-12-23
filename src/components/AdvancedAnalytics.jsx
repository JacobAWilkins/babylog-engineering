import { getTodayString } from '../utils/dateTime'
import React, { useState, useMemo } from 'react'
import './AdvancedAnalytics.css'
import {
  generateSmartInsights,
  detectTrend,
  forecastNextWeek,
  comparePeriods,
  calculateSleepQualityScore,
  correlateSleepAndFeeding,
  detectAnomalies,
  exportToCSV
} from '../utils/advancedAnalytics'

const analyzeSleepTrend = (activities) => {
  const sleepByDay = {}
  activities
    .filter(a => a.type === 'sleep')
    .forEach(activity => {
      sleepByDay[activity.date] = (sleepByDay[activity.date] || 0) + (parseFloat(activity.duration) || 0)
    })

  const data = Object.keys(sleepByDay)
    .sort()
    .slice(-14)
    .map(date => ({ date, value: sleepByDay[date] }))

  return detectTrend(data)
}

const analyzeFeedingTrend = (activities) => {
  const feedingByDay = {}
  activities
    .filter(a => a.type === 'feeding')
    .forEach(activity => {
      feedingByDay[activity.date] = (feedingByDay[activity.date] || 0) + (parseFloat(activity.amount) || 0)
    })

  const data = Object.keys(feedingByDay)
    .sort()
    .slice(-14)
    .map(date => ({ date, value: feedingByDay[date] }))

  return detectTrend(data)
}

const analyzeWeightTrend = (activities) => {
  const weightData = activities
    .filter(a => a.type === 'weight')
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-10)
    .map(a => ({ date: a.date, value: parseFloat(a.weight) || 0 }))

  return detectTrend(weightData)
}

const compareLastTwoWeeks = (activities) => {
  const now = new Date()
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)

  const thisWeek = activities
    .filter(a => new Date(a.date) >= oneWeekAgo && a.type === 'sleep')
    .map(a => ({ value: parseFloat(a.duration) || 0 }))

  const lastWeek = activities
    .filter(a => new Date(a.date) >= twoWeeksAgo && new Date(a.date) < oneWeekAgo && a.type === 'sleep')
    .map(a => ({ value: parseFloat(a.duration) || 0 }))

  return comparePeriods(thisWeek, lastWeek, 'sleep')
}

function AdvancedAnalytics({ selectedBaby, activities }) {
  const [activeTab, setActiveTab] = useState('insights')
  const { insights, sleepQuality, trends, comparisons } = useMemo(() => {
    if (!selectedBaby || !activities.length) {
      return { insights: [], sleepQuality: null, trends: {}, comparisons: {} }
    }
    const sleepActivities = activities.filter(a => a.type === 'sleep')
    return {
      insights: generateSmartInsights(activities, selectedBaby),
      sleepQuality: calculateSleepQualityScore(sleepActivities, selectedBaby.birthDate),
      trends: {
        sleep: analyzeSleepTrend(activities),
        feeding: analyzeFeedingTrend(activities),
        weight: analyzeWeightTrend(activities),
      },
      comparisons: { week: compareLastTwoWeeks(activities) },
    }
  }, [selectedBaby, activities])

  const handleExportCSV = () => {
    const csv = exportToCSV(activities, selectedBaby)
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${selectedBaby.name}_data_${getTodayString()}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const handleExportPDF = () => {
    // TODO: Implement PDF export with charts
    alert('PDF export will be available soon!')
  }

  const renderInsightsTab = () => (
    <div className="insights-tab">
      <div className="insights-header">
        <h3>🧠 AI-Generated Insights</h3>
        <p>Patterns and discoveries from your baby's data</p>
      </div>

      {insights.length === 0 ? (
        <div className="no-insights">
          <div className="no-insights-icon">📊</div>
          <h4>Not enough data yet</h4>
          <p>Keep tracking activities to unlock personalized insights</p>
        </div>
      ) : (
        <div className="insights-grid">
          {insights.map((insight, index) => (
            <div key={index} className={`insight-card insight-${insight.type}`}>
              <div className="insight-icon">{insight.icon}</div>
              <div className="insight-content">
                <div className="insight-category">{insight.category}</div>
                <div className="insight-message">{insight.message}</div>
                <div className={`insight-trend trend-${insight.trend}`}>
                  {insight.trend === 'good' && '✓ Looking good'}
                  {insight.trend === 'concerning' && '⚠ Needs attention'}
                  {insight.trend === 'increasing' && '↗ Increasing'}
                  {insight.trend === 'decreasing' && '↘ Decreasing'}
                  {insight.trend === 'pattern' && '🔍 Pattern detected'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {sleepQuality && (
        <div className="sleep-quality-section">
          <h3>😴 Sleep Quality Score</h3>
          <div className="quality-score-card">
            <div className="score-circle">
              <svg viewBox="0 0 200 200" className="score-svg">
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke="#e5e7eb"
                  strokeWidth="20"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="80"
                  fill="none"
                  stroke={sleepQuality.score >= 80 ? '#10b981' : sleepQuality.score >= 60 ? '#f59e0b' : '#ef4444'}
                  strokeWidth="20"
                  strokeDasharray={`${(sleepQuality.score / 100) * 502} 502`}
                  strokeLinecap="round"
                  transform="rotate(-90 100 100)"
                />
                <text x="100" y="100" textAnchor="middle" dy="10" className="score-text">
                  {sleepQuality.score}
                </text>
                <text x="100" y="130" textAnchor="middle" className="score-grade">
                  Grade {sleepQuality.grade}
                </text>
              </svg>
            </div>
            <div className="score-factors">
              {sleepQuality.factors.map((factor, index) => (
                <div key={index} className="factor-row">
                  <div className="factor-name">{factor.name}</div>
                  <div className="factor-bar">
                    <div
                      className={`factor-fill factor-${factor.status}`}
                      style={{ width: `${(factor.score / 30) * 100}%` }}
                    />
                  </div>
                  <div className="factor-score">{factor.score}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )

  const renderTrendsTab = () => (
    <div className="trends-tab">
      <div className="trends-header">
        <h3>📈 Trend Analysis</h3>
        <p>14-day patterns and forecasts</p>
      </div>

      <div className="trends-grid">
        <div className="trend-card">
          <div className="trend-icon">😴</div>
          <div className="trend-content">
            <h4>Sleep Duration</h4>
            <div className={`trend-direction trend-${trends.sleep?.direction}`}>
              {trends.sleep?.direction === 'increasing' && '↗ Increasing'}
              {trends.sleep?.direction === 'decreasing' && '↘ Decreasing'}
              {trends.sleep?.direction === 'stable' && '→ Stable'}
              {trends.sleep?.direction === 'insufficient' && 'Need more data'}
            </div>
            <div className="trend-confidence">
              Confidence: {trends.sleep?.confidence || 'low'}
            </div>
          </div>
        </div>

        <div className="trend-card">
          <div className="trend-icon">🍼</div>
          <div className="trend-content">
            <h4>Feeding Amount</h4>
            <div className={`trend-direction trend-${trends.feeding?.direction}`}>
              {trends.feeding?.direction === 'increasing' && '↗ Increasing'}
              {trends.feeding?.direction === 'decreasing' && '↘ Decreasing'}
              {trends.feeding?.direction === 'stable' && '→ Stable'}
              {trends.feeding?.direction === 'insufficient' && 'Need more data'}
            </div>
            <div className="trend-confidence">
              Confidence: {trends.feeding?.confidence || 'low'}
            </div>
          </div>
        </div>

        <div className="trend-card">
          <div className="trend-icon">⚖️</div>
          <div className="trend-content">
            <h4>Weight Growth</h4>
            <div className={`trend-direction trend-${trends.weight?.direction}`}>
              {trends.weight?.direction === 'increasing' && '↗ Growing'}
              {trends.weight?.direction === 'decreasing' && '↘ Decreasing'}
              {trends.weight?.direction === 'stable' && '→ Stable'}
              {trends.weight?.direction === 'insufficient' && 'Need more data'}
            </div>
            <div className="trend-confidence">
              Confidence: {trends.weight?.confidence || 'low'}
            </div>
          </div>
        </div>
      </div>

      <div className="correlation-section">
        <h3>🔍 Pattern Correlations</h3>
        <div className="correlation-card">
          <div className="correlation-header">Sleep ↔ Feeding Relationship</div>
          {(() => {
            const correlation = correlateSleepAndFeeding(activities)
            return (
              <div className="correlation-result">
                <div className="correlation-strength">
                  Strength: <strong>{correlation.strength}</strong>
                </div>
                <div className="correlation-direction">
                  Direction: <strong>{correlation.direction}</strong>
                </div>
                <div className="correlation-coefficient">
                  Coefficient: <strong>{correlation.coefficient.toFixed(2)}</strong>
                </div>
                {correlation.strength !== 'none' && (
                  <div className="correlation-insight">
                    {correlation.direction === 'positive'
                      ? 'More feeding tends to correlate with longer sleep'
                      : 'Feeding and sleep show inverse relationship'}
                  </div>
                )}
              </div>
            )
          })()}
        </div>
      </div>
    </div>
  )

  const renderComparisonsTab = () => (
    <div className="comparisons-tab">
      <div className="comparisons-header">
        <h3>📊 Period Comparisons</h3>
        <p>Week-over-week analysis</p>
      </div>

      {comparisons.week && (
        <div className="comparison-card">
          <h4>This Week vs Last Week</h4>
          <div className="comparison-metrics">
            <div className="metric-row">
              <div className="metric-label">This Week Average</div>
              <div className="metric-value">{comparisons.week.current?.toFixed(0)} min</div>
            </div>
            <div className="metric-row">
              <div className="metric-label">Last Week Average</div>
              <div className="metric-value">{comparisons.week.previous?.toFixed(0)} min</div>
            </div>
            <div className={`metric-row metric-change change-${comparisons.week.direction}`}>
              <div className="metric-label">Change</div>
              <div className="metric-value">
                {comparisons.week.direction === 'increase' && '↗ '}
                {comparisons.week.direction === 'decrease' && '↘ '}
                {Math.abs(comparisons.week.percentage).toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="comparison-tips">
        <h4>💡 What This Means</h4>
        {comparisons.week?.direction === 'increase' && (
          <p>Sleep duration is improving! Keep maintaining your current routine.</p>
        )}
        {comparisons.week?.direction === 'decrease' && (
          <p>Sleep has decreased slightly. Consider reviewing recent changes to routine.</p>
        )}
        {comparisons.week?.direction === 'no-change' && (
          <p>Sleep patterns are stable and consistent.</p>
        )}
      </div>
    </div>
  )

  const renderExportTab = () => (
    <div className="export-tab">
      <div className="export-header">
        <h3>📥 Export & Reports</h3>
        <p>Download your data for offline analysis or sharing</p>
      </div>

      <div className="export-options">
        <div className="export-card">
          <div className="export-icon">📄</div>
          <h4>CSV Data Export</h4>
          <p>Download all activities in spreadsheet format</p>
          <button className="btn-export" onClick={handleExportCSV}>
            Export to CSV
          </button>
        </div>

        <div className="export-card">
          <div className="export-icon">📋</div>
          <h4>PDF Report</h4>
          <p>Professional report with charts and insights</p>
          <button className="btn-export" onClick={handleExportPDF}>
            Generate PDF Report
          </button>
        </div>
      </div>

      <div className="export-info">
        <h4>What's Included</h4>
        <ul>
          <li>✓ All tracked activities with timestamps</li>
          <li>✓ Baby information and growth data</li>
          <li>✓ Notes and custom fields</li>
          <li>✓ Ready for import into other tools</li>
        </ul>
      </div>
    </div>
  )

  const tabs = [
    { id: 'insights', label: 'Smart Insights', icon: '🧠' },
    { id: 'trends', label: 'Trends', icon: '📈' },
    { id: 'comparisons', label: 'Comparisons', icon: '📊' },
    { id: 'export', label: 'Export', icon: '📥' }
  ]

  return (
    <div className="advanced-analytics">
      <div className="analytics-header">
        <div className="premium-badge-analytics">
          <span className="premium-icon">✨</span>
          Premium Analytics
        </div>
        <h2>Advanced Analytics & Insights</h2>
        <p>AI-powered analysis of your baby's patterns and trends</p>
      </div>

      <div className="analytics-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`analytics-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="analytics-content">
        {activeTab === 'insights' && renderInsightsTab()}
        {activeTab === 'trends' && renderTrendsTab()}
        {activeTab === 'comparisons' && renderComparisonsTab()}
        {activeTab === 'export' && renderExportTab()}
      </div>
    </div>
  )
}

export default AdvancedAnalytics
