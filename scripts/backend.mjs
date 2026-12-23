import { setTimeout as wait } from 'node:timers/promises'
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'
import { createClient } from '@supabase/supabase-js'
import 'fake-indexeddb/auto'
import { localKey } from './local.mjs'
import { ledger, openLedger } from '../src/sync/store.js'
import { replay } from '../src/sync/replay.js'
import { createTransport } from '../src/sync/transport.js'

const url = 'http://127.0.0.1:58321'
const apiKey = localKey()
const probe = new pg.Client({ host:'127.0.0.1', port:58322, user:'babylog_probe',
  database:'postgres', password:'probe-local-only', connectionTimeoutMillis:5000 })
await probe.connect()
after(() => probe.end())
const clients = {}, sessions = {}
const roles = ['owner','editor','second','viewer','pending','other','revoked','admin','anonymous']
for (const role of roles) {
  const client = clients[role] = createClient(url,apiKey,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:role},
    global:{fetch:(path,options) => {
      assert.equal(new URL(path).origin,url)
      return fetch(path,{...options,redirect:'error'})
    }}
  })
  if (role === 'anonymous') continue
  const {data,error} = await client.auth.signInWithPassword({email:role+'@example.test',password:'fictional-local-3'})
  assert(!error,'local sign-in failed for '+role)
  sessions[role] = data.session
}
const uid = role => sessions[role].user.id
const op = () => crypto.randomUUID()
const activity = {type:'feeding',date:'2026-01-01',time:'10:30',data:{unit:'ml'}}
function command(target, action='create', expected=null, changes=activity, profile='robin') {
  return {operation_id:op(),resource:profile===target?'babies':'activities',target_id:target,
    baby_id:profile,action,expected_revision:expected,changes}
}
const mutate = (role,cmd) => clients[role].rpc(cmd.resource==='babies' && cmd.action==='delete' ?
  'delete_baby_if_current':'apply_babylog_mutation',{command:cmd})
const share = (role,request) => clients[role].rpc('manage_caregiver',{request})
function ok(r) {
  assert(!r.error,'unexpected error '+r.status+' '+r.error?.code)
  return r.data
}
function denied(r) { assert([401,403].includes(r.status),'expected denial, got '+r.status) }
async function proof(id) {
  return (await probe.query('select * from private.proof where operation_id=$1',[id])).rows
}
const row = async (table,id) => ok(await clients.owner.from(table).select('*').eq('id',id).maybeSingle())
async function race(profile,...requests) {
  await probe.query('begin')
  await probe.query('select pg_advisory_xact_lock(hashtextextended($1,31))',[profile])
  const pending = Promise.all(requests)
  try {
    const end = Date.now()+8000
    while (true) {
      const {rows} = await probe.query(`select count(*)::int as n from pg_locks
        where not granted and locktype='advisory' and (classid,objid) in
        (select classid,objid from pg_locks where pid=pg_backend_pid() and locktype='advisory')`)
      if (rows[0].n===requests.length) break
      assert(Date.now()<end,'requests did not reach independent lock waits')
    }
  } finally { await probe.query('commit') }
  return pending
}
const original = command('first')
test('duplicate waiters, identity and actor scope',async()=>{
  const [a,b] = await race('robin',mutate('editor',original),mutate('editor',original))
  assert.equal(ok(a).revision,1)
  assert.deepEqual(ok(b),a.data)
  assert.deepEqual(ok(await mutate('editor',original)),a.data)
  assert.equal((await mutate('editor',{...original,changes:{...activity,notes:'changed'}})).status,409)
  assert.equal((await row('activities','first')).user_id,uid('editor'))
  assert.equal((await row('activities','first')).data.unit,'ml')
  assert.equal((await proof(original.operation_id)).length,1)
  ok(await mutate('owner',{...original,target_id:'second'}))
  assert.deepEqual(new Set((await proof(original.operation_id)).map(r=>r.actor)),new Set([uid('owner'),uid('editor')]))
})

test('two caregivers at the same revision, stale delete',async()=>{
  const edits = ['editor','second'].map(role=>command('first','update',1,{notes:role}))
  const result = await race('robin',mutate('editor',edits[0]),mutate('second',edits[1]))
  assert.deepEqual(result.map(r=>r.status).sort(),[200,409])
  const winner = result.findIndex(r=>r.status===200)
  const saved = await row('activities','first')
  assert.equal(saved.notes,edits[winner].changes.notes)
  assert.equal(saved.revision,2)
  assert.equal((await proof(edits[1-winner].operation_id)).length,0)
  assert.equal((await mutate('owner',command('first','delete',1,null))).status,409)
  assert.equal((await row('activities','first')).revision,2)
})
for (const role of roles) test('policy matrix '+role,async()=>{
  const client = clients[role]
  const manage = ['owner','admin'].includes(role)
  const edit = manage || ['editor','second'].includes(role)
  const read = edit || role==='viewer'
  for (const table of ['babies','activities','caregivers','user_data']) {
    const rows = await client.from(table).select('*')
    if (role==='anonymous') denied(rows)
    else {
      const visible = table==='user_data'?role==='owner':table==='caregivers'?read||role==='pending':read
      assert.equal(ok(rows).length>0,visible,table)
      if (table==='caregivers' && !manage) assert(rows.data.length<=1)
    }
    for (const query of [client.from(table).insert(table==='user_data'?{user_id:uid('owner')}:{id:op()}),client.from(table).delete().not(table==='user_data'?'user_id':'id','is',null),
      client.from(table).update(table==='caregivers'?{permission:'admin'}:table==='user_data'?{data:{}}:{revision:99}).not(table==='user_data'?'user_id':'id','is',null)]) {
      const result = await query
      assert([401,403].includes(result.status),table+' '+query.method+' '+result.error?.code)
    }
  }
  assert((await client.from('receipts').select('*')).error)
  assert((await client.schema('private').from('receipts').select('*')).error)
  const id = 'case-'+role
  for (const cmd of [command(id),command(id,'update',1,{amount:5}),command(id,'delete',2,null)]) {
    const r = await mutate(role,cmd)
    if (edit) ok(r)
    else denied(r)
  }
  assert.equal(await row('activities',id),null)
  const profile = await row('babies','robin')
  const change = await mutate(role,command('robin','update',profile.revision,{name:'Robin'},'robin'))
  const invite = await share(role,{action:'invite',baby_id:'robin',email:id+'@example.test',name:'Fixture',role:'Other',permission:'view_only'})
  if (manage) {
    ok(change)
    const member = ok(invite)
    ok(await share(role,{action:'change',id:member.id,permission:'edit'}))
    ok(await share(role,{action:'revoke',id:member.id}))
  } else { denied(change); denied(invite) }
  if (role!=='owner') denied(await mutate(role,{...command('robin','delete',1,null),expected_activities:[]}))
})
test('forged identity, profile substitution and verified invitation',async()=>{
  denied(await share('other',{action:'invite',baby_id:'robin',user_id:uid('owner')}))
  denied(await mutate('other',{...original,operation_id:op()}))
  assert.equal((await mutate('owner',{...command('fake'),actor:uid('other')})).status,400)
  assert.equal((await mutate('owner',command('fake','create',null,{...activity,user_id:uid('other')}))).status,400)
  denied(await mutate('other',command('fake')))
  denied(await mutate('editor',command('first','update',2,{amount:2},'elsewhere')))
  denied(await share('other',{action:'accept',id:uid('pending')}))
  const accepted = ok(await share('pending',{action:'accept',id:uid('pending')}))
  assert.equal(accepted.user_id,uid('pending'))
  denied(await share('pending',{action:'accept',id:uid('pending')}))
  ok(await share('owner',{action:'revoke',id:accepted.id}))
})
const bucket = role => clients[role].storage.from('baby-photos')
// Generated transparent 1x1 PNG.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
const options = {contentType:'image/png'}
const path = uid('editor')+'/robin/pixel.png'
test('private bytes, list, upload, overwrite, delete and signing',async()=>{
  ok(await bucket('editor').upload(path,png,options))
  ok(await bucket('editor').update(path,png,options))
  for (const role of roles) {
    const allowed = ['owner','editor','second','admin','viewer'].includes(role)
    const list = await bucket(role).list(uid('editor')+'/robin')
    const read = await bucket(role).download(path)
    const sign = await bucket(role).createSignedUrl(path,300)
    assert.equal(!!list.data?.some(f=>f.name==='pixel.png'),allowed,role+' list')
    if (allowed) {
      assert.deepEqual(Buffer.from(await ok(read).arrayBuffer()),png)
      assert(ok(sign).signedUrl)
    } else assert(read.error && sign.error,role+' read/sign')
    if (role!=='editor') assert((await bucket(role).update(path,png,options)).error,role+' overwrite')
    if (!['owner','editor'].includes(role)) {
      await bucket(role).remove([path])
      ok(await bucket('owner').download(path))
    }
    if (role==='anonymous') continue
    const own = uid(role)+'/robin/sample.png'
    const result = await bucket(role).upload(own,png,options)
    if (allowed && role!=='viewer') {
      ok(result)
      ok(await bucket(role).remove([own]))
      assert((await bucket('owner').download(own)).error)
    } else assert(result.error)
  }
  const short = ok(await bucket('editor').createSignedUrl(path,2)).signedUrl
  assert.equal(new URL(short).origin,url)
  const download = () => fetch(short,{redirect:'error',cache:'no-store'})
  assert((await download()).ok)
  const deadline = Date.now()+12000
  let expired
  do {
    await wait(300)
    expired = await download()
  } while (expired.ok && Date.now()<deadline)
  assert([400,401,403].includes(expired.status),'signed URL remained usable')
  ok(await bucket('editor').download(path))
  assert((await bucket('editor').upload(uid('owner')+'/robin/spoof.png',png,options)).error)
  assert((await bucket('owner').upload(uid('owner')+'/robin/nested/bad.png',png,options)).error)
})
function transport(role,fetcher) {
  return createTransport({actor:uid(role),getSession:()=>sessions[role],url,apiKey,fetcher})
}
test('outbox restart, verified commit with dropped response, retry, cascade and cleanup intent',async()=>{
  const name = op()
  let db = await openLedger(name)
  let time = Date.now()
  const config = {now:()=>time,online:()=>true,random:()=>0,locks:null}
  let store = ledger(db,uid('owner'),config)
  const profile = {id:'finch',name:'Fictional Finch',activities:[{...activity,id:'meal'}]}
  await store.save(0,[profile])
  await replay(store,transport('owner'),{...config,online:()=>false})
  db.close()
  db = await openLedger(name)
  store = ledger(db,uid('owner'),config)
  const [first,child] = (await store.read()).queue
  let verified = false
  await replay(store,transport('owner',async(...args)=>{
    const result = await fetch(...args)
    verified = result.ok && (await proof(first.opId)).length===1 && (await row('babies','finch')).revision===1
    throw Error('drop')
  }),config)
  assert(verified)
  assert.equal((await store.read()).queue[0].failure,'network')
  time+=3000
  await replay(store,transport('owner'),config)
  const saved = await store.read()
  assert.equal(saved.queue.length,0)
  assert.equal(saved.versions['babies:finch'],1)
  assert.equal((await proof(first.opId)).length,1)
  assert.equal((await proof(child.opId)).length,1)
  const object = uid('owner')+'/finch/file.png'
  ok(await bucket('owner').upload(object,png,options))
  const guest = ok(await share('owner',{action:'invite',baby_id:'finch',email:'guest@example.test',
    name:'Guest',role:'Other',permission:'view_only'}))
  const fault = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
  const del = {...command('finch','delete',1,null,'finch'),expected_activities:[{id:'meal',version:1}]}
  assert.equal((await mutate('owner',{...del,expected_activities:[]})).status,409)
  assert.equal((await mutate('owner',{...del,operation_id:fault})).status,500)
  assert.equal((await proof(fault)).length,0)
  assert(await row('babies','finch'))
  assert(await row('activities','meal'))
  const jobs = async()=> (await probe.query("select profile from private.jobs where profile='finch'")).rowCount
  assert(await row('caregivers',guest.id))
  assert.equal(await jobs(),0)
  await store.save(saved.revision,[])
  const [deletion] = (await store.read()).queue
  await replay(store,transport('owner'),config)
  assert.equal((await store.read()).queue.length,0)
  assert.equal(await row('babies','finch'),null)
  assert.equal(await row('activities','meal'),null)
  assert.equal(await row('caregivers',guest.id),null)
  assert.equal(await jobs(),1)
  // Read the same outstanding work from a new transaction after interruption.
  const scan = async()=> (await probe.query("select remaining from private.jobs where profile='finch'")).rows
  await probe.query('begin')
  assert.deepEqual(await scan(),[{remaining:1}])
  await probe.query('rollback')
  assert.deepEqual(await scan(),[{remaining:1}])
  assert((await bucket('owner').download(object)).error)
  const again = ok(await mutate('owner',{...del,operation_id:deletion.opId}))
  assert.deepEqual(again,(await proof(deletion.opId))[0].result)
  assert.equal(await jobs(),1)
  assert.equal((await mutate('owner',command('finch','create',null,{name:'Late'},'finch'))).status,409)
  db.close()
})
test('create child vs delete cannot leave or resurrect an orphan',async()=>{
  ok(await mutate('owner',command('wren','create',null,{name:'Wren'},'wren')))
  const del = {...command('wren','delete',1,null,'wren'),expected_activities:[]}
  const add = command('late','create',null,activity,'wren')
  const [a,b] = await race('wren',mutate('owner',del),mutate('owner',add))
  assert([200,409].includes(a.status))
  assert.equal(b.status,a.status===200?403:200)
  assert.equal(!!await row('babies','wren'),b.status===200)
  assert.equal(!!await row('activities','late'),b.status===200)
})
test('visible stale edit, then revocation blocks previously authored activity, receipt, queued edit and fresh URLs',async()=>{
  const api = transport('editor')
  const db = await openLedger(op())
  const store = ledger(db,uid('editor'))
  const config = {online:()=>true,locks:null}
  await store.replace(0,await api.snapshot())
  const state = await store.read()
  state.babies[0].activities.find(a=>a.id==='first').notes='local'
  await store.save(state.revision,state.babies)
  ok(await mutate('second',command('first','update',2,{notes:'remote'})))
  await replay(store,api,config)
  assert.equal((await store.read()).queue[0].failure,'conflict')
  const signed = ok(await bucket('editor').createSignedUrl(path,300)).signedUrl
  assert.equal(new URL(signed).origin,url)
  const another = ledger(db,uid('second'))
  await another.replace(0,await transport('second').snapshot())
  const pending = await another.read()
  pending.babies[0].activities[0].notes='queued'
  await another.save(pending.revision,pending.babies)
  for (const role of ['editor','second']) ok(await share('owner',{action:'revoke',id:uid(role)}))
  await replay(another,transport('second'),config)
  assert.equal((await another.read()).queue[0].failure,'permission')
  denied(await mutate('editor',original))
  assert.deepEqual(ok(await clients.editor.from('activities').select('*')),[])
  assert((await bucket('editor').createSignedUrl(path,300)).error)
  assert((await bucket('editor').download(path)).error)
  assert((await fetch(signed,{redirect:'error'})).ok)
  ok(await bucket('owner').remove([path]))
  assert((await bucket('owner').download(path)).error)
  db.close()
})
