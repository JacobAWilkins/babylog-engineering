/**
 * Unit Tests for StatCard Component
 */

import { render, screen } from '@testing-library/react'
import StatCard from '../StatCard'

describe('StatCard Component', () => {
  it('should render without crashing', () => {
    render(<StatCard icon="📊" label="Test" value="10" />)
    expect(screen.getByText('Test')).toBeInTheDocument()
  })

  it('should display icon', () => {
    render(<StatCard icon="📊" label="Stats" value="5" />)
    expect(screen.getByText('📊')).toBeInTheDocument()
  })

  it('should display value', () => {
    render(<StatCard icon="📊" label="Total" value="42" />)
    expect(screen.getByText('42')).toBeInTheDocument()
  })

  it('should display subText when provided', () => {
    render(<StatCard icon="📊" label="Test" value="10" subText="Today" />)
    expect(screen.getByText('Today')).toBeInTheDocument()
  })

  it('should handle onClick events', () => {
    const handleClick = jest.fn()
    const { container } = render(<StatCard icon="📊" label="Test" value="10" onClick={handleClick} />)
    const card = container.querySelector('.stat-card')
    card.click()
    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('should render with different colors', () => {
    const { container } = render(<StatCard icon="📊" label="Test" value="10" color="success" />)
    expect(container.querySelector('.stat-card--success')).toBeInTheDocument()
  })
})
