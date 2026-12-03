import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, BookOpenCheck, Clock3, Flame, RotateCcw, Sparkles, Target } from 'lucide-react'
import AnswerComposer from '../components/practice/AnswerComposer'
import FeedbackSummary from '../components/practice/FeedbackSummary'
import PromptCard from '../components/practice/PromptCard'
import SessionHistory from '../components/practice/SessionHistory'
import PracticeAnalytics from '../components/practice/PracticeAnalytics'
import TrackPicker from '../components/practice/TrackPicker'
import { Toast } from '../components/Shared'
import usePersistentState from '../hooks/usePersistentState'
import { practiceRubric, practiceTracks, reviewAnswer, selectPrompt } from '../services/pitchCoach'

const initialDrafts = Object.fromEntries(practiceTracks.map(track => [track.id, '']))

export default function Practice() {
  const [trackId, setTrackId] = usePersistentState('arena:practice:track', practiceTracks[0].id)
  const [drafts, setDrafts] = usePersistentState('arena:practice:drafts', initialDrafts)
  const [sessions, setSessions] = usePersistentState('arena:practice:sessions', [])
  const [promptIndices, setPromptIndices] = usePersistentState('arena:practice:prompts', {})
  const [activeReview, setActiveReview] = useState(null)
  const [secondsLeft, setSecondsLeft] = useState(practiceTracks[0].duration)
  const [timerActive, setTimerActive] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)
  const track = useMemo(() => practiceTracks.find(item => item.id === trackId) || practiceTracks[0], [trackId])
  const promptIndex = (promptIndices[track.id] || 0) % track.prompts.length
  const prompt = selectPrompt(track, promptIndex)
  const response = drafts[track.id] || ''
  const personalBest = sessions.reduce((best, session) => Math.max(best, session.overall), 0)
  const averageScore = sessions.length ? sessions.reduce((total, session) => total + session.overall, 0) / sessions.length : 0

  useEffect(() => {
    setSecondsLeft(track.duration)
    setTimerActive(false)
    setActiveReview(null)
  }, [track.id, track.duration])

  useEffect(() => {
    if (!timerActive) return undefined
    const intervalId = window.setInterval(() => {
      setSecondsLeft(current => {
        if (current <= 1) {
          window.clearInterval(intervalId)
          setTimerActive(false)
          setToast({ type: 'success', message: 'Time is up. Finish your thought and request a review.' })
          return 0
        }
        return current - 1
      })
    }, 1000)
    return () => window.clearInterval(intervalId)
  }, [timerActive])

  const selectTrack = (nextId) => {
    setTrackId(nextId)
    setTimerActive(false)
  }

  const updateDraft = (value) => {
    setDrafts(current => ({ ...current, [track.id]: value }))
    setActiveReview(null)
  }

  const movePrompt = (direction) => {
    const nextIndex = (promptIndex + direction + track.prompts.length) % track.prompts.length
    setPromptIndices(current => ({ ...current, [track.id]: nextIndex }))
    setActiveReview(null)
  }

  const shufflePrompt = () => {
    if (track.prompts.length < 2) return
    let nextIndex = promptIndex
    while (nextIndex === promptIndex) nextIndex = Math.floor(Math.random() * track.prompts.length)
    setPromptIndices(current => ({ ...current, [track.id]: nextIndex }))
    setActiveReview(null)
  }

  const submitReview = async () => {
    if (response.trim().split(/\s+/).filter(Boolean).length < 4) {
      setToast({ type: 'error', message: 'Add a few more words before requesting a review.' })
      return
    }
    setBusy(true)
    await new Promise(resolve => window.setTimeout(resolve, 280))
    const review = reviewAnswer(response, { ...track, prompts: [prompt] })
    setActiveReview(review)
    setSessions(current => [review, ...current.filter(session => session.id !== review.id)].slice(0, 30))
    setBusy(false)
    setToast({ type: 'success', message: 'Your practice review is ready and saved on this device.' })
  }

  const tryAgain = () => {
    setActiveReview(null)
    setSecondsLeft(track.duration)
    setTimerActive(false)
  }

  const restoreSession = (session) => {
    const savedTrack = practiceTracks.find(item => item.id === session.trackId)
    if (savedTrack) setTrackId(savedTrack.id)
    setDrafts(current => ({ ...current, [session.trackId]: session.answer }))
    setActiveReview(session)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const deleteSession = (id) => {
    setSessions(current => current.filter(session => session.id !== id))
    if (activeReview?.id === id) setActiveReview(null)
    setToast({ type: 'success', message: 'Practice take removed from this device.' })
  }

  const clearHistory = () => {
    if (!sessions.length) return
    setSessions([])
    setActiveReview(null)
    setToast({ type: 'success', message: 'Practice history cleared.' })
  }

  const nextTrack = () => {
    const nextIndex = (practiceTracks.findIndex(item => item.id === track.id) + 1) % practiceTracks.length
    selectTrack(practiceTracks[nextIndex].id)
  }

  const toggleTimer = () => {
    if (secondsLeft <= 0) setSecondsLeft(track.duration)
    setTimerActive(value => !value)
  }

  const formattedTime = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`

  return <div className="page practice-page">
    <Toast toast={toast} onClose={() => setToast(null)} />
    <Link to="/founder" className="back-link"><ArrowLeft size={15} /> Founder console</Link>
    <header className="practice-page-header">
      <div>
        <span className="eyebrow"><Sparkles size={13} /> FOUNDER PRACTICE STUDIO</span>
        <h1 className="page-title">Rehearse the hard questions.</h1>
        <p>Practice concise answers in private. Your draft and history stay on this device.</p>
      </div>
      <div className="practice-header-badge"><span className="practice-pulse" /><span>PRIVATE PRACTICE</span><small>NO LIVE AUDIENCE</small></div>
    </header>

    <section className="practice-stats" aria-label="Practice progress">
      <article className="practice-stat-card"><span className="practice-stat-icon"><BookOpenCheck size={17} /></span><div><small>TAKES SAVED</small><strong>{sessions.length}</strong></div></article>
      <article className="practice-stat-card"><span className="practice-stat-icon"><Target size={17} /></span><div><small>PERSONAL BEST</small><strong>{personalBest ? `${personalBest.toFixed(1)} / 10` : '—'}</strong></div></article>
      <article className="practice-stat-card"><span className="practice-stat-icon"><Flame size={17} /></span><div><small>AVERAGE SCORE</small><strong>{averageScore ? `${averageScore.toFixed(1)} / 10` : '—'}</strong></div></article>
    </section>

    <div className="practice-layout">
      <aside className="practice-sidebar">
        <div className="practice-sidebar-heading"><span className="eyebrow">PRACTICE TRACKS</span><span>{practiceTracks.length} MODULES</span></div>
        <TrackPicker tracks={practiceTracks} selectedId={track.id} onSelect={selectTrack} />
        <div className="practice-timer-card card">
          <div className="practice-timer-icon"><Clock3 size={17} /></div>
          <div><span className="eyebrow">ANSWER TIMER</span><strong>{formattedTime}</strong><small>{timerActive ? 'Timer running' : secondsLeft === 0 ? 'Timer complete' : 'Ready when you are'}</small></div>
          <button type="button" className="button button-secondary compact" onClick={toggleTimer}>{timerActive ? 'Pause' : secondsLeft === 0 ? 'Restart' : 'Start'}</button>
          <button type="button" className="practice-timer-reset" onClick={() => { setTimerActive(false); setSecondsLeft(track.duration) }} aria-label="Reset timer"><RotateCcw size={14} /></button>
        </div>
        <div className="practice-sidebar-note"><span>THE GOAL</span><p>Clear answers beat perfect speeches. Focus on one useful detail at a time.</p></div>
      </aside>

      <main className="practice-main">
        <PromptCard
          track={track}
          prompt={prompt}
          promptIndex={promptIndex}
          onPrevious={() => movePrompt(-1)}
          onNext={() => movePrompt(1)}
          onShuffle={shufflePrompt}
        />
        <AnswerComposer
          value={response}
          onChange={updateDraft}
          onSubmit={submitReview}
          onClear={() => { updateDraft(''); setToast({ type: 'success', message: 'Draft cleared.' }) }}
          busy={busy}
        />
        <FeedbackSummary
          review={activeReview}
          rubric={practiceRubric}
          onTryAgain={tryAgain}
          onNextTrack={nextTrack}
        />
      </main>
    </div>

    <PracticeAnalytics sessions={sessions} />
    <section className="practice-history-section card">
      <div className="practice-history-heading"><div><span className="eyebrow">YOUR SESSION LOG</span><h2>Practice history</h2><p>Saved locally so you can compare your next take.</p></div><span className="practice-history-lock">PRIVATE TO THIS DEVICE</span></div>
      <SessionHistory sessions={sessions} onDelete={deleteSession} onRestore={restoreSession} onClear={clearHistory} />
    </section>
    <p className="practice-disclaimer">Practice scores use simple writing cues and are not a prediction of investor interest.</p>
  </div>
}
