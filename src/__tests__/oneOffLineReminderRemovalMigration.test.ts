import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const migration = readFileSync(
  join(process.cwd(), 'migrations/272_remove_one_off_line_reminder_mappings.sql'),
  'utf8',
)

describe('one-off LINE reminder mapping removal migration', () => {
  it('removes old one-off rows and prevents new unsaved identities', () => {
    expect(migration).toContain('member_id IS NULL')
    expect(migration).toContain('guest_id IS NULL')
    expect(migration).toContain('member_id IS NOT NULL')
    expect(migration).toContain('guest_id IS NOT NULL')
    expect(migration).toContain('booking_id IS NOT NULL')
    expect(migration).toContain("NULLIF(BTRIM(contact_name), '') IS NOT NULL")
  })

  it('drops the retired batch pairing RPC', () => {
    expect(migration).toContain(
      'DROP FUNCTION IF EXISTS public.batch_upsert_line_reminder_guest_mappings',
    )
  })

  it('keeps only one manual member mapping per LINE account', () => {
    expect(migration).toContain('PARTITION BY line_user_id')
    expect(migration).toContain('ranked.position > 1')
    expect(migration).toContain('uq_line_reminder_mapping_member_line')
  })

  it('removes the saved guest after the same LINE account formally binds', () => {
    expect(migration).toContain(
      'CREATE OR REPLACE FUNCTION public.clear_line_reminder_mapping_on_push_binding()',
    )
    expect(migration).toMatch(
      /DELETE FROM public\.line_reminder_guests\s+WHERE line_user_id = NEW\.line_user_id;/,
    )
  })
})
