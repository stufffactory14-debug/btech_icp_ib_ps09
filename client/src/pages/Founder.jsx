import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { startups as fixture } from '../data/fixtures'
import { Skeleton, EmptyState, Toast } from '../components/Shared'
import api from '../services/api'

export default function Founder() {
  const [startups, setStartups] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [toast, setToast] = useState(null)
  const [form, setForm] = useState({ name: '', sector: 'SaaS', stage: 'Seed', askAmount: '', equityPct: '' })
  useEffect(() => { const load = async () => { try { const res = await api.get('/startups'); setStartups(res.data.data || []) } catch { setStartups(fixture) } finally { setLoading(false) } }; load() }, [])
  const create = (event) => {
    event.preventDefault()
    const equity = Number(form.equityPct)
    if (equity <= 0 || equity > 49) return setToast({ type: 'error', message: 'Equity must be greater than 0 and at most 49%.' })
    setStartups((current) => [{ id: `s${Date.now()}`, ...form, askAmount: Number(form.askAmount), equityPct: equity, status: 'DRAFT' }, ...current])
    setForm({ name: '', sector: 'SaaS', stage: 'Seed', askAmount: '', equityPct: '' })
    setShowForm(false)
    setToast({ type: 'success', message: 'Startup created.' })
  }
  return <div className="page"><Toast toast={toast} onClose={() => setToast(null)} /><div className="page-header"><div><span className="eyebrow">FOUNDER CONSOLE</span><h1 className="page-title">Your startups</h1></div><button className="button" type="button" onClick={() => setShowForm(!showForm)}><Plus size={17} /> New startup</button></div>
    {showForm && <form className="create-card card" onSubmit={create}><h2>Create startup</h2><div className="grid-2"><label className="field"><span>Name</span><input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label><label className="field"><span>Sector</span><select value={form.sector} onChange={e => setForm({ ...form, sector: e.target.value })}><option>SaaS</option><option>Climate</option><option>Fintech</option><option>HealthTech</option></select></label><label className="field"><span>Stage</span><select value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })}><option>Pre-seed</option><option>Seed</option><option>Series A</option></select></label><label className="field"><span>Ask amount ($)</span><input type="number" min="1" required value={form.askAmount} onChange={e => setForm({ ...form, askAmount: e.target.value })} /></label><label className="field"><span>Equity (%)</span><input type="number" min="0.1" max="49" step="0.1" required value={form.equityPct} onChange={e => setForm({ ...form, equityPct: e.target.value })} /></label></div><div className="create-actions"><button className="button button-ghost" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="button" type="submit">Create startup</button></div></form>}
    {loading ? <Skeleton rows={3} /> : !startups.length ? <EmptyState title="No startups yet" text="Create your first startup to enter the arena." /> : <div className="startup-grid">{startups.map(startup => { const valuation = startup.askAmount / (startup.equityPct / 100); return <Link to={`/founder/startups/${startup.id}`} className="startup-card card" key={startup.id}><div className="startup-top"><span className="startup-icon">{startup.name[0]}</span><span className={`status status-${startup.status === 'PITCH_READY' ? 'ready' : 'draft'}`}>{startup.status}</span></div><h2>{startup.name}</h2><p>{startup.sector} · {startup.stage}</p><div className="startup-metrics"><div><span>ASK</span><b>${startup.askAmount.toLocaleString()}</b></div><div><span>EQUITY</span><b>{startup.equityPct}%</b></div><div><span>VALUATION</span><b>${(valuation / 1000000).toFixed(2)}M</b></div></div></Link> })}</div>}
  </div>
}
