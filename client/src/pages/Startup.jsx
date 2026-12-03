import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, FileCheck2, Upload } from 'lucide-react'
import { startups } from '../data/fixtures'
import FinancialWorkbench from '../components/FinancialWorkbench'
import StartupToolkit from '../components/StartupToolkit'
import MilestonePlanner from '../components/MilestonePlanner'
import { Toast } from '../components/Shared'
import api from '../services/api'
import { formatMoney, impliedValuation } from '../services/valuation'

const MAX_DECK_BYTES = 15 * 1024 * 1024

function getStartupFixture(id) {
  return startups.find(item => item.id === id) || startups[0]
}

function readSavedMetrics(id) {
  try {
    const value = localStorage.getItem(`startup:${id}:metrics`)
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

function readSavedDeck(id) {
  try {
    const value = localStorage.getItem(`startup:${id}:deck`)
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

function getInitialMetrics(fixture, saved) {
  return {
    monthlyRevenue: fixture.revenue,
    monthlyGrowth: 11,
    grossMargin: 72,
    customers: 84,
    burn: 42000,
    cashOnHand: 210000,
    askAmount: fixture.askAmount,
    equityPct: fixture.equityPct,
    ...saved,
  }
}

function validateMetrics(metrics) {
  if (Number(metrics.monthlyRevenue) < 0) return 'Monthly revenue cannot be negative.'
  if (Number(metrics.monthlyGrowth) < -90 || Number(metrics.monthlyGrowth) > 100) return 'Monthly growth must be between -90% and 100%.'
  if (Number(metrics.grossMargin) < 0 || Number(metrics.grossMargin) > 100) return 'Gross margin must be between 0% and 100%.'
  if (Number(metrics.customers) < 0) return 'Customer count cannot be negative.'
  if (Number(metrics.burn) < 0) return 'Monthly burn cannot be negative.'
  if (Number(metrics.askAmount) <= 0) return 'Ask amount must be greater than zero.'
  if (Number(metrics.equityPct) <= 0 || Number(metrics.equityPct) > 49) return 'Equity must be greater than 0 and at most 49%.'
  return ''
}

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function MetricField({ label, name, value, suffix, min = 0, max, step = 'any', onChange }) {
  return <label className="field">
    <span>{label}</span>
    <div className="metric-input-wrap">
      <input type="number" inputMode="decimal" name={name} min={min} max={max} step={step} value={value} onChange={onChange} required />
      {suffix && <small>{suffix}</small>}
    </div>
  </label>
}

function DeckUpload({ deck, onFile, onRemove }) {
  return <section className="card profile-card startup-deck-card">
    <div className="startup-deck-heading"><div><span className="eyebrow">PITCH MATERIAL</span><h2>Pitch deck</h2></div>{deck && <span className="status status-ready">PDF READY</span>}</div>
    {deck ? <div className="startup-deck-file">
      <span className="startup-deck-file-icon"><FileCheck2 size={20} /></span>
      <span className="startup-deck-file-copy"><strong>{deck.name}</strong><small>{deck.size} · Saved on this device</small></span>
      <button type="button" className="button-link danger-link" onClick={onRemove}>Remove</button>
    </div> : <label className="upload-box startup-upload-box">
      <Upload size={24} /><strong>Upload PDF deck</strong><span>Choose a PDF up to 15 MB</span>
      <input type="file" accept="application/pdf,.pdf" onChange={onFile} />
    </label>}
    <p className="startup-deck-footnote">Your deck selection is stored locally in this demo. Do not upload confidential information.</p>
  </section>
}

function ValuationCard({ valuation, annualRevenue, equityPct }) {
  const multiple = annualRevenue > 0 ? valuation / annualRevenue : 0
  const founderRetained = Math.max(0, 100 - Number(equityPct || 0))
  return <section className="card valuation-card startup-valuation-card">
    <span className="eyebrow">LIVE CALCULATION</span>
    <h2>{formatMoney(valuation)}</h2>
    <p>Implied post-money valuation</p>
    <div><span>Annual revenue multiple</span><b>{multiple.toFixed(1)}×</b></div>
    <div><span>Founder ownership after ask</span><b>{founderRetained.toFixed(1)}%</b></div>
    <small>Calculated from your proposed amount and equity. This is an educational estimate.</small>
  </section>
}

export default function Startup() {
  const { id } = useParams()
  const fixture = getStartupFixture(id)
  const [base, setBase] = useState(fixture)
  const [metrics, setMetrics] = useState(() => getInitialMetrics(fixture, readSavedMetrics(id)))
  const [toast, setToast] = useState(null)
  const [deck, setDeck] = useState(() => readSavedDeck(id))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [validationError, setValidationError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    const load = async () => {
      try {
        const { data } = await api.get(`/startups/${id}`)
        const startup = data.data.startup || data.data
        if (!active) return
        setBase({ ...fixture, ...startup, name: startup.name || fixture.name })
        setMetrics(current => getInitialMetrics({
          ...fixture,
          revenue: startup.metrics?.monthlyRevenue ?? startup.revenue ?? fixture.revenue,
          askAmount: startup.ask?.amount ?? startup.askAmount ?? fixture.askAmount,
          equityPct: startup.ask?.equityPct ?? startup.equityPct ?? fixture.equityPct,
        }, { ...readSavedMetrics(id), ...current }))
        if (startup.deckName || startup.deckUrl) setDeck({ name: startup.deckName || 'Pitch deck.pdf', size: 'Uploaded' })
      } catch {
        if (active) setToast({ type: 'error', message: 'Showing this saved demo startup while the server is unavailable.' })
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [id])

  const update = (event) => {
    const { name, value } = event.target
    setMetrics(current => ({ ...current, [name]: value === '' ? '' : Number(value) }))
    setValidationError('')
  }

  const valuation = useMemo(() => impliedValuation(metrics.askAmount, metrics.equityPct), [metrics.askAmount, metrics.equityPct])
  const annualRevenue = Math.max(0, Number(metrics.monthlyRevenue) || 0) * 12

  const uploadDeck = (event) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (!isPdf || file.size > MAX_DECK_BYTES) {
      setDeck(null)
      setToast({ type: 'error', message: 'Choose a PDF deck up to 15 MB.' })
      input.value = ''
      return
    }
    const saved = { name: file.name, size: formatFileSize(file.size), selectedAt: new Date().toISOString() }
    setDeck(saved)
    localStorage.setItem(`startup:${id}:deck`, JSON.stringify(saved))
    setToast({ type: 'success', message: 'PDF deck selected for this demo profile.' })
    input.value = ''
  }

  const removeDeck = () => {
    setDeck(null)
    localStorage.removeItem(`startup:${id}:deck`)
    setToast({ type: 'success', message: 'Deck removed from this demo profile.' })
  }

  const confirm = async () => {
    const issue = validateMetrics(metrics)
    if (issue) {
      setValidationError(issue)
      setToast({ type: 'error', message: issue })
      return
    }
    setValidationError('')
    setSaving(true)
    const payload = {
      metrics: {
        monthlyRevenue: Number(metrics.monthlyRevenue),
        monthlyGrowthPct: Number(metrics.monthlyGrowth),
        grossMarginPct: Number(metrics.grossMargin),
        customers: Number(metrics.customers),
        monthlyBurn: Number(metrics.burn),
      },
      ask: { amount: Number(metrics.askAmount), equityPct: Number(metrics.equityPct) },
    }
    try {
      await api.patch(`/startups/${id}`, payload)
      localStorage.setItem(`startup:${id}:metrics`, JSON.stringify(metrics))
      setToast({ type: 'success', message: 'Extracted metrics confirmed and saved.' })
    } catch {
      localStorage.setItem(`startup:${id}:metrics`, JSON.stringify(metrics))
      setToast({ type: 'success', message: 'Metrics saved in this demo session.' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="page page-narrow startup-loading"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>

  return <div className="page page-narrow startup-detail-page">
    <Toast toast={toast} onClose={() => setToast(null)} />
    <Link className="back-link" to="/founder"><ArrowLeft size={14} /> All startups</Link>
    <div className="page-header startup-heading">
      <div><span className="eyebrow">STARTUP PROFILE</span><h1 className="page-title">{base.name}</h1><p className="muted">Review extracted metrics and get your pitch materials ready.</p></div>
      <span className={`status ${deck ? 'status-ready' : 'status-draft'}`}>{deck ? 'PITCH READY' : 'DRAFT'}</span>
    </div>

    <div className="grid-2 profile-layout">
      <DeckUpload deck={deck} onFile={uploadDeck} onRemove={removeDeck} />
      <ValuationCard valuation={valuation} annualRevenue={annualRevenue} equityPct={metrics.equityPct} />
    </div>

    <FinancialWorkbench metrics={metrics} onNotify={setToast} />
    <MilestonePlanner startupId={id} startupName={base.name} askAmount={metrics.askAmount} onNotify={setToast} />
    <StartupToolkit startupId={id} startupName={base.name} metrics={metrics} hasDeck={Boolean(deck)} onNotify={setToast} />

    <section className="card metrics-card">
      <div className="panel-heading"><span>CONFIRM EXTRACTED METRICS</span><CheckCircle2 size={16} /></div>
      <p className="metrics-intro">Check the details below and edit anything that needs correction before saving.</p>
      <div className="grid-3">
        <MetricField label="Monthly revenue" name="monthlyRevenue" value={metrics.monthlyRevenue} suffix="$" onChange={update} />
        <MetricField label="Monthly growth" name="monthlyGrowth" value={metrics.monthlyGrowth} suffix="%" min="-90" max="100" onChange={update} />
        <MetricField label="Gross margin" name="grossMargin" value={metrics.grossMargin} suffix="%" max="100" onChange={update} />
        <MetricField label="Active customers" name="customers" value={metrics.customers} step="1" onChange={update} />
        <MetricField label="Monthly burn" name="burn" value={metrics.burn} suffix="$" onChange={update} />
        <MetricField label="Cash on hand" name="cashOnHand" value={metrics.cashOnHand} suffix="$" onChange={update} />
        <MetricField label="Ask amount" name="askAmount" value={metrics.askAmount} suffix="$" min="1" onChange={update} />
        <MetricField label="Equity offered" name="equityPct" value={metrics.equityPct} suffix="%" min="0.1" max="49" step="0.1" onChange={update} />
      </div>
      {validationError && <p className="metrics-validation" role="alert">{validationError}</p>}
      <div className="metrics-save-row"><span>Valuation updates as you edit your ask.</span><button className="button" type="button" onClick={confirm} disabled={saving}>{saving ? 'Saving...' : 'Confirm & save metrics'}</button></div>
    </section>
  </div>
}
