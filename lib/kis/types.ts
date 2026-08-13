export type StockQuote = {
  code: string
  name: string
  price: number
  change: number
  changeRate: number
  marketCap: number
  eps: number
  bps: number
  per: number
  pbr: number
  roe: number
  shares: number
  asOf: string
}

export type KisEnvelope<T> = {
  rt_cd: string
  msg_cd: string
  msg1: string
  output: T
}

export type StockSearchItem = {
  code: string
  name: string
  market: string
}
