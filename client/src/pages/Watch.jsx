import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Eye } from 'lucide-react'
import SharkCard from '../components/SharkCard'
import Transcript from '../components/Transcript'
import OffersBoard from '../components/OffersBoard'
import Reactions from '../components/Reactions'
import PollBar from '../components/PollBar'
import { sharks, transcript, offers } from '../data/fixtures'

export default function Watch() {
  const { code } = useParams()
  const [seconds, setSeconds] = useState(74)
  useEffect(() => { const timer = setInterval(() => setSeconds(v => v > 0 ? v - 1 : 74), 1000); return () => clearInterval(timer) }, [])
  return <div className="stage-page watch-page"><div className="phase-banner"><div><span>LIVE</span><b>Q&A · NEUROFLOW AI</b></div><div className="countdown">0:{String(seconds).padStart(2,'0')}</div><small><Eye size={13} /> {code}</small></div><section className="shark-panel">{sharks.map((shark, index) => <SharkCard key={shark.id} shark={shark} active={index === 1} />)}</section><div className="stage-grid"><div><Transcript items={transcript} /><PollBar /></div><aside><OffersBoard offers={offers} readonly /><Reactions /></aside></div></div>
}
