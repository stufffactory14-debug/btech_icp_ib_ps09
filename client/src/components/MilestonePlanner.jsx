import { useMemo } from 'react'
import { Download, Milestone, Plus, RotateCcw, Target } from 'lucide-react'
import usePersistentState from '../hooks/usePersistentState'
import { formatMoney } from '../services/valuation'

const defaultAllocations = [
  { id: 'product', label: 'Product & engineering', percentage: 40, description: 'Build, test, and improve the core product.' },
  { id: 'team', label: 'Team & operations', percentage: 25, description: 'Add capacity for the next delivery milestone.' },
  { id: 'growth', label: 'Customer growth', percentage: 25, description: 'Run measured acquisition and retention work.' },
  { id: 'reserve', label: 'Operating reserve', percentage: 10, description: 'Keep room for timing changes and surprises.' },
]

const defaultMilestones = [
  { id: 'quarter-1', months: 3, title: 'Prove the next customer outcome', detail: 'Complete a focused pilot and share the result.', done: false },
  { id: 'quarter-2', months: 6, title: 'Repeat the result', detail: 'Show the result across multiple customer groups.', done: false },
  { id: 'quarter-4', months: 12, title: 'Reach the next operating milestone', detail: 'Review growth, retention, and the next funding need.', done: false },
]

const defaultPlan = { allocations: defaultAllocations, milestones: defaultMilestones }

function exportPlan(startupName, askAmount, allocations, milestones) {
  const lines = [
    `${startupName} · Illustrative use-of-funds plan`,
    `Funding ask: ${formatMoney(askAmount)}`,
    '',
    'Use of funds',
    ...allocations.map(item => `${item.label}: ${item.percentage}% (${formatMoney(askAmount * item.percentage / 100)})`),
    '',
    'Milestones',
    ...milestones.map(item => `${item.done ? '[x]' : '[ ]'} Month ${item.months}: ${item.title} — ${item.detail}`),
    '',
    'Educational simulation. Not investment advice. Sharks are fictional AI characters.',
  ]
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${startupName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-milestones.txt`
  anchor.click()
  URL.revokeObjectURL(url)
}

export default function MilestonePlanner({ startupId, startupName, askAmount, onNotify }) {
  const [plan, setPlan, resetPlan] = usePersistentState(`arena:startup:${startupId}:milestones`, defaultPlan)
  const allocations = Array.isArray(plan.allocations) ? plan.allocations : defaultAllocations
  const milestones = Array.isArray(plan.milestones) ? plan.milestones : defaultMilestones
  const percentageTotal = allocations.reduce((sum, item) => sum + Number(item.percentage || 0), 0)
  const allocatedAmount = useMemo(() => allocations.reduce((sum, item) => sum + Number(askAmount || 0) * Number(item.percentage || 0) / 100, 0), [allocations, askAmount])
  const completeCount = milestones.filter(item => item.done).length

  const updateAllocation = (id, value) => {
    const amount = Math.max(0, Math.min(100, Number(value) || 0))
    setPlan(current => ({ ...current, allocations: current.allocations.map(item => item.id === id ? { ...item, percentage: amount } : item) }))
  }

  const updateMilestone = (id, field, value) => {
    setPlan(current => ({ ...current, milestones: current.milestones.map(item => item.id === id ? { ...item, [field]: value } : item) }))
  }

  const addMilestone = () => {
    const nextMonth = Math.min(24, Math.max(...milestones.map(item => Number(item.months)), 0) + 3)
    if (milestones.length >= 6) {
      onNotify?.({ type: 'error', message: 'This plan supports up to six milestones.' })
      return
    }
    setPlan(current => ({ ...current, milestones: [...current.milestones, { id: `milestone-${Date.now()}`, months: nextMonth, title: 'New progress milestone', detail: 'Describe a measurable result.', done: false }] }))
  }

  const clearPlan = () => {
    resetPlan()
    onNotify?.({ type: 'success', message: 'Plan restored to the starting template.' })
  }

  const downloadPlan = () => {
    try {
      exportPlan(startupName, askAmount, allocations, milestones)
      onNotify?.({ type: 'success', message: 'Use-of-funds plan downloaded.' })
    } catch {
      onNotify?.({ type: 'error', message: 'Unable to download the plan.' })
    }
  }

  return <section className="milestone-planner card">
    <div className="milestone-planner-heading">
      <div><span className="eyebrow"><Milestone size={13} /> USE OF FUNDS</span><h2>Connect the ask to milestones</h2><p>Plan how the simulated funding ask could support measurable progress.</p></div>
      <div className="milestone-progress"><strong>{completeCount}/{milestones.length}</strong><span>COMPLETE</span></div>
    </div>

    <div className="milestone-funding-total"><span>PROPOSED ASK</span><strong>{formatMoney(askAmount)}</strong><small>Change the ask in the metrics section below.</small></div>

    <div className="milestone-section-heading"><div><Target size={15} /><strong>Funding allocation</strong></div><span className={Math.round(percentageTotal) === 100 ? 'allocation-balanced' : 'allocation-unbalanced'}>{percentageTotal}% of 100%</span></div>
    <div className="allocation-list">{allocations.map(item => <article className="allocation-row" key={item.id}>
      <div className="allocation-label"><strong>{item.label}</strong><small>{item.description}</small></div>
      <div className="allocation-control"><input aria-label={`${item.label} allocation percentage`} type="range" min="0" max="100" value={item.percentage} onChange={event => updateAllocation(item.id, event.target.value)} /><input aria-label={`${item.label} allocation percentage number`} type="number" min="0" max="100" value={item.percentage} onChange={event => updateAllocation(item.id, event.target.value)} /><span>%</span></div>
      <strong className="allocation-amount">{formatMoney(Number(askAmount || 0) * Number(item.percentage || 0) / 100)}</strong>
    </article>)}</div>
    <div className="allocation-total-row"><span>Illustrative allocation total</span><strong>{formatMoney(allocatedAmount)}</strong><b className={Math.round(percentageTotal) === 100 ? 'allocation-balanced' : 'allocation-unbalanced'}>{Math.round(percentageTotal) === 100 ? 'Balanced' : 'Adjust to 100%'}</b></div>

    <div className="milestone-section-heading milestone-timeline-heading"><div><Milestone size={15} /><strong>Progress plan</strong></div><button type="button" className="button-link" onClick={addMilestone}><Plus size={13} /> Add milestone</button></div>
    {milestones.length ? <div className="milestone-list">{milestones.map((item, index) => <article className={`milestone-row ${item.done ? 'is-done' : ''}`} key={item.id}>
      <button type="button" className="milestone-toggle" aria-label={`${item.done ? 'Mark incomplete' : 'Mark complete'}: ${item.title}`} aria-pressed={item.done} onClick={() => updateMilestone(item.id, 'done', !item.done)}>{item.done ? '✓' : String(index + 1).padStart(2, '0')}</button>
      <div className="milestone-date"><span>MONTH</span><input type="number" min="1" max="24" value={item.months} onChange={event => updateMilestone(item.id, 'months', Math.max(1, Math.min(24, Number(event.target.value))))} aria-label="Milestone month" /></div>
      <div className="milestone-copy"><input value={item.title} maxLength={90} onChange={event => updateMilestone(item.id, 'title', event.target.value)} aria-label="Milestone title" /><textarea value={item.detail} maxLength={180} rows={2} onChange={event => updateMilestone(item.id, 'detail', event.target.value)} aria-label="Milestone details" /></div>
      <button type="button" className="milestone-remove" onClick={() => setPlan(current => ({ ...current, milestones: current.milestones.filter(milestone => milestone.id !== item.id) }))} aria-label={`Remove milestone ${item.title}`}>×</button>
    </article>)}</div> : <div className="empty-state milestone-empty"><h3>No milestones yet</h3><p>Add a milestone to map out the first year.</p></div>}

    <div className="milestone-actions"><span><i /> Plan saves automatically on this device</span><div><button type="button" className="button button-ghost compact" onClick={clearPlan}><RotateCcw size={13} /> Reset</button><button type="button" className="button button-secondary compact" onClick={downloadPlan}><Download size={13} /> Download plan</button></div></div>
    <p className="milestone-disclaimer">Planning example only. It does not predict results or recommend how to allocate real funds.</p>
  </section>
}
