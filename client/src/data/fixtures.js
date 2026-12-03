export const sharks = [
  { id: 'nova', name: 'Nova Chen', role: 'Growth Strategist', sector: 'SaaS', initials: 'NC', budget: 420000, tone: 'Precise', out: false },
  { id: 'marcus', name: 'Marcus Vale', role: 'Consumer Investor', sector: 'Consumer', initials: 'MV', budget: 300000, tone: 'Direct', out: false },
  { id: 'amara', name: 'Amara Okafor', role: 'Impact Capital', sector: 'Climate', initials: 'AO', budget: 500000, tone: 'Empathetic', out: false },
  { id: 'rheo', name: 'Rheo Singh', role: 'Deep Tech Operator', sector: 'Deep Tech', initials: 'RS', budget: 350000, tone: 'Analytical', out: true },
  { id: 'lena', name: 'Lena Petrova', role: 'Fintech Builder', sector: 'Fintech', initials: 'LP', budget: 450000, tone: 'Bold', out: false },
]

export const events = [
  { id: '1', name: 'Quarterfinal Showcase', date: 'DEC 12', time: '7:30 PM', code: 'Q4K-28', pitches: 6 },
  { id: '2', name: 'Climate Tech Battle', date: 'DEC 18', time: '5:00 PM', code: 'GREEN8', pitches: 5 },
  { id: '3', name: 'Founder Spotlight', date: 'JAN 04', time: '8:00 PM', code: 'SPOT24', pitches: 4 },
]

export const startups = [
  { id: 's1', name: 'NeuroFlow AI', sector: 'HealthTech', stage: 'Seed', revenue: 85000, askAmount: 300000, equityPct: 8, status: 'PITCH_READY' },
  { id: 's2', name: 'ReCircle', sector: 'Climate', stage: 'Pre-seed', revenue: 32000, askAmount: 180000, equityPct: 12, status: 'DRAFT' },
  { id: 's3', name: 'Ledgerly', sector: 'Fintech', stage: 'Seed', revenue: 120000, askAmount: 500000, equityPct: 10, status: 'PITCH_READY' },
]

export const transcript = [
  { sharkId: 'nova', name: 'Nova Chen', text: 'Tell us what makes retention defensible once the pilot period ends.' },
  { sharkId: 'marcus', name: 'Marcus Vale', text: 'Your growth is strong. What is the gross margin at your current scale?' },
  { sharkId: 'amara', name: 'Amara Okafor', text: 'I would like to understand the founder concentration risk in your data pipeline.' },
]

export const offers = [
  { id: 'o1', sharkId: 'nova', sharkName: 'Nova Chen', amount: 250000, equityPct: 12, type: 'EQUITY', status: 'OPEN' },
  { id: 'o2', sharkId: 'amara', sharkName: 'Amara Okafor', amount: 300000, equityPct: 10, type: 'MIXED', status: 'OPEN' },
]

export const scorecard = {
  outcome: 'DEAL',
  summary: 'A $300K mixed offer was accepted for 10% equity.',
  scores: [
    { shark: 'Nova', value: 8.4 },
    { shark: 'Marcus', value: 7.1 },
    { shark: 'Amara', value: 9.2 },
    { shark: 'Rheo', value: 6.8 },
    { shark: 'Lena', value: 7.9 },
  ],
  feedback: [
    { name: 'Nova Chen', score: 84, text: 'Strong retention story and a disciplined use of funds.' },
    { name: 'Amara Okafor', text: 'Credible impact measurement, but investor concentration needs a plan.' },
  ],
  improvements: ['Strengthen customer concentration disclosure', 'Publish a 12-month hiring plan', 'Document gross margin sensitivity'],
  offers: [
    { label: 'Nova equity', amount: 250000, equityPct: 12, time: '10:42' },
    { label: 'Amara mixed', amount: 300000, equityPct: 10, time: '11:03' },
  ],
}
