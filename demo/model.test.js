/** @jest-environment node */
import { initial, transition, ordered } from './model.js'

const act = (state, type, options = {}) => transition(state, { type, ...options })
const submit = (state, fault) => act(state, 'submit', { fault })

test('deterministic reset discards local, simulated server and role state', () => {
  let s = act(initial(), 'profile', { index: 1 })
  s = act(s, 'role', { role: 'Editor' })
  s = submit(s, 'lost')
  expect(act(s, 'reset')).toEqual(initial())
})

test('offline submissions survive another enqueue and acknowledge independently in FIFO order', () => {
  const original = initial()
  const s = submit(submit(act(original, 'network')))
  expect(s.server).toEqual(original.server)
  expect(s.local[0]).toHaveLength(original.local[0].length + 2)
  expect(s.queue.map((o) => o.id)).toEqual(['OP-001', 'OP-002'])
  expect(act(s, 'role', { role: 'Viewer' }).role).toBe('Owner')
  const online = act(s, 'network')
  expect(online.queue).toHaveLength(0)
  expect(online.events.filter((e) => e.includes('Acknowledged')).reverse()).toEqual([
    'OP-001 · Acknowledged individually',
    'OP-002 · Acknowledged individually',
  ])
  expect(online.server).toEqual(online.local)
})

test.each([
  ['lost', 1],
  ['temporary', 0],
])('%s preserves identity across retry', (fault, committed) => {
  const s = submit(initial(), fault)
  expect(s.mutations).toBe(committed)
  expect(s.queue[0]).toMatchObject({ id: 'OP-001', retry: 1000 })
  const done = act(s, 'retry')
  expect(done.mutations).toBe(1)
  expect(done.receipts).toEqual({ 'OP-001': { actor: 'Owner', revision: 1 } })
  expect(done.queue).toHaveLength(0)
  expect(done.local).toEqual(done.server)
})

test('both edits keep the original revision until explicit resolution', () => {
  const conflict = act(initial(), 'compete')
  const [op] = conflict.queue
  expect(op).toMatchObject({ base: 1, conflict: true })
  expect(conflict.mutations).toBe(1)
  expect(conflict.receipts['OP-001'].actor).toBe('Editor')
  expect(op.actor).toBe('Owner')
  expect(ordered(conflict.server[0])[0]).toMatchObject({ id: op.row.id, value: 150, revision: 2 })
  expect(ordered(conflict.local[0])[0].value).toBe(120)
  const done = act(conflict, 'resolve')
  expect(done.local).toEqual(done.server)
  expect(done.queue).toHaveLength(0)
  expect(done.mutations).toBe(1)
})

test.each(['Viewer', 'Revoked'])('%s cannot bypass disabled controls', (role) => {
  const s = act(initial(), 'role', { role })
  expect(submit(s)).toEqual(s)
  expect(act(s, 'compete')).toEqual(s)
})
