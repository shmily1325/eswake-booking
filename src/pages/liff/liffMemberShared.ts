import liff from '@line/liff'
import type { Member, Transaction } from './types'
export { buildLiffLoginRedirectUri, buildLiffShareUrl } from './liffUrl'

const LIFF_INIT_MAX_ATTEMPTS = 3
const LIFF_INIT_RETRY_DELAYS_MS = [400, 800]
export const LIFF_INIT_FAST_RETRY_DELAYS_MS = [200, 400]
/** init 後 LINE WebView 橋接就緒前，isLoggedIn 可能短暫回 false */
const LIFF_LOGIN_POLL_DELAYS_MS = [100, 200, 400, 800, 1200, 1600, 2000]

let liffInitId: string | null = null
let liffInitPromise: Promise<void> | null = null

export const LIFF_MEMBER_ENDPOINT_PATH = '/liff'

function sleep(ms: number) {
  return new Promise<void>(resolve => setTimeout(resolve, ms))
}

export function unknownErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message
  return fallback
}

export async function initLiffSdk(
  liffId: string,
  options?: { retryDelaysMs?: number[] },
): Promise<void> {
  if (liffInitPromise && liffInitId === liffId) {
    return liffInitPromise
  }

  const retryDelays = options?.retryDelaysMs ?? LIFF_INIT_RETRY_DELAYS_MS
  const currentPromise = (async () => {
    let lastErr: unknown
    for (let attempt = 0; attempt < LIFF_INIT_MAX_ATTEMPTS; attempt++) {
      try {
        await liff.init({ liffId })
        return
      } catch (e) {
        lastErr = e
        if (attempt < LIFF_INIT_MAX_ATTEMPTS - 1) {
          const delay = retryDelays[attempt] ?? 600
          console.warn(`LIFF init 第 ${attempt + 1} 次失敗，${delay}ms 後重試`, e)
          await sleep(delay)
        }
      }
    }
    throw lastErr
  })()

  liffInitId = liffId
  liffInitPromise = currentPromise
  try {
    await currentPromise
  } catch (error) {
    if (liffInitPromise === currentPromise) {
      liffInitId = null
      liffInitPromise = null
    }
    throw error
  }
}

export type EnsureLiffLoggedInResult = 'logged_in' | 'login_redirect'

/**
 * init 完成後確認登入狀態。
 * LINE 內建瀏覽器：輪詢 isLoggedIn（冷啟動常短暫 false），不自動 reload，
 * 避免 WebView 在重新載入文件時出現白屏。
 * 外部瀏覽器：才走 liff.login()。
 */
export async function ensureLiffLoggedIn(): Promise<EnsureLiffLoggedInResult> {
  if (liff.isLoggedIn()) return 'logged_in'

  for (const delay of LIFF_LOGIN_POLL_DELAYS_MS) {
    await sleep(delay)
    if (liff.isLoggedIn()) return 'logged_in'
  }

  if (liff.isInClient()) {
    throw new Error('LINE 登入狀態尚未就緒，請點擊重試')
  }

  liff.login()
  return 'login_redirect'
}

type LiffMemberRow = {
  id: string
  name: string
  nickname: string | null
  phone: string | null
  birthday?: string | null
  membership_type?: string | null
  membership_partner_id?: string | null
  membership_end_date?: string | null
  board_slot_number?: string | null
  board_expiry_date?: string | null
  balance?: number | null
  vip_voucher_amount?: number | null
  designated_lesson_minutes?: number | null
  boat_voucher_g23_minutes?: number | null
  boat_voucher_g21_panther_minutes?: number | null
  gift_boat_hours?: number | null
  credit_lots?: Member['credit_lots']
}

function normalizeCreditLots(raw: unknown): Member['credit_lots'] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((row): row is Record<string, unknown> => !!row && typeof row === 'object')
    .map((row) => ({
      category: String(row.category ?? ''),
      voucher_year: Number(row.voucher_year),
      remaining: Number(row.remaining),
    }))
    .filter(
      (row) =>
        row.category &&
        Number.isFinite(row.voucher_year) &&
        Number.isFinite(row.remaining),
    )
}

function buildMember(
  r: LiffMemberRow,
  extras: {
    board_slots: Member['board_slots']
    partner: Member['partner']
    credit_lots: Member['credit_lots']
  },
): Member {
  return {
    id: r.id,
    name: r.name,
    nickname: r.nickname,
    phone: r.phone,
    birthday: r.birthday ?? undefined,
    membership_type: r.membership_type ?? null,
    membership_partner_id: r.membership_partner_id ?? null,
    membership_end_date: r.membership_end_date ?? null,
    board_slot_number: r.board_slot_number ?? null,
    board_expiry_date: r.board_expiry_date ?? null,
    board_slots: extras.board_slots,
    partner: extras.partner,
    credit_lots: extras.credit_lots,
    balance: r.balance ?? undefined,
    vip_voucher_amount: r.vip_voucher_amount ?? undefined,
    designated_lesson_minutes: r.designated_lesson_minutes ?? undefined,
    boat_voucher_g23_minutes: r.boat_voucher_g23_minutes ?? undefined,
    boat_voucher_g21_panther_minutes: r.boat_voucher_g21_panther_minutes ?? undefined,
    gift_boat_hours: r.gift_boat_hours ?? undefined,
  }
}

/** 預約頁用：略過置板／雙人會籍查詢，只帶姓名電話與會籍欄位 */
export function liteMemberFromRow(raw: Record<string, unknown>): Member {
  return buildMember(raw as LiffMemberRow, {
    board_slots: [],
    partner: null,
    credit_lots: [],
  })
}

function memberFromRpcPayload(raw: Record<string, unknown>): Member {
  const r = raw as LiffMemberRow
  const board_slots = Array.isArray(raw.board_slots)
    ? raw.board_slots as NonNullable<Member['board_slots']>
    : []
  const partner = raw.partner && typeof raw.partner === 'object'
    ? raw.partner as NonNullable<Member['partner']>
    : null
  return buildMember(r, {
    board_slots,
    partner,
    credit_lots: normalizeCreditLots(raw.credit_lots),
  })
}

type MemberProfileRpcResult = {
  success?: boolean
  error?: string
  member?: Record<string, unknown> | null
}

export async function callLiffMemberApi<T>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  const accessToken = liff.getAccessToken()
  if (!accessToken) throw new Error('LINE 登入驗證失敗')

  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch('/api/liff-member-access', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action, ...payload }),
      signal: controller.signal,
    })
    const result = await response.json() as T & { error?: string }
    if (!response.ok) throw new Error(result.error || '服務暫時無法使用')
    return result
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('會員服務連線逾時，請點擊重試')
    }
    throw error
  } finally {
    window.clearTimeout(timeout)
  }
}

export async function fetchMemberByLineUserId(
  _userId: string,
  recordLogin = false,
): Promise<Member | null> {
  const result = await callLiffMemberApi<MemberProfileRpcResult>('profile', {
    recordLogin,
  })
  if (!result?.success) throw new Error(result?.error || '會員資料載入失敗')
  return result.member ? memberFromRpcPayload(result.member) : null
}

type MemberBootstrapRpcResult = MemberProfileRpcResult & {
  orders?: unknown[]
  orders_available?: boolean
}

export async function fetchLiffMemberBootstrap<TOrder>(): Promise<{
  member: Member | null
  orders: TOrder[]
  ordersAvailable: boolean
}> {
  const result = await callLiffMemberApi<MemberBootstrapRpcResult>('bootstrap')
  if (!result?.success) throw new Error(result?.error || '會員資料載入失敗')
  return {
    member: result.member ? memberFromRpcPayload(result.member) : null,
    orders: Array.isArray(result.orders) ? result.orders as TOrder[] : [],
    ordersAvailable: result.orders_available !== false,
  }
}

export async function bindLiffMember(
  _lineUserId: string,
  phone: string,
  birthday: string | null,
): Promise<Member> {
  const result = await callLiffMemberApi<MemberProfileRpcResult>('bind', {
    phone,
    birthday,
  })
  if (!result?.success || !result.member) {
    throw new Error(result?.error || '會員綁定失敗')
  }
  return memberFromRpcPayload(result.member)
}

type BirthdayUpdateResult = {
  success?: boolean
  error?: string
}

/**
 * Updates only the birthday of the member resolved from an active LINE binding.
 * Returns an error message instead of throwing so callers can preserve the
 * existing behavior where a birthday failure does not undo a completed binding.
 */
export async function updateLiffMemberBirthday(
  _lineUserId: string,
  birthday: string,
): Promise<string | null> {
  const result = await callLiffMemberApi<BirthdayUpdateResult>('birthday', {
    birthday,
  })
  if (result?.success) return null
  return result?.error || '生日更新失敗'
}

type TransactionQueryResult = {
  success?: boolean
  error?: string
  transactions?: Transaction[]
}

export async function fetchLiffMemberTransactions(
  _lineUserId: string,
  category: string,
  sinceDate: string,
): Promise<Transaction[]> {
  const result = await callLiffMemberApi<TransactionQueryResult>('transactions', {
    category,
    sinceDate,
  })
  if (!result?.success) {
    throw new Error(result?.error || '交易記錄載入失敗')
  }
  return Array.isArray(result.transactions) ? result.transactions : []
}

export interface LiffCompetitionAward {
  event_name: string
  event_date: string
  event_end_date: string | null
  location: string
  is_overseas: boolean
  athlete_name: string
  sport: 'Wakeboard' | 'Wakesurf'
  division: string
  placement_rank: number
}

interface LiffMemberWrappedBase {
  wrapped_mode?: 'full'
  year: number
  display_name: string
  awards?: LiffCompetitionAward[]
  hide_coach_panel?: boolean
}

export interface LiffFullMemberWrapped extends LiffMemberWrappedBase {
  wrapped_mode?: 'full'
  year: number
  cutoff_date: string
  display_name: string
  water_minutes: number
  water_sessions: number
  land_minutes: number
  land_sessions: number
  total_minutes: number
  total_sessions: number
  active_months: number
  coach_count: number
  coach_names: string[]
  top_coach: string | null
  top_coach_minutes: number
  coach_breakdown?: Array<{
    name: string
    minutes: number
    sessions: number
    water_minutes: number
    land_minutes: number
    percent: number
  }>
  rider_breakdown?: Array<{
    name: string
    water_minutes: number
    water_sessions: number
    land_minutes: number
    land_sessions: number
    total_minutes: number
    total_sessions: number
    active_months: number
    coach_count: number
    coach_names: string[]
    top_coach: string | null
    top_coach_minutes: number
    coach_breakdown: Array<{
      name: string
      minutes: number
      sessions: number
    }>
    boat_count: number
    boat_names: string[]
    top_boat: string | null
    top_boat_minutes: number
    top_boat_percent: number
    peak_month: string | null
    peak_month_minutes: number
    title: string
    title_copy: string
  }>
  boat_count: number
  boat_names: string[]
  top_boat: string | null
  top_boat_minutes: number
  top_boat_percent: number
  peak_month: string | null
  peak_month_minutes: number
  title: string | null
  title_copy: string | null
}

export type LiffMemberWrapped = LiffFullMemberWrapped

export async function fetchLiffMemberWrapped(year = 2026): Promise<LiffMemberWrapped | null> {
  const result = await callLiffMemberApi<{
    success?: boolean
    error?: string
    wrapped?: LiffMemberWrapped | null
  }>('wrapped', { year })
  if (!result?.success) throw new Error(result?.error || '年度回顧載入失敗')
  return result.wrapped ?? null
}

export interface LiffMemberWrappedPreview extends LiffFullMemberWrapped {
  member_id: string
  is_published: boolean
}

export async function fetchLiffMemberWrappedPreviews(
  year = 2026,
): Promise<LiffMemberWrappedPreview[]> {
  const result = await callLiffMemberApi<{
    success?: boolean
    error?: string
    previews?: LiffMemberWrappedPreview[]
  }>('wrappedPreviews', { year })
  if (!result?.success) throw new Error(result?.error || '年度回顧預覽載入失敗')
  return Array.isArray(result.previews) ? result.previews : []
}

export interface LiffCoachDesignatedBalance {
  coach_id: string
  coach_name: string
  balance: number
  regular_balance?: number
  gift_balance?: number
  has_gift_entries?: boolean
  regular_expires_on?: string | null
  gift_expires_on?: string | null
  last_activity_at: string
}

export interface LiffCoachDesignatedEntry {
  id: number
  entry_type: 'credit' | 'report_deduction'
  minutes: number
  regular_minutes?: number
  gift_minutes?: number
  delta_minutes: number
  occurred_at: string
  expires_on?: string | null
  note: string | null
  booking_start_at: string | null
  boat_name: string | null
}

export async function fetchLiffCoachDesignatedBalances(): Promise<LiffCoachDesignatedBalance[]> {
  const result = await callLiffMemberApi<{
    success?: boolean
    error?: string
    balances?: LiffCoachDesignatedBalance[]
  }>('coachDesignatedBalances')
  if (!result?.success) throw new Error(result?.error || '指定課時數載入失敗')
  return Array.isArray(result.balances) ? result.balances : []
}

export async function fetchLiffCoachDesignatedHistory(
  coachId: string,
  limit = 10,
  offset = 0,
): Promise<{
  entries: LiffCoachDesignatedEntry[]
  total: number
  balance: number
  regular_balance: number
  gift_balance: number
  has_gift_entries: boolean
  regular_expires_on: string | null
  gift_expires_on: string | null
}> {
  const result = await callLiffMemberApi<{
    success?: boolean
    error?: string
    entries?: LiffCoachDesignatedEntry[]
    total?: number
    balance?: number
    regular_balance?: number
    gift_balance?: number
    has_gift_entries?: boolean
    regular_expires_on?: string | null
    gift_expires_on?: string | null
  }>('coachDesignatedHistory', { coachId, limit, offset })
  if (!result?.success) throw new Error(result?.error || '指定課明細載入失敗')
  return {
    entries: Array.isArray(result.entries) ? result.entries : [],
    total: Number(result.total) || 0,
    balance: Number(result.balance) || 0,
    regular_balance: Number(result.regular_balance) || 0,
    gift_balance: Number(result.gift_balance) || 0,
    has_gift_entries: result.has_gift_entries === true,
    regular_expires_on: result.regular_expires_on || null,
    gift_expires_on: result.gift_expires_on || null,
  }
}
