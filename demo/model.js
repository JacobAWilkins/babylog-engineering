import { retryPlan } from '../src/sync/retry.js'

export const profiles = [
  { name: 'Pip', age: 5, weight: [3.4, 4.3, 5.1, 5.7, 6.3, 6.8] },
  { name: 'Clover', age: 8, weight: [5.6, 6.1, 6.7, 7.2, 7.6, 8.1] },
]
export const people = { Owner: 'River', Editor: 'Robin', Viewer: 'Sage', Revoked: 'Ash' }
export const types = ['Feeding', 'Sleep', 'Diaper']
export const writable = (role) => role === 'Owner' || role === 'Editor'
export const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const unit = (type) => ({ Feeding: 'ml', Sleep: 'min', Diaper: 'change' })[type]
export const duration = (n) => Math.floor(n / 60) + 'h ' + (n % 60) + 'm'

function fixture(index) {
  const rows = []
  for (let day = 1; day <= 14; day++) {
    const variation = (day * 7 + index * 3) % 5
    const add = (time, type, value) =>
      rows.push({ id: index + '-' + rows.length, day, time, type, value, revision: 1 })
    const feeds = ['06:45', '09:30', '12:15', '15:10', '18:40', '21:00']
    for (const [i, t] of feeds.entries()) {
      if (day === 14 && i > 3) break
      add(t, 'Feeding', 110 + 10 * ((variation + i + index) % 5))
    }
    add('00:00', 'Sleep', 340 + variation * 10)
    add('08:00', 'Sleep', 50 + variation * 5)
    add('13:00', 'Sleep', 65 + variation * 5)
    if (day < 14) add('21:30', 'Sleep', 150)
    for (const t of ['07:15', '10:00', '12:40', '14:45', '17:00', '20:15'].slice(
      0,
      day === 14 ? 4 : 5 + (variation % 2),
    ))
      add(t, 'Diaper', 1)
  }
  return rows
}
export function initial() {
  const server = profiles.map((_, i) => fixture(i))
  return {
    server,
    local: structuredClone(server),
    profile: 0,
    role: 'Owner',
    online: true,
    events: ['Ready for a simulated operation'],
    sequence: 0,
    queue: [],
    receipts: {},
    mutations: 0,
  }
}
export const ordered = (rows) =>
  [...rows].sort((a, b) => b.day - a.day || b.time.localeCompare(a.time))
function log(s, text) {
  s.events = [text, ...s.events].slice(0, 12)
}
function apply(rows, op) {
  const next = rows.filter((r) => r.id !== op.row.id)
  if (op.kind !== 'delete') next.push({ ...op.row, revision: op.base + 1 })
  return next
}
function drain(s) {
  while (s.online && s.queue.length) {
    const op = s.queue[0]
    if (op.actor !== s.role || !writable(s.role) || op.conflict || op.retry) return
    const rows = s.server[op.profile]
    const current = rows.find((r) => r.id === op.row.id)
    if (op.fault !== 'temporary') {
      if (s.receipts[op.id]?.actor === op.actor)
        log(s, op.id + ' · Receipt reused without another write')
      else if ((current?.revision ?? 0) !== op.base) {
        op.conflict = true
        log(s, op.id + ' · Conflict at v' + op.base + ' · current v' + current.revision)
        return
      } else {
        s.server[op.profile] = apply(rows, op)
        s.receipts[op.id] = { actor: op.actor, revision: op.base + 1 }
        s.mutations++
        log(s, op.id + ' · Committed v' + (op.base + 1) + ' with receipt')
      }
    }
    if (op.fault) {
      const failure = op.fault === 'temporary' ? 'server' : 'network'
      op.retry = retryPlan(failure, 0, null, 0, () => 0).next
      log(
        s,
        op.id +
          (failure === 'server'
            ? ' · Temporary failure before commit'
            : ' · Response lost after commit'),
      )
      return
    }
    s.queue.shift()
    log(s, op.id + ' · Acknowledged individually')
  }
}

// Pure transitions keep the simulated clock and request sequence reproducible.
export function transition(state, action) {
  if (action.type === 'reset') return initial()
  const s = structuredClone(state)
  const p = s.profile
  switch (action.type) {
    case 'profile':
      if (!s.queue.length && profiles[action.index]) s.profile = action.index
      break
    case 'role':
      if (!s.queue.length && Object.hasOwn(people, action.role)) {
        s.role = action.role
        s.events = ['Switched to ' + action.role]
      }
      break
    case 'network':
      s.online = !s.online
      log(s, s.online ? 'Connection restored' : 'Connection paused')
      break
    case 'retry': {
      const op = s.queue[0]
      if (!s.online || !op?.retry) return state
      log(s, op.id + ' · Retry with original identity')
      delete op.retry
      delete op.fault
      break
    }
    case 'resolve': {
      if (!s.queue[0]?.conflict) return state
      const op = s.queue.shift()
      const current = s.server[p].find((r) => r.id === op.row.id)
      s.local[p] = s.local[p].map((r) => (r.id === current.id ? current : r))
      log(s, op.id + ' · Accepted shared v' + current.revision)
      break
    }
    case 'submit': {
      if (!writable(s.role) || s.queue.some((o) => o.row.id === action.row?.id)) return state
      const id = 'OP-' + String(++s.sequence).padStart(3, '0')
      const row = action.row || { type: 'Feeding', value: 140, day: 14, time: '15:30' }
      const prior = s.local[p].find((r) => r.id === row.id)
      if (
        (row.id && !prior) ||
        !types.includes(row.type) ||
        !Number.isInteger(row.value) ||
        row.value < 1 ||
        row.value > 1440 ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(row.time)
      )
        return state
      const op = {
        id,
        profile: p,
        actor: s.role,
        row: { ...row, id: row.id || id },
        base: row.revision ?? 0,
        kind: prior ? (action.remove ? 'delete' : 'update') : 'create',
        fault: action.fault,
      }
      s.local[p] = apply(s.local[p], op)
      s.queue.push(op)
      log(s, id + ' · Queued ' + op.kind)
      break
    }
    case 'compete': {
      if (!writable(s.role) || s.queue.length || !s.online) return state
      const row = ordered(s.server[p]).find((r) => r.type === 'Feeding')
      if (!row) return state
      const other = s.role === 'Owner' ? 'Editor' : 'Owner'
      const first = transition(
        { ...s, role: other },
        { type: 'submit', row: { ...row, value: 150 } },
      )
      first.role = s.role
      log(first, 'Other caregiver won · v' + (row.revision + 1) + ' · 150 ml')
      return transition(first, { type: 'submit', row: { ...row, value: 120 } })
    }
  }
  drain(s)
  return s
}
