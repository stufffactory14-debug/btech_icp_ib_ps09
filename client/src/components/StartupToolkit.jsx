import { useMemo, useState } from 'react'
import { Check, ClipboardCheck, Download, FileText, RotateCcw, Sparkles } from 'lucide-react'
import usePersistentState from '../hooks/usePersistentState'

const pitchChecklist = [
  { id: 'customer', label: 'I can name the customer I serve', detail: 'Use a role and a real buying situation.' },
  { id: 'problem', label: 'I can explain the problem in one sentence', detail: 'Describe the costly or frustrating moment.' },
  { id: 'why-now', label: 'I can explain why this is the right time', detail: 'Connect the timing to a change in the market.' },
  { id: 'competition', label: 'I know the real alternatives', detail: 'Include doing nothing and manual workarounds.' },
  { id: 'funds', label: 'I have a milestone for the funding ask', detail: 'Tie the amount to a measurable outcome.' },
]

function calculateReadiness(metrics, hasDeck, completed) {
  const automatic = [
    Boolean(hasDeck),
    Number(metrics.monthlyRevenue) >= 0,
    Number(metrics.grossMargin) > 0,
    Number(metrics.askAmount) > 0,
    Number(metrics.equityPct) > 0 && Number(metrics.equityPct) <= 49,
  ]
  const total = automatic.length + pitchChecklist.length
  const completedCount = automatic.filter(Boolean).length + pitchChecklist.filter(item => completed[item.id]).length
  return { total, completedCount, percentage: Math.round(completedCount / total * 100) }
}

function ChecklistRow({ checked, label, detail, onToggle, locked = false }) {
  return <button type="button" className={`toolkit-check-row ${checked ? 'is-checked' : ''} ${locked ? 'is-locked' : ''}`} onClick={onToggle} aria-pressed={checked}>
    <span className="toolkit-check-box">{checked && <Check size={13} />}</span>
    <span className="toolkit-check-copy"><strong>{label}</strong><small>{detail}</small></span>
    {locked && <span className="toolkit-auto-label">AUTO</span>}
  </button>
}

function downloadNotes(startupName, notes) {
  const content = [
    `${startupName} · Founder pitch notes`,
    '',
    notes || 'No notes saved yet.',
    '',
    'Educational simulation. Not investment advice. Sharks are fictional AI characters.',
  ].join('\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${startupName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-pitch-notes.txt`
  anchor.click()
  URL.revokeObjectURL(url)
}

export default function StartupToolkit({ startupId, startupName, metrics, hasDeck, onNotify }) {
  const [checkedItems, setCheckedItems] = usePersistentState(`arena:startup:${startupId}:checklist`, {})
  const [notes, setNotes] = usePersistentState(`arena:startup:${startupId}:notes`, '')
  const [activeTab, setActiveTab] = useState('readiness')
  const readiness = useMemo(() => calculateReadiness(metrics, hasDeck, checkedItems), [metrics, hasDeck, checkedItems])
  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0
  const autoItems = [
    { id: 'deck', label: 'Pitch deck added', detail: hasDeck ? 'A PDF is attached to this profile.' : 'Upload your PDF deck above.', checked: hasDeck },
    { id: 'revenue', label: 'Revenue metric reviewed', detail: 'Monthly revenue is included in your profile.', checked: Number(metrics.monthlyRevenue) >= 0 },
    { id: 'margin', label: 'Gross margin added', detail: 'Use a recent period and include its costs.', checked: Number(metrics.grossMargin) > 0 },
    { id: 'ask', label: 'Funding ask completed', detail: 'Your ask amount is greater than zero.', checked: Number(metrics.askAmount) > 0 },
    { id: 'equity', label: 'Founder ownership protected', detail: 'The proposed equity stays at or below 49%.', checked: Number(metrics.equityPct) > 0 && Number(metrics.equityPct) <= 49 },
  ]

  const toggle = (id) => setCheckedItems(current => ({ ...current, [id]: !current[id] }))

  const clearNotes = () => {
    setNotes('')
    onNotify?.({ type: 'success', message: 'Pitch notes cleared from this device.' })
  }

  const exportNotes = () => {
    try {
      downloadNotes(startupName, notes)
      onNotify?.({ type: 'success', message: 'Pitch notes downloaded.' })
    } catch {
      onNotify?.({ type: 'error', message: 'Unable to download these notes.' })
    }
  }

  return <section className="startup-toolkit card">
    <div className="toolkit-header">
      <div><span className="eyebrow"><Sparkles size={13} /> FOUNDER TOOLKIT</span><h2>Get pitch-ready</h2><p>Use a short checklist and private notes to prepare for the room.</p></div>
      <div className="toolkit-progress-ring" style={{ '--readiness': `${readiness.percentage}%` }}><strong>{readiness.percentage}%</strong><small>READY</small></div>
    </div>
    <div className="toolkit-tabs" role="tablist" aria-label="Founder toolkit sections">
      <button type="button" role="tab" aria-selected={activeTab === 'readiness'} className={activeTab === 'readiness' ? 'active' : ''} onClick={() => setActiveTab('readiness')}><ClipboardCheck size={14} /> Readiness checklist</button>
      <button type="button" role="tab" aria-selected={activeTab === 'notes'} className={activeTab === 'notes' ? 'active' : ''} onClick={() => setActiveTab('notes')}><FileText size={14} /> Private pitch notes</button>
    </div>
    {activeTab === 'readiness' ? <div className="toolkit-panel" role="tabpanel">
      <div className="toolkit-progress-line"><span>{readiness.completedCount} of {readiness.total} steps complete</span><i><b style={{ width: `${readiness.percentage}%` }} /></i></div>
      <div className="toolkit-section-label"><span>PROFILE CHECKS</span><small>UPDATED FROM YOUR METRICS</small></div>
      <div className="toolkit-check-list">{autoItems.map(item => <ChecklistRow key={item.id} checked={item.checked} label={item.label} detail={item.detail} locked />)}</div>
      <div className="toolkit-section-label toolkit-section-spaced"><span>YOUR STORY</span><small>MARK THESE WHEN YOU FEEL READY</small></div>
      <div className="toolkit-check-list">{pitchChecklist.map(item => <ChecklistRow key={item.id} checked={Boolean(checkedItems[item.id])} label={item.label} detail={item.detail} onToggle={() => toggle(item.id)} />)}</div>
    </div> : <div className="toolkit-panel" role="tabpanel">
      <div className="toolkit-notes-heading"><div><span className="eyebrow">PRIVATE WORKSPACE</span><p>Keep the lines you want to practice. Notes stay in this browser.</p></div><span className="toolkit-saved-state"><i /> Autosaved</span></div>
      <label className="toolkit-notes-field"><span className="sr-only">Private founder pitch notes</span><textarea value={notes} onChange={event => setNotes(event.target.value.slice(0, 8000))} placeholder={'Opening line\n\nThe customer problem I solve:\n\nProof points I can share:\n\nMy funding ask and milestone:'} rows={10} /></label>
      <div className="toolkit-notes-actions"><span>{wordCount} words · {notes.length}/8,000 characters</span><div><button type="button" className="button button-ghost compact" onClick={clearNotes} disabled={!notes}><RotateCcw size={13} /> Clear</button><button type="button" className="button button-secondary compact" onClick={exportNotes}><Download size={13} /> Download notes</button></div></div>
    </div>}
    <p className="toolkit-disclaimer">A preparation aid for this educational simulation. Your checklist is not a business evaluation.</p>
  </section>
}
