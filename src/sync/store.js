import { openDB } from 'idb'
import { changes, check, keyOf, records, validId, versionValid } from './records.js'

const initial = actor => ({ actor, revision: 0, sequence: 0, queue: [], babies: [], versions: {}, loaded: false })
const number = n => Number.isSafeInteger(n) && n >= 0
const failures = ['auth', 'permission', 'conflict', 'invalid', 'unavailable', 'network', 'rate', 'server']
const allowed = {
  babies: ['name', 'birth_date', 'gender', 'photo_url', 'pinned_activities', 'health_data', 'milestone_data'],
  activities: ['type', 'date', 'time', 'duration', 'amount', 'notes', 'photos', 'logged_by', 'logged_at', 'data']
}

function validate(state, actor) {
  check(state.actor === actor && number(state.revision) && number(state.sequence)
    && Array.isArray(state.queue) && typeof state.loaded === 'boolean' && state.versions)
  records(state.babies)
  const ids = new Map()
  let last = 0
  for (const op of state.queue) {
    check(op.actor === actor && validId(op.opId) && !ids.has(op.opId)
      && number(op.seq) && op.seq > last && op.seq <= state.sequence
      && validId(op.id) && validId(op.babyId) && Object.hasOwn(allowed, op.table)
      && (op.table !== 'babies' || op.babyId === op.id)
      && ['create', 'update', 'delete'].includes(op.type)
      && ['pending', 'sending', 'retry', 'failed'].includes(op.status)
      && number(op.created) && number(op.attempts) && number(op.next)
      && (op.failure === null || failures.includes(op.failure))
      && (op.status !== 'sending' || (validId(op.claim) && number(op.until))))
    check(op.type === 'delete' ? op.payload === null
      : op.payload && Object.keys(op.payload).length === allowed[op.table].length
        && Object.keys(op.payload).every(k => allowed[op.table].includes(k)))
    if (op.type === 'delete' && op.table === 'babies') {
      check(Array.isArray(op.childIds) && op.childIds.every(validId))
    }
    if (op.type !== 'delete') {
      const body = op.payload
      if (op.table === 'babies') {
        check(typeof body.name === 'string' && body.name.trim() && Array.isArray(body.pinned_activities))
      } else {
        check(typeof body.type === 'string' && body.type.trim() && typeof body.time === 'string'
          && body.time && Number.isFinite(Date.parse(body.date)) && Array.isArray(body.photos)
          && body.data && typeof body.data === 'object')
      }
    }
    const key = keyOf(op.table, op.id)
    if (op.type === 'create') check(!op.after && op.base === null)
    else if (ids.has(op.after)) check(ids.get(op.after) === key && op.base === null)
    else check(versionValid(op.base) && op.base === state.versions[key])
    last = op.seq
    ids.set(op.opId, key)
  }
}

export function openLedger(name = 'babylog-sync-v1') {
  return openDB(name, 1, {
    upgrade(db) {
      db.createObjectStore('accounts')
      db.createObjectStore('quarantine')
    },
    blocking(_, __, ___, event) { event.target.close() },
  })
}

// Old snapshots may contain data from more than one account, even if tagged.
// Keep exact bytes apart from account data. Never delete the source on recovery.
export async function quarantineLegacy(db, storage) {
  const raw = storage.getItem('baby_tracker_offline_queue')
  if (raw === null) return
  const tx = db.transaction('quarantine', 'readwrite')
  try {
    const previous = await tx.store.getAll()
    if (!previous.includes(raw)) await tx.store.add(raw, previous.length + 1)
    await tx.done
  } catch (error) {
    await tx.done.catch(() => {})
    throw error
  }
}

export function ledger(db, actor, { capacity = 5000, now = Date.now, uuid = () => crypto.randomUUID() } = {}) {
  check(typeof actor === 'string' && validId(actor))
  async function transact(change) {
    const tx = db.transaction('accounts', change ? 'readwrite' : 'readonly')
    try {
      const state = await tx.store.get(actor) ?? initial(actor)
      validate(state, actor)
      if (change && change(state) !== false) {
        validate(state, actor)
        await tx.store.put(state, actor)
      }
      await tx.done
      return state
    } catch (error) {
      try { tx.abort() } catch { /* already aborted */ }
      await tx.done.catch(() => {})
      throw error
    }
  }

  return {
    actor,
    read: () => transact(),
    replace: (revision, snapshot) => transact(state => {
      if (state.queue.length || revision !== state.revision) return false
      const { babies, versions } = snapshot
      for (const key of records(babies).keys()) check(versionValid(versions[key]))
      if (state.loaded && JSON.stringify([state.babies, state.versions]) === JSON.stringify([babies, versions])) return false
      Object.assign(state, { babies, versions, loaded: true, revision: revision + 1 })
    }),
    save: (revision, babies) => transact(state => {
      check(revision === state.revision, 'stale')
      const diff = changes(state.babies, babies)
      if (!diff.length) return false
      check(state.queue.length + diff.length <= capacity, 'capacity')
      const tails = new Map(state.queue.map(op => [keyOf(op.table, op.id), op]))
      for (const row of diff) {
        const key = keyOf(row.table, row.id)
        const previous = tails.get(key)
        check(!previous || (previous.type !== 'delete' && row.type !== 'create'), 'stale')
        const base = previous || row.type === 'create' ? null : state.versions[key]
        state.queue.push({ ...row, actor, opId: uuid(), seq: ++state.sequence, created: now(),
          after: previous?.opId ?? null, base, status: 'pending', attempts: 0, next: 0, failure: null })
      }
      state.babies = babies
      state.loaded = true
      state.revision++
    }),
    claim: async () => {
      let claimed
      await transact(state => {
        const head = heads(state.queue).find(op => due(op) <= now())
        if (!head) return false
        if (head.status === 'sending') {
          head.attempts++
          if (head.attempts >= 6) {
            Object.assign(head, { status: 'failed', failure: 'network' })
            return
          }
        }
        if (head.childIds) {
          head.children = head.childIds.map(id => {
            const version = state.versions[keyOf('activities', id)]
            check(versionValid(version))
            return { id, version }
          })
        }
        Object.assign(head, { status: 'sending', claim: uuid(), until: now() + 60000 })
        claimed = head
      })
      return claimed
    },
    settle: (sent, result) => transact(state => {
      const index = state.queue.findIndex(op => op.opId === sent.opId)
      const op = state.queue[index]
      if (!op || sent.actor !== actor || op.status !== 'sending' || op.claim !== sent.claim) return false
      if (result.ok === true) {
        const key = keyOf(op.table, op.id)
        if (op.type === 'delete') delete state.versions[key]
        else {
          check(versionValid(result.version) && result.version !== op.base)
          state.versions[key] = result.version
          const child = state.queue.find(other => other.after === op.opId)
          if (child) child.base = result.version
        }
        state.queue.splice(index, 1)
      } else {
        op.attempts++
        op.failure = result.failure
        op.next = result.next ?? 0
        op.status = result.next == null ? 'failed' : 'retry'
        delete op.claim
        delete op.until
      }
    }),
    // Explicit user resolution only. Keep the rejected chain in the same
    // account transaction instead of reporting any of it as acknowledged.
    acceptServer: (failed, revision, snapshot) => transact(state => {
      const first = state.queue.find(op => op.babyId === failed.babyId)
      check(state.revision === revision && first?.status === 'failed'
        && first.opId === failed.opId && failed.actor === actor, 'stale')
      const matches = op => op.babyId === failed.babyId
      const local = state.babies.find(b => String(b.id) === failed.babyId)
      const remote = snapshot.babies.find(b => String(b.id) === failed.babyId)
      state.archived ??= []
      state.archived.push({ local, operations: state.queue.filter(matches), at: now() })
      state.queue = state.queue.filter(op => !matches(op))
      state.babies = state.babies.filter(b => b !== local)
      if (remote) {
        state.babies.push(remote)
        for (const key of records([remote]).keys()) {
          check(versionValid(snapshot.versions[key]))
          state.versions[key] = snapshot.versions[key]
        }
      }
      state.revision++
    }),
    retry: (authOnly = false) => transact(state => {
      for (const op of heads(state.queue)) {
        if (op.status !== 'failed' || (authOnly && op.failure !== 'auth')) continue
        // Do not rebase or change identity. A retry uses the same condition.
        Object.assign(op, { attempts: 0, status: 'pending', next: 0, failure: null })
      }
    }),
  }
}

export function heads(queue) {
  const seen = new Set()
  return queue.filter(op => !seen.has(op.babyId) && seen.add(op.babyId))
}

export const due = op => op.status === 'failed' ? Infinity : op.status === 'sending' ? op.until : op.next
