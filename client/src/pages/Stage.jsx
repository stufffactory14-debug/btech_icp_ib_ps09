import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Send, Clock3 } from 'lucide-react'
import SharkCard from '../components/SharkCard'
import Transcript from '../components/Transcript'
import OffersBoard from '../components/OffersBoard'
import Reactions from '../components/Reactions'
import CounterOfferDialog from '../components/CounterOfferDialog'
import { Toast } from '../components/Shared'
import { sharks, transcript, offers as fixtureOffers } from '../data/fixtures'
import { getArenaSocket } from '../services/live'

export default function Stage() {
  const { pitchId } = useParams()
  const [seconds, setSeconds] = useState(92)
  const [answer, setAnswer] = useState('')
  const [items, setItems] = useState(transcript)
  const [offers, setOffers] = useState(fixtureOffers)
  const [countering, setCountering] = useState(null)
  const [toast, setToast] = useState(null)
  useEffect(() => {
    const socket = getArenaSocket()
    if (!socket) return
    const onToken = (token) => setItems(current => {
      const last = current[current.length - 1]
      if (last?.id === token.messageId) return [...current.slice(0, -1), { ...last, text: `${last.text}${token.text}` }]
      return [...current, { id: token.messageId, name: token.speakerName || 'Shark', text: token.text }]
    })
    const onOffer = (offer) => setOffers(current => current.some(item => item.id === offer.id) ? current : [...current, offer])
    const onPhase = (next) => setToast({ type: 'success', message: `Stage phase: ${next}.` })
    const onError = () => setToast({ type: 'error', message: 'Live connection lost. Demo stage remains available.' })
    socket.connect()
    socket.emit('pitch:join', { pitchId })
    socket.on('transcript:token', onToken)
    socket.on('offer:created', onOffer)
    socket.on('stage:phase', onPhase)
    socket.on('connect_error', onError)
    return () => {
      socket.emit('pitch:leave', { pitchId })
      socket.off('transcript:token', onToken)
      socket.off('offer:created', onOffer)
      socket.off('stage:phase', onPhase)
      socket.off('connect_error', onError)
    }
  }, [pitchId])
  useEffect(() => { const timer = setInterval(() => setSeconds(value => value > 0 ? value - 1 : 92), 1000); return () => clearInterval(timer) }, [])
  const submitAnswer = (event) => {
    event.preventDefault()
    if (!answer.trim()) return setToast({ type: 'error', message: 'Write an answer before sending.' })
    setItems(current => [...current, { name: 'You', text: answer.trim() }])
    getArenaSocket()?.emit('pitch:answer', { pitchId, text: answer.trim() })
    setAnswer('')
    setToast({ type: 'success', message: 'Answer sent to the live stage.' })
  }
  const respond = (offer, action) => {
    if (action === 'COUNTER') {
      setCountering(offer)
      return
    }
    setOffers(current => current.map(item => item.id === offer.id ? { ...item, status: action } : item))
    getArenaSocket()?.emit('offer:respond', { pitchId, offerId: offer.id, action })
    setToast({ type: 'success', message: `${action} recorded for ${offer.sharkName}.` })
  }
  const submitCounter = (terms) => {
    const offer = countering
    if (!offer) return
    setOffers(current => current.map(item => item.id === offer.id ? { ...item, status: 'COUNTERED', counterOffer: terms } : item))
    getArenaSocket()?.emit('offer:respond', { pitchId, offerId: offer.id, action: 'COUNTER', counterOffer: terms })
    setCountering(null)
    setToast({ type: 'success', message: `Counter offer sent to ${offer.sharkName}.` })
  }
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')
  return <div className="stage-page"><Toast toast={toast} onClose={() => setToast(null)} /><div className="phase-banner"><div><span>LIVE</span><b>Q&A · FOUNDER ANSWERING</b></div><div className="countdown"><Clock3 size={16} /> {mm}:{ss}</div><small>PITCH {pitchId?.toUpperCase()}/NEUROFLOW AI</small></div><section className="shark-panel">{sharks.map((shark, index) => <SharkCard key={shark.id} shark={shark} active={index === 0} />)}</section><div className="stage-grid"><div><Transcript items={items} /><form className="answer-box" onSubmit={submitAnswer}><label><span>Your answer</span><textarea value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Answer the panel..." /></label><button className="button" type="submit"><Send size={16} /> Send</button></form></div><aside><OffersBoard offers={offers} onRespond={respond} /><Reactions /></aside></div><CounterOfferDialog offer={countering} onCancel={() => setCountering(null)} onSubmit={submitCounter} /></div>
}
