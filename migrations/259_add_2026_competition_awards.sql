BEGIN;

CREATE TABLE IF NOT EXISTS public.member_yearly_competition_awards (
  id BIGSERIAL PRIMARY KEY,
  member_id UUID REFERENCES public.members(id) ON DELETE CASCADE,
  year INTEGER NOT NULL CHECK (year >= 2020),
  event_key TEXT NOT NULL,
  event_name TEXT NOT NULL,
  event_date DATE NOT NULL,
  event_end_date DATE,
  event_location TEXT NOT NULL,
  is_overseas BOOLEAN NOT NULL DEFAULT FALSE,
  athlete_name TEXT NOT NULL,
  sport TEXT NOT NULL CHECK (sport IN ('Wakeboard', 'Wakesurf')),
  division TEXT NOT NULL,
  placement_rank INTEGER NOT NULL CHECK (placement_rank BETWEEN 1 AND 99),
  event_order INTEGER NOT NULL CHECK (event_order > 0),
  award_order INTEGER NOT NULL CHECK (award_order > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (year, event_key, athlete_name, sport, division, placement_rank)
);

CREATE INDEX IF NOT EXISTS idx_member_yearly_competition_awards_member
  ON public.member_yearly_competition_awards (member_id, year, event_order, award_order);

CREATE TABLE IF NOT EXISTS public.member_yearly_award_profiles (
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  year INTEGER NOT NULL CHECK (year >= 2020),
  display_name_override TEXT,
  hide_coach_panel BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id, year)
);

ALTER TABLE public.member_yearly_competition_awards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_yearly_award_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.member_yearly_competition_awards FROM anon, authenticated;
REVOKE ALL ON TABLE public.member_yearly_award_profiles FROM anon, authenticated;
GRANT ALL ON TABLE public.member_yearly_competition_awards TO service_role;
GRANT ALL ON TABLE public.member_yearly_award_profiles TO service_role;

CREATE TEMP TABLE award_event_seed (
  event_key TEXT PRIMARY KEY,
  event_name TEXT NOT NULL,
  event_date DATE NOT NULL,
  event_end_date DATE,
  event_location TEXT NOT NULL,
  is_overseas BOOLEAN NOT NULL,
  event_order INTEGER NOT NULL
) ON COMMIT DROP;

INSERT INTO award_event_seed VALUES
  ('new-taipei-international', '2026 新北國際滑水賽', '2026-05-02', '2026-05-03', '新北', FALSE, 1),
  ('national-team-selection', '115 年度拖艇滑水國家代表隊選拔', '2026-05-15', '2026-05-17', '台灣', FALSE, 2),
  ('wake-up-festival', 'WAKE UP FESTIVAL', '2026-05-30', '2026-05-31', '韓國', TRUE, 3),
  ('x-cube-cup', 'CWSA X-CUBE CUP', '2026-06-07', NULL, '日本千葉', TRUE, 4),
  ('cwsa-world-tour-tpe', '2026 CWSA Wakesurf World Tour - TPE', '2026-06-27', '2026-06-28', '台北', FALSE, 5),
  ('panda-cup', '2026 三岔湖熊貓盃滑水公開賽', '2026-08-21', '2026-08-23', '中國成都', TRUE, 6),
  ('asian-championship', '2026 CWSA Wakesurfing Asian Championship', '2026-08-29', '2026-08-30', '韓國首爾', TRUE, 7),
  ('chinese-taipei-wake-open', '2026 Chinese Taipei Wake Open', '2026-09-04', '2026-09-06', '台北', FALSE, 8),
  ('national-cup', '115 學年度全國盃滑水錦標賽', '2026-09-18', '2026-09-20', '新北微風運河', FALSE, 9),
  ('cwsa-world-championships', '2026 CWSA Wakesurf World Championships', '2026-10-06', '2026-10-10', '日本', TRUE, 10),
  ('asia-wakefest-hong-kong', '2026 IWWF Asia Wakefest Hong Kong International', '2026-10-23', '2026-10-25', '香港啟德', TRUE, 11),
  ('iwwf-world-wakesurf', '2026 IWWF World Wakesurf Championships', '2026-10-12', '2026-10-17', '中國杭州', TRUE, 12);

CREATE TEMP TABLE award_recipient_map (
  athlete_name TEXT PRIMARY KEY,
  member_id UUID
) ON COMMIT DROP;

INSERT INTO award_recipient_map VALUES
  ('澤澤', '7d99128c-f292-4396-8431-2bab1880e307'),
  ('Woody', 'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'),
  ('甯甯', '7d99128c-f292-4396-8431-2bab1880e307'),
  ('Dexter', '3439ea59-8565-4eae-bd44-34214a594d91'),
  ('Timmy', 'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'),
  ('Markus', 'ddc05a94-3205-4f2d-916d-ad0ad8f5495e'),
  ('義揚', '2b23653a-7508-4745-8645-704cdcc31c15'),
  ('Mandy王', '32cd83d7-2e56-441b-bbc4-bbe8a9a3d852'),
  ('巨陽尼', 'e4aaaa03-1eda-45e3-92af-7f1f6192d541'),
  ('智凱', '755bdf66-e5df-4509-8a50-804faaf70705'),
  ('可恩', '18740963-46c3-4596-8089-5f02a8b86827'),
  ('Mandy', '0d2d60a7-c0f5-449f-b81c-dd02fcb4e947'),
  ('火隆', '0d2d60a7-c0f5-449f-b81c-dd02fcb4e947'),
  ('Elaine', '85a95fd6-78c9-4bfc-9da5-9a8aac57adb8'),
  ('ed', '812fa678-0acd-44dc-88a9-e11edecf423a'),
  ('Ingrid', 'fc6b3861-21ea-4a32-8ce0-8ee7e5561cdf'),
  ('sky', 'b04197c7-89b6-4b6c-831f-bfe57e19d6c9'),
  ('阿平', 'de30c744-ad1e-4e97-bd66-5336dec832d2'),
  ('Tin', '1e52a465-e01d-4086-9766-81ef3037377e'),
  ('EHA綺', '6f749f53-d939-470d-a02d-6b9cbc3f1a19'),
  ('大貓咪', '304dbbb1-b5a2-4034-b019-edf90037ff19'),
  ('水晶', '514a431f-504f-4542-99ef-5da22af06a81'),
  ('Edison', '612ac1bf-b40a-44b6-9b20-f61a774bda19'),
  ('Chiao', '5e0f4223-50e7-4c7a-b7c1-4cc5eb8649f3'),
  ('Scott', '2c4b46a1-3697-4f99-8b09-3c007d828881'),
  ('Zoe', '3439ea59-8565-4eae-bd44-34214a594d91'),
  ('Remy', '058f57e3-8264-4303-b4f1-a0eb5241ac37'),
  ('Jennifer', 'd1aca85b-d66d-4b2d-9a52-2346740b3f26'),
  ('Apple', '6e062753-7d09-43b6-9025-7b7ea0a77d64'),
  ('瓜', '43dc2e23-a383-41ad-a77a-5ab1b6aebc0b'),
  ('木鳥', 'd94a622d-ce49-4c20-92d4-0c3cc3e4b578'),
  ('廖子傑', NULL);

CREATE TEMP TABLE award_seed (
  event_key TEXT NOT NULL,
  athlete_name TEXT NOT NULL,
  sport TEXT NOT NULL,
  division TEXT NOT NULL,
  placement_rank INTEGER NOT NULL,
  award_order INTEGER NOT NULL
) ON COMMIT DROP;

INSERT INTO award_seed VALUES
  ('new-taipei-international', '澤澤', 'Wakesurf', 'Juniors Men', 1, 1),
  ('new-taipei-international', 'Woody', 'Wakesurf', 'Amateur Men', 1, 2),
  ('new-taipei-international', '甯甯', 'Wakeboard', 'Juniors Women', 2, 3),
  ('new-taipei-international', '甯甯', 'Wakeboard', 'Open Women', 3, 4),
  ('new-taipei-international', 'Dexter', 'Wakesurf', 'Juniors Men', 2, 5),
  ('new-taipei-international', 'Timmy', 'Wakesurf', 'Amateur Men', 2, 6),
  ('new-taipei-international', 'Markus', 'Wakesurf', 'Juniors Men', 3, 7),
  ('new-taipei-international', '義揚', 'Wakeboard', 'Open Men', 3, 8);

INSERT INTO award_seed VALUES
  ('national-team-selection', '甯甯', 'Wakeboard', 'Juniors Women', 1, 1),
  ('national-team-selection', 'Mandy王', 'Wakeboard', 'Masters Women', 2, 2),
  ('national-team-selection', '義揚', 'Wakeboard', 'Open Men', 2, 3),
  ('national-team-selection', '巨陽尼', 'Wakeboard', 'Outlaw Men', 1, 4),
  ('national-team-selection', '智凱', 'Wakesurf', 'Amateur Men', 1, 5),
  ('national-team-selection', '澤澤', 'Wakesurf', 'U14 Men', 1, 6),
  ('national-team-selection', 'Woody', 'Wakesurf', 'U14 Men', 3, 7),
  ('national-team-selection', '可恩', 'Wakesurf', 'Open Women', 3, 8),
  ('national-team-selection', '火隆', 'Wakesurf', 'Open Men', 2, 9),
  ('national-team-selection', 'Dexter', 'Wakesurf', 'Juniors Men', 2, 10),
  ('national-team-selection', 'Markus', 'Wakesurf', 'Juniors Men', 1, 11),
  ('national-team-selection', 'Elaine', 'Wakesurf', 'Veterans Women', 1, 12),
  ('national-team-selection', 'ed', 'Wakesurf', 'Masters Men', 2, 13);

INSERT INTO award_seed VALUES
  ('wake-up-festival', '澤澤', 'Wakesurf', 'Amateur Men', 3, 1),
  ('wake-up-festival', 'Ingrid', 'Wakesurf', 'Amateur Women', 3, 2),
  ('wake-up-festival', 'ed', 'Wakesurf', 'Open Men', 3, 3);

INSERT INTO award_seed VALUES
  ('x-cube-cup', '澤澤', 'Wakesurf', 'Amateur Men', 1, 1),
  ('x-cube-cup', '可恩', 'Wakesurf', 'Outlaw Women', 2, 2),
  ('x-cube-cup', 'Dexter', 'Wakesurf', 'Amateur Men', 2, 3),
  ('x-cube-cup', 'Woody', 'Wakesurf', 'Juniors Men', 2, 4),
  ('x-cube-cup', 'sky', 'Wakesurf', 'Outlaw Men', 3, 5),
  ('x-cube-cup', 'Timmy', 'Wakesurf', 'Juniors Men', 3, 6);

INSERT INTO award_seed VALUES
  ('cwsa-world-tour-tpe', '澤澤', 'Wakesurf', 'Amateur Men', 1, 1),
  ('cwsa-world-tour-tpe', 'ed', 'Wakesurf', 'Outlaw Men', 1, 2),
  ('cwsa-world-tour-tpe', '阿平', 'Wakesurf', 'Beginner Men', 1, 3),
  ('cwsa-world-tour-tpe', 'Tin', 'Wakesurf', 'Beginner Women', 1, 4),
  ('cwsa-world-tour-tpe', 'Elaine', 'Wakesurf', 'Masters Women', 1, 5),
  ('cwsa-world-tour-tpe', 'EHA綺', 'Wakesurf', 'Outlaw Women', 2, 6),
  ('cwsa-world-tour-tpe', '大貓咪', 'Wakesurf', 'Masters Women', 2, 7),
  ('cwsa-world-tour-tpe', '水晶', 'Wakesurf', 'Beginner Women', 2, 8),
  ('cwsa-world-tour-tpe', 'Markus', 'Wakesurf', 'Amateur Men', 2, 9),
  ('cwsa-world-tour-tpe', 'Edison', 'Wakesurf', 'Beginner Men', 2, 10),
  ('cwsa-world-tour-tpe', 'Timmy', 'Wakesurf', 'Juniors Men', 2, 11),
  ('cwsa-world-tour-tpe', 'Mandy', 'Wakesurf', 'Masters Women', 3, 12),
  ('cwsa-world-tour-tpe', '火隆', 'Wakesurf', 'Open Men', 3, 13),
  ('cwsa-world-tour-tpe', 'Woody', 'Wakesurf', 'Juniors Men', 3, 14),
  ('cwsa-world-tour-tpe', '可恩', 'Wakesurf', 'Outlaw Women', 3, 15),
  ('cwsa-world-tour-tpe', '智凱', 'Wakesurf', 'Amateur Men', 3, 16),
  ('cwsa-world-tour-tpe', 'Chiao', 'Wakesurf', 'Beginner Women', 3, 17),
  ('cwsa-world-tour-tpe', '廖子傑', 'Wakesurf', 'Beginner Men', 3, 18);

INSERT INTO award_seed VALUES
  ('panda-cup', '火隆', 'Wakesurf', 'Open Men', 1, 1),
  ('panda-cup', '智凱', 'Wakesurf', 'Amateur Men', 1, 2),
  ('panda-cup', 'sky', 'Wakesurf', 'Amateur Men', 1, 3),
  ('panda-cup', 'ed', 'Wakesurf', 'Open Men', 4, 4),
  ('panda-cup', 'Scott', 'Wakesurf', 'Masters Men', 4, 5);

INSERT INTO award_seed VALUES
  ('asian-championship', 'Dexter', 'Wakesurf', 'Amateur Men Surf', 1, 1),
  ('asian-championship', 'Woody', 'Wakesurf', 'U14 Men Surf', 1, 2),
  ('asian-championship', '智凱', 'Wakesurf', 'Amateur Men Surf', 2, 3),
  ('asian-championship', 'Tin', 'Wakesurf', 'Amateur Women Surf', 3, 4),
  ('asian-championship', 'Zoe', 'Wakesurf', 'Amateur Women Skim', 3, 5),
  ('asian-championship', '可恩', 'Wakesurf', 'Outlaw Women Surf', 3, 6),
  ('asian-championship', 'Timmy', 'Wakesurf', 'U14 Men Surf', 3, 7);

INSERT INTO award_seed VALUES
  ('chinese-taipei-wake-open', 'Zoe', 'Wakeboard', 'Junior Women Wakeboard', 1, 1),
  ('chinese-taipei-wake-open', 'Markus', 'Wakesurf', 'Amateur Men Surf', 1, 2),
  ('chinese-taipei-wake-open', 'Dexter', 'Wakesurf', 'Junior Men Surf', 1, 3),
  ('chinese-taipei-wake-open', 'Remy', 'Wakeboard', 'Novice Women Wakeboard', 1, 4),
  ('chinese-taipei-wake-open', 'Jennifer', 'Wakeboard', 'Junior Women Wakeboard', 2, 5),
  ('chinese-taipei-wake-open', '甯甯', 'Wakeboard', 'Junior Women Wakeboard', 3, 6),
  ('chinese-taipei-wake-open', 'Apple', 'Wakesurf', 'Junior Women Surf', 3, 7),
  ('chinese-taipei-wake-open', '瓜', 'Wakeboard', 'Open Women Wakeboard', 3, 8),
  ('chinese-taipei-wake-open', 'EHA綺', 'Wakesurf', 'Open Women Surf', 3, 9);

INSERT INTO award_seed VALUES
  ('national-cup', 'Dexter', 'Wakesurf', 'Junior Men Surf', 1, 1),
  ('national-cup', '甯甯', 'Wakeboard', 'Junior Women Wakeboard', 1, 2),
  ('national-cup', 'Zoe', 'Wakesurf', 'Amateur Women Skim', 1, 3),
  ('national-cup', 'sky', 'Wakesurf', 'Masters Men', 1, 4),
  ('national-cup', 'Zoe', 'Wakeboard', 'Junior Women Wakeboard', 2, 5),
  ('national-cup', 'Apple', 'Wakesurf', 'Junior Women Skim', 2, 6),
  ('national-cup', 'Markus', 'Wakesurf', 'Junior Men Surf', 2, 7),
  ('national-cup', '木鳥', 'Wakesurf', 'Masters Men', 2, 8),
  ('national-cup', 'Jennifer', 'Wakeboard', 'Junior Women Wakeboard', 3, 9);

INSERT INTO award_seed VALUES
  ('cwsa-world-championships', '智凱', 'Wakesurf', 'Amateur Men Surf', 1, 1),
  ('cwsa-world-championships', 'Woody', 'Wakesurf', 'Junior Men Surf', 2, 2),
  ('cwsa-world-championships', 'Timmy', 'Wakesurf', 'Junior Men Surf', 3, 3);

INSERT INTO award_seed VALUES
  ('asia-wakefest-hong-kong', '甯甯', 'Wakeboard', 'Novice Women Wakeboard', 1, 1),
  ('asia-wakefest-hong-kong', 'ed', 'Wakesurf', 'O30 Men Surf', 1, 2),
  ('asia-wakefest-hong-kong', '智凱', 'Wakesurf', 'Amateur Men Surf', 1, 3),
  ('asia-wakefest-hong-kong', 'sky', 'Wakesurf', 'Amateur Men Surf', 2, 4),
  ('asia-wakefest-hong-kong', 'Dexter', 'Wakesurf', 'U18 Men Surf', 3, 5),
  ('asia-wakefest-hong-kong', 'Woody', 'Wakesurf', 'Novice Men Surf', 3, 6),
  ('asia-wakefest-hong-kong', '澤澤', 'Wakesurf', 'U18 Men Surf', 5, 7),
  ('asia-wakefest-hong-kong', 'Markus', 'Wakesurf', 'U18 Men Surf', 6, 8),
  ('asia-wakefest-hong-kong', '瓜', 'Wakeboard', 'Open Women Wakeboard', 7, 9);

INSERT INTO award_seed VALUES
  ('iwwf-world-wakesurf', 'Dexter', 'Wakesurf', 'U14 Men Surf', 1, 1),
  ('iwwf-world-wakesurf', '澤澤', 'Wakesurf', 'U14 Men Surf', 3, 2);

DELETE FROM public.member_yearly_competition_awards
WHERE year = 2026;

INSERT INTO public.member_yearly_competition_awards (
  member_id,
  year,
  event_key,
  event_name,
  event_date,
  event_end_date,
  event_location,
  is_overseas,
  athlete_name,
  sport,
  division,
  placement_rank,
  event_order,
  award_order
)
SELECT
  recipient.member_id,
  2026,
  event.event_key,
  event.event_name,
  event.event_date,
  event.event_end_date,
  event.event_location,
  event.is_overseas,
  award.athlete_name,
  award.sport,
  award.division,
  award.placement_rank,
  event.event_order,
  award.award_order
FROM award_seed AS award
JOIN award_event_seed AS event USING (event_key)
JOIN award_recipient_map AS recipient USING (athlete_name);

INSERT INTO public.member_yearly_award_profiles (
  member_id,
  year,
  display_name_override,
  hide_coach_panel,
  updated_at
)
SELECT DISTINCT
  award.member_id,
  award.year,
  CASE award.member_id
    WHEN '0d2d60a7-c0f5-449f-b81c-dd02fcb4e947'::UUID THEN 'Mandy + 火隆'
    WHEN 'd1aca85b-d66d-4b2d-9a52-2346740b3f26'::UUID THEN 'Jennifer'
    WHEN '6e062753-7d09-43b6-9025-7b7ea0a77d64'::UUID THEN 'Apple'
    ELSE NULL
  END,
  award.member_id = '0d2d60a7-c0f5-449f-b81c-dd02fcb4e947'::UUID,
  now()
FROM public.member_yearly_competition_awards AS award
WHERE award.year = 2026
  AND award.member_id IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.member_yearly_wrapped AS wrapped
    WHERE wrapped.member_id = award.member_id
      AND wrapped.year = award.year
  )
ON CONFLICT (member_id, year) DO UPDATE SET
  display_name_override = EXCLUDED.display_name_override,
  hide_coach_panel = EXCLUDED.hide_coach_panel,
  updated_at = now();

CREATE OR REPLACE FUNCTION public.get_member_yearly_competition_awards(
  p_member_id UUID,
  p_year INTEGER
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    JSONB_AGG(
      JSONB_BUILD_OBJECT(
        'event_name', award.event_name,
        'event_date', TO_CHAR(award.event_date, 'YYYY-MM-DD'),
        'event_end_date', CASE
          WHEN award.event_end_date IS NULL THEN NULL
          ELSE TO_CHAR(award.event_end_date, 'YYYY-MM-DD')
        END,
        'location', award.event_location,
        'is_overseas', award.is_overseas,
        'athlete_name', award.athlete_name,
        'sport', award.sport,
        'division', award.division,
        'placement_rank', award.placement_rank
      )
      ORDER BY award.event_order, award.award_order
    ),
    '[]'::JSONB
  )
  FROM public.member_yearly_competition_awards AS award
  WHERE award.member_id = p_member_id
    AND award.year = p_year;
$$;

REVOKE ALL ON FUNCTION public.get_member_yearly_competition_awards(UUID, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_member_yearly_competition_awards(UUID, INTEGER) TO service_role;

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
  v_wrapped_row public.member_yearly_wrapped%ROWTYPE;
  v_profile public.member_yearly_award_profiles%ROWTYPE;
  v_display_name TEXT;
  v_awards JSONB;
  v_wrapped JSONB;
BEGIN
  IF NULLIF(BTRIM(p_line_user_id), '') IS NULL THEN
    RETURN JSONB_BUILD_OBJECT('success', FALSE, 'error', '缺少 LINE 使用者識別');
  END IF;

  SELECT binding.member_id
  INTO v_member_id
  FROM public.line_bindings AS binding
  WHERE binding.line_user_id = p_line_user_id
    AND binding.status = 'active'
  LIMIT 1;

  IF v_member_id IS NULL THEN
    RETURN JSONB_BUILD_OBJECT('success', TRUE, 'wrapped', NULL);
  END IF;

  SELECT *
  INTO v_profile
  FROM public.member_yearly_award_profiles AS profile
  WHERE profile.member_id = v_member_id
    AND profile.year = p_year;

  SELECT *
  INTO v_wrapped_row
  FROM public.member_yearly_wrapped AS wrapped
  WHERE wrapped.member_id = v_member_id
    AND wrapped.year = p_year
    AND wrapped.is_published = TRUE
  LIMIT 1;

  v_awards := public.get_member_yearly_competition_awards(v_member_id, p_year);

  IF v_wrapped_row.id IS NOT NULL THEN
    v_display_name := COALESCE(v_profile.display_name_override, v_wrapped_row.display_name);
    v_wrapped :=
      (
        TO_JSONB(v_wrapped_row)
        - ARRAY[
          'id', 'member_id', 'membership_type', 'membership_partner_id',
          'title_source', 'is_published', 'generated_at', 'created_at', 'updated_at'
        ]
      )
      || JSONB_BUILD_OBJECT(
        'wrapped_mode', 'full',
        'display_name', v_display_name,
        'awards', v_awards,
        'hide_coach_panel', COALESCE(v_profile.hide_coach_panel, FALSE)
      );
    RETURN JSONB_BUILD_OBJECT('success', TRUE, 'wrapped', v_wrapped);
  END IF;

  RETURN JSONB_BUILD_OBJECT('success', TRUE, 'wrapped', NULL);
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
  SELECT binding.member_id
  INTO v_requester_member_id
  FROM public.line_bindings AS binding
  WHERE binding.line_user_id = p_line_user_id
    AND binding.status = 'active'
  LIMIT 1;

  IF v_requester_member_id IS DISTINCT FROM
    '3ba83648-1f69-418a-8939-76a83e7014cb'::UUID THEN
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
      AND wrapped.member_id IN (
        '3ba83648-1f69-418a-8939-76a83e7014cb'::UUID,
        '7d99128c-f292-4396-8431-2bab1880e307'::UUID,
        '3439ea59-8565-4eae-bd44-34214a594d91'::UUID,
        'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID,
        'f20baea4-dc75-4e8e-ab1c-5bda5c3b508e'::UUID,
        'fc6b3861-21ea-4a32-8ce0-8ee7e5561cdf'::UUID
      )
  ) AS preview;

  RETURN JSONB_BUILD_OBJECT('success', TRUE, 'previews', v_previews);
END;
$$;

REVOKE ALL ON FUNCTION public.get_liff_member_wrapped_previews(TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_liff_member_wrapped_previews(TEXT, INTEGER) TO service_role;

DO $$
DECLARE
  v_award_count INTEGER;
  v_unlinked_count INTEGER;
  v_profile_count INTEGER;
  v_mandy_athlete_count INTEGER;
  v_wrapped_coverage_gaps JSONB;
BEGIN
  WITH source_participants AS (
    SELECT
      COALESCE(participant.member_id, proxy.member_id) AS member_id,
      GREATEST(COALESCE(participant.duration_min, 0), 0)::INTEGER AS duration_min
    FROM public.booking_participants AS participant
    JOIN public.bookings AS booking ON booking.id = participant.booking_id
    LEFT JOIN public.boats AS boat ON boat.id = booking.boat_id
    LEFT JOIN LATERAL (
      SELECT transaction.member_id
      FROM public.transactions AS transaction
      WHERE transaction.booking_participant_id = participant.id
        AND transaction.transaction_type = 'consume'
      ORDER BY transaction.id
      LIMIT 1
    ) AS proxy ON TRUE
    WHERE COALESCE(participant.is_deleted, FALSE) = FALSE
      AND COALESCE(booking.status, 'confirmed') <> 'cancelled'
      AND COALESCE(participant.duration_min, 0) > 0
      AND booking.start_at >= '2026-01-01T00:00:00'
      AND booking.start_at < '2026-12-01T00:00:00'
      AND COALESCE(participant.member_id, proxy.member_id) IS NOT NULL
      AND NOT (
        COALESCE(boat.name, '') ILIKE '%陸上%'
        OR COALESCE(participant.lesson_type, '') ILIKE '%陸上%'
      )
  ),
  source_totals AS (
    SELECT
      source.member_id,
      SUM(source.duration_min)::INTEGER AS water_minutes,
      COUNT(*)::INTEGER AS water_sessions
    FROM source_participants AS source
    GROUP BY source.member_id
  ),
  coverage_gaps AS (
    SELECT
      member.id AS member_id,
      COALESCE(NULLIF(BTRIM(member.nickname), ''), member.name) AS display_name,
      source.water_minutes AS source_water_minutes,
      source.water_sessions AS source_water_sessions,
      wrapped.water_minutes AS wrapped_water_minutes,
      wrapped.water_sessions AS wrapped_water_sessions
    FROM source_totals AS source
    JOIN public.members AS member ON member.id = source.member_id
    LEFT JOIN public.member_yearly_wrapped AS wrapped
      ON wrapped.member_id = source.member_id
     AND wrapped.year = 2026
    WHERE wrapped.member_id IS NULL
       OR wrapped.water_minutes IS DISTINCT FROM source.water_minutes
       OR wrapped.water_sessions IS DISTINCT FROM source.water_sessions
  )
  SELECT COALESCE(
    JSONB_AGG(TO_JSONB(coverage_gaps) ORDER BY coverage_gaps.display_name),
    '[]'::JSONB
  )
  INTO v_wrapped_coverage_gaps
  FROM coverage_gaps;

  IF JSONB_ARRAY_LENGTH(v_wrapped_coverage_gaps) > 0 THEN
    RAISE EXCEPTION
      '2026 wrapped coverage is incomplete or stale: %',
      v_wrapped_coverage_gaps;
  END IF;

  SELECT COUNT(*)
  INTO v_award_count
  FROM public.member_yearly_competition_awards
  WHERE year = 2026;

  IF v_award_count <> 92 THEN
    RAISE EXCEPTION 'Expected 92 competition results, found %', v_award_count;
  END IF;

  SELECT COUNT(*)
  INTO v_unlinked_count
  FROM public.member_yearly_competition_awards
  WHERE year = 2026
    AND member_id IS NULL;

  IF v_unlinked_count <> 1 THEN
    RAISE EXCEPTION 'Expected only 廖子傑 to remain unlinked, found % rows', v_unlinked_count;
  END IF;

  SELECT COUNT(*)
  INTO v_profile_count
  FROM public.member_yearly_award_profiles
  WHERE year = 2026;

  IF v_profile_count <> 22 THEN
    RAISE EXCEPTION
      'Expected 22 award profiles with riding data; coach-only recipients must not get a wrapped page. Found %',
      v_profile_count;
  END IF;

  SELECT COUNT(DISTINCT athlete_name)
  INTO v_mandy_athlete_count
  FROM public.member_yearly_competition_awards
  WHERE year = 2026
    AND member_id = '0d2d60a7-c0f5-449f-b81c-dd02fcb4e947'::UUID
    AND athlete_name IN ('Mandy', '火隆');

  IF v_mandy_athlete_count <> 2 THEN
    RAISE EXCEPTION 'Mandy + 火隆 awards were not kept separate';
  END IF;
END;
$$;

COMMIT;
