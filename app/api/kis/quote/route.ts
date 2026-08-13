import { NextRequest, NextResponse } from 'next/server'
import { getMockQuote, getStockQuote } from '@/lib/kis/client'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')?.trim() ?? ''
  const name = request.nextUrl.searchParams.get('name')?.trim() || code
  const proxyUrl = process.env.NEXT_PUBLIC_PROXY_URL ?? ''

  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json({ message: '올바른 6자리 종목코드를 입력해 주세요.' }, { status: 400 })
  }

  try {
    return NextResponse.json({ data: await getStockQuote(proxyUrl, code, name), source: 'proxy' })
  } catch {
    return NextResponse.json({ data: getMockQuote(code, name), source: 'mock' })
  }
}
