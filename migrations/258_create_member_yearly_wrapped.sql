BEGIN;

CREATE TABLE IF NOT EXISTS public.member_yearly_wrapped (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  year INTEGER NOT NULL CHECK (year >= 2020),
  cutoff_date DATE NOT NULL,
  display_name TEXT NOT NULL,
  membership_type TEXT,
  membership_partner_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  water_minutes INTEGER NOT NULL DEFAULT 0 CHECK (water_minutes >= 0),
  water_sessions INTEGER NOT NULL DEFAULT 0 CHECK (water_sessions >= 0),
  land_minutes INTEGER NOT NULL DEFAULT 0 CHECK (land_minutes >= 0),
  land_sessions INTEGER NOT NULL DEFAULT 0 CHECK (land_sessions >= 0),
  total_minutes INTEGER NOT NULL DEFAULT 0 CHECK (total_minutes >= 0),
  total_sessions INTEGER NOT NULL DEFAULT 0 CHECK (total_sessions >= 0),
  active_months INTEGER NOT NULL DEFAULT 0 CHECK (active_months >= 0),
  coach_count INTEGER NOT NULL DEFAULT 0 CHECK (coach_count >= 0),
  coach_names TEXT[] NOT NULL DEFAULT '{}',
  top_coach TEXT,
  top_coach_minutes INTEGER NOT NULL DEFAULT 0 CHECK (top_coach_minutes >= 0),
  coach_breakdown JSONB NOT NULL DEFAULT '[]'::JSONB,
  rider_breakdown JSONB NOT NULL DEFAULT '[]'::JSONB,
  boat_count INTEGER NOT NULL DEFAULT 0 CHECK (boat_count >= 0),
  boat_names TEXT[] NOT NULL DEFAULT '{}',
  top_boat TEXT,
  top_boat_minutes INTEGER NOT NULL DEFAULT 0 CHECK (top_boat_minutes >= 0),
  top_boat_percent INTEGER NOT NULL DEFAULT 0 CHECK (top_boat_percent BETWEEN 0 AND 100),
  peak_month TEXT,
  peak_month_minutes INTEGER NOT NULL DEFAULT 0 CHECK (peak_month_minutes >= 0),
  title TEXT,
  title_copy TEXT,
  title_source TEXT NOT NULL DEFAULT 'rule'
    CHECK (title_source IN ('rule', 'excel', 'manual')),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (member_id, year)
);

ALTER TABLE public.member_yearly_wrapped
  ADD COLUMN IF NOT EXISTS coach_breakdown JSONB NOT NULL DEFAULT '[]'::JSONB;
ALTER TABLE public.member_yearly_wrapped
  ADD COLUMN IF NOT EXISTS rider_breakdown JSONB NOT NULL DEFAULT '[]'::JSONB;

CREATE INDEX IF NOT EXISTS idx_member_yearly_wrapped_published
  ON public.member_yearly_wrapped (year, is_published);
CREATE INDEX IF NOT EXISTS idx_member_yearly_wrapped_partner
  ON public.member_yearly_wrapped (membership_partner_id)
  WHERE membership_partner_id IS NOT NULL;

ALTER TABLE public.member_yearly_wrapped ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.member_yearly_wrapped FROM anon, authenticated;
GRANT ALL ON TABLE public.member_yearly_wrapped TO service_role;

CREATE OR REPLACE FUNCTION public.refresh_member_yearly_wrapped(
  p_year INTEGER,
  p_cutoff_exclusive DATE
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_start_at TEXT := make_date(p_year, 1, 1)::TEXT || 'T00:00:00';
  v_end_at TEXT := p_cutoff_exclusive::TEXT || 'T00:00:00';
  v_generated_at TIMESTAMPTZ := clock_timestamp();
  v_count INTEGER;
  v_jerry_coach_ids UUID[];
  v_jerry_coach_id UUID;
BEGIN
  IF p_cutoff_exclusive <= make_date(p_year, 1, 1)
     OR p_cutoff_exclusive > make_date(p_year + 1, 1, 1) THEN
    RAISE EXCEPTION 'Invalid wrapped cutoff % for year %', p_cutoff_exclusive, p_year;
  END IF;

  IF p_year = 2026 THEN
    SELECT ARRAY_AGG(c.id ORDER BY c.id)
    INTO v_jerry_coach_ids
    FROM public.coaches AS c
    WHERE BTRIM(c.name) ILIKE 'Jerry';

    IF COALESCE(CARDINALITY(v_jerry_coach_ids), 0) <> 1 THEN
      RAISE EXCEPTION
        'Expected exactly one Jerry coach for the 2026 household split, found %',
        COALESCE(CARDINALITY(v_jerry_coach_ids), 0);
    END IF;
    v_jerry_coach_id := v_jerry_coach_ids[1];
  END IF;

  WITH participant_data AS (
    SELECT
      bp.id AS participant_id,
      COALESCE(bp.member_id, proxy.member_id) AS member_id,
      GREATEST(COALESCE(bp.duration_min, 0), 0)::INTEGER AS duration_min,
      b.start_at,
      CASE
        WHEN bo.name ILIKE '%陸上%' OR bp.lesson_type ILIKE '%陸上%' THEN TRUE
        ELSE FALSE
      END AS is_land,
      c.id AS coach_id,
      CASE
        WHEN bp.is_teaching IS TRUE
         AND NOT (
          p_year = 2026
          AND COALESCE(bp.member_id, proxy.member_id) =
            '7d99128c-f292-4396-8431-2bab1880e307'::UUID
          AND BTRIM(COALESCE(c.name, '')) = '許書源'
        )
          THEN c.name
      END AS coach_name,
      bo.name AS boat_name,
      CASE
        WHEN p_year = 2026
         AND COALESCE(bp.member_id, proxy.member_id) =
          '3439ea59-8565-4eae-bd44-34214a594d91'::UUID THEN
          CASE
            WHEN bp.coach_id = v_jerry_coach_id THEN 'Zoe'
            ELSE 'Dexter'
          END
        WHEN p_year = 2026
         AND COALESCE(bp.member_id, proxy.member_id) =
          '7d99128c-f292-4396-8431-2bab1880e307'::UUID THEN
          CASE
            WHEN bp.coach_id = v_jerry_coach_id
              OR BTRIM(COALESCE(c.name, '')) IN ('阿寶', '天空')
              THEN '甯甯'
            ELSE '澤澤'
          END
        WHEN p_year = 2026
         AND COALESCE(bp.member_id, proxy.member_id) =
          'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID THEN
          CASE
            WHEN BTRIM(COALESCE(b.actual_rider, '')) ~* 'woody'
             AND BTRIM(COALESCE(b.actual_rider, '')) ~* '(timmy|tommy)'
              THEN '__split__'
            WHEN BTRIM(COALESCE(b.actual_rider, '')) ~* 'woody' THEN 'Woody'
            WHEN BTRIM(COALESCE(b.actual_rider, '')) ~* '(timmy|tommy)' THEN 'Timmy'
            WHEN BTRIM(COALESCE(b.notes, '')) ~* 'woody'
             AND BTRIM(COALESCE(b.notes, '')) ~* '(timmy|tommy)'
              THEN '__split__'
            WHEN BTRIM(COALESCE(b.notes, '')) ~* 'woody' THEN 'Woody'
            WHEN BTRIM(COALESCE(b.notes, '')) ~* '(timmy|tommy)' THEN 'Timmy'
            ELSE '__split__'
          END
        ELSE NULL
      END AS rider_name
    FROM public.booking_participants AS bp
    JOIN public.bookings AS b ON b.id = bp.booking_id
    LEFT JOIN public.boats AS bo ON bo.id = b.boat_id
    LEFT JOIN public.coaches AS c ON c.id = bp.coach_id
    LEFT JOIN LATERAL (
      SELECT t.member_id
      FROM public.transactions AS t
      WHERE t.booking_participant_id = bp.id
        AND t.transaction_type = 'consume'
      ORDER BY t.id
      LIMIT 1
    ) AS proxy ON TRUE
    WHERE COALESCE(bp.is_deleted, FALSE) = FALSE
      AND COALESCE(b.status, 'confirmed') <> 'cancelled'
      AND COALESCE(bp.duration_min, 0) > 0
      AND b.start_at >= v_start_at
      AND b.start_at < v_end_at
      AND COALESCE(bp.member_id, proxy.member_id) IS NOT NULL
  ),
  member_totals AS (
    SELECT
      pd.member_id,
      COALESCE(SUM(pd.duration_min) FILTER (WHERE NOT pd.is_land), 0)::INTEGER AS water_minutes,
      COUNT(*) FILTER (WHERE NOT pd.is_land)::INTEGER AS water_sessions,
      COALESCE(SUM(pd.duration_min) FILTER (WHERE pd.is_land), 0)::INTEGER AS land_minutes,
      COUNT(*) FILTER (WHERE pd.is_land)::INTEGER AS land_sessions,
      COALESCE(SUM(pd.duration_min), 0)::INTEGER AS total_minutes,
      COUNT(*)::INTEGER AS total_sessions,
      COUNT(DISTINCT LEFT(pd.start_at, 7))::INTEGER AS active_months
    FROM participant_data AS pd
    GROUP BY pd.member_id
  ),
  coach_totals AS (
    SELECT
      pd.member_id,
      pd.coach_id,
      pd.coach_name,
      SUM(pd.duration_min)::INTEGER AS minutes,
      COUNT(*)::INTEGER AS sessions,
      COALESCE(SUM(pd.duration_min) FILTER (WHERE NOT pd.is_land), 0)::INTEGER AS water_minutes,
      COALESCE(SUM(pd.duration_min) FILTER (WHERE pd.is_land), 0)::INTEGER AS land_minutes
    FROM participant_data AS pd
    WHERE pd.coach_name IS NOT NULL
    GROUP BY pd.member_id, pd.coach_id, pd.coach_name
  ),
  coach_totals_with_share AS (
    SELECT
      ct.*,
      ROUND(
        ct.minutes * 100.0
        / NULLIF(SUM(ct.minutes) OVER (PARTITION BY ct.member_id), 0)
      )::INTEGER AS percent
    FROM coach_totals AS ct
  ),
  coach_summary AS (
    SELECT
      ct.member_id,
      COUNT(*)::INTEGER AS coach_count,
      ARRAY_AGG(ct.coach_name ORDER BY ct.minutes DESC, ct.coach_name) AS coach_names,
      (ARRAY_AGG(ct.coach_name ORDER BY ct.minutes DESC, ct.coach_name))[1] AS top_coach,
      (ARRAY_AGG(ct.minutes ORDER BY ct.minutes DESC, ct.coach_name))[1] AS top_coach_minutes,
      JSONB_AGG(
        JSONB_BUILD_OBJECT(
          'name', ct.coach_name,
          'minutes', ct.minutes,
          'sessions', ct.sessions,
          'water_minutes', ct.water_minutes,
          'land_minutes', ct.land_minutes,
          'percent', ct.percent
        )
        ORDER BY ct.minutes DESC, ct.coach_name
      ) AS coach_breakdown
    FROM coach_totals_with_share AS ct
    GROUP BY ct.member_id
  ),
  rider_participant_data AS (
    SELECT
      pd.member_id,
      pd.rider_name,
      pd.duration_min::NUMERIC AS rider_duration_min,
      pd.start_at,
      pd.is_land,
      pd.coach_id,
      pd.coach_name,
      pd.boat_name
    FROM participant_data AS pd
    WHERE pd.rider_name IS NOT NULL
      AND pd.rider_name <> '__split__'

    UNION ALL

    SELECT
      pd.member_id,
      split.rider_name,
      pd.duration_min::NUMERIC / 2 AS rider_duration_min,
      pd.start_at,
      pd.is_land,
      pd.coach_id,
      pd.coach_name,
      pd.boat_name
    FROM participant_data AS pd
    CROSS JOIN (
      VALUES ('Timmy'::TEXT), ('Woody'::TEXT)
    ) AS split(rider_name)
    WHERE pd.rider_name = '__split__'
  ),
  rider_totals AS (
    SELECT
      rpd.member_id,
      rpd.rider_name,
      CASE
        WHEN rpd.member_id = 'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID
         AND rpd.rider_name = 'Timmy'
          THEN FLOOR(COALESCE(SUM(rpd.rider_duration_min) FILTER (WHERE NOT rpd.is_land), 0))::INTEGER
        WHEN rpd.member_id = 'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID
         AND rpd.rider_name = 'Woody'
          THEN CEIL(COALESCE(SUM(rpd.rider_duration_min) FILTER (WHERE NOT rpd.is_land), 0))::INTEGER
        ELSE ROUND(COALESCE(SUM(rpd.rider_duration_min) FILTER (WHERE NOT rpd.is_land), 0))::INTEGER
      END AS water_minutes,
      COUNT(*) FILTER (WHERE NOT rpd.is_land)::INTEGER AS water_sessions,
      ROUND(COALESCE(SUM(rpd.rider_duration_min) FILTER (WHERE rpd.is_land), 0))::INTEGER AS land_minutes,
      COUNT(*) FILTER (WHERE rpd.is_land)::INTEGER AS land_sessions,
      CASE
        WHEN rpd.member_id = 'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID
         AND rpd.rider_name = 'Timmy'
          THEN FLOOR(COALESCE(SUM(rpd.rider_duration_min), 0))::INTEGER
        WHEN rpd.member_id = 'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID
         AND rpd.rider_name = 'Woody'
          THEN CEIL(COALESCE(SUM(rpd.rider_duration_min), 0))::INTEGER
        ELSE ROUND(COALESCE(SUM(rpd.rider_duration_min), 0))::INTEGER
      END AS total_minutes,
      COUNT(*)::INTEGER AS total_sessions,
      COUNT(DISTINCT LEFT(rpd.start_at, 7))::INTEGER AS active_months
    FROM rider_participant_data AS rpd
    GROUP BY rpd.member_id, rpd.rider_name
  ),
  rider_coach_totals AS (
    SELECT
      rpd.member_id,
      rpd.rider_name,
      rpd.coach_id,
      rpd.coach_name,
      ROUND(SUM(rpd.rider_duration_min))::INTEGER AS minutes,
      COUNT(*)::INTEGER AS sessions
    FROM rider_participant_data AS rpd
    WHERE rpd.coach_name IS NOT NULL
    GROUP BY rpd.member_id, rpd.rider_name, rpd.coach_id, rpd.coach_name
  ),
  rider_coach_summary AS (
    SELECT
      rct.member_id,
      rct.rider_name,
      COUNT(*)::INTEGER AS coach_count,
      ARRAY_AGG(rct.coach_name ORDER BY rct.minutes DESC, rct.coach_name) AS coach_names,
      (ARRAY_AGG(rct.coach_name ORDER BY rct.minutes DESC, rct.coach_name))[1] AS top_coach,
      (ARRAY_AGG(rct.minutes ORDER BY rct.minutes DESC, rct.coach_name))[1] AS top_coach_minutes,
      JSONB_AGG(
        JSONB_BUILD_OBJECT(
          'name', rct.coach_name,
          'minutes', rct.minutes,
          'sessions', rct.sessions
        )
        ORDER BY rct.minutes DESC, rct.coach_name
      ) AS coach_breakdown
    FROM rider_coach_totals AS rct
    GROUP BY rct.member_id, rct.rider_name
  ),
  rider_boat_totals AS (
    SELECT
      rpd.member_id,
      rpd.rider_name,
      rpd.boat_name,
      ROUND(SUM(rpd.rider_duration_min))::INTEGER AS minutes
    FROM rider_participant_data AS rpd
    WHERE NOT rpd.is_land
      AND rpd.boat_name IS NOT NULL
    GROUP BY rpd.member_id, rpd.rider_name, rpd.boat_name
  ),
  rider_boat_summary AS (
    SELECT
      rbt.member_id,
      rbt.rider_name,
      COUNT(*)::INTEGER AS boat_count,
      ARRAY_AGG(rbt.boat_name ORDER BY rbt.minutes DESC, rbt.boat_name) AS boat_names,
      (ARRAY_AGG(rbt.boat_name ORDER BY rbt.minutes DESC, rbt.boat_name))[1] AS top_boat,
      (ARRAY_AGG(rbt.minutes ORDER BY rbt.minutes DESC, rbt.boat_name))[1] AS top_boat_minutes
    FROM rider_boat_totals AS rbt
    GROUP BY rbt.member_id, rbt.rider_name
  ),
  rider_month_totals AS (
    SELECT
      rpd.member_id,
      rpd.rider_name,
      LEFT(rpd.start_at, 7) AS month,
      ROUND(SUM(rpd.rider_duration_min))::INTEGER AS minutes
    FROM rider_participant_data AS rpd
    GROUP BY rpd.member_id, rpd.rider_name, LEFT(rpd.start_at, 7)
  ),
  rider_month_summary AS (
    SELECT
      rmt.member_id,
      rmt.rider_name,
      (ARRAY_AGG(rmt.month ORDER BY rmt.minutes DESC, rmt.month))[1] AS peak_month,
      (ARRAY_AGG(rmt.minutes ORDER BY rmt.minutes DESC, rmt.month))[1] AS peak_month_minutes
    FROM rider_month_totals AS rmt
    GROUP BY rmt.member_id, rmt.rider_name
  ),
  rider_metrics AS (
    SELECT
      rt.*,
      COALESCE(rcs.coach_count, 0) AS coach_count,
      COALESCE(rcs.coach_names, '{}'::TEXT[]) AS coach_names,
      rcs.top_coach,
      COALESCE(rcs.top_coach_minutes, 0) AS top_coach_minutes,
      COALESCE(rcs.coach_breakdown, '[]'::JSONB) AS coach_breakdown,
      COALESCE(rbs.boat_count, 0) AS boat_count,
      COALESCE(rbs.boat_names, '{}'::TEXT[]) AS boat_names,
      rbs.top_boat,
      COALESCE(rbs.top_boat_minutes, 0) AS top_boat_minutes,
      CASE
        WHEN rt.water_minutes > 0
          THEN ROUND(COALESCE(rbs.top_boat_minutes, 0) * 100.0 / rt.water_minutes)::INTEGER
        ELSE 0
      END AS top_boat_percent,
      rms.peak_month,
      COALESCE(rms.peak_month_minutes, 0) AS peak_month_minutes
    FROM rider_totals AS rt
    LEFT JOIN rider_coach_summary AS rcs
      ON rcs.member_id = rt.member_id
     AND rcs.rider_name = rt.rider_name
    LEFT JOIN rider_boat_summary AS rbs
      ON rbs.member_id = rt.member_id
     AND rbs.rider_name = rt.rider_name
    LEFT JOIN rider_month_summary AS rms
      ON rms.member_id = rt.member_id
     AND rms.rider_name = rt.rider_name
  ),
  rider_summary AS (
    SELECT
      rm.member_id,
      JSONB_AGG(
        JSONB_BUILD_OBJECT(
          'name', rm.rider_name,
          'water_minutes', rm.water_minutes,
          'water_sessions', rm.water_sessions,
          'land_minutes', rm.land_minutes,
          'land_sessions', rm.land_sessions,
          'total_minutes', rm.total_minutes,
          'total_sessions', rm.total_sessions,
          'active_months', rm.active_months,
          'coach_count', rm.coach_count,
          'coach_names', rm.coach_names,
          'top_coach', rm.top_coach,
          'top_coach_minutes', rm.top_coach_minutes,
          'coach_breakdown', rm.coach_breakdown,
          'boat_count', rm.boat_count,
          'boat_names', rm.boat_names,
          'top_boat', rm.top_boat,
          'top_boat_minutes', rm.top_boat_minutes,
          'top_boat_percent', rm.top_boat_percent,
          'peak_month', rm.peak_month,
          'peak_month_minutes', rm.peak_month_minutes,
          'title', CASE
            WHEN rm.total_sessions = 0 THEN '等待下一道浪'
            WHEN rm.active_months >= 9 THEN '全年無休營業中'
            WHEN rm.coach_count >= 5 THEN '教練收藏家'
            WHEN rm.boat_count >= 4 THEN '自由航線'
            WHEN rm.water_minutes > 0 AND rm.land_minutes > 0 THEN '水陸兩棲類'
            WHEN rm.top_boat_percent >= 80 AND rm.top_boat IS NOT NULL THEN rm.top_boat || ' 本命'
            WHEN rm.water_sessions >= 80 THEN '浪上常駐'
            ELSE '今年有浪'
          END,
          'title_copy', CASE
            WHEN rm.total_sessions = 0 THEN '下一趟故事，正等著開始。'
            WHEN rm.active_months >= 9 THEN '季節一路向前，你和水上的約定始終都在。'
            WHEN rm.coach_count >= 5 THEN '每位教練，都替今年留下不同的一道浪。'
            WHEN rm.boat_count >= 4 THEN '不設固定航線，哪一艘船都有你的位子。'
            WHEN rm.water_minutes > 0 AND rm.land_minutes > 0 THEN '水上練浪，陸上練功，熱愛從來不只一種形式。'
            WHEN rm.top_boat_percent >= 80 AND rm.top_boat IS NOT NULL
              THEN '今年的浪，大多由 ' || rm.top_boat || ' 寫下。'
            WHEN rm.water_sessions >= 80 THEN '一次又一次下水，把熱愛練成了日常。'
            ELSE '今年，你也在水上留下了自己的浪。'
          END
        )
        ORDER BY
          CASE rm.rider_name
            WHEN 'Zoe' THEN 1
            WHEN 'Dexter' THEN 2
            WHEN '甯甯' THEN 1
            WHEN '澤澤' THEN 2
            WHEN 'Timmy' THEN 1
            WHEN 'Woody' THEN 2
            ELSE 3
          END
      ) AS rider_breakdown
    FROM rider_metrics AS rm
    GROUP BY rm.member_id
  ),
  boat_totals AS (
    SELECT
      pd.member_id,
      pd.boat_name,
      SUM(pd.duration_min)::INTEGER AS minutes
    FROM participant_data AS pd
    WHERE NOT pd.is_land
      AND pd.boat_name IS NOT NULL
    GROUP BY pd.member_id, pd.boat_name
  ),
  boat_summary AS (
    SELECT
      bt.member_id,
      COUNT(*)::INTEGER AS boat_count,
      ARRAY_AGG(bt.boat_name ORDER BY bt.minutes DESC, bt.boat_name) AS boat_names,
      (ARRAY_AGG(bt.boat_name ORDER BY bt.minutes DESC, bt.boat_name))[1] AS top_boat,
      (ARRAY_AGG(bt.minutes ORDER BY bt.minutes DESC, bt.boat_name))[1] AS top_boat_minutes
    FROM boat_totals AS bt
    GROUP BY bt.member_id
  ),
  month_totals AS (
    SELECT
      pd.member_id,
      LEFT(pd.start_at, 7) AS month,
      SUM(pd.duration_min)::INTEGER AS minutes
    FROM participant_data AS pd
    GROUP BY pd.member_id, LEFT(pd.start_at, 7)
  ),
  month_summary AS (
    SELECT
      mt.member_id,
      (ARRAY_AGG(mt.month ORDER BY mt.minutes DESC, mt.month))[1] AS peak_month,
      (ARRAY_AGG(mt.minutes ORDER BY mt.minutes DESC, mt.month))[1] AS peak_month_minutes
    FROM month_totals AS mt
    GROUP BY mt.member_id
  ),
  source_rows AS (
    SELECT
      m.id AS member_id,
      COALESCE(NULLIF(BTRIM(m.nickname), ''), m.name) AS display_name,
      m.membership_type,
      m.membership_partner_id,
      COALESCE(mt.water_minutes, 0) AS water_minutes,
      COALESCE(mt.water_sessions, 0) AS water_sessions,
      COALESCE(mt.land_minutes, 0) AS land_minutes,
      COALESCE(mt.land_sessions, 0) AS land_sessions,
      COALESCE(mt.total_minutes, 0) AS total_minutes,
      COALESCE(mt.total_sessions, 0) AS total_sessions,
      COALESCE(mt.active_months, 0) AS active_months,
      COALESCE(cs.coach_count, 0) AS coach_count,
      COALESCE(cs.coach_names, '{}'::TEXT[]) AS coach_names,
      cs.top_coach,
      COALESCE(cs.top_coach_minutes, 0) AS top_coach_minutes,
      COALESCE(cs.coach_breakdown, '[]'::JSONB) AS coach_breakdown,
      COALESCE(rs.rider_breakdown, '[]'::JSONB) AS rider_breakdown,
      COALESCE(bs.boat_count, 0) AS boat_count,
      COALESCE(bs.boat_names, '{}'::TEXT[]) AS boat_names,
      bs.top_boat,
      COALESCE(bs.top_boat_minutes, 0) AS top_boat_minutes,
      CASE
        WHEN COALESCE(mt.water_minutes, 0) > 0
          THEN ROUND(COALESCE(bs.top_boat_minutes, 0) * 100.0 / mt.water_minutes)::INTEGER
        ELSE 0
      END AS top_boat_percent,
      ms.peak_month,
      COALESCE(ms.peak_month_minutes, 0) AS peak_month_minutes
    FROM public.members AS m
    LEFT JOIN member_totals AS mt ON mt.member_id = m.id
    LEFT JOIN coach_summary AS cs ON cs.member_id = m.id
    LEFT JOIN rider_summary AS rs ON rs.member_id = m.id
    LEFT JOIN boat_summary AS bs ON bs.member_id = m.id
    LEFT JOIN month_summary AS ms ON ms.member_id = m.id
    WHERE COALESCE(mt.water_sessions, 0) > 0
  )
  INSERT INTO public.member_yearly_wrapped (
    member_id,
    year,
    cutoff_date,
    display_name,
    membership_type,
    membership_partner_id,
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
    generated_at,
    updated_at
  )
  SELECT
    sr.member_id,
    p_year,
    p_cutoff_exclusive - 1,
    sr.display_name,
    sr.membership_type,
    sr.membership_partner_id,
    sr.water_minutes,
    sr.water_sessions,
    sr.land_minutes,
    sr.land_sessions,
    sr.total_minutes,
    sr.total_sessions,
    sr.active_months,
    sr.coach_count,
    sr.coach_names,
    sr.top_coach,
    sr.top_coach_minutes,
    sr.coach_breakdown,
    sr.rider_breakdown,
    sr.boat_count,
    sr.boat_names,
    sr.top_boat,
    sr.top_boat_minutes,
    sr.top_boat_percent,
    sr.peak_month,
    sr.peak_month_minutes,
    CASE
      WHEN sr.total_sessions = 0 THEN '等待下一道浪'
      WHEN sr.active_months >= 9 THEN '全年無休營業中'
      WHEN sr.coach_count >= 5 THEN '教練收藏家'
      WHEN sr.boat_count >= 4 THEN '自由航線'
      WHEN sr.water_minutes > 0 AND sr.land_minutes > 0 THEN '水陸兩棲類'
      WHEN sr.top_boat_percent >= 80 AND sr.top_boat IS NOT NULL THEN sr.top_boat || ' 本命'
      WHEN sr.water_sessions >= 80 THEN '浪上常駐'
      ELSE '今年有浪'
    END,
    CASE
      WHEN sr.total_sessions = 0 THEN '下一趟故事，正等著開始。'
      WHEN sr.active_months >= 9 THEN '季節一路向前，你和水上的約定始終都在。'
      WHEN sr.coach_count >= 5 THEN '每位教練，都替今年留下不同的一道浪。'
      WHEN sr.boat_count >= 4 THEN '不設固定航線，哪一艘船都有你的位子。'
      WHEN sr.water_minutes > 0 AND sr.land_minutes > 0 THEN '水上練浪，陸上練功，熱愛從來不只一種形式。'
      WHEN sr.top_boat_percent >= 80 AND sr.top_boat IS NOT NULL
        THEN '今年的浪，大多由 ' || sr.top_boat || ' 寫下。'
      WHEN sr.water_sessions >= 80 THEN '一次又一次下水，把熱愛練成了日常。'
      ELSE '今年，你也在水上留下了自己的浪。'
    END,
    'rule',
    v_generated_at,
    now()
  FROM source_rows AS sr
  ON CONFLICT (member_id, year) DO UPDATE SET
    cutoff_date = EXCLUDED.cutoff_date,
    display_name = EXCLUDED.display_name,
    membership_type = EXCLUDED.membership_type,
    membership_partner_id = EXCLUDED.membership_partner_id,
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
    title = CASE
      WHEN member_yearly_wrapped.title_source = 'rule' THEN EXCLUDED.title
      ELSE member_yearly_wrapped.title
    END,
    title_copy = CASE
      WHEN member_yearly_wrapped.title_source = 'rule' THEN EXCLUDED.title_copy
      ELSE member_yearly_wrapped.title_copy
    END,
    generated_at = EXCLUDED.generated_at,
    updated_at = now();

  GET DIAGNOSTICS v_count = ROW_COUNT;

  DELETE FROM public.member_yearly_wrapped AS stale
  WHERE stale.year = p_year
    AND stale.generated_at <> v_generated_at;

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.refresh_member_yearly_wrapped(INTEGER, DATE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.refresh_member_yearly_wrapped(INTEGER, DATE) TO service_role;

CREATE OR REPLACE FUNCTION public.get_liff_member_wrapped(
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
  v_member_id UUID;
  v_wrapped JSONB;
BEGIN
  IF NULLIF(BTRIM(p_line_user_id), '') IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', '缺少 LINE 使用者識別');
  END IF;

  SELECT lb.member_id
  INTO v_member_id
  FROM public.line_bindings AS lb
  WHERE lb.line_user_id = p_line_user_id
    AND lb.status = 'active'
  LIMIT 1;

  IF v_member_id IS NULL THEN
    RETURN jsonb_build_object('success', true, 'wrapped', NULL);
  END IF;

  SELECT to_jsonb(wrapped_row) - 'member_id' - 'is_published' - 'title_source'
  INTO v_wrapped
  FROM (
    SELECT
      myw.year,
      myw.cutoff_date,
      myw.display_name,
      myw.water_minutes,
      myw.water_sessions,
      myw.land_minutes,
      myw.land_sessions,
      myw.total_minutes,
      myw.total_sessions,
      myw.active_months,
      myw.coach_count,
      myw.coach_names,
      myw.top_coach,
      myw.top_coach_minutes,
      myw.coach_breakdown,
      myw.rider_breakdown,
      myw.boat_count,
      myw.boat_names,
      myw.top_boat,
      myw.top_boat_minutes,
      myw.top_boat_percent,
      myw.peak_month,
      myw.peak_month_minutes,
      myw.title,
      myw.title_copy
    FROM public.member_yearly_wrapped AS myw
    WHERE myw.member_id = v_member_id
      AND myw.year = p_year
      AND myw.is_published = TRUE
    LIMIT 1
  ) AS wrapped_row;

  RETURN jsonb_build_object('success', true, 'wrapped', v_wrapped);
END;
$$;

REVOKE ALL ON FUNCTION public.get_liff_member_wrapped(TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_liff_member_wrapped(TEXT, INTEGER) TO service_role;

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
BEGIN
  SELECT lb.member_id
  INTO v_requester_member_id
  FROM public.line_bindings AS lb
  WHERE lb.line_user_id = p_line_user_id
    AND lb.status = 'active'
  LIMIT 1;

  IF v_requester_member_id IS DISTINCT FROM
    '3ba83648-1f69-418a-8939-76a83e7014cb'::UUID THEN
    RETURN jsonb_build_object('success', true, 'previews', '[]'::JSONB);
  END IF;

  SELECT COALESCE(
    JSONB_AGG(to_jsonb(preview_row) ORDER BY preview_row.display_name, preview_row.member_id),
    '[]'::JSONB
  )
  INTO v_previews
  FROM (
    SELECT
      myw.member_id,
      myw.year,
      myw.cutoff_date,
      myw.display_name,
      myw.water_minutes,
      myw.water_sessions,
      myw.land_minutes,
      myw.land_sessions,
      myw.total_minutes,
      myw.total_sessions,
      myw.active_months,
      myw.coach_count,
      myw.coach_names,
      myw.top_coach,
      myw.top_coach_minutes,
      myw.coach_breakdown,
      myw.rider_breakdown,
      myw.boat_count,
      myw.boat_names,
      myw.top_boat,
      myw.top_boat_minutes,
      myw.top_boat_percent,
      myw.peak_month,
      myw.peak_month_minutes,
      myw.title,
      myw.title_copy,
      myw.is_published
    FROM public.member_yearly_wrapped AS myw
    WHERE myw.year = p_year
      AND myw.member_id IN (
        '3ba83648-1f69-418a-8939-76a83e7014cb'::UUID,
        '7d99128c-f292-4396-8431-2bab1880e307'::UUID,
        '3439ea59-8565-4eae-bd44-34214a594d91'::UUID,
        'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID,
        'f20baea4-dc75-4e8e-ab1c-5bda5c3b508e'::UUID,
        'fc6b3861-21ea-4a32-8ce0-8ee7e5561cdf'::UUID
      )
  ) AS preview_row;

  RETURN jsonb_build_object('success', true, 'previews', v_previews);
END;
$$;

REVOKE ALL ON FUNCTION public.get_liff_member_wrapped_previews(TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_liff_member_wrapped_previews(TEXT, INTEGER) TO service_role;

SELECT public.refresh_member_yearly_wrapped(2026, DATE '2026-12-01');

UPDATE public.member_yearly_wrapped
SET is_published = FALSE,
    updated_at = now()
WHERE year = 2026;

UPDATE public.member_yearly_wrapped AS myw
SET
  title = seed.title,
  title_copy = seed.title_copy,
  title_source = 'manual',
  is_published = TRUE,
  updated_at = now()
FROM (
  VALUES
    ('3ba83648-1f69-418a-8939-76a83e7014cb'::UUID, 'ES 地縛靈', '我們合理懷疑，你住在這裡。'),
    ('fc6b3861-21ea-4a32-8ce0-8ee7e5561cdf'::UUID, '跟船常駐席', '只要有船，就不會缺席。'),
    ('f20baea4-dc75-4e8e-ab1c-5bda5c3b508e'::UUID, 'ES 商品部水上分部', '下水練招，上岸營業。')
) AS seed(member_id, title, title_copy)
WHERE myw.member_id = seed.member_id
  AND myw.year = 2026;

DO $$
DECLARE
  v_published_count INTEGER;
  v_invalid_coach_breakdown_count INTEGER;
  v_valid_family_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO v_published_count
  FROM public.member_yearly_wrapped
  WHERE year = 2026
    AND is_published = TRUE;

  IF v_published_count <> 3 THEN
    RAISE EXCEPTION
      'Expected exactly 3 published 2026 wrapped demos, found %',
      v_published_count;
  END IF;

  SELECT COUNT(*)
  INTO v_invalid_coach_breakdown_count
  FROM public.member_yearly_wrapped
  WHERE year = 2026
    AND coach_count <> JSONB_ARRAY_LENGTH(coach_breakdown);

  IF v_invalid_coach_breakdown_count <> 0 THEN
    RAISE EXCEPTION
      'Found % wrapped rows with an incomplete coach breakdown',
      v_invalid_coach_breakdown_count;
  END IF;

  SELECT COUNT(*)
  INTO v_valid_family_count
  FROM public.member_yearly_wrapped AS myw
  WHERE myw.year = 2026
    AND (
      (
        myw.member_id = '3439ea59-8565-4eae-bd44-34214a594d91'::UUID
        AND myw.rider_breakdown @> '[{"name":"Zoe"},{"name":"Dexter"}]'::JSONB
      )
      OR
      (
        myw.member_id = '7d99128c-f292-4396-8431-2bab1880e307'::UUID
        AND myw.rider_breakdown @> '[{"name":"甯甯"},{"name":"澤澤"}]'::JSONB
      )
      OR
      (
        myw.member_id = 'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID
        AND myw.rider_breakdown @> '[{"name":"Timmy"},{"name":"Woody"}]'::JSONB
      )
    )
    AND (
      SELECT COALESCE(SUM((rider.value ->> 'water_minutes')::INTEGER), 0)
      FROM JSONB_ARRAY_ELEMENTS(myw.rider_breakdown) AS rider(value)
    ) = myw.water_minutes
    AND (
      SELECT COALESCE(SUM((rider.value ->> 'total_minutes')::INTEGER), 0)
      FROM JSONB_ARRAY_ELEMENTS(myw.rider_breakdown) AS rider(value)
    ) = myw.total_minutes;

  IF v_valid_family_count <> 3 THEN
    RAISE EXCEPTION
      'Expected 3 complete family wrapped breakdowns, found %',
      v_valid_family_count;
  END IF;
END;
$$;

COMMIT;
