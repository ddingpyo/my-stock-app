import { NextRequest, NextResponse } from 'next/server'
import type { StockSearchItem } from '@/lib/kis/types'

const stocks: StockSearchItem[] = [
  { code: '005930', name: '삼성전자', market: '유가증권' },
  { code: '000660', name: 'SK하이닉스', market: '유가증권' },
  { code: '373220', name: 'LG에너지솔루션', market: '유가증권' },
  { code: '207940', name: '삼성바이오로직스', market: '유가증권' },
  { code: '005380', name: '현대차', market: '유가증권' },
  { code: '035420', name: 'NAVER', market: '유가증권' },
  { code: '035720', name: '카카오', market: '유가증권' },
  { code: '068270', name: '셀트리온', market: '유가증권' },
]

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim().toLowerCase() ?? ''
  if (!query) return NextResponse.json({ items: stocks.slice(0, 5) })
  return NextResponse.json({ items: stocks.filter((stock) => stock.code.includes(query) || stock.name.toLowerCase().includes(query)).slice(0, 6) })
}
