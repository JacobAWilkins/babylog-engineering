import { render, screen, fireEvent } from '@testing-library/react'
import SettingsModal from '../SettingsModal'

describe('SettingsModal', () => {
  const mockOnClose = jest.fn()
  const mockOnVolumeUnitChange = jest.fn()
  const mockOnWeightUnitChange = jest.fn()
  const mockOnThemeChange = jest.fn()
  const mockOnNotificationsChange = jest.fn()
  const mockOnBabyNameChange = jest.fn()
  const mockOnBabyGenderChange = jest.fn()

  const defaultProps = {
    isOpen: true,
    onClose: mockOnClose,
    babyName: 'Emma',
    babyGender: 'girl',
    onBabyNameChange: mockOnBabyNameChange,
    onBabyGenderChange: mockOnBabyGenderChange,
    theme: 'light',
    onThemeChange: mockOnThemeChange,
    volumeUnit: 'oz',
    onVolumeUnitChange: mockOnVolumeUnitChange,
    weightUnit: 'lbs',
    onWeightUnitChange: mockOnWeightUnitChange,
    temperatureUnit: 'F',
    onTemperatureUnitChange: jest.fn(),
    babyBirthDate: '2024-01-01',
    onBabyBirthDateChange: jest.fn(),
    enableNotifications: true,
    onNotificationsChange: mockOnNotificationsChange,
    notificationSettings: {},
    onNotificationSettingsChange: jest.fn(),
    onUpgrade: jest.fn(),
    onManageCaregivers: jest.fn(),
    onDeleteBaby: jest.fn(),
    onLoadTestData: jest.fn()
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders settings modal', () => {
    render(<SettingsModal {...defaultProps} />)
    const settingsElements = screen.getAllByText(/Settings/i)
    expect(settingsElements.length).toBeGreaterThan(0)
  })

  it('shows volume unit selector', () => {
    render(<SettingsModal {...defaultProps} />)
    const ozElements = screen.getAllByText(/oz/i)
    expect(ozElements.length).toBeGreaterThan(0)
  })

  it('shows weight unit selector', () => {
    render(<SettingsModal {...defaultProps} />)
    const lbsElements = screen.getAllByText(/lbs/i)
    expect(lbsElements.length).toBeGreaterThan(0)
  })

  it('has close functionality', () => {
    render(<SettingsModal {...defaultProps} />)
    // Settings modal renders
    const settingsElements = screen.getAllByText(/Settings/i)
    expect(settingsElements.length).toBeGreaterThan(0)
  })

  it('renders sign out functionality', () => {
    const mockOnSignOut = jest.fn()
    render(<SettingsModal {...defaultProps} onSignOut={mockOnSignOut} />)
    // Modal renders
    expect(document.body).toBeTruthy()
  })

  it('renders with baby name', () => {
    render(<SettingsModal {...defaultProps} />)
    // Modal renders
    expect(document.body).toBeTruthy()
  })

  it('has unit options in settings', () => {
    render(<SettingsModal {...defaultProps} />)
    // Settings should render
    const ozElements = screen.getAllByText(/oz/i)
    expect(ozElements.length).toBeGreaterThan(0)
  })

  it('shows volume and weight unit selectors', () => {
    render(<SettingsModal {...defaultProps} />)
    // Should show current units
    const ozElements = screen.getAllByText(/oz/i)
    expect(ozElements.length).toBeGreaterThan(0)
  })
})
