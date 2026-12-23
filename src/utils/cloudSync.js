import { ledger, openLedger, quarantineLegacy } from '../sync/store'
import { records } from '../sync/records'
import { nextWake, replay } from '../sync/replay'
import { createTransport } from '../sync/transport'
import { supabase, supabaseUrl, supabaseAnonKey } from '../lib/supabaseClient'

// One lifetime per authenticated React subtree. All triggers share this pump.
export function startSync(actor, publish, {
  client = supabase, open = openLedger, online = () => navigator.onLine,
  transport = createTransport({
    actor, url: supabaseUrl, apiKey: supabaseAnonKey,
    getSession: async () => (await client.auth.getSession()).data.session,
  }),
} = {}) {
  const controller = new AbortController()
  const { signal } = controller
  const channel = typeof BroadcastChannel === 'function' && new BroadcastChannel('babylog-' + actor)
  let db, store, timer, running, again, refresh, subscription
  let draft, saving = false
  let view = { ready: false, busy: true, online: online(), babies: [], queue: [], revision: 0 }

  function update(fields) {
    if (signal.aborted) return
    view = { ...view, ...fields, online: online() }
    publish(view)
  }

  function present(state) {
    if (state.revision < view.revision) return
    const { queue, revision, loaded, babies } = state
    update({ queue, revision, ready: loaded || !!draft, babies: draft?.babies ?? babies })
  }

  function notify() {
    if (!signal.aborted && channel) channel.postMessage('changed')
  }

  function storageFailure(error) {
    const reason = ['capacity', 'invalid', 'stale'].includes(error?.message) ? error.message : 'storage'
    update({ localError: reason, saving: false, busy: false })
  }

  async function pump() {
    if (running || !store || signal.aborted) return
    running = true
    clearTimeout(timer)
    try {
      do {
        again = false
        let state = await store.read()
        present(state)
        if (!online() || signal.aborted) break
        if (state.queue.length && nextWake(state.queue) <= Date.now()) {
          update({ busy: true })
          await replay(store, transport, { signal, online, changed: notify })
          state = await store.read()
          present(state)
          if (!state.queue.length) refresh = true
        }
        if (refresh && !state.queue.length && !draft && !signal.aborted) {
          refresh = false
          update({ busy: true })
          let snapshot
          try {
            snapshot = await transport.snapshot(signal)
          } catch (error) {
            update({ readError: error.message === 'auth' ? 'auth' : 'unavailable' })
          }
          if (snapshot && !signal.aborted && !draft) {
            const fresh = await store.replace(state.revision, snapshot)
            if (fresh.revision !== state.revision) notify()
            present(fresh)
            update({ readError: null })
          }
        }
        const wake = nextWake(state.queue)
        if (Number.isFinite(wake)) {
          clearTimeout(timer)
          timer = setTimeout(() => kick(), Math.max(1000, Math.min(wake - Date.now(), 2147483647)))
        }
      } while (again && !signal.aborted)
    } catch (error) {
      storageFailure(error)
    } finally {
      running = false
      update({ busy: false })
    }
  }

  function kick(reload = false) {
    if (signal.aborted) return
    refresh ||= reload
    again = true
    void pump()
  }

  async function persist() {
    if (saving || !draft || signal.aborted) return
    saving = true
    update({ saving: true, localError: null })
    try {
      const saved = await store.save(draft.revision, draft.babies)
      draft = null
      present(saved)
      update({ saving: false, unsaved: false })
      notify()
      kick()
    } catch (error) {
      storageFailure(error)
    } finally { saving = false }
  }

  function save(revision, babies) {
    if (signal.aborted || draft || !store) return false
    try {
      records(babies)
    } catch {
      update({ localError: 'invalid' })
      return false
    }
    draft = { revision, babies }
    update({ babies, ready: true, unsaved: true })
    return persist()
  }

  const reconnect = () => { update({}); kick(true) }
  const offline = () => update({})
  const unload = event => {
    if (draft) {
      event.preventDefault()
      event.returnValue = true
    }
  }
  let opening = false
  async function init() {
    if (opening || signal.aborted) return
    opening = true
    try {
      db = await open()
      if (signal.aborted) return db.close()
      store = ledger(db, actor)
      try {
        await quarantineLegacy(db, localStorage)
      } catch {
        // Existing records still need to drain if the quarantine copy hits quota.
        update({ legacyWarning: true })
      }
      if (signal.aborted) return
      if (channel) channel.onmessage = () => kick()
      window.addEventListener('online', reconnect)
      window.addEventListener('offline', offline)
      window.addEventListener('beforeunload', unload)
      subscription = client.channel('sync-' + actor)
      for (const table of ['babies', 'activities', 'caregivers']) {
        subscription.on('postgres_changes', { event: '*', schema: 'public', table }, () => kick(true))
      }
      subscription.subscribe()
      update({ localError: null })
      kick(true)
    } catch (error) {
      store = null
      db?.close()
      storageFailure(error)
    } finally { opening = false }
  }

  async function retry(authOnly = false) {
    if (signal.aborted) return
    if (!store) return init()
    if (draft && !authOnly) return persist()
    try {
      await store.retry(authOnly)
      if (!draft) update({ localError: null })
      kick(true)
    } catch (error) { storageFailure(error) }
  }

  async function restoreLegacy() {
    if (view.babies.length || view.queue.length || draft || signal.aborted) return
    const revision = view.revision
    try {
      const profiles = await transport.legacy(signal)
      if (!signal.aborted && revision === view.revision) await save(revision, profiles)
    } catch {
      update({ readError: 'unavailable' })
    }
  }

  async function discardDraft() {
    if (saving || !draft || signal.aborted) return
    try {
      const current = await store.read()
      draft = null
      update({ localError: null, unsaved: false })
      present(current)
      kick(true)
    } catch (error) { storageFailure(error) }
  }

  async function reconcile(op, revision) {
    if (signal.aborted || draft || !online() || running) return
    update({ busy: true })
    try {
      const remote = await transport.snapshot(signal)
      if (signal.aborted || draft) return
      const saved = await store.acceptServer(op, revision, remote)
      present(saved)
      notify()
      kick(true)
    } catch {
      update({ readError: 'unavailable' })
    } finally { update({ busy: false }) }
  }

  function stop() {
    if (signal.aborted) return
    controller.abort()
    clearTimeout(timer)
    window.removeEventListener('online', reconnect)
    window.removeEventListener('offline', offline)
    window.removeEventListener('beforeunload', unload)
    if (channel) channel.close()
    if (subscription) void client.removeChannel(subscription)
    db?.close()
  }
  void init()
  return { save, retry, stop, discardDraft, reconcile, restoreLegacy }
}
