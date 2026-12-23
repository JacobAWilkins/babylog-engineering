const retryable = new Set(['rate', 'server', 'network'])
export function failureFor(status) {
  if (status === 401) return 'auth'
  if (status === 403) return 'permission'
  if (status === 409 || status === 412) return 'conflict'
  if (status === 429) return 'rate'
  if (status === 404) return 'unavailable'
  if (status === 408 || status === 425 || status >= 500) return 'server'
  return 'invalid'
}

export function retryPlan(failure, attempts, hint, now, random) {
  if (!retryable.has(failure) || attempts >= 5) return { failure }
  const backoff = Math.min(60000, 2000 * 2 ** attempts)
  const delay = Math.floor(backoff * (0.5 + random() / 2))
  const serverTime = /^\d+$/.test(hint) ? now + Number(hint) * 1000 : Date.parse(hint)
  const next = Math.max(now + delay, serverTime || 0)
  return next <= 8640000000000000 ? { failure, next } : { failure }
}
