import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, Line, LineChart } from 'recharts'
import { ChartNoAxesCombined } from 'lucide-react'
import { practiceTracks } from '../../services/pitchCoach'

const colors = ['#f59e0b', '#10b981', '#818cf8', '#f472b6', '#38bdf8']

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return <div className="practice-chart-tooltip"><span>{label}</span><strong>{payload[0].value.toFixed(1)} / 10</strong></div>
}

function TrackTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  return <div className="practice-chart-tooltip"><span>{payload[0].payload.fullLabel}</span><strong>{payload[0].value.toFixed(1)} / 10 average</strong><small>{payload[0].payload.takes} {payload[0].payload.takes === 1 ? 'take' : 'takes'}</small></div>
}

function makeTrend(sessions) {
  return [...sessions]
    .sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt))
    .map((session, index) => ({
      label: `Take ${index + 1}`,
      score: Number(session.overall) || 0,
      track: session.trackLabel,
    }))
}

function makeTrackAverages(sessions) {
  return practiceTracks.map((track, index) => {
    const matching = sessions.filter(session => session.trackId === track.id)
    const average = matching.length ? matching.reduce((sum, session) => sum + Number(session.overall || 0), 0) / matching.length : 0
    return {
      label: track.label.split(' ')[0],
      fullLabel: track.label,
      score: average,
      takes: matching.length,
      color: colors[index % colors.length],
    }
  }).filter(track => track.takes > 0)
}

export default function PracticeAnalytics({ sessions }) {
  const [view, setView] = useState('trend')
  const trend = useMemo(() => makeTrend(sessions), [sessions])
  const averages = useMemo(() => makeTrackAverages(sessions), [sessions])
  const change = trend.length > 1 ? trend.at(-1).score - trend[0].score : 0
  if (!sessions.length) return null

  return <section className="practice-analytics card">
    <div className="practice-analytics-header">
      <div><span className="eyebrow"><ChartNoAxesCombined size={13} /> PRACTICE INSIGHTS</span><h2>Notice your progress</h2><p>These scores compare your own practice takes on this device.</p></div>
      <div className="practice-analytics-tabs" role="tablist" aria-label="Practice insight chart">
        <button type="button" role="tab" aria-selected={view === 'trend'} className={view === 'trend' ? 'active' : ''} onClick={() => setView('trend')}>Progress</button>
        <button type="button" role="tab" aria-selected={view === 'tracks'} className={view === 'tracks' ? 'active' : ''} onClick={() => setView('tracks')}>By track</button>
      </div>
    </div>
    <div className="practice-analytics-summary">
      <span><b>{sessions.length}</b> {sessions.length === 1 ? 'take' : 'takes'} logged</span>
      {trend.length > 1 && <strong className={change >= 0 ? 'practice-change-up' : 'practice-change-down'}>{change >= 0 ? '+' : ''}{change.toFixed(1)} points from first to latest</strong>}
    </div>
    <div className="practice-analytics-chart" role="img" aria-label={view === 'trend' ? 'Trend of personal practice scores' : 'Average practice score by track'}>
      <ResponsiveContainer width="100%" height="100%">
        {view === 'trend' ? <LineChart data={trend} margin={{ top: 10, right: 14, left: -20, bottom: 0 }}>
          <CartesianGrid stroke="#29293a" strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: '#858595', fontSize: 9 }} axisLine={{ stroke: '#343447' }} tickLine={false} />
          <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={{ fill: '#858595', fontSize: 9 }} axisLine={false} tickLine={false} />
          <Tooltip content={<TrendTooltip />} />
          <Line type="monotone" dataKey="score" stroke="#f59e0b" strokeWidth={2.5} dot={{ fill: '#fde68a', r: 3, strokeWidth: 0 }} activeDot={{ r: 5 }} />
        </LineChart> : <BarChart data={averages} layout="vertical" margin={{ top: 5, right: 18, left: 5, bottom: 2 }}>
          <CartesianGrid stroke="#29293a" strokeDasharray="3 5" horizontal={false} />
          <XAxis type="number" domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={{ fill: '#858595', fontSize: 9 }} axisLine={{ stroke: '#343447' }} tickLine={false} />
          <YAxis type="category" dataKey="label" width={75} tick={{ fill: '#b7b7c2', fontSize: 9 }} axisLine={false} tickLine={false} />
          <Tooltip content={<TrackTooltip />} cursor={{ fill: 'rgba(255,255,255,.03)' }} />
          <Bar dataKey="score" radius={[0, 5, 5, 0]} barSize={13}>{averages.map(entry => <Cell key={entry.fullLabel} fill={entry.color} />)}</Bar>
        </BarChart>}
      </ResponsiveContainer>
    </div>
    <small className="practice-analytics-note">Practice scores are simple writing cues and do not measure startup quality or investor interest.</small>
  </section>
}
