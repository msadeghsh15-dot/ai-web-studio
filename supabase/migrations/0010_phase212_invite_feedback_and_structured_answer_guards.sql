-- ============================================================
-- Migration 0010: Phase 2.12 — preserve privileged roles, report
-- professor-course outcomes, and reject empty structured answers.
-- This is a forward-only correction to the current-main 0009 contract.
-- ============================================================

-- Keep the current implementation as an uncallable internal helper. The public
-- RPC wrapper below preserves its validation and one-time invite semantics.
ALTER FUNCTION public.redeem_professor_invite(text, uuid[])
  RENAME TO redeem_professor_invite_unwrapped_20270102;
REVOKE ALL ON FUNCTION public.redeem_professor_invite_unwrapped_20270102(text, uuid[])
  FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.redeem_professor_invite(
  p_raw_code text,
  p_course_ids uuid[] DEFAULT ARRAY[]::uuid[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_was_admin boolean := false;
  v_requested_course_ids uuid[] := ARRAY[]::uuid[];
  v_existing_course_ids uuid[] := ARRAY[]::uuid[];
  v_course_id uuid;
  v_approval_status text;
  v_result jsonb;
  v_message text;
  v_new_pending_count integer := 0;
  v_existing_pending_count integer := 0;
  v_existing_approved_count integer := 0;
  v_existing_rejected_count integer := 0;
  v_missing_course_count integer := 0;
  v_unlinked_course_count integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  -- Serialize requests for one user so the response counts remain stable when
  -- two different valid invites are redeemed concurrently.
  PERFORM pg_advisory_xact_lock(hashtext('redeem_professor_invite'), hashtext(v_uid::text));
  v_was_admin := public.is_admin();

  SELECT COALESCE(array_agg(DISTINCT requested.course_id), ARRAY[]::uuid[])
  INTO v_requested_course_ids
  FROM unnest(COALESCE(p_course_ids, ARRAY[]::uuid[])) AS requested(course_id);

  SELECT COALESCE(array_agg(pc.course_id), ARRAY[]::uuid[])
  INTO v_existing_course_ids
  FROM public.professor_courses AS pc
  WHERE pc.professor_id = v_uid
    AND pc.course_id = ANY(v_requested_course_ids);

  v_result := public.redeem_professor_invite_unwrapped_20270102(p_raw_code, p_course_ids);
  IF COALESCE(v_result->>'ok', 'false') <> 'true' THEN
    RETURN v_result;
  END IF;

  -- Redeeming an invite must never demote a user who already had admin access.
  IF v_was_admin THEN
    UPDATE public.user_roles
    SET role = 'admin', updated_at = now()
    WHERE user_id = v_uid;
  END IF;

  FOR v_course_id IN
    SELECT unnest(v_requested_course_ids)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM public.courses WHERE id = v_course_id) THEN
      v_missing_course_count := v_missing_course_count + 1;
      CONTINUE;
    END IF;

    SELECT pc.approval_status
    INTO v_approval_status
    FROM public.professor_courses AS pc
    WHERE pc.professor_id = v_uid
      AND pc.course_id = v_course_id;

    IF NOT FOUND THEN
      v_unlinked_course_count := v_unlinked_course_count + 1;
    ELSIF v_course_id = ANY(v_existing_course_ids) THEN
      CASE v_approval_status
        WHEN 'pending' THEN v_existing_pending_count := v_existing_pending_count + 1;
        WHEN 'approved' THEN v_existing_approved_count := v_existing_approved_count + 1;
        WHEN 'rejected' THEN v_existing_rejected_count := v_existing_rejected_count + 1;
      END CASE;
    ELSE
      CASE v_approval_status
        WHEN 'pending' THEN v_new_pending_count := v_new_pending_count + 1;
        WHEN 'approved' THEN v_existing_approved_count := v_existing_approved_count + 1;
        WHEN 'rejected' THEN v_existing_rejected_count := v_existing_rejected_count + 1;
      END CASE;
    END IF;
  END LOOP;

  IF cardinality(v_requested_course_ids) = 0 THEN
    v_message := 'حساب استاد ایجاد شد؛ هنوز درخواستی برای تدریس درس ثبت نشده است. پس از ورود، درس‌های موردنظر را برای بررسی مدیر درخواست کنید.';
  ELSIF v_new_pending_count > 0 THEN
    v_message := format('حساب استاد ایجاد شد؛ %s درخواست تدریس برای بررسی مدیر ثبت شد.', v_new_pending_count);
  ELSE
    v_message := 'حساب استاد ایجاد شد؛ درخواست تازه‌ای برای تدریس ثبت نشد.';
  END IF;

  IF v_existing_pending_count > 0 THEN
    v_message := v_message || format(' %s درخواست قبلی همچنان در انتظار بررسی مدیر است.', v_existing_pending_count);
  END IF;
  IF v_existing_approved_count > 0 THEN
    v_message := v_message || format(' %s درس از قبل تأیید شده است.', v_existing_approved_count);
  END IF;
  IF v_existing_rejected_count > 0 THEN
    v_message := v_message || format(' %s درخواست قبلی رد شده است؛ برای بررسی دوباره با مدیر تماس بگیرید.', v_existing_rejected_count);
  END IF;
  IF v_missing_course_count > 0 THEN
    v_message := v_message || format(' %s شناسهٔ درس پیدا نشد و برای آن درخواستی ثبت نشد.', v_missing_course_count);
  END IF;
  IF v_unlinked_course_count > 0 THEN
    v_message := v_message || format(' ثبت %s درخواست درس کامل نشد؛ وضعیت را دوباره بررسی کنید.', v_unlinked_course_count);
  END IF;

  RETURN v_result || jsonb_build_object(
    'message', v_message,
    'requested_course_count', cardinality(v_requested_course_ids),
    'new_pending_course_count', v_new_pending_count,
    'existing_pending_course_count', v_existing_pending_count,
    'existing_approved_course_count', v_existing_approved_count,
    'existing_rejected_course_count', v_existing_rejected_count,
    'missing_course_count', v_missing_course_count,
    'unlinked_course_count', v_unlinked_course_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_professor_invite(text, uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_professor_invite(text, uuid[]) TO authenticated;

-- The original grader remains private-by-permission as an implementation
-- helper. This wrapper validates access before returning a stable empty-answer
-- error, so an empty structure never reaches the attempt counter.
ALTER FUNCTION public.grade_student_answer(uuid, jsonb)
  RENAME TO grade_student_answer_unwrapped_20270102;
REVOKE ALL ON FUNCTION public.grade_student_answer_unwrapped_20270102(uuid, jsonb)
  FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.grade_student_answer(
  p_question_id uuid,
  p_submitted jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_course_id uuid;
  v_q_type text;
  v_pairs jsonb;
  v_order jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  SELECT qp.course_id, qp.q_type
  INTO v_course_id, v_q_type
  FROM public.question_prompts AS qp
  WHERE qp.id = p_question_id
    AND qp.status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'QUESTION_NOT_FOUND';
  END IF;

  IF NOT (
    public.has_active_enrollment(v_course_id)
    OR public.is_admin()
    OR public.is_professor_of(v_course_id)
  ) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  IF v_q_type = 'matching' THEN
    v_pairs := p_submitted->'pairs';
    IF jsonb_typeof(v_pairs) IS DISTINCT FROM 'object' THEN
      RAISE EXCEPTION 'EMPTY_ANSWER';
    ELSIF v_pairs = '{}'::jsonb THEN
      RAISE EXCEPTION 'EMPTY_ANSWER';
    END IF;
  ELSIF v_q_type = 'ordering' THEN
    v_order := p_submitted->'order';
    IF jsonb_typeof(v_order) IS DISTINCT FROM 'array' THEN
      RAISE EXCEPTION 'EMPTY_ANSWER';
    ELSIF jsonb_array_length(v_order) = 0 THEN
      RAISE EXCEPTION 'EMPTY_ANSWER';
    END IF;
  END IF;

  RETURN public.grade_student_answer_unwrapped_20270102(p_question_id, p_submitted);
END;
$$;

REVOKE ALL ON FUNCTION public.grade_student_answer(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.grade_student_answer(uuid, jsonb) TO authenticated;
