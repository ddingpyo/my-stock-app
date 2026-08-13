import { NextRequest, NextResponse } from 'next/server'
import { getStockQuote } from '@/lib/kis/client'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')?.trim() ?? ''
  const name = request.nextUrl.searchParams.get('name')?.trim() || code
  if (!/^\d{6}$/.test(code)) return NextResponse.json({ message: '올바른 6자리 종목코드를 입력해 주세요.' }, { status: 400 })
  try {
    return NextResponse.json({ data: await getStockQuote(code, name) })
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : '시세 조회 중 오류가 발생했습니다.' }, { status: 502 })
  }
}
