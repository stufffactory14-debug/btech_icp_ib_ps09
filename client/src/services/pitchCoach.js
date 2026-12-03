export const practiceTracks = [
  {
    id: 'opening',
    label: 'The opening',
    duration: 60,
    objective: 'Explain who you help, the problem you solve, and why the timing is right.',
    prompts: [
      'What customer problem made you start this company?',
      'Describe your company in one sentence without using industry jargon.',
      'Why is this the right moment for your solution?',
    ],
    signals: ['customer', 'problem', 'because', 'today', 'solution', 'market'],
    coaching: 'Lead with a specific customer and a concrete moment of pain. Save the product tour for later.',
  },
  {
    id: 'traction',
    label: 'Traction & proof',
    duration: 90,
    objective: 'Support your progress with a clear metric and a credible source.',
    prompts: [
      'Which metric best shows that customers want this?',
      'What did your last ten customers teach you?',
      'How do you know customers will renew or return?',
    ],
    signals: ['revenue', 'customer', 'month', 'growth', 'retention', 'cohort', 'pilot'],
    coaching: 'State the metric, the time period, and the source. Explain the denominator when you share a percentage.',
  },
  {
    id: 'unit-economics',
    label: 'Unit economics',
    duration: 90,
    objective: 'Show how a customer creates value and what it costs to serve them.',
    prompts: [
      'What does it cost to acquire one customer?',
      'How long does it take a customer to pay back acquisition cost?',
      'What happens to your gross margin as you grow?',
    ],
    signals: ['cac', 'margin', 'cost', 'payback', 'ltv', 'price', 'gross'],
    coaching: 'Use one example customer. Separate recurring revenue from one-time revenue and explain the cost assumptions.',
  },
  {
    id: 'competition',
    label: 'Competition',
    duration: 75,
    objective: 'Explain the alternative customers use now and your durable advantage.',
    prompts: [
      'Why will a customer choose you over the current alternative?',
      'What would stop a larger company from copying this?',
      'What do customers do when your product is unavailable?',
    ],
    signals: ['customer', 'alternative', 'switch', 'data', 'workflow', 'distribution', 'advantage'],
    coaching: 'Name the real alternative, including spreadsheets or doing nothing. Then show evidence of why switching is worthwhile.',
  },
  {
    id: 'ask',
    label: 'The ask',
    duration: 60,
    objective: 'Connect your raise to a practical milestone and a clear use of funds.',
    prompts: [
      'How much are you raising, and what milestone will it unlock?',
      'What will you spend the first six months of funding on?',
      'What changes if this raise takes longer than expected?',
    ],
    signals: ['raising', 'milestone', 'hire', 'runway', 'budget', 'revenue', 'months'],
    coaching: 'Tie the amount to a dated milestone. Name the largest spending categories and the proof you expect to produce.',
  },
]

export const practiceRubric = [
  { id: 'clarity', label: 'Clarity', description: 'A listener can repeat the main point.' },
  { id: 'evidence', label: 'Evidence', description: 'Numbers have context and a source.' },
  { id: 'specificity', label: 'Specificity', description: 'The answer uses concrete examples.' },
  { id: 'brevity', label: 'Brevity', description: 'The point arrives without a long detour.' },
]

const fillerPhrases = [
  'kind of',
  'sort of',
  'um',
  'basically',
  'actually',
  'you know',
  'obviously',
]

const countMatches = (text, terms) => {
  const normalized = text.toLowerCase()
  return terms.reduce((count, term) => count + (normalized.includes(term) ? 1 : 0), 0)
}

function scoreClarity(text, sentences) {
  const averageWords = text.trim().split(/\s+/).filter(Boolean).length / Math.max(sentences, 1)
  if (averageWords <= 18) return 9
  if (averageWords <= 28) return 7
  if (averageWords <= 40) return 5
  return 3
}

function scoreEvidence(text, track) {
  const hasNumber = /\d/.test(text)
  const signalCount = countMatches(text, track.signals)
  return Math.min(10, 3 + Number(hasNumber) * 3 + Math.min(signalCount, 4))
}

function scoreSpecificity(text) {
  const exampleLanguage = countMatches(text, ['for example', 'last month', 'pilot', 'customer', 'cohort', 'we saw'])
  const numberDetails = (text.match(/\d+(?:\.\d+)?%?|\$\s?\d+/g) || []).length
  return Math.min(10, 3 + Math.min(exampleLanguage, 3) + Math.min(numberDetails, 4))
}

function scoreBrevity(text, words) {
  const fillers = countMatches(text, fillerPhrases)
  const wordScore = words < 20 ? 5 : words <= 100 ? 9 : words <= 150 ? 7 : 4
  return Math.max(1, Math.min(10, wordScore - Math.min(fillers, 4)))
}

function makeFeedback(scores, track, words) {
  const suggestions = []
  if (scores.clarity < 7) suggestions.push('Start with the answer, then add one supporting detail.')
  if (scores.evidence < 7) suggestions.push('Include a number, time period, and where the number came from.')
  if (scores.specificity < 7) suggestions.push('Add one real customer example or a recent result.')
  if (scores.brevity < 7) suggestions.push('Trim the setup and remove repeated phrases.')
  if (!suggestions.length) suggestions.push('Strong answer. Practice delivering it at the same pace without reading.')
  return {
    headline: scores.evidence >= 7 ? 'Good evidence to build on' : 'Make the proof easier to follow',
    objective: track.objective,
    coaching: track.coaching,
    suggestions,
    wordCount: words,
  }
}

export function reviewAnswer(response, track) {
  const answer = String(response || '').trim()
  const words = answer ? answer.split(/\s+/).length : 0
  const sentences = Math.max(1, (answer.match(/[.!?]+/g) || []).length)
  const scores = {
    clarity: scoreClarity(answer, sentences),
    evidence: scoreEvidence(answer, track),
    specificity: scoreSpecificity(answer),
    brevity: scoreBrevity(answer, words),
  }
  const average = Object.values(scores).reduce((sum, score) => sum + score, 0) / practiceRubric.length
  const feedback = makeFeedback(scores, track, words)
  return {
    id: `practice-${Date.now()}`,
    trackId: track.id,
    trackLabel: track.label,
    prompt: track.prompts[0],
    answer,
    scores,
    overall: Math.round(average * 10) / 10,
    feedback,
    createdAt: new Date().toISOString(),
  }
}

export function formatPracticeDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Saved just now'
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date)
}

export function selectPrompt(track, promptIndex) {
  return track.prompts[promptIndex % track.prompts.length]
}
