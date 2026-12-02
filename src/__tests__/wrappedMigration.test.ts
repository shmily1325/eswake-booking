import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const migration = readFileSync(
  resolve(process.cwd(), 'migrations/258_create_member_yearly_wrapped.sql'),
  'utf8',
)

describe('2026 member wrapped migration', () => {
  it('builds the snapshot through November 30', () => {
    expect(migration).toContain(
      "refresh_member_yearly_wrapped(2026, DATE '2026-12-01')",
    )
    expect(migration).toContain('COALESCE(bp.is_deleted, FALSE) = FALSE')
    expect(migration).toContain("COALESCE(b.status, 'confirmed') <> 'cancelled'")
    expect(migration).toContain('COALESCE(mt.water_sessions, 0) > 0')
    expect(migration).toContain('stale.generated_at <> v_generated_at')
  })

  it('publishes exactly the three approved demos', () => {
    expect(migration).toContain(
      "'3ba83648-1f69-418a-8939-76a83e7014cb'::UUID",
    )
    expect(migration).toContain(
      "'fc6b3861-21ea-4a32-8ce0-8ee7e5561cdf'::UUID",
    )
    expect(migration).toContain(
      "'f20baea4-dc75-4e8e-ab1c-5bda5c3b508e'::UUID",
    )
    expect(migration).toContain('v_published_count <> 3')
  })

  it('keeps wrapped reads behind the service-role RPC', () => {
    expect(migration).toContain(
      'REVOKE ALL ON TABLE public.member_yearly_wrapped FROM anon, authenticated',
    )
    expect(migration).toContain(
      'GRANT EXECUTE ON FUNCTION public.get_liff_member_wrapped(TEXT, INTEGER) TO service_role',
    )
  })

  it('limits the six-account preview switcher to Ming', () => {
    expect(migration).toContain('get_liff_member_wrapped_previews')
    expect(migration).toContain(
      "v_requester_member_id IS DISTINCT FROM\n    '3ba83648-1f69-418a-8939-76a83e7014cb'::UUID",
    )
    expect(migration).toContain(
      "'7d99128c-f292-4396-8431-2bab1880e307'::UUID",
    )
    expect(migration).toContain(
      "'3439ea59-8565-4eae-bd44-34214a594d91'::UUID",
    )
    expect(migration).toContain(
      "'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID",
    )
  })

  it('builds a per-coach breakdown for every wrapped member', () => {
    expect(migration).toContain('coach_breakdown JSONB')
    expect(migration).toContain("'water_minutes', ct.water_minutes")
    expect(migration).toContain("'land_minutes', ct.land_minutes")
    expect(migration).toContain("'sessions', ct.sessions")
    expect(migration).toContain("'percent', ct.percent")
  })

  it('splits the two shared family accounts by coach', () => {
    expect(migration).toContain(
      "'3439ea59-8565-4eae-bd44-34214a594d91'::UUID",
    )
    expect(migration).toContain(
      "'7d99128c-f292-4396-8431-2bab1880e307'::UUID",
    )
    expect(migration).toContain('WHEN p_year = 2026')
    expect(migration).toContain("THEN 'Zoe'")
    expect(migration).toContain("ELSE 'Dexter'")
    expect(migration).toContain("THEN '甯甯'")
    expect(migration).toContain("ELSE '澤澤'")
    expect(migration).toContain('bp.coach_id = v_jerry_coach_id')
    expect(migration).toContain("IN ('阿寶', '天空')")
    expect(migration).toContain("BTRIM(COALESCE(c.name, '')) = '許書源'")
    expect(migration).toContain('Expected exactly one Jerry coach')
    expect(migration).toContain("'top_boat', rm.top_boat")
    expect(migration).toContain("'peak_month', rm.peak_month")
    expect(migration).toContain("'title', CASE")
  })

  it('estimates the Joye household split from rider fields and notes', () => {
    expect(migration).toContain(
      "'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID",
    )
    expect(migration).toContain("THEN '__split__'")
    expect(migration).toContain('pd.duration_min::NUMERIC / 2')
    expect(migration).toContain("WHEN 'Timmy' THEN 1")
    expect(migration).toContain("WHEN 'Woody' THEN 2")
    expect(migration).toContain('Expected 3 complete family wrapped breakdowns')
  })
})
