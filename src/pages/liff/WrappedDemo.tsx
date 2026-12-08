import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, PointerEvent as ReactPointerEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ES_BRAND } from '../../lib/esBrandTokens'
import {
  isWrapped2026Available,
  WRAPPED_2026_EXPIRES_AT,
} from '../../shared/wrappedCampaign'
import { triggerHaptic } from '../../utils/haptic'
import { BindingForm } from './components/BindingForm'
import { ErrorView } from './components/ErrorView'
import { LiffBootScreen } from './LiffBootScreen'
import { resolveRuntimeLiffId } from './liffUrl'
import {
  fetchLiffMemberWrapped,
  fetchLiffMemberWrappedPreviews,
  type LiffCompetitionAward,
  type LiffFullMemberWrapped,
  type LiffMemberWrapped,
  type LiffMemberWrappedPreview,
} from './liffMemberShared'
import { useLiffMember } from './useLiffMember'

const BACKGROUND = '#050505'
const ACCENT = '#ffffff'
const CYAN = '#37d9f0'
const MING_MEMBER_ID = '3ba83648-1f69-418a-8939-76a83e7014cb'
const WRAPPED_PREVIEW_ADMIN_MEMBER_IDS = new Set([
  MING_MEMBER_ID,
  '192d756c-ccf6-4d7d-8803-1e99ff9c47a4', // 吳昌諭／阿寶
])

function useWrapped2026Availability() {
  const [available, setAvailable] = useState(isWrapped2026Available)

  useEffect(() => {
    let timer: number | undefined
    const scheduleExpiry = () => {
      const remaining = Date.parse(WRAPPED_2026_EXPIRES_AT) - Date.now()
      if (remaining <= 0) {
        setAvailable(false)
        return
      }
      timer = window.setTimeout(
        scheduleExpiry,
        Math.min(remaining, 2_147_483_647),
      )
    }
    scheduleExpiry()
    return () => {
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [])

  return available
}

interface CoachBreakdown {
  name: string
  minutes: number
  sessions: number
  waterMinutes: number
  landMinutes: number
  percent: number
}

interface RiderBreakdown {
  name: string
  waterMinutes: number
  waterSessions: number
  landMinutes: number
  totalMinutes: number
  totalSessions: number
  activeMonths: number
  coachNames: string[]
  coachBreakdown: Array<{
    name: string
    minutes: number
    sessions: number
  }>
  boat: string
  boatMinutes: number
  boatPercent: number
  peakMonth: string
  peakMinutes: number
  title: string
  titleCopy: string
}

interface WrappedViewData {
  year: number
  name: string
  title: string
  titleCopy: string
  waterMinutes: number
  landMinutes: number
  sessions: number
  waterSessions: number
  waterHours: number
  waterRemainingMinutes: number
  coaches: string[]
  coachBreakdown: CoachBreakdown[]
  riderBreakdown: RiderBreakdown[]
  boat: string
  boatMinutes: number
  boatPercent: number
  peakMonth: string
  peakMinutes: number
  awards: LiffCompetitionAward[]
  hideCoachPanel: boolean
}

interface WrappedPreviewControls {
  options: LiffMemberWrappedPreview[]
  selectedMemberId: string
  onSelect: (memberId: string) => void
}

function toWrappedViewData(data: LiffFullMemberWrapped): WrappedViewData {
  const coachBreakdown = data.coach_breakdown?.length
    ? data.coach_breakdown.map(coach => ({
        name: coach.name,
        minutes: coach.minutes,
        sessions: coach.sessions,
        waterMinutes: coach.water_minutes,
        landMinutes: coach.land_minutes,
        percent: coach.percent,
      }))
    : data.coach_names.map((name, index) => ({
        name,
        minutes: index === 0 ? data.top_coach_minutes : 0,
        sessions: 0,
        waterMinutes: 0,
        landMinutes: 0,
        percent: 0,
      }))

  return {
    year: data.year,
    name: data.display_name.toLocaleUpperCase('en-US'),
    title: data.title || '今年有浪',
    titleCopy: data.title_copy || '今年，你也在水上留下了自己的浪。',
    waterMinutes: data.water_minutes,
    landMinutes: data.land_minutes,
    sessions: data.total_sessions,
    waterSessions: data.water_sessions,
    waterHours: Math.floor(data.water_minutes / 60),
    waterRemainingMinutes: data.water_minutes % 60,
    coaches: data.coach_names.length > 0 ? data.coach_names : ['ES 教練團隊'],
    coachBreakdown,
    riderBreakdown: (data.rider_breakdown ?? []).map(rider => ({
      name: rider.name,
      waterMinutes: rider.water_minutes,
      waterSessions: rider.water_sessions,
      landMinutes: rider.land_minutes,
      totalMinutes: rider.total_minutes,
      totalSessions: rider.total_sessions,
      activeMonths: rider.active_months,
      coachNames: rider.coach_breakdown.map(coach => coach.name),
      coachBreakdown: rider.coach_breakdown,
      boat: rider.top_boat || 'ES WAKE',
      boatMinutes: rider.top_boat_minutes,
      boatPercent: rider.top_boat_percent,
      peakMonth: rider.peak_month || '',
      peakMinutes: rider.peak_month_minutes,
      title: rider.title,
      titleCopy: rider.title_copy,
    })),
    boat: data.top_boat || 'ES WAKE',
    boatMinutes: data.top_boat_minutes,
    boatPercent: data.top_boat_percent,
    peakMonth: data.peak_month || '',
    peakMinutes: data.peak_month_minutes,
    awards: data.awards ?? [],
    hideCoachPanel: data.hide_coach_panel === true,
  }
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('無法產生分享圖片'))
    }, 'image/png')
  })
}

interface WrappedCardOptions {
  photoUrl?: string | null
  photoOffsetY?: number
}

function splitWrappedTitle(title: string): string[] {
  const normalized = title.trim().replace(/\s+/g, ' ')
  const compact = normalized.replace(/\s/g, '')
  if (compact.length <= 5 || (normalized.includes(' ') && compact.length <= 7)) {
    return [normalized]
  }

  const naturalEndings = ['營業中', '收藏家', '練習生', '兩棲類']
  const ending = naturalEndings.find(candidate => compact.endsWith(candidate))
  if (ending && compact.length > ending.length) {
    return [
      compact.slice(0, -ending.length),
      ending,
    ]
  }

  const breakAt = Math.ceil(compact.length / 2)
  return [
    compact.slice(0, breakAt),
    compact.slice(breakAt),
  ]
}

function drawWrappedTitle(
  context: CanvasRenderingContext2D,
  lines: string[],
  options: {
    bottomY: number
    fontSize: number
    lineHeight: number
    maxWidth: number
    x: number
  },
) {
  let fontSize = options.fontSize
  context.font = `900 ${fontSize}px Arial, "Noto Sans TC", sans-serif`
  while (
    fontSize > 72
    && lines.some(line => context.measureText(line).width > options.maxWidth)
  ) {
    fontSize -= 4
    context.font = `900 ${fontSize}px Arial, "Noto Sans TC", sans-serif`
  }

  const lineHeight = fontSize * options.lineHeight
  const firstBaseline = options.bottomY - lineHeight * (lines.length - 1)
  lines.forEach((line, index) => {
    context.fillText(line, options.x, firstBaseline + index * lineHeight)
  })
}

function drawWrappedCopy(
  context: CanvasRenderingContext2D,
  text: string,
  options: {
    x: number
    topY: number
    maxWidth: number
    fontSize: number
    minFontSize: number
    maxLines: number
    lineHeight: number
  },
) {
  const characters = Array.from(text.trim())
  let fontSize = options.fontSize
  let lines: string[] = []

  while (fontSize >= options.minFontSize) {
    context.font = `800 ${fontSize}px Arial, "Noto Sans TC", sans-serif`
    lines = []
    let line = ''
    characters.forEach(character => {
      const candidate = `${line}${character}`
      if (line && context.measureText(candidate).width > options.maxWidth) {
        lines.push(line)
        line = character
      } else {
        line = candidate
      }
    })
    if (line) lines.push(line)
    if (lines.length <= options.maxLines) break
    fontSize -= 2
  }

  lines.forEach((line, index) => {
    context.fillText(
      line,
      options.x,
      options.topY + fontSize + index * fontSize * options.lineHeight,
    )
  })
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

async function createWrappedCard(
  wrapped: WrappedViewData,
  options: WrappedCardOptions = {},
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const context = canvas.getContext('2d')
  if (!context) throw new Error('瀏覽器不支援圖片產生')

  await document.fonts?.ready

  context.fillStyle = BACKGROUND
  context.fillRect(0, 0, canvas.width, canvas.height)

  const isHousehold = wrapped.riderBreakdown.length > 0
  const isTitleOnly = !isHousehold
    && wrapped.waterMinutes === 0
    && wrapped.landMinutes === 0
    && wrapped.awards.length === 0
  const hasPhoto = Boolean(options.photoUrl)
  if (options.photoUrl) {
    const photo = await loadImage(options.photoUrl)
    const scale = Math.max(canvas.width / photo.naturalWidth, canvas.height / photo.naturalHeight) * 1.1
    const width = photo.naturalWidth * scale
    const height = photo.naturalHeight * scale
    const x = (canvas.width - width) / 2
    const y = (canvas.height - height) / 2 + (options.photoOffsetY ?? 0) * canvas.height * 0.05

    context.save()
    context.filter = 'saturate(.96) contrast(1.04) brightness(.9)'
    context.drawImage(photo, x, y, width, height)
    context.restore()

    const overlay = context.createLinearGradient(0, 0, 0, canvas.height)
    overlay.addColorStop(0, 'rgba(0,0,0,.52)')
    overlay.addColorStop(.28, 'rgba(0,0,0,.08)')
    overlay.addColorStop(.48, 'rgba(0,0,0,.03)')
    overlay.addColorStop(.68, 'rgba(0,0,0,.34)')
    overlay.addColorStop(1, 'rgba(0,0,0,.96)')
    context.fillStyle = overlay
    context.fillRect(0, 0, canvas.width, canvas.height)
  }

  if (!hasPhoto) {
    context.lineWidth = 4
    for (let radius = 180, index = 0; radius <= 700; radius += 104, index += 1) {
      context.strokeStyle = `rgba(55, 217, 240, ${Math.max(.07, .2 - index * .025)})`
      context.beginPath()
      context.arc(970, 360, radius, 0, Math.PI * 2)
      context.stroke()
    }
  }

  context.fillStyle = ACCENT
  context.font = '700 27px Arial, sans-serif'
  context.fillText('ES WAKE · 2026', 70, 111)

  try {
    const logo = new Image()
    logo.src = ES_BRAND.logoWhite
    await logo.decode()
    context.drawImage(logo, 910, 76, 100, 100)
  } catch {
    context.fillStyle = ACCENT
    context.font = '800 32px Arial, sans-serif'
    context.fillText('ES WAKE', 846, 112)
  }

  const titleLines = splitWrappedTitle(wrapped.title)

  if (hasPhoto && isTitleOnly) {
    context.fillStyle = 'rgba(255,255,255,.76)'
    context.font = '800 29px Arial, "Noto Sans TC", sans-serif'
    context.fillText(`${wrapped.name} · ${wrapped.year}`, 72, 1310)

    context.fillStyle = CYAN
    drawWrappedTitle(context, titleLines, {
      x: 70,
      bottomY: 1460,
      fontSize: titleLines.length > 1 ? 104 : 122,
      lineHeight: .92,
      maxWidth: 940,
    })

    context.fillStyle = ACCENT
    drawWrappedCopy(context, wrapped.titleCopy, {
      x: 72,
      topY: 1510,
      maxWidth: 920,
      fontSize: 42,
      minFontSize: 34,
      maxLines: 2,
      lineHeight: 1.32,
    })
    context.fillStyle = ACCENT
    context.font = '900 150px Arial, sans-serif'
    context.fillText('0', 64, 1740)
    context.fillStyle = 'rgba(255,255,255,.58)'
    context.font = '700 25px Arial, sans-serif'
    context.fillText('MINUTES ON THE WATER', 72, 1790)
  } else if (hasPhoto && isHousehold) {
    const householdName = wrapped.riderBreakdown
      .map(rider => rider.name.toLocaleUpperCase('en-US'))
      .join(' & ')
    context.fillStyle = 'rgba(255,255,255,.76)'
    context.font = '800 29px Arial, "Noto Sans TC", sans-serif'
    context.fillText(`${householdName} · ${wrapped.year}`, 72, 1260)
    context.fillStyle = CYAN
    context.font = '900 82px Arial, sans-serif'
    context.fillText('RIDE TOGETHER.', 66, 1360)

    wrapped.riderBreakdown.forEach((rider, index) => {
      const y = 1450 + index * 165
      context.fillStyle = ACCENT
      context.font = '800 31px Arial, "Noto Sans TC", sans-serif'
      context.fillText(rider.name, 72, y)
      context.fillStyle = CYAN
      context.font = '900 35px Arial, "Noto Sans TC", sans-serif'
      context.fillText(rider.title, 72, y + 43)
      context.fillStyle = ACCENT
      drawWrappedCopy(context, rider.titleCopy, {
        x: 72,
        topY: y + 53,
        maxWidth: 620,
        fontSize: 24,
        minFontSize: 20,
        maxLines: 2,
        lineHeight: 1.25,
      })
      context.font = '900 54px Arial, sans-serif'
      context.fillText(rider.waterMinutes.toLocaleString('en-US'), 760, y + 43)
      context.fillStyle = 'rgba(255,255,255,.58)'
      context.font = '700 18px Arial, sans-serif'
      context.fillText('MINUTES', 766, y + 73)
    })
  } else if (hasPhoto) {
    const titleFontSize = titleLines.length > 1 ? 100 : 116
    const titleBottomY = 1405
    const titleTopY = titleBottomY - titleFontSize * .92 * (titleLines.length - 1)
    const kickerY = titleTopY - titleFontSize - 26

    context.fillStyle = 'rgba(255,255,255,.76)'
    context.font = '800 29px Arial, "Noto Sans TC", sans-serif'
    context.fillText(`${wrapped.name} · ${wrapped.year}`, 72, kickerY)

    context.fillStyle = CYAN
    drawWrappedTitle(context, titleLines, {
      x: 70,
      bottomY: titleBottomY,
      fontSize: titleFontSize,
      lineHeight: .92,
      maxWidth: 940,
    })

    context.fillStyle = ACCENT
    drawWrappedCopy(context, wrapped.titleCopy, {
      x: 72,
      topY: 1450,
      maxWidth: 920,
      fontSize: 38,
      minFontSize: 30,
      maxLines: 2,
      lineHeight: 1.32,
    })

    context.fillStyle = ACCENT
    context.font = '900 168px Arial, sans-serif'
    context.fillText(wrapped.waterMinutes.toLocaleString('en-US'), 62, 1715)
    context.fillStyle = 'rgba(255,255,255,0.66)'
    context.font = '700 27px Arial, sans-serif'
    context.fillText('MINUTES ON THE WATER', 72, 1769)
  } else if (isTitleOnly) {
    context.fillStyle = ACCENT
    context.font = '900 108px Arial, "Noto Sans TC", sans-serif'
    context.fillText(wrapped.name, 70, 310)

    context.fillStyle = CYAN
    drawWrappedTitle(context, titleLines, {
      x: 70,
      bottomY: titleLines.length > 1 ? 670 : 570,
      fontSize: titleLines.length > 1 ? 124 : 142,
      lineHeight: .9,
      maxWidth: 940,
    })

    context.fillStyle = ACCENT
    drawWrappedCopy(context, wrapped.titleCopy, {
      x: 72,
      topY: titleLines.length > 1 ? 740 : 650,
      maxWidth: 920,
      fontSize: 46,
      minFontSize: 36,
      maxLines: 2,
      lineHeight: 1.34,
    })
    context.fillStyle = ACCENT
    context.font = '900 190px Arial, sans-serif'
    context.fillText('0', 62, 1120)
    context.fillStyle = 'rgba(255,255,255,.62)'
    context.font = '700 30px Arial, sans-serif'
    context.fillText('MINUTES ON THE WATER', 72, 1175)
    context.fillStyle = 'rgba(255,255,255,.54)'
    context.font = '700 27px Arial, sans-serif'
    context.fillText('ES WAKE SCHOOL · 2026', 72, 1720)
  } else if (isHousehold) {
    const householdName = wrapped.riderBreakdown
      .map(rider => rider.name.toLocaleUpperCase('en-US'))
      .join(' & ')
    context.fillStyle = ACCENT
    context.font = '900 82px Arial, "Noto Sans TC", sans-serif'
    context.fillText(householdName, 70, 300)
    context.fillStyle = CYAN
    context.font = '900 116px Arial, sans-serif'
    context.fillText('RIDE TOGETHER.', 64, 470)

    wrapped.riderBreakdown.forEach((rider, index) => {
      const top = 610 + index * 480
      context.fillStyle = CYAN
      context.font = '900 52px Arial, "Noto Sans TC", sans-serif'
      context.fillText(rider.name, 72, top)
      context.fillStyle = ACCENT
      context.font = '900 150px Arial, sans-serif'
      context.fillText(rider.waterMinutes.toLocaleString('en-US'), 64, top + 170)
      context.fillStyle = 'rgba(255,255,255,.54)'
      context.font = '700 24px Arial, sans-serif'
      context.fillText(
        `WATER MINUTES · ${rider.waterSessions} RECORDS · ${rider.boat}`,
        72,
        top + 220,
      )
      context.fillStyle = ACCENT
      context.font = '800 45px Arial, "Noto Sans TC", sans-serif'
      context.fillText(rider.title, 72, top + 300)
      drawWrappedCopy(context, rider.titleCopy, {
        x: 72,
        topY: top + 316,
        maxWidth: 900,
        fontSize: 30,
        minFontSize: 24,
        maxLines: 2,
        lineHeight: 1.3,
      })
    })

    context.fillStyle = 'rgba(255,255,255,0.54)'
    context.font = '700 27px Arial, sans-serif'
    context.fillText('ES WAKE SCHOOL', 72, 1720)
  } else {
    context.fillStyle = ACCENT
    context.font = '900 108px Arial, "Noto Sans TC", sans-serif'
    context.fillText(wrapped.name, 70, 310)

    context.fillStyle = CYAN
    drawWrappedTitle(context, titleLines, {
      x: 70,
      bottomY: titleLines.length > 1 ? 590 : 500,
      fontSize: titleLines.length > 1 ? 124 : 142,
      lineHeight: .9,
      maxWidth: 940,
    })

    context.fillStyle = ACCENT
    context.font = '900 220px Arial, sans-serif'
    context.fillText(wrapped.waterMinutes.toLocaleString('en-US'), 58, 900)
    context.fillStyle = 'rgba(255,255,255,0.64)'
    context.font = '700 34px Arial, sans-serif'
    context.fillText('MINUTES ON THE WATER', 72, 960)

    const stats = [
      { label: 'WATER RECORDS', value: String(wrapped.waterSessions) },
      { label: 'COACHES', value: String(wrapped.coaches.length) },
      { label: 'YOUR BOAT', value: wrapped.boat },
    ]
    stats.forEach((stat, index) => {
      const x = 72 + index * 320
      context.fillStyle = ACCENT
      context.font = '900 60px Arial, "Noto Sans TC", sans-serif'
      context.fillText(stat.value, x, 1165)
      context.fillStyle = 'rgba(255,255,255,0.58)'
      context.font = '700 22px Arial, sans-serif'
      context.fillText(stat.label, x, 1218)
    })

    context.fillStyle = ACCENT
    drawWrappedCopy(context, wrapped.titleCopy, {
      x: 72,
      topY: titleLines.length > 1 ? 650 : 565,
      maxWidth: 920,
      fontSize: 42,
      minFontSize: 34,
      maxLines: 2,
      lineHeight: 1.32,
    })
    context.fillStyle = 'rgba(255,255,255,0.54)'
    context.font = '700 27px Arial, "Noto Sans TC", sans-serif'
    context.fillText('RIDE TOGETHER.  ES WAKE SCHOOL', 72, 1700)
  }

  const medals = getMedalCounts(wrapped.awards)
  if (medals.gold + medals.silver + medals.bronze > 0) {
    const separatorY = isHousehold ? 1760 : 1800
    context.strokeStyle = 'rgba(255,255,255,.2)'
    context.lineWidth = 2
    context.beginPath()
    context.moveTo(72, separatorY)
    context.lineTo(1008, separatorY)
    context.stroke()

    try {
      const trophy = await loadImage('/es-wake-trophy.svg')
      context.drawImage(trophy, 72, isHousehold ? 1792 : 1824, 52, 52)
    } catch {
      // The medal text remains available if the icon asset cannot be loaded.
    }
    context.fillStyle = ACCENT
    if (isHousehold) {
      wrapped.riderBreakdown.forEach((rider, index) => {
        const riderAwards = wrapped.awards.filter(award =>
          award.athlete_name.toLocaleLowerCase() === rider.name.toLocaleLowerCase())
        const riderMedals = getMedalCounts(riderAwards)
        context.font = '900 24px Arial, "Noto Sans TC", sans-serif'
        context.fillText(
          `${rider.name}   🥇 ${riderMedals.gold}   🥈 ${riderMedals.silver}   🥉 ${riderMedals.bronze}`,
          148,
          1818 + index * 48,
        )
      })
    } else {
      context.font = '900 31px Arial, "Noto Sans TC", sans-serif'
      context.fillText(
        `🥇 ${medals.gold}   🥈 ${medals.silver}   🥉 ${medals.bronze}`,
        148,
        1862,
      )
    }
  }

  return canvasToBlob(canvas)
}

function BrandMark() {
  return (
    <div className="wrapped-brand">
      <img src={ES_BRAND.logoWhite} alt="ES Wake" />
      <span>ES WAKE SCHOOL</span>
    </div>
  )
}

function formatPlacement(rank: number) {
  if (rank === 1) return '🥇'
  if (rank === 2) return '🥈'
  if (rank === 3) return '🥉'
  return `第 ${rank} 名`
}

function formatAwardDate(award: LiffCompetitionAward) {
  const start = award.event_date.slice(5).replace('-', '.')
  if (!award.event_end_date || award.event_end_date === award.event_date) return start
  return `${start}–${award.event_end_date.slice(5).replace('-', '.')}`
}

function formatSport(sport: LiffCompetitionAward['sport']) {
  return sport === 'Wakesurf' ? 'WS' : 'WB'
}

function formatEventLabel(award: LiffCompetitionAward) {
  const labels: Record<string, string> = {
    '2026 新北國際滑水賽': '2026 新北國際滑水賽',
    '115 年度拖艇滑水國家代表隊選拔': '115 年度拖艇滑水國家代表隊選拔',
    'WAKE UP FESTIVAL': 'WAKE UP FESTIVAL · KOREA',
    'CWSA X-CUBE CUP': 'CWSA X-CUBE CUP · CHIBA',
    '2026 CWSA Wakesurf World Tour - TPE': 'CWSA WORLD TOUR · TPE',
    '2026 三岔湖熊貓盃滑水公開賽': '2026 三岔湖熊貓盃滑水公開賽 · 成都',
    '2026 CWSA Wakesurfing Asian Championship': 'CWSA ASIAN CHAMPIONSHIP · SEOUL',
    '2026 Chinese Taipei Wake Open': 'CHINESE TAIPEI WAKE OPEN · TAIPEI',
    '115 學年度全國盃滑水錦標賽': '115 學年度全國盃滑水錦標賽 · 新北',
    '2026 CWSA Wakesurf World Championships': 'CWSA WORLD CHAMPIONSHIP · JAPAN',
    '2026 IWWF Asia Wakefest Hong Kong International': 'IWWF ASIA WAKEFEST · HONG KONG',
    '2026 IWWF World Wakesurf Championships': 'IWWF WORLD WAKESURF CHAMPIONSHIPS · HANGZHOU',
  }
  return labels[award.event_name] ?? `${award.event_name} · ${award.location}`
}

function getMedalCounts(awards: LiffCompetitionAward[]) {
  return {
    gold: awards.filter(award => award.placement_rank === 1).length,
    silver: awards.filter(award => award.placement_rank === 2).length,
    bronze: awards.filter(award => award.placement_rank === 3).length,
  }
}

function MedalSummary({ awards }: { awards: LiffCompetitionAward[] }) {
  const medals = getMedalCounts(awards)
  return (
    <div className="wrapped-medal-summary">
      <img src="/es-wake-trophy.svg" alt="" />
      <span>🥇 {medals.gold}</span>
      <span>🥈 {medals.silver}</span>
      <span>🥉 {medals.bronze}</span>
    </div>
  )
}

function HouseholdMedalSummary({
  riders,
  awards,
}: {
  riders: RiderBreakdown[]
  awards: LiffCompetitionAward[]
}) {
  return (
    <div className="wrapped-household-medals">
      {riders.map(rider => {
        const riderAwards = awards.filter(award =>
          award.athlete_name.toLocaleLowerCase() === rider.name.toLocaleLowerCase())
        const medals = getMedalCounts(riderAwards)
        return (
          <div key={rider.name}>
            <b>{rider.name}</b>
            <span>🥇 {medals.gold}</span>
            <span>🥈 {medals.silver}</span>
            <span>🥉 {medals.bronze}</span>
          </div>
        )
      })}
    </div>
  )
}

function RiderMedalSummary({
  riderName,
  awards,
}: {
  riderName: string
  awards: LiffCompetitionAward[]
}) {
  const riderAwards = awards.filter(award =>
    award.athlete_name.toLocaleLowerCase() === riderName.toLocaleLowerCase())
  const medals = getMedalCounts(riderAwards)
  if (medals.gold + medals.silver + medals.bronze === 0) return null

  return (
    <span className="wrapped-rider-medals">
      <span>🥇 {medals.gold}</span>
      <span>🥈 {medals.silver}</span>
      <span>🥉 {medals.bronze}</span>
    </span>
  )
}

function AwardRows({ awards }: { awards: LiffCompetitionAward[] }) {
  return (
    <div className="wrapped-award-list" aria-label="賽事獲獎紀錄">
      {awards.map((award, index) => (
        <article
          className={`wrapped-award-row rank-${Math.min(award.placement_rank, 4)}`}
          key={`${award.event_name}-${award.athlete_name}-${award.division}-${index}`}
        >
          <strong>{formatPlacement(award.placement_rank)}</strong>
          <div>
            <span>{formatSport(award.sport)} · {award.division}</span>
            <small>
              {formatAwardDate(award)} · {formatEventLabel(award)}
            </small>
          </div>
        </article>
      ))}
    </div>
  )
}

function useCountUp(target: number, enabled: boolean, duration = 1100) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!enabled) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target)
      return
    }

    let frame = 0
    const startedAt = performance.now()
    const tick = (now: number) => {
      const progress = Math.min((now - startedAt) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(target * eased))
      if (progress < 1) frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [duration, enabled, target])

  return value
}

function ScrollHint({
  onNext,
  initial = false,
}: {
  onNext: () => void
  initial?: boolean
}) {
  return (
    <button
      className={`wrapped-scroll-hint ${initial ? 'is-initial' : ''}`}
      type="button"
      onClick={onNext}
      aria-label="前往下一頁"
    >
      {initial ? (
        <>
          <b aria-hidden="true">↑</b>
          <em>SWIPE UP</em>
        </>
      ) : (
        <>
          <span />
          <b aria-hidden="true">↓</b>
        </>
      )}
    </button>
  )
}

function WrappedStory({
  wrapped,
  previewControls,
}: {
  wrapped: WrappedViewData
  previewControls?: WrappedPreviewControls
}) {
  const [generating, setGenerating] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null)
  const [shareMessage, setShareMessage] = useState<string | null>(null)
  const [shareStyle, setShareStyle] = useState<'type' | 'photo'>('type')
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoOffsetY, setPhotoOffsetY] = useState(0)
  const [activePanel, setActivePanel] = useState(0)
  const panelRefs = useRef<Array<HTMLElement | null>>([])
  const photoDragRef = useRef<{
    pointerId: number
    startY: number
    startOffset: number
  } | null>(null)
  const animatedMinutes = useCountUp(wrapped.waterMinutes, activePanel === 1)
  const animatedFirstRiderMinutes = useCountUp(
    wrapped.riderBreakdown[0]?.waterMinutes ?? 0,
    activePanel === 1 && wrapped.riderBreakdown.length > 0,
  )
  const animatedSecondRiderMinutes = useCountUp(
    wrapped.riderBreakdown[1]?.waterMinutes ?? 0,
    activePanel === 1 && wrapped.riderBreakdown.length > 0,
  )
  const animatedRiderMinutes = [animatedFirstRiderMinutes, animatedSecondRiderMinutes]
  const titleLines = splitWrappedTitle(wrapped.title)
  const isHousehold = wrapped.riderBreakdown.length > 0
  const isTitleOnly = !isHousehold
    && wrapped.waterMinutes === 0
    && wrapped.landMinutes === 0
    && wrapped.awards.length === 0
  const isTimmyWoodyHousehold = ['Timmy', 'Woody'].every(name =>
    wrapped.riderBreakdown.some(rider => rider.name.toLocaleLowerCase('en-US') === name.toLocaleLowerCase('en-US')),
  )
  const sharedHouseholdCrew = Array.from(
    wrapped.riderBreakdown
      .flatMap(rider => rider.coachBreakdown)
      .reduce((coaches, coach) => {
        const current = coaches.get(coach.name) ?? { name: coach.name, minutes: 0, sessions: 0 }
        current.minutes += coach.minutes
        current.sessions += coach.sessions
        coaches.set(coach.name, current)
        return coaches
      }, new Map<string, { name: string; minutes: number; sessions: number }>())
      .values(),
  ).sort((left, right) => right.minutes - left.minutes)
  const storyName = isHousehold
    ? wrapped.riderBreakdown
        .map(rider => rider.name.toLocaleUpperCase('en-US'))
        .join(' & ')
    : wrapped.name
  const medalAwards = wrapped.awards.filter(award => award.placement_rank <= 3)
  const awardGroups = Array.from(
    medalAwards
      .reduce((groups, award) => {
        const current = groups.get(award.athlete_name) ?? []
        current.push(award)
        groups.set(award.athlete_name, current)
        return groups
      }, new Map<string, LiffCompetitionAward[]>())
      .entries(),
    ([athleteName, awards]) => ({ athleteName, awards }),
  )
  const awardPages = awardGroups.flatMap(group => {
    const pageCount = Math.ceil(group.awards.length / 4)
    return Array.from({ length: pageCount }, (_, pageIndex) => ({
      athleteName: group.athleteName,
      awards: group.awards.slice(pageIndex * 4, pageIndex * 4 + 4),
      totalAwards: group.awards,
      pageIndex,
      pageCount,
    }))
  })
  const coachPanelIndex = isTitleOnly || wrapped.hideCoachPanel ? null : 2
  const boatPanelIndex = isTitleOnly ? 2 : (wrapped.hideCoachPanel ? 2 : 3)
  const titlePanelIndex = isTitleOnly ? 2 : boatPanelIndex + 1
  const awardPanelStartIndex = awardPages.length > 0 ? titlePanelIndex + 1 : null
  const finalPanelIndex = awardPanelStartIndex === null
    ? titlePanelIndex + 1
    : awardPanelStartIndex + awardPages.length
  const panelCount = finalPanelIndex + 1

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (!visible) return
      const index = Number((visible.target as HTMLElement).dataset.panelIndex)
      if (Number.isInteger(index)) setActivePanel(index)
    }, { threshold: [0.55, 0.72] })

    panelRefs.current.forEach(panel => {
      if (panel) observer.observe(panel)
    })
    return () => observer.disconnect()
  }, [])

  function panelRef(index: number) {
    return (element: HTMLElement | null) => {
      panelRefs.current[index] = element
    }
  }

  function goToPanel(index: number) {
    triggerHaptic('light')
    panelRefs.current[index]?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  async function buildPreview(): Promise<{ blob: Blob; url: string }> {
    if (shareStyle === 'photo' && !photoUrl) {
      throw new Error('請先從手機選擇一張照片。')
    }
    const blob = await createWrappedCard(
      wrapped,
      {
        photoUrl: shareStyle === 'photo' ? photoUrl : null,
        photoOffsetY,
      },
    )
    const url = URL.createObjectURL(blob)
    setPreviewBlob(blob)
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current)
      return url
    })
    return { blob, url }
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') return
      setPhotoUrl(reader.result)
      setPhotoOffsetY(0)
      setShareStyle('photo')
      setShareMessage(null)
    }
    reader.onerror = () => setShareMessage('照片讀取失敗，請重新選擇。')
    reader.readAsDataURL(file)
    event.target.value = ''
  }

  function handlePhotoPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (shareStyle !== 'photo' || !photoUrl) return
    event.currentTarget.setPointerCapture(event.pointerId)
    photoDragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startOffset: photoOffsetY,
    }
  }

  function handlePhotoPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = photoDragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const height = Math.max(event.currentTarget.getBoundingClientRect().height, 1)
    const nextOffset = drag.startOffset + ((event.clientY - drag.startY) / height) * 4
    setPhotoOffsetY(Math.max(-1, Math.min(1, nextOffset)))
  }

  function handlePhotoPointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    if (photoDragRef.current?.pointerId !== event.pointerId) return
    photoDragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  async function openNativeShare(blob: Blob): Promise<boolean> {
    const safeName = storyName.toLocaleLowerCase('en-US').replace(/[^\p{L}\p{N}]+/gu, '-')
    const file = new File([blob], `es-wake-${wrapped.year}-${safeName}.png`, { type: 'image/png' })
    const shareData = {
      files: [file],
      title: `${storyName}'s ${wrapped.year} ES Wake`,
      text: isHousehold
        ? `${wrapped.riderBreakdown.map(rider => `${rider.name}：${rider.title}`).join('、')}`
        : `我的 ${wrapped.year} ES Wake 年度稱號：${wrapped.title}`,
    }
    if (typeof navigator.share !== 'function' || !navigator.canShare?.(shareData)) return false
    await navigator.share(shareData)
    return true
  }

  async function handlePreview() {
    triggerHaptic('light')
    setGenerating(true)
    setShareMessage(null)
    try {
      await buildPreview()
    } catch (error) {
      setShareMessage(error instanceof Error ? error.message : '產生圖片失敗')
    } finally {
      setGenerating(false)
    }
  }

  async function handleShare() {
    triggerHaptic('medium')
    setGenerating(true)
    setShareMessage(null)
    try {
      const { blob } = await buildPreview()
      if (!await openNativeShare(blob)) {
        setShareMessage('此瀏覽器不支援直接分享，請長按圖片儲存。')
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setShareMessage(error instanceof Error ? error.message : '分享失敗，請改用儲存圖片。')
    } finally {
      setGenerating(false)
    }
  }

  async function handleSaveFromPreview() {
    if (!previewBlob) return
    triggerHaptic('light')
    setShareMessage(null)
    try {
      if (!await openNativeShare(previewBlob)) {
        setShareMessage('請長按上方圖片，選擇「儲存圖片」。')
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setShareMessage('請長按上方圖片，選擇「儲存圖片」。')
    }
  }

  return (
    <main className={`wrapped-root ${previewControls ? 'has-preview-controls' : ''}`}>
      <style>{`
        .wrapped-root {
          --wrapped-bg: ${BACKGROUND};
          --wrapped-accent: ${ACCENT};
          --wrapped-cyan: ${CYAN};
          background: var(--wrapped-bg);
          color: #fff;
          font-family: var(--font-ui);
          min-height: 100svh;
          overflow-x: hidden;
          scroll-snap-type: y proximity;
        }
        .wrapped-progress {
          position: fixed;
          z-index: 50;
          top: calc(10px + var(--safe-area-inset-top, 0px));
          left: 18px;
          right: 18px;
          display: grid;
          grid-template-columns: repeat(${panelCount}, 1fr);
          gap: 5px;
        }
        .wrapped-progress button {
          height: 3px;
          padding: 0;
          border: 0;
          border-radius: 999px;
          background: rgba(255,255,255,.2);
          overflow: hidden;
        }
        .wrapped-progress button::after {
          content: "";
          display: block;
          width: 100%;
          height: 100%;
          background: var(--wrapped-cyan);
          transform: scaleX(0);
          transform-origin: left;
          transition: transform .35s ease;
        }
        .wrapped-progress button[data-complete="true"]::after { transform: scaleX(1); }
        .wrapped-preview-switcher {
          position: fixed;
          z-index: 60;
          top: calc(24px + var(--safe-area-inset-top, 0px));
          left: 18px;
          right: 18px;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 10px 8px 13px;
          border: 1px solid rgba(55,217,240,.22);
          border-radius: 999px;
          background: rgba(5,5,5,.9);
          backdrop-filter: blur(16px);
        }
        .wrapped-preview-switcher span {
          flex: 0 0 auto;
          color: var(--wrapped-cyan);
          font: 900 9px/1 Arial, sans-serif;
          letter-spacing: .13em;
        }
        .wrapped-preview-switcher select {
          min-width: 0;
          flex: 1;
          border: 0;
          outline: 0;
          background: transparent;
          color: #fff;
          font-size: 12px;
          font-weight: 800;
        }
        .wrapped-preview-switcher option {
          background: #111;
          color: #fff;
        }
        .wrapped-root.has-preview-controls .wrapped-panel {
          padding-top: calc(82px + var(--safe-area-inset-top, 0px));
        }
        .wrapped-panel {
          min-height: 100svh;
          padding: calc(30px + var(--safe-area-inset-top, 0px)) 24px
            calc(42px + var(--safe-area-inset-bottom, 0px));
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          scroll-snap-align: start;
          overflow: hidden;
        }
        .wrapped-panel [data-reveal] {
          opacity: 0;
          transform: translate3d(0, 18px, 0);
        }
        .wrapped-panel[data-active="true"] [data-reveal] {
          animation: wrapped-reveal .58s cubic-bezier(.2,.8,.2,1) both;
        }
        .wrapped-panel[data-active="true"] [data-reveal="late"] {
          animation-delay: .16s;
        }
        @keyframes wrapped-reveal {
          from { opacity: 0; transform: translate3d(0, 18px, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .wrapped-panel::after {
          content: "";
          position: absolute;
          width: 440px;
          height: 440px;
          border: 1px solid rgba(55,217,240,.22);
          border-radius: 50%;
          right: -260px;
          top: 18%;
          box-shadow:
            0 0 0 74px rgba(55,217,240,.045),
            0 0 0 148px rgba(55,217,240,.022);
          pointer-events: none;
        }
        .wrapped-brand {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          gap: 10px;
          font: 800 11px/1 Arial, sans-serif;
          letter-spacing: .13em;
        }
        .wrapped-brand img { width: 34px; height: 34px; object-fit: contain; }
        .wrapped-kicker {
          color: var(--wrapped-accent);
          font: 800 12px/1.2 Arial, sans-serif;
          letter-spacing: .14em;
          text-transform: uppercase;
          margin-bottom: 20px;
        }
        .wrapped-display {
          position: relative;
          z-index: 1;
          font-family: Arial Black, Arial, var(--font-ui);
          font-size: clamp(62px, 22vw, 108px);
          font-weight: 900;
          letter-spacing: -.075em;
          line-height: .82;
          margin: 0;
          overflow-wrap: anywhere;
        }
        .wrapped-display.small { font-size: clamp(52px, 18vw, 88px); }
        .wrapped-display.household {
          font-size: clamp(48px, 16.5vw, 82px);
          line-height: .84;
        }
        .wrapped-household-name-secondary {
          color: #fff;
          white-space: nowrap;
        }
        .wrapped-household-cover {
          position: relative;
          z-index: 1;
          display: grid;
          margin: 0;
          font-family: Arial Black, Arial, var(--font-ui);
          font-weight: 900;
          letter-spacing: -.065em;
          line-height: .82;
        }
        .wrapped-household-cover span {
          display: block;
          font-size: clamp(54px, 18vw, 88px);
          overflow-wrap: normal;
          word-break: keep-all;
        }
        .wrapped-household-cover i {
          margin: 7px 0;
          color: rgba(255,255,255,.35);
          font: 900 20px/1 Arial, sans-serif;
          font-style: normal;
          letter-spacing: 0;
        }
        .wrapped-household-cover em {
          display: block;
          margin-top: 18px;
          color: var(--wrapped-cyan);
          font: 900 clamp(27px, 9vw, 42px)/.9 Arial Black, Arial, sans-serif;
          font-style: normal;
          letter-spacing: -.045em;
        }
        .wrapped-subtitle {
          position: relative;
          z-index: 1;
          margin: 24px 0 0;
          max-width: 320px;
          color: rgba(255,255,255,.66);
          font-size: 17px;
          line-height: 1.55;
        }
        .wrapped-footnote {
          display: block;
          margin-top: 24px;
          color: rgba(255,255,255,.4);
          font: 700 11px/1.4 Arial, sans-serif;
          letter-spacing: .12em;
        }
        .wrapped-crew-secondary {
          display: block;
          margin-top: 14px;
          color: rgba(255,255,255,.62);
          font-size: .42em;
          letter-spacing: -.02em;
          line-height: 1.1;
        }
        .wrapped-coach-panel {
          background:
            radial-gradient(circle at 0 48%, rgba(55,217,240,.08), transparent 48%),
            var(--wrapped-bg);
        }
        .wrapped-coach-content {
          position: relative;
          z-index: 1;
          width: min(100%, 430px);
          margin: 14px auto 8px;
        }
        .wrapped-coach-heading {
          display: flex;
          align-items: baseline;
          gap: 10px;
          margin: 0 0 16px;
          font: 900 clamp(30px, 10vw, 46px)/.9 Arial Black, Arial, var(--font-ui);
          letter-spacing: -.055em;
        }
        .wrapped-coach-heading strong {
          color: var(--wrapped-cyan);
          font-size: 1.35em;
        }
        .wrapped-household-heading {
          margin: 0 0 22px;
          font: 900 clamp(32px, 11vw, 50px)/.9 Arial Black, Arial, var(--font-ui);
          letter-spacing: -.06em;
        }
        .wrapped-household-heading span { color: var(--wrapped-cyan); }
        .wrapped-household-grid {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
          width: min(100%, 430px);
        }
        .wrapped-household-card {
          min-width: 0;
          padding: 16px 14px;
          border: 1px solid rgba(55,217,240,.22);
          border-radius: 18px;
          background: rgba(255,255,255,.04);
        }
        .wrapped-household-card h3 {
          margin: 0;
          overflow: hidden;
          color: var(--wrapped-cyan);
          font: 900 18px/1 Arial, var(--font-ui);
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .wrapped-household-card strong {
          display: block;
          margin-top: 20px;
          font: 900 clamp(30px, 10vw, 46px)/.85 Arial Black, Arial, sans-serif;
          letter-spacing: -.06em;
        }
        .wrapped-household-card > span {
          display: block;
          margin-top: 8px;
          color: rgba(255,255,255,.45);
          font: 750 10px/1.35 Arial, var(--font-ui);
          letter-spacing: .06em;
        }
        .wrapped-household-card .wrapped-metric-unit {
          display: inline;
          margin-left: 5px;
          color: rgba(255,255,255,.5);
          font: 850 .34em/1 Arial, sans-serif;
          letter-spacing: .04em;
        }
        .wrapped-household-card dl {
          display: grid;
          gap: 7px;
          margin: 18px 0 0;
        }
        .wrapped-household-card dl div {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          padding-top: 7px;
          border-top: 1px solid rgba(255,255,255,.08);
        }
        .wrapped-household-card dt {
          color: rgba(255,255,255,.4);
          font-size: 9px;
          font-weight: 750;
        }
        .wrapped-household-card dd {
          margin: 0;
          font-size: 10px;
          font-weight: 850;
          text-align: right;
        }
        .wrapped-household-total {
          margin: 16px 2px 0;
          color: rgba(255,255,255,.38);
          font-size: 10px;
          letter-spacing: .04em;
        }
        .wrapped-household-title-list {
          position: relative;
          z-index: 1;
          display: grid;
          gap: 10px;
          width: min(100%, 430px);
        }
        .wrapped-household-title-card {
          padding: 16px 17px;
          border: 1px solid rgba(55,217,240,.2);
          border-radius: 18px;
          background: rgba(255,255,255,.035);
        }
        .wrapped-household-title-card b {
          color: rgba(255,255,255,.55);
          font-size: 11px;
        }
        .wrapped-household-title-card strong {
          display: block;
          margin-top: 8px;
          color: var(--wrapped-cyan);
          font: 900 clamp(23px, 7vw, 34px)/1 Arial Black, Arial, var(--font-ui);
          letter-spacing: -.045em;
        }
        .wrapped-household-title-card p {
          margin: 9px 0 0;
          color: rgba(255,255,255,.58);
          font-size: 11px;
          line-height: 1.45;
        }
        .wrapped-household-title-list.is-story {
          gap: 0;
          border-top: 1px solid rgba(255,255,255,.12);
        }
        .wrapped-household-title-list.is-story .wrapped-household-title-card {
          padding: 21px 2px;
          border: 0;
          border-bottom: 1px solid rgba(255,255,255,.12);
          border-radius: 0;
          background: transparent;
        }
        .wrapped-coach-list {
          display: grid;
          gap: 7px;
        }
        .wrapped-coach-row {
          display: grid;
          grid-template-columns: 22px minmax(0, 1fr) auto;
          align-items: center;
          gap: 9px;
          min-height: 43px;
          padding: 7px 10px;
          border: 1px solid rgba(255,255,255,.1);
          border-radius: 12px;
          background: rgba(255,255,255,.035);
        }
        .wrapped-coach-rank {
          color: rgba(255,255,255,.32);
          font: 800 10px/1 Arial, sans-serif;
        }
        .wrapped-coach-name-line {
          display: flex;
          align-items: center;
          gap: 7px;
          min-width: 0;
        }
        .wrapped-coach-name {
          overflow: hidden;
          color: #fff;
          font-size: 14px;
          font-weight: 850;
          line-height: 1.1;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .wrapped-rider-badge {
          flex: 0 0 auto;
          padding: 3px 6px;
          border-radius: 999px;
          background: rgba(55,217,240,.13);
          color: var(--wrapped-cyan);
          font-size: 9px;
          font-weight: 800;
        }
        .wrapped-coach-track {
          height: 3px;
          margin-top: 7px;
          border-radius: 999px;
          background: rgba(255,255,255,.09);
          overflow: hidden;
        }
        .wrapped-coach-track span {
          display: block;
          height: 100%;
          min-width: 4px;
          border-radius: inherit;
          background: var(--wrapped-cyan);
        }
        .wrapped-coach-stats {
          text-align: right;
          white-space: nowrap;
        }
        .wrapped-coach-stats strong {
          display: block;
          font: 900 14px/1 Arial, sans-serif;
        }
        .wrapped-coach-stats strong small {
          color: rgba(255,255,255,.48);
          font-size: 8px;
          letter-spacing: .04em;
        }
        .wrapped-coach-stats span {
          display: block;
          margin-top: 4px;
          color: rgba(255,255,255,.42);
          font-size: 9px;
          font-weight: 700;
        }
        .wrapped-coach-list.is-dense {
          gap: 5px;
        }
        .wrapped-coach-list.is-dense .wrapped-coach-row {
          min-height: 36px;
          padding-block: 5px;
        }
        .wrapped-household-coach-groups {
          display: grid;
          gap: 14px;
        }
        .wrapped-household-coach-group {
          padding: 13px 14px;
          border: 1px solid rgba(255,255,255,.1);
          border-radius: 15px;
          background: rgba(255,255,255,.035);
        }
        .wrapped-household-coach-group header {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 10px;
        }
        .wrapped-household-coach-group header b {
          color: var(--wrapped-cyan);
          font-size: 17px;
        }
        .wrapped-household-coach-group header span {
          color: rgba(255,255,255,.5);
          font: 800 10px/1 Arial, sans-serif;
          letter-spacing: .06em;
        }
        .wrapped-household-coach-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 6px;
        }
        .wrapped-household-coach-chip {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          min-width: 0;
          padding-top: 7px;
          border-top: 1px solid rgba(255,255,255,.07);
          gap: 5px;
        }
        .wrapped-household-coach-chip b {
          overflow: hidden;
          font-size: 11px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .wrapped-household-coach-chip span {
          flex: 0 0 auto;
          color: rgba(255,255,255,.48);
          font: 750 9px/1 Arial, sans-serif;
        }
        .wrapped-coach-note {
          margin: 10px 2px 0;
          color: rgba(255,255,255,.36);
          font-size: 9px;
          line-height: 1.35;
          letter-spacing: .04em;
        }
        .wrapped-accent { color: var(--wrapped-accent); }
        .wrapped-cyan { color: var(--wrapped-cyan); }
        .wrapped-water-panel .wrapped-accent { color: var(--wrapped-cyan); }
        .wrapped-boat-panel {
          background:
            radial-gradient(circle at 100% 25%, rgba(55,217,240,.07), transparent 42%),
            var(--wrapped-bg);
        }
        .wrapped-scroll-hint {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          min-height: 64px;
          padding: 20px 0 4px;
          border: 0;
          border-radius: 0;
          background: transparent;
          color: rgba(255,255,255,.38);
          font: 700 9px/1 Arial, sans-serif;
          letter-spacing: .16em;
        }
        .wrapped-scroll-hint b {
          font-size: 14px;
          font-weight: 500;
        }
        .wrapped-scroll-hint em {
          font: 800 9px/1 Arial, sans-serif;
          font-style: normal;
          letter-spacing: .16em;
        }
        .wrapped-scroll-hint.is-initial {
          color: rgba(255,255,255,.68);
        }
        .wrapped-scroll-hint.is-initial b {
          color: var(--wrapped-cyan);
          animation: wrapped-swipe-up 1.5s cubic-bezier(.2,.8,.2,1) infinite;
        }
        .wrapped-scroll-hint span {
          width: 42px;
          height: 1px;
          background: currentColor;
          animation: wrapped-pulse 1.6s ease-in-out infinite;
          transform-origin: left;
        }
        @keyframes wrapped-pulse {
          0%, 100% { transform: scaleX(.45); opacity: .45; }
          50% { transform: scaleX(1); opacity: 1; }
        }
        @keyframes wrapped-swipe-up {
          0%, 100% { transform: translate3d(0, 4px, 0); opacity: .45; }
          50% { transform: translate3d(0, -3px, 0); opacity: 1; }
        }
        .wrapped-ratio {
          position: relative;
          z-index: 1;
          width: min(100%, 360px);
          margin-top: 32px;
        }
        .wrapped-ratio-line {
          height: 10px;
          border-radius: 999px;
          background: rgba(255,255,255,.12);
          overflow: hidden;
          margin-bottom: 12px;
        }
        .wrapped-ratio-line span {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: var(--wrapped-accent);
        }
        .wrapped-ratio-label {
          display: flex;
          justify-content: space-between;
          color: rgba(255,255,255,.56);
          font: 700 12px/1 Arial, sans-serif;
          letter-spacing: .08em;
        }
        .wrapped-awards-panel {
          background:
            radial-gradient(circle at 92% 14%, rgba(55,217,240,.13), transparent 38%),
            #050505;
        }
        .wrapped-awards-heading {
          position: relative;
          z-index: 1;
          margin: 0 0 18px;
          overflow-wrap: anywhere;
          font: 900 clamp(38px, 12vw, 58px)/.86 Arial Black, Arial, var(--font-ui);
          letter-spacing: -.065em;
        }
        .wrapped-awards-heading span {
          display: inline-block;
          color: var(--wrapped-cyan);
          font-size: 1.12em;
          line-height: .84;
        }
        .wrapped-awards-summary {
          position: relative;
          z-index: 1;
          margin: 0 0 16px;
          color: rgba(255,255,255,.48);
          font: 800 10px/1.4 Arial, var(--font-ui);
          letter-spacing: .08em;
        }
        .wrapped-medal-summary {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          gap: 13px;
          width: fit-content;
          padding: 10px 0;
          color: rgba(255,255,255,.78);
          font: 900 13px/1 Arial, var(--font-ui);
        }
        .wrapped-medal-summary img {
          width: 34px;
          height: 34px;
          object-fit: contain;
        }
        .wrapped-medal-summary span { white-space: nowrap; }
        .wrapped-medal-summary b { color: #fff; }
        .wrapped-household-medals {
          width: 100%;
          margin-top: 10px;
          padding-top: 9px;
          border-top: 1px solid rgba(255,255,255,.16);
        }
        .wrapped-household-medals div {
          display: grid;
          grid-template-columns: minmax(0, 1fr) repeat(3, auto);
          align-items: center;
          gap: 10px;
          padding: 5px 0;
          color: rgba(255,255,255,.78);
          font: 850 11px/1 Arial, var(--font-ui);
        }
        .wrapped-household-medals b {
          overflow: hidden;
          color: var(--wrapped-cyan);
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .wrapped-household-medals span { white-space: nowrap; }
        .wrapped-rider-medals {
          display: flex;
          gap: 9px;
          margin-top: 7px;
          color: rgba(255,255,255,.78);
          font: 850 10px/1 Arial, var(--font-ui);
        }
        .wrapped-rider-medals span { white-space: nowrap; }
        .wrapped-award-single {
          position: relative;
          z-index: 1;
          width: 100%;
          margin-top: 22px;
          padding: 26px 22px 24px;
          border: 1px solid rgba(255,255,255,.16);
          border-radius: 18px;
          background:
            linear-gradient(145deg, rgba(255,255,255,.08), transparent 58%),
            rgba(255,255,255,.025);
          overflow: hidden;
        }
        .wrapped-award-single-trophy {
          display: block;
          width: 54px;
          height: 54px;
          margin-bottom: 30px;
          object-fit: contain;
        }
        .wrapped-award-single-rank {
          color: #cf9368;
          font: 900 clamp(48px, 15vw, 68px)/.82 Arial Black, Arial, var(--font-ui);
          letter-spacing: -.07em;
        }
        .wrapped-award-single[data-rank="1"] .wrapped-award-single-rank { color: #f5d56c; }
        .wrapped-award-single[data-rank="2"] .wrapped-award-single-rank { color: #d5dbe4; }
        .wrapped-award-single[data-rank="4"] .wrapped-award-single-rank { color: #fff; }
        .wrapped-award-single h3 {
          margin: 20px 0 0;
          color: #fff;
          overflow-wrap: anywhere;
          font: 900 clamp(34px, 11vw, 50px)/.9 Arial Black, Arial, var(--font-ui);
          letter-spacing: -.055em;
        }
        .wrapped-award-single .wrapped-award-division {
          margin: 15px 0 0;
          color: var(--wrapped-cyan);
          font: 850 17px/1.2 Arial, var(--font-ui);
        }
        .wrapped-award-single .wrapped-award-event {
          margin: 24px 0 0;
          padding-top: 14px;
          border-top: 1px solid rgba(255,255,255,.18);
          color: rgba(255,255,255,.78);
          font-size: 13px;
          font-weight: 800;
          line-height: 1.4;
        }
        .wrapped-award-single .wrapped-award-date {
          margin: 8px 0 0;
          color: rgba(255,255,255,.48);
          font: 750 10px/1.3 Arial, var(--font-ui);
          letter-spacing: .08em;
        }
        .wrapped-award-list {
          position: relative;
          z-index: 1;
          display: grid;
          gap: 0;
          padding-right: 0;
        }
        .wrapped-award-row {
          display: grid;
          grid-template-columns: 62px minmax(0, 1fr);
          gap: 12px;
          padding: 14px 5px 14px 11px;
          border: 0;
          border-top: 1px solid rgba(255,255,255,.15);
          border-left: 3px solid rgba(255,255,255,.22);
          background: transparent;
        }
        .wrapped-award-row:last-child { border-bottom: 1px solid rgba(255,255,255,.15); }
        .wrapped-award-row.rank-1 { border-left-color: #f5d56c; }
        .wrapped-award-row.rank-2 { border-left-color: #d5dbe4; }
        .wrapped-award-row.rank-3 { border-left-color: #cf9368; }
        .wrapped-award-row > strong {
          color: rgba(255,255,255,.65);
          font: 900 27px/.9 Arial Black, Arial, sans-serif;
          letter-spacing: -.04em;
        }
        .wrapped-award-row.rank-1 > strong { color: #f5d56c; }
        .wrapped-award-row.rank-2 > strong { color: #d5dbe4; }
        .wrapped-award-row.rank-3 > strong { color: #cf9368; }
        .wrapped-award-row div { min-width: 0; }
        .wrapped-award-row span,
        .wrapped-award-row small { display: block; }
        .wrapped-award-row span {
          color: var(--wrapped-cyan);
          font: 850 11px/1.25 Arial, var(--font-ui);
        }
        .wrapped-award-row small {
          margin-top: 8px;
          color: rgba(255,255,255,.62);
          font-size: 9px;
          line-height: 1.35;
        }
        .wrapped-awards-page-count {
          margin-left: 8px;
          color: rgba(255,255,255,.42);
          white-space: nowrap;
        }
        .wrapped-final { background: #080808; }
        .wrapped-final-card {
          position: relative;
          z-index: 1;
          width: min(82vw, 350px);
          aspect-ratio: 9 / 16;
          margin: 22px auto;
          border: 1px solid rgba(255,255,255,.17);
          border-radius: 18px;
          background:
            radial-gradient(
              circle at 90% 19%,
              transparent 0 57px,
              rgba(55,217,240,.16) 58px 59px,
              transparent 60px 91px,
              rgba(55,217,240,.13) 92px 93px,
              transparent 94px 125px,
              rgba(55,217,240,.1) 126px 127px,
              transparent 128px 159px,
              rgba(55,217,240,.08) 160px 161px,
              transparent 162px 193px,
              rgba(55,217,240,.06) 194px 195px,
              transparent 196px
            ),
            var(--wrapped-bg);
          padding: 24px;
          display: flex;
          flex-direction: column;
          box-shadow: 0 24px 80px rgba(0,0,0,.5);
          overflow: hidden;
        }
        .wrapped-final-card > :not(.wrapped-final-photo) { position: relative; z-index: 2; }
        .wrapped-final-card > .wrapped-medal-summary {
          width: 100%;
          margin-top: 13px;
          padding-top: 13px;
          border-top: 1px solid rgba(255,255,255,.16);
        }
        .wrapped-final-card.is-household > .wrapped-medal-summary {
          gap: 9px;
          margin-top: 9px;
          padding-top: 9px;
          font-size: 11px;
        }
        .wrapped-final-card.is-household > .wrapped-medal-summary img {
          width: 27px;
          height: 27px;
        }
        .wrapped-final-card.is-household:not(.has-photo) .wrapped-final-name {
          margin-top: 8%;
          font-size: clamp(32px, 10vw, 46px);
        }
        .wrapped-final-card.is-household:not(.has-photo) .wrapped-final-award {
          margin-top: 12px;
          font-size: clamp(28px, 9vw, 38px);
        }
        .wrapped-final-card.is-household:not(.has-photo) .wrapped-household-title-list {
          gap: 7px;
          margin-top: 16px !important;
        }
        .wrapped-final-card.is-household:not(.has-photo) .wrapped-household-title-card {
          padding: 11px 13px;
          border-radius: 13px;
        }
        .wrapped-final-card.is-household:not(.has-photo) .wrapped-household-title-card strong {
          margin-top: 5px;
          font-size: 22px;
        }
        .wrapped-final-card.is-household:not(.has-photo) .wrapped-household-title-card p {
          margin-top: 5px;
          font-size: 9px;
        }
        .wrapped-household-title-minutes {
          display: block;
          margin-top: 7px;
          color: rgba(255,255,255,.45);
          font: 750 8px/1 Arial, sans-serif;
          letter-spacing: .1em;
        }
        .wrapped-final-photo {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          filter: saturate(.96) contrast(1.04) brightness(.9);
          z-index: 0;
        }
        .wrapped-final-card::after {
          content: "";
          position: absolute;
          inset: 0;
          background: transparent;
          pointer-events: none;
          z-index: 0;
        }
        .wrapped-final-card.has-photo::after {
          background: linear-gradient(
            to bottom,
            rgba(0,0,0,.58),
            rgba(0,0,0,.1) 26%,
            rgba(0,0,0,.05) 43%,
            rgba(0,0,0,.55) 64%,
            rgba(0,0,0,.98)
          );
          z-index: 1;
        }
        .wrapped-final-card.has-photo {
          cursor: grab;
          touch-action: none;
          user-select: none;
        }
        .wrapped-final-card.has-photo:active { cursor: grabbing; }
        .wrapped-final-card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .wrapped-final-card-header span {
          color: #fff;
          font: 800 10px/1 Arial, sans-serif;
          letter-spacing: .1em;
        }
        .wrapped-final-card-header img {
          width: 32px;
          height: 32px;
          object-fit: contain;
        }
        .wrapped-final-name {
          margin-top: 14%;
          font: 900 clamp(38px, 12vw, 58px)/.9 Arial Black, Arial, sans-serif;
          letter-spacing: -.07em;
        }
        .wrapped-final-award {
          color: var(--wrapped-cyan);
          font-family: Arial Black, Arial, var(--font-ui);
          font-size: clamp(38px, 12vw, 50px);
          font-weight: 900;
          letter-spacing: -.055em;
          line-height: .9;
          margin-top: 18px;
        }
        .wrapped-final-award span {
          display: block;
        }
        .wrapped-final-award[data-lines="2"] {
          font-size: clamp(32px, 10.5vw, 44px);
        }
        .wrapped-final-minutes {
          margin-top: auto;
          color: var(--wrapped-accent);
          font: 900 clamp(48px, 15vw, 76px)/.9 Arial Black, Arial, sans-serif;
          letter-spacing: -.07em;
        }
        .wrapped-final-label {
          margin-top: 8px;
          color: rgba(255,255,255,.55);
          font: 700 10px/1 Arial, sans-serif;
          letter-spacing: .13em;
        }
        .wrapped-final-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-top: 22px;
          padding: 0;
        }
        .wrapped-final-stats strong { display: block; font-size: 20px; line-height: 1; }
        .wrapped-final-stats span { display: block; margin-top: 6px; color: rgba(255,255,255,.48); font-size: 9px; letter-spacing: .1em; }
        .wrapped-final-signoff {
          margin-top: 12px;
          color: rgba(255,255,255,.74);
          font: 800 10px/1 Arial, sans-serif;
          letter-spacing: .14em;
        }
        .wrapped-final-copy {
          margin-top: 12px;
          color: rgba(255,255,255,.78);
          font-size: 11px;
          font-weight: 750;
          line-height: 1.45;
          overflow-wrap: anywhere;
        }
        .wrapped-final-title-only-content {
          display: flex;
          flex: 1;
          flex-direction: column;
          padding-top: 13%;
        }
        .wrapped-final-title-only-content .wrapped-final-copy {
          max-width: 280px;
          font-size: 14px;
          line-height: 1.55;
        }
        .wrapped-final-title-only-content .wrapped-final-signoff {
          margin-top: auto;
        }
        .wrapped-final-card.has-photo .wrapped-final-title-only-content {
          flex: 0 0 auto;
          margin-top: auto;
          padding-top: 0;
        }
        .wrapped-final-card.has-photo .wrapped-final-title-only-content .wrapped-final-signoff {
          margin-top: 22px;
        }
        .wrapped-final-photo-content {
          position: relative;
          z-index: 1;
          margin-top: auto;
        }
        .wrapped-final-photo-kicker {
          color: rgba(255,255,255,.74);
          font: 800 11px/1 Arial, sans-serif;
          letter-spacing: .12em;
        }
        .wrapped-final-photo-content .wrapped-final-award {
          margin-top: 13px;
          font-size: clamp(29px, 9.5vw, 40px);
          text-shadow: 0 3px 18px rgba(0,0,0,.95);
        }
        .wrapped-final-photo-content .wrapped-final-award[data-lines="2"] {
          font-size: clamp(26px, 8.5vw, 35px);
        }
        .wrapped-final-photo-content .wrapped-final-copy {
          max-width: 290px;
          margin-top: 11px;
          color: rgba(255,255,255,.92);
          font-size: 11px;
          line-height: 1.45;
          text-shadow: 0 2px 12px rgba(0,0,0,.95);
        }
        .wrapped-final-photo-content .wrapped-final-minutes {
          margin-top: 17px;
          font-size: clamp(46px, 14vw, 64px);
        }
        .wrapped-final-household-photo-stats {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          margin-top: 16px;
        }
        .wrapped-final-household-photo-stats div {
          padding-top: 10px;
          border-top: 1px solid rgba(255,255,255,.25);
        }
        .wrapped-final-household-photo-stats b,
        .wrapped-final-household-photo-stats strong,
        .wrapped-final-household-photo-stats span,
        .wrapped-final-household-photo-stats em,
        .wrapped-final-household-photo-stats p {
          display: block;
        }
        .wrapped-final-household-photo-stats b {
          color: rgba(255,255,255,.92);
          font-size: 11px;
        }
        .wrapped-final-household-photo-stats strong {
          margin-top: 5px;
          font: 900 24px/1 Arial, sans-serif;
        }
        .wrapped-final-household-photo-stats span {
          margin-top: 4px;
          color: rgba(255,255,255,.56);
          font-size: 8px;
          letter-spacing: .1em;
        }
        .wrapped-final-household-photo-stats em {
          margin-top: 9px;
          color: var(--wrapped-cyan);
          font: 900 14px/1.08 Arial, var(--font-ui);
          font-style: normal;
        }
        .wrapped-final-household-photo-stats p {
          display: -webkit-box;
          margin: 5px 0 0;
          color: rgba(255,255,255,.82);
          font-size: 8px;
          font-weight: 700;
          line-height: 1.35;
          overflow: hidden;
          overflow-wrap: anywhere;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }
        .wrapped-final-card:not(.has-photo) .wrapped-final-award {
          opacity: 0;
          clip-path: inset(0 0 100% 0);
          transform: translate3d(0, 12px, 0);
        }
        .wrapped-panel[data-active="true"] .wrapped-final-card:not(.has-photo) .wrapped-final-award {
          animation: wrapped-poster-title .42s .12s cubic-bezier(.16,.8,.24,1) both;
        }
        .wrapped-final-card:not(.has-photo) .wrapped-final-minutes {
          opacity: 0;
          transform: translate3d(0, 10px, 0);
        }
        .wrapped-panel[data-active="true"] .wrapped-final-card:not(.has-photo) .wrapped-final-minutes {
          animation: wrapped-poster-number .34s .27s cubic-bezier(.2,.8,.2,1) both;
        }
        @keyframes wrapped-poster-title {
          from {
            opacity: 0;
            clip-path: inset(0 0 100% 0);
            transform: translate3d(0, 12px, 0);
          }
          to {
            opacity: 1;
            clip-path: inset(0 0 0 0);
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes wrapped-poster-number {
          from { opacity: 0; transform: translate3d(0, 10px, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .wrapped-share-editor {
          position: relative;
          z-index: 2;
          width: min(100%, 390px);
          margin: 0 auto 12px;
        }
        .wrapped-photo-position-hint {
          margin: 0 0 9px;
          color: rgba(255,255,255,.48);
          text-align: center;
          font-size: 11px;
          letter-spacing: .03em;
        }
        .wrapped-photo-controls {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .wrapped-photo-picker {
          display: block;
          padding: 10px 14px;
          border: 1px solid rgba(255,255,255,.18);
          border-radius: 999px;
          color: #fff;
          text-align: center;
          font-size: 12px;
          font-weight: 750;
          cursor: pointer;
        }
        .wrapped-photo-picker input { display: none; }
        .wrapped-photo-controls > :only-child { grid-column: 1 / -1; }
        .wrapped-photo-remove {
          padding: 10px 14px;
          border: 1px solid rgba(255,255,255,.18);
          border-radius: 999px;
          background: transparent;
          color: #fff;
          font-size: 12px;
          font-weight: 750;
        }
        .wrapped-title-panel {
          background: var(--wrapped-bg);
          color: #fff;
        }
        .wrapped-title-panel::after {
          border-color: rgba(55,217,240,.38);
          box-shadow:
            0 0 0 74px rgba(55,217,240,.07),
            0 0 0 148px rgba(55,217,240,.035);
        }
        .wrapped-title-panel .wrapped-kicker { color: rgba(255,255,255,.58); }
        .wrapped-title-panel .wrapped-cyan { color: var(--wrapped-cyan); }
        .wrapped-title-panel .wrapped-subtitle { color: rgba(255,255,255,.68); }
        .wrapped-title-panel .wrapped-subtitle strong { color: #fff; }
        .wrapped-title-panel .wrapped-scroll-hint { color: rgba(255,255,255,.38); }
        .wrapped-title-word {
          clip-path: inset(0 0 100% 0);
          transform: translate3d(0, 18px, 0);
        }
        .wrapped-title-panel[data-active="true"] .wrapped-title-word {
          animation: wrapped-title-reveal .68s .12s cubic-bezier(.16,.8,.24,1) both;
        }
        @keyframes wrapped-title-reveal {
          from { clip-path: inset(0 0 100% 0); transform: translate3d(0, 18px, 0); }
          to { clip-path: inset(0 0 0 0); transform: translate3d(0, 0, 0); }
        }
        .wrapped-actions {
          position: relative;
          z-index: 1;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          width: min(100%, 390px);
          margin: 0 auto;
        }
        .wrapped-action {
          min-height: 48px;
          border: 1px solid rgba(255,255,255,.18);
          border-radius: 999px;
          background: transparent;
          color: #fff;
          font-weight: 800;
        }
        .wrapped-action.primary { background: var(--wrapped-accent); color: #050505; border-color: var(--wrapped-accent); }
        .wrapped-action:disabled { opacity: .55; }
        .wrapped-back {
          position: relative;
          z-index: 1;
          display: block;
          margin: 18px auto 0;
          color: rgba(255,255,255,.48);
          text-align: center;
          text-decoration: none;
          font-size: 12px;
        }
        .wrapped-message { margin: 10px 0 0; color: rgba(255,255,255,.6); text-align: center; font-size: 12px; }
        .wrapped-preview {
          position: fixed;
          inset: 0;
          z-index: 100;
          background: rgba(0,0,0,.94);
          padding: calc(20px + var(--safe-area-inset-top, 0px)) 20px
            calc(20px + var(--safe-area-inset-bottom, 0px));
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }
        .wrapped-preview img {
          max-width: min(82vw, 380px);
          max-height: 78svh;
          border-radius: 18px;
          box-shadow: 0 16px 70px rgba(0,0,0,.7);
        }
        .wrapped-preview p { color: rgba(255,255,255,.65); font-size: 13px; margin: 12px 0; }
        .wrapped-preview-actions { display: flex; gap: 10px; }
        .wrapped-preview-actions a, .wrapped-preview-actions button {
          border-radius: 999px;
          padding: 11px 20px;
          border: 1px solid rgba(255,255,255,.22);
          background: #fff;
          color: #050505;
          text-decoration: none;
          font-weight: 800;
          font-size: 13px;
        }
        @media (prefers-reduced-motion: reduce) {
          .wrapped-panel [data-reveal] {
            opacity: 1;
            transform: none;
          }
          .wrapped-panel[data-active="true"] [data-reveal],
          .wrapped-title-panel[data-active="true"] .wrapped-title-word,
          .wrapped-panel[data-active="true"] .wrapped-final-card:not(.has-photo) .wrapped-final-award,
          .wrapped-panel[data-active="true"] .wrapped-final-card:not(.has-photo) .wrapped-final-minutes,
          .wrapped-scroll-hint.is-initial b,
          .wrapped-scroll-hint span {
            animation: none;
          }
          .wrapped-title-word {
            clip-path: none;
            transform: none;
          }
          .wrapped-final-card:not(.has-photo) .wrapped-final-award,
          .wrapped-final-card:not(.has-photo) .wrapped-final-minutes {
            opacity: 1;
            clip-path: none;
            transform: none;
          }
          .wrapped-progress button::after { transition: none; }
        }
      `}</style>

      <nav className="wrapped-progress" aria-label="年度回顧頁面進度">
        {Array.from({ length: panelCount }, (_, index) => (
          <button
            key={index}
            type="button"
            data-complete={activePanel >= index}
            aria-label={`前往第 ${index + 1} 頁`}
            aria-current={activePanel === index ? 'step' : undefined}
            onClick={() => goToPanel(index)}
          />
        ))}
      </nav>

      {previewControls && (
        <label className="wrapped-preview-switcher">
          <span>ADMIN · PREVIEW</span>
          <select
            aria-label="切換會員年度回顧預覽"
            value={previewControls.selectedMemberId}
            onChange={event => previewControls.onSelect(event.target.value)}
          >
            {previewControls.options.map(option => (
              <option key={option.member_id} value={option.member_id}>
                {option.display_name}{option.is_published ? ' · LIVE' : ''}
              </option>
            ))}
          </select>
        </label>
      )}

      <section
        ref={panelRef(0)}
        data-panel-index="0"
        data-active={activePanel === 0}
        className="wrapped-panel"
      >
        <BrandMark />
        <div data-reveal>
          <div className="wrapped-kicker">ES Wake · {wrapped.year}</div>
          {isHousehold ? (
            <h1 className="wrapped-display household">
              {wrapped.riderBreakdown[0]?.name.toLocaleUpperCase('en-US')}<br />
              <span className="wrapped-household-name-secondary">
                &amp; {wrapped.riderBreakdown[1]?.name.toLocaleUpperCase('en-US')}’S
              </span><br />
              YEAR ON<br />
              <span className="wrapped-cyan">THE WATER.</span>
            </h1>
          ) : isTitleOnly ? (
            <h1 className="wrapped-display">
              {storyName}’S<br />
              2026<br />
              <span className="wrapped-cyan">TITLE.</span>
            </h1>
          ) : (
            <h1 className="wrapped-display">
              {storyName}’S<br />
              YEAR ON<br />
              <span className="wrapped-cyan">THE WATER.</span>
            </h1>
          )}
        </div>
        <div data-reveal="late"><ScrollHint initial onNext={() => goToPanel(1)} /></div>
      </section>

      <section
        ref={panelRef(1)}
        data-panel-index="1"
        data-active={activePanel === 1}
        className="wrapped-panel wrapped-water-panel"
      >
        <BrandMark />
        <div data-reveal>
          <div className="wrapped-kicker">Time on the water</div>
          {isHousehold && shareStyle === 'photo' && photoUrl ? (
            <div className="wrapped-final-photo-content">
              <div className="wrapped-final-photo-kicker">{storyName} · {wrapped.year}</div>
              <div className="wrapped-final-award">
                <span>RIDE TOGETHER</span>
              </div>
              <div className="wrapped-final-household-photo-stats">
                {wrapped.riderBreakdown.map((rider, index) => (
                  <div key={rider.name}>
                    <b>{rider.name}</b>
                    <strong>
                      {(animatedRiderMinutes[index] ?? rider.waterMinutes).toLocaleString('en-US')}
                    </strong>
                    <span>MINUTES</span>
                  </div>
                ))}
              </div>
            </div>
          ) : isHousehold ? (
            <>
              <h2 className="wrapped-household-heading">
                <span>2</span> RIDERS
              </h2>
              <div className="wrapped-household-grid">
                {wrapped.riderBreakdown.map((rider, index) => (
                  <article className="wrapped-household-card" key={rider.name}>
                    <h3>{rider.name}</h3>
                    <strong>
                      {(animatedRiderMinutes[index] ?? rider.waterMinutes).toLocaleString('en-US')}
                      <small className="wrapped-metric-unit">MIN</small>
                    </strong>
                    <span>{rider.waterSessions} RIDES</span>
                  </article>
                ))}
              </div>
              <p className="wrapped-household-total">
                TOTAL · {wrapped.waterMinutes.toLocaleString('en-US')} MINUTES
              </p>
            </>
          ) : (
            <>
              <h2 className="wrapped-display wrapped-accent">
                {animatedMinutes.toLocaleString('en-US')}
              </h2>
              <p className="wrapped-subtitle">
                MINUTES<br />
                <strong style={{ color: '#fff' }}>
                  {wrapped.waterHours} HOURS · {wrapped.waterRemainingMinutes} MINUTES
                </strong>
                <span className="wrapped-footnote">
                  LAND TRAINING / {wrapped.landMinutes.toLocaleString('en-US')} MIN
                </span>
              </p>
            </>
          )}
        </div>
        <div data-reveal="late"><ScrollHint onNext={() => goToPanel(2)} /></div>
      </section>

      {coachPanelIndex !== null && (
      <section
        ref={panelRef(coachPanelIndex)}
        data-panel-index={coachPanelIndex}
        data-active={activePanel === coachPanelIndex}
        className="wrapped-panel wrapped-coach-panel"
      >
        <BrandMark />
        <div className="wrapped-coach-content" data-reveal>
          <div className="wrapped-kicker">You didn’t ride alone.</div>
          <h2 className="wrapped-coach-heading">
            {isHousehold ? (
              <><strong>YOUR</strong> CREW.</>
            ) : (
              <><strong>{wrapped.coachBreakdown.length}</strong> COACHES</>
            )}
          </h2>
          {isHousehold ? (
            <div
              className="wrapped-household-coach-groups"
              aria-label={isTimmyWoodyHousehold ? '家庭共用教練數據' : '各滑手教練數據'}
            >
              {isTimmyWoodyHousehold ? (
                <article className="wrapped-household-coach-group">
                  <header>
                    <b>TIMMY &amp; WOODY</b>
                    <span>
                      {sharedHouseholdCrew
                        .reduce((total, coach) => total + coach.minutes, 0)
                        .toLocaleString('en-US')} MIN
                    </span>
                  </header>
                  <div className="wrapped-household-coach-grid">
                    {sharedHouseholdCrew.map(coach => (
                      <div className="wrapped-household-coach-chip" key={coach.name}>
                        <b>{coach.name}</b>
                        <span>{coach.minutes.toLocaleString('en-US')}</span>
                      </div>
                    ))}
                  </div>
                </article>
              ) : wrapped.riderBreakdown.map(rider => (
                <article className="wrapped-household-coach-group" key={rider.name}>
                  <header>
                    <b>{rider.name}</b>
                    <span>
                      {rider.coachBreakdown
                        .reduce((total, coach) => total + coach.minutes, 0)
                        .toLocaleString('en-US')} MIN
                    </span>
                  </header>
                  <div className="wrapped-household-coach-grid">
                    {rider.coachBreakdown.map(coach => (
                      <div className="wrapped-household-coach-chip" key={coach.name}>
                        <b>{coach.name}</b>
                        <span>{coach.minutes.toLocaleString('en-US')}</span>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div
              className={`wrapped-coach-list ${
                wrapped.coachBreakdown.length > 6 ? 'is-dense' : ''
              }`}
              aria-label="各教練年度數據"
            >
              {wrapped.coachBreakdown.map((coach, index) => (
                <div className="wrapped-coach-row" key={coach.name}>
                  <span className="wrapped-coach-rank">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <div className="wrapped-coach-name-line">
                      <span className="wrapped-coach-name">{coach.name}</span>
                    </div>
                    <div className="wrapped-coach-track" aria-hidden="true">
                      <span style={{ width: `${coach.percent}%` }} />
                    </div>
                  </div>
                  <div className="wrapped-coach-stats">
                    <strong>
                      {coach.minutes.toLocaleString('en-US')} <small>MIN</small>
                    </strong>
                    <span>{coach.sessions} RIDES</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="wrapped-coach-note">
            MINUTES BY COACH
          </p>
        </div>
        <div data-reveal="late"><ScrollHint onNext={() => goToPanel(boatPanelIndex)} /></div>
      </section>
      )}

      {!isTitleOnly && (
      <section
        ref={panelRef(boatPanelIndex)}
        data-panel-index={boatPanelIndex}
        data-active={activePanel === boatPanelIndex}
        className="wrapped-panel wrapped-boat-panel"
      >
        <BrandMark />
        <div data-reveal>
          <div className="wrapped-kicker">Your ride</div>
          {isHousehold ? (
            <>
              <h2 className="wrapped-household-heading">
                THEIR <span>RIDES</span>
              </h2>
              <div className="wrapped-household-grid">
                {wrapped.riderBreakdown.map(rider => (
                  <article className="wrapped-household-card" key={rider.name}>
                    <h3>{rider.name}</h3>
                    <strong>{rider.boat}</strong>
                    <span>
                      {rider.boatMinutes.toLocaleString('en-US')} MINUTES · {rider.boatPercent}%
                    </span>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2 className="wrapped-display">{wrapped.boat}</h2>
              <p className="wrapped-subtitle">
                <strong style={{ color: '#fff' }}>
                  {wrapped.boatMinutes.toLocaleString('en-US')} MINUTES
                </strong>
                <span className="wrapped-footnote">
                  {wrapped.boatPercent}% OF YOUR WATER TIME
                </span>
              </p>
            </>
          )}
        </div>
        <div data-reveal="late"><ScrollHint onNext={() => goToPanel(titlePanelIndex)} /></div>
      </section>
      )}

      <section
        ref={panelRef(titlePanelIndex)}
        data-panel-index={titlePanelIndex}
        data-active={activePanel === titlePanelIndex}
        className="wrapped-panel wrapped-title-panel"
      >
        <BrandMark />
        <div data-reveal>
          <div className="wrapped-kicker">
            {isHousehold ? 'Your 2026 titles' : 'Your 2026 title'}
          </div>
          {isHousehold ? (
            <div className="wrapped-household-title-list is-story">
                {wrapped.riderBreakdown.map((rider, index) => (
                  <article className="wrapped-household-title-card" key={rider.name}>
                    <b>{String(index + 1).padStart(2, '0')} · {rider.name}</b>
                    <strong>{rider.title}</strong>
                    <p>{rider.titleCopy}</p>
                  </article>
                ))}
            </div>
          ) : (
            <>
              <h2 className="wrapped-display small wrapped-cyan wrapped-title-word" style={{ whiteSpace: 'pre-line' }}>
                {titleLines.join('\n')}
              </h2>
              <p className="wrapped-subtitle">
                <strong>{wrapped.titleCopy}</strong>
                <span className="wrapped-footnote">
                  {wrapped.sessions} TRAINING RECORDS
                </span>
              </p>
            </>
          )}
        </div>
        <div data-reveal="late">
          <ScrollHint onNext={() => goToPanel(awardPanelStartIndex ?? finalPanelIndex)} />
        </div>
      </section>

      {awardPanelStartIndex !== null && awardPages.map((group, groupIndex) => {
        const panelIndex = awardPanelStartIndex + groupIndex
        const singleAward = group.pageCount === 1 && group.awards.length === 1
          ? group.awards[0]
          : null
        return (
          <section
            ref={panelRef(panelIndex)}
            data-panel-index={panelIndex}
            data-active={activePanel === panelIndex}
            className="wrapped-panel wrapped-awards-panel"
            key={`${group.athleteName}-${group.pageIndex}`}
          >
            <BrandMark />
            <div data-reveal>
              <div className="wrapped-kicker">Competition honors</div>
              {singleAward ? (
                <article
                  className="wrapped-award-single"
                  data-rank={singleAward.placement_rank}
                >
                  <img className="wrapped-award-single-trophy" src="/es-wake-trophy.svg" alt="" />
                  <div className="wrapped-award-single-rank">
                    {formatPlacement(singleAward.placement_rank)}
                  </div>
                  <h3>{singleAward.athlete_name}</h3>
                  <p className="wrapped-award-division">
                    {formatSport(singleAward.sport)} · {singleAward.division}
                  </p>
                  <p className="wrapped-award-event">{formatEventLabel(singleAward)}</p>
                  <p className="wrapped-award-date">{formatAwardDate(singleAward)}</p>
                </article>
              ) : (
                <>
                  <h2 className="wrapped-awards-heading">
                    {group.athleteName}<br /><span>HONORS.</span>
                  </h2>
                  <MedalSummary awards={group.totalAwards} />
                  <p className="wrapped-awards-summary">
                    DATE · WS/WB · DIVISION · MEDAL
                    {group.pageCount > 1 && (
                      <span className="wrapped-awards-page-count">
                        {group.pageIndex + 1}/{group.pageCount}
                      </span>
                    )}
                  </p>
                  <AwardRows awards={group.awards} />
                </>
              )}
            </div>
            <div data-reveal="late">
              <ScrollHint onNext={() => goToPanel(panelIndex + 1)} />
            </div>
          </section>
        )
      })}

      <section
        ref={panelRef(finalPanelIndex)}
        data-panel-index={finalPanelIndex}
        data-active={activePanel === finalPanelIndex}
        className="wrapped-panel wrapped-final"
      >
        <BrandMark />
        <div
          className={`wrapped-final-card ${isHousehold ? 'is-household' : ''} ${
            shareStyle === 'photo' && photoUrl ? 'has-photo' : ''
          }`}
          onPointerDown={handlePhotoPointerDown}
          onPointerMove={handlePhotoPointerMove}
          onPointerUp={handlePhotoPointerEnd}
          onPointerCancel={handlePhotoPointerEnd}
        >
          {shareStyle === 'photo' && photoUrl && (
            <img
              className="wrapped-final-photo"
              src={photoUrl}
              alt=""
              draggable={false}
              style={{
                transform: `translate3d(0, ${photoOffsetY * 5}%, 0) scale(1.1)`,
              }}
            />
          )}
          <div className="wrapped-final-card-header">
            <span>ES WAKE · {wrapped.year}</span>
            <img src={ES_BRAND.logoWhite} alt="ES Wake" />
          </div>
          {isTitleOnly ? (
            <div className={`wrapped-final-title-only-content ${
              shareStyle === 'photo' && photoUrl ? 'wrapped-final-photo-content' : ''
            }`}>
              <div className={shareStyle === 'photo' && photoUrl
                ? 'wrapped-final-photo-kicker'
                : 'wrapped-final-name'}>
                {wrapped.name}{shareStyle === 'photo' && photoUrl ? ` · ${wrapped.year}` : ''}
              </div>
              <div className="wrapped-final-award" data-lines={titleLines.length}>
                {titleLines.map((line, index) => <span key={`${line}-${index}`}>{line}</span>)}
              </div>
              <div className="wrapped-final-copy">{wrapped.titleCopy}</div>
              <div className="wrapped-final-minutes">0</div>
              <div className="wrapped-final-label">MINUTES ON THE WATER</div>
              <div className="wrapped-final-signoff">ES WAKE SCHOOL</div>
            </div>
          ) : isHousehold && shareStyle === 'photo' && photoUrl ? (
            <div className="wrapped-final-photo-content wrapped-final-household-photo-content">
              <div className="wrapped-final-photo-kicker">{storyName} · {wrapped.year}</div>
              <div className="wrapped-final-award">
                <span>RIDE TOGETHER.</span>
              </div>
              <div className="wrapped-final-household-photo-stats">
                {wrapped.riderBreakdown.map(rider => (
                  <div key={rider.name}>
                    <b>{rider.name}</b>
                    <strong>{rider.waterMinutes.toLocaleString('en-US')}</strong>
                    <span>MINUTES</span>
                    <em>{rider.title}</em>
                    <p>{rider.titleCopy}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : isHousehold ? (
            <>
              <div className="wrapped-final-name">{storyName}</div>
              <div className="wrapped-final-award">
                <span>RIDE</span>
                <span>TOGETHER</span>
              </div>
              <div className="wrapped-household-title-list" style={{ marginTop: 24 }}>
                {wrapped.riderBreakdown.map(rider => (
                  <div className="wrapped-household-title-card" key={rider.name}>
                    <b>{rider.name}</b>
                    <strong>{rider.title}</strong>
                    <p>{rider.titleCopy}</p>
                    <span className="wrapped-household-title-minutes">
                      {rider.waterMinutes.toLocaleString('en-US')} MINUTES
                    </span>
                    <RiderMedalSummary riderName={rider.name} awards={medalAwards} />
                  </div>
                ))}
              </div>
            </>
          ) : shareStyle === 'photo' && photoUrl ? (
            <div className="wrapped-final-photo-content">
              <div className="wrapped-final-photo-kicker">{wrapped.name} · {wrapped.year}</div>
              <div className="wrapped-final-award" data-lines={titleLines.length}>
                {titleLines.map((line, index) => <span key={`${line}-${index}`}>{line}</span>)}
              </div>
              <div className="wrapped-final-copy">{wrapped.titleCopy}</div>
              <div className="wrapped-final-minutes">
                {wrapped.waterMinutes.toLocaleString('en-US')}
              </div>
              <div className="wrapped-final-label">MINUTES ON THE WATER</div>
            </div>
          ) : (
            <>
              <div className="wrapped-final-name">{wrapped.name}</div>
              <div className="wrapped-final-award" data-lines={titleLines.length}>
                {titleLines.map((line, index) => <span key={`${line}-${index}`}>{line}</span>)}
              </div>
              <div className="wrapped-final-copy">{wrapped.titleCopy}</div>
              <div className="wrapped-final-minutes">
                {wrapped.waterMinutes.toLocaleString('en-US')}
              </div>
              <div className="wrapped-final-label">MINUTES ON THE WATER</div>
              <div className="wrapped-final-stats">
                <div><strong>{wrapped.waterSessions}</strong><span>WATER RECORDS</span></div>
                <div><strong>{wrapped.coaches.length}</strong><span>COACHES</span></div>
                <div><strong>{wrapped.boat}</strong><span>YOUR BOAT</span></div>
              </div>
              <div className="wrapped-final-signoff">RIDE TOGETHER.</div>
            </>
          )}
          {medalAwards.length > 0 && (
            isHousehold ? (
              shareStyle === 'photo' && photoUrl ? (
                <HouseholdMedalSummary
                  riders={wrapped.riderBreakdown}
                  awards={medalAwards}
                />
              ) : null
            ) : (
              <MedalSummary awards={medalAwards} />
            )
          )}
        </div>
        <div data-reveal="late">
          <div className="wrapped-share-editor">
            {photoUrl && (
              <p className="wrapped-photo-position-hint">上下拖曳照片調整位置</p>
            )}
            <div className="wrapped-photo-controls">
              <label className="wrapped-photo-picker">
                {photoUrl ? '更換照片' : '加入照片'}
                <input type="file" accept="image/*" onChange={handlePhotoChange} />
              </label>
              {photoUrl && (
                <button
                  className="wrapped-photo-remove"
                  type="button"
                  onClick={() => {
                    setPhotoUrl(null)
                    setPhotoOffsetY(0)
                    setShareStyle('type')
                    setShareMessage(null)
                  }}
                >
                  使用純文字版
                </button>
              )}
            </div>
          </div>
          <div className="wrapped-actions">
            <button className="wrapped-action primary" type="button" disabled={generating} onClick={() => void handleShare()}>
              {generating ? '產生中…' : '分享打卡卡片'}
            </button>
            <button className="wrapped-action" type="button" disabled={generating} onClick={() => void handlePreview()}>
              預覽／儲存
            </button>
          </div>
          {shareMessage && <p className="wrapped-message">{shareMessage}</p>}
          <Link className="wrapped-back" to="/liff">返回會員專區</Link>
        </div>
      </section>

      {previewUrl && (
        <div className="wrapped-preview" role="dialog" aria-modal="true" aria-label="年度打卡卡片預覽">
          <img src={previewUrl} alt={`${storyName} 的 ${wrapped.year} ES Wake 年度打卡卡片`} />
          <p>可長按圖片儲存，或開啟手機的分享／儲存選單。</p>
          <div className="wrapped-preview-actions">
            <button type="button" onClick={() => void handleSaveFromPreview()}>儲存／分享</button>
            <button type="button" onClick={() => setPreviewUrl(null)}>關閉</button>
          </div>
          {shareMessage && <p className="wrapped-message">{shareMessage}</p>}
        </div>
      )}
    </main>
  )
}

function UnavailableView({ expired = false }: { expired?: boolean }) {
  return (
    <main style={{
      minHeight: '100svh',
      background: '#050505',
      color: '#fff',
      display: 'grid',
      placeItems: 'center',
      padding: 28,
      textAlign: 'center',
    }}>
      <div>
        <img src={ES_BRAND.logoWhite} alt="ES Wake" style={{ width: 62, height: 62 }} />
        <h1 style={{ marginTop: 24, fontSize: 28 }}>
          {expired ? '2026 年度回顧已結束' : '年度回顧尚未開放'}
        </h1>
        <p style={{ color: 'rgba(255,255,255,.58)' }}>
          {expired ? '謝謝你和我們一起留下今年的浪。' : '目前僅提供指定帳號測試。'}
        </p>
        <Link to="/liff" style={{ color: ACCENT, fontWeight: 800 }}>返回會員專區</Link>
      </div>
    </main>
  )
}

export function WrappedDemoBanner({ memberId }: { memberId: string }) {
  const location = useLocation()
  const [wrapped, setWrapped] = useState<LiffMemberWrapped | null>(null)
  const campaignAvailable = useWrapped2026Availability()
  const isPreviewAdmin = WRAPPED_PREVIEW_ADMIN_MEMBER_IDS.has(memberId)

  useEffect(() => {
    if (!campaignAvailable) {
      setWrapped(null)
      return
    }
    let active = true
    void fetchLiffMemberWrapped().then((result) => {
      if (active) setWrapped(result)
    }).catch(() => {
      if (active) setWrapped(null)
    })
    return () => {
      active = false
    }
  }, [campaignAvailable, memberId])

  if (!campaignAvailable) return null
  if (!wrapped && !isPreviewAdmin) return null
  const displayName = wrapped?.display_name.toLocaleUpperCase('en-US')

  return (
    <Link
      to={{
        pathname: '/liff/wrapped',
        search: location.search,
        hash: location.hash,
      }}
      aria-label={wrapped
        ? `開啟 ${wrapped.display_name} 的 ${wrapped.year} 年度回顧`
        : '開啟 2026 會員年度回顧預覽'}
      style={{
        display: 'block',
        position: 'relative',
        overflow: 'hidden',
        margin: '18px 18px 0',
        padding: '22px 22px 24px',
        borderRadius: 22,
        border: `1px solid rgba(55,217,240,.28)`,
        background: `radial-gradient(circle at 100% 0%, rgba(55,217,240,.17), transparent 46%), ${BACKGROUND}`,
        color: '#fff',
        textDecoration: 'none',
        boxShadow: '0 14px 36px rgba(0,0,0,.2)',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: 178,
          height: 178,
          border: '1px solid rgba(55,217,240,.2)',
          borderRadius: '50%',
          right: -92,
          top: -86,
          boxShadow: '0 0 0 42px rgba(55,217,240,.04), 0 0 0 84px rgba(55,217,240,.02)',
        }}
      />
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 9 }}>
        <img
          src={ES_BRAND.logoWhite}
          alt=""
          style={{ width: 28, height: 28, objectFit: 'contain' }}
        />
        <div style={{ color: CYAN, font: '800 10px/1 Arial, sans-serif', letterSpacing: '.14em' }}>
          {wrapped ? `ES WRAPPED · ${wrapped.year}` : 'ADMIN PREVIEW · 2026'}
        </div>
      </div>
      <div style={{ position: 'relative', marginTop: 20, fontSize: 29, fontWeight: 900, lineHeight: 1.02, letterSpacing: '-.05em' }}>
        {wrapped ? (
          <>{displayName}’S YEAR<br />ON THE WATER.</>
        ) : (
          <>2026 MEMBER<br />WRAPPED PREVIEW.</>
        )}
      </div>
      <div
        style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 14,
          marginTop: 22,
          padding: '11px 16px',
          borderRadius: 999,
          background: CYAN,
          color: BACKGROUND,
          fontSize: 12,
          fontWeight: 900,
          letterSpacing: '.03em',
        }}
      >
        {wrapped ? '開啟年度回顧' : '開啟預覽'} <span aria-hidden="true">→</span>
      </div>
    </Link>
  )
}

export function WrappedDemo() {
  const campaignAvailable = useWrapped2026Availability()
  const liffId = resolveRuntimeLiffId(
    import.meta.env.VITE_LIFF_ID as string | undefined,
    import.meta.env.VITE_LIFF_MIGRATION_ID as string | undefined,
  )
  const {
    loading,
    error,
    member,
    shouldShowBindingForm,
    bindingFormProps,
    retryInit,
  } = useLiffMember({
    trackIconId: 'liff_wrapped_demo_open',
    lightMember: true,
    liffId,
  })
  const [wrapped, setWrapped] = useState<LiffMemberWrapped | null>(null)
  const [wrappedLoading, setWrappedLoading] = useState(false)
  const [wrappedChecked, setWrappedChecked] = useState(false)
  const [wrappedError, setWrappedError] = useState<string | null>(null)
  const [previewOptions, setPreviewOptions] = useState<LiffMemberWrappedPreview[]>([])
  const [previewLoading, setPreviewLoading] = useState(false)
  const [selectedPreviewMemberId, setSelectedPreviewMemberId] = useState(MING_MEMBER_ID)
  const memberId = member?.id

  useEffect(() => {
    if (!campaignAvailable) {
      setWrapped(null)
      setWrappedLoading(false)
      setWrappedChecked(true)
      return
    }
    if (!memberId) {
      setWrapped(null)
      setWrappedChecked(false)
      return
    }
    let active = true
    setWrappedLoading(true)
    setWrappedChecked(false)
    setWrappedError(null)
    void fetchLiffMemberWrapped().then((result) => {
      if (active) setWrapped(result)
    }).catch((loadError: unknown) => {
      if (!active) return
      setWrappedError(loadError instanceof Error ? loadError.message : '年度回顧載入失敗')
    }).finally(() => {
      if (active) {
        setWrappedLoading(false)
        setWrappedChecked(true)
      }
    })
    return () => {
      active = false
    }
  }, [campaignAvailable, memberId])

  useEffect(() => {
    if (!campaignAvailable) {
      setPreviewOptions([])
      setPreviewLoading(false)
      return
    }
    if (!memberId) {
      setPreviewOptions([])
      setPreviewLoading(false)
      return
    }
    let active = true
    setPreviewLoading(true)
    void fetchLiffMemberWrappedPreviews().then((previews) => {
      if (!active) return
      setPreviewOptions(previews)
      setSelectedPreviewMemberId(current =>
        previews.some(preview => preview.member_id === current)
          ? current
          : previews[0]?.member_id ?? MING_MEMBER_ID
      )
    }).catch((previewError: unknown) => {
      console.error('年度回顧預覽載入失敗', previewError)
      if (active) setPreviewOptions([])
    }).finally(() => {
      if (active) setPreviewLoading(false)
    })
    return () => {
      active = false
    }
  }, [campaignAvailable, memberId])

  if (!campaignAvailable) return <UnavailableView expired />
  if (error || wrappedError) {
    return (
      <ErrorView
        error={error || wrappedError || '年度回顧載入失敗'}
        onRetry={() => {
          if (error) void retryInit()
          else window.location.reload()
        }}
      />
    )
  }
  if (
    loading ||
    wrappedLoading ||
    (member && !wrappedChecked) ||
    (!wrapped && previewLoading)
  ) {
    return <LiffBootScreen label="準備年度回顧…" />
  }
  if (shouldShowBindingForm) return <BindingForm {...bindingFormProps} />
  const selectedPreview = previewOptions.find(
    preview => preview.member_id === selectedPreviewMemberId,
  )
  if (!member || (!wrapped && !selectedPreview)) return <UnavailableView />
  const displayedWrapped = selectedPreview ?? wrapped
  if (!displayedWrapped) return <UnavailableView />

  return (
    <WrappedStory
      key={selectedPreview?.member_id ?? member.id}
      wrapped={toWrappedViewData(displayedWrapped)}
      previewControls={previewOptions.length > 0 ? {
        options: previewOptions,
        selectedMemberId: selectedPreview?.member_id ?? member.id,
        onSelect: setSelectedPreviewMemberId,
      } : undefined}
    />
  )
}
