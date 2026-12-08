export const WRAPPED_2026_EXPIRES_AT = '2026-12-31T16:00:00.000Z'

const WRAPPED_2026_EXPIRES_AT_MS = Date.parse(WRAPPED_2026_EXPIRES_AT)

export function isWrapped2026Available(now = Date.now()): boolean {
  return now < WRAPPED_2026_EXPIRES_AT_MS
}
