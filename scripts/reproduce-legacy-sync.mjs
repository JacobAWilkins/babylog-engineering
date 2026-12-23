import { Buffer } from 'node:buffer'
// Historical characterization only. No SDK, storage, or network access.
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const source = execFileSync('git', ['show', '74b6a37:src/utils/cloudSync.js'], { encoding: 'utf8' })
  .replaceAll('console.', 'quiet.').replace("import { supabase } from '../lib/supabaseClient'", 'const quiet = { warn() {}, error() {} }; const supabase = globalThis.mockClient')
const key = 'baby_tracker_offline_queue'
const storage = new Map()
let online, full, respond
const calls = []
const read = () => JSON.parse(storage.get(key) || '[]')
const write = (id, actor = 'a') => sync.syncBabiesToCloud(actor, [{ id, name: 'Example' }])
globalThis.mockClient = {
  from: () => ({
    upsert(rows) {
      calls.push(rows)
      return { select: () => respond() }
    }
  })
}
Object.defineProperty(globalThis, 'navigator', { value: { get onLine() { return online } } })
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: k => storage.get(k),
  setItem(k, value) {
    if (full) throw Object.assign(new Error('Full'), { name: 'QuotaExceededError' })
    storage.set(k, value)
  },
  removeItem: k => storage.delete(k)
} })
const sync = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
test.beforeEach(() => {
  storage.clear()
  calls.length = 0
  full = online = false
  respond = () => ({ error: null })
})
test('oldest change disappears at 51', async () => {
  for (let i = 0; i <= 50; i++) await write(String(i))
  assert.equal(read().length, 41)
  assert.equal(read()[0].data[0].id, '10')
})
test('quota failure destroys existing queue', async () => {
  await write('first')
  full = true
  await write('next')
  assert.equal(storage.has(key), false)
})
test('resolved failure is acknowledged', async () => {
  await write('one')
  online = true
  respond = () => ({ error: { message: 'synthetic' } })
  assert.equal((await sync.processOfflineQueue('a')).success, true)
  assert.equal(read().length, 0)
})
test('enqueue during drain is lost', async () => {
  await write('one')
  online = true
  const drain = sync.processOfflineQueue('a')
  online = false
  await write('two')
  await drain
  assert.equal(read().length, 0)
  assert.equal(calls.length, 1)
})
test('replay replaces actor', async () => {
  await write('one')
  online = true
  await sync.processOfflineQueue('b')
  assert.equal(calls[0][0].user_id, 'b')
})
test('deletion has no owner', async () => {
  await sync.deleteActivityFromCloud('one')
  assert.equal(read()[0].userId, undefined)
})
test('workers both send the same operation', async () => {
  await write('one')
  online = true
  await Promise.all([sync.processOfflineQueue('a'), sync.processOfflineQueue('a')])
  assert.equal(calls.length, 2)
})
test('unconditional old snapshot replaces newer value in a model of upsert', async () => {
  await write('one')
  let name = 'More recent'
  online = true
  respond = () => { name = calls.at(-1)[0].name; return { error: null } }
  await sync.processOfflineQueue('a')
  assert.equal(name, 'Example')
})
