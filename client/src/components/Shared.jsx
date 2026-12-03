import { AlertCircle, CheckCircle2, X } from 'lucide-react'

export function Skeleton({ rows = 3 }) {
  return <div className="space-y-3" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton h-20" />)}</div>
}

export function EmptyState({ title = 'Nothing here yet', text = 'Check back when the arena updates.' }) {
  return <div className="empty-state"><div className="empty-icon">◎</div><h3>{title}</h3><p>{text}</p></div>
}

export function Toast({ toast, onClose }) {
  if (!toast) return null
  const success = toast.type === 'success'
  return <div className={`toast ${success ? 'toast-success' : 'toast-error'}`} role="status">
    {success ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
    <span>{toast.message}</span>
    <button type="button" onClick={onClose} aria-label="Close notification"><X size={16} /></button>
  </div>
}
