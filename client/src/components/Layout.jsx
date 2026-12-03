import { NavLink, Link, useNavigate } from 'react-router-dom'
import { LogOut, Radio } from 'lucide-react'

export default function Layout({ children }) {
  const navigate = useNavigate()
  const token = localStorage.getItem('accessToken')
  const role = localStorage.getItem('role')
  const logout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('role')
    navigate('/')
  }
  return <div className="app-shell">
    <header className="topbar">
      <Link className="brand" to="/" aria-label="Shark Tank Arena home">
        <span className="brand-mark"><Radio size={18} /></span>
        <span>SHARK TANK <b>ARENA</b></span>
      </Link>
      <nav className="main-nav" aria-label="Primary navigation">
        <NavLink to="/founder">Founder</NavLink>
        {role === 'FOUNDER' && <NavLink to="/founder/practice">Practice</NavLink>}
        {role === 'HOST' && <NavLink to="/host/events">Host</NavLink>}
        <NavLink to="/scorecard/demo">Scorecard</NavLink>
      </nav>
      {token ? <button className="icon-button" type="button" onClick={logout} aria-label="Log out"><LogOut size={18} /></button>
        : <Link className="button button-ghost compact" to="/login">Sign in</Link>}
    </header>
    <main>{children}</main>
    <footer className="global-footer">Educational simulation. Not investment advice. Sharks are fictional AI characters.</footer>
  </div>
}
