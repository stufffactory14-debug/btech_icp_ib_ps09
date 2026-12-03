import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Download, Trophy, TrendingUp } from 'lucide-react'
import ScoreRadar from '../components/ScoreRadar'
import { Toast, Skeleton } from '../components/Shared'
import { scorecard } from '../data/fixtures'

export default function Scorecard() {
  const { pitchId } = useParams()
  const [toast, setToast] = useState(null)
  const [loading, setLoading] = useState(false)
  const download = () => {
    setLoading(true)
    setTimeout(() => { setLoading(false); setToast({ type: 'success', message: 'PDF export prepared for download.' }) }, 600)
  }
  return <div className="page scorecard-page"><Toast toast={toast} onClose={() => setToast(null)} /><div className="page-header"><div><span className="eyebrow">PITCH {pitchId}</span><h1 className="page-title">Founder scorecard</h1></div><button className="button" type="button" onClick={download} disabled={loading}><Download size={17} /> {loading ? 'Preparing...' : 'Download PDF'}</button></div>{loading ? <Skeleton rows={4} /> : <><section className="outcome-banner"><Trophy size={28} /><div><span>OUTCOME</span><h2>{scorecard.outcome}</h2></div><p>{scorecard.summary}</p></section><div className="grid-2 score-grid"><section className="card radar-card"><div className="panel-heading"><span>SHARK SCORE RADAR</span><b>OUT OF 10</b></div><ScoreRadar data={scorecard.scores} /></section><section className="card feedback-card"><div className="panel-heading"><span>SHARK FEEDBACK</span></div>{scorecard.feedback.map(item => <article key={item.name}><div className="feedback-head"><span>{item.name}</span>{item.score && <b>{item.score}</b>}</div><p>{item.text}</p></article>)}</section></div><div className="grid-2 score-grid"><section className="card timeline-card"><div className="panel-heading"><span>OFFER TIMELINE</span></div>{scorecard.offers.map((offer, index) => <div className="timeline-row" key={offer.label}><b>{offer.time}</b><i>{index + 1}</i><div><strong>{offer.label}</strong><span>${offer.amount.toLocaleString()} · {offer.equityPct}%</span></div></div>)}</section><section className="card improvements-card"><div className="panel-heading"><span><TrendingUp size={15} /> TOP 3 IMPROVEMENTS</span></div><ol>{scorecard.improvements.map(item => <li key={item}>{item}</li>)}</ol></section></div></>}</div>
}
