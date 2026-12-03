export function impliedValuation(amount, equityPct) {
  const investment = Number(amount)
  const equity = Number(equityPct)
  if (!Number.isFinite(investment) || investment < 0 || !Number.isFinite(equity) || equity <= 0 || equity > 100) return 0
  return investment / (equity / 100)
}

export function formatMoney(amount, options = {}) {
  const value = Number(amount)
  if (!Number.isFinite(value)) return '$0'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: options.maximumFractionDigits ?? 0,
  }).format(value)
}
