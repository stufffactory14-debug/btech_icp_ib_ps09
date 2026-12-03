import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from 'recharts'

export default function ScoreRadar({ data }) {
  return <div className="radar-wrap" role="img" aria-label="Per shark score radar chart">
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="#3a3a4d" />
        <PolarAngleAxis dataKey="shark" tick={{ fill: '#b7b7c2', fontSize: 12 }} />
        <Radar dataKey="value" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.24} strokeWidth={2} />
      </RadarChart>
    </ResponsiveContainer>
  </div>
}
