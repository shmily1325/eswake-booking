BEGIN;

-- Publish the reviewed 2026 audience:
-- active LINE binding + positive riding minutes.
-- Household accounts count once even when the workbook contains two rider rows.
UPDATE public.member_yearly_wrapped
SET is_published = FALSE,
    updated_at = now()
WHERE year = 2026;

UPDATE public.member_yearly_wrapped AS wrapped
SET is_published = TRUE,
    updated_at = now()
WHERE wrapped.year = 2026
  AND wrapped.water_minutes > 0
  AND EXISTS (
    SELECT 1
    FROM public.line_bindings AS binding
    WHERE binding.member_id = wrapped.member_id
      AND binding.status = 'active'
  );

DO $validation$
DECLARE
  v_published_count INTEGER;
  v_invalid_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO v_published_count
  FROM public.member_yearly_wrapped
  WHERE year = 2026
    AND is_published = TRUE;

  IF v_published_count <> 124 THEN
    RAISE EXCEPTION
      'Expected 124 reviewed 2026 wrapped accounts, found %; release rolled back',
      v_published_count;
  END IF;

  SELECT COUNT(*)
  INTO v_invalid_count
  FROM public.member_yearly_wrapped AS wrapped
  WHERE wrapped.year = 2026
    AND wrapped.is_published = TRUE
    AND (
      wrapped.water_minutes <= 0
      OR NOT EXISTS (
        SELECT 1
        FROM public.line_bindings AS binding
        WHERE binding.member_id = wrapped.member_id
          AND binding.status = 'active'
      )
    );

  IF v_invalid_count <> 0 THEN
    RAISE EXCEPTION
      'Found % published accounts outside the reviewed release audience',
      v_invalid_count;
  END IF;
END;
$validation$;

COMMIT;
