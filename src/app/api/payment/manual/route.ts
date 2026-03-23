import { createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const authHeader = request.headers.get('Authorization')
  if (authHeader !== `Bearer ${process.env.ADMIN_SECRET}`) {
    return NextResponse.json({ error: '인증 실패' }, { status: 401 })
  }

  const { reading_id } = await request.json() as { reading_id: string }
  if (!reading_id) {
    return NextResponse.json({ error: 'reading_id 필요' }, { status: 400 })
  }

  const supabase = await createServiceClient()

  // 멱등성: 이미 paid_at이 있으면 그냥 성공 반환
  const { data: existing } = await supabase
    .from('readings')
    .select('id, paid_at')
    .eq('id', reading_id)
    .single()

  if (!existing) {
    return NextResponse.json({ error: '존재하지 않는 reading' }, { status: 404 })
  }

  if (existing.paid_at) {
    return NextResponse.json({ reading_id, already_paid: true })
  }

  const { error } = await supabase
    .from('readings')
    .update({ paid_at: new Date().toISOString() })
    .eq('id', reading_id)

  if (error) {
    return NextResponse.json({ error: '결제 기록 실패' }, { status: 500 })
  }

  return NextResponse.json({ reading_id, paid: true })
}
