import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Copy, Plus, Search, Trash2, Users } from 'lucide-react'
import { events as fixtureEvents, sharks } from '../data/fixtures'
import { Toast, EmptyState } from '../components/Shared'

const filters = [
  { id: 'all', label: 'All events' },
  { id: 'queue', label: 'Ready to launch' },
  { id: 'active', label: 'Has pitches' },
]

function readDemoValue(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function EventDate({ date }) {
  const [month = 'TBA', day = '—'] = String(date || '').split(' ')
  return <div className="event-date"><b>{month}</b><span>{day}</span></div>
}

function EventStatus({ event }) {
  if (event.pitches > 0) return <span className="host-event-status status-ready">{event.pitches} pitches queued</span>
  return <span className="host-event-status"><span /> Ready to launch</span>
}

function EventActions({ event, onCopy, onDuplicate, onDelete }) {
  return <div className="host-event-actions">
    <button type="button" className="button button-ghost compact" onClick={() => onCopy(event)}><Copy size={13} /> Copy code</button>
    <button type="button" className="host-icon-action" onClick={() => onDuplicate(event)} aria-label={`Duplicate ${event.name}`} title="Duplicate event"><Plus size={15} /></button>
    <button type="button" className="host-icon-action danger-action" onClick={() => onDelete(event)} aria-label={`Delete ${event.name}`} title="Delete event"><Trash2 size={14} /></button>
  </div>
}

export default function HostEvents() {
  const [list, setList] = useState(() => readDemoValue('arena:events', fixtureEvents))
  const [show, setShow] = useState(false)
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('7:00 PM')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [budgets, setBudgets] = useState(() => readDemoValue('arena:shark-budgets', sharks.map(shark => ({ id: shark.id, name: shark.name, budget: shark.budget }))))
  const [toast, setToast] = useState(null)
  const eventCount = list.length
  const queuedCount = list.reduce((count, event) => count + (event.pitches || 0), 0)
  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase()
    return list.filter(event => {
      const matchesQuery = !query || [event.name, event.code, event.date].some(value => String(value || '').toLowerCase().includes(query))
      const matchesFilter = filter === 'all' || (filter === 'queue' ? !event.pitches : Boolean(event.pitches))
      return matchesQuery && matchesFilter
    })
  }, [list, search, filter])

  const saveEvents = (next) => {
    setList(next)
    localStorage.setItem('arena:events', JSON.stringify(next))
  }

  const create = (event) => {
    event.preventDefault()
    if (!name.trim()) return setToast({ type: 'error', message: 'Event name is required.' })
    if (budgets.some(item => !Number.isFinite(item.budget) || item.budget < 0)) return setToast({ type: 'error', message: 'Shark budgets must be zero or more.' })
    const nextEvent = {
      id: `event-${Date.now()}`,
      name: name.trim(),
      date: date ? new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: '2-digit' }).toUpperCase() : 'JAN 12',
      time,
      code: `ARENA${String(Date.now()).slice(-3)}`,
      pitches: 0,
    }
    saveEvents([nextEvent, ...list])
    localStorage.setItem('arena:shark-budgets', JSON.stringify(budgets))
    setName('')
    setDate('')
    setTime('7:00 PM')
    setShow(false)
    setFilter('all')
    setSearch('')
    setToast({ type: 'success', message: 'Event and shark budgets created.' })
  }

  const copyCode = async (event) => {
    try {
      await navigator.clipboard.writeText(event.code)
      setToast({ type: 'success', message: `Audience code ${event.code} copied.` })
    } catch {
      setToast({ type: 'error', message: 'Clipboard access is unavailable. Select the event code to copy it.' })
    }
  }

  const duplicateEvent = (event) => {
    const copy = { ...event, id: `event-${Date.now()}`, name: `${event.name} · Copy`, code: `ARENA${String(Date.now()).slice(-3)}`, pitches: 0 }
    saveEvents([copy, ...list])
    setToast({ type: 'success', message: 'Event duplicated with a fresh audience code.' })
  }

  const deleteEvent = (event) => {
    saveEvents(list.filter(item => item.id !== event.id))
    setToast({ type: 'success', message: `${event.name} removed from this demo schedule.` })
  }

  return <div className="page host-events-page">
    <Toast toast={toast} onClose={() => setToast(null)} />
    <header className="page-header">
      <div><span className="eyebrow">HOST CONSOLE</span><h1 className="page-title">Live events</h1><p className="muted">Set the room, tune your panel budgets, and welcome founders to the arena.</p></div>
      <button className="button" type="button" onClick={() => setShow(value => !value)}><Plus size={17} /> {show ? 'Close setup' : 'Create event'}</button>
    </header>

    <section className="host-overview-grid" aria-label="Event overview">
      <article className="host-overview-card"><span>EVENTS</span><strong>{eventCount}</strong><small>In your local schedule</small></article>
      <article className="host-overview-card"><span>PITCHES</span><strong>{queuedCount}</strong><small>Across scheduled events</small></article>
      <article className="host-overview-card"><span>SHARK PANEL</span><strong>{sharks.length}</strong><small>Fictional investor personas</small></article>
    </section>

    {show && <form className="create-card card host-event-form" onSubmit={create}>
      <div className="host-form-heading"><div><span className="eyebrow">NEW EVENT</span><h2>Build the room</h2></div><span className="host-form-indicator"><CalendarDays size={14} /> Setup in progress</span></div>
      <div className="grid-2">
        <label className="field"><span>Event name</span><input value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Climate founders night" required /></label>
        <label className="field"><span>Date</span><input type="date" value={date} onChange={event => setDate(event.target.value)} /></label>
        <label className="field"><span>Start time</span><select value={time} onChange={event => setTime(event.target.value)}><option>5:00 PM</option><option>6:00 PM</option><option>7:00 PM</option><option>7:30 PM</option><option>8:00 PM</option></select></label>
      </div>
      <div className="host-budget-heading"><div><span className="eyebrow">PANEL SETUP</span><h3>Shark budgets</h3></div><p>Each amount is a simulated offer limit.</p></div>
      <div className="budget-grid">{budgets.map(item => <label className="field" key={item.id}><span>{item.name}</span><div className="host-budget-input"><span>$</span><input type="number" min="0" step="5000" value={item.budget} onChange={event => setBudgets(current => current.map(shark => shark.id === item.id ? { ...shark, budget: Number(event.target.value) } : shark))} /></div></label>)}</div>
      <div className="create-actions"><button type="button" className="button button-ghost" onClick={() => setShow(false)}>Cancel</button><button className="button" type="submit"><Plus size={15} /> Publish event</button></div>
    </form>}

    <div className="host-event-tools">
      <div className="host-event-tabs" role="tablist" aria-label="Filter events">{filters.map(item => <button key={item.id} type="button" role="tab" aria-selected={filter === item.id} className={filter === item.id ? 'active' : ''} onClick={() => setFilter(item.id)}>{item.label}</button>)}</div>
      <label className="host-event-search"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name or audience code" aria-label="Search events" />{search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search">×</button>}</label>
    </div>

    {filteredEvents.length ? <div className="host-events">{filteredEvents.map(event => <article className="host-event host-event-rich card" key={event.id}>
      <EventDate date={event.date} />
      <div className="host-event-information"><div className="host-event-name-row"><h2>{event.name}</h2><EventStatus event={event} /></div><p><Users size={14} /> {event.pitches} pitches <span>·</span> {event.time}</p><div className="host-event-code-row"><span>YOUR AUDIENCE CODE</span><b>{event.code}</b></div></div>
      <div className="host-event-launch"><Link className="button button-secondary" to={`/host/stage/${event.id}`}>Open stage <span>↗</span></Link><Link className="host-watch-link" to={`/watch/${encodeURIComponent(event.code)}`}>Preview audience view</Link></div>
      <EventActions event={event} onCopy={copyCode} onDuplicate={duplicateEvent} onDelete={deleteEvent} />
    </article>)}</div> : <EmptyState title={search ? 'No matching events' : 'No events in this view'} text={search ? 'Try a different event name or audience code.' : 'Create an event or choose another filter to see your schedule.'} />}
    <div className="host-events-footnote">Demo events and panel budgets are stored in this browser.</div>
  </div>
}
