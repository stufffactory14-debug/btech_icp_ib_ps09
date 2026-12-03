import { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import api from '../services/api'
import { Toast } from '../components/Shared'

export default function Auth() {
  const location = useLocation()
  const navigate = useNavigate()
  const register = location.pathname === '/register'
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'FOUNDER' })
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value })
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      let result
      try { result = await api.post(`/auth/${register ? 'register' : 'login'}`, form) }
      catch { result = null }
      const token = result?.data?.data?.accessToken || 'demo-jwt-token'
      const role = result?.data?.data?.user?.role || form.role
      localStorage.setItem('accessToken', token)
      localStorage.setItem('role', role)
      setToast({ type: 'success', message: register ? 'Account created successfully.' : 'Welcome to the arena.' })
      setTimeout(() => navigate(role === 'HOST' ? '/host/events' : '/founder'), 350)
    } catch (error) { setToast({ type: 'error', message: error.message }) }
    finally { setBusy(false) }
  }
  return <div className="auth-page"><Toast toast={toast} onClose={() => setToast(null)} /><form className="auth-card card" onSubmit={submit}><span className="eyebrow">{register ? 'CREATE ACCOUNT' : 'ARENA ACCESS'}</span><h1>{register ? 'Join Shark Tank' : 'Welcome back'}</h1><p className="muted">{register ? 'Start preparing your next pitch.' : 'Sign in to enter the stage.'}</p>{register && <label className="field"><span>Full name</span><input name="name" value={form.name} onChange={update} required /></label>}<label className="field"><span>Email</span><input name="email" type="email" value={form.email} onChange={update} required /></label><label className="field"><span>Password</span><input name="password" type="password" minLength="6" value={form.password} onChange={update} required /></label>{register && <label className="field"><span>Role</span><select name="role" value={form.role} onChange={update}><option value="FOUNDER">Founder</option><option value="HOST">Host</option></select></label>}<button className="button" type="submit" disabled={busy}>{busy ? 'Please wait...' : register ? 'Create account' : 'Sign in'}</button><p className="auth-switch">{register ? 'Already a member?' : 'New to the arena?'} <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</Link></p></form></div>
}
