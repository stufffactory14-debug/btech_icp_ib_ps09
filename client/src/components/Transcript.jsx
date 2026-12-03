import { useEffect, useRef } from 'react'

export default function Transcript({ items }) {
  const endRef = useRef(null)
  useEffect(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), [items])
  return <div className="transcript">
    <div className="panel-heading"><span>LIVE TRANSCRIPT</span><b /></div>
    <div className="transcript-list">
      {items.map((item, index) => <div className="transcript-item" key={`${item.name}-${index}`}>
        <div className="speaker-dot">{item.name.split(' ').map(x => x[0]).join('')}</div>
        <div><strong>{item.name}</strong><p>{item.text}</p></div>
      </div>)}
      <div ref={endRef} />
    </div>
  </div>
}
