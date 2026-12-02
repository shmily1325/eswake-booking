BEGIN;

-- Fish household rule:
-- Jerry / 阿寶 / 天空 -> 甯甯; every other coach -> 澤澤.
-- Patch the existing refresh function in place so future refreshes keep the rule.
DO $migration$
DECLARE
  v_definition TEXT;
  v_old TEXT := $old$
        WHEN p_year = 2026
         AND COALESCE(bp.member_id, proxy.member_id) =
          '7d99128c-f292-4396-8431-2bab1880e307'::UUID THEN
          CASE
            WHEN bp.coach_id = v_jerry_coach_id THEN '甯甯'
            ELSE '澤澤'
          END
$old$;
  v_new TEXT := $new$
        WHEN p_year = 2026
         AND COALESCE(bp.member_id, proxy.member_id) =
          '7d99128c-f292-4396-8431-2bab1880e307'::UUID THEN
          CASE
            WHEN bp.coach_id = v_jerry_coach_id
              OR BTRIM(COALESCE(c.name, '')) IN ('阿寶', '天空')
              THEN '甯甯'
            ELSE '澤澤'
          END
$new$;
BEGIN
  SELECT PG_GET_FUNCTIONDEF(
    'public.refresh_member_yearly_wrapped(integer,date)'::REGPROCEDURE
  )
  INTO v_definition;

  IF STRPOS(v_definition, v_new) > 0 THEN
    RETURN;
  END IF;

  IF STRPOS(v_definition, v_old) = 0 THEN
    RAISE EXCEPTION 'Fish household attribution block was not found';
  END IF;

  EXECUTE REPLACE(v_definition, v_old, v_new);
END;
$migration$;

-- Preserve the reviewed titles, publication flags, and award-only rows while
-- regenerating all derived metrics from the corrected attribution rule.
CREATE TEMP TABLE wrapped_2026_backup ON COMMIT DROP AS
SELECT *
FROM public.member_yearly_wrapped
WHERE year = 2026;

SELECT public.refresh_member_yearly_wrapped(2026, DATE '2026-12-01');

INSERT INTO public.member_yearly_wrapped
SELECT backup.*
FROM wrapped_2026_backup AS backup
WHERE TRUE
ON CONFLICT (member_id, year) DO NOTHING;

UPDATE public.member_yearly_wrapped AS wrapped
SET title = backup.title,
    title_copy = backup.title_copy,
    title_source = backup.title_source,
    is_published = backup.is_published,
    rider_breakdown = CASE
      WHEN JSONB_ARRAY_LENGTH(wrapped.rider_breakdown) = 0
        THEN wrapped.rider_breakdown
      ELSE (
        SELECT COALESCE(
          JSONB_AGG(
            CASE
              WHEN old_rider.item IS NULL THEN new_rider.item
              ELSE new_rider.item || JSONB_BUILD_OBJECT(
                'title', old_rider.item ->> 'title',
                'title_copy', old_rider.item ->> 'title_copy'
              )
            END
            ORDER BY new_rider.ordinality
          ),
          '[]'::JSONB
        )
        FROM JSONB_ARRAY_ELEMENTS(wrapped.rider_breakdown)
          WITH ORDINALITY AS new_rider(item, ordinality)
        LEFT JOIN LATERAL (
          SELECT old_item AS item
          FROM JSONB_ARRAY_ELEMENTS(backup.rider_breakdown) AS old_item
          WHERE old_item ->> 'name' = new_rider.item ->> 'name'
          LIMIT 1
        ) AS old_rider ON TRUE
      )
    END,
    updated_at = now()
FROM wrapped_2026_backup AS backup
WHERE backup.member_id = wrapped.member_id
  AND backup.year = wrapped.year
  AND wrapped.year = 2026;

-- This member was intentionally removed from the reviewed 2026 release.
DELETE FROM public.member_yearly_wrapped
WHERE member_id = '2b23653a-7508-4745-8645-704cdcc31c15'::UUID
  AND year = 2026;

DO $validation$
DECLARE
  v_ning JSONB;
  v_ze JSONB;
BEGIN
  SELECT rider.item
  INTO v_ning
  FROM public.member_yearly_wrapped AS wrapped
  CROSS JOIN LATERAL JSONB_ARRAY_ELEMENTS(wrapped.rider_breakdown) AS rider(item)
  WHERE wrapped.member_id = '7d99128c-f292-4396-8431-2bab1880e307'::UUID
    AND wrapped.year = 2026
    AND rider.item ->> 'name' = '甯甯';

  SELECT rider.item
  INTO v_ze
  FROM public.member_yearly_wrapped AS wrapped
  CROSS JOIN LATERAL JSONB_ARRAY_ELEMENTS(wrapped.rider_breakdown) AS rider(item)
  WHERE wrapped.member_id = '7d99128c-f292-4396-8431-2bab1880e307'::UUID
    AND wrapped.year = 2026
    AND rider.item ->> 'name' = '澤澤';

  IF v_ning IS NULL OR v_ze IS NULL THEN
    RAISE EXCEPTION 'Fish household riders are incomplete';
  END IF;

  IF NOT (v_ning -> 'coach_names' ? '阿寶')
     OR NOT (v_ning -> 'coach_names' ? '天空')
     OR (v_ze -> 'coach_names' ? '阿寶')
     OR (v_ze -> 'coach_names' ? '天空') THEN
    RAISE EXCEPTION 'Fish household coach attribution is still incorrect';
  END IF;
END;
$validation$;

COMMIT;
