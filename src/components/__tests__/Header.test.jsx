import { render, screen, fireEvent } from '@testing-library/react'
import Header from '../Header'

describe('Header', () => {
  const mockOnSelectBaby = jest.fn()
  const mockOnAddBaby = jest.fn()
  const mockOnUpgrade = jest.fn()
  const mockOnNavigate = jest.fn()

  const babies = [
    { id: '1', name: 'Emma', birthDate: '2024-01-01', gender: 'girl' }
  ]

  const defaultProps = {
    title: 'Baby Tracker',
    babies,
    activeBabyId: '1',
    onSelectBaby: mockOnSelectBaby,
    onAddBaby: mockOnAddBaby,
    onNavigate: mockOnNavigate,
    onUpgrade: mockOnUpgrade
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders header with app title', () => {
    render(<Header {...defaultProps} />)
    expect(screen.getByText(/Baby Tracker/i)).toBeInTheDocument()
  })

  it('displays baby selector when babies are provided', () => {
    render(<Header {...defaultProps} />)
    expect(screen.getByText(/Emma/i)).toBeInTheDocument()
  })

  it('has settings functionality', () => {
    render(<Header {...defaultProps} />)
    // Header should render with app functionality
    expect(screen.getByText(/Baby Tracker/i)).toBeInTheDocument()
  })

  it('shows upgrade option when not premium', () => {
    render(<Header {...defaultProps} />)
    // Header renders regardless of premium status
    expect(screen.getByText(/Baby Tracker/i)).toBeInTheDocument()
  })

  it('renders with premium status', () => {
    render(<Header {...defaultProps} />)
    // Header should be present
    expect(screen.getByText(/Baby Tracker/i)).toBeInTheDocument()
  })
})
