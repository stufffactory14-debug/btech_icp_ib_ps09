const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const growthScenarios = [
  { id: 'conservative', label: 'Conservative', multiplier: .65, color: '#818cf8', description: 'Slower growth and a tighter hiring plan.' },
  { id: 'base', label: 'Base case', multiplier: 1, color: '#f59e0b', description: 'Current plan based on the inputs below.' },
  { id: 'stretch', label: 'Stretch', multiplier: 1.35, color: '#10b981', description: 'Faster growth with stronger customer conversion.' },
]

const safeNumber = (value, fallback = 0) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function clampPercent(value, minimum = 0, maximum = 100) {
  return Math.min(maximum, Math.max(minimum, safeNumber(value)))
}

export function getAnnualizedRevenue(monthlyRevenue) {
  return Math.max(0, safeNumber(monthlyRevenue)) * 12
}

export function getMonthlyNetBurn(monthlyBurn, monthlyRevenue) {
  return Math.max(0, safeNumber(monthlyBurn) - safeNumber(monthlyRevenue))
}

export function getRunwayMonths(cashOnHand, monthlyBurn, monthlyRevenue) {
  const netBurn = getMonthlyNetBurn(monthlyBurn, monthlyRevenue)
  if (netBurn <= 0) return Infinity
  return Math.max(0, safeNumber(cashOnHand) / netBurn)
}

export function getLtvCacRatio(ltv, cac) {
  const acquisitionCost = safeNumber(cac)
  if (acquisitionCost <= 0) return null
  return safeNumber(ltv) / acquisitionCost
}

export function getGrossProfit(revenue, grossMarginPct) {
  return Math.max(0, safeNumber(revenue)) * clampPercent(grossMarginPct) / 100
}

export function getBreakEvenRevenue(monthlyBurn, grossMarginPct) {
  const margin = clampPercent(grossMarginPct) / 100
  if (margin <= 0) return Infinity
  return Math.max(0, safeNumber(monthlyBurn)) / margin
}

export function buildRevenueProjection({ monthlyRevenue, monthlyGrowth, months = 12, scenario = 'base', seasonality = 0 }) {
  const start = Math.max(0, safeNumber(monthlyRevenue))
  const baseGrowth = clampPercent(monthlyGrowth, -90, 100) / 100
  const selectedScenario = growthScenarios.find(item => item.id === scenario) || growthScenarios[1]
  const growth = Math.max(-.9, Math.min(1, baseGrowth * selectedScenario.multiplier))
  const length = Math.max(1, Math.min(36, Math.floor(safeNumber(months, 12))))
  const seasonalEffect = clampPercent(seasonality, 0, 30) / 100
  const now = new Date()
  const projection = [{ month: 'Now', monthIndex: 0, revenue: start, annualized: start * 12 }]
  let current = start
  for (let index = 1; index <= length; index += 1) {
    const seasonal = seasonalEffect ? 1 + Math.sin((index / 12) * Math.PI * 2) * seasonalEffect : 1
    current = Math.max(0, current * (1 + growth) * seasonal)
    const date = new Date(now.getFullYear(), now.getMonth() + index, 1)
    projection.push({
      month: MONTHS[date.getMonth()],
      monthIndex: index,
      revenue: Math.round(current),
      annualized: Math.round(current * 12),
    })
  }
  return projection
}

export function summarizeFinancials(metrics, scenario = 'base') {
  const monthlyRevenue = Math.max(0, safeNumber(metrics.monthlyRevenue))
  const monthlyBurn = Math.max(0, safeNumber(metrics.burn))
  const grossMargin = clampPercent(metrics.grossMargin)
  const revenueProjection = buildRevenueProjection({
    monthlyRevenue,
    monthlyGrowth: metrics.monthlyGrowth,
    months: 12,
    scenario,
  })
  const yearEndRevenue = revenueProjection.at(-1)?.revenue || monthlyRevenue
  return {
    annualizedRevenue: getAnnualizedRevenue(monthlyRevenue),
    monthlyNetBurn: getMonthlyNetBurn(monthlyBurn, monthlyRevenue),
    grossProfit: getGrossProfit(monthlyRevenue, grossMargin),
    breakEvenRevenue: getBreakEvenRevenue(monthlyBurn, grossMargin),
    projectedRevenue: yearEndRevenue,
    projectedAnnualRevenue: yearEndRevenue * 12,
    revenueProjection,
  }
}

export function createHiringPlan({ budget, salary, monthlyRevenue, monthlyGrowth, months = 12 }) {
  const availableBudget = Math.max(0, safeNumber(budget))
  const monthlySalary = Math.max(0, safeNumber(salary))
  const teamSize = monthlySalary ? Math.floor(availableBudget / (monthlySalary * 12)) : 0
  const projection = buildRevenueProjection({ monthlyRevenue, monthlyGrowth, months })
  return projection.map((point, index) => ({
    ...point,
    hires: Math.min(teamSize, Math.floor(index / 3)),
    payroll: Math.min(teamSize, Math.floor(index / 3)) * monthlySalary,
    remainingBudget: Math.max(0, availableBudget - Math.min(teamSize, Math.floor(index / 3)) * monthlySalary * index),
  }))
}

export function calculateDilution(currentEquity, newEquity) {
  const current = clampPercent(currentEquity)
  const offered = clampPercent(newEquity)
  const retained = current * (1 - offered / 100)
  return {
    founderRetained: Math.round(retained * 100) / 100,
    newInvestor: offered,
    otherShareholders: Math.round((100 - current) * (1 - offered / 100) * 100) / 100,
  }
}

export function makeFinancialCsv(metrics, scenario = 'base') {
  const projection = summarizeFinancials(metrics, scenario).revenueProjection
  const rows = [
    ['Month', 'Projected monthly revenue', 'Annualized revenue'],
    ...projection.map(point => [point.month, point.revenue, point.annualized]),
  ]
  return rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n')
}
