import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Sparkles } from 'lucide-react'
import { Skeleton, EmptyState, Toast } from '../components/Shared'
import api from '../services/api'
import { startups as demoStartups } from '../data/fixtures'
import { formatMoney, impliedValuation } from '../services/valuation'

const toFounderStartup = (startup) => ({
  ...startup,
  id: startup._id || startup.id,
  askAmount: startup.ask?.amount ?? startup.askAmount ?? 0,
  equityPct: startup.ask?.equityPct ?? startup.equityPct ?? 0,
  revenue: startup.metrics?.monthlyRevenue ?? startup.revenue ?? 0,
  status: startup.deckUrl ? 'PITCH_READY' : 'DRAFT',
})

export default function Founder() {
  const [startups, setStartups] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [toast, setToast] = useState(null)
  const [form, setForm] = useState({ name: '', sector: 'SaaS', stage: 'Seed', askAmount: '', equityPct: '', monthlyRevenue: '', users: '' })
  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const res = await api.get('/startups')
        if (active) setStartups((res.data.data.startups || []).map(toFounderStartup))
      } catch {
        let saved = []
        try { saved = JSON.parse(localStorage.getItem('arena:startups') || '[]') } catch { saved = [] }
        if (active) {
          setStartups([...saved, ...demoStartups].map(toFounderStartup))
          setToast({ type: 'error', message: 'Demo startups loaded while the server is unavailable.' })
        }
      } finally { if (active) setLoading(false) }
    }
    load()
    return () => { active = false }
  }, [])
  const create = async (event) => {
    event.preventDefault()
    const equity = Number(form.equityPct)
    if (equity <= 0 || equity > 49) return setToast({ type: 'error', message: 'Equity must be greater than 0 and at most 49%.' })
    try {
      const res = await api.post('/startups', {
        name: form.name,
        sector: form.sector,
        stage: form.stage,
        metrics: { monthlyRevenue: Number(form.monthlyRevenue), grossMarginPct: 0, users: Number(form.users), growthPct: 0, cac: 0, ltv: 0 },
        ask: { amount: Number(form.askAmount), equityPct: equity },
      })
      const created = toFounderStartup(res.data.data.startup || res.data.data)
      setStartups(current => [created, ...current])
      setForm({ name: '', sector: 'SaaS', stage: 'Seed', askAmount: '', equityPct: '', monthlyRevenue: '', users: '' })
      setShowForm(false)
      setToast({ type: 'success', message: 'Startup created.' })
    } catch {
      const created = toFounderStartup({ ...form, id: `demo-${Date.now()}`, askAmount: Number(form.askAmount), equityPct: equity, revenue: Number(form.monthlyRevenue), status: 'DRAFT' })
      let saved = []
      try { saved = JSON.parse(localStorage.getItem('arena:startups') || '[]') } catch { saved = [] }
      localStorage.setItem('arena:startups', JSON.stringify([created, ...saved]))
      setStartups(current => [created, ...current])
      setForm({ name: '', sector: 'SaaS', stage: 'Seed', askAmount: '', equityPct: '', monthlyRevenue: '', users: '' })
      setShowForm(false)
      setToast({ type: 'success', message: 'Startup saved in this demo session.' })
    }
  }
  return <div className="page"><Toast toast={toast} onClose={() => setToast(null)} /><div className="page-header"><div><span className="eyebrow">FOUNDER CONSOLE</span><h1 className="page-title">Your startups</h1></div><button className="button" type="button" onClick={() => setShowForm(!showForm)}><Plus size={17} /> New startup</button></div>
    <Link to="/founder/practice" className="practice-promo card"><span className="practice-promo-icon"><Sparkles size={19} /></span><span><small>PRIVATE REHEARSAL ROOM</small><strong>Sharpen your pitch before the lights come on.</strong><em>Practice opening lines, traction answers, and your ask.</em></span><span className="practice-promo-action">Open studio <span>↗</span></span></Link>
    {showForm && <form className="create-card card" onSubmit={create}><h2>Create startup</h2><div className="grid-2"><label className="field"><span>Name</span><input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label><label className="field"><span>Sector</span><select value={form.sector} onChange={e => setForm({ ...form, sector: e.target.value })}><option>SaaS</option><option>Climate</option><option>Fintech</option><option>HealthTech</option></select></label><label className="field"><span>Stage</span><select value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })}><option>Pre-seed</option><option>Seed</option><option>Series A</option></select></label><label className="field"><span>Ask amount ($)</span><input type="number" min="1" required value={form.askAmount} onChange={e => setForm({ ...form, askAmount: e.target.value })} /></label><label className="field"><span>Equity (%)</span><input type="number" min="0.1" max="49" step="0.1" required value={form.equityPct} onChange={e => setForm({ ...form, equityPct: e.target.value })} /></label><label className="field"><span>Monthly revenue ($)</span><input type="number" min="0" required value={form.monthlyRevenue} onChange={e => setForm({ ...form, monthlyRevenue: e.target.value })} /></label><label className="field"><span>Users</span><input type="number" min="0" required value={form.users} onChange={e => setForm({ ...form, users: e.target.value })} /></label></div><div className="create-actions"><button className="button button-ghost" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="button" type="submit">Create startup</button></div></form>}
    {loading ? <Skeleton rows={3} /> : !startups.length ? <EmptyState title="No startups yet" text="Create your first startup to enter the arena." /> : <div className="startup-grid">{startups.map(startup => { const valuation = impliedValuation(startup.askAmount, startup.equityPct); return <Link to={`/founder/startups/${startup.id}`} className="startup-card card" key={startup.id}><div className="startup-top"><span className="startup-icon">{startup.name[0]}</span><span className={`status status-${startup.status === 'PITCH_READY' ? 'ready' : 'draft'}`}>{startup.status}</span></div><h2>{startup.name}</h2><p>{startup.sector} · {startup.stage}</p><div className="startup-metrics"><div><span>ASK</span><b>{formatMoney(startup.askAmount)}</b></div><div><span>EQUITY</span><b>{startup.equityPct}%</b></div><div><span>VALUATION</span><b>{formatMoney(valuation, { maximumFractionDigits: 0 })}</b></div></div></Link> })}</div>}
  </div>
}
