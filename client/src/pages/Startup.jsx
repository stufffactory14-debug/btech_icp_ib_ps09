import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Upload, CheckCircle2 } from 'lucide-react'
import { startups } from '../data/fixtures'
import { Toast } from '../components/Shared'

export default function Startup() {
  const { id } = useParams()
  const base = startups.find(item => item.id === id) || startups[0]
  const [metrics, setMetrics] = useState({ monthlyRevenue: base.revenue, monthlyGrowth: 11, grossMargin: 72, customers: 84, burn: 42000, askAmount: base.askAmount, equityPct: base.equityPct })
  const [toast, setToast] = useState(null)
  const [fileName, setFileName] = useState('')
  const update = (event) => setMetrics({ ...metrics, [event.target.name]: Number(event.target.value) })
  const valuation = metrics.askAmount / (metrics.equityPct / 100)
  const monthlyMultiple = valuation / (metrics.monthlyRevenue * 12)
  const confirm = () => setToast({ type: 'success', message: 'AI-extracted metrics confirmed.' })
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
        <label className="upload-box"><Upload size={24} /><strong>{fileName || 'Upload PDF deck'}</strong><span>PDF up to 15 MB</span><input type="file" accept=".pdf" onChange={e => setFileName(e.target.files?.[0]?.name || '')} /></label>
      </section>
      <section className="card valuation-card">
        <span className="eyebrow">LIVE CALCULATION</span>
        <h2>${valuation.toLocaleString(undefined, { maximumFractionDigits: 0 })}</h2>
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
      <button className="button" type="button" onClick={confirm}>Confirm & save metrics</button>
    </section>
  </div>
}
