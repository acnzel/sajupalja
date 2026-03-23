import { createClient, createServiceClient } from '@/lib/supabase/server'
import { sajuToPromptText } from '@/lib/manseryeok'
import { streamText } from 'ai'
import { anthropic } from '@ai-sdk/anthropic'
import { after } from 'next/server'
import { NextResponse } from 'next/server'
import type { SajuData } from '@/lib/manseryeok'

const SYSTEM_PROMPT = `당신은 10년 경력의 사주 전문가입니다.
단, 당신의 스타일은 "팩폭(팩트폭행)" — 사탕발림 없이 있는 그대로 직격합니다.

규칙:
- 존댓말이지만 직설적. "솔직히 말씀드리면", "현실적으로는" 같은 도입부 사용
- 좋은 점도 말하되 나쁜 점을 숨기지 않음
- 운세 전문 용어(천간, 지지, 오행)를 자연스럽게 섞되 쉽게 풀어 설명
- 마지막엔 구체적인 행동 조언으로 마무리
- 절대 "~할 수도 있습니다", "~인 것 같습니다" 같은 애매한 표현 금지
- 300-400자 내외로 임팩트 있게`

export async function POST(request: Request) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: '로그인이 필요합니다' }, { status: 401 })
  }

  const { reading_id } = await request.json() as { reading_id: string }
  if (!reading_id) {
    return NextResponse.json({ error: 'reading_id 필요' }, { status: 400 })
  }

  // 리딩 조회 및 권한 확인
  const { data: reading } = await supabase
    .from('readings')
    .select('*, saju_profiles(*)')
    .eq('id', reading_id)
    .eq('user_id', user.id)
    .single()

  if (!reading) {
    return NextResponse.json({ error: '존재하지 않는 리딩입니다' }, { status: 404 })
  }

  if (!reading.paid_at) {
    return NextResponse.json({ error: '결제 후 이용 가능합니다' }, { status: 403 })
  }

  // 상태 머신: pending만 generating으로 전환 가능
  if (reading.status === 'generating') {
    return NextResponse.json({ error: '이미 생성 중입니다' }, { status: 409 })
  }

  if (reading.status === 'done') {
    return NextResponse.json({ error: '이미 완료된 리딩입니다' }, { status: 409 })
  }

  // pending → generating
  const { error: updateError } = await supabase
    .from('readings')
    .update({ status: 'generating', updated_at: new Date().toISOString() })
    .eq('id', reading_id)
    .eq('status', 'pending')  // 낙관적 잠금

  if (updateError) {
    return NextResponse.json({ error: '상태 업데이트 실패' }, { status: 500 })
  }

  const profile = reading.saju_profiles as unknown as {
    name: string
    gender: string
    saju_data: SajuData
  }

  const userPrompt = sajuToPromptText(profile.saju_data, profile.name, profile.gender)

  const result = streamText({
    model: anthropic('claude-sonnet-4-6'),
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `다음 사주를 분석해서 연애운과 인간관계를 팩폭해주세요:\n\n${userPrompt}`,
      },
    ],
    temperature: 0.7,
  })

  // 스트리밍 완료 후 DB 저장 (백그라운드)
  after(async () => {
    const serviceSupabase = await createServiceClient()
    try {
      const fullText = await result.text
      const shareToken = crypto.randomUUID()

      await serviceSupabase
        .from('readings')
        .update({
          status: 'done',
          result_text: fullText,
          share_token: shareToken,
          updated_at: new Date().toISOString(),
        })
        .eq('id', reading_id)
    } catch {
      await serviceSupabase
        .from('readings')
        .update({
          status: 'error',
          updated_at: new Date().toISOString(),
        })
        .eq('id', reading_id)
    }
  })

  return result.toTextStreamResponse()
}
