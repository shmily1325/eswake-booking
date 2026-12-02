BEGIN;

DO $validation$
DECLARE
  v_member_count INTEGER;
  v_existing_minutes INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO v_member_count
  FROM public.members
  WHERE BTRIM(COALESCE(name, '')) = '潘姵如'
     OR UPPER(BTRIM(COALESCE(nickname, ''))) = 'PJ';

  IF v_member_count <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one PJ / 潘姵如 member, found %', v_member_count;
  END IF;

  SELECT wrapped.total_minutes
  INTO v_existing_minutes
  FROM public.member_yearly_wrapped AS wrapped
  JOIN public.members AS member ON member.id = wrapped.member_id
  WHERE wrapped.year = 2026
    AND (
      BTRIM(COALESCE(member.name, '')) = '潘姵如'
      OR UPPER(BTRIM(COALESCE(member.nickname, ''))) = 'PJ'
    );

  IF COALESCE(v_existing_minutes, 0) <> 0 THEN
    RAISE EXCEPTION
      'PJ already has % wrapped minutes; refusing to replace real data',
      v_existing_minutes;
  END IF;
END;
$validation$;

INSERT INTO public.member_yearly_wrapped (
  member_id,
  year,
  cutoff_date,
  display_name,
  membership_type,
  title,
  title_copy,
  title_source,
  is_published,
  updated_at
)
SELECT
  member.id,
  2026,
  DATE '2026-12-01',
  'PJ',
  member.membership_type,
  '寄生獸',
  '她以為她有。',
  'manual',
  TRUE,
  now()
FROM public.members AS member
WHERE BTRIM(COALESCE(member.name, '')) = '潘姵如'
   OR UPPER(BTRIM(COALESCE(member.nickname, ''))) = 'PJ'
ON CONFLICT (member_id, year) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  title = EXCLUDED.title,
  title_copy = EXCLUDED.title_copy,
  title_source = 'manual',
  is_published = TRUE,
  updated_at = now();

DO $validation$
DECLARE
  v_valid_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO v_valid_count
  FROM public.member_yearly_wrapped AS wrapped
  JOIN public.members AS member ON member.id = wrapped.member_id
  WHERE wrapped.year = 2026
    AND wrapped.display_name = 'PJ'
    AND wrapped.water_minutes = 0
    AND wrapped.land_minutes = 0
    AND wrapped.title = '寄生獸'
    AND wrapped.title_copy = '她以為她有。'
    AND wrapped.is_published = TRUE
    AND (
      BTRIM(COALESCE(member.name, '')) = '潘姵如'
      OR UPPER(BTRIM(COALESCE(member.nickname, ''))) = 'PJ'
    );

  IF v_valid_count <> 1 THEN
    RAISE EXCEPTION 'PJ title-only wrapped validation failed';
  END IF;
END;
$validation$;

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
  IF NULLIF(BTRIM(p_line_user_id), '') IS NULL THEN
    RETURN JSONB_BUILD_OBJECT('success', FALSE, 'error', '缺少 LINE 使用者識別');
  END IF;

  SELECT binding.member_id
  INTO v_requester_member_id
  FROM public.line_bindings AS binding
  WHERE binding.line_user_id = p_line_user_id
    AND binding.status = 'active'
  LIMIT 1;

  IF NOT (
    v_requester_member_id =
      '3ba83648-1f69-418a-8939-76a83e7014cb'::UUID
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
        wrapped.member_id IN (
          '3ba83648-1f69-418a-8939-76a83e7014cb'::UUID,
          '7d99128c-f292-4396-8431-2bab1880e307'::UUID,
          '3439ea59-8565-4eae-bd44-34214a594d91'::UUID,
          'f67b29d2-e8b4-4be9-83e0-aad2c5e9d44f'::UUID,
          'f20baea4-dc75-4e8e-ab1c-5bda5c3b508e'::UUID,
          'fc6b3861-21ea-4a32-8ce0-8ee7e5561cdf'::UUID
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
  ) AS preview;

  RETURN JSONB_BUILD_OBJECT('success', TRUE, 'previews', v_previews);
END;
$$;

REVOKE ALL ON FUNCTION public.get_liff_member_wrapped_previews(TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_liff_member_wrapped_previews(TEXT, INTEGER) TO service_role;

COMMIT;
