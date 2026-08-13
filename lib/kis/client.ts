import type { StockQuote } from './types'

const mockQuotes: Record<string, Omit<StockQuote, 'asOf'>> = {
  '005930': { code: '005930', name: '삼성전자', price: 72400, change: 900, changeRate: 1.26, marketCap: 432213000000000, eps: 5234, bps: 57822, per: 13.83, pbr: 1.25, roe: 9.05, shares: 5969782550 },
  '000660': { code: '000660', name: 'SK하이닉스', price: 186500, change: -2500, changeRate: -1.32, marketCap: 135772000000000, eps: 18650, bps: 112400, per: 10, pbr: 1.66, roe: 16.59, shares: 728002365 },
  '005380': { code: '005380', name: '현대차', price: 243500, change: 3500, changeRate: 1.46, marketCap: 50994000000000, eps: 43520, bps: 351800, per: 5.6, pbr: 0.69, roe: 12.37, shares: 209345619 },
  '035420': { code: '035420', name: 'NAVER', price: 214000, change: 1000, changeRate: 0.47, marketCap: 34752000000000, eps: 8630, bps: 167400, per: 24.8, pbr: 1.28, roe: 5.16, shares: 162393395 },
}

const number = (value: unknown) => Number(String(value ?? '0').replaceAll(',', '')) || 0

function normalizeQuote(value: unknown, code: string, name: string): StockQuote {
  const envelope = value as { data?: unknown }
  const raw = (envelope?.data ?? value) as Partial<StockQuote> & Record<string, unknown>
  const price = number(raw.price ?? raw.stck_prpr)
  const shares = number(raw.shares ?? raw.lstn_stcn)
  const eps = number(raw.eps)
  const bps = number(raw.bps)
  return {
    code: String(raw.code ?? code), name: String(raw.name ?? name), price,
    change: number(raw.change ?? raw.prdy_vrss), changeRate: number(raw.changeRate ?? raw.prdy_ctrt),
    marketCap: number(raw.marketCap) || price * shares, eps, bps,
    per: number(raw.per), pbr: number(raw.pbr), roe: number(raw.roe) || (bps ? eps / bps * 100 : 0),
    shares, asOf: String(raw.asOf ?? new Date().toISOString()),
  }
}

export function getMockQuote(code: string, name = code): StockQuote {
  const sample = mockQuotes[code] ?? { ...mockQuotes['005930'], code, name }
  return { ...sample, name: sample.name || name, asOf: new Date().toISOString() }
}

export async function getStockQuote(proxyUrl: string, code: string, name = code): Promise<StockQuote> {
  if (!proxyUrl.trim()) throw new Error('프록시 주소가 설정되지 않았습니다.')
  const url = new URL('/quote', proxyUrl.trim().replace(/\/$/, ''))
  url.searchParams.set('code', code)
  url.searchParams.set('name', name)
  const response = await fetch(url, { headers: { accept: 'application/json' }, cache: 'no-store' })
  if (!response.ok) throw new Error(`프록시 응답 오류 (${response.status})`)
  return normalizeQuote(await response.json(), code, name)
}
