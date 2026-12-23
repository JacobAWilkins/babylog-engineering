import { render, screen } from '@testing-library/react'
import GrowthChart from '../GrowthChart'

describe('GrowthChart', () => {
  const activities = [
    {
      id: '1',
      type: 'growth',
      date: '2024-01-15',
      weight: 10,
      height: 22,
      headCircumference: 15
    },
    {
      id: '2',
      type: 'growth',
      date: '2024-02-15',
      weight: 11,
      height: 23,
      headCircumference: 15.5
    }
  ]

  const defaultProps = {
    activities,
    birthDate: '2024-01-01',
    gender: 'boy',
    weightUnit: 'lbs',
    babies: [],
    activeBabyId: '1',
    onSelectBaby: jest.fn(),
    onAddBaby: jest.fn()
  }

  it('handles a birth date added and removed after mounting', () => {
    const { rerender } = render(<GrowthChart {...defaultProps} birthDate={null} />)
    rerender(<GrowthChart {...defaultProps} />)
    expect(screen.queryByText(/Birth Date Required/i)).not.toBeInTheDocument()
    rerender(<GrowthChart {...defaultProps} birthDate={null} />)
    expect(screen.getByText(/Birth Date Required/i)).toBeInTheDocument()
  })

  it('renders growth chart', () => {
    render(<GrowthChart {...defaultProps} />)
    const growthElements = screen.getAllByText(/Growth/i)
    expect(growthElements.length).toBeGreaterThan(0)
  })

  it('shows birth date required message when no birth date', () => {
    render(<GrowthChart {...defaultProps} birthDate={null} />)
    expect(screen.getByText(/Birth Date Required/i)).toBeInTheDocument()
  })

  it('displays measurement type selector', () => {
    render(<GrowthChart {...defaultProps} />)
    const weightElements = screen.getAllByText(/Weight/i)
    expect(weightElements.length).toBeGreaterThan(0)
  })

  it('shows growth tracking interface', () => {
    render(<GrowthChart {...defaultProps} />)
    // Growth measurement types should be available
    const weightElements = screen.getAllByText(/Weight/i)
    expect(weightElements.length).toBeGreaterThan(0)
  })

  it('displays measurement options', () => {
    render(<GrowthChart {...defaultProps} />)
    expect(screen.getByText(/Length/i)).toBeInTheDocument()
  })

  it('shows measurement type selector', () => {
    render(<GrowthChart {...defaultProps} />)
    // Should have head circumference option
    expect(screen.getByText(/Head/i)).toBeInTheDocument()
  })
})
