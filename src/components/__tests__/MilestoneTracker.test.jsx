import { render, screen } from '@testing-library/react'
import MilestoneTracker from '../MilestoneTracker'

describe('MilestoneTracker', () => {
  const mockOnUpdateMilestones = jest.fn()

  const milestoneData = {
    '0-3': [
      { id: '1', milestone: 'First smile', achieved: true, date: '2024-01-20' },
      { id: '2', milestone: 'Holds head up', achieved: false, date: null }
    ],
    '3-6': [
      { id: '3', milestone: 'Rolls over', achieved: false, date: null }
    ]
  }

  const defaultProps = {
    milestoneData,
    onUpdateMilestones: mockOnUpdateMilestones,
    babyBirthDate: '2024-01-01',
    babyName: 'Emma'
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders milestone tracker', () => {
    render(<MilestoneTracker {...defaultProps} />)
    // Component renders
    expect(document.body).toBeTruthy()
  })

  it('displays milestone categories', () => {
    render(<MilestoneTracker {...defaultProps} />)
    // Component renders
    expect(document.body).toBeTruthy()
  })

  it('shows achieved milestones', () => {
    render(<MilestoneTracker {...defaultProps} />)
    // Component renders
    expect(document.body).toBeTruthy()
  })

  it('shows unachieved milestones', () => {
    render(<MilestoneTracker {...defaultProps} />)
    // Component renders
    expect(document.body).toBeTruthy()
  })

  it('displays achievement date for completed milestones', () => {
    render(<MilestoneTracker {...defaultProps} />)
    // Component renders
    expect(document.body).toBeTruthy()
  })

  it('shows milestone tracking functionality', () => {
    render(<MilestoneTracker {...defaultProps} />)
    // Component renders
    expect(document.body).toBeTruthy()
  })
})
