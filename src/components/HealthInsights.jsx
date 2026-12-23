import React, { useState, useEffect } from 'react'
import './HealthInsights.css'
import {
  analyzeFeedingPatterns,
  analyzeSleepPatterns,
  analyzeDiaperPatterns,
  analyzeGrowthTrajectory,
  detectHealthAnomalies,
  calculateHealthScore
} from '../utils/aiHealthPredictions'

function HealthInsights({ selectedBaby, activities }) {
  const [insights, setInsights] = useState(null)
  const [revision, setRevision] = useState(0)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    if (!selectedBaby || !activities) return
    const timer = setTimeout(() => {
      const feedingAnalysis = analyzeFeedingPatterns(activities, selectedBaby.birthDate)
      const sleepAnalysis = analyzeSleepPatterns(activities, selectedBaby.birthDate)
      const diaperAnalysis = analyzeDiaperPatterns(activities)
      const growthAnalysis = analyzeGrowthTrajectory(activities, selectedBaby.birthDate)
      const anomalies = detectHealthAnomalies(activities, selectedBaby.birthDate)
      const healthScore = calculateHealthScore(feedingAnalysis, sleepAnalysis, diaperAnalysis)

      setInsights({
        selectedBaby, activities, revision,
        feeding: feedingAnalysis,
        sleep: sleepAnalysis,
        diaper: diaperAnalysis,
        growth: growthAnalysis,
        anomalies,
        healthScore
      })
    }, 800)
    return () => clearTimeout(timer)
  }, [selectedBaby, activities, revision])

  if (!selectedBaby) {
    return (
      <div className="health-insights">
        <div className="no-baby-selected">
          <div className="ai-icon">🤖</div>
          <h2>AI Health Insights</h2>
          <p>Select a baby to view AI-powered health predictions and insights</p>
        </div>
      </div>
    )
  }

  if (!insights || insights.revision !== revision || insights.selectedBaby !== selectedBaby || insights.activities !== activities) {
    return (
      <div className="health-insights">
        <div className="loading-state">
          <div className="ai-loading">
            <div className="loading-brain">🧠</div>
            <div className="loading-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <p>Analyzing health patterns with AI...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="health-insights">
      <div className="insights-header">
        <div className="header-content">
          <div className="ai-badge">
            <span className="badge-icon">✨</span>
            <span className="badge-text">AI-Powered</span>
          </div>
          <h1>Health Insights for {selectedBaby.name}</h1>
          <p className="subtitle">Advanced predictive analytics and pattern recognition</p>
        </div>
        <button
          className="btn-refresh"
          onClick={() => setRevision(current => current + 1)}
          title="Refresh analysis"
        >
          🔄
        </button>
      </div>

      {/* Health Score Overview */}
      <div className="health-score-card">
        <div className="score-container">
          <div className="score-circle">
            <svg viewBox="0 0 200 200">
              <circle
                cx="100"
                cy="100"
                r="90"
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="12"
              />
              <circle
                cx="100"
                cy="100"
                r="90"
                fill="none"
                stroke="url(#scoreGradient)"
                strokeWidth="12"
                strokeDasharray={`${insights.healthScore.score * 5.65} 565`}
                strokeLinecap="round"
                transform="rotate(-90 100 100)"
              />
              <defs>
                <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#667eea" />
                  <stop offset="100%" stopColor="#764ba2" />
                </linearGradient>
              </defs>
            </svg>
            <div className="score-content">
              <div className="score-number">{insights.healthScore.score}</div>
              <div className="score-grade">Grade: {insights.healthScore.grade}</div>
            </div>
          </div>
          <div className="score-info">
            <h3>Overall Health Score</h3>
            <p className={`status-badge status-${insights.healthScore.status.replace(' ', '-')}`}>
              {insights.healthScore.status.toUpperCase()}
            </p>
            <p className="score-description">
              Based on feeding patterns, sleep quality, hydration levels, and growth trajectory
            </p>
          </div>
        </div>

        {/* Anomalies Alert */}
        {insights.anomalies.hasAnomalies && (
          <div className="anomalies-alert">
            <div className="alert-header">
              <span className="alert-icon">⚠️</span>
              <strong>{insights.anomalies.count} Health Alert{insights.anomalies.count !== 1 ? 's' : ''}</strong>
            </div>
            <div className="anomalies-list">
              {insights.anomalies.anomalies.map((anomaly, index) => (
                <div key={index} className={`anomaly-item severity-${anomaly.severity}`}>
                  <div className="anomaly-message">{anomaly.message}</div>
                  <div className="anomaly-recommendation">💡 {anomaly.recommendation}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tabs Navigation */}
      <div className="insights-tabs">
        <button
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📊 Overview
        </button>
        <button
          className={`tab ${activeTab === 'feeding' ? 'active' : ''}`}
          onClick={() => setActiveTab('feeding')}
        >
          🍼 Feeding
        </button>
        <button
          className={`tab ${activeTab === 'sleep' ? 'active' : ''}`}
          onClick={() => setActiveTab('sleep')}
        >
          😴 Sleep
        </button>
        <button
          className={`tab ${activeTab === 'health' ? 'active' : ''}`}
          onClick={() => setActiveTab('health')}
        >
          💧 Hydration
        </button>
        <button
          className={`tab ${activeTab === 'growth' ? 'active' : ''}`}
          onClick={() => setActiveTab('growth')}
        >
          📈 Growth
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="overview-grid">
            <InsightCard
              title="Feeding Patterns"
              icon="🍼"
              confidence={insights.feeding.confidence}
              metrics={[
                { label: 'Average Interval', value: `${insights.feeding.avgInterval || 0} min`, status: 'normal' },
                { label: 'Pattern Consistency', value: insights.feeding.consistency || 'N/A', status: insights.feeding.consistency === 'high' ? 'good' : 'warning' },
                { label: 'Next Feeding', value: insights.feeding.minutesUntilNext ? `in ${insights.feeding.minutesUntilNext} min` : 'N/A', status: insights.feeding.isOverdue ? 'alert' : 'normal' }
              ]}
              insights={insights.feeding.insights || []}
            />

            <InsightCard
              title="Sleep Quality"
              icon="😴"
              confidence={insights.sleep.confidence}
              metrics={[
                { label: 'Last 24h Sleep', value: `${insights.sleep.totalSleepLast24h || 0} min`, status: 'normal' },
                { label: 'Avg Night Sleep', value: `${insights.sleep.avgNightSleep || 0} min`, status: 'normal' },
                { label: 'Sleep Quality', value: insights.sleep.sleepQuality || 'N/A', status: insights.sleep.sleepQuality === 'good' ? 'good' : 'warning' }
              ]}
              insights={insights.sleep.insights || []}
            />

            <InsightCard
              title="Hydration & Digestion"
              icon="💧"
              confidence={insights.diaper.confidence}
              metrics={[
                { label: 'Wet Diapers/Day', value: insights.diaper.wetPerDay || 0, status: insights.diaper.hydrationStatus === 'excellent' ? 'good' : 'warning' },
                { label: 'Hydration Status', value: insights.diaper.hydrationStatus || 'N/A', status: insights.diaper.hydrationStatus === 'excellent' ? 'good' : 'warning' },
                { label: 'Changes/Day', value: insights.diaper.changesPerDay || 0, status: 'normal' }
              ]}
              insights={insights.diaper.insights || []}
            />

            {insights.growth.confidence !== 'low' && (
              <InsightCard
                title="Growth Trajectory"
                icon="📈"
                confidence={insights.growth.confidence}
                metrics={[
                  { label: 'Weekly Gain Rate', value: `${insights.growth.weeklyGainRate} lbs`, status: 'normal' },
                  { label: 'Total Gain', value: `${insights.growth.totalGain} lbs`, status: 'normal' },
                  { label: 'Growth Status', value: insights.growth.growthStatus, status: insights.growth.growthStatus === 'on track' ? 'good' : 'warning' }
                ]}
                insights={insights.growth.insights || []}
              />
            )}
          </div>
        )}

        {activeTab === 'feeding' && (
          <DetailedFeedingInsights data={insights.feeding} />
        )}

        {activeTab === 'sleep' && (
          <DetailedSleepInsights data={insights.sleep} />
        )}

        {activeTab === 'health' && (
          <DetailedHealthInsights data={insights.diaper} />
        )}

        {activeTab === 'growth' && (
          <DetailedGrowthInsights data={insights.growth} />
        )}
      </div>
    </div>
  )
}

// Insight Card Component
function InsightCard({ title, icon, confidence, metrics, insights }) {
  return (
    <div className="insight-card">
      <div className="card-header">
        <div className="card-title">
          <span className="card-icon">{icon}</span>
          <h3>{title}</h3>
        </div>
        <ConfidenceBadge level={confidence} />
      </div>

      <div className="card-metrics">
        {metrics.map((metric, index) => (
          <div key={index} className="metric-row">
            <span className="metric-label">{metric.label}</span>
            <span className={`metric-value status-${metric.status}`}>{metric.value}</span>
          </div>
        ))}
      </div>

      {insights.length > 0 && (
        <div className="card-insights">
          {insights.map((insight, index) => (
            <div key={index} className="insight-item">
              <span className="insight-bullet">💡</span>
              <span>{insight}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Confidence Badge Component
function ConfidenceBadge({ level }) {
  const colors = {
    high: '#10b981',
    moderate: '#f59e0b',
    low: '#6b7280'
  }

  return (
    <div className="confidence-badge" style={{ borderColor: colors[level] }}>
      <div className="confidence-dot" style={{ backgroundColor: colors[level] }}></div>
      <span style={{ color: colors[level] }}>{level} confidence</span>
    </div>
  )
}

// Detailed Feeding Insights
function DetailedFeedingInsights({ data }) {
  if (data.confidence === 'low') {
    return <div className="no-data">Need more feeding data for detailed analysis</div>
  }

  return (
    <div className="detailed-insights">
      <div className="insight-section">
        <h3>🔮 Predictions</h3>
        <div className="prediction-card">
          <div className="prediction-label">Next Feeding Expected</div>
          {data.predictedNextFeeding ? (
            <>
              <div className="prediction-time">
                {data.isOverdue ? '⚠️ Overdue' : `In ${data.minutesUntilNext} minutes`}
              </div>
              <div className="prediction-detail">
                {new Date(data.predictedNextFeeding).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </>
          ) : (
            <div className="prediction-time">Calculating...</div>
          )}
        </div>
      </div>

      <div className="insight-section">
        <h3>📊 Pattern Analysis</h3>
        <div className="analysis-grid">
          <div className="analysis-item">
            <div className="analysis-label">Average Interval</div>
            <div className="analysis-value">{data.avgInterval} min</div>
          </div>
          <div className="analysis-item">
            <div className="analysis-label">Feeding Pattern</div>
            <div className="analysis-value">{data.pattern}</div>
          </div>
          <div className="analysis-item">
            <div className="analysis-label">Consistency</div>
            <div className="analysis-value">{data.consistency}</div>
          </div>
          {data.avgVolume > 0 && (
            <div className="analysis-item">
              <div className="analysis-label">Avg Volume</div>
              <div className="analysis-value">{data.avgVolume} oz</div>
            </div>
          )}
        </div>
      </div>

      {data.peakFeedingHours?.length > 0 && (
        <div className="insight-section">
          <h3>⏰ Peak Feeding Times</h3>
          <div className="peak-times">
            {data.peakFeedingHours.map((time, index) => (
              <div key={index} className="peak-time-badge">{time}</div>
            ))}
          </div>
        </div>
      )}

      <div className="insight-section">
        <h3>💡 AI Insights</h3>
        <div className="insights-list">
          {data.insights.map((insight, index) => (
            <div key={index} className="insight-row">
              <span className="insight-icon">✨</span>
              {insight}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Detailed Sleep Insights
function DetailedSleepInsights({ data }) {
  if (data.confidence === 'low') {
    return <div className="no-data">Need more sleep data for detailed analysis</div>
  }

  return (
    <div className="detailed-insights">
      <div className="insight-section">
        <h3>😴 Sleep Summary (Last 24 Hours)</h3>
        <div className="sleep-summary">
          <div className="sleep-stat">
            <div className="stat-icon">🌙</div>
            <div className="stat-content">
              <div className="stat-label">Total Sleep</div>
              <div className="stat-value">{data.totalSleepLast24h} min</div>
              <div className="stat-detail">Recommended: {data.recommendedSleep}</div>
            </div>
          </div>

          <div className={`sleep-quality-badge quality-${data.sleepQuality}`}>
            Sleep Quality: {data.sleepQuality.toUpperCase()}
          </div>
        </div>
      </div>

      <div className="insight-section">
        <h3>📊 Sleep Breakdown</h3>
        <div className="analysis-grid">
          <div className="analysis-item">
            <div className="analysis-label">Avg Night Sleep</div>
            <div className="analysis-value">{data.avgNightSleep} min</div>
          </div>
          <div className="analysis-item">
            <div className="analysis-label">Avg Nap Duration</div>
            <div className="analysis-value">{data.avgNapDuration} min</div>
          </div>
          <div className="analysis-item">
            <div className="analysis-label">Naps Per Day</div>
            <div className="analysis-value">{data.napsPerDay}</div>
          </div>
        </div>
      </div>

      <div className="insight-section">
        <h3>💡 AI Insights</h3>
        <div className="insights-list">
          {data.insights.map((insight, index) => (
            <div key={index} className="insight-row">
              <span className="insight-icon">✨</span>
              {insight}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Detailed Health (Diaper) Insights
function DetailedHealthInsights({ data }) {
  if (data.confidence === 'low') {
    return <div className="no-data">Need more diaper change data for detailed analysis</div>
  }

  const getHydrationColor = (status) => {
    if (status === 'excellent') return '#10b981'
    if (status === 'good') return '#f59e0b'
    return '#ef4444'
  }

  return (
    <div className="detailed-insights">
      <div className="insight-section">
        <h3>💧 Hydration Status</h3>
        <div className="hydration-card">
          <div className="hydration-status" style={{ borderColor: getHydrationColor(data.hydrationStatus) }}>
            <div className="status-icon" style={{ backgroundColor: getHydrationColor(data.hydrationStatus) }}>
              💧
            </div>
            <div className="status-text">
              <div className="status-label">Current Status</div>
              <div className="status-value" style={{ color: getHydrationColor(data.hydrationStatus) }}>
                {data.hydrationStatus.toUpperCase()}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="insight-section">
        <h3>📊 Daily Statistics</h3>
        <div className="analysis-grid">
          <div className="analysis-item">
            <div className="analysis-label">Wet Diapers/Day</div>
            <div className="analysis-value">{data.wetPerDay}</div>
            <div className="analysis-note">Optimal: 6+</div>
          </div>
          <div className="analysis-item">
            <div className="analysis-label">Dirty Diapers/Day</div>
            <div className="analysis-value">{data.dirtyPerDay}</div>
          </div>
          <div className="analysis-item">
            <div className="analysis-label">Total Changes/Day</div>
            <div className="analysis-value">{data.changesPerDay}</div>
          </div>
        </div>
      </div>

      <div className="insight-section">
        <h3>💡 AI Insights</h3>
        <div className="insights-list">
          {data.insights.map((insight, index) => (
            <div key={index} className="insight-row">
              <span className="insight-icon">✨</span>
              {insight}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Detailed Growth Insights
function DetailedGrowthInsights({ data }) {
  if (data.confidence === 'low') {
    return <div className="no-data">{data.message}</div>
  }

  return (
    <div className="detailed-insights">
      <div className="insight-section">
        <h3>🔮 Growth Predictions</h3>
        <div className="prediction-card">
          <div className="prediction-label">Predicted Weight in 1 Month</div>
          <div className="prediction-time">{data.predictedWeightIn1Month} lbs</div>
          <div className="prediction-detail">Based on current growth trajectory</div>
        </div>
      </div>

      <div className="insight-section">
        <h3>📊 Growth Statistics</h3>
        <div className="analysis-grid">
          <div className="analysis-item">
            <div className="analysis-label">Total Gain</div>
            <div className="analysis-value">{data.totalGain} lbs</div>
          </div>
          <div className="analysis-item">
            <div className="analysis-label">Weekly Gain Rate</div>
            <div className="analysis-value">{data.weeklyGainRate} lbs/week</div>
          </div>
          <div className="analysis-item">
            <div className="analysis-label">Growth Status</div>
            <div className="analysis-value">{data.growthStatus}</div>
          </div>
        </div>
      </div>

      <div className="insight-section">
        <h3>💡 AI Insights</h3>
        <div className="insights-list">
          {data.insights.map((insight, index) => (
            <div key={index} className="insight-row">
              <span className="insight-icon">✨</span>
              {insight}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default HealthInsights
