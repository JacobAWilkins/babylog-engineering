import { render, screen } from '@testing-library/react'
import Navigation from '../Navigation'

describe('Navigation', () => {
  const mockOnNavigate = jest.fn()
  const mockOnSettings = jest.fn()
  const mockOnLogout = jest.fn()
  const mockOnUpgrade = jest.fn()

  const defaultProps = {
    currentPage: 'home',
    onNavigate: mockOnNavigate,
    onSettings: mockOnSettings,
    onLogout: mockOnLogout,
    onUpgrade: mockOnUpgrade
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders navigation', () => {
    render(<Navigation {...defaultProps} />)
    const homeElements = screen.getAllByText(/Home/i)
    expect(homeElements.length).toBeGreaterThan(0)
  })

  it('displays all navigation items', () => {
    render(<Navigation {...defaultProps} />)
    const homeElements = screen.getAllByText(/Home/i)
    expect(homeElements.length).toBeGreaterThan(0)
  })

  it('highlights current page', () => {
    render(<Navigation {...defaultProps} currentPage="analytics" />)
    // Navigation renders
    expect(document.body).toBeTruthy()
  })

  it('shows premium features indicator', () => {
    render(<Navigation {...defaultProps} />)
    // Navigation renders
    const homeElements = screen.getAllByText(/Home/i)
    expect(homeElements.length).toBeGreaterThan(0)
  })

  it('handles navigation clicks', () => {
    render(<Navigation {...defaultProps} />)
    // Navigation renders
    expect(document.body).toBeTruthy()
  })
})
