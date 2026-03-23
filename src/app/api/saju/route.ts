import { createClient } from '@/lib/supabase/server'
import { calculateSaju } from '@/lib/manseryeok'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: '로그인이 필요합니다' }, { status: 401 })
  }

  const body = await request.json()
  const { name, birth_date, birth_hour, gender } = body as {
    name: string
    birth_date: string
    birth_hour: number | null
    gender: 'male' | 'female'
  }

  if (!name || !birth_date || !gender) {
    return NextResponse.json({ error: '필수 항목이 누락되었습니다' }, { status: 400 })
  }

  if (name.length > 47) {
    return NextResponse.json({ error: '이름은 47자 이하여야 합니다' }, { status: 400 })
  }

  let saju_data
  try {
    saju_data = calculateSaju(birth_date, birth_hour ?? null)
  } catch (e) {
    const msg = e instanceof Error ? e.message : '만세력 계산 오류'
    return NextResponse.json({ error: msg }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('saju_profiles')
    .insert({
      user_id: user.id,
      name,
      birth_date,
      birth_hour: birth_hour ?? null,
      gender,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      saju_data: saju_data as any,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: '저장 실패' }, { status: 500 })
  }

  return NextResponse.json({ saju_profile: data })
}
