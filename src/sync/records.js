// Local UI records and PostgREST rows are intentionally different shapes.
export const validId = value => (typeof value === 'string' || Number.isSafeInteger(value))
  && /^[A-Za-z0-9_-]{1,160}$/.test(String(value))

export function check(condition, code = 'invalid') {
  if (!condition) throw new Error(code)
}

export const keyOf = (table, id) => table + ':' + id
export const revisionValid = value => Number.isSafeInteger(value) && value > 0
// Keep timestamp-era outboxes readable for explicit conflict recovery.
export const versionValid = value => revisionValid(value) || typeof value === 'string'
  && /^\d{4}-\d\d-\d\dT[\d:.+-]+Z?$/.test(value) && Number.isFinite(Date.parse(value))

function profile(baby) {
  check(typeof baby.name === 'string' && baby.name.trim())
  check(baby.pinnedActivities == null || Array.isArray(baby.pinnedActivities))
  return {
    name: baby.name, birth_date: baby.birthDate || null, gender: baby.gender || null,
    photo_url: baby.photoUrl || null,
    pinned_activities: baby.pinnedActivities ?? ['feeding', 'diaper', 'pumping', 'sleep'],
    health_data: baby.healthData ?? {}, milestone_data: baby.milestoneData ?? {},
  }
}

const columns = new Set(['id', 'user_id', 'baby_id', 'created_at', 'updated_at', 'type',
  'date', 'time', 'duration', 'amount', 'notes', 'photos', 'loggedBy', 'loggedAt',
  'logged_by', 'logged_at', 'data', 'activities'])

function activityRow(activity) {
  const { type, date, time, duration, amount, notes, photos, loggedBy, loggedAt } = activity
  check(typeof type === 'string' && type.trim() && /^\d{4}-\d\d-\d\d$/.test(date)
    && Number.isFinite(Date.parse(date)) && typeof time === 'string' && time.length > 0)
  check(photos == null || Array.isArray(photos))
  check(new Date(date).toISOString().slice(0, 10) === date)
  check(notes == null || typeof notes === 'string')
  check(duration == null || Number.isFinite(Number(duration)))
  check(amount == null || (typeof amount === 'string' || Number.isFinite(amount)))
  const data = Object.fromEntries(Object.entries(activity).filter(([name]) => !columns.has(name)))
  // Medication amounts may include units, unlike the numeric DB column.
  const textAmount = type === 'medication' && typeof amount === 'string'
  if (textAmount) data.medicationAmount = amount
  return { type, date, time, duration: duration ?? null, amount: textAmount ? null : amount ?? null,
    notes: notes ?? null, photos: photos ?? [], logged_by: loggedBy ?? null,
    logged_at: loggedAt ?? null, data }
}

export function records(babies) {
  check(Array.isArray(babies))
  const rows = new Map()
  function add(table, id, babyId, payload) {
    const key = keyOf(table, id)
    check(validId(id) && !rows.has(key))
    rows.set(key, { table, id: String(id), babyId: String(babyId), payload })
  }
  for (const baby of babies) {
    add('babies', baby.id, baby.id, profile(baby))
    check(Array.isArray(baby.activities))
    for (const activity of baby.activities) {
      add('activities', activity.id, baby.id, activityRow(activity))
    }
  }
  return rows
}

export function changes(previous, next) {
  const before = records(previous)
  const after = records(next)
  const ops = []
  for (const [key, row] of after) {
    const old = before.get(key)
    check(!old || old.babyId === row.babyId)
    if (!old || JSON.stringify(old.payload) !== JSON.stringify(row.payload)) {
      ops.push({ ...row, type: old ? 'update' : 'create' })
    }
  }
  for (const [key, row] of before) {
    if (after.has(key)) continue
    // The server must delete a profile and its children in one transaction.
    if (row.table === 'activities' && !after.has(keyOf('babies', row.babyId))) continue
    const deletion = { ...row, type: 'delete', payload: null }
    if (row.table === 'babies') {
      deletion.childIds = previous.find(b => String(b.id) === row.id).activities.map(a => String(a.id))
    }
    ops.push(deletion)
  }
  return ops
}

export function fromServer(profiles, activities) {
  const versions = {}
  const babies = profiles.map(row => {
    versions[keyOf('babies', row.id)] = row.revision
    return {
      id: row.id, name: row.name, birthDate: row.birth_date || '', gender: row.gender || '',
      created_at: row.created_at, pinnedActivities: row.pinned_activities,
      photoUrl: row.photo_url || '', healthData: row.health_data, milestoneData: row.milestone_data,
      activities: activities.filter(a => a.baby_id === row.id).map(a => {
        versions[keyOf('activities', a.id)] = a.revision
        return { ...a.data, id: a.id, type: a.type, date: a.date, time: a.time,
          duration: a.duration, amount: a.type === 'medication' ? a.data?.medicationAmount ?? a.amount : a.amount, notes: a.notes, photos: a.photos ?? [],
          loggedBy: a.logged_by, loggedAt: a.logged_at, timestamp: a.data?.timestamp || a.created_at }
      })
    }
  })
  for (const key of records(babies).keys()) check(revisionValid(versions[key]))
  return { babies, versions }
}
