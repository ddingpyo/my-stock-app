export const won = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 0 })
export const compactWon = new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 1 })

export function priceFromPer(eps: number, per: number) {
  return Math.max(0, eps * per)
}

export function pegPrice(eps: number, growth: number, peg: number) {
  return Math.max(0, eps * Math.min(50, growth) * peg)
}

export function srimPrice(bps: number, roe: number, requiredReturn: number, persistence: number) {
  if (requiredReturn <= 0) return 0
  const excess = bps * ((roe - requiredReturn) / 100)
  const spreadValue = persistence === 0 ? 0 : excess / ((requiredReturn / 100) + (1 - persistence))
  return Math.max(0, bps + spreadValue)
}

export function evEbitdaPrice(ebitda: number, multiple: number, netDebt: number, shares: number) {
  if (!shares) return 0
  return Math.max(0, (ebitda * multiple - netDebt) / shares)
}

export function upside(price: number, target: number) {
  return price ? ((target / price) - 1) * 100 : 0
}
