import { motion } from 'framer-motion'
import { ArrowRight, BadgeCheck, CircleHelp, Gauge, Wallet } from 'lucide-react'

const trackIcons = {
  opening: CircleHelp,
  traction: Gauge,
  'unit-economics': Wallet,
  competition: BadgeCheck,
  ask: ArrowRight,
}

export default function TrackPicker({ tracks, selectedId, onSelect }) {
  return <div className="practice-track-list" role="list" aria-label="Practice tracks">
    {tracks.map((track, index) => {
      const Icon = trackIcons[track.id] || CircleHelp
      const selected = selectedId === track.id
      return <motion.button
        key={track.id}
        type="button"
        role="listitem"
        className={`practice-track ${selected ? 'is-selected' : ''}`}
        onClick={() => onSelect(track.id)}
        whileHover={{ y: -2 }}
        whileTap={{ scale: .99 }}
        aria-pressed={selected}
      >
        <span className="practice-track-number">0{index + 1}</span>
        <span className="practice-track-icon"><Icon size={18} /></span>
        <span className="practice-track-copy">
          <strong>{track.label}</strong>
          <small>{track.duration} sec · {track.prompts.length} prompts</small>
        </span>
        <ArrowRight className="practice-track-arrow" size={16} />
      </motion.button>
    })}
  </div>
}
