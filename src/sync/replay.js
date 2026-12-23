import { due, heads } from './store.js'

import { retryPlan } from './retry.js'
export { retryPlan, failureFor } from './retry.js'

export function nextWake(queue) {
  return Math.min(...heads(queue).map(due))
}

export async function replay(store, transport, {
  signal, online = () => navigator.onLine, now = Date.now, random = Math.random,
  locks = navigator.locks, changed = () => {},
} = {}) {
  async function drain() {
    while (!signal?.aborted && online()) {
      const op = await store.claim()
      if (!op) return
      changed()
      if (signal?.aborted) return
      let result
      try {
        result = await transport.send(op, signal)
      } catch {
        result = { failure: 'network' }
      }
      if (signal?.aborted) return // uncertain outcome, leave the leased head intact
      if (!result?.ok) {
        result = retryPlan(result?.failure || 'invalid', op.attempts, result?.retryAfter, now(), random)
      }
      await store.settle(op, result)
      changed()
      if (result.failure === 'auth') return
    }
  }
  if (locks) return locks.request('babylog-drain-' + store.actor, { ifAvailable: true },
    lock => lock ? drain() : undefined)
  return drain()
}
