import { motion } from 'framer-motion'
import { ArrowUpRight, CheckCircle2, Lightbulb, Sparkles } from 'lucide-react'
import RubricGrid from './RubricGrid'

export default function FeedbackSummary({ review, rubric, onTryAgain, onNextTrack }) {
  if (!review) return <section className="practice-feedback-empty card">
    <div className="practice-feedback-empty-icon"><Sparkles size={21} /></div>
    <span className="eyebrow">YOUR COACH NOTES</span>
    <h2>Your review will appear here</h2>
    <p>Write a response and request a review to get a private, local practice score.</p>
  </section>

  return <motion.section
    className="practice-feedback card"
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: .25 }}
    aria-live="polite"
  >
    <div className="practice-feedback-header">
      <div><span className="eyebrow">PRACTICE REVIEW</span><h2>{review.feedback.headline}</h2></div>
      <div className="practice-score-badge"><strong>{review.overall}</strong><span>OUT OF 10</span></div>
    </div>
    <p className="practice-feedback-objective"><CheckCircle2 size={16} /> {review.feedback.objective}</p>
    <RubricGrid rubric={rubric} scores={review.scores} />
    <div className="practice-coach-note">
      <span className="practice-note-icon"><Lightbulb size={17} /></span>
      <div><b>Coach note</b><p>{review.feedback.coaching}</p></div>
    </div>
    <div className="practice-improvement-list">
      <h3>Try this in your next take</h3>
      {review.feedback.suggestions.map((suggestion, index) => <p key={suggestion}><span>0{index + 1}</span>{suggestion}</p>)}
    </div>
    <div className="practice-feedback-actions">
      <button type="button" className="button button-ghost compact" onClick={onTryAgain}>Try another take</button>
      <button type="button" className="button button-secondary compact" onClick={onNextTrack}>Next practice <ArrowUpRight size={15} /></button>
    </div>
    <small className="practice-review-disclaimer">Automated practice feedback is a writing aid. It is not an evaluation of your business.</small>
  </motion.section>
}
