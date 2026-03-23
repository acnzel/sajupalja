import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  const supabase = await createClient()

  const { data: reading, error } = await supabase
    .from('readings')
    .select('id, result_text, reading_type, created_at, saju_profiles(name, gender, birth_date)')
    .eq('share_token', token)
    .eq('status', 'done')
    .single()

  if (error || !reading) {
    return NextResponse.json({ error: '공유 링크가 유효하지 않습니다' }, { status: 404 })
  }

  return NextResponse.json({ reading })
}
