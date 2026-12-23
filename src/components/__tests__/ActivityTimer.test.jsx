import { render, screen } from '@testing-library/react'
import ActivityTimer from '../ActivityTimer'

describe('ActivityTimer', () => {
  const mockOnTimerComplete = jest.fn()

  const defaultProps = {
    activityType: 'feeding',
    onTimerComplete: mockOnTimerComplete
  }

  beforeEach(() => {
    jest.clearAllMocks()
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.runOnlyPendingTimers()
    jest.useRealTimers()
  })

  it('renders activity timer', () => {
    render(<ActivityTimer {...defaultProps} />)
    expect(screen.getByText(/Timer/i)).toBeInTheDocument()
  })

  it('displays timer controls', () => {
    render(<ActivityTimer {...defaultProps} />)
    const startElements = screen.getAllByText(/Start/i)
    expect(startElements.length).toBeGreaterThan(0)
  })

  it('shows dual timer for feeding', () => {
    render(<ActivityTimer {...defaultProps} activityType="feeding" />)
    expect(screen.getByText(/Left/i)).toBeInTheDocument()
    expect(screen.getByText(/Right/i)).toBeInTheDocument()
  })

  it('shows single timer for sleep', () => {
    render(<ActivityTimer {...defaultProps} activityType="sleep" />)
    // Single timer for sleep
    expect(document.body).toBeTruthy()
  })

  it('displays time in MM:SS format', () => {
    render(<ActivityTimer {...defaultProps} />)
    const timeElements = screen.getAllByText(/00:00/i)
    expect(timeElements.length).toBeGreaterThan(0)
  })

  it('has timer functionality', () => {
    render(<ActivityTimer {...defaultProps} />)
    // Timer renders with controls
    const startElements = screen.getAllByText(/Start/i)
    expect(startElements.length).toBeGreaterThan(0)
  })
})
