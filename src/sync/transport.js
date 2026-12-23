import { fromServer, revisionValid, check } from './records.js'
import { failureFor } from './replay.js'

export function createTransport({ actor, getSession, url, apiKey, fetcher = fetch, now = Date.now }) {
  async function request(path, signal, method = 'GET', body) {
    let session
    try { session = await getSession() } catch { return { failure: 'auth' } }
    if (session?.user?.id !== actor || !session.access_token ||
      !(session.expires_at * 1000 > now()) || signal?.aborted) return { failure: 'auth' }

    const controller = new AbortController()
    const stop = () => controller.abort()
    signal?.addEventListener('abort', stop)
    const timer = setTimeout(stop, 25000)
    try {
      // Never let a mutable SDK session substitute another user's bearer token.
      const response = await fetcher(url + '/rest/v1/' + path, {
        method, body: body && JSON.stringify(body), signal: controller.signal,
        credentials: 'omit', cache: 'no-store', redirect: 'error',
        headers: { apikey: apiKey, Authorization: 'Bearer ' + session.access_token,
          'Content-Type': 'application/json', Prefer: method === 'GET' ? 'count=exact' : 'return=representation' }
      })
      if (!response.ok) return { failure: failureFor(response.status), retryAfter: response.headers.get('Retry-After') }
      let data
      try { data = await response.json() } catch { return { failure: 'conflict' } }
      if (signal?.aborted || (await getSession())?.user?.id !== actor) return { failure: 'auth' }
      return { data, range: response.headers.get('Content-Range') }
    } catch {
      return { failure: 'network' }
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', stop)
    }
  }

  async function list(table, order, signal, filter = '') {
    const rows = []
    while (true) {
      const result = await request(table + '?select=*&order=' + order + '&limit=500&offset=' + rows.length + filter, signal)
      check(!result.failure && Array.isArray(result.data), result.failure || 'invalid')
      const total = result.range?.split('/')[1]
      check(/^\d+$/.test(total), 'unavailable')
      rows.push(...result.data)
      if (rows.length === Number(total)) return rows
      check(result.data.length > 0 && rows.length < Number(total), 'conflict')
    }
  }

  return {
    async legacy(signal) {
      const result = await request('user_data?select=user_id,data&user_id=eq.' + encodeURIComponent(actor), signal)
      check(result.data?.length === 1 && result.data[0].user_id === actor, 'unavailable')
      const saved = result.data[0].data
      if (Array.isArray(saved?.babies) && saved.babies.length) return saved.babies
      check(saved?.babyName, 'unavailable')
      return [{ id: 'legacy_' + actor, name: saved.babyName, birthDate: saved.babyBirthDate,
        photoUrl: saved.babyImage, activities: saved.activities || [], healthData: saved.healthData }]
    },
    async snapshot(signal) {
      const memberships = await list('caregivers', 'baby_id.asc', signal,
        '&user_id=eq.' + encodeURIComponent(actor) + '&status=eq.active')
      const shared = new Set(memberships.filter(m => m.user_id === actor && m.status === 'active').map(m => m.baby_id))
      const profiles = (await list('babies', 'created_at.asc,id.asc', signal))
        .filter(row => row.user_id === actor || shared.has(row.id))
      const activities = profiles.length ? await list('activities', 'date.desc,id.asc', signal) : []
      return fromServer(profiles, activities)
    },
    async send(op, signal) {
      if (op.actor !== actor) return { failure: 'auth' }
      const create = op.type === 'create'
      const remove = op.type === 'delete'
      if (!create && !revisionValid(op.base)) return { failure: 'conflict' }
      if (op.children?.some(child => !revisionValid(child.version))) return { failure: 'conflict' }
      const rpc = remove && op.table === 'babies' ? 'delete_baby_if_current' : 'apply_babylog_mutation'
      const command = {
        operation_id: op.opId, action: op.type, resource: op.table, target_id: op.id,
        baby_id: op.babyId, expected_revision: op.base, changes: op.payload,
        expected_activities: op.children,
      }
      const result = await request('rpc/' + rpc, signal, 'POST', { command })
      if (result.failure) return result
      const receipt = result.data
      if (receipt?.operation_id !== op.opId || receipt.resource !== op.table ||
          receipt.action !== op.type || receipt.target_id !== op.id ||
          receipt.revision !== (create ? 1 : op.base + 1) || !revisionValid(receipt.revision)) {
        return { failure: 'conflict' }
      }
      return { ok: true, version: receipt.revision }
    }
  }
}
