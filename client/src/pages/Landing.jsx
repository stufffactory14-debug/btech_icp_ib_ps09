import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Play } from 'lucide-react'
import SharkCard from '../components/SharkCard'
import { sharks, events } from '../data/fixtures'
import { Toast } from '../components/Shared'

export default function Landing() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [toast, setToast] = useState(null)
  const join = (event) => {
    event.preventDefault()
    if (!code.trim()) return setToast({ type: 'error', message: 'Enter an audience code.' })
    navigate(`/watch/${encodeURIComponent(code.trim())}`)
  }
  return <div className="landing">
    <Toast toast={toast} onClose={() => setToast(null)} />
    <section className="hero-section">
      <div className="hero-copy"><span className="eyebrow">LIVE INVESTOR THEATER</span><h1>Pitch bold.<br /><em>Face the sharks.</em></h1><p>Five fictional AI investors. One founder. Every answer changes the room.</p><div className="hero-actions"><Link className="button" to="/stage/demo">Enter live stage <ArrowRight size={17} /></Link><Link className="button button-ghost" to="/watch/Q4K-28"><Play size={17} /> Watch live</Link></div></div>
      <div className="hero-stage"><div className="stage-glow" /><div className="founder-silhouette"><span>FOUNDER</span></div><div className="hero-mic">MIC 01</div></div>
    </section>
    <section className="landing-section"><div className="section-heading"><div><span className="eyebrow">THE PANEL</span><h2>Meet the sharks</h2></div><span className="live-badge">5 ORIGINAL AI PERSONAS</span></div><div className="landing-sharks">{sharks.map(shark => <SharkCard key={shark.id} shark={shark} active={shark.id === 'nova'} />)}</div></section>
    <section className="landing-section landing-bottom"><div><div className="section-heading"><div><span className="eyebrow">UPCOMING</span><h2>Battle schedule</h2></div></div><div className="event-list">{events.map(event => <div className="event-row" key={event.id}><div className="event-date"><b>{event.date.split(' ')[0]}</b><span>{event.date.split(' ')[1]}</span></div><div><strong>{event.name}</strong><p><CalendarDays size={13} /> {event.time} · {event.pitches} pitches</p></div><span className="event-code">{event.code}</span></div>)}</div></div><form className="join-card" onSubmit={join}><span className="eyebrow">JOIN THE AUDIENCE</span><h2>Watch the arena</h2><p>Enter the code shared by your host.</p><label className="field"><span>Audience code</span><input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="EX: Q4K-28" /></label><button className="button" type="submit">Join audience <ArrowRight size={17} /></button></form></section>
  </div>
}
