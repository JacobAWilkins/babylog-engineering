import { useState, useMemo } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceDot,
  Area,
  ComposedChart,
} from 'recharts'
import {
  generatePercentileChartData,
  extractGrowthMeasurements,
  getGrowthPercentile,
  getGrowthInsights,
  calculateAgeInMonths,
  formatMeasurement,
  convertWeight,
  convertLength,
} from '../utils/growthUtils'
import {
  MEASUREMENT_TYPES,
  PERCENTILE_COLORS,
  PERCENTILE_LABELS,
} from '../constants/growthData'
import PageHeader from './PageHeader'
import './GrowthChart.css'

function GrowthChart(props) {
  const { birthDate, babies, activeBabyId, onSelectBaby, onAddBaby } = props
  // Safety check: if no birthDate, show message
  if (!birthDate) {
    return (
      <div className="growth-chart-container">
        <PageHeader
          title="Growth Charts"
          subtitle="WHO growth percentile charts for your baby"
          babies={babies}
          activeBabyId={activeBabyId}
          onSelectBaby={onSelectBaby}
          onAddBaby={onAddBaby}
        />
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <h3>Birth Date Required</h3>
          <p>Please add your baby's birth date in the profile settings to view growth charts.</p>
          <p>Growth charts track your baby's weight, length, and head circumference compared to WHO percentiles.</p>
        </div>
      </div>
    )
  }

  return <GrowthChartWithBirthDate {...props} />
}

function GrowthChartWithBirthDate({ activities, birthDate, gender = 'boy', weightUnit = 'kg', babies, activeBabyId, onSelectBaby, onAddBaby }) {
  // Map boy/girl to male/female for WHO data
  const whoGender = gender === 'girl' ? 'female' : 'male'
  const [selectedMeasurement, setSelectedMeasurement] = useState(MEASUREMENT_TYPES.WEIGHT)
  const [showPercentiles, setShowPercentiles] = useState({
    p5: true,
    p25: false,
    p50: true,
    p75: false,
    p95: true,
  })

  // Calculate baby's current age
  const currentAgeMonths = calculateAgeInMonths(birthDate)

  // Extract measurements from activities
  const measurements = useMemo(() => {
    return extractGrowthMeasurements(activities, birthDate)
  }, [activities, birthDate])

  // Get appropriate measurements based on selected type
  const currentMeasurements = useMemo(() => {
    switch (selectedMeasurement) {
      case MEASUREMENT_TYPES.WEIGHT:
        return measurements.weights
      case MEASUREMENT_TYPES.LENGTH:
        return measurements.lengths
      case MEASUREMENT_TYPES.HEAD:
        return measurements.heads
      default:
        return []
    }
  }, [measurements, selectedMeasurement])

  // Generate percentile chart data
  const percentileData = useMemo(() => {
    const data = generatePercentileChartData(selectedMeasurement, whoGender, 24)

    // Convert weight data if using lbs
    if (selectedMeasurement === MEASUREMENT_TYPES.WEIGHT && weightUnit === 'lbs') {
      return data.map(point => ({
        ...point,
        p5: convertWeight(point.p5, 'kg', 'lbs'),
        p25: convertWeight(point.p25, 'kg', 'lbs'),
        p50: convertWeight(point.p50, 'kg', 'lbs'),
        p75: convertWeight(point.p75, 'kg', 'lbs'),
        p95: convertWeight(point.p95, 'kg', 'lbs'),
      }))
    }

    // Convert length/head data from cm to inches for display
    if (selectedMeasurement === MEASUREMENT_TYPES.LENGTH || selectedMeasurement === MEASUREMENT_TYPES.HEAD) {
      return data.map(point => ({
        ...point,
        p5: convertLength(point.p5, 'cm', 'in'),
        p25: convertLength(point.p25, 'cm', 'in'),
        p50: convertLength(point.p50, 'cm', 'in'),
        p75: convertLength(point.p75, 'cm', 'in'),
        p95: convertLength(point.p95, 'cm', 'in'),
      }))
    }

    return data
  }, [selectedMeasurement, whoGender, weightUnit])

  // Combine percentile data with baby's actual measurements
  const chartData = useMemo(() => {
    const data = [...percentileData]

    // Add baby's measurements to chart
    currentMeasurements.forEach(measurement => {
      let value = measurement.value

      // For weight, use original lbs value if available and displaying in lbs
      if (selectedMeasurement === MEASUREMENT_TYPES.WEIGHT) {
        if (weightUnit === 'lbs' && measurement.originalValue) {
          value = measurement.originalValue
        } else if (weightUnit === 'kg') {
          value = measurement.value // Already in kg
        }
      }

      // For length/head, use original inches value if available
      if ((selectedMeasurement === MEASUREMENT_TYPES.LENGTH || selectedMeasurement === MEASUREMENT_TYPES.HEAD) && measurement.originalValue) {
        value = measurement.originalValue
      }

      // Find if age already exists in data
      const existingPoint = data.find(d => d.age === measurement.age)
      if (existingPoint) {
        existingPoint.babyValue = value
        existingPoint.babyDate = measurement.date
      } else {
        // Insert new point
        data.push({
          age: measurement.age,
          ageLabel: measurement.age === 0 ? 'Birth' : `${measurement.age} mo`,
          babyValue: value,
          babyDate: measurement.date,
        })
      }
    })

    return data.sort((a, b) => a.age - b.age)
  }, [percentileData, currentMeasurements, selectedMeasurement, weightUnit])

  // Get insights for current measurements
  const insights = useMemo(() => {
    return getGrowthInsights(currentMeasurements, currentAgeMonths, selectedMeasurement, gender)
  }, [currentMeasurements, currentAgeMonths, selectedMeasurement, gender])

  // Get latest measurement info
  const latestMeasurement = currentMeasurements.length > 0
    ? currentMeasurements[currentMeasurements.length - 1]
    : null

  const latestPercentile = latestMeasurement
    ? getGrowthPercentile(latestMeasurement.value, latestMeasurement.age, selectedMeasurement, gender)
    : null

  // Determine unit label
  const getUnitLabel = () => {
    switch (selectedMeasurement) {
      case MEASUREMENT_TYPES.WEIGHT:
        return weightUnit === 'lbs' ? 'lbs' : 'kg'
      case MEASUREMENT_TYPES.LENGTH:
        return 'in'
      case MEASUREMENT_TYPES.HEAD:
        return 'in'
      default:
        return ''
    }
  }

  const getMeasurementLabel = () => {
    switch (selectedMeasurement) {
      case MEASUREMENT_TYPES.WEIGHT:
        return 'Weight'
      case MEASUREMENT_TYPES.LENGTH:
        return 'Length/Height'
      case MEASUREMENT_TYPES.HEAD:
        return 'Head Circumference'
      default:
        return 'Measurement'
    }
  }

  const togglePercentile = (percentile) => {
    setShowPercentiles(prev => ({
      ...prev,
      [percentile]: !prev[percentile],
    }))
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload) return null

    const data = payload[0]?.payload
    if (!data) return null

    return (
      <div className="growth-chart-tooltip">
        <p className="tooltip-age"><strong>{data.ageLabel || label}</strong></p>

        {data.babyValue != null && (
          <div className="tooltip-baby-value">
            <p><strong>Baby's {getMeasurementLabel()}:</strong></p>
            <p className="value-highlight">{typeof data.babyValue === 'number' ? data.babyValue.toFixed(1) : data.babyValue} {getUnitLabel()}</p>
            {data.babyDate && <p className="tooltip-date">{new Date(data.babyDate).toLocaleDateString()}</p>}
          </div>
        )}

        <div className="tooltip-percentiles">
          <p><strong>WHO Percentiles:</strong></p>
          {data.p95 != null && <p>95th: {typeof data.p95 === 'number' ? data.p95.toFixed(1) : data.p95} {getUnitLabel()}</p>}
          {data.p75 != null && <p>75th: {typeof data.p75 === 'number' ? data.p75.toFixed(1) : data.p75} {getUnitLabel()}</p>}
          {data.p50 != null && <p>50th: {typeof data.p50 === 'number' ? data.p50.toFixed(1) : data.p50} {getUnitLabel()}</p>}
          {data.p25 != null && <p>25th: {typeof data.p25 === 'number' ? data.p25.toFixed(1) : data.p25} {getUnitLabel()}</p>}
          {data.p5 != null && <p>5th: {typeof data.p5 === 'number' ? data.p5.toFixed(1) : data.p5} {getUnitLabel()}</p>}
        </div>
      </div>
    )
  }

  return (
    <div className="growth-chart-container">
      <PageHeader
        title="Growth Charts"
        subtitle="WHO growth percentile charts for your baby"
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={onSelectBaby}
        onAddBaby={onAddBaby}
      />

      {/* Measurement Type Selector */}
      <div className="measurement-selector">
        <button
          className={selectedMeasurement === MEASUREMENT_TYPES.WEIGHT ? 'active' : ''}
          onClick={() => setSelectedMeasurement(MEASUREMENT_TYPES.WEIGHT)}
        >
          ⚖️ Weight
        </button>
        <button
          className={selectedMeasurement === MEASUREMENT_TYPES.LENGTH ? 'active' : ''}
          onClick={() => setSelectedMeasurement(MEASUREMENT_TYPES.LENGTH)}
        >
          📏 Length
        </button>
        <button
          className={selectedMeasurement === MEASUREMENT_TYPES.HEAD ? 'active' : ''}
          onClick={() => setSelectedMeasurement(MEASUREMENT_TYPES.HEAD)}
        >
          👶 Head
        </button>
      </div>

      {/* Current Stats */}
      {latestMeasurement && latestPercentile && (
        <div className="growth-stats-card">
          <h3>Current {getMeasurementLabel()}</h3>
          <div className="growth-stats-grid">
            <div className="stat-item">
              <div className="stat-label">Latest Value</div>
              <div className="stat-value">
                {formatMeasurement(
                  selectedMeasurement === MEASUREMENT_TYPES.WEIGHT && weightUnit === 'lbs' && latestMeasurement.originalValue
                    ? latestMeasurement.originalValue
                    : selectedMeasurement === MEASUREMENT_TYPES.WEIGHT && weightUnit === 'kg'
                      ? latestMeasurement.value
                      : (selectedMeasurement === MEASUREMENT_TYPES.LENGTH || selectedMeasurement === MEASUREMENT_TYPES.HEAD) && latestMeasurement.originalValue
                        ? latestMeasurement.originalValue
                        : latestMeasurement.value,
                  selectedMeasurement,
                  getUnitLabel()
                )}
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Percentile</div>
              <div className={`stat-value percentile-${latestPercentile.category}`}>
                {latestPercentile.percentile}th
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Status</div>
              <div className={`stat-value status-${latestPercentile.isHealthy ? 'healthy' : 'concern'}`}>
                {latestPercentile.isHealthy ? '✓ Healthy Range' : '⚠ See Insights'}
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Measurements</div>
              <div className="stat-value">{currentMeasurements.length} recorded</div>
            </div>
          </div>
        </div>
      )}

      {/* Insights */}
      {insights.status !== 'no-data' && (
        <div className={`growth-insights ${insights.isHealthy ? 'healthy' : 'needs-attention'}`}>
          <h4>📊 Growth Insights</h4>
          <p className="insight-message">{insights.message}</p>
          {insights.recommendations.length > 0 && (
            <div className="recommendations">
              <strong>Recommendations:</strong>
              <ul>
                {insights.recommendations.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Percentile Legend/Controls */}
      <div className="percentile-controls">
        <h4>Show Percentile Curves:</h4>
        <div className="percentile-toggles">
          {Object.keys(PERCENTILE_LABELS).map(p => (
            <label key={p} className="percentile-toggle">
              <input
                type="checkbox"
                checked={showPercentiles[p]}
                onChange={() => togglePercentile(p)}
              />
              <span style={{ color: PERCENTILE_COLORS[p] }}>
                {PERCENTILE_LABELS[p]}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Growth Chart */}
      <div className="growth-chart">
        <h3>{getMeasurementLabel()} by Age - WHO Growth Standards</h3>
        <p className="chart-subtitle">
          {gender === 'male' || gender === 'boy' ? 'Boys' : 'Girls'} • 0-24 months
        </p>

        {currentMeasurements.length === 0 ? (
          <div className="no-data-message">
            <p>📊 No {getMeasurementLabel().toLowerCase()} measurements recorded yet.</p>
            <p>Add growth measurements from the home screen to see your baby's growth curve!</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis
                dataKey="ageLabel"
                label={{ value: 'Age', position: 'insideBottom', offset: -10 }}
              />
              <YAxis
                label={{
                  value: `${getMeasurementLabel()} (${getUnitLabel()})`,
                  angle: -90,
                  position: 'insideLeft',
                }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend />

              {/* Percentile curves */}
              {showPercentiles.p95 && (
                <Line
                  type="monotone"
                  dataKey="p95"
                  stroke={PERCENTILE_COLORS.p95}
                  strokeWidth={2}
                  dot={false}
                  name="95th percentile"
                />
              )}
              {showPercentiles.p75 && (
                <Line
                  type="monotone"
                  dataKey="p75"
                  stroke={PERCENTILE_COLORS.p75}
                  strokeWidth={2}
                  dot={false}
                  name="75th percentile"
                />
              )}
              {showPercentiles.p50 && (
                <Line
                  type="monotone"
                  dataKey="p50"
                  stroke={PERCENTILE_COLORS.p50}
                  strokeWidth={2.5}
                  dot={false}
                  name="50th percentile"
                  strokeDasharray="5 5"
                />
              )}
              {showPercentiles.p25 && (
                <Line
                  type="monotone"
                  dataKey="p25"
                  stroke={PERCENTILE_COLORS.p25}
                  strokeWidth={2}
                  dot={false}
                  name="25th percentile"
                />
              )}
              {showPercentiles.p5 && (
                <Line
                  type="monotone"
                  dataKey="p5"
                  stroke={PERCENTILE_COLORS.p5}
                  strokeWidth={2}
                  dot={false}
                  name="5th percentile"
                />
              )}

              {/* Baby's actual measurements */}
              <Line
                type="monotone"
                dataKey="babyValue"
                stroke="#FF4081"
                strokeWidth={3}
                dot={{ fill: '#FF4081', r: 6 }}
                name="Your Baby"
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Measurement History Table */}
      {currentMeasurements.length > 0 && (
        <div className="measurement-history">
          <h3>Measurement History</h3>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Age</th>
                <th>Value</th>
                <th>Percentile</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {currentMeasurements.slice().reverse().map((measurement) => {
                const percentile = getGrowthPercentile(
                  measurement.value,
                  measurement.age,
                  selectedMeasurement,
                  gender
                )

                let displayValue = measurement.value
                if (selectedMeasurement === MEASUREMENT_TYPES.WEIGHT) {
                  if (weightUnit === 'lbs' && measurement.originalValue) {
                    displayValue = measurement.originalValue
                  } else if (weightUnit === 'kg') {
                    displayValue = measurement.value
                  }
                }
                // For length/head, always use inches (originalValue) since that's what we display
                if ((selectedMeasurement === MEASUREMENT_TYPES.LENGTH || selectedMeasurement === MEASUREMENT_TYPES.HEAD)) {
                  displayValue = measurement.originalValue || measurement.value / 2.54
                }

                // Safety check: ensure displayValue is a valid number
                const formattedValue = typeof displayValue === 'number' && !isNaN(displayValue)
                  ? displayValue.toFixed(1)
                  : '—'

                return (
                  <tr key={`${measurement.date}-${measurement.age}`}>
                    <td>{new Date(measurement.date).toLocaleDateString()}</td>
                    <td>{measurement.age === 0 ? 'Birth' : `${measurement.age.toFixed(1)} mo`}</td>
                    <td>{formattedValue} {getUnitLabel()}</td>
                    <td className={`percentile-${percentile.category}`}>
                      {percentile.percentile}th
                    </td>
                    <td>{measurement.notes || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Info Section */}
      <div className="growth-info">
        <h4>ℹ️ About Growth Charts</h4>
        <p>
          These charts use WHO (World Health Organization) growth standards based on data from healthy,
          breastfed children from diverse populations worldwide. The percentile lines show the typical
          range of growth for babies:
        </p>
        <ul>
          <li><strong>50th percentile</strong> (median) - Half of babies are above, half below</li>
          <li><strong>5th-95th percentile</strong> - The normal range where most healthy babies fall</li>
          <li>Below 5th or above 95th may warrant discussion with your pediatrician</li>
        </ul>
        <p className="disclaimer">
          <strong>Note:</strong> Growth patterns vary naturally. These charts are for reference only.
          Always consult your pediatrician for medical advice about your baby's growth.
        </p>
      </div>
    </div>
  )
}

export default GrowthChart
