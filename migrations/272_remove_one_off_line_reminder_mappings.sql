-- Retire one-off booking-to-LINE mappings.
-- Non-members must be saved first, then selected on the booking.

BEGIN;

DELETE FROM public.line_reminder_mappings
WHERE member_id IS NULL
  AND guest_id IS NULL;

DELETE FROM public.line_reminder_mappings AS mapping
USING public.line_bindings AS binding
WHERE binding.status = 'active'
  AND binding.can_push = TRUE
  AND (
    mapping.line_user_id = binding.line_user_id
    OR mapping.member_id = binding.member_id
  );

DELETE FROM public.line_reminder_guests AS guest
USING public.line_bindings AS binding
WHERE binding.status = 'active'
  AND binding.can_push = TRUE
  AND guest.line_user_id = binding.line_user_id;

UPDATE public.line_reminder_mappings
SET
  booking_id = NULL,
  guest_id = NULL,
  contact_name = NULL,
  normalized_name = NULL,
  contact_phone = NULL
WHERE member_id IS NOT NULL;

DELETE FROM public.line_reminder_mappings
WHERE member_id IS NULL
  AND guest_id IS NOT NULL
  AND (
    booking_id IS NULL
    OR NULLIF(BTRIM(contact_name), '') IS NULL
    OR NULLIF(BTRIM(normalized_name), '') IS NULL
  );

UPDATE public.line_reminder_mappings
SET contact_phone = NULL
WHERE member_id IS NULL
  AND guest_id IS NOT NULL;

WITH ranked_member_mappings AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY line_user_id
      ORDER BY updated_at DESC, id DESC
    ) AS position
  FROM public.line_reminder_mappings
  WHERE member_id IS NOT NULL
)
DELETE FROM public.line_reminder_mappings AS mapping
USING ranked_member_mappings AS ranked
WHERE mapping.id = ranked.id
  AND ranked.position > 1;

CREATE UNIQUE INDEX IF NOT EXISTS uq_line_reminder_mapping_member_line
  ON public.line_reminder_mappings(line_user_id)
  WHERE member_id IS NOT NULL;

DROP FUNCTION IF EXISTS public.batch_upsert_line_reminder_guest_mappings(
  TEXT, TEXT, JSONB, BOOLEAN, TEXT
);

ALTER TABLE public.line_reminder_mappings
  DROP CONSTRAINT IF EXISTS line_reminder_mappings_saved_identity_check;

ALTER TABLE public.line_reminder_mappings
  ADD CONSTRAINT line_reminder_mappings_saved_identity_check
  CHECK (
    (
      member_id IS NOT NULL
      AND guest_id IS NULL
      AND booking_id IS NULL
      AND contact_name IS NULL
      AND normalized_name IS NULL
      AND contact_phone IS NULL
    )
    OR
    (
      member_id IS NULL
      AND guest_id IS NOT NULL
      AND booking_id IS NOT NULL
      AND NULLIF(BTRIM(contact_name), '') IS NOT NULL
      AND NULLIF(BTRIM(normalized_name), '') IS NOT NULL
      AND contact_phone IS NULL
    )
  );

COMMENT ON CONSTRAINT line_reminder_mappings_saved_identity_check
  ON public.line_reminder_mappings IS
  'Mappings are either member-only or saved-guest booking assignments';

CREATE OR REPLACE FUNCTION public.clear_line_reminder_mapping_on_push_binding()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.member_id IS NOT NULL AND NEW.status = 'active' AND NEW.can_push = TRUE THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.line_user_id, 0));
    PERFORM pg_advisory_xact_lock(hashtextextended('member:' || NEW.member_id::TEXT, 0));

    DELETE FROM public.line_reminder_mappings
    WHERE member_id = NEW.member_id
       OR line_user_id = NEW.line_user_id;

    DELETE FROM public.line_reminder_guests
    WHERE line_user_id = NEW.line_user_id;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.clear_line_reminder_mapping_on_push_binding()
  FROM PUBLIC, anon, authenticated;

COMMIT;
