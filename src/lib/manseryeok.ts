/**
 * 만세력(萬歲曆) 추상화 레이어
 * korean-lunar-calendar 래핑 — 엔진 교체 시 이 파일만 수정
 *
 * 사주 구조:
 *   연주(年柱) 월주(月柱) 일주(日柱) 시주(時柱)
 *   각각 천간(天干) + 지지(地支) 조합
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports
const KoreanLunarCalendar = require('korean-lunar-calendar')

// ── 천간(天干) ──────────────────────────────────────────────
const CHEONGAN = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'] as const
const CHEONGAN_HAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const

// ── 지지(地支) ──────────────────────────────────────────────
const JIJI = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'] as const
const JIJI_HAN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const

// ── 오행(五行) ──────────────────────────────────────────────
const OHAENG: Record<string, string> = {
  갑: '목', 을: '목',
  병: '화', 정: '화',
  무: '토', 기: '토',
  경: '금', 신: '금',
  임: '수', 계: '수',
}

// ── 시주(時柱) 조견표 ────────────────────────────────────────
// 일간(日干)에 따른 자시(子時) 천간 오프셋
const SIJU_START: Record<string, number> = {
  갑: 0, 기: 0,   // 甲己日 → 甲子時
  을: 2, 경: 2,   // 乙庚日 → 丙子時
  병: 4, 신: 4,   // 丙辛日 → 戊子時
  정: 6, 임: 6,   // 丁壬日 → 庚子時
  무: 8, 계: 8,   // 戊癸日 → 壬子時
}

export interface Juju {
  cheongan: string      // 한글 (갑)
  jiji: string          // 한글 (자)
  cheongan_han: string  // 한자 (甲)
  jiji_han: string      // 한자 (子)
  ohaeng: string        // 오행 (목)
}

export interface SajuData {
  yeonju: Juju   // 연주
  wolju: Juju    // 월주
  ilju: Juju     // 일주
  siju: Juju | null  // 시주 (생시 모름이면 null)
  lunar: {
    year: number
    month: number
    day: number
    isLeapMonth: boolean
  }
}

function makeJuju(cgIdx: number, jjIdx: number): Juju {
  const ci = ((cgIdx % 10) + 10) % 10
  const ji = ((jjIdx % 12) + 12) % 12
  return {
    cheongan: CHEONGAN[ci],
    jiji: JIJI[ji],
    cheongan_han: CHEONGAN_HAN[ci],
    jiji_han: JIJI_HAN[ji],
    ohaeng: OHAENG[CHEONGAN[ci]],
  }
}

/**
 * 연주 계산
 * 기준: 입춘(立春) 기점 — 간략화하여 양력 2월 4일 기점 사용
 * (정밀도가 필요하면 입춘 정확 시각 DB를 사용해야 함)
 */
function calcYeonju(year: number, month: number, day: number): Juju {
  // 입춘 전이면 전년도 기준
  const effectiveYear = (month === 1 || (month === 2 && day < 4)) ? year - 1 : year
  // 갑자년(1984) 기준
  const offset = effectiveYear - 1984
  return makeJuju(offset, offset)
}

/**
 * 월주 계산
 * 기준: 절기(節氣) — 간략화하여 양력 절기 날짜 테이블 사용
 */
const JEOLGI_DAYS: number[] = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7] // 각 월 절기 기준일(근사값)

function calcWolju(year: number, month: number, day: number, yeonjuCg: number): Juju {
  // 절기 기준일 이전이면 전달 월주
  const effectiveMonth = day < JEOLGI_DAYS[month - 1] ? month - 1 : month
  const normalizedMonth = ((effectiveMonth - 1) % 12 + 12) % 12

  // 인월(寅月, 1월)은 지지 2번(인)
  // 연간(年干)에 따른 인월 천간 오프셋
  const wolStartCg: Record<number, number> = {
    0: 2,  // 甲年 → 丙寅月
    1: 4,  // 乙年 → 戊寅月
    2: 6,  // 丙年 → 庚寅月
    3: 8,  // 丁年 → 壬寅月
    4: 0,  // 戊年 → 甲寅月
    5: 2,  // 己年 → 丙寅月
    6: 4,  // 庚年 → 戊寅月
    7: 6,  // 辛年 → 庚寅月
    8: 8,  // 壬年 → 壬寅月
    9: 0,  // 癸年 → 甲寅月
  }

  const startCg = wolStartCg[yeonjuCg % 10]
  const cgIdx = startCg + normalizedMonth
  const jjIdx = 2 + normalizedMonth  // 인(寅=2)부터 시작

  // 1월(인월) 이전인 경우 year 보정
  const effectiveYear = effectiveMonth <= 0 ? year - 1 : year
  void effectiveYear

  return makeJuju(cgIdx, jjIdx)
}

/**
 * 일주 계산
 * Julian Day Number 방식
 */
function calcIlju(year: number, month: number, day: number): Juju {
  // JDN 계산
  const a = Math.floor((14 - month) / 12)
  const y = year + 4800 - a
  const m = month + 12 * a - 3
  const jdn =
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045

  // 갑자일(1900-01-31) JDN = 2415080
  const BASE_JDN = 2415080
  const diff = jdn - BASE_JDN

  return makeJuju(diff, diff)
}

/**
 * 시주 계산
 * @param hour 0-23 (null이면 생시 모름)
 * @param iljuCg 일주 천간
 */
function calcSiju(hour: number, iljuCg: string): Juju {
  // 시지(時支) 인덱스: 23-1시→자(0), 1-3시→축(1), ...
  let jiIdx: number
  if (hour === 23 || hour === 0) {
    jiIdx = 0
  } else {
    jiIdx = Math.floor((hour + 1) / 2)
  }

  const startCg = SIJU_START[iljuCg] ?? 0
  const cgIdx = startCg + jiIdx

  return makeJuju(cgIdx, jiIdx)
}

/**
 * 사주 계산 메인 함수
 * @param birthDate YYYY-MM-DD 형식 양력
 * @param birthHour 0-23 (null = 생시 모름)
 */
export function calculateSaju(birthDate: string, birthHour: number | null): SajuData {
  const [year, month, day] = birthDate.split('-').map(Number)

  if (year < 1900 || year > 2099) {
    throw new Error(`지원 범위(1900-2099) 초과: ${year}년`)
  }

  // 음력 변환
  const calendar = new KoreanLunarCalendar()
  calendar.setSolarDate(year, month, day)

  const lunar = {
    year: calendar.getLunarYear(),
    month: calendar.getLunarMonth(),
    day: calendar.getLunarDay(),
    isLeapMonth: calendar.isLeapMonth(),
  }

  const yeonju = calcYeonju(year, month, day)
  const wolju = calcWolju(year, month, day, CHEONGAN.indexOf(yeonju.cheongan as typeof CHEONGAN[number]))
  const ilju = calcIlju(year, month, day)
  const siju = birthHour !== null ? calcSiju(birthHour, ilju.cheongan) : null

  return { yeonju, wolju, ilju, siju, lunar }
}

/**
 * 사주 데이터를 AI 프롬프트용 텍스트로 변환
 */
export function sajuToPromptText(data: SajuData, name: string, gender: string): string {
  const { yeonju, wolju, ilju, siju } = data

  const jujuStr = (j: Juju) => `${j.cheongan}${j.jiji}(${j.cheongan_han}${j.jiji_han}, ${j.ohaeng})`

  const lines = [
    `이름: ${name} / 성별: ${gender === 'male' ? '남' : '여'}`,
    `연주: ${jujuStr(yeonju)}`,
    `월주: ${jujuStr(wolju)}`,
    `일주: ${jujuStr(ilju)}`,
    `시주: ${siju ? jujuStr(siju) : '시주 불명(생시 모름)'}`,
  ]

  return lines.join('\n')
}
