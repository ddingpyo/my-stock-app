'use client'

import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Building2, CheckCircle2, Database, RefreshCw, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { StockQuote, StockSearchItem } from '@/lib/kis/types'
import { getMockQuote, getStockQuote } from '@/lib/kis/client'
import { compactWon, evEbitdaPrice, pegPrice, priceFromPer, srimPrice, upside, won } from '@/lib/valuation'

const popular: StockSearchItem[] = [
  { code: '005930', name: '삼성전자', market: '유가증권' },
  { code: '000660', name: 'SK하이닉스', market: '유가증권' },
  { code: '005380', name: '현대차', market: '유가증권' },
  { code: '035420', name: 'NAVER', market: '유가증권' },
]

function Metric({ label, value, source = 'KIS 자동 조회' }: { label: string; value: string; source?: string }) {
  return <div className="flex min-w-0 flex-col gap-1"><div className="flex items-center gap-2"><span className="text-sm text-muted-foreground">{label}</span><Badge variant="outline" className="hidden text-[10px] sm:inline-flex">{source}</Badge></div><strong className="truncate font-mono text-lg font-semibold tracking-tight">{value}</strong></div>
}

function NumberField({ label, value, onChange, suffix }: { label: string; value: number; onChange: (value: number) => void; suffix: string }) {
  return <label className="flex flex-col gap-2 text-sm font-medium"><span>{label}</span><div className="relative"><Input type="number" value={value || ''} onChange={(event) => onChange(Number(event.target.value))} className="pr-12 font-mono"/><span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">{suffix}</span></div></label>
}

function ModelHeading({ number, title, description, ready }: { number: string; title: string; description: string; ready: boolean }) {
  return <CardHeader className="border-b bg-muted/30"><div className="flex items-start justify-between gap-4"><div className="flex gap-3"><span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary font-mono text-xs font-bold text-primary-foreground">{number}</span><div><CardTitle className="text-lg">{title}</CardTitle><CardDescription className="mt-1 leading-relaxed">{description}</CardDescription></div></div><Badge variant={ready ? 'default' : 'secondary'}>{ready ? '계산 완료' : '입력 필요'}</Badge></div></CardHeader>
}

export function ValuationDashboard() {
  const [query, setQuery] = useState('')
  const [proxyUrl, setProxyUrl] = useState(process.env.NEXT_PUBLIC_PROXY_URL ?? '')
  const [quote, setQuote] = useState<StockQuote | null>(null)
  const [loading, setLoading] = useState(false)
  const [dataMode, setDataMode] = useState<'ready' | 'proxy' | 'mock'>('ready')
  const [statusDetail, setStatusDetail] = useState(process.env.NEXT_PUBLIC_PROXY_URL ? '프록시 서버 연동 완료 · 실시간 데이터 조회 대기 중' : '프록시 주소 입력 대기 중 · 조회 시 Mock 자동 적용')
  const [industryPer, setIndustryPer] = useState(13)
  const [historyPer, setHistoryPer] = useState(11)
  const [targetPer, setTargetPer] = useState(12)
  const [forwardEps, setForwardEps] = useState(0)
  const [growth, setGrowth] = useState(0)
  const [targetPeg, setTargetPeg] = useState(0.8)
  const [requiredReturn, setRequiredReturn] = useState(8.5)
  const [persistence, setPersistence] = useState(0.9)
  const [ebitda, setEbitda] = useState(0)
  const [netDebt, setNetDebt] = useState(0)
  const [evMultiple, setEvMultiple] = useState(7)
  const [cycle, setCycle] = useState('normal')

  useEffect(() => {
    const saved = window.localStorage.getItem('valuation-proxy-url')
    if (saved) setProxyUrl(saved)
  }, [])

  function updateProxyUrl(value: string) {
    setProxyUrl(value)
    window.localStorage.setItem('valuation-proxy-url', value)
    setDataMode('ready')
    setStatusDetail(value.trim() ? '프록시 서버 연동 완료 · 실시간 데이터 조회 대기 중' : '프록시 주소 입력 대기 중 · 조회 시 Mock 자동 적용')
  }

  const filtered = query ? popular.filter((item) => item.code.includes(query) || item.name.toLowerCase().includes(query.toLowerCase())) : popular
  const matches = filtered.length || !/^\d{6}$/.test(query) ? filtered : [{ code: query, name: query, market: '국내주식' }]

  async function loadStock(item: StockSearchItem) {
    setLoading(true)
    setQuery(`${item.name} · ${item.code}`)
    try {
      const data = await getStockQuote(proxyUrl, item.code, item.name)
      setQuote(data)
      setForwardEps(data.eps)
      setTargetPer(data.per || 12)
      setDataMode('proxy')
      setStatusDetail('프록시 서버 연동 완료 · 실시간 데이터 조회 완료')
    } catch {
      const data = getMockQuote(item.code, item.name)
      setQuote(data)
      setForwardEps(data.eps)
      setTargetPer(data.per || 12)
      setDataMode('mock')
      setStatusDetail('프록시 응답을 받을 수 없어 Mock 데이터를 표시 중입니다')
    } finally {
      setLoading(false)
    }
  }

  const calculations = useMemo(() => {
    if (!quote) return null
    const per = forwardEps > 0 ? priceFromPer(forwardEps, targetPer) : 0
    const peg = growth > 0 && forwardEps > 0 ? pegPrice(forwardEps, growth, targetPeg) : 0
    const srim = srimPrice(quote.bps, quote.roe, requiredReturn, persistence)
    const ev = ebitda > 0 ? evEbitdaPrice(ebitda, evMultiple, netDebt, quote.shares) : 0
    const active = [per, peg, srim, ev].filter(Boolean)
    const fair = active.length ? active.reduce((sum, value) => sum + value, 0) / active.length : 0
    return { per, peg, srim, floor: srimPrice(quote.bps, quote.roe, requiredReturn, 0), ev, fair, active: active.length }
  }, [quote, forwardEps, targetPer, growth, targetPeg, requiredReturn, persistence, ebitda, evMultiple, netDebt])

  const potential = quote && calculations ? upside(quote.price, calculations.fair) : 0
  const evaluation = potential > 15 ? '저평가 · 매수 검토' : potential < -10 ? '고평가' : '적정가 부근'

  return <main className="min-h-screen bg-background text-foreground">
    <header className="border-b bg-card"><div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Building2 aria-hidden="true"/></div><div><p className="text-lg font-bold tracking-tight">밸류마스터</p><p className="text-xs text-muted-foreground">주식 가치평가 통합 분석실</p></div></div><div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="size-2 rounded-full bg-chart-2"/><span>Cloudflare Workers 프록시 연동</span><Separator orientation="vertical" className="h-4"/><ShieldCheck className="size-4"/><span>조회 전용</span></div></div></header>

    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="flex flex-col gap-3"><p className="text-sm font-semibold text-primary">기업의 숫자를 가격으로 번역합니다</p><h1 className="max-w-3xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">네 가지 관점으로 교차 검증하는<br/>주식 적정가 분석</h1><p className="max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">한국투자증권의 현재 시세와 재무 지표에 직접 입력한 전망치를 결합해 단일 추정치의 편향을 줄입니다.</p></section>

      <Card><CardContent className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-end"><label className="flex flex-1 flex-col gap-2 text-sm font-medium"><span>Cloudflare Workers 프록시 주소</span><Input type="url" value={proxyUrl} onChange={(event) => updateProxyUrl(event.target.value)} placeholder="https://your-worker.workers.dev" aria-describedby="proxy-help"/></label><div className="flex min-h-10 items-center gap-3 rounded-md bg-muted px-4 py-2 text-sm"><span className={`size-2 shrink-0 rounded-full ${dataMode === 'mock' ? 'bg-chart-4' : 'bg-chart-2'}`} aria-hidden="true"/><div><p className="font-medium">{dataMode === 'mock' ? 'Mock 데이터 모드' : proxyUrl ? '프록시 서버 연동 완료' : '프록시 설정 대기'}</p><p id="proxy-help" className="text-xs text-muted-foreground">{statusDetail}</p></div></div></CardContent></Card>

      <Card className="overflow-visible"><CardContent className="p-4 sm:p-5"><div className="relative"><div className="flex gap-2"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.keyCode !== 229 && matches[0]) loadStock(matches[0]) }} placeholder="종목명 또는 6자리 종목코드를 입력하세요" className="h-11 pl-10"/></div><Button className="h-11" disabled={loading || !matches[0]} onClick={() => matches[0] && loadStock(matches[0])}>{loading ? <RefreshCw data-icon="inline-start" className="animate-spin"/> : <Search data-icon="inline-start"/>}조회</Button></div>{query && !quote && !loading && <div className="absolute inset-x-0 top-12 z-10 rounded-lg border bg-popover p-1 shadow-lg">{matches.length ? matches.map((item) => <button key={item.code} onClick={() => loadStock(item)} className="flex w-full items-center justify-between rounded-md px-3 py-3 text-left hover:bg-accent"><span className="font-medium">{item.name}</span><span className="font-mono text-xs text-muted-foreground">{item.code} · {item.market}</span></button>) : <p className="p-3 text-sm text-muted-foreground">일치하는 종목이 없습니다.</p>}</div>}</div><div className="mt-3 flex flex-wrap gap-2">{popular.map((item) => <Button key={item.code} variant="outline" size="sm" onClick={() => loadStock(item)}>{item.name}</Button>)}</div></CardContent></Card>

      {!quote && <Alert><Database/><AlertTitle>분석할 종목을 선택해 주세요</AlertTitle><AlertDescription>종목을 조회하면 프록시를 통해 실시간 데이터를 요청합니다. 연결 전이거나 응답에 실패하면 Mock 데이터로 분석 화면을 바로 확인할 수 있습니다.</AlertDescription></Alert>}

      {quote && calculations && <>
        <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]"><Card><CardHeader><div className="flex items-start justify-between gap-4"><div><div className="flex items-center gap-2"><CardTitle className="text-2xl">{quote.name}</CardTitle><Badge variant="outline">{quote.code}</Badge></div><CardDescription className="mt-2 flex items-center gap-2"><span>{new Date(quote.asOf).toLocaleString('ko-KR')} 기준</span><Badge variant={dataMode === 'mock' ? 'secondary' : 'outline'}>{dataMode === 'mock' ? 'Mock 데이터' : '프록시 실시간'}</Badge></CardDescription></div><Button variant="outline" size="icon" aria-label="시세 새로고침" onClick={() => loadStock({ code: quote.code, name: quote.name, market: '유가증권' })}><RefreshCw/></Button></div></CardHeader><CardContent><div className="mb-6 flex items-end gap-3"><strong className="font-mono text-4xl tracking-tight">{won.format(quote.price)}원</strong><span className={`flex items-center gap-1 pb-1 text-sm font-semibold ${quote.changeRate >= 0 ? 'text-chart-2' : 'text-destructive'}`}>{quote.changeRate >= 0 ? <ArrowUpRight className="size-4"/> : <ArrowDownRight className="size-4"/>}{quote.changeRate.toFixed(2)}%</span></div><div className="grid grid-cols-2 gap-5 sm:grid-cols-4"><Metric label="시가총액" value={`${compactWon.format(quote.marketCap)}원`} source={dataMode === 'mock' ? 'Mock 데이터' : '프록시 조회'}/><Metric label="EPS" value={`${won.format(quote.eps)}원`} source={dataMode === 'mock' ? 'Mock 데이터' : '프록시 조회'}/><Metric label="BPS" value={`${won.format(quote.bps)}원`} source={dataMode === 'mock' ? 'Mock 데이터' : '프록시 조회'}/><Metric label="ROE" value={`${quote.roe.toFixed(1)}%`} source={dataMode === 'mock' ? 'Mock 데이터' : '프록시 조회'}/></div></CardContent></Card>
        <Card className="bg-primary text-primary-foreground"><CardHeader><div className="flex items-center justify-between"><div><CardDescription className="text-primary-foreground/65">앙상블 적정주가</CardDescription><CardTitle className="mt-2 font-mono text-4xl">{won.format(calculations.fair)}원</CardTitle></div><Sparkles className="size-7 opacity-70"/></div></CardHeader><CardContent><div className="flex items-center justify-between"><Badge variant="secondary">{evaluation}</Badge><strong className="font-mono text-xl">{potential > 0 ? '+' : ''}{potential.toFixed(1)}%</strong></div><Separator className="my-5 opacity-20"/><p className="text-xs leading-relaxed text-primary-foreground/65">현재 입력이 완료된 {calculations.active}개 모델의 동일 가중 평균입니다. 투자 판단의 단독 근거로 사용하지 마세요.</p></CardContent></Card></section>

        <Card><CardHeader><div className="flex items-center justify-between"><div><CardTitle>통합 밸류에이션 밴드</CardTitle><CardDescription>안전지대 바닥가에서 활성 모델 최고값까지</CardDescription></div><Badge variant="secondary">교차 검증</Badge></div></CardHeader><CardContent><div className="relative mt-5 h-3 rounded-full bg-gradient-to-r from-chart-4 via-chart-1 to-chart-2"><span className="absolute -top-2 size-7 -translate-x-1/2 rounded-full border-4 border-card bg-foreground shadow" style={{ left: `${Math.min(96, Math.max(4, (quote.price / Math.max(quote.price, calculations.fair, calculations.ev, calculations.per, calculations.peg, calculations.srim)) * 100))}%` }}/></div><div className="mt-5 flex justify-between text-xs text-muted-foreground"><span>바닥가 {won.format(calculations.floor)}원</span><span>현재가 {won.format(quote.price)}원</span><span>적정가 {won.format(calculations.fair)}원</span></div></CardContent></Card>

        <section className="grid gap-5 xl:grid-cols-2">
          <Card><ModelHeading number="01" title="PER 교차 검증" description="업종과 과거 배수 사이에서 목표 배수를 조정합니다." ready={forwardEps > 0}/><CardContent className="flex flex-col gap-5 pt-6"><div className="grid grid-cols-3 gap-3"><Metric label="업종 평균" value={`${industryPer.toFixed(1)}배`} source="사용자 입력"/><Metric label="과거 평균" value={`${historyPer.toFixed(1)}배`} source="사용자 입력"/><Metric label="목표 PER" value={`${targetPer.toFixed(1)}배`} source="계산값"/></div><div className="relative h-12 rounded-md bg-muted"><div className="absolute inset-y-2 left-0 rounded bg-chart-1/60" style={{ width: `${Math.min(100, industryPer * 4)}%` }}/><div className="absolute inset-y-4 left-0 rounded bg-chart-3/55" style={{ width: `${Math.min(100, historyPer * 4)}%` }}/></div><Slider value={[targetPer]} onValueChange={(value) => setTargetPer(Array.isArray(value) ? value[0] : value)} min={3} max={25} step={0.5}/><div className="grid grid-cols-2 gap-3"><NumberField label="12개월 선행 EPS" value={forwardEps} onChange={setForwardEps} suffix="원"/><NumberField label="목표 PER" value={targetPer} onChange={setTargetPer} suffix="배"/></div><div className="rounded-lg bg-muted p-4"><p className="text-xs text-muted-foreground">12개월 선행 목표가</p><p className="mt-1 font-mono text-2xl font-bold">{forwardEps ? `${won.format(calculations.per)}원` : '입력 필요'}</p></div></CardContent></Card>

          <Card><ModelHeading number="02" title="PEG 성장 가치" description="성장률의 신뢰도를 제한해 과도한 기대를 걸러냅니다." ready={growth > 0}/><CardContent className="flex flex-col gap-5 pt-6"><Alert><AlertTriangle/><AlertTitle>경기순환 업종 가드레일</AlertTitle><AlertDescription>반도체 등 순환 업종은 피크 성장률 대신 정상화 성장률을 권장합니다.</AlertDescription></Alert><ToggleGroup value={growth ? ['custom'] : []}><ToggleGroupItem value="consensus">3년 전망</ToggleGroupItem><ToggleGroupItem value="history">과거 3년</ToggleGroupItem><ToggleGroupItem value="custom">직접 입력</ToggleGroupItem></ToggleGroup><div className="grid grid-cols-2 gap-3"><NumberField label="연평균 성장률" value={growth} onChange={setGrowth} suffix="%"/><NumberField label="목표 PEG" value={targetPeg} onChange={setTargetPeg} suffix="배"/></div><div className="grid grid-cols-4 gap-1">{[0.5,0.7,0.9,1.1].map((peg) => [10,20,30].map((rate) => <button key={`${peg}-${rate}`} onClick={() => { setTargetPeg(peg); setGrowth(rate) }} className="rounded-md bg-chart-1/20 p-2 text-center hover:bg-chart-1/40"><span className="block font-mono text-xs">{peg}배</span><span className="text-[10px] text-muted-foreground">{rate}%</span></button>))}</div><div className="rounded-lg bg-muted p-4"><p className="text-xs text-muted-foreground">PEG 적정주가 · 성장률 50% 상한</p><p className="mt-1 font-mono text-2xl font-bold">{growth ? `${won.format(calculations.peg)}원` : '성장률 입력 필요'}</p></div></CardContent></Card>

          <Card><ModelHeading number="03" title="미래 ROE S-RIM" description="주주자본의 초과이익 지속 가능성을 시나리오로 평가합니다." ready={quote.bps > 0}/><CardContent className="flex flex-col gap-5 pt-6"><ToggleGroup value={[String(persistence)]} onValueChange={(value) => value[0] && setPersistence(Number(value[0]))}><ToggleGroupItem value="1">지속형</ToggleGroupItem><ToggleGroupItem value="0.9">감쇄형</ToggleGroupItem><ToggleGroupItem value="0">소멸형</ToggleGroupItem></ToggleGroup><div className="grid grid-cols-3 gap-3">{[1,0.9,0].map((value) => <div key={value} className={`rounded-lg border p-3 ${persistence === value ? 'bg-accent' : ''}`}><p className="text-xs text-muted-foreground">{value === 1 ? '지속' : value === 0.9 ? '감쇄' : '안전지대'}</p><p className="mt-1 font-mono font-bold">{won.format(srimPrice(quote.bps, quote.roe, requiredReturn, value))}원</p></div>)}</div><NumberField label="BBB- 회사채 기반 요구수익률" value={requiredReturn} onChange={setRequiredReturn} suffix="%"/><Slider value={[requiredReturn]} onValueChange={(value) => setRequiredReturn(Array.isArray(value) ? value[0] : value)} min={4} max={15} step={0.1}/><div className="rounded-lg bg-muted p-4"><p className="text-xs text-muted-foreground">선택 시나리오 적정주가</p><p className="mt-1 font-mono text-2xl font-bold">{won.format(calculations.srim)}원</p></div></CardContent></Card>

          <Card><ModelHeading number="04" title="Forward EV/EBITDA" description="영업가치에서 순부채를 조정해 주주가치를 도출합니다." ready={ebitda > 0}/><CardContent className="flex flex-col gap-5 pt-6"><ToggleGroup value={[cycle]} onValueChange={(value) => value[0] && setCycle(value[0])}><ToggleGroupItem value="low">불황기</ToggleGroupItem><ToggleGroupItem value="normal">평년</ToggleGroupItem><ToggleGroupItem value="peak">초호황기</ToggleGroupItem></ToggleGroup><div className="grid grid-cols-3 gap-3"><NumberField label="선행 EBITDA" value={ebitda} onChange={setEbitda} suffix="억원"/><NumberField label="순부채" value={netDebt} onChange={setNetDebt} suffix="억원"/><NumberField label="목표 배수" value={evMultiple} onChange={setEvMultiple} suffix="배"/></div>{ebitda > 0 ? <div className="flex items-center gap-2 overflow-x-auto rounded-lg bg-muted p-4 text-xs"><span className="whitespace-nowrap">목표 EV<br/><strong className="font-mono">{compactWon.format(ebitda * evMultiple)}억원</strong></span><ArrowRight className="shrink-0"/><span className="whitespace-nowrap">순부채 조정<br/><strong className="font-mono">-{compactWon.format(netDebt)}억원</strong></span><ArrowRight className="shrink-0"/><span className="whitespace-nowrap">주당가치<br/><strong className="font-mono">{won.format(calculations.ev)}원</strong></span></div> : <Alert><CheckCircle2/><AlertTitle>전망치 입력 필요</AlertTitle><AlertDescription>선행 EBITDA와 순부채를 입력하면 폭포수 분석이 표시됩니다.</AlertDescription></Alert>}<Badge variant={netDebt <= 0 ? 'default' : ebitda && netDebt / ebitda > 3 ? 'destructive' : 'secondary'} className="w-fit">{netDebt <= 0 ? '순현금 · 재무 안정' : ebitda && netDebt / ebitda > 3 ? '부채 위험 점검' : '부채 수준 보통'}</Badge></CardContent></Card>
        </section>
      </>}
      <footer className="border-t py-5 text-xs leading-relaxed text-muted-foreground">본 서비스는 정보 제공을 위한 가치평가 보조 도구이며 투자 권유가 아닙니다. 전망치와 모델 가정에 따라 결과가 크게 달라질 수 있습니다.</footer>
    </div>
  </main>
}
