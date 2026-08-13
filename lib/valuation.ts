export const won = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 0 });
export const compactWon = new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 1 });

export function priceFromPer(eps: number, per: number): number {
  return Math.max(0, eps * per);
}

export function pegPrice(eps: number, growth: number, peg: number): number {
  // 성장률이 0 이하인 경우 평가 불능 또는 0 방지
  if (growth <= 0) return 0;
  const targetPer = Math.min(50, growth) * peg;
  return Math.max(0, eps * targetPer);
}

export function srimPrice(bps: number, roe: number, requiredReturn: number, persistence: number): number {
  if (requiredReturn <= 0) return 0;
  
  // roe, requiredReturn 모두 % 단위 (예: 12.5, 8.2) 기준
  const excess = bps * ((roe - requiredReturn) / 100);
  
  // 연산 우선순위를 위해 분모 전체를 괄호로 정확히 명시
  const spreadValue = persistence === 0 ? 0 : excess / ((requiredReturn / 100) + (1 - persistence));
  
  return Math.max(0, bps + spreadValue);
}

export function evEbitdaPrice(ebitda: number, multiple: number, netDebt: number, shares: number): number {
  if (!shares || shares <= 0) return 0;
  
  // ebitda와 netDebt가 '원' 단위로 전달된다고 가정
  // (만약 '억 원' 단위라면 (ebitda * multiple - netDebt) * 100_000_000 / shares 사용)
  const targetMarketCap = ebitda * multiple - netDebt;
  return Math.max(0, targetMarketCap / shares);
}

export function upside(price: number, target: number): number {
  return price > 0 ? ((target / price) - 1) * 100 : 0;
}