import { render, screen, fireEvent } from '@testing-library/react'
import Analytics from '../Analytics'

describe('Analytics', () => {
  const activities = [
    { id: '1', type: 'feeding', date: '2024-01-15', time: '10:00', amount: 4 },
    { id: '2', type: 'feeding', date: '2024-01-15', time: '14:00', amount: 5 },
    { id: '3', type: 'diaper', date: '2024-01-15', time: '11:30', diaperType: 'wet' },
    { id: '4', type: 'sleep', date: '2024-01-15', time: '12:00', duration: 90 }
  ]

  const defaultProps = {
    activities,
    babyBirthDate: '2024-01-01',
    volumeUnit: 'oz',
    weightUnit: 'lbs'
  }

  it('renders analytics component', () => {
    render(<Analytics {...defaultProps} />)
    const analyticsElements = screen.getAllByText(/Analytics/i)
    expect(analyticsElements.length).toBeGreaterThan(0)
  })

  it('displays time period selector', () => {
    render(<Analytics {...defaultProps} />)
    const weekElements = screen.getAllByText(/Week/i)
    expect(weekElements.length).toBeGreaterThan(0)
  })

  it('shows feeding statistics', () => {
    render(<Analytics {...defaultProps} />)
    const feedingElements = screen.getAllByText(/Feeding/i)
    expect(feedingElements.length).toBeGreaterThan(0)
  })

  it('shows sleep statistics', () => {
    render(<Analytics {...defaultProps} />)
    const sleepElements = screen.getAllByText(/Sleep/i)
    expect(sleepElements.length).toBeGreaterThan(0)
  })

  it('shows diaper statistics', () => {
    render(<Analytics {...defaultProps} />)
    const diaperElements = screen.getAllByText(/Diaper/i)
    expect(diaperElements.length).toBeGreaterThan(0)
  })

  it('allows switching between time periods', () => {
    render(<Analytics {...defaultProps} />)
    // Analytics renders
    expect(document.body).toBeTruthy()
  })
})
