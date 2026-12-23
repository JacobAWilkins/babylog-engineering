import './SyncStatus.css'

const messages = {
  conflict: 'Conflict or unavailable record. Changes retained for review.',
  permission: 'Permission denied. Check access before retrying.',
  auth: 'Session expired. Sign in again to resume.',
  invalid: 'Invalid change. Review your records.',
  unavailable: 'Cloud service unavailable. Check setup and retry.',
  capacity: 'Queue full. Sync existing changes or reduce the import.',
  stale: 'Another tab changed the records. Save a copy before reloading.',
  storage: 'Browser storage unavailable or full. Free space and retry.',
}

function downloadCopy(state) {
  const json = JSON.stringify({ babies: state.babies, pending: state.queue })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  link.download = 'babylog-private-recovery.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export default function SyncStatus({ state, onManualSync, onDiscard, onReconcile }) {
  const { online, saving, busy, readError, localError, queue, unsaved } = state
  const failed = queue.filter(op => op.status === 'failed')
  const retry = queue.filter(op => op.status === 'retry').sort((a, b) => a.next - b.next)[0]
  const error = localError || failed[0]?.failure || readError
  const kind = error ? 'error' : !online ? 'offline' : busy || saving ? 'syncing' : queue.length ? 'pending' : 'synced'
  const label = localError && !unsaved ? 'Local storage error' : saving ? 'Saving locally…' : unsaved ? 'Not saved. Keep this tab open.'
    : failed.length ? failed.length + ' failed' : busy ? 'Synchronizing…'
      : retry ? 'Retry scheduled ' + new Date(retry.next).toLocaleTimeString()
        : queue.length ? 'Pending changes' : !online || error ? '' : 'Synced'
  return (
    <aside className={'sync-status sync-status-' + kind} aria-label="Synchronization">
      <span role="status" aria-live="polite" className="sync-text">
        {!online && 'Offline · '}{label} {queue.length > 0 && '(' + queue.length + ' pending)'}
      </span>
      {error && <span role="alert">{messages[error] || 'Sync stopped. Changes retained.'}</span>}
      {state.legacyWarning && <span>Legacy storage unavailable. Original entries were not imported.</span>}
      {(failed.length > 0 || (unsaved && localError)) && (
        <button className="btn-manual-sync" onClick={() => downloadCopy(state)}>Download private copy</button>
      )}
      {unsaved && localError && (
        <button className="btn-manual-sync" onClick={() => {
          if (confirm('Discard only the unsaved edit and return to the last local commit?')) onDiscard()
        }}>Discard draft</button>
      )}
      {failed.length > 0 && !unsaved && (
        <button className="btn-manual-sync" disabled={!online || busy} onClick={() => {
          const op = failed[0]
          const count = queue.filter(other => other.babyId === op.babyId).length
          if (confirm('Archive ' + count + ' local changes for the first failed profile and use the current server copy? If access was removed, the profile will disappear. Download a private copy first.')) onReconcile(op)
        }}>Use server copy</button>
      )}
      <button className="btn-manual-sync" disabled={saving || busy || (!online && !localError)}
        onClick={onManualSync}>{error ? 'Retry' : 'Sync now'}</button>
    </aside>
  )
}
