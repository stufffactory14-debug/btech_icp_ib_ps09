import { formatMoney, impliedValuation } from '../services/valuation'
import { Check, Clock3, Handshake, XCircle } from 'lucide-react'

const decisionIcon = {
  ACCEPT: Check,
  REJECT: XCircle,
  COUNTERED: Handshake,
}

export default function OffersBoard({ offers, onRespond, readonly = false }) {
  if (!offers.length) return <div className="offers-empty">Waiting for shark offers...</div>
  return <div className="offers-board">
    {offers.map((offer) => <article className="offer-card" key={offer.id}>
      <div><span className="offer-avatar">{offer.sharkName.split(' ').map(x => x[0]).join('')}</span></div>
      <div className="offer-main">
        <strong>{offer.sharkName}</strong>
        <p>{offer.type} OFFER</p>
        <b>{formatMoney(offer.amount)} <span>for {offer.equityPct}%</span></b>
        <small>Implied valuation {formatMoney(impliedValuation(offer.amount, offer.equityPct))}</small>
        {offer.counterOffer && <div className="offer-counter-summary"><span>YOUR COUNTER</span><b>{formatMoney(offer.counterOffer.amount)} for {offer.counterOffer.equityPct}% · {offer.counterOffer.type}</b></div>}
      </div>
      {!readonly && offer.status === 'OPEN' && <div className="offer-actions">
        <button type="button" className="button button-success compact" onClick={() => onRespond(offer, 'ACCEPT')}>Accept</button>
        <button type="button" className="button button-secondary compact" onClick={() => onRespond(offer, 'COUNTER')}>Counter</button>
        <button type="button" className="button button-danger compact" onClick={() => onRespond(offer, 'REJECT')}>Reject</button>
      </div>}
      {offer.status && offer.status !== 'OPEN' && <div className={`offer-decision decision-${offer.status.toLowerCase()}`}>
        {(() => { const Icon = decisionIcon[offer.status] || Clock3; return <Icon size={14} /> })()}
        <span>{offer.status === 'COUNTERED' ? 'Counter sent' : offer.status}</span>
      </div>}
    </article>)}
  </div>
}
