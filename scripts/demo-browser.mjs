import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFileSync, readdirSync, mkdirSync, renameSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { once } from 'node:events'

const record = process.argv.includes('--record')
const marker = 'FICTIONAL_PRIVATE_CANARY_491731'
const media = 'release/media'
mkdirSync(media, { recursive: true })
const require = createRequire(import.meta.url)
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
execFileSync('npm', ['run', 'build:demo'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_SUPABASE_URL: 'https://' + marker + '.invalid',
    VITE_SUPABASE_ANON_KEY: marker,
    SUPABASE_SERVICE_ROLE_KEY: marker,
  },
})
const files = readdirSync('dist-demo', { recursive: true, withFileTypes: true }).filter(
  (f) => !f.isDirectory(),
)
const assets = new Map()
for (const f of files) {
  assert(f.isFile())
  const file = f.parentPath + '/' + f.name
  const name = file.slice('dist-demo'.length)
  assert(/^\/(index\.html|assets\/index-[\w-]+\.(css|js))$/.test(name))
  const data = readFileSync(file, 'utf8')
  assert(!data.includes(marker))
  assert(
    !/supabase|localStorage|sessionStorage|indexedDB|VITE_|sourceMappingURL|sendBeacon|WebSocket|XMLHttpRequest|\bfetch\(|document\.cookie|@vercel|\/Users\//i.test(
      data,
    ),
    'Unexpected backend, storage or source reference',
  )
  for (const link of data.match(/https?:\/\/[^" )]+/g) || []) {
    assert(/^http:\/\/www.w3.org\/|^https:\/\/reactjs.org\/docs\/error-decoder/.test(link))
  }
  assets.set(name, data)
}
assert.equal(assets.size, 3)
assert(assets.get('/index.html').includes("connect-src 'none'"))
const server = createServer((req, res) => {
  const data = assets.get(req.url)
  const mime = { html: 'text/html', css: 'text/css', js: 'application/javascript' }[
    req.url.split('.').pop()
  ]
  res.writeHead(data ? 200 : 404, {
    'Content-Type': mime || 'text/plain',
    'Cache-Control': 'no-store',
  })
  res.end(data)
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const violations = new Set()
const issues = []
function guard(canary) {
  const local = window.localStorage
  const db = window.indexedDB
  const key = 'baby_tracker_offline_queue'
  const keys = [key, 'babies', 'sb-fictional-auth-token', 'activeBabyId']
  const access = []
  window.verifyDemo = async () => {
    if (canary) {
      if (!keys.every((k) => local.getItem(k) === canary) || local.length !== keys.length)
        return false
      const value = await new Promise((resolve) => {
        const req = db.open('babylog-sync-v1')
        req.onsuccess = () => {
          const read = req.result.transaction('accounts').objectStore('accounts').get('test')
          read.onsuccess = () => {
            req.result.close()
            resolve(read.result)
          }
        }
      })
      if (value !== canary) return false
    }
    if (access.length) throw Error(access.join(','))
    return true
  }
  for (const prop of [
    'localStorage',
    'sessionStorage',
    'indexedDB',
    'caches',
    'Notification',
    'WebSocket',
    'fetch',
    'XMLHttpRequest',
  ]) {
    Object.defineProperty(window, prop, {
      get() {
        access.push(prop)
        throw Error('Forbidden API ' + prop)
      },
    })
  }
  Object.defineProperty(document, 'cookie', {
    get() {
      access.push('cookie')
      return ''
    },
    set() {
      access.push('cookie')
    },
  })
  window.addEventListener('securitypolicyviolation', () => access.push('csp'))
}
async function exercise(width, seeded) {
  const mobile = width < 500
  const viewport = { width, height: mobile ? 844 : 960 }
  const context = await browser.newContext({
    viewport,
    serviceWorkers: 'block',
    ...(record && !mobile ? { recordVideo: { dir: 'release/raw', size: viewport } } : {}),
  })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  await context.route('**/*', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin === origin && assets.has(url.pathname) && !url.search && req.method() === 'GET')
      return route.continue()
    issues.push('unexpected request')
    return route.abort()
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes(marker)) issues.push('console ' + m.type())
  })
  page.on('pageerror', (e) => issues.push(e.name))
  page.on('download', () => issues.push('download'))
  if (seeded) {
    await page.goto(origin + '/index.html')
    await page.evaluate(async (canary) => {
      for (const key of [
        'baby_tracker_offline_queue',
        'babies',
        'sb-fictional-auth-token',
        'activeBabyId',
      ])
        localStorage.setItem(key, canary)
      await new Promise((resolve) => {
        const req = indexedDB.open('babylog-sync-v1', 1)
        req.onupgradeneeded = () => req.result.createObjectStore('accounts').put(canary, 'test')
        req.onsuccess = () => {
          req.result.close()
          resolve()
        }
      })
    }, marker)
  }
  await context.addInitScript(guard, seeded ? marker : null)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  const has = (text) => page.getByText(text, { exact: false }).first().waitFor()
  const pause = async (ms) => {
    if (record && !mobile) await new Promise((resolve) => setTimeout(resolve, ms))
  }
  async function check(name, scan = true) {
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      name + ' overflow',
    )
    assert(!(await page.content()).includes(marker))
    assert(await page.evaluate(() => window.verifyDemo()), name + ' privacy')
    if (name) await page.screenshot({ path: media + '/' + name + '.png', animations: 'disabled' })
    if (scan) {
      // Run the audit after privacy assertions. The checker has no remote loaders.
      if (!(await page.evaluate(() => !!window.axe))) await page.evaluate(axe)
      const results = await page.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
          })
        ).violations.map(
          (v) =>
            v.id +
            ' ' +
            v.nodes
              .map((n) => n.target.join(' '))
              .slice(0, 3)
              .join(', '),
        ),
      )
      for (const result of results) violations.add(result)
    }
  }
  await page.goto(origin + '/index.html')
  await has('Pip’s day')
  if (record && !mobile) {
    // Pacing for the silent guided recording only. Tests use state-based waits.
    const show = async (name, ms) => {
      await button(name).hover()
      await pause(450)
      await click(name)
      await pause(ms)
    }
    await pause(2200)
    await show('Take tour', 3200)
    await show('Add activity', 1500)
    await page.getByLabel('Amount (ml)').fill('140')
    await pause(1300)
    await show('Save activity', 2300)
    await show('Next', 2300)
    await show('Edit Feeding 15:30', 1000)
    await page.getByLabel('Amount (ml)').fill('145')
    await pause(1000)
    await show('Save activity', 1400)
    await show('Next', 4500)
    await show('Next', 3300)
    await show('Go offline', 1700)
    await show('Submit feed', 3100)
    await show('Reconnect', 2600)
    await show('Next', 2000)
    await show('Lose response', 4200)
    await show('Advance clock & retry', 3300)
    await show('Next', 2100)
    await show('Competing edits', 4500)
    await show('Keep shared version', 2200)
    await page.getByRole('button', { name: /Viewer/ }).click()
    await pause(1800)
    await show('Finish', 1000)
    await show('Dashboard', 2400)
    await show('Reset demo', 1200)
    await show('Reset everything', 1800)
    await check(null, false)
    const video = page.video()
    await context.close()
    renameSync(await video.path(), media + '/walkthrough.webm')
    return
  }
  await check(mobile ? 'mobile-dashboard' : 'desktop-dashboard')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'BUTTON')
  await page.keyboard.press('Enter')
  await has('Dashboard')
  await click('Add activity')
  await page.getByLabel('Activity type').selectOption('Sleep')
  await page.getByLabel('Duration (min)').fill('32')
  await page.getByRole('combobox', { name: 'Date' }).selectOption('13')
  await page.getByLabel('Time', { exact: true }).fill('16:10')
  await check(null)
  await click('Save activity')
  await click('Add activity')
  await page.getByLabel('Activity type').selectOption('Diaper')
  await click('Save activity')
  await has('5 changes')
  await click('Reset demo')
  await click('Reset everything')
  await click('Take tour')
  await click('End tour')
  await click('Take tour')
  await page.getByLabel('Profile', { exact: true }).selectOption('1')
  await has('Clover’s day')
  await click('Add activity')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('dialog').count(), 0)
  await click('Add activity')
  await page.getByLabel('Amount (ml)').fill('173')
  await click('Save activity')
  await has('173 ml')
  await click('Next')
  await click('Edit Feeding 15:30')
  await page.getByLabel('Amount (ml)').fill('171')
  await click('Save activity')
  await has('171 ml')
  await click('Delete Feeding 15:30')
  await click('Confirm delete')
  assert.equal(await page.getByText('171 ml').count(), 0)
  await page.getByLabel('Filter history').selectOption('Sleep')
  await click('Show more')
  await click('Next')
  await has('Growth · weight')
  await click('Next')
  await click('Go offline')
  await click('Submit feed')
  await has('OP-004 · create')
  await click('Reconnect')
  await has('OP-004 · Acknowledged individually')
  await click('Next')
  await click('Lose response')
  await has('Response lost after commit')
  await click('Advance clock & retry')
  await has('Receipt reused')
  await click('Next')
  await click('Competing edits')
  await has('Revision conflict')
  await click('Keep shared version')
  await page.getByRole('button', { name: /Viewer/ }).click()
  assert(await button('Submit feed').isDisabled())
  await click('Finish')
  await click('Dashboard')
  assert.equal(await button('Add activity').count(), 0)
  await click('Change role')
  await page.getByRole('button', { name: /Revoked/ }).click()
  await click('History')
  await has('Access revoked')
  assert.equal(await page.locator('.row').count(), 0)
  await click('Change role')
  await page.getByRole('button', { name: /Editor/ }).click()
  await click('Temporary failure')
  await has('Temporary failure before commit')
  await click('Advance clock & retry')
  await page.getByRole('button', { name: /Owner/ }).click()
  const reset = async () => {
    await click('Reset demo')
    await click('Reset everything')
    await has('Pip’s day')
  }
  await reset()
  await page.locator('.connection').click()
  await click('Dashboard')
  await click('View all')
  await check(mobile ? null : 'history')
  await click('Analytics')
  await check(mobile ? null : 'analytics')
  await click('Engineering Lab')
  await click('Go offline')
  await click('Submit feed')
  await click('Submit feed')
  await check(mobile ? null : 'lab-pending')
  await click('Reconnect')
  await has('OP-001 · Acknowledged individually')
  await has('OP-002 · Acknowledged individually')
  await click('Competing edits')
  await check(mobile ? null : 'lab-conflict')
  await reset()
  await click(mobile ? 'Engineering Lab' : 'Open lab')
  await has('Queue empty')
  await click('Go offline')
  await click('Submit feed')
  await check(null, false)
  await page.reload()
  await has('Pip’s day')
  await check(null, false)
  await context.close()
  console.log('PASS', width, seeded ? 'seeded' : 'fresh', 'workflows, isolation, overflow, reload')
}
try {
  await exercise(1440, false)
  if (!record) await exercise(390, true)
  assert.deepEqual(issues, [])
  assert.deepEqual([...violations], [])
  console.log('PASS Chrome', browser.version(), 'asset audit, network, console and axe checks')
} finally {
  await browser.close()
  server.close()
}
