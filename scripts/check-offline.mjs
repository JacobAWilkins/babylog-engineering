// Run only from the project root. No Supabase SDK, env file or real browser profile.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'

const fixture = `
export const supabaseUrl = location.origin
export const supabaseAnonKey = 'synthetic'
let actor = 'alpha'
const session = () => actor && ({ user: { id: actor }, access_token: actor, expires_at: 4102444800 })
const listeners = new Set()
window.switchActor = id => {
  actor = id
  for (const listener of listeners) listener(id ? 'SIGNED_IN' : 'SIGNED_OUT', session())
}
export const supabase = {
  auth: {
    onAuthStateChange(fn) {
      listeners.add(fn)
      fn('INITIAL_SESSION', session())
      return {data: {subscription: {unsubscribe: () => listeners.delete(fn)}}}
    },
    getSession: async () => ({data: {session: session()}}),
    signOut: async () => {window.switchActor(null); return {}}
  },
  channel: () => ({on(){return this},subscribe(){}}),
  removeChannel(){},
  from: () => ({select(){return this},eq(){return this},single:async()=>({data:null})})
}
`
const server = await createServer({
  configFile: false, envFile: false, envDir: false,
  server: { host: '127.0.0.1', port: 0, hmr: false },
  plugins: [{name: 'fictional-auth', enforce: 'pre',
    load(id) { if (id.endsWith('/src/lib/supabaseClient.js')) return fixture }
  }, react()],
})
let browser
try {
  await server.listen()
  const root = server.resolvedUrls.local[0]
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const writes = []
  const profiles = []
  const activities = []
  await context.route('**/*', async route => {
    const req = route.request()
    if (!req.url().startsWith(root)) return route.abort()
    if (!req.url().includes('/rest/v1/')) return route.continue()
    const token = req.headers().authorization
    const table = new URL(req.url()).pathname.split('/').pop()
    if (req.method() !== 'GET') {
      const { command } = req.postDataJSON()
      writes.push([token, command.resource, req.method()])
      const row = { ...command.changes, id: command.target_id, user_id: 'alpha', baby_id: command.baby_id, revision: 1 }
      if (command.resource === 'babies') profiles.push(row)
      else activities.push(row)
      return route.fulfill({ json: { operation_id: command.operation_id, resource: command.resource,
        action: command.action, target_id: command.target_id, revision: 1 } })
    }
    const rows = token === 'Bearer alpha' ? ({ babies: profiles, activities })[table] || [] : []
    await route.fulfill({ json: rows, headers: { 'Content-Range': '*/' + rows.length } })
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.name))
  page.setDefaultTimeout(10000)
  const status = text => page.locator('.sync-status').getByRole('status').filter({ hasText: text }).waitFor()
  await page.goto(root)
  await status('Synced')
  await context.setOffline(true)
  await status('Offline')
  await page.locator('.setup-form input[type=text]').fill('Synthetic Robin')
  // Abort a real IDB write and confirm the UI never presents a durable success.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      IDBObjectStore.prototype.put = put
      const request = put.apply(this, args)
      this.transaction.abort()
      return request
    }
  })
  await page.getByRole('button', {name:'Get Started'}).click()
  await status('Not saved')
  await page.getByRole('button', {name:'Retry'}).click()
  await status('1 pending')
  assert.equal(writes.length, 0)
  // Serve the JS shell on reload, keeping the replay worker offline.
  await page.close()
  const restarted = await context.newPage()
  restarted.setDefaultTimeout(10000)
  await restarted.addInitScript(() => Object.defineProperty(navigator, 'onLine', { value: false, configurable: true }))
  await context.setOffline(false)
  restarted.on('pageerror', error => errors.push(error.name))
  await restarted.goto(root)
  const next = text => restarted.locator('.sync-status').getByRole('status').filter({ hasText: text }).waitFor()
  await next('1 pending')
  assert.ok((await restarted.locator('body').innerText()).includes('Synthetic Robin'))
  await restarted.evaluate(() => window.switchActor('beta'))
  await restarted.getByText('No offline data', {exact:false}).waitFor()
  assert.ok(!(await restarted.locator('body').innerText()).includes('Synthetic Robin'))
  await restarted.evaluate(() => { delete navigator.onLine; window.dispatchEvent(new Event('online')) })
  await next('Synced')
  assert.equal(writes.length, 0)
  await restarted.evaluate(() => window.switchActor('alpha'))
  await next('Synced')
  await restarted.getByText('Synthetic Robin', {exact:false}).first().waitFor()
  assert.deepEqual(writes, [['Bearer alpha','babies','POST']])
  // Two independent app instances observe the same origin and compete to drain.
  const peer = await context.newPage()
  peer.on('pageerror', error => errors.push(error.name))
  peer.setDefaultTimeout(10000)
  await peer.goto(root)
  const peerStatus = text => peer.locator('.sync-status').getByRole('status').filter({ hasText: text }).waitFor()
  await peerStatus('Synced')
  await context.setOffline(true)
  await next('Offline')
  await restarted.getByRole('button', {name: '+ Add Activity', exact: true}).click()
  await restarted.getByRole('button', {name: /Save Activity/}).click()
  await next('1 pending')
  await peerStatus('1 pending')
  await context.setOffline(false)
  await Promise.all([next('Synced'), peerStatus('Synced')])
  assert.equal(activities.length, 1)
  assert.equal(activities[0].baby_id, profiles[0].id)
  assert.equal(activities[0].user_id, 'alpha')
  assert.equal(writes.length, 2)
  await peer.close()
  await restarted.evaluate(() => window.switchActor(null))
  await restarted.locator('.auth-container').waitFor()
  assert.ok(!(await restarted.locator('body').innerText()).includes('Synthetic Robin'))
  assert.deepEqual(errors, [])
  console.log('PASS Chrome', browser.version(), 'aborted save, retry, restart, account switch, two-tab activity replay and logout')
} finally {
  await browser?.close()
  await server.close()
}
