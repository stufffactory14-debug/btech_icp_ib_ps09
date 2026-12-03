import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download, Info, TrendingUp } from 'lucide-react'
import { formatMoney } from '../services/valuation'
import { getRunwayMonths, growthScenarios, makeFinancialCsv, summarizeFinancials } from '../services/financialModel'

const compactMoney = value => {
  const amount = Number(value) || 0
  if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`
  if (amount >= 1000) return `$${(amount / 1000).toFixed(0)}K`
  return formatMoney(amount)
}

function MetricTile({ label, value, hint, tone = 'gold' }) {
  return <article className={`financial-metric financial-${tone}`}>
    <span>{label}</span>
    <strong>{value}</strong>
    <small>{hint}</small>
  </article>
}

function ProjectionTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return <div className="financial-tooltip"><span>{label}</span><strong>{formatMoney(payload[0].value)}</strong><small>Projected monthly revenue</small></div>
}

function downloadCsv(metrics, scenario) {
  const csv = makeFinancialCsv(metrics, scenario)
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `arena-revenue-plan-${scenario}.csv`
  anchor.click()
  URL.revokeObjectURL(url)
}

export default function FinancialWorkbench({ metrics, onNotify }) {
  const [scenarioId, setScenarioId] = useState('base')
  const scenario = growthScenarios.find(item => item.id === scenarioId) || growthScenarios[1]
  const summary = useMemo(() => summarizeFinancials(metrics, scenarioId), [metrics, scenarioId])
  const runway = getRunwayMonths(metrics.cashOnHand || 0, metrics.burn, metrics.monthlyRevenue)
  const founderRetained = Math.max(0, 100 - Number(metrics.equityPct || 0))

  const exportPlan = () => {
    try {
      downloadCsv(metrics, scenarioId)
      onNotify?.({ type: 'success', message: 'Revenue projection downloaded as CSV.' })
    } catch {
      onNotify?.({ type: 'error', message: 'Unable to download the revenue projection.' })
    }
  }

  return <section className="financial-workbench card">
    <div className="financial-heading">
      <div><span className="eyebrow"><TrendingUp size={13} /> FINANCIAL WORKBENCH</span><h2>Explore the next 12 months</h2><p>Change the scenario to compare revenue paths using your current assumptions.</p></div>
      <button type="button" className="button button-ghost compact" onClick={exportPlan}><Download size={14} /> Export CSV</button>
    </div>
    <div className="financial-scenario-tabs" role="tablist" aria-label="Revenue forecast scenario">
      {growthScenarios.map(item => <button
        key={item.id}
        type="button"
        role="tab"
        aria-selected={scenarioId === item.id}
        className={scenarioId === item.id ? 'active' : ''}
        style={{ '--scenario-color': item.color }}
        onClick={() => setScenarioId(item.id)}
      >
        <span />{item.label}
      </button>)}
    </div>
    <div className="financial-chart-wrap">
      <div className="financial-chart-caption"><span>{scenario.description}</span><b>{formatMoney(summary.projectedRevenue)} / mo by month 12</b></div>
      <div className="financial-chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={summary.revenueProjection} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
            <defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={scenario.color} stopOpacity={.32} /><stop offset="95%" stopColor={scenario.color} stopOpacity={.01} /></linearGradient></defs>
            <CartesianGrid stroke="#2b2b3c" strokeDasharray="3 5" vertical={false} />
            <XAxis dataKey="month" tick={{ fill: '#88889a', fontSize: 9 }} axisLine={{ stroke: '#343447' }} tickLine={false} interval={1} />
            <YAxis tickFormatter={compactMoney} tick={{ fill: '#88889a', fontSize: 9 }} axisLine={false} tickLine={false} width={48} />
            <Tooltip content={<ProjectionTooltip />} cursor={{ stroke: '#77778a', strokeDasharray: '3 4' }} />
            <ReferenceLine y={Number(metrics.burn) || 0} stroke="#6b7280" strokeDasharray="4 4" label={{ value: 'Burn', fill: '#858595', fontSize: 9, position: 'insideTopRight' }} />
            <Area type="monotone" dataKey="revenue" stroke={scenario.color} strokeWidth={2.5} fill="url(#revenueFill)" activeDot={{ r: 4, strokeWidth: 0 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
    <div className="financial-metric-grid">
      <MetricTile label="ANNUALIZED REVENUE" value={compactMoney(summary.annualizedRevenue)} hint="Based on current month" />
      <MetricTile label="MONTHLY NET BURN" value={compactMoney(summary.monthlyNetBurn)} hint="Burn less current revenue" tone="muted" />
      <MetricTile label="BREAK-EVEN REVENUE" value={Number.isFinite(summary.breakEvenRevenue) ? compactMoney(summary.breakEvenRevenue) : 'N/A'} hint="At current gross margin" tone="green" />
      <MetricTile label="CASH RUNWAY" value={Number.isFinite(runway) ? `${runway.toFixed(1)} mo` : 'Cash flow positive'} hint="Based on cash entered" tone="blue" />
    </div>
    <div className="financial-assumption-note"><Info size={14} /><p>Illustrative planning only. Forecasts compound the growth rate you entered and do not account for churn, taxes, dilution, or market changes.</p><span>Founder retains {founderRetained.toFixed(1)}% after this proposed equity ask.</span></div>
  </section>
}
