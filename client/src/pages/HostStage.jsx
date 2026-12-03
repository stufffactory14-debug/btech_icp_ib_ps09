import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Radio, BarChart3, SkipForward } from 'lucide-react'
import SharkCard from '../components/SharkCard'
import Transcript from '../components/Transcript'
import { Toast } from '../components/Shared'
import { sharks, transcript } from '../data/fixtures'
import { getArenaSocket } from '../services/live'

export default function HostStage() {
  const { pitchId } = useParams()
  const [phase, setPhase] = useState('QNA')
  const [toast, setToast] = useState(null)
  const phases = ['LOBBY','PITCH','QNA','OFFERS','NEGOTIATION','DEAL','NO_DEAL','CLOSED']
  const changePhase = (next) => { setPhase(next); getArenaSocket()?.emit('host:phase', { pitchId, phase: next }); setToast({ type: 'success', message: `Stage moved to ${next}.` }) }
  const launchPoll = () => { getArenaSocket()?.emit('host:poll:launch', { pitchId }); setToast({ type: 'success', message: 'Audience poll launched.' }) }
  return <div className="host-stage-page"><Toast toast={toast} onClose={() => setToast(null)} /><aside className="host-sidebar"><span className="eyebrow">HOST CONTROL</span><h2>NeuroFlow AI</h2><label className="field"><span>Pitch phase</span><select value={phase} onChange={e => changePhase(e.target.value)}>{phases.map(item => <option key={item}>{item}</option>)}</select></label><div className="phase-actions"><button className="button" type="button" onClick={() => changePhase(phases[Math.min(phases.indexOf(phase)+1, phases.length-1)])}><SkipForward size={16} /> Advance phase</button><button className="button button-secondary" type="button" onClick={launchPoll}><BarChart3 size={16} /> Launch poll</button></div><div className="budget-panel"><h3>Shark budgets</h3>{sharks.map(shark => <div key={shark.id}><span>{shark.name}</span><b>${shark.budget.toLocaleString()}</b></div>)}</div></aside><main className="host-main"><div className="host-live"><span><Radio size={14} /> LIVE · {pitchId}</span><b>{phase}</b></div><section className="shark-panel compact-panel">{sharks.map((shark,index) => <SharkCard key={shark.id} shark={shark} active={index === 0} />)}</section><Transcript items={transcript} /></main></div>
}
