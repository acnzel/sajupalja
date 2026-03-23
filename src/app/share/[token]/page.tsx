import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'

interface Props {
  params: Promise<{ token: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params
  const supabase = await createClient()

  const { data } = await supabase
    .from('readings')
    .select('saju_profiles(name)')
    .eq('share_token', token)
    .eq('status', 'done')
    .single()

  const profile = data?.saju_profiles as unknown as { name: string } | null
  const name = profile?.name ?? '누군가'

  return {
    title: `${name}의 팩폭 사주`,
    description: `${name}의 사주를 팩트로 분석했습니다. 나도 확인해보세요.`,
    openGraph: {
      title: `${name}의 팩폭 사주`,
      description: `${name}의 사주를 팩트로 분석했습니다. 나도 확인해보세요.`,
    },
  }
}

export default async function SharePage({ params }: Props) {
  const { token } = await params
  const supabase = await createClient()

  const { data: reading } = await supabase
    .from('readings')
    .select('result_text, reading_type, created_at, saju_profiles(name, gender)')
    .eq('share_token', token)
    .eq('status', 'done')
    .single()

  if (!reading?.result_text) notFound()

  const profile = reading.saju_profiles as unknown as { name: string; gender: string } | null
  const name = profile?.name ?? '익명'

  // 결과 첫 문장만 미리보기
  const preview = reading.result_text.split(/(?<=[.。!?！？])\s+/)[0] ?? reading.result_text

  return (
    <main className="min-h-screen px-4 py-12 max-w-lg mx-auto flex flex-col">
      <header className="mb-8 text-center">
        <div className="text-3xl mb-3">☯</div>
        <h1 className="text-xl font-bold">{name}의 팩폭 사주</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {new Date(reading.created_at as string).toLocaleDateString('ko-KR')} 분석
        </p>
      </header>

      <div className="border border-border rounded-lg p-6 mb-8">
        <p className="text-sm font-semibold text-primary leading-relaxed mb-3">{preview}</p>
        <p className="text-xs text-muted-foreground">— 전체 내용은 직접 분석받아야 볼 수 있습니다</p>
      </div>

      <div className="flex flex-col gap-3 mt-auto">
        <Link
          href="/"
          className="w-full py-4 bg-primary text-primary-foreground rounded-lg font-semibold text-base text-center hover:opacity-90 transition-opacity"
        >
          나도 팩폭 받기 →
        </Link>
        <p className="text-center text-xs text-muted-foreground">1회 990원 · 카카오페이</p>
      </div>
    </main>
  )
}
