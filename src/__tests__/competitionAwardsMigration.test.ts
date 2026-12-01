import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const migration = readFileSync(
  resolve(process.cwd(), 'migrations/259_add_2026_competition_awards.sql'),
  'utf8',
)

describe('2026 competition awards migration', () => {
  it('stores and validates all collected competition results', () => {
    expect(migration).toContain('member_yearly_competition_awards')
    expect(migration).toContain('Expected 92 competition results')
    expect(migration).toContain('Expected only 廖子傑 to remain unlinked')
  })

  it('keeps awards behind service-role RPCs', () => {
    expect(migration).toContain(
      'REVOKE ALL ON TABLE public.member_yearly_competition_awards FROM anon, authenticated',
    )
    expect(migration).toContain(
      'GRANT EXECUTE ON FUNCTION public.get_member_yearly_competition_awards(UUID, INTEGER) TO service_role',
    )
  })

  it('keeps Mandy and 火隆 riding data together but awards separate', () => {
    expect(migration).toContain("'Mandy + 火隆'")
    expect(migration).toContain("'Mandy', '0d2d60a7-c0f5-449f-b81c-dd02fcb4e947'")
    expect(migration).toContain("'火隆', '0d2d60a7-c0f5-449f-b81c-dd02fcb4e947'")
    expect(migration).toContain('hide_coach_panel')
    expect(migration).toContain('Mandy + 火隆 awards were not kept separate')
  })

  it('adds award pages only to recipients who already have riding data', () => {
    expect(migration).toContain('Expected 22 award profiles with riding data')
    expect(migration).toContain('coach-only recipients must not get a wrapped page')
    expect(migration).not.toContain("'wrapped_mode', 'awards_only'")
  })

  it('fails instead of silently omitting a member with riding data', () => {
    expect(migration).toContain('source_water_minutes')
    expect(migration).toContain('wrapped.water_minutes IS DISTINCT FROM source.water_minutes')
    expect(migration).toContain('2026 wrapped coverage is incomplete or stale')
  })
})
