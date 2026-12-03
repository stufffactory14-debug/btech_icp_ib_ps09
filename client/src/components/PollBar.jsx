export default function PollBar({ interactive = true }) {
  const options = [
    { label: 'Strong deal', value: 48 },
    { label: 'Needs proof', value: 33 },
    { label: 'No deal', value: 19 },
  ]
  return <div className="poll-card"><span className="eyebrow">LIVE POLL</span><h3>Will NeuroFlow get a deal?</h3>{options.map(option => <button type="button" className="poll-option" key={option.label} disabled={!interactive}>
    <span>{option.label}</span><b>{option.value}%</b><i style={{ width: `${option.value}%` }} />
  </button>)}</div>
}
