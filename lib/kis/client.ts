import 'server-only'
import type { KisEnvelope, StockQuote } from './types'

const baseUrl = process.env.KIS_BASE_URL ?? 'https://openapi.koreainvestment.com:9443'
let tokenCache: { value: string; expiresAt: number } | null = null

function credentials() {
  const appkey = process.env.KIS_APP_KEY
  const appsecret = process.env.KIS_APP_SECRET
  if (!appkey || !appsecret) throw new Error('한국투자증권 API 인증 정보가 설정되지 않았습니다.')
  return { appkey, appsecret }
}

async function accessToken() {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.value
  const { appkey, appsecret } = credentials()
  const response = await fetch(`${baseUrl}/oauth2/tokenP`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ grant_type: 'client_credentials', appkey, appsecret }),
    cache: 'no-store',
  })
  if (!response.ok) throw new Error('한국투자증권 인증에 실패했습니다.')
  const data = await response.json() as { access_token: string; expires_in?: number }
  tokenCache = { value: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 86_400) * 1000 }
  return tokenCache.value
}

async function kisGet<T>(path: string, trId: string, params: Record<string, string>) {
  const { appkey, appsecret } = credentials()
  const token = await accessToken()
  const url = new URL(path, baseUrl)
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value))
  const response = await fetch(url, {
    headers: { authorization: `Bearer ${token}`, appkey, appsecret, tr_id: trId, custtype: 'P' },
    cache: 'no-store',
  })
  const data = await response.json() as KisEnvelope<T>
  if (!response.ok || data.rt_cd !== '0') throw new Error(data.msg1 || '한국투자증권 데이터 조회에 실패했습니다.')
  return data.output
}

const number = (value: unknown) => Number(String(value ?? '0').replaceAll(',', '')) || 0

export async function getStockQuote(code: string, name = code): Promise<StockQuote> {
  const output = await kisGet<Record<string, string>>(
    '/uapi/domestic-stock/v1/quotations/inquire-price',
    'FHKST01010100',
    { fid_cond_mrkt_div_code: 'J', fid_input_iscd: code },
  )
  const price = number(output.stck_prpr)
  const shares = number(output.lstn_stcn)
  const bps = number(output.bps)
  const roe = number(output.pbr) > 0 && bps > 0 ? (number(output.eps) / bps) * 100 : 0
  return {
    code,
    name,
    price,
    change: number(output.prdy_vrss) * (output.prdy_vrss_sign === '5' ? -1 : 1),
    changeRate: number(output.prdy_ctrt) * (output.prdy_vrss_sign === '5' ? -1 : 1),
    marketCap: price * shares,
    eps: number(output.eps),
    bps,
    per: number(output.per),
    pbr: number(output.pbr),
    roe,
    shares,
    asOf: new Date().toISOString(),
  }
}
