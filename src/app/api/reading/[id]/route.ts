import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: '로그인이 필요합니다' }, { status: 401 })
  }

  const { data: reading, error } = await supabase
    .from('readings')
    .select('id, status, result_text, share_token, reading_type, created_at, saju_profiles(name, gender)')
    .eq('id', id)
    .eq('user_id', user.id)  // RLS 이중 검증
    .single()

  if (error || !reading) {
    return NextResponse.json({ error: '리딩을 찾을 수 없습니다' }, { status: 404 })
  }

  return NextResponse.json({ reading })
}
