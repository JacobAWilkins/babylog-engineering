/** @jest-environment node */
import 'fake-indexeddb/auto'
import { openLedger, ledger, quarantineLegacy } from '../store'
import { fromServer } from '../records'
import { replay, nextWake, retryPlan } from '../replay'
import { createTransport } from '../transport'

let db, store, time, seq, name
const config = { now: () => time, uuid: () => 'id-' + ++seq }
const run = (send, other = store, options = {}) => replay(other, { send },
  { ...config, random: () => 0, online: () => true, ...options })
const baby = (name = 'Example', id = 'one') => ({ name, id, activities: [] })
const version = 1
const success = { ok: true, version }
const later = 2
const barrier = () => Promise.withResolvers()
beforeEach(async () => {
  name = crypto.randomUUID()
  db = await openLedger(name)
  seq = 0
  time = 1000
  store = ledger(db, 'alice', config)
})
afterEach(() => db.close())

test('committed projection and operation survive reopening offline', async () => {
  const saved = await store.save(0, [baby()])
  const send = jest.fn()
  await run(send, store, { online: () => false })
  expect(send).not.toHaveBeenCalled()
  db.close()
  db = await openLedger(name)
  store = ledger(db, 'alice', config)
  expect(await store.read()).toEqual(saved)
  await run(() => success)
  expect((await store.read()).queue).toEqual([])
})

test('capacity is atomic, duplicate projection is a no-op and stale revisions fail', async () => {
  const limited = ledger(db, 'alice', { ...config, capacity: 1 })
  const saved = await limited.save(0, [baby()])
  expect(await limited.save(1, [baby()])).toEqual(saved)
  await expect(limited.save(1, [baby('two')])).rejects.toThrow('capacity')
  await expect(limited.save(0, [])).rejects.toThrow('stale')
  expect(await store.read()).toEqual(saved)
})

test('quota error and aborted IndexedDB transaction leave previous commit intact', async () => {
  const saved = await store.save(0, [baby()])
  const original = IDBObjectStore.prototype.put
  const spy = jest.spyOn(IDBObjectStore.prototype, 'put')
  try {
    spy.mockImplementationOnce(() => { throw new DOMException('Full', 'QuotaExceededError') })
    await expect(store.save(1, [baby('two')])).rejects.toMatchObject({ name: 'QuotaExceededError' })
    spy.mockImplementationOnce(function (...args) {
      const req = original.apply(this, args)
      this.transaction.abort()
      return req
    })
    await expect(store.save(1, [baby('two')])).rejects.toBeDefined()
    expect(await store.read()).toEqual(saved)
  } finally { spy.mockRestore() }
})

test('quarantine is repeatable after interruption, preserving unattributed and malformed bytes', async () => {
  const storage = { getItem: jest.fn(() => '[{"type":"delete_activity","activityId":"old"}]') }
  const add = jest.spyOn(IDBObjectStore.prototype, 'add')
  add.mockImplementationOnce(() => { throw Error('interrupted') })
  await expect(quarantineLegacy(db, storage)).rejects.toThrow()
  add.mockRestore()
  await quarantineLegacy(db, storage)
  await quarantineLegacy(db, storage)
  storage.getItem.mockReturnValueOnce('broken')
  await quarantineLegacy(db, storage)
  expect(await db.getAll('quarantine')).toEqual([storage.getItem(), 'broken'])
  expect((await store.read()).queue).toEqual([])
})

test('invalid input and a corrupted actor fail closed', async () => {
  await expect(store.save(0, [baby('')])).rejects.toThrow()
  const data = await store.save(0, [baby()])
  data.queue[0].actor = 'other'
  await db.put('accounts', data, 'alice')
  const send = jest.fn()
  await expect(run(send)).rejects.toThrow()
  expect(send).not.toHaveBeenCalled()
  expect((await ledger(db, 'other').read()).babies).toEqual([])
  expect((await db.get('accounts', 'alice')).queue).toHaveLength(1)
})

test('two connections cannot claim one head, enqueue during send survives individual ack', async () => {
  const peer = await openLedger(name)
  const other = ledger(peer, 'alice', config)
  const started = barrier()
  const release = barrier()
  await store.save(0, [baby()])
  const send = jest.fn(async op => {
    started.resolve()
    await release.promise
    return op.type === 'create' ? success : { failure: 'permission' }
  })
  const draining = run(send)
  await started.promise
  await other.save(1, [baby('changed')])
  await run(send, other)
  expect(send).toHaveBeenCalledTimes(1)
  release.resolve()
  await draining
  expect((await other.read()).queue).toMatchObject([{ type: 'update', base: version, status: 'failed' }])
  peer.close()
})

test('crash recovery fences stale acknowledgments without reassigning identity', async () => {
  await store.save(0, [baby()])
  const first = await store.claim()
  time = first.until
  const next = await store.claim()
  expect(next.opId).toEqual(first.opId)
  await store.settle(first, success)
  expect((await store.read()).queue[0].claim).toEqual(next.claim)
  await store.settle(next, success)
  expect((await store.read()).queue).toHaveLength(0)
})

test('child creation, edit and deletion advance only on confirmed predecessor versions', async () => {
  const a = { type: 'sleep', time: '12:00', date: '2025-01-02', id: 'item' }
  await store.save(0, [{ ...baby(), activities: [a] }])
  await store.save(1, [{ ...baby(), activities: [{ ...a, duration: 10 }] }])
  await store.save(2, [baby()])
  const send = jest.fn(op => op.type === 'update' ? { ok: true, version: later } : success)
  await run(send)
  expect(send.mock.calls.map(([op]) => [op.actor, op.type, op.base])).toEqual([
    ['alice', 'create', null], ['alice', 'create', null], ['alice', 'update', version], ['alice', 'delete', later]
  ])
})

test('retry exhaustion is durable, bounded and manually recoverable with the same ID', async () => {
  const saved = await store.save(0, [baby()])
  const send = jest.fn(() => { throw Error('private') })
  for (let i = 0; i < 6; i++) {
    await run(send)
    time += 60000
  }
  expect(send).toHaveBeenCalledTimes(6)
  const state = await store.read()
  expect(state.queue[0]).toMatchObject({ attempts: 6, failure: 'network', status: 'failed' })
  expect(JSON.stringify(state)).not.toContain('private')
  await run(send)
  expect(send).toHaveBeenCalledTimes(6)
  await store.retry()
  await run(op => { expect(op.opId).toEqual(saved.queue[0].opId); return success })
  expect((await store.read()).queue).toHaveLength(0)
})

test('rate limit blocks dependents but another profile can proceed', async () => {
  await store.save(0, [baby(), baby('Next', 'two')])
  await store.save(1, [baby('edited'), baby('Next', 'two')])
  await run(op => op.id === 'one' ? { failure: 'rate', retryAfter: '120' } : success)
  const state = await store.read()
  expect(state.queue).toHaveLength(2)
  expect(nextWake(state.queue)).toBe(121000)
  expect(await store.claim()).toBeUndefined()
})

function api(getSession, fetcher) {
  return createTransport({ actor: 'alice', getSession, fetcher, url: 'https://example.invalid', apiKey: 'fixture', now: config.now })
}
const session = { user: { id: 'alice' }, access_token: 'token-a', expires_at: 99999 }

test('wrong actor and expired credentials never dispatch', async () => {
  const send = jest.fn()
  await store.save(0, [baby()])
  await run(api(() => ({ ...session, expires_at: 0 }), send).send)
  expect((await store.read()).queue[0].failure).toBe('auth')
  await store.retry(true)
  await run(api(() => ({ ...session, user: { id: 'other' } }), send).send)
  expect(send).not.toHaveBeenCalled()
})

test('sign-out aborts a pinned request and does not acknowledge it', async () => {
  const controller = new AbortController()
  await store.save(0, [baby()])
  const fetcher = jest.fn(async () => {
    controller.abort()
    return Response.json([{ id: 'one', revision: version }])
  })
  await run(api(() => session, fetcher).send, store, { signal: controller.signal })
  expect(fetcher.mock.calls[0][1].headers.Authorization).toBe('Bearer token-a')
  expect(fetcher.mock.calls[0][1].signal.aborted).toBe(true)
  expect((await store.read()).queue).toHaveLength(1)
})

test.each([[403, 'permission'], [400, 'invalid'], [503, 'server'], [429, 'rate']])(
  'HTTP %i is classified as %s', async (status, failure) => {
    await store.save(0, [baby()])
    await run(api(() => session, () => new Response(null, { status })).send)
    const [op] = (await store.read()).queue
    expect(op.failure).toBe(failure)
    expect(op.next).toBe(status === 503 || status === 429 ? 2000 : 0)
  })

test('lost response after commit cannot overwrite a newer revision', async () => {
  await store.replace(0, fromServer([{ id: 'one', name: 'Example', revision: version }], []))
  await store.save(1, [baby('edit')])
  let commits = 0
  const fetcher = jest.fn(async (url, options) => {
    if (!commits) {
      commits++
      throw Error('lost response')
    }
    return Response.json([])
  })
  const { send } = api(() => session, fetcher)
  await run(send)
  time += 2000
  await run(send)
  expect(commits).toBe(1)
  expect(fetcher).toHaveBeenCalledTimes(2)
  for (const [url, options] of fetcher.mock.calls) {
    expect(new URL(url).pathname).toBe('/rest/v1/rpc/apply_babylog_mutation')
    const { command } = JSON.parse(options.body)
    expect(command).toMatchObject({ expected_revision: version, action: 'update', target_id: 'one' })
    expect(command.operation_id).toBe(JSON.parse(fetcher.mock.calls[0][1].body).command.operation_id)
    expect(command.changes).not.toHaveProperty('user_id')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).not.toHaveProperty('user_id')
  }
  expect((await store.read()).queue[0].failure).toBe('conflict')
})

test('archiving a conflict is explicit, fenced by revision and preserves unrelated work', async () => {
  await store.save(0, [baby(), baby('Other', 'two')])
  const sent = await store.claim()
  await store.settle(sent, { failure: 'conflict' })
  const snapshot = fromServer([{ id: 'one', name: 'Remote', revision: later }], [])
  await expect(store.acceptServer(sent, 0, snapshot)).rejects.toThrow('stale')
  const state = await store.acceptServer(sent, 1, snapshot)
  expect(state.archived[0].operations[0].opId).toBe(sent.opId)
  expect(state.queue.map(op => op.id)).toEqual(['two'])
  expect(state.babies.map(b => b.name)).toContain('Remote')
})

test('a stale remote read never replaces a pending local change or a newer refresh', async () => {
  const old = fromServer([{ id: 'one', name: 'Old', revision: version }], [])
  const newer = fromServer([{ id: 'one', name: 'New', revision: later }], [])
  const current = await store.replace(0, newer)
  expect(await store.replace(0, old)).toEqual(current)
  const saved = await store.save(1, [baby('local')])
  expect(await store.replace(2, old)).toEqual(saved)
})

test('duplicate insert is never converted into an upsert', async () => {
  await store.save(0, [baby()])
  const fetcher = jest.fn(async () => new Response(null, { status: 409 }))
  await run(api(() => session, fetcher).send)
  expect(fetcher.mock.calls[0][1].method).toBe('POST')
  expect(fetcher.mock.calls[0][1].headers.Prefer).toBe('return=representation')
  expect((await store.read()).queue[0].failure).toBe('conflict')
})

test('authenticated reads include only owned profiles and active shares', async () => {
  const rows = {
    caregivers: [{ user_id: 'alice', status: 'active', baby_id: 'shared' }],
    babies: ['mine', 'shared', 'unrelated'].map(id => ({ id, name: id, revision: version,
      user_id: id === 'mine' ? 'alice' : 'other' })),
    activities: [],
  }
  const fetcher = async url => {
    const data = rows[new URL(url).pathname.split('/').pop()]
    return Response.json(data, { headers: { 'Content-Range': '*/' + data.length } })
  }
  const snapshot = await api(() => session, fetcher).snapshot()
  expect(snapshot.babies.map(b => b.id)).toEqual(['mine', 'shared'])
})

test('server failure of the deletion RPC keeps the profile operation without partial deletes', async () => {
  await store.replace(0, fromServer([{ id: 'one', name: 'Example', revision: version }], []))
  await store.save(1, [])
  const fetcher = jest.fn(async () => new Response(null, { status: 404 }))
  await run(api(() => session, fetcher).send)
  expect(fetcher).toHaveBeenCalledTimes(1)
  expect(fetcher.mock.calls[0][0]).toMatch(/rpc\/delete_baby_if_current$/)
  expect((await store.read()).queue[0]).toMatchObject({ type: 'delete', failure: 'unavailable' })
})

test('retry plans honor HTTP dates, jitter, bounds and permanent classifications', () => {
  expect(retryPlan('rate', 0, new Date(90000).toUTCString(), time, () => 0)).toEqual({ failure: 'rate', next: 90000 })
  expect(retryPlan('network', 1, undefined, time, () => 0.5).next).toBe(4000)
  expect(retryPlan('server', 5, undefined, time, () => 0)).toEqual({ failure: 'server' })
  expect(retryPlan('permission', 0, undefined, time, () => 0)).toEqual({ failure: 'permission' })
})

test('a damaged payload is retained and never dispatched', async () => {
  const state = await store.save(0, [baby()])
  state.queue[0].payload.user_id = 'not-allowed'
  await db.put('accounts', state, 'alice')
  const send = jest.fn()
  await expect(run(send)).rejects.toThrow('invalid')
  expect(send).not.toHaveBeenCalled()
  expect(await db.get('accounts', 'alice')).toEqual(state)
})

test('deletion includes the latest acknowledged child version, never an unconditional cascade', async () => {
  const activity = { type: 'feeding', time: '01:00', date: '2025-03-02', id: 'feed' }
  await store.save(0, [{ ...baby(), activities: [activity] }])
  await store.save(1, [])
  const send = jest.fn(op => op.table === 'babies' ? success : { ok: true, version: later })
  await run(send)
  expect(send.mock.calls[2][0]).toMatchObject({ type: 'delete', table: 'babies', base: version,
    children: [{ id: 'feed', version: later }] })
})

test('HTTP success with missing representation cannot acknowledge a write', async () => {
  await store.save(0, [baby()])
  await run(api(() => session, async () => new Response(null, { status: 204 })).send)
  expect((await store.read()).queue[0]).toMatchObject({ status: 'failed', failure: 'conflict' })
})

test('legacy imports require a matching authenticated record and use deterministic IDs', async () => {
  const apiFor = user_id => api(() => session, () => Response.json([{ user_id, data: { babyName: 'Legacy' } }]))
  await expect(apiFor('other').legacy()).rejects.toThrow('unavailable')
  const data = await apiFor('alice').legacy()
  expect(data).toEqual(await apiFor('alice').legacy())
  await store.save(0, data)
  expect((await store.read()).queue[0].actor).toBe('alice')
})

test('a switched session after dispatch cannot acknowledge an operation', async () => {
  await store.save(0, [baby()])
  const current = jest.fn().mockReturnValueOnce(session).mockReturnValue({ ...session, user: { id: 'beta' } })
  const fetcher = async () => Response.json([{ id: 'one', revision: version }])
  await run(api(current, fetcher).send)
  expect((await store.read()).queue[0]).toMatchObject({ status: 'failed', actor: 'alice', failure: 'auth' })
  expect((await ledger(db, 'beta').read()).queue).toHaveLength(0)
})

test('timestamp-era base is never silently rebased to an integer', async () => {
  const fetcher = jest.fn()
  const { send } = api(() => session, fetcher)
  expect(await send({ actor: 'alice', type: 'update', base: '2025-01-01T01:00:00Z' }))
    .toEqual({ failure: 'conflict' })
  expect(fetcher).not.toHaveBeenCalled()
})

test.each([{ revision: 2 }, { target_id: 'other' }, { operation_id: 'other' }, { action: 'update' }])(
  'mismatched RPC receipt remains visible %j', async mismatch => {
    await store.save(0, [baby()])
    const [op] = (await store.read()).queue
    await run(api(() => session, () => Response.json({
      operation_id: op.opId, resource: 'babies', target_id: 'one', action: 'create', revision: 1, ...mismatch
    })).send)
    expect((await store.read()).queue[0]).toMatchObject({ opId: op.opId, status: 'failed', failure: 'conflict' })
  })
