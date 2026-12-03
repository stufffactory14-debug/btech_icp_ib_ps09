import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Users } from 'lucide-react'
import { events, sharks } from '../data/fixtures'
import { Toast } from '../components/Shared'

function readDemoValue(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

export default function HostEvents() {
  const [list, setList] = useState(() => readDemoValue('arena:events', events))
  const [show, setShow] = useState(false)
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [budgets, setBudgets] = useState(() => readDemoValue('arena:shark-budgets', sharks.map(s => ({ id: s.id, name: s.name, budget: s.budget }))))
  const [toast, setToast] = useState(null)
  const create = (event) => {
    event.preventDefault()
    if (!name.trim()) return setToast({ type: 'error', message: 'Event name is required.' })
    if (budgets.some(item => !Number.isFinite(item.budget) || item.budget < 0)) return setToast({ type: 'error', message: 'Shark budgets must be zero or more.' })
    setList(current => {
      const next = [{ id: String(Date.now()), name: name.trim(), date: date ? new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: '2-digit' }).toUpperCase() : 'JAN 12', time: '7:00 PM', code: `LIVE${current.length + 10}`, pitches: 0 }, ...current]
      localStorage.setItem('arena:events', JSON.stringify(next))
      return next
    })
    localStorage.setItem('arena:shark-budgets', JSON.stringify(budgets))
    setName('')
    setDate('')
    setShow(false)
    setToast({ type: 'success', message: 'Event and shark budgets created.' })
  }
  return <div className="page"><Toast toast={toast} onClose={() => setToast(null)} /><div className="page-header"><div><span className="eyebrow">HOST CONSOLE</span><h1 className="page-title">Live events</h1></div><button className="button" type="button" onClick={() => setShow(!show)}><Plus size={17} /> Create event</button></div>{show && <form className="create-card card" onSubmit={create}><h2>Event setup</h2><div className="grid-2"><label className="field"><span>Event name</span><input value={name} onChange={e => setName(e.target.value)} required /></label><label className="field"><span>Date</span><input type="date" value={date} onChange={e => setDate(e.target.value)} /></label></div><h3>Shark budgets</h3><div className="budget-grid">{budgets.map(item => <label className="field" key={item.id}><span>{item.name}</span><input type="number" min="0" value={item.budget} onChange={e => setBudgets(current => current.map(x => x.id === item.id ? { ...x, budget: Number(e.target.value) } : x))} /></label>)}</div><button className="button" type="submit">Publish event</button></form>}{list.length ? <div className="host-events">{list.map(event => <article className="host-event card" key={event.id}><div className="event-date"><b>{event.date.split(' ')[0]}</b><span>{event.date.split(' ')[1]}</span></div><div><h2>{event.name}</h2><p><Users size={14} /> {event.pitches} pitches · {event.time}</p></div><span className="event-code">{event.code}</span><Link className="button button-secondary" to="/host/stage/demo">Open stage</Link></article>)}</div> : <div className="empty-state"><h3>No events yet</h3><p>Create an event to get your audience code.</p></div>}</div>
}
