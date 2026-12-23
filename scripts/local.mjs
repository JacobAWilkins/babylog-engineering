import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const project = 'babylog-disposable-p3'
const cli = 'node_modules/.bin/supabase'
const env = { ...process.env, SUPABASE_TELEMETRY_DISABLED: '1' }
for (const key of Object.keys(env)) {
  if (/SUPABASE|^PG|DATABASE_URL/.test(key) && key !== 'SUPABASE_TELEMETRY_DISABLED') delete env[key]
}
function run(bin, ...args) {
  const result = spawnSync(bin, args, { env, encoding: 'utf8', stdio: ['ignore','pipe','pipe'], maxBuffer: 32e6 })
  if (result.status !== 0) {
    // Never forward CLI status output, connection strings or keys to CI.
    const stage = result.stderr?.match(/Applying migration [\w.]+/g)?.at(-1)
    const code = result.stderr?.match(/SQLSTATE \w+/)?.[0]
    throw Error([bin,args[0],'failed',stage,code].filter(Boolean).join(' '), { cause: result.error })
  }
  return result.stdout.trim()
}
function guard(active = true) {
  assert.equal(readFileSync('supabase/config.toml','utf8').split('\n')[0], 'project_id = "' + project + '"')
  for (const path of ['supabase/.temp/project-ref','supabase/.env','.env']) assert(!existsSync(path))
  assert(!env.DOCKER_HOST || env.DOCKER_HOST.startsWith('unix:///'))
  assert(run('docker','context','inspect','--format','{{.Endpoints.docker.Host}}').startsWith('unix:///'))
  const ids = run('docker','ps','-aq','--filter','label=com.supabase.cli.project=' + project)
  if (active) assert(ids, 'Start the disposable stack first')
  if (ids) {
    for (const dir of run('docker','inspect','--format','{{index .Config.Labels "com.supabase.cli.workdir"}}', ...ids.split('\n')).split('\n')) {
      assert.equal(dir, process.cwd(), 'Foreign stack')
    }
  }
}
export function localKey() {
  guard()
  const info = JSON.parse(run(cli,'status','-o','json'))
  assert.equal(info.API_URL,'http://127.0.0.1:58321')
  assert.equal(new URL(info.DB_URL).port,'58322')
  assert(info.ANON_KEY)
  return info.ANON_KEY
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const action = process.argv[2]
  guard(action !== 'start')
  if (action === 'start') {
    run(cli,'start','-x','realtime,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor')
    localKey()
  } else if (action === 'reset') {
    localKey()
    run(cli,'db','reset','--local','--yes')
  } else if (action === 'stop') {
    run(cli,'stop','--project-id',project,'--no-backup')
  } else throw Error('Unknown local action')
  console.log('Disposable stack',action,'complete')
}
