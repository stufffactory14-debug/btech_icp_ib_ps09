import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Eye } from 'lucide-react'
import SharkCard from '../components/SharkCard'
import Transcript from '../components/Transcript'
import OffersBoard from '../components/OffersBoard'
import Reactions from '../components/Reactions'
import PollBar from '../components/PollBar'
import { sharks, transcript, offers } from '../data/fixtures'
import { Toast } from '../components/Shared'
import { getArenaSocket } from '../services/live'

export default function Watch() {
  const { code } = useParams()
  const [seconds, setSeconds] = useState(74)
  const [items, setItems] = useState(transcript)
  const [toast, setToast] = useState(null)
  useEffect(() => { const timer = setInterval(() => setSeconds(v => v > 0 ? v - 1 : 74), 1000); return () => clearInterval(timer) }, [])
  useEffect(() => {
    const socket = getArenaSocket()
    if (!socket) return
    const onToken = (token) => setItems(current => {
      const last = current[current.length - 1]
      if (last?.id === token.messageId) return [...current.slice(0, -1), { ...last, text: `${last.text}${token.text}` }]
      return [...current, { id: token.messageId, name: token.speakerName || 'Shark', text: token.text }]
    })
    const onError = () => setToast({ type: 'error', message: 'Live connection lost. Showing the demo stage.' })
    socket.connect()
    socket.emit('audience:join', { code })
    socket.on('transcript:token', onToken)
    socket.on('connect_error', onError)
    return () => {
      socket.emit('audience:leave', { code })
      socket.off('transcript:token', onToken)
      socket.off('connect_error', onError)
    }
  }, [code])
  return <div className="stage-page watch-page"><Toast toast={toast} onClose={() => setToast(null)} /><div className="phase-banner"><div><span>LIVE</span><b>Q&A · NEUROFLOW AI</b></div><div className="countdown">0:{String(seconds).padStart(2,'0')}</div><small><Eye size={13} /> {code}</small></div><section className="shark-panel">{sharks.map((shark, index) => <SharkCard key={shark.id} shark={shark} active={index === 1} />)}</section><div className="stage-grid"><div><Transcript items={items} /><PollBar /></div><aside><OffersBoard offers={offers} readonly /><Reactions /></aside></div></div>
}
