import { motion } from 'framer-motion'

export default function SharkCard({ shark, active = false }) {
  return <motion.article animate={{ scale: active ? 1.04 : 1, opacity: shark.out ? .48 : 1 }} className={`shark-card ${active ? 'active' : ''} ${shark.out ? 'is-out' : ''}`}>
    <div className="shark-avatar">{shark.initials}</div>
    <div className="shark-info">
      <h3>{shark.name}</h3>
      <p>{shark.role}</p>
      <span>{shark.sector}</span>
    </div>
    {shark.out && <b className="out-label">I'M OUT</b>}
  </motion.article>
}
