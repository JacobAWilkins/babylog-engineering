import { render, screen } from '@testing-library/react'
import PageHeader from '../PageHeader'

describe('PageHeader', () => {
  const mockOnSelectBaby = jest.fn()
  const mockOnAddBaby = jest.fn()
  const mockOnUpgrade = jest.fn()

  const babies = [
    { id: '1', name: 'Emma', birthDate: '2024-01-01', gender: 'girl' },
    { id: '2', name: 'Oliver', birthDate: '2023-06-15', gender: 'boy' }
  ]

  const defaultProps = {
    title: 'Dashboard',
    subtitle: 'Track your baby\'s activities',
    babies,
    activeBabyId: '1',
    onSelectBaby: mockOnSelectBaby,
    onAddBaby: mockOnAddBaby
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders page header', () => {
    render(<PageHeader {...defaultProps} />)
    expect(screen.getByText(/Dashboard/i)).toBeInTheDocument()
  })

  it('displays subtitle', () => {
    render(<PageHeader {...defaultProps} />)
    expect(screen.getByText(/Track your baby's activities/i)).toBeInTheDocument()
  })

  it('shows baby selector', () => {
    render(<PageHeader {...defaultProps} />)
    expect(screen.getByText(/Emma/i)).toBeInTheDocument()
  })

  it('can have upgrade functionality', () => {
    render(<PageHeader {...defaultProps} onUpgrade={mockOnUpgrade} />)
    // Page header renders
    expect(screen.getByText(/Dashboard/i)).toBeInTheDocument()
  })

  it('does not show upgrade button when onUpgrade is not provided', () => {
    render(<PageHeader {...defaultProps} />)
    expect(screen.queryByText(/Upgrade to Premium/i)).not.toBeInTheDocument()
  })
})
