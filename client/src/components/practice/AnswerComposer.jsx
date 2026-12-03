import { useEffect, useRef } from 'react'
import { Mic, RotateCcw, Send, Sparkles } from 'lucide-react'

const wordCount = (value) => value.trim() ? value.trim().split(/\s+/).length : 0

export default function AnswerComposer({ value, onChange, onSubmit, onClear, busy = false }) {
  const inputRef = useRef(null)
  const words = wordCount(value)
  const recommendedWords = 90
  const progress = Math.min(100, words / recommendedWords * 100)

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [])

  const onKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      onSubmit()
    }
  }

  return <section className="practice-composer card">
    <div className="practice-composer-heading">
      <div>
        <span className="eyebrow">YOUR RESPONSE</span>
        <h2>Make it yours</h2>
      </div>
      <span className="practice-draft-state"><span /> Saved locally</span>
    </div>
    <label className="practice-answer-field">
      <span className="sr-only">Write your response to the shark question</span>
      <textarea
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        maxLength={3000}
        placeholder="Start with the clearest, most direct answer. Add one example or metric to support it..."
        rows={8}
        aria-describedby="practice-answer-hint"
      />
    </label>
    <div className="practice-composer-meta">
      <div className="practice-word-meter">
        <div><span>WORD COUNT</span><strong>{words} <small>/ ~{recommendedWords}</small></strong></div>
        <div className="practice-progress-track"><i style={{ width: `${progress}%` }} /></div>
      </div>
      <p id="practice-answer-hint">A focused answer usually takes 30–60 seconds. Use Ctrl/⌘ + Enter to review.</p>
    </div>
    <div className="practice-composer-actions">
      <button type="button" className="button button-ghost compact" onClick={onClear} disabled={!value}>
        <RotateCcw size={15} /> Clear draft
      </button>
      <button type="button" className="button button-secondary compact" disabled title="Voice capture is not enabled in this demo">
        <Mic size={15} /> Voice practice
      </button>
      <button type="button" className="button" onClick={onSubmit} disabled={busy || words < 4}>
        {busy ? <Sparkles size={16} className="spin" /> : <Send size={16} />}
        {busy ? 'Reviewing…' : 'Review answer'}
      </button>
    </div>
  </section>
}
