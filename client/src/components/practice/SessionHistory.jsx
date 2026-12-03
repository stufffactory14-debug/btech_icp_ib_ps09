import { useState } from 'react'
import { ChevronDown, ChevronUp, Clock3, Download, RotateCcw, Trash2 } from 'lucide-react'
import { formatPracticeDate } from '../../services/pitchCoach'

function downloadSession(session) {
  const lines = [
    `Shark Tank Arena · Practice session`,
    `Track: ${session.trackLabel}`,
    `Practiced: ${formatPracticeDate(session.createdAt)}`,
    `Overall practice score: ${session.overall}/10`,
    '',
    `Question: ${session.prompt}`,
    '',
    `Your response:`,
    session.answer,
    '',
    `Coach note: ${session.feedback.coaching}`,
    ...session.feedback.suggestions.map((item, index) => `${index + 1}. ${item}`),
    '',
    'Educational simulation. Not investment advice. Sharks are fictional AI characters.',
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `arena-practice-${session.trackId}.txt`
  link.click()
  URL.revokeObjectURL(url)
}

export default function SessionHistory({ sessions, onDelete, onRestore, onClear }) {
  const [expandedId, setExpandedId] = useState(null)
  if (!sessions.length) return <div className="practice-history-empty">
    <Clock3 size={18} />
    <span>Your saved practice takes will show up here.</span>
  </div>

  return <div className="practice-history-list">
    <div className="practice-history-actions">
      <span>{sessions.length} saved {sessions.length === 1 ? 'take' : 'takes'}</span>
      <button type="button" className="button-link" onClick={onClear}><Trash2 size={13} /> Clear history</button>
    </div>
    {sessions.map((session) => {
      const expanded = expandedId === session.id
      return <article className={`practice-history-item ${expanded ? 'is-expanded' : ''}`} key={session.id}>
        <button
          type="button"
          className="practice-history-row"
          onClick={() => setExpandedId(expanded ? null : session.id)}
          aria-expanded={expanded}
        >
          <span className="practice-history-score">{session.overall}</span>
          <span className="practice-history-main"><strong>{session.trackLabel}</strong><small>{formatPracticeDate(session.createdAt)}</small></span>
          <span className="practice-history-count">{session.feedback.wordCount} words</span>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
        {expanded && <div className="practice-history-detail">
          <p className="practice-history-question">“{session.prompt}”</p>
          <p className="practice-history-answer">{session.answer}</p>
          <div className="practice-history-tools">
            <button type="button" className="button-link" onClick={() => onRestore(session)}><RotateCcw size={13} /> Review this take</button>
            <button type="button" className="button-link" onClick={() => downloadSession(session)}><Download size={13} /> Download</button>
            <button type="button" className="button-link danger-link" onClick={() => onDelete(session.id)}><Trash2 size={13} /> Delete</button>
          </div>
        </div>}
      </article>
    })}
  </div>
}
