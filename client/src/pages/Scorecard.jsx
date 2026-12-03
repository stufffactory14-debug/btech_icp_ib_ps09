import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Download, Trophy, TrendingUp } from 'lucide-react'
import ScoreRadar from '../components/ScoreRadar'
import { Toast, Skeleton } from '../components/Shared'
import { scorecard } from '../data/fixtures'

function buildScorecardPdf(pitchId) {
  const safe = value => String(value).replace(/[^\x20-\x7E]/g, '?').replace(/[\\()]/g, '\\$&')
  const lines = [
    `Pitch ${pitchId} | Founder scorecard`,
    `Outcome: ${scorecard.outcome}`,
    scorecard.summary,
    '',
    'Shark scores',
    ...scorecard.scores.map(item => `${item.shark}: ${item.value}/10`),
    '',
    'Offer timeline',
    ...scorecard.offers.map(item => `${item.time} ${item.label}: $${item.amount.toLocaleString()} for ${item.equityPct}%`),
    '',
    'Top improvements',
    ...scorecard.improvements.map((item, index) => `${index + 1}. ${item}`),
    '',
    'Educational simulation. Not investment advice. Sharks are fictional AI characters.',
  ]
  const content = `BT\n/F1 18 Tf\n50 750 Td\n(${safe(lines[0])}) Tj\n/F1 11 Tf\n0 -34 Td\n${lines.slice(1).map(line => `(${safe(line)}) Tj\n0 -19 Td`).join('\n')}\nET`
  const streamLength = new TextEncoder().encode(content).length
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${streamLength} >>\nstream\n${content}\nendstream`,
  ]
  let document = '%PDF-1.4\n'
  const offsets = [0]
  objects.forEach((object, index) => {
    offsets.push(new TextEncoder().encode(document).length)
    document += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const xref = new TextEncoder().encode(document).length
  document += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new Blob([document], { type: 'application/pdf' })
}

export default function Scorecard() {
  const { pitchId } = useParams()
  const [toast, setToast] = useState(null)
  const [loading, setLoading] = useState(false)
  const download = () => {
    setLoading(true)
    try {
      const url = URL.createObjectURL(buildScorecardPdf(pitchId))
      const link = document.createElement('a')
      link.href = url
      link.download = `shark-tank-scorecard-${pitchId}.pdf`
      link.click()
      URL.revokeObjectURL(url)
      setToast({ type: 'success', message: 'Scorecard PDF downloaded.' })
    } catch {
      setToast({ type: 'error', message: 'Unable to prepare the scorecard PDF.' })
    } finally { setLoading(false) }
  }
  return <div className="page scorecard-page"><Toast toast={toast} onClose={() => setToast(null)} /><div className="page-header"><div><span className="eyebrow">PITCH {pitchId}</span><h1 className="page-title">Founder scorecard</h1></div><button className="button" type="button" onClick={download} disabled={loading}><Download size={17} /> {loading ? 'Preparing...' : 'Download PDF'}</button></div>{loading ? <Skeleton rows={4} /> : <><section className="outcome-banner"><Trophy size={28} /><div><span>OUTCOME</span><h2>{scorecard.outcome}</h2></div><p>{scorecard.summary}</p></section><div className="grid-2 score-grid"><section className="card radar-card"><div className="panel-heading"><span>SHARK SCORE RADAR</span><b>OUT OF 10</b></div><ScoreRadar data={scorecard.scores} /></section><section className="card feedback-card"><div className="panel-heading"><span>SHARK FEEDBACK</span></div>{scorecard.feedback.map(item => <article key={item.name}><div className="feedback-head"><span>{item.name}</span>{item.score && <b>{item.score}</b>}</div><p>{item.text}</p></article>)}</section></div><div className="grid-2 score-grid"><section className="card timeline-card"><div className="panel-heading"><span>OFFER TIMELINE</span></div>{scorecard.offers.map((offer, index) => <div className="timeline-row" key={offer.label}><b>{offer.time}</b><i>{index + 1}</i><div><strong>{offer.label}</strong><span>${offer.amount.toLocaleString()} · {offer.equityPct}%</span></div></div>)}</section><section className="card improvements-card"><div className="panel-heading"><span><TrendingUp size={15} /> TOP 3 IMPROVEMENTS</span></div><ol>{scorecard.improvements.map(item => <li key={item}>{item}</li>)}</ol></section></div></>}</div>
}
