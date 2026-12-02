BEGIN;

-- 許書源不列入 Fish 家庭（甯甯／澤澤）的 2026 教練統計。
-- Patch the refresh function so future rebuilds keep this correction.
DO $migration$
DECLARE
  v_definition TEXT;
  v_old TEXT := $old$      CASE WHEN bp.is_teaching IS TRUE THEN c.name END AS coach_name,$old$;
  v_new TEXT := $new$      CASE
        WHEN bp.is_teaching IS TRUE
         AND NOT (
          p_year = 2026
          AND COALESCE(bp.member_id, proxy.member_id) =
            '7d99128c-f292-4396-8431-2bab1880e307'::UUID
          AND BTRIM(COALESCE(c.name, '')) = '許書源'
        )
          THEN c.name
      END AS coach_name,$new$;
BEGIN
  SELECT PG_GET_FUNCTIONDEF(
    'public.refresh_member_yearly_wrapped(integer,date)'::REGPROCEDURE
  )
  INTO v_definition;

  IF STRPOS(v_definition, v_new) > 0 THEN
    RETURN;
  END IF;

  IF STRPOS(v_definition, v_old) = 0 THEN
    RAISE EXCEPTION 'Coach-name attribution block was not found';
  END IF;

  EXECUTE REPLACE(v_definition, v_old, v_new);
END;
$migration$;

-- Correct the current reviewed snapshot without rebuilding unrelated members.
UPDATE public.member_yearly_wrapped AS wrapped
SET coach_names = ARRAY_REMOVE(wrapped.coach_names, '許書源'),
    coach_count = CARDINALITY(ARRAY_REMOVE(wrapped.coach_names, '許書源')),
    coach_breakdown = (
      SELECT COALESCE(
        JSONB_AGG(entry.item ORDER BY entry.ordinality),
        '[]'::JSONB
      )
      FROM JSONB_ARRAY_ELEMENTS(wrapped.coach_breakdown)
        WITH ORDINALITY AS entry(item, ordinality)
      WHERE entry.item ->> 'name' <> '許書源'
    ),
    rider_breakdown = (
      SELECT COALESCE(
        JSONB_AGG(
          CASE
            WHEN rider.item ->> 'name' <> '澤澤' THEN rider.item
            ELSE rider.item || JSONB_BUILD_OBJECT(
              'coach_names',
              (
                SELECT COALESCE(JSONB_AGG(coach_name), '[]'::JSONB)
                FROM JSONB_ARRAY_ELEMENTS(rider.item -> 'coach_names') AS coach(coach_name)
                WHERE coach.coach_name #>> '{}' <> '許書源'
              ),
              'coach_count',
              (
                SELECT COUNT(*)::INTEGER
                FROM JSONB_ARRAY_ELEMENTS(rider.item -> 'coach_names') AS coach(coach_name)
                WHERE coach.coach_name #>> '{}' <> '許書源'
              ),
              'coach_breakdown',
              (
                SELECT COALESCE(
                  JSONB_AGG(coach.item ORDER BY coach.ordinality),
                  '[]'::JSONB
                )
                FROM JSONB_ARRAY_ELEMENTS(rider.item -> 'coach_breakdown')
                  WITH ORDINALITY AS coach(item, ordinality)
                WHERE coach.item ->> 'name' <> '許書源'
              )
            )
          END
          ORDER BY rider.ordinality
        ),
        '[]'::JSONB
      )
      FROM JSONB_ARRAY_ELEMENTS(wrapped.rider_breakdown)
        WITH ORDINALITY AS rider(item, ordinality)
    ),
    updated_at = now()
WHERE wrapped.member_id = '7d99128c-f292-4396-8431-2bab1880e307'::UUID
  AND wrapped.year = 2026;

DO $validation$
DECLARE
  v_invalid_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO v_invalid_count
  FROM public.member_yearly_wrapped AS wrapped
  WHERE wrapped.member_id = '7d99128c-f292-4396-8431-2bab1880e307'::UUID
    AND wrapped.year = 2026
    AND (
      wrapped.coach_names @> ARRAY['許書源']::TEXT[]
      OR EXISTS (
        SELECT 1
        FROM JSONB_ARRAY_ELEMENTS(wrapped.rider_breakdown) AS rider(item)
        WHERE rider.item ->> 'name' = '澤澤'
          AND rider.item -> 'coach_names' ? '許書源'
      )
    );

  IF v_invalid_count <> 0 THEN
    RAISE EXCEPTION '許書源仍存在於澤澤的教練統計';
  END IF;
END;
$validation$;

COMMIT;
