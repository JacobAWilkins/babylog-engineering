import { useState, useEffect, useRef, useReducer } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LuBaby,
  LuChartColumn,
  LuFlaskConical,
  LuHouse,
  LuHistory,
  LuMoon,
  LuMilk,
  LuDroplets,
  LuArrowRight,
  LuPlus,
  LuPlay,
  LuRotateCcw,
  LuX,
  LuPencil,
  LuTrash2,
  LuUsers,
  LuCheck,
  LuCloudOff,
  LuCloud,
  LuChevronDown,
  LuCalendarDays,
} from 'react-icons/lu'
import {
  days,
  duration,
  initial,
  ordered,
  people,
  profiles,
  transition,
  types,
  unit,
  writable,
} from './model.js'
import './theme.css'

const pages = ['Dashboard', 'History', 'Analytics', 'Engineering Lab']
const icons = [LuHouse, LuHistory, LuChartColumn, LuFlaskConical]
const activity = { Feeding: LuMilk, Sleep: LuMoon, Diaper: LuDroplets }
const summary = (rows, type) => rows.reduce((n, r) => n + (r.type === type ? r.value : 0), 0)
const display = (value, type) =>
  type === 'Sleep'
    ? duration(value)
    : value + (type === 'Feeding' ? ' ml' : value === 1 ? ' change' : ' changes')
const time = (t) => (+t.slice(0, 2) % 12 || 12) + t.slice(2) + (+t.slice(0, 2) < 12 ? ' AM' : ' PM')
const status = (s) =>
  s.queue[0]?.conflict
    ? 'Conflict'
    : !s.online
      ? 'Offline'
      : s.queue[0]?.retry
        ? 'Retry scheduled'
        : 'Synced'

function Portrait({ index }) {
  const bunny = !!index
  return (
    <svg className="portrait" aria-hidden="true" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="50" fill={bunny ? '#e0f6eb' : '#ffe7bd'} />
      <g fill={bunny ? '#fffaf5' : '#c8844c'}>
        {[30, 70].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="30" rx={bunny ? 10 : 14} ry={bunny ? 25 : 14} />
            <ellipse
              cx={x}
              cy="30"
              rx="7"
              ry={bunny ? 17 : 7}
              fill={bunny ? '#ffcbca' : '#8b5132'}
            />
          </g>
        ))}
        <ellipse cx="50" cy="56" rx="36" ry="32" />
      </g>
      <ellipse cx="50" cy="67" rx="17" ry="13" fill="#fff0d8" />
      <g fill="#402723">
        <circle cx="37" cy="52" r="3" />
        <circle cx="63" cy="52" r="3" />
        <ellipse cx="50" cy="62" rx="5" ry="3.5" />
      </g>
      <path
        d="M50 64v4q-4 6-8 1m8-1q4 6 8 1"
        fill="none"
        stroke="#402723"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <g fill="#fa9988">
        <ellipse cx="26" cy="61" rx="5" ry="3" />
        <ellipse cx="74" cy="61" rx="5" ry="3" />
      </g>
    </svg>
  )
}
function Sky() {
  return (
    <svg viewBox="0 0 420 174" className="sky" aria-hidden="true">
      <circle cx="288" cy="83" r="63" fill="#ffe09b" />
      <path fill="#c6c1fb" d="M25 174Q101 67 222 124T420 77V174" />
      <path fill="#a8a0ed" d="M132 174Q199 101 294 133T420 118V174" />
      <path
        fill="#fff"
        d="M174 86a16 16 0 0 1 14-20 24 24 0 0 1 47-2 17 17 0 0 1 22 22Z M322 120a14 14 0 0 1 15-17 26 26 0 0 1 52 1 15 15 0 0 1 20 16Z"
      />
      <g stroke="#755459" strokeWidth="3.5" strokeLinecap="round" fill="none">
        <path d="M271 79q5 7 10 0m26 0q5 7 10 0m-29 12q6 9 12 0" />
      </g>
      <g fill="#f9a88a">
        <ellipse cx="267" cy="90" rx="8" ry="4" />
        <ellipse cx="321" cy="90" rx="8" ry="4" />
      </g>
      {[
        [115, 73],
        [172, 26],
        [384, 38],
        [217, 145],
        [71, 123],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={'translate(' + x + ' ' + y + ')'}
          fill="white"
          d="M0 -11Q2 -1 10 0Q2 1 0 11Q-2 1 -10 0Q-2 -1 0 -11"
        />
      ))}
    </svg>
  )
}
function Modal({ title, close, children }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby="modal-title" onCancel={close}>
      <div className="split">
        <h2 id="modal-title">{title}</h2>
        <button aria-label="Close" onClick={close}>
          <LuX />
        </button>
      </div>
      {children}
    </dialog>
  )
}
function Form({ row, save, close }) {
  const [type, setType] = useState(row?.type || 'Feeding')
  return (
    <Modal title={row ? 'Edit activity' : 'Add activity'} close={close}>
      <p>Fictional entries only. Reloading clears your changes.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const fields = new FormData(event.target)
          save({
            ...row,
            type,
            day: +fields.get('day'),
            value: +(fields.get('value') || 1),
            time: fields.get('time'),
          })
        }}
      >
        <label>
          Activity type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <div className="pair">
          <label>
            Date
            <select name="day" defaultValue={row?.day || 14}>
              {Array.from({ length: 14 }, (_, i) => (
                <option key={i} value={14 - i}>
                  June {14 - i}
                </option>
              ))}
            </select>
          </label>
          <label>
            Time
            <input required type="time" name="time" defaultValue={row?.time || '15:30'} />
          </label>
        </div>
        {type !== 'Diaper' && (
          <label>
            {type === 'Sleep' ? 'Duration (min)' : 'Amount (ml)'}
            <input
              key={type}
              type="number"
              name="value"
              min="1"
              max="1440"
              required
              defaultValue={row?.type === type ? row.value : type === 'Sleep' ? 60 : 140}
            />
          </label>
        )}
        <button className="primary">Save activity</button>
      </form>
    </Modal>
  )
}
function Rows({ s, rows, open }) {
  if (!rows.length) return <p>No activities in this view. Try a different filter.</p>
  return rows.map((r) => {
    const Icon = activity[r.type]
    const pending = s.queue.some((o) => o.row.id === r.id)
    return (
      <div key={r.id} className="row">
        <span className={'tile ' + r.type}>
          <Icon />
        </span>
        <div className="grow">
          <strong>{r.type}</strong>
          <small>
            {r.day === 14 ? 'Today' : 'Jun ' + r.day} · {time(r.time)}
            {pending ? ' · Pending' : ''}
          </small>
        </div>
        <span>{display(r.value, r.type)}</span>
        {writable(s.role) && !pending && (
          <div className="actions">
            <button
              aria-label={'Edit ' + r.type + ' ' + r.time}
              onClick={() => open({ form: true, row: r })}
            >
              <LuPencil />
            </button>
            <button
              aria-label={'Delete ' + r.type + ' ' + r.time}
              onClick={() => open({ remove: r })}
            >
              <LuTrash2 />
            </button>
          </div>
        )}
      </div>
    )
  })
}
function Chart({ rows, type = 'Feeding' }) {
  const values = days.map((_, i) =>
    summary(
      rows.filter((r) => r.day === i + 8),
      type,
    ),
  )
  const max = Math.max(1, ...values)
  return (
    <section>
      <h2>
        {type === 'Feeding'
          ? 'Milk intake'
          : type === 'Sleep'
            ? 'Sleep duration'
            : 'Diaper changes'}
      </h2>
      <p>
        June 8–14 · {unit(type)}
        {type === 'Diaper' ? 's' : ''} per day
      </p>
      <div className={'bars ' + type}>
        {values.map((v, i) => (
          <div key={i}>
            <strong>{v}</strong>
            <div style={{ height: (120 * v) / max }} />
            <small>{days[i]}</small>
          </div>
        ))}
      </div>
      <small>Sunday includes entries so far today.</small>
    </section>
  )
}
function Growth({ profile }) {
  const data = profile.weight
  const y = (v) => 175 - (v - 3) * 24
  return (
    <section>
      <h2>Growth · weight</h2>
      <p>Fictional measurements in kg</p>
      <svg
        className="line"
        viewBox="0 0 360 200"
        aria-label={data.map((v, i) => profile.age - 5 + i + ' months, ' + v + ' kg').join('. ')}
        role="img"
      >
        {[60, 110, 160].map((h) => (
          <path key={h} d={'M10 ' + h + 'h340'} stroke="#e7e8f0" />
        ))}
        <polyline
          points={data.map((v, i) => 25 + i * 62 + ',' + y(v)).join(' ')}
          stroke="#5b4cd9"
          strokeWidth="3"
          fill="none"
        />
        {data.map((v, i) => (
          <g key={i} transform={'translate(' + (25 + i * 62) + ' ' + y(v) + ')'}>
            <circle r="5" fill="#fff" stroke="#5b4cd9" strokeWidth="3" />
            <text y="-13" textAnchor="middle">
              {v}
            </text>
            <text y={193 - y(v)} textAnchor="middle">
              {profile.age - 5 + i}m
            </text>
          </g>
        ))}
      </svg>
      <small>Age in months · Illustrative data only</small>
    </section>
  )
}
function Roles({ s, send }) {
  return (
    <section>
      <div className="split">
        <h2>Caregiver access</h2>
        <LuUsers />
      </div>
      <p>Switch roles to explore permissions across the demo.</p>
      <div className="roles">
        {Object.entries(people).map(([role, name]) => (
          <button
            key={role}
            aria-pressed={s.role === role}
            disabled={!!s.queue.length}
            onClick={() => send({ type: 'role', role })}
          >
            <strong>{role}</strong>
            <small>
              {name} ·{' '}
              {writable(role) ? 'Read & write' : role === 'Viewer' ? 'Read only' : 'No access'}
            </small>
          </button>
        ))}
      </div>
      {!!s.queue.length && <small>Finish queued work before switching role or profile.</small>}
    </section>
  )
}
function Lab({ s, send }) {
  const head = s.queue[0]
  const ready = s.online && writable(s.role) && !head
  const run = (fault) => send({ type: 'submit', fault })
  return (
    <>
      <div className="notice">
        <LuFlaskConical /> Simulation only. All events, server writes and receipts run in memory. No
        database is connected.
      </div>
      <div className="grid lab">
        <div className="stack">
          <section>
            <h2>Run a scenario</h2>
            <p>Pause the connection, queue a feed, then reconnect.</p>
            <div className="tools">
              <button className="primary" onClick={() => send({ type: 'network' })}>
                {s.online ? <LuCloudOff /> : <LuCloud />}
                {s.online ? 'Go offline' : 'Reconnect'}
              </button>
              <button className="outline" disabled={!writable(s.role)} onClick={() => run()}>
                <LuPlus />
                Submit feed
              </button>
            </div>
            <hr />
            <strong>Test a failure</strong>
            <p>Start online with an empty queue.</p>
            <div className="tools">
              <button className="outline" disabled={!ready} onClick={() => run('temporary')}>
                Temporary failure
              </button>
              <button className="outline" disabled={!ready} onClick={() => run('lost')}>
                Lose response
              </button>
              <button
                className="outline"
                disabled={!ready || !s.server[s.profile].some((r) => r.type === 'Feeding')}
                onClick={() => send({ type: 'compete' })}
              >
                Competing edits
              </button>
            </div>
          </section>
          <Roles s={s} send={send} />
        </div>
        <div className="stack" aria-live="polite">
          <section>
            <div className="split">
              <h2>Simulated outbox</h2>
              <b className="pill">{status(s)}</b>
            </div>
            <div className="stats">
              {[s.queue.length, s.mutations, Object.keys(s.receipts).length].map((n, i) => (
                <div key={i}>
                  <b>{n}</b>
                  <small>{['Pending', 'Writes', 'Receipts'][i]}</small>
                </div>
              ))}
            </div>
            {s.queue.map((o) => (
              <div className="operation" key={o.id}>
                {o.id} · {o.kind} · {o.row.type} · base v{o.base}
              </div>
            ))}
            {!head && <small>Queue empty. Each acknowledgment removes one operation.</small>}
            {head?.retry && (
              <div className="warning">
                <strong>
                  {head.fault === 'lost' ? 'Committed, response lost' : 'Temporary failure'}
                </strong>
                <p>
                  Retry scheduled in {head.retry / 1000}s on the paused simulation clock.{' '}
                  {s.receipts[head.id]
                    ? 'The receipt prevents a second write.'
                    : 'No write committed.'}
                </p>
                <button
                  className="primary"
                  disabled={!s.online}
                  onClick={() => send({ type: 'retry' })}
                >
                  Advance clock & retry
                </button>
              </div>
            )}
            {head?.conflict && (
              <div className="warning">
                <strong>Revision conflict</strong>
                <p>
                  Both edits used v{head.base}. The other caregiver saved 150 ml at v{head.base + 1}
                  . Your 120 ml edit was blocked.
                </p>
                <button className="primary" onClick={() => send({ type: 'resolve' })}>
                  Keep shared version
                </button>
              </div>
            )}
          </section>
          <section>
            <h2>Simulated timeline</h2>
            {s.events.map((e, i) => (
              <div className="event" key={i}>
                <i />
                {e}
              </div>
            ))}
          </section>
        </div>
      </div>
    </>
  )
}

const steps = [
  'Switch between Pip and Clover, then add a fictional feed. Everything stays in this tab.',
  'Open History to edit the feed or filter by activity type.',
  'Explore the seven-day charts and fictional growth measurements.',
  'In Engineering Lab, go offline, submit a feed and reconnect. Watch the queue drain.',
  'Choose Lose response and advance the clock. The same receipt prevents another write.',
  'Run Competing edits, keep the shared version and try Viewer access. Reset whenever you like.',
]
function App() {
  const [s, send] = useReducer(transition, null, initial)
  const [page, setPage] = useState(0)
  const [modal, open] = useState(null)
  const [filter, setFilter] = useState('All')
  const [limit, setLimit] = useState(12)
  const [guide, tour] = useState(-1)
  const profile = profiles[s.profile]
  const rows = ordered(s.local[s.profile])
  const today = rows.filter((r) => r.day === 14)
  const history = rows.filter((r) => filter === 'All' || r.type === filter)
  const locked = s.role === 'Revoked'
  const go = (i) => {
    setPage(i)
    setLimit(12)
    setFilter('All')
    window.scrollTo(0, 0)
  }
  const walk = (i) => {
    const step = i === steps.length ? -1 : i
    tour(step)
    if (step >= 0) go(Math.min(step, 3))
  }
  const close = () => open(null)
  const reset = () => {
    send({ type: 'reset' })
    go(0)
    close()
    tour(-1)
  }
  const pending = s.queue.length
  return (
    <div className="shell">
      <aside>
        <div className="brand">
          <span>
            <LuBaby />
          </span>
          BabyLog
        </div>
        <nav aria-label="Main">
          {pages.map((name, i) => {
            const Icon = icons[i]
            return (
              <button
                key={name}
                aria-current={page === i ? 'page' : undefined}
                aria-label={name}
                onClick={() => go(i)}
              >
                <Icon />
                <span>{name}</span>
              </button>
            )
          })}
        </nav>
        <div className="sidefoot">
          <LuFlaskConical />
          <strong>Behind the scenes</strong>
          <p>See how BabyLog handles offline edits and retries.</p>
          <button onClick={() => go(3)}>
            Open lab <LuArrowRight />
          </button>
        </div>
      </aside>
      <main>
        <header>
          <b className="pill">
            <i />
            Demo Mode
          </b>
          <span className="wide">Fictional data only</span>
          <div className="grow" />
          <button onClick={() => walk(0)}>
            <LuPlay />
            Take tour
          </button>
          <button aria-label="Reset demo" onClick={() => open({ reset: true })}>
            <LuRotateCcw />
            <span className="wide">Reset demo</span>
          </button>
        </header>
        <div className="content">
          {guide >= 0 && (
            <section className="guide">
              <div className="split">
                <strong>Quick tour · {guide + 1} of 6</strong>
                <button aria-label="End tour" onClick={() => tour(-1)}>
                  <LuX />
                </button>
              </div>
              <div className="split">
                <span>{steps[guide]}</span>
                <button onClick={() => walk(guide + 1)}>
                  {guide === 5 ? 'Finish' : 'Next'}
                  <LuArrowRight />
                </button>
              </div>
            </section>
          )}
          <div className="title split">
            <h1>{pages[page]}</h1>
            {!locked && (
              <label
                className="switch"
                title={pending ? 'Finish pending changes in Engineering Lab' : 'Switch profile'}
              >
                <Portrait index={s.profile} />
                {profile.name}
                <LuChevronDown />
                <select
                  aria-label="Profile"
                  value={s.profile}
                  disabled={!!s.queue.length}
                  onChange={(e) => send({ type: 'profile', index: +e.target.value })}
                >
                  {profiles.map((p, i) => (
                    <option key={p.name} value={i}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {page !== 3 && s.role !== 'Owner' && (
            <div className="notice">
              {s.role} ·{' '}
              {locked
                ? 'Profile access revoked'
                : writable(s.role)
                  ? 'Can edit activities'
                  : 'Read only'}
              <button onClick={() => go(3)}>Change role</button>
            </div>
          )}
          {page === 3 ? (
            <Lab s={s} send={send} />
          ) : locked ? (
            <section>
              <h2>Access revoked</h2>
              <p>This caregiver can no longer view activity records.</p>
            </section>
          ) : (
            <>
              {page === 0 && (
                <div className="hero">
                  <Sky />
                  <div>
                    <div className="date">
                      <LuCalendarDays />
                      Sunday, June 14 · Demo day
                    </div>
                    <h2>{profile.name}’s day</h2>
                    <span>{profile.age} months old</span>
                  </div>
                </div>
              )}
              <div className="split toolbar">
                <button className="connection" aria-live="polite" onClick={() => go(3)}>
                  {s.online ? <LuCheck /> : <LuCloudOff />} {status(s)} · Simulated{' '}
                  {s.queue.length > 0 ? '(' + s.queue.length + ')' : ''}
                </button>
                {writable(s.role) && (
                  <button className="primary" onClick={() => open({ form: true })}>
                    <LuPlus />
                    Add activity
                  </button>
                )}
              </div>
              {page === 0 && (
                <>
                  <div className="metrics">
                    {types.map((type) => {
                      const Icon = activity[type]
                      const count = today.filter((r) => r.type === type).length
                      return (
                        <section key={type}>
                          <div className="meter">
                            <span className={'tile ' + type}>
                              <Icon />
                            </span>
                            <strong>{type}</strong>
                          </div>
                          <b>{display(summary(today, type), type)}</b>
                          <small>
                            {count} {count === 1 ? 'entry' : 'entries'} today
                          </small>
                        </section>
                      )
                    })}
                  </div>
                  <div className="grid">
                    <section>
                      <div className="split">
                        <h2>Recent activity</h2>
                        <button className="link" onClick={() => go(1)}>
                          View all <LuArrowRight />
                        </button>
                      </div>
                      <Rows s={s} rows={rows.slice(0, 4)} open={open} />
                    </section>
                    <Chart rows={rows} />
                  </div>
                </>
              )}
              {page === 1 && (
                <section>
                  <div className="split">
                    <h2>Activity history</h2>
                    <select
                      aria-label="Filter history"
                      value={filter}
                      onChange={(e) => {
                        setFilter(e.target.value)
                        setLimit(12)
                      }}
                    >
                      {['All', ...types].map((t) => (
                        <option key={t} value={t}>
                          {t === 'All' ? 'All types' : t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Rows rows={history.slice(0, limit)} s={s} open={open} />
                  {history.length > limit && (
                    <button className="outline" onClick={() => setLimit(limit + 12)}>
                      Show more
                    </button>
                  )}
                </section>
              )}
              {page === 2 && (
                <div className="grid">
                  {types.map((t) => (
                    <Chart rows={rows} key={t} type={t} />
                  ))}
                  <Growth profile={profile} />
                </div>
              )}
            </>
          )}
        </div>
      </main>
      {modal?.form && (
        <Form
          row={modal.row}
          close={close}
          save={(row) => {
            send({ type: 'submit', row })
            close()
          }}
        />
      )}
      {modal?.remove && (
        <Modal title="Delete activity?" close={close}>
          <p>
            Remove this fictional {modal.remove.type.toLowerCase()} entry from June{' '}
            {modal.remove.day}?
          </p>
          <button
            className="primary"
            onClick={() => {
              send({ type: 'submit', row: modal.remove, remove: true })
              close()
            }}
          >
            Confirm delete
          </button>
        </Modal>
      )}
      {modal?.reset && (
        <Modal title="Reset demo?" close={close}>
          <p>Restore both fictional profiles, permissions and the simulation timeline.</p>
          <button className="primary" onClick={reset}>
            Reset everything
          </button>
        </Modal>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
