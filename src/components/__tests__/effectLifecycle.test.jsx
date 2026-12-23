import { act, render, renderHook, screen, fireEvent } from '@testing-library/react'
import ActivityForm from '../ActivityForm'
import AdvancedAnalytics from '../AdvancedAnalytics'
import CaregiverManagement from '../CaregiverManagement'
import HealthInsights from '../HealthInsights'
import PhotoGallery from '../PhotoGallery'
import ReportModal from '../ReportModal'
import useReminders from '../../hooks/useReminders'
import { getCaregivers, subscribeToCaregivers } from '../../utils/caregiverUtils'
import { scheduleFeedingReminder, scheduleDiaperReminder, scheduleBedtimeReminder } from '../../utils/notifications'
import { analyzeFeedingPatterns } from '../../utils/aiHealthPredictions'

jest.mock('../../utils/caregiverUtils', () => ({
  ...jest.requireActual('../../utils/caregiverUtils'),
  getCaregivers: jest.fn(),
  subscribeToCaregivers: jest.fn(),
}))
jest.mock('../../utils/notifications')
jest.mock('../../utils/aiHealthPredictions', () => ({
  ...jest.requireActual('../../utils/aiHealthPredictions'),
  analyzeFeedingPatterns: jest.fn(() => ({})),
}))
jest.mock('../../utils/advancedAnalytics', () => ({
  generateSmartInsights: () => [{ message: 'Synthetic insight' }],
  calculateSleepQualityScore: () => null,
  comparePeriods: jest.fn(),
  detectTrend: jest.fn(),
}))

afterEach(() => jest.useRealTimers())

test('preview follows the selected range, changing records and complete custom dates', () => {
  const entries = [{ date: '2020-03-01', type: 'feeding', amount: 20 }]
  const { rerender, container } = render(<ReportModal activities={entries} />)
  const total = () => screen.getByText('Total Activities').nextElementSibling.textContent
  expect(total()).toBe('0')
  fireEvent.click(screen.getByText('All Time'))
  expect(total()).toBe('1')
  rerender(<ReportModal activities={[...entries, { date: '2020-04-01', type: 'sleep' }]} />)
  expect(total()).toBe('2')
  fireEvent.click(screen.getByLabelText('Custom Date Range'))
  expect(screen.queryByText('Total Activities')).toBeNull()
  const dates = container.querySelectorAll('input[type=date]')
  fireEvent.change(dates[0], { target: { value: '2020-03-01' } })
  fireEvent.change(dates[1], { target: { value: '2020-03-02' } })
  expect(total()).toBe('1')
})

test('medication refresh keeps a manually entered amount', () => {
  const form = dosage => <ActivityForm selectedDate="2025-01-01" preSelectedType="medication"
    medications={[{ id: 'one', name: 'Example', dosage }]} />
  const { rerender } = render(form('default'))
  fireEvent.change(screen.getByText('Example').parentElement, { target: { value: 'one' } })
  fireEvent.change(screen.getByDisplayValue('default'), { target: { value: 'custom' } })
  rerender(form('new default'))
  expect(screen.getByDisplayValue('custom')).toBeInTheDocument()
})

test('empty analytics input clears prior insights', () => {
  const baby = { birthDate: '2025-01-01' }
  const { rerender } = render(<AdvancedAnalytics selectedBaby={baby} activities={[{ type: 'sleep' }]} />)
  expect(screen.getByText('Synthetic insight')).toBeInTheDocument()
  rerender(<AdvancedAnalytics selectedBaby={baby} activities={[]} />)
  expect(screen.queryByText('Synthetic insight')).toBeNull()
})

test('superseded and unmounted health analysis timers are cancelled', () => {
  jest.useFakeTimers()
  const panel = birthDate => <HealthInsights selectedBaby={{ birthDate }} activities={[]} />
  const { rerender, unmount } = render(panel('2025-01-01'))
  act(() => jest.advanceTimersByTime(500))
  rerender(panel('2025-02-01'))
  act(() => jest.advanceTimersByTime(400))
  unmount()
  act(() => jest.runOnlyPendingTimers())
  expect(analyzeFeedingPatterns).not.toHaveBeenCalled()
})

test('gallery uses the current close handler and removes it on unmount', () => {
  const first = jest.fn()
  const second = jest.fn()
  const photo = { id: 'fixture', timestamp: '2025-02-01T10:00:00Z' }
  const { rerender, unmount } = render(<PhotoGallery photo={photo} onClose={first} />)
  rerender(<PhotoGallery photo={photo} onClose={second} />)
  fireEvent.keyDown(document, { key: 'Escape' })
  unmount()
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledTimes(1)
})

test('older caregiver reads cannot overwrite a new baby or a realtime refresh', async () => {
  const pending = []
  const unsubscribe = jest.fn()
  getCaregivers.mockImplementation(() => new Promise(resolve => pending.push(resolve)))
  subscribeToCaregivers.mockReturnValue({ unsubscribe })
  const { rerender, unmount } = render(<CaregiverManagement babyId="one" />)
  rerender(<CaregiverManagement babyId="two" />)
  expect(unsubscribe).toHaveBeenCalledTimes(1)
  act(() => subscribeToCaregivers.mock.calls[1][1]())
  await act(async () => pending[2]([{ id: 'a', name: 'Latest', status: 'active' }]))
  await act(async () => { pending[1]([]); pending[0]([]) })
  expect(screen.getByText('Latest')).toBeInTheDocument()
  expect(subscribeToCaregivers).toHaveBeenCalledTimes(2)
  unmount()
  expect(unsubscribe).toHaveBeenCalledTimes(2)
})

test('reminders use the latest records and clean up on profile changes and unmount', () => {
  jest.useFakeTimers()
  const settings = { enabled: true, feeding: { enabled: true }, diaper: { enabled: true },
    sleep: { enabled: true, bedtimeReminder: true } }
  const latest = { type: 'feeding', timestamp: '2025-03-03' }
  const diaper = { type: 'diaper', timestamp: '2025-03-01' }
  const activities = [{ type: 'feeding', timestamp: '2025-03-01' }, latest, diaper]
  const callback = jest.fn()
  scheduleFeedingReminder.mockImplementation(() => setTimeout(callback, 100))
  scheduleDiaperReminder.mockImplementation(() => setTimeout(callback, 100))
  scheduleBedtimeReminder.mockImplementation(() => setInterval(callback, 100))
  const { rerender, unmount } = renderHook(baby => useReminders(true, settings, baby),
    { initialProps: { id: 'one', activities } })
  rerender({ id: 'one', activities })
  expect(scheduleFeedingReminder).toHaveBeenCalledTimes(1)
  expect(scheduleFeedingReminder.mock.calls[0][0]).toBe(latest)
  expect(scheduleDiaperReminder.mock.calls[0][0]).toBe(diaper)
  rerender({ id: 'two', activities: [] })
  expect(jest.getTimerCount()).toBe(1)
  unmount()
  jest.advanceTimersByTime(100)
  expect(callback).not.toHaveBeenCalled()
})
