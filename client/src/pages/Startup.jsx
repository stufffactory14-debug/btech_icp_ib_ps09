import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Upload, CheckCircle2 } from 'lucide-react'
import { startups } from '../data/fixtures'
import { Toast } from '../components/Shared'
import api from '../services/api'
import { formatMoney, impliedValuation } from '../services/valuation'

export default function Startup() {
  const { id } = useParams()
  const fixture = startups.find(item => item.id === id) || startups[0]
  const [base, setBase] = useState(fixture)
  const [metrics, setMetrics] = useState({ monthlyRevenue: fixture.revenue, monthlyGrowth: 11, grossMargin: 72, customers: 84, burn: 42000, askAmount: fixture.askAmount, equityPct: fixture.equityPct })
  const [toast, setToast] = useState(null)
  const [fileName, setFileName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    let active = true
    api.get(`/startups/${id}`).then(({ data }) => {
      const startup = data.data.startup || data.data
      if (!active) return
      setBase({ ...fixture, ...startup, name: startup.name || fixture.name })
      setMetrics(current => ({ ...current, monthlyRevenue: startup.metrics?.monthlyRevenue ?? startup.revenue ?? fixture.revenue, askAmount: startup.ask?.amount ?? startup.askAmount ?? fixture.askAmount, equityPct: startup.ask?.equityPct ?? startup.equityPct ?? fixture.equityPct }))
    }).catch(() => {
      if (active) setToast({ type: 'error', message: 'Showing the saved demo startup while the server is unavailable.' })
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id])
  const update = (event) => setMetrics({ ...metrics, [event.target.name]: Number(event.target.value) })
  const valuation = useMemo(() => impliedValuation(metrics.askAmount, metrics.equityPct), [metrics.askAmount, metrics.equityPct])
  const monthlyMultiple = metrics.monthlyRevenue > 0 ? valuation / (metrics.monthlyRevenue * 12) : 0
  const uploadDeck = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf' || file.size > 15 * 1024 * 1024) {
      setFileName('')
      setToast({ type: 'error', message: 'Choose a PDF file up to 15 MB.' })
      event.target.value = ''
      return
    }
    setFileName(file.name)
    setToast({ type: 'success', message: 'PDF deck selected and ready for review.' })
  }
  const confirm = async () => {
    if (metrics.equityPct <= 0 || metrics.equityPct > 49) return setToast({ type: 'error', message: 'Equity must be greater than 0 and at most 49%.' })
    setSaving(true)
    try {
      await api.patch(`/startups/${id}`, { metrics: { monthlyRevenue: metrics.monthlyRevenue, monthlyGrowthPct: metrics.monthlyGrowth, grossMarginPct: metrics.grossMargin, customers: metrics.customers, monthlyBurn: metrics.burn }, ask: { amount: metrics.askAmount, equityPct: metrics.equityPct } })
      setToast({ type: 'success', message: 'AI-extracted metrics confirmed and saved.' })
    } catch {
      localStorage.setItem(`startup:${id}:metrics`, JSON.stringify(metrics))
      setToast({ type: 'success', message: 'Metrics saved in this demo session.' })
    } finally { setSaving(false) }
  }
  if (loading) return <div className="page page-narrow"><div className="skeleton" style={{ height: 120 }} /><div className="skeleton" style={{ height: 280, marginTop: 16 }} /></div>
  return <div className="page page-narrow">
    <Toast toast={toast} onClose={() => setToast(null)} />
    <Link className="back-link" to="/founder">← All startups</Link>
    <div className="page-header startup-heading">
      <div><span className="eyebrow">STARTUP PROFILE</span><h1 className="page-title">{base.name}</h1></div>
      <span className="status status-ready">AI READY</span>
    </div>
    <div className="grid-2 profile-layout">
      <section className="card profile-card">
        <h2>Pitch deck</h2>
        <label className="upload-box"><Upload size={24} /><strong>{fileName || base.deckName || 'Upload PDF deck'}</strong><span>PDF up to 15 MB</span><input type="file" accept="application/pdf,.pdf" onChange={uploadDeck} /></label>
      </section>
      <section className="card valuation-card">
        <span className="eyebrow">LIVE CALCULATION</span>
        <h2>{formatMoney(valuation)}</h2>
        <p>Implied post-money valuation</p>
        <div><span>Annual revenue multiple</span><b>{monthlyMultiple.toFixed(1)}×</b></div>
      </section>
    </div>
    <section className="card metrics-card">
      <div className="panel-heading"><span>CONFIRM EXTRACTED METRICS</span><CheckCircle2 size={16} /></div>
      <div className="grid-3">
        <label className="field"><span>Monthly revenue ($)</span><input type="number" name="monthlyRevenue" value={metrics.monthlyRevenue} onChange={update} /></label>
        <label className="field"><span>Monthly growth (%)</span><input type="number" name="monthlyGrowth" value={metrics.monthlyGrowth} onChange={update} /></label>
        <label className="field"><span>Gross margin (%)</span><input type="number" name="grossMargin" value={metrics.grossMargin} onChange={update} /></label>
        <label className="field"><span>Active customers</span><input type="number" name="customers" value={metrics.customers} onChange={update} /></label>
        <label className="field"><span>Monthly burn ($)</span><input type="number" name="burn" value={metrics.burn} onChange={update} /></label>
        <label className="field"><span>Ask amount ($)</span><input type="number" name="askAmount" value={metrics.askAmount} onChange={update} /></label>
        <label className="field"><span>Equity (%)</span><input type="number" min="0.1" max="49" name="equityPct" value={metrics.equityPct} onChange={update} /></label>
      </div>
      <button className="button" type="button" onClick={confirm} disabled={saving}>{saving ? 'Saving...' : 'Confirm & save metrics'}</button>
    </section>
  </div>
}
