'use client'

import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

const KAKAOPAY_LINK = 'https://qr.kakaopay.com/FIXME' // 실제 카카오페이 링크로 교체

export default function PaymentPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [checking, setChecking] = useState(false)
  const [paid, setPaid] = useState(false)

  useEffect(() => {
    // 이미 결제된 리딩이면 바로 result로 이동
    const supabase = createClient()
    supabase
      .from('readings')
      .select('paid_at, status')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        if (data?.paid_at) {
          router.replace(`/result/${id}`)
        }
      })
  }, [id, router])

  // 결제 완료 확인 폴링 (최대 60초)
  const handleCheckPayment = async () => {
    setChecking(true)
    const supabase = createClient()
    const deadline = Date.now() + 60_000

    const poll = async () => {
      const { data } = await supabase
        .from('readings')
        .select('paid_at')
        .eq('id', id)
        .single()

      if (data?.paid_at) {
        setPaid(true)
        setTimeout(() => router.push(`/result/${id}`), 1000)
        return
      }

      if (Date.now() < deadline) {
        setTimeout(poll, 3000)
      } else {
        setChecking(false)
      }
    }

    poll()
  }

  return (
    <main className="min-h-screen px-4 py-12 max-w-lg mx-auto flex flex-col">
      <header className="mb-10">
        <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2">결제</p>
        <h1 className="text-2xl font-bold">팩폭 한 번에 990원</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          카카오페이로 결제하고 돌아오세요
        </p>
      </header>

      <div className="border border-border rounded-lg p-6 mb-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-sm text-muted-foreground">팩폭 사주 분석 1회</span>
          <span className="font-bold">990원</span>
        </div>
        <div className="border-t border-border pt-4 flex justify-between items-center">
          <span className="text-sm font-medium">합계</span>
          <span className="text-lg font-bold text-primary">990원</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <a
          href={KAKAOPAY_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-4 bg-[#FEE500] text-[#191919] rounded-lg font-semibold text-base text-center hover:opacity-90 transition-opacity"
        >
          카카오페이로 결제하기
        </a>

        {!paid ? (
          <button
            onClick={handleCheckPayment}
            disabled={checking}
            className="w-full py-4 border border-border rounded-lg font-semibold text-base hover:border-ring transition-colors disabled:opacity-50"
          >
            {checking ? '확인 중...' : '결제 완료했어요'}
          </button>
        ) : (
          <p className="text-center text-sm text-primary">결제 확인됐습니다. 이동 중...</p>
        )}
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        결제 후 확인이 안 되면 잠시 후 다시 눌러주세요
      </p>
    </main>
  )
}
