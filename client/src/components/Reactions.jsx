import { useState } from 'react'
import { motion } from 'framer-motion'

export default function Reactions({ readonly = false }) {
  const [items, setItems] = useState([])
  const react = (emoji) => {
    if (readonly) return
    setItems((current) => [...current.slice(-7), { id: Date.now(), emoji }])
  }
  return <>
    <div className="reaction-layer">{items.map((item, index) => <motion.span key={item.id} initial={{ y: 20, opacity: 0, scale: .5 }} animate={{ y: -220, opacity: [0,1,1,0], scale: [0.5,1.2,1] }} transition={{ duration: 3 }} style={{ left: `${20 + ((index * 17) % 60)}%` }}>{item.emoji}</motion.span>)}</div>
    {!readonly && <div className="reaction-buttons">{['🔥','👏','🤯','💰'].map(emoji => <button type="button" key={emoji} onClick={() => react(emoji)}>{emoji}</button>)}</div>}
  </>
}
