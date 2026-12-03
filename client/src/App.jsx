import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import Founder from './pages/Founder'
import Startup from './pages/Startup'
import Stage from './pages/Stage'
import Watch from './pages/Watch'
import HostEvents from './pages/HostEvents'
import HostStage from './pages/HostStage'
import Scorecard from './pages/Scorecard'

function Protected({ children }) {
  return localStorage.getItem('accessToken') ? children : <Navigate to="/login" replace />
}

export default function App() {
  return <BrowserRouter><Layout><Routes><Route path="/" element={<Landing />} /><Route path="/login" element={<Auth />} /><Route path="/register" element={<Auth />} /><Route path="/founder" element={<Protected><Founder /></Protected>} /><Route path="/founder/startups/:id" element={<Protected><Startup /></Protected>} /><Route path="/stage/:pitchId" element={<Stage />} /><Route path="/watch/:code" element={<Watch />} /><Route path="/host/events" element={<HostEvents />} /><Route path="/host/stage/:pitchId" element={<HostStage />} /><Route path="/scorecard/:pitchId" element={<Scorecard />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes></Layout></BrowserRouter>
}
