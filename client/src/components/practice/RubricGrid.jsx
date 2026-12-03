import { motion } from 'framer-motion'
import { Check, CircleHelp } from 'lucide-react'

function scoreLabel(score) {
  if (score >= 8) return 'Strong'
  if (score >= 6) return 'On track'
  if (score >= 4) return 'Developing'
  return 'Needs focus'
}

export default function RubricGrid({ rubric, scores }) {
  return <div className="practice-rubric-grid">
    {rubric.map((item, index) => {
      const score = scores?.[item.id]
      return <motion.article
        className={`practice-rubric-item ${score ? 'has-score' : ''}`}
        key={item.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * .06 }}
      >
        <div className="practice-rubric-heading">
          <span className="practice-rubric-icon">{score ? <Check size={15} /> : <CircleHelp size={15} />}</span>
          <div><strong>{item.label}</strong><small>{score ? scoreLabel(score) : 'Not reviewed'}</small></div>
          <b>{score ? `${score}/10` : '—'}</b>
        </div>
        <p>{item.description}</p>
        <div className="practice-rubric-meter"><i style={{ width: `${score ? score * 10 : 0}%` }} /></div>
      </motion.article>
    })}
  </div>
}
