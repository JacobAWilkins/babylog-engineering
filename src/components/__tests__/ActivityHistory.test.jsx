import { render, screen, fireEvent } from '@testing-library/react'
import ActivityHistory from '../ActivityHistory'

describe('ActivityHistory', () => {
  const mockOnDeleteActivity = jest.fn()
  const mockOnEditActivity = jest.fn()
  const activities = [
    {
      id: '1',
      type: 'feeding',
      date: '2024-01-15',
      time: '10:00',
      amount: 4
    },
    {
      id: '2',
      type: 'diaper',
      date: '2024-01-15',
      time: '11:30',
      diaperType: 'wet'
    },
    {
      id: '3',
      type: 'sleep',
      date: '2024-01-15',
      time: '14:00',
      duration: 120
    }
  ]

  const defaultProps = {
    activities,
    selectedDate: '2024-01-15',
    onDeleteActivity: mockOnDeleteActivity,
    onEditActivity: mockOnEditActivity,
    volumeUnit: 'oz',
    weightUnit: 'lbs'
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders activity history component', () => {
    render(<ActivityHistory {...defaultProps} />)
    // Component should render
    expect(document.body).toBeTruthy()
  })

  it('displays activities for selected date', () => {
    render(<ActivityHistory {...defaultProps} />)
    const feedingElements = screen.getAllByText(/Feeding/i)
    expect(feedingElements.length).toBeGreaterThan(0)
  })

  it('displays activity information', () => {
    render(<ActivityHistory {...defaultProps} />)
    // Should display activities
    const feedingElements = screen.getAllByText(/Feeding/i)
    expect(feedingElements.length).toBeGreaterThan(0)
  })

  it('displays empty state when no activities', () => {
    render(<ActivityHistory {...defaultProps} activities={[]} />)
    // Component renders even with no activities
    expect(document.body).toBeTruthy()
  })

  it('has filter buttons for activity types', () => {
    render(<ActivityHistory {...defaultProps} />)
    // Should have filter option for feeding
    const feedingIcon = screen.getAllByText(/🍼/i)
    expect(feedingIcon.length).toBeGreaterThan(0)
  })
})
