'use client'

import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

const LOADING_MESSAGES = [
  '천간(天干)을 분석하는 중...',
  '지지(地支)의 기운을 읽는 중...',
  '오행(五行) 균형을 파악하는 중...',
  '팩폭 준비 중...',
]

type ReadingStatus = 'pending' | 'generating' | 'done' | 'error' | 'flagged'

export default function ResultPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const [status, setStatus] = useState<ReadingStatus>('pending')
  const [text, setText] = useState('')
  const [shareToken, setShareToken] = useState<string | null>(null)
  const [loadingMsg, setLoadingMsg] = useState(0)
  const [showShare, setShowShare] = useState(false)
  const streamStarted = useRef(false)

  // 로딩 메시지 순환
  useEffect(() => {
    if (status !== 'generating' && status !== 'pending') return
    const t = setInterval(() => setLoadingMsg((i) => (i + 1) % LOADING_MESSAGES.length), 2000)
    return () => clearInterval(t)
  }, [status])

  // 공유 버튼 딜레이 표시
  useEffect(() => {
    if (status !== 'done') return
    const t = setTimeout(() => setShowShare(true), 2500)
    return () => clearTimeout(t)
  }, [status])

  useEffect(() => {
    if (streamStarted.current) return
    streamStarted.current = true

    const run = async () => {
      const supabase = createClient()

      // 기존 결과가 있으면 바로 표시
      const { data: reading } = await supabase
        .from('readings')
        .select('status, result_text, share_token, paid_at')
        .eq('id', id)
        .single()

      if (!reading) {
        router.replace('/')
        return
      }

      if (!reading.paid_at) {
        router.replace(`/payment/${id}`)
        return
      }

      if (reading.status === 'done' && reading.result_text) {
        setText(reading.result_text)
        setShareToken(reading.share_token)
        setStatus('done')
        return
      }

      if (reading.status === 'error' || reading.status === 'flagged') {
        setStatus(reading.status)
        return
      }

      // 스트리밍 시작
      setStatus('generating')
      const res = await fetch('/api/reading/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reading_id: id }),
      })

      if (!res.ok) {
        const err = await res.json()
        if (res.status === 409) {
          // 이미 generating 중 — 폴링으로 완료 대기
          pollForResult(supabase)
          return
        }
        setStatus('error')
        console.error(err)
        return
      }

      // 텍스트 스트림 읽기
      const reader = res.body?.getReader()
      if (!reader) { setStatus('error'); return }

      const decoder = new TextDecoder()
      let full = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        full += chunk
        setText(full)
      }

      setStatus('done')

      // share_token은 after()가 저장 완료 후 DB에서 가져옴
      setTimeout(async () => {
        const { data } = await supabase
          .from('readings')
          .select('share_token')
          .eq('id', id)
          .single()
        setShareToken(data?.share_token ?? null)
      }, 1500)
    }

    run()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const pollForResult = async (supabase: ReturnType<typeof createClient>) => {
    const deadline = Date.now() + 120_000
    const poll = async () => {
      const { data } = await supabase
        .from('readings')
        .select('status, result_text, share_token')
        .eq('id', id)
        .single()

      if (data?.status === 'done' && data.result_text) {
        setText(data.result_text)
        setShareToken(data.share_token)
        setStatus('done')
        return
      }
      if (data?.status === 'error' || data?.status === 'flagged') {
        setStatus(data.status)
        return
      }
      if (Date.now() < deadline) setTimeout(poll, 2000)
    }
    poll()
  }

  const handleShare = async () => {
    const url = `${window.location.origin}/share/${shareToken}`
    try {
      await navigator.share({ title: '팩폭 사주', url })
    } catch {
      await navigator.clipboard.writeText(url)
      alert('링크가 복사됐습니다')
    }
  }

  if (status === 'error') {
    return (
      <main className="min-h-screen px-4 py-12 max-w-lg mx-auto flex flex-col items-center justify-center text-center">
        <p className="text-4xl mb-4">☯</p>
        <h1 className="text-xl font-bold mb-2">분석에 실패했습니다</h1>
        <p className="text-sm text-muted-foreground mb-6">
          운이 나빴던 것 같습니다. 다시 시도해주세요.
        </p>
        <button
          onClick={() => { streamStarted.current = false; setStatus('pending'); setText('') }}
          className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90"
        >
          다시 팩폭 받기
        </button>
      </main>
    )
  }

  if (status === 'flagged') {
    return (
      <main className="min-h-screen px-4 py-12 max-w-lg mx-auto flex flex-col items-center justify-center text-center">
        <p className="text-4xl mb-4">⚠</p>
        <h1 className="text-xl font-bold mb-2">분석을 완료할 수 없습니다</h1>
        <p className="text-sm text-muted-foreground">관리자에게 문의해주세요</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen px-4 py-12 max-w-lg mx-auto">
      <header className="mb-8">
        <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2">분석 결과</p>
        <h1 className="text-2xl font-bold">팩폭 리포트</h1>
      </header>

      {(status === 'pending' || status === 'generating') && text.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="text-3xl animate-spin">☯</div>
          <p className="text-sm text-muted-foreground">{LOADING_MESSAGES[loadingMsg]}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="border border-border rounded-lg p-6">
            {/* 첫 문장 하이라이트 */}
            {text && (() => {
              const sentences = text.split(/(?<=[.。!?！？])\s+/)
              const first = sentences[0] ?? ''
              const rest = sentences.slice(1).join(' ')
              return (
                <>
                  <p className="text-base font-semibold text-primary leading-relaxed mb-4">
                    {first}
                    {status === 'generating' && sentences.length <= 1 && (
                      <span className="inline-block w-0.5 h-4 bg-primary ml-0.5 animate-pulse" />
                    )}
                  </p>
                  {rest && (
                    <p className="text-sm leading-7 text-foreground/80 whitespace-pre-wrap">
                      {rest}
                      {status === 'generating' && (
                        <span className="inline-block w-0.5 h-4 bg-foreground/40 ml-0.5 animate-pulse" />
                      )}
                    </p>
                  )}
                </>
              )
            })()}
          </div>

          {status === 'done' && showShare && (
            <div className="flex flex-col gap-3">
              {shareToken && (
                <button
                  onClick={handleShare}
                  className="w-full py-4 bg-primary text-primary-foreground rounded-lg font-semibold text-base hover:opacity-90 transition-opacity"
                >
                  친구에게 공유하기 →
                </button>
              )}
              <a
                href="/saju"
                className="w-full py-3 border border-border rounded-lg text-sm font-medium text-center text-muted-foreground hover:border-ring transition-colors"
              >
                다른 사주 분석하기
              </a>
            </div>
          )}
        </div>
      )}
    </main>
  )
}
