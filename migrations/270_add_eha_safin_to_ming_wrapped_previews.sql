BEGIN;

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
    v_requester_member_id = v_ming_member_id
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
        OR (
          v_requester_member_id = v_ming_member_id
          AND (
            wrapped.member_id IN (
              '6f749f53-d939-470d-a02d-6b9cbc3f1a19'::UUID,
              'abe320ff-57fa-45b8-87e8-64594c864685'::UUID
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
      )
  ) AS preview;

  RETURN JSONB_BUILD_OBJECT('success', TRUE, 'previews', v_previews);
END;
$$;

REVOKE ALL ON FUNCTION public.get_liff_member_wrapped_previews(TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_liff_member_wrapped_previews(TEXT, INTEGER) TO service_role;

COMMIT;
