BEGIN;

-- Publish the reviewed 2026 audience imported by migration 266.
-- Migration 266 marks every account included in the review workbook as manual.
-- Household accounts count once even when the workbook contains two rider rows.
UPDATE public.member_yearly_wrapped
SET is_published = FALSE,
    updated_at = now()
WHERE year = 2026;

UPDATE public.member_yearly_wrapped AS wrapped
SET is_published = TRUE,
    updated_at = now()
WHERE wrapped.year = 2026
  AND wrapped.title_source = 'manual';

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
    AND wrapped.title_source <> 'manual';

  IF v_invalid_count <> 0 THEN
    RAISE EXCEPTION
      'Found % published accounts outside the reviewed release audience',
      v_invalid_count;
  END IF;
END;
$validation$;

COMMIT;
