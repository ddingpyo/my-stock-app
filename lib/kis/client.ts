import type { StockQuote } from './types'

const number = (value: unknown) => Number(String(value ?? '0').replaceAll(',', '')) || 0

function normalizeQuote(value: unknown, code: string, name: string): StockQuote {
  const envelope = value as { data?: unknown }
  const raw = (envelope?.data ?? value) as Partial<StockQuote> & Record<string, unknown>
  const price = number(raw.price ?? raw.stck_prpr)
  const shares = number(raw.shares ?? raw.lstn_stcn)
  const eps = number(raw.eps)
  const bps = number(raw.bps)
  return {
    code: String(raw.code ?? code), 
    name: String(raw.name ?? name), 
    price,
    change: number(raw.change ?? raw.prdy_vrss), 
    changeRate: number(raw.changeRate ?? raw.prdy_ctrt),
    marketCap: number(raw.marketCap) || price * shares, 
    eps, 
    bps,
    per: number(raw.per), 
    pbr: number(raw.pbr), 
    roe: number(raw.roe) || (bps ? (eps / bps) * 100 : 0),
    shares, 
    asOf: String(raw.asOf ?? new Date().toISOString()),
  }
}

// 4개 종목 하드코딩 제거: 어떤 종목코드든 입력받아 프록시 서버로 요청을 보냄
export async function getStockQuote(proxyUrl: string, code: string, name = code): Promise<StockQuote> {
  if (!proxyUrl.trim()) throw new Error('프록시 주소가 설정되지 않았습니다.')
  
  const cleanProxyUrl = proxyUrl.trim().replace(/\/$/, '')
  const url = new URL(`${cleanProxyUrl}/quote`)
  url.searchParams.set('code', code)
  url.searchParams.set('name', name)

  const response = await fetch(url.toString(), { 
    headers: { accept: 'application/json' }, 
    cache: 'no-store' 
  })
  
  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`프록시 연동 오류 (${response.status}): ${errText}`)
  }

  const json = await response.json()
  return normalizeQuote(json, code, name)
}

// 비상용 폴백 함수 (API 에러 시 앱이 깨지는 것을 방지)
export function getMockQuote(code: string, name = code): StockQuote {
  return {
    code,
    name,
    price: 0,
    change: 0,
    changeRate: 0,
    marketCap: 0,
    eps: 0,
    bps: 0,
    per: 0,
    pbr: 0,
    roe: 0,
    shares: 0,
    asOf: new Date().toISOString(),
  }
}