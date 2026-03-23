'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const HOURS = [
  { value: null, label: '모름' },
  { value: 23, label: '자시 (23-01시)' },
  { value: 1, label: '축시 (01-03시)' },
  { value: 3, label: '인시 (03-05시)' },
  { value: 5, label: '묘시 (05-07시)' },
  { value: 7, label: '진시 (07-09시)' },
  { value: 9, label: '사시 (09-11시)' },
  { value: 11, label: '오시 (11-13시)' },
  { value: 13, label: '미시 (13-15시)' },
  { value: 15, label: '신시 (15-17시)' },
  { value: 17, label: '유시 (17-19시)' },
  { value: 19, label: '술시 (19-21시)' },
  { value: 21, label: '해시 (21-23시)' },
]

export default function SajuPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    name: '',
    birth_year: '',
    birth_month: '',
    birth_day: '',
    birth_hour: null as number | null,
    gender: '' as 'male' | 'female' | '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!form.name || !form.birth_year || !form.birth_month || !form.birth_day || !form.gender) {
      setError('모든 항목을 입력해주세요')
      return
    }

    const birth_date = `${form.birth_year}-${form.birth_month.padStart(2, '0')}-${form.birth_day.padStart(2, '0')}`

    setLoading(true)
    try {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/?login=required')
        return
      }

      // 사주 계산 + 프로필 저장
      const res = await fetch('/api/saju', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          birth_date,
          birth_hour: form.birth_hour,
          gender: form.gender,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? '오류가 발생했습니다')
        return
      }

      const { saju_profile } = await res.json()

      // 결제 대기 리딩 생성
      const { data: reading, error: readingError } = await supabase
        .from('readings')
        .insert({
          user_id: session.user.id,
          saju_profile_id: saju_profile.id,
          reading_type: 'love',
        })
        .select('id')
        .single()

      if (readingError || !reading) {
        setError('리딩 생성 실패')
        return
      }

      router.push(`/payment/${reading.id}`)
    } catch {
      setError('서버 오류가 발생했습니다')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen px-4 py-12 max-w-lg mx-auto">
      <header className="mb-10">
        <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2">사주 입력</p>
        <h1 className="text-2xl font-bold">당신의 정보를 알려주세요</h1>
        <p className="mt-1 text-sm text-muted-foreground">정확할수록 더 날카로운 팩폭이 가능합니다</p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* 이름 */}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">이름</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="홍길동"
            maxLength={47}
            className="w-full bg-input border border-border rounded-lg px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* 생년월일 */}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">생년월일 (양력)</label>
          <div className="flex gap-2">
            <input
              type="number"
              value={form.birth_year}
              onChange={(e) => setForm({ ...form, birth_year: e.target.value })}
              placeholder="1990"
              min={1900}
              max={2099}
              className="w-24 bg-input border border-border rounded-lg px-3 py-3 text-base text-center focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <span className="self-center text-muted-foreground">년</span>
            <input
              type="number"
              value={form.birth_month}
              onChange={(e) => setForm({ ...form, birth_month: e.target.value })}
              placeholder="05"
              min={1}
              max={12}
              className="w-16 bg-input border border-border rounded-lg px-3 py-3 text-base text-center focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <span className="self-center text-muted-foreground">월</span>
            <input
              type="number"
              value={form.birth_day}
              onChange={(e) => setForm({ ...form, birth_day: e.target.value })}
              placeholder="15"
              min={1}
              max={31}
              className="w-16 bg-input border border-border rounded-lg px-3 py-3 text-base text-center focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <span className="self-center text-muted-foreground">일</span>
          </div>
        </div>

        {/* 생시 */}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">태어난 시간</label>
          <select
            value={form.birth_hour ?? 'null'}
            onChange={(e) =>
              setForm({
                ...form,
                birth_hour: e.target.value === 'null' ? null : Number(e.target.value),
              })
            }
            className="w-full bg-input border border-border rounded-lg px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {HOURS.map((h) => (
              <option key={String(h.value)} value={String(h.value)}>
                {h.label}
              </option>
            ))}
          </select>
        </div>

        {/* 성별 */}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">성별</label>
          <div className="flex gap-3">
            {(['male', 'female'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setForm({ ...form, gender: g })}
                className={`flex-1 py-3 rounded-lg border text-sm font-medium transition-colors ${
                  form.gender === g
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border text-muted-foreground hover:border-ring'
                }`}
              >
                {g === 'male' ? '남성' : '여성'}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-sm text-primary">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-primary text-primary-foreground rounded-lg font-semibold text-base hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {loading ? '계산 중...' : '팩폭 받으러 가기 →'}
        </button>
      </form>
    </main>
  )
}
