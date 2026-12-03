import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { Skeleton } from './components/Shared'

const Landing = lazy(() => import('./pages/Landing'))
const Auth = lazy(() => import('./pages/Auth'))
const Founder = lazy(() => import('./pages/Founder'))
const Practice = lazy(() => import('./pages/Practice'))
const Startup = lazy(() => import('./pages/Startup'))
const Stage = lazy(() => import('./pages/Stage'))
const Watch = lazy(() => import('./pages/Watch'))
const HostEvents = lazy(() => import('./pages/HostEvents'))
const HostStage = lazy(() => import('./pages/HostStage'))
const Scorecard = lazy(() => import('./pages/Scorecard'))

function Protected({ children }) {
  return localStorage.getItem('accessToken') ? children : <Navigate to="/login" replace />
}

function RouteLoading() {
  return <div className="page page-loading"><Skeleton rows={3} /></div>
}

export default function App() {
  return <BrowserRouter>
    <Layout>
      <Suspense fallback={<RouteLoading />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Auth />} />
          <Route path="/register" element={<Auth />} />
          <Route path="/founder" element={<Protected><Founder /></Protected>} />
          <Route path="/founder/practice" element={<Protected><Practice /></Protected>} />
          <Route path="/founder/startups/:id" element={<Protected><Startup /></Protected>} />
          <Route path="/stage/:pitchId" element={<Stage />} />
          <Route path="/watch/:code" element={<Watch />} />
          <Route path="/host/events" element={<HostEvents />} />
          <Route path="/host/stage/:pitchId" element={<HostStage />} />
          <Route path="/scorecard/:pitchId" element={<Scorecard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  </BrowserRouter>
}
