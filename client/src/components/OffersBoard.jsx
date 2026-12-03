import { formatMoney, impliedValuation } from '../services/valuation'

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
      </div>
      {!readonly && <div className="offer-actions">
        <button type="button" className="button button-success compact" onClick={() => onRespond(offer, 'ACCEPT')}>Accept</button>
        <button type="button" className="button button-secondary compact" onClick={() => onRespond(offer, 'COUNTER')}>Counter</button>
        <button type="button" className="button button-danger compact" onClick={() => onRespond(offer, 'REJECT')}>Reject</button>
      </div>}
    </article>)}
  </div>
}
