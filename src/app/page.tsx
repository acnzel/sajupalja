'use client'

import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

const EXAMPLES = [
  {
    label: '1993년생 여성 · 연애운',
    preview: '솔직히 말씀드리면 — 일주(日柱)가 임자(壬子)인 당신, 감정 표현이 너무 늦습니다. 상대방이 먼저 지쳐서 떠날 때까지 아무것도 하지 않는 패턴이 반복됩니다.',
  },
  {
    label: '1988년생 남성 · 직장운',
    preview: '현실적으로는 — 경금(庚金) 일간에 관성(官星) 과다. 조직 생활은 잘 맞지만 상사와 매번 부딪힙니다. 능력은 있는데 인정받지 못하는 이유가 여기 있습니다.',
  },
  {
    label: '2001년생 여성 · 올해 운세',
    preview: '팩트로 말하면 — 올해 편재(偏財) 대운 진입. 돈이 들어오는 시기 맞습니다. 단, 충동적 지출이 문제입니다. 벌어도 남는 게 없는 한 해가 될 수 있습니다.',
  },
]

function HomeContent() {
  const [user, setUser] = useState<{ id: string } | null>(null)
  const [exampleIdx, setExampleIdx] = useState(0)
  const searchParams = useSearchParams()
  const loginRequired = searchParams.get('login') === 'required'

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setExampleIdx((i) => (i + 1) % EXAMPLES.length)
    }, 4000)
    return () => clearInterval(timer)
  }, [])

  const handleGoogleLogin = async () => {
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/saju`,
      },
    })
  }

  const example = EXAMPLES[exampleIdx]

  return (
    <main className="flex flex-col min-h-screen px-4 py-12 max-w-lg mx-auto">
      {loginRequired && (
        <div className="mb-6 px-4 py-3 bg-primary/10 border border-primary/30 rounded-lg text-sm text-primary text-center">
          로그인 후 이용할 수 있습니다
        </div>
      )}
      <header className="mb-16 text-center">
        <div className="text-4xl mb-3">☯</div>
        <h1 className="text-3xl font-bold tracking-tight">팩폭 사주</h1>
        <p className="mt-2 text-muted-foreground text-sm">사탕발림 없이. 팩트만.</p>
      </header>

      <section className="mb-12">
        <p className="text-xs text-muted-foreground uppercase tracking-widest mb-3">예시</p>
        <div className="border border-border rounded-lg p-5 min-h-[120px]">
          <p className="text-xs text-primary font-mono mb-2">{example.label}</p>
          <p className="text-sm leading-relaxed text-foreground/80">{example.preview}</p>
        </div>
        <div className="flex gap-1.5 mt-3 justify-center">
          {EXAMPLES.map((_, i) => (
            <button
              key={i}
              onClick={() => setExampleIdx(i)}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                i === exampleIdx ? 'bg-primary' : 'bg-border'
              }`}
            />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        {user ? (
          <Link
            href="/saju"
            className="w-full py-4 bg-primary text-primary-foreground rounded-lg font-semibold text-center text-base hover:opacity-90 transition-opacity"
          >
            내 사주 분석하기 →
          </Link>
        ) : (
          <button
            onClick={handleGoogleLogin}
            className="w-full py-4 bg-primary text-primary-foreground rounded-lg font-semibold text-base hover:opacity-90 transition-opacity"
          >
            Google로 시작하기
          </button>
        )}
        <p className="text-center text-xs text-muted-foreground">
          1회 분석 990원 · 카카오페이 결제
        </p>
      </section>

      <footer className="mt-auto pt-16 text-center text-xs text-muted-foreground">
        <p>팩폭 사주는 오락 목적입니다.</p>
      </footer>
    </main>
  )
}

export default function Home() {
  return (
    <Suspense>
      <HomeContent />
    </Suspense>
  )
}
