BEGIN;

-- Remove only the duplicate standalone 澤澤 annual recap.
-- Fish household rider 澤澤 remains under member
-- 7d99128c-f292-4396-8431-2bab1880e307.
DELETE FROM public.member_yearly_wrapped
WHERE member_id = 'd628bac8-b150-49aa-84c0-25d620263e7e'::UUID
  AND year = 2026;

DO $validation$
DECLARE
  v_duplicate_count INTEGER;
  v_published_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO v_duplicate_count
  FROM public.member_yearly_wrapped
  WHERE member_id = 'd628bac8-b150-49aa-84c0-25d620263e7e'::UUID
    AND year = 2026;

  IF v_duplicate_count <> 0 THEN
    RAISE EXCEPTION 'Standalone 澤澤 wrapped row still exists';
  END IF;

  SELECT COUNT(*)
  INTO v_published_count
  FROM public.member_yearly_wrapped
  WHERE year = 2026
    AND is_published = TRUE;

  IF v_published_count <> 123 THEN
    RAISE EXCEPTION
      'Expected 123 published 2026 wrapped accounts after removal, found %',
      v_published_count;
  END IF;
END;
$validation$;

COMMIT;
