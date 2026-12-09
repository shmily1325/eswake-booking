BEGIN;

DO $validation$
DECLARE
  v_member_count INTEGER;
  v_source_count INTEGER;
  v_total_minutes INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO v_member_count
  FROM public.members
  WHERE id = '853a8466-de1c-47e1-9fa5-20bdbd583755'::UUID
    AND BTRIM(COALESCE(name, '')) = '李曦潔'
    AND UPPER(BTRIM(COALESCE(nickname, ''))) = 'CJ';

  IF v_member_count <> 1 THEN
    RAISE EXCEPTION 'Expected CJ / 李曦潔 member 853a8466-de1c-47e1-9fa5-20bdbd583755';
  END IF;

  SELECT COUNT(*), COALESCE(SUM(bp.duration_min), 0)::INTEGER
  INTO v_source_count, v_total_minutes
  FROM public.booking_participants AS bp
  JOIN public.bookings AS b ON b.id = bp.booking_id
  WHERE COALESCE(bp.is_deleted, FALSE) = FALSE
    AND COALESCE(b.status, 'confirmed') <> 'cancelled'
    AND COALESCE(bp.duration_min, 0) > 0
    AND b.start_at >= '2026-01-01T00:00:00'
    AND b.start_at < '2026-12-01T00:00:00'
    AND bp.member_id IS NULL
    AND NOT EXISTS (
      SELECT 1
      FROM public.transactions AS t
      WHERE t.booking_participant_id = bp.id
        AND t.transaction_type = 'consume'
        AND t.member_id IS NOT NULL
    )
    AND REGEXP_REPLACE(
      UPPER(BTRIM(COALESCE(bp.participant_name, ''))),
      '\s+',
      '',
      'g'
    ) IN ('CJ', 'DJ', 'CJ/DJ', 'DJ/CJ', 'CJ＋DJ', 'DJ＋CJ');

  IF v_source_count <> 12 OR v_total_minutes <> 670 THEN
    RAISE EXCEPTION
      'Expected 12 unlinked CJ/DJ records and 670 minutes, found % records and % minutes',
      v_source_count,
      v_total_minutes;
  END IF;
END;
$validation$;

WITH source AS (
  SELECT
    bp.duration_min::INTEGER AS duration_min,
    b.start_at,
    CASE
      WHEN bo.name ILIKE '%陸上%' OR bp.lesson_type ILIKE '%陸上%' THEN TRUE
      ELSE FALSE
    END AS is_land,
    CASE WHEN bp.is_teaching IS TRUE THEN c.name END AS coach_name,
    bo.name AS boat_name
  FROM public.booking_participants AS bp
  JOIN public.bookings AS b ON b.id = bp.booking_id
  LEFT JOIN public.boats AS bo ON bo.id = b.boat_id
  LEFT JOIN public.coaches AS c ON c.id = bp.coach_id
  WHERE COALESCE(bp.is_deleted, FALSE) = FALSE
    AND COALESCE(b.status, 'confirmed') <> 'cancelled'
    AND COALESCE(bp.duration_min, 0) > 0
    AND b.start_at >= '2026-01-01T00:00:00'
    AND b.start_at < '2026-12-01T00:00:00'
    AND bp.member_id IS NULL
    AND NOT EXISTS (
      SELECT 1
      FROM public.transactions AS t
      WHERE t.booking_participant_id = bp.id
        AND t.transaction_type = 'consume'
        AND t.member_id IS NOT NULL
    )
    AND REGEXP_REPLACE(
      UPPER(BTRIM(COALESCE(bp.participant_name, ''))),
      '\s+',
      '',
      'g'
    ) IN ('CJ', 'DJ', 'CJ/DJ', 'DJ/CJ', 'CJ＋DJ', 'DJ＋CJ')
),
totals AS (
  SELECT
    COALESCE(SUM(duration_min) FILTER (WHERE NOT is_land), 0)::INTEGER AS water_minutes,
    COUNT(*) FILTER (WHERE NOT is_land)::INTEGER AS water_sessions,
    COALESCE(SUM(duration_min) FILTER (WHERE is_land), 0)::INTEGER AS land_minutes,
    COUNT(*) FILTER (WHERE is_land)::INTEGER AS land_sessions,
    SUM(duration_min)::INTEGER AS total_minutes,
    COUNT(*)::INTEGER AS total_sessions,
    COUNT(DISTINCT LEFT(start_at, 7))::INTEGER AS active_months
  FROM source
),
coach_totals AS (
  SELECT
    coach_name,
    SUM(duration_min)::INTEGER AS minutes,
    COUNT(*)::INTEGER AS sessions
  FROM source
  WHERE coach_name IS NOT NULL
  GROUP BY coach_name
),
coach_summary AS (
  SELECT
    COUNT(*)::INTEGER AS coach_count,
    ARRAY_AGG(coach_name ORDER BY minutes DESC, coach_name) AS coach_names,
    (ARRAY_AGG(coach_name ORDER BY minutes DESC, coach_name))[1] AS top_coach,
    (ARRAY_AGG(minutes ORDER BY minutes DESC, coach_name))[1] AS top_coach_minutes,
    JSONB_AGG(
      JSONB_BUILD_OBJECT(
        'name', coach_name,
        'minutes', minutes,
        'sessions', sessions,
        'percent', ROUND(
          minutes * 100.0
          / NULLIF((SELECT SUM(all_coaches.minutes) FROM coach_totals AS all_coaches), 0)
        )::INTEGER
      )
      ORDER BY minutes DESC, coach_name
    ) AS coach_breakdown
  FROM coach_totals
),
boat_totals AS (
  SELECT boat_name, SUM(duration_min)::INTEGER AS minutes
  FROM source
  WHERE boat_name IS NOT NULL
  GROUP BY boat_name
),
boat_summary AS (
  SELECT
    COUNT(*)::INTEGER AS boat_count,
    ARRAY_AGG(boat_name ORDER BY minutes DESC, boat_name) AS boat_names,
    (ARRAY_AGG(boat_name ORDER BY minutes DESC, boat_name))[1] AS top_boat,
    (ARRAY_AGG(minutes ORDER BY minutes DESC, boat_name))[1] AS top_boat_minutes,
    ROUND(
      (ARRAY_AGG(minutes ORDER BY minutes DESC, boat_name))[1] * 100.0
      / NULLIF(SUM(minutes), 0)
    )::INTEGER AS top_boat_percent
  FROM boat_totals
),
month_totals AS (
  SELECT LEFT(start_at, 7) AS month, SUM(duration_min)::INTEGER AS minutes
  FROM source
  GROUP BY LEFT(start_at, 7)
),
month_summary AS (
  SELECT
    (ARRAY_AGG(month ORDER BY minutes DESC, month))[1] AS peak_month,
    (ARRAY_AGG(minutes ORDER BY minutes DESC, month))[1] AS peak_month_minutes
  FROM month_totals
)
INSERT INTO public.member_yearly_wrapped (
  member_id,
  year,
  cutoff_date,
  display_name,
  membership_type,
  water_minutes,
  water_sessions,
  land_minutes,
  land_sessions,
  total_minutes,
  total_sessions,
  active_months,
  coach_count,
  coach_names,
  top_coach,
  top_coach_minutes,
  coach_breakdown,
  rider_breakdown,
  boat_count,
  boat_names,
  top_boat,
  top_boat_minutes,
  top_boat_percent,
  peak_month,
  peak_month_minutes,
  title,
  title_copy,
  title_source,
  is_published,
  updated_at
)
SELECT
  member.id,
  2026,
  DATE '2026-11-30',
  'CJ',
  member.membership_type,
  totals.water_minutes,
  totals.water_sessions,
  totals.land_minutes,
  totals.land_sessions,
  totals.total_minutes,
  totals.total_sessions,
  totals.active_months,
  COALESCE(coach_summary.coach_count, 0),
  COALESCE(coach_summary.coach_names, '{}'),
  coach_summary.top_coach,
  COALESCE(coach_summary.top_coach_minutes, 0),
  COALESCE(coach_summary.coach_breakdown, '[]'::JSONB),
  '[]'::JSONB,
  COALESCE(boat_summary.boat_count, 0),
  COALESCE(boat_summary.boat_names, '{}'),
  boat_summary.top_boat,
  COALESCE(boat_summary.top_boat_minutes, 0),
  COALESCE(boat_summary.top_boat_percent, 0),
  month_summary.peak_month,
  COALESCE(month_summary.peak_month_minutes, 0),
  '踏浪啟程',
  '故事才剛開始，最精彩的浪還在後頭。',
  'manual',
  FALSE,
  now()
FROM public.members AS member
CROSS JOIN totals
CROSS JOIN coach_summary
CROSS JOIN boat_summary
CROSS JOIN month_summary
WHERE member.id = '853a8466-de1c-47e1-9fa5-20bdbd583755'::UUID
ON CONFLICT (member_id, year) DO UPDATE SET
  cutoff_date = EXCLUDED.cutoff_date,
  display_name = EXCLUDED.display_name,
  membership_type = EXCLUDED.membership_type,
  water_minutes = EXCLUDED.water_minutes,
  water_sessions = EXCLUDED.water_sessions,
  land_minutes = EXCLUDED.land_minutes,
  land_sessions = EXCLUDED.land_sessions,
  total_minutes = EXCLUDED.total_minutes,
  total_sessions = EXCLUDED.total_sessions,
  active_months = EXCLUDED.active_months,
  coach_count = EXCLUDED.coach_count,
  coach_names = EXCLUDED.coach_names,
  top_coach = EXCLUDED.top_coach,
  top_coach_minutes = EXCLUDED.top_coach_minutes,
  coach_breakdown = EXCLUDED.coach_breakdown,
  rider_breakdown = EXCLUDED.rider_breakdown,
  boat_count = EXCLUDED.boat_count,
  boat_names = EXCLUDED.boat_names,
  top_boat = EXCLUDED.top_boat,
  top_boat_minutes = EXCLUDED.top_boat_minutes,
  top_boat_percent = EXCLUDED.top_boat_percent,
  peak_month = EXCLUDED.peak_month,
  peak_month_minutes = EXCLUDED.peak_month_minutes,
  title = EXCLUDED.title,
  title_copy = EXCLUDED.title_copy,
  title_source = EXCLUDED.title_source,
  is_published = FALSE,
  updated_at = now();

CREATE OR REPLACE FUNCTION public.get_liff_member_wrapped_previews(
  p_line_user_id TEXT,
  p_year INTEGER DEFAULT 2026
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_requester_member_id UUID;
  v_previews JSONB;
  v_ming_member_id CONSTANT UUID :=
    '3ba83648-1f69-418a-8939-76a83e7014cb'::UUID;
  v_lin_yu_member_id CONSTANT UUID :=
    'f20baea4-dc75-4e8e-ab1c-5bda5c3b508e'::UUID;
BEGIN
  IF NULLIF(BTRIM(p_line_user_id), '') IS NULL THEN
    RETURN JSONB_BUILD_OBJECT('success', FALSE, 'error', '缺少 LINE 使用者識別');
  END IF;

  SELECT line_binding.member_id
  INTO v_requester_member_id
  FROM public.line_bindings AS line_binding
  WHERE line_binding.line_user_id = p_line_user_id
    AND line_binding.status = 'active'
  LIMIT 1;

  IF NOT (
    v_requester_member_id IN (v_ming_member_id, v_lin_yu_member_id)
    OR EXISTS (
      SELECT 1
      FROM public.members AS member
      WHERE member.id = v_requester_member_id
        AND (
          BTRIM(COALESCE(member.name, '')) IN ('吳昌諭', '阿寶')
          OR BTRIM(COALESCE(member.nickname, '')) IN ('吳昌諭', '阿寶', '阿寶bao')
        )
    )
  ) THEN
    RETURN JSONB_BUILD_OBJECT('success', TRUE, 'previews', '[]'::JSONB);
  END IF;

  SELECT COALESCE(
    JSONB_AGG(preview.payload ORDER BY preview.display_name, preview.member_id),
    '[]'::JSONB
  )
  INTO v_previews
  FROM (
    SELECT
      wrapped.member_id,
      COALESCE(profile.display_name_override, wrapped.display_name) AS display_name,
      (
        TO_JSONB(wrapped)
        - ARRAY[
          'id', 'membership_type', 'membership_partner_id', 'title_source',
          'generated_at', 'created_at', 'updated_at'
        ]
      )
      || JSONB_BUILD_OBJECT(
        'wrapped_mode', 'full',
        'display_name', COALESCE(profile.display_name_override, wrapped.display_name),
        'awards', public.get_member_yearly_competition_awards(wrapped.member_id, p_year),
        'hide_coach_panel', COALESCE(profile.hide_coach_panel, FALSE)
      ) AS payload
    FROM public.member_yearly_wrapped AS wrapped
    LEFT JOIN public.member_yearly_award_profiles AS profile
      ON profile.member_id = wrapped.member_id
     AND profile.year = wrapped.year
    WHERE wrapped.year = p_year
      AND (
        (
          v_requester_member_id = v_ming_member_id
          AND (
            wrapped.member_id IN (
              '3ba83648-1f69-418a-8939-76a83e7014cb'::UUID,
              '7d99128c-f292-4396-8431-2bab1880e307'::UUID,
              '3439ea59-8565-4eae-bd44-34214a594d91'::UUID,
              'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID,
              'f20baea4-dc75-4e8e-ab1c-5bda5c3b508e'::UUID,
              'fc6b3861-21ea-4a32-8ce0-8ee7e5561cdf'::UUID,
              'ddc05a94-3205-4f2d-916d-ad0ad8f5495e'::UUID,
              '18740963-46c3-4596-8089-5f02a8b86827'::UUID,
              '6f749f53-d939-470d-a02d-6b9cbc3f1a19'::UUID,
              'ba691903-1596-401c-b156-c7cdbea1c827'::UUID,
              'abe320ff-57fa-45b8-87e8-64594c864685'::UUID,
              'd1aca85b-d66d-4b2d-9a52-2346740b3f26'::UUID,
              '6e062753-7d09-43b6-9025-7b7ea0a77d64'::UUID,
              '058f57e3-8264-4303-b4f1-a0eb5241ac37'::UUID,
              '43dc2e23-a383-41ad-a77a-5ab1b6aebc0b'::UUID,
              '853a8466-de1c-47e1-9fa5-20bdbd583755'::UUID
            )
            OR EXISTS (
              SELECT 1
              FROM public.members AS pj
              WHERE pj.id = wrapped.member_id
                AND (
                  BTRIM(COALESCE(pj.name, '')) = '潘姵如'
                  OR UPPER(BTRIM(COALESCE(pj.nickname, ''))) = 'PJ'
                )
            )
          )
        )
        OR (
          v_requester_member_id = v_lin_yu_member_id
          AND wrapped.member_id IN (
            'f20baea4-dc75-4e8e-ab1c-5bda5c3b508e'::UUID,
            '7d99128c-f292-4396-8431-2bab1880e307'::UUID,
            '3439ea59-8565-4eae-bd44-34214a594d91'::UUID,
            'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID,
            'ddc05a94-3205-4f2d-916d-ad0ad8f5495e'::UUID,
            '18740963-46c3-4596-8089-5f02a8b86827'::UUID,
            '6f749f53-d939-470d-a02d-6b9cbc3f1a19'::UUID,
            'ba691903-1596-401c-b156-c7cdbea1c827'::UUID,
            'd1aca85b-d66d-4b2d-9a52-2346740b3f26'::UUID,
            '6e062753-7d09-43b6-9025-7b7ea0a77d64'::UUID,
            '058f57e3-8264-4303-b4f1-a0eb5241ac37'::UUID,
            '43dc2e23-a383-41ad-a77a-5ab1b6aebc0b'::UUID,
            '853a8466-de1c-47e1-9fa5-20bdbd583755'::UUID
          )
        )
        OR (
          v_requester_member_id NOT IN (v_ming_member_id, v_lin_yu_member_id)
          AND wrapped.member_id IN (
            '3ba83648-1f69-418a-8939-76a83e7014cb'::UUID,
            '7d99128c-f292-4396-8431-2bab1880e307'::UUID,
            '3439ea59-8565-4eae-bd44-34214a594d91'::UUID,
            'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID,
            'f20baea4-dc75-4e8e-ab1c-5bda5c3b508e'::UUID,
            'fc6b3861-21ea-4a32-8ce0-8ee7e5561cdf'::UUID
          )
        )
      )
  ) AS preview;

  RETURN JSONB_BUILD_OBJECT('success', TRUE, 'previews', v_previews);
END;
$$;

REVOKE ALL ON FUNCTION public.get_liff_member_wrapped_previews(TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_liff_member_wrapped_previews(TEXT, INTEGER) TO service_role;

DO $validation$
DECLARE
  v_valid_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO v_valid_count
  FROM public.member_yearly_wrapped
  WHERE member_id = '853a8466-de1c-47e1-9fa5-20bdbd583755'::UUID
    AND year = 2026
    AND display_name = 'CJ'
    AND JSONB_ARRAY_LENGTH(rider_breakdown) = 0
    AND title = '踏浪啟程'
    AND title_copy = '故事才剛開始，最精彩的浪還在後頭。'
    AND title_source = 'manual'
    AND total_minutes = 670
    AND is_published = FALSE;

  IF v_valid_count <> 1 THEN
    RAISE EXCEPTION 'CJ 2026 wrapped validation failed';
  END IF;
END;
$validation$;

COMMIT;
