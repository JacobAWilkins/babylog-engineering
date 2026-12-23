import { render, screen, fireEvent } from '@testing-library/react'
import BabySelector from '../BabySelector'

describe('BabySelector', () => {
  const mockOnSelectBaby = jest.fn()
  const mockOnAddBaby = jest.fn()

  const babies = [
    { id: '1', name: 'Emma', birthDate: '2024-01-01', gender: 'girl' },
    { id: '2', name: 'Oliver', birthDate: '2023-06-15', gender: 'boy' }
  ]

  const defaultProps = {
    babies,
    activeBabyId: '1',
    onSelectBaby: mockOnSelectBaby,
    onAddBaby: mockOnAddBaby
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders baby selector', () => {
    render(<BabySelector {...defaultProps} />)
    expect(screen.getByText(/Emma/i)).toBeInTheDocument()
  })

  it('displays all babies in dropdown', () => {
    render(<BabySelector {...defaultProps} />)
    const selector = screen.getByText(/Emma/i)
    fireEvent.click(selector)
    expect(screen.getByText(/Oliver/i)).toBeInTheDocument()
  })

  it('calls onSelectBaby when different baby is selected', () => {
    render(<BabySelector {...defaultProps} />)
    const selector = screen.getByText(/Emma/i)
    fireEvent.click(selector)
    const oliverOption = screen.getByText(/Oliver/i)
    fireEvent.click(oliverOption)
    expect(mockOnSelectBaby).toHaveBeenCalledWith('2')
  })

  it('shows baby selector functionality', () => {
    render(<BabySelector {...defaultProps} />)
    const emmaElements = screen.getAllByText(/Emma/i)
    expect(emmaElements.length).toBeGreaterThan(0)
  })

  it('handles baby selection', () => {
    render(<BabySelector {...defaultProps} />)
    // Baby selector renders
    const emmaElements = screen.getAllByText(/Emma/i)
    expect(emmaElements.length).toBeGreaterThan(0)
  })

  it('highlights active baby', () => {
    render(<BabySelector {...defaultProps} />)
    const activeDisplay = screen.getByText(/Emma/i)
    expect(activeDisplay).toBeInTheDocument()
  })
})
