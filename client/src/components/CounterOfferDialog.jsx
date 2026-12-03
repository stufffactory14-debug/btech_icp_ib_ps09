import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Handshake, X } from 'lucide-react'
import { formatMoney, impliedValuation } from '../services/valuation'

const offerTypes = ['EQUITY', 'DEBT', 'ROYALTY', 'MIXED']

export default function CounterOfferDialog({ offer, onCancel, onSubmit }) {
  const [amount, setAmount] = useState(String(offer?.amount || ''))
  const [equityPct, setEquityPct] = useState(String(offer?.equityPct || ''))
  const [type, setType] = useState(offer?.type || 'EQUITY')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const valuation = useMemo(() => impliedValuation(amount, equityPct), [amount, equityPct])

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onCancel])

  const submit = (event) => {
    event.preventDefault()
    const investment = Number(amount)
    const equity = Number(equityPct)
    if (!Number.isFinite(investment) || investment <= 0) {
      setError('Enter an investment amount greater than zero.')
      return
    }
    if (!Number.isFinite(equity) || equity <= 0 || equity > 49) {
      setError('Founder equity must be greater than zero and at most 49%.')
      return
    }
    setError('')
    onSubmit({ amount: investment, equityPct: equity, type, note: note.trim() })
  }

  if (!offer) return null

  return <div className="counter-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
    <motion.section
      className="counter-dialog card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="counter-title"
      initial={{ opacity: 0, y: 14, scale: .98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: .18 }}
    >
      <div className="counter-dialog-header">
        <div className="counter-dialog-icon"><Handshake size={20} /></div>
        <button type="button" className="icon-button" onClick={onCancel} aria-label="Close counter offer"><X size={17} /></button>
      </div>
      <span className="eyebrow">NEGOTIATION · {offer.sharkName}</span>
      <h2 id="counter-title">Shape your counter</h2>
      <p className="counter-intro">Keep the conversation concrete. Your response will be recorded in this demo stage.</p>
      <div className="counter-original-offer"><span>THEIR OFFER</span><strong>{formatMoney(offer.amount)} <small>for {offer.equityPct}%</small></strong><b>{offer.type}</b></div>
      <form onSubmit={submit}>
        <div className="grid-2 counter-fields">
          <label className="field"><span>Investment amount ($)</span><input autoFocus inputMode="decimal" type="number" min="1" step="1000" value={amount} onChange={event => setAmount(event.target.value)} required /></label>
          <label className="field"><span>Equity offered (%)</span><input inputMode="decimal" type="number" min="0.1" max="49" step="0.1" value={equityPct} onChange={event => setEquityPct(event.target.value)} required /></label>
          <label className="field"><span>Offer structure</span><select value={type} onChange={event => setType(event.target.value)}>{offerTypes.map(item => <option key={item}>{item}</option>)}</select></label>
          <div className="counter-valuation"><span>IMPLIED VALUATION</span><strong>{formatMoney(valuation)}</strong><small>Investment ÷ equity</small></div>
        </div>
        <label className="field counter-note"><span>Why these terms? <small>Optional</small></span><textarea rows="3" maxLength="240" value={note} onChange={event => setNote(event.target.value)} placeholder="Share a short reason or a milestone you'd like the offer to support." /></label>
        {error && <p className="counter-error" role="alert">{error}</p>}
        <div className="counter-dialog-actions"><button type="button" className="button button-ghost" onClick={onCancel}>Cancel</button><button type="submit" className="button button-success"><Handshake size={16} /> Send counter</button></div>
      </form>
      <small className="counter-disclaimer">This is an educational simulation. Counter terms are not legal or financial advice.</small>
    </motion.section>
  </div>
}
