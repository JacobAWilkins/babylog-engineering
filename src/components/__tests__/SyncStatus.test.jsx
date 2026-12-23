import { render, screen, fireEvent } from '@testing-library/react'
import SyncStatus from '../SyncStatus'

const base = { online: true, queue: [] }
test.each([
  [{}, 'Synced'],
  [{ online: false }, 'Offline'],
  [{ saving: true }, 'Saving locally'],
  [{ busy: true }, 'Synchronizing'],
  [{ queue: [{ status: 'pending' }] }, 'Pending changes'],
  [{ queue: [{ status: 'retry', next: 5000 }] }, 'Retry scheduled'],
  [{ unsaved: true, localError: 'storage' }, 'Not saved'],
])('announces %j as %s', (props, expected) => {
  render(<SyncStatus state={{ ...base, ...props }} />)
  expect(screen.getByRole('status')).toHaveTextContent(expected)
})

test.each([['permission', 'Permission denied'], ['conflict', 'Conflict'], ['auth', 'Session expired']])(
  'safe retry for %s never renders a payload', (failure, label) => {
    const retry = jest.fn()
    const queue = [{ status: 'failed', failure, payload: { notes: 'hidden fixture' } }]
    render(<SyncStatus state={{ ...base, queue }} onManualSync={retry} />)
    expect(screen.getByRole('alert')).toHaveTextContent(label)
    expect(document.body).not.toHaveTextContent('hidden fixture')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(retry).toHaveBeenCalledTimes(1)
  })
