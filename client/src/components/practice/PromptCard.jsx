import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Lightbulb, Shuffle } from 'lucide-react'

export default function PromptCard({ track, prompt, promptIndex, onPrevious, onNext, onShuffle }) {
  return <section className="practice-prompt-card card" aria-live="polite">
    <div className="practice-prompt-topline">
      <span className="eyebrow">{track.label} · QUESTION {promptIndex + 1} OF {track.prompts.length}</span>
      <button type="button" className="icon-button" onClick={onShuffle} aria-label="Choose another question">
        <Shuffle size={16} />
      </button>
    </div>
    <AnimatePresence mode="wait">
      <motion.h2
        key={prompt}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: .18 }}
      >
        “{prompt}”
      </motion.h2>
    </AnimatePresence>
    <div className="practice-prompt-tip">
      <Lightbulb size={16} />
      <p>{track.objective}</p>
    </div>
    <div className="practice-prompt-controls">
      <button type="button" className="button button-ghost compact" onClick={onPrevious}>
        <ArrowLeft size={15} /> Previous
      </button>
      <div className="practice-prompt-dots" aria-label={`Question ${promptIndex + 1} of ${track.prompts.length}`}>
        {track.prompts.map((item, index) => <span key={item} className={index === promptIndex ? 'active' : ''} />)}
      </div>
      <button type="button" className="button button-secondary compact" onClick={onNext}>
        Next <ArrowRight size={15} />
      </button>
    </div>
  </section>
}
