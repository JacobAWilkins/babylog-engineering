import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createClient } from '@supabase/supabase-js'
import assert from 'node:assert/strict'
import { localKey } from './local.mjs'

const url = 'http://127.0.0.1:58321'
const key = localKey()
const client = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})
const {data:{session}} = await client.auth.signInWithPassword({email:'other@example.test',password:'fictional-local-3'})
assert(session)
const server = await createServer({
  configFile:false,envFile:false,envDir:false,plugins:[react()],
  define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(url),
    'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify(key)},
  server:{host:'127.0.0.1',port:0,hmr:false}
})
let browser
try {
  await server.listen()
  const root = server.resolvedUrls.local[0]
  browser = await chromium.launch({channel:'chrome',headless:true})
  const context = await browser.newContext({serviceWorkers:'block'})
  await context.addInitScript(value=>localStorage.setItem('sb-127-auth-token',JSON.stringify(value)),session)
  const ids = []
  await context.route('**/*',async route=>{
    const req = route.request()
    if (req.url().startsWith(root)) return route.continue()
    if (new URL(req.url()).origin!==url) return route.abort()
    if (req.url().endsWith('/rpc/apply_babylog_mutation') && req.method()==='POST') {
      ids.push(req.postDataJSON().command.operation_id)
      if (ids.length===1) {
        const result = await route.fetch({maxRedirects:0})
        assert(result.ok())
        assert.equal((await client.from('babies').select('revision').single()).data?.revision,1)
        return route.abort('failed')
      }
    }
    return route.continue()
  })
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  const status = text=>page.locator('.sync-status').getByRole('status').filter({hasText:text}).waitFor()
  await page.goto(root)
  await status('Synced')
  await context.setOffline(true)
  await status('Offline')
  await page.locator('.setup-form input[type=text]').fill('Fictional Jay')
  await page.getByRole('button',{name:'Get Started'}).click()
  await status('1 pending')
  await context.setOffline(false)
  await status('Synced')
  assert.equal(ids.length,2)
  assert.equal(ids[0],ids[1])
  const {data:jay} = await client.from('babies').select('id,revision').single()
  assert.equal(jay.revision,1)
  // The UI requires another profile before deletion is offered.
  const {error} = await client.rpc('apply_babylog_mutation',{command:{action:'create',resource:'babies',
    target_id:'spare',baby_id:'spare',operation_id:crypto.randomUUID(),changes:{name:'Fictional Sparrow'}}})
  assert(!error)
  await page.reload()
  await page.locator('[title="Settings"]:visible').first().click()
  page.on('dialog',dialog=>dialog.accept())
  const button = page.locator('.btn-delete-baby-settings').filter({hasText:'Fictional Jay'})
  const response = page.waitForResponse(r=>r.url().endsWith('/rpc/delete_baby_if_current') && r.request().method()==='POST')
  await button.click()
  assert((await response).ok())
  await status('Synced')
  assert.deepEqual((await client.from('babies').select('id')).data,[{id:'spare'}])
  console.log('PASS local Chrome',browser.version(),'offline, committed response loss, retry, Settings deletion')
} finally {
  await browser?.close()
  await server.close()
}
