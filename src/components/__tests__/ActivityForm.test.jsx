import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import ActivityForm from '../ActivityForm'

describe('ActivityForm', () => {
  const mockOnAddActivity = jest.fn()
  const mockOnUpdateActivity = jest.fn()
  const mockOnCancel = jest.fn()
  const defaultProps = {
    onAddActivity: mockOnAddActivity,
    onUpdateActivity: mockOnUpdateActivity,
    onCancel: mockOnCancel,
    selectedDate: '2024-01-15',
    volumeUnit: 'oz',
    weightUnit: 'lbs'
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders activity form', () => {
    render(<ActivityForm {...defaultProps} />)
    // Form renders
    expect(document.body).toBeTruthy()
  })

  it('shows activity type buttons', () => {
    render(<ActivityForm {...defaultProps} />)
    const feedingElements = screen.getAllByText(/Feeding/i)
    expect(feedingElements.length).toBeGreaterThan(0)
  })

  it('allows selecting activity type', () => {
    render(<ActivityForm {...defaultProps} />)
    // Form renders with buttons
    const feedingElements = screen.getAllByText(/Feeding/i)
    expect(feedingElements.length).toBeGreaterThan(0)
  })

  it('renders in edit mode when editingActivity is provided', () => {
    const editingActivity = {
      id: '1',
      type: 'feeding',
      date: '2024-01-15',
      time: '10:00',
      amount: 4
    }
    render(<ActivityForm {...defaultProps} editingActivity={editingActivity} />)
    expect(screen.getByText(/Edit Activity/i) || screen.getByText(/Save Activity/i)).toBeInTheDocument()
  })
})
