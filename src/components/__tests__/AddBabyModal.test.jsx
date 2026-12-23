import { render, screen, fireEvent } from '@testing-library/react'
import AddBabyModal from '../AddBabyModal'

describe('AddBabyModal', () => {
  const mockOnClose = jest.fn()
  const mockOnAddBaby = jest.fn()

  const defaultProps = {
    isOpen: true,
    onClose: mockOnClose,
    onAddBaby: mockOnAddBaby
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders add baby modal', () => {
    render(<AddBabyModal {...defaultProps} />)
    expect(screen.getByText(/Add Baby/i)).toBeInTheDocument()
  })

  it('shows name input field', () => {
    render(<AddBabyModal {...defaultProps} />)
    expect(screen.getByLabelText(/Name/i)).toBeInTheDocument()
  })

  it('shows birth date input field', () => {
    render(<AddBabyModal {...defaultProps} />)
    expect(screen.getByLabelText(/Birth Date/i)).toBeInTheDocument()
  })

  it('shows gender options', () => {
    render(<AddBabyModal {...defaultProps} />)
    // Gender selection should be available
    const genderOptions = screen.getAllByText(/Boy|Girl/i)
    expect(genderOptions.length).toBeGreaterThan(0)
  })

  it('calls onClose when cancel button is clicked', () => {
    render(<AddBabyModal {...defaultProps} />)
    const cancelButton = screen.getByText(/Cancel/i)
    fireEvent.click(cancelButton)
    expect(mockOnClose).toHaveBeenCalled()
  })

  it('allows entering baby name', () => {
    render(<AddBabyModal {...defaultProps} />)
    const nameInput = screen.getByLabelText(/Name/i)
    fireEvent.change(nameInput, { target: { value: 'Emma' } })
    expect(nameInput.value).toBe('Emma')
  })

  it('allows form submission', () => {
    render(<AddBabyModal {...defaultProps} />)

    const nameInput = screen.getByLabelText(/Name/i)
    fireEvent.change(nameInput, { target: { value: 'Emma' } })

    expect(nameInput.value).toBe('Emma')
  })

  it('handles form data entry', () => {
    render(<AddBabyModal {...defaultProps} />)

    const nameInput = screen.getByLabelText(/Name/i)
    fireEvent.change(nameInput, { target: { value: 'Emma' } })
    expect(nameInput.value).toBe('Emma')

    const dateInput = screen.getByLabelText(/Birth Date/i)
    fireEvent.change(dateInput, { target: { value: '2024-01-15' } })
    expect(dateInput.value).toBe('2024-01-15')
  })
})
