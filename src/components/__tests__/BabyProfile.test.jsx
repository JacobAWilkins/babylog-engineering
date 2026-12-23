/**
 * Unit Tests for BabyProfile Component
 */

import { render, screen } from '@testing-library/react'
import BabyProfile from '../BabyProfile'

describe('BabyProfile Component', () => {
  const mockProps = {
    babyName: 'Emma',
    babyBirthDate: '2024-01-01',
    babyGender: 'girl',
    babyAge: '2 weeks'
  }

  it('should render baby name', () => {
    render(<BabyProfile {...mockProps} />)
    expect(screen.getByText('Emma')).toBeInTheDocument()
  })

  it('should render without crashing when given minimal props', () => {
    render(<BabyProfile babyName="Test Baby" babyBirthDate="2024-01-01" />)
    expect(screen.getByText('Test Baby')).toBeInTheDocument()
  })

  it('should handle missing optional props', () => {
    const { container } = render(<BabyProfile babyName="Baby" babyBirthDate="2024-01-01" />)
    expect(container.querySelector('.baby-profile')).toBeInTheDocument()
  })
})
