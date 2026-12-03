CREATE OR REPLACE FUNCTION public.update_test_account_status(p_admin_id uuid, p_member_id text, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE
    v_member RECORD;
    v_admin RECORD;
BEGIN

    IF p_status IS NULL
       OR p_status NOT IN ('ACTIVE', 'BLOCKED') THEN
        RAISE EXCEPTION 'Invalid account status';
    END IF;

    SELECT id, admin_id, role
    INTO v_admin
    FROM public.admin_users
    WHERE id = p_admin_id
      AND role = 'SUPER_ADMIN'
      AND status = 'ACTIVE';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Permission denied';
    END IF;

    IF p_member_id IS DISTINCT FROM 'UL100001' THEN
        RAISE EXCEPTION 'Test account not permitted';
    END IF;

    SELECT id, member_id, status
    INTO v_member
    FROM public.profile
    WHERE member_id = p_member_id
      AND referral_id IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Test account not found';
    END IF;

    IF v_member.status = p_status THEN
        RETURN jsonb_build_object(
            'success', true,
            'changed', false,
            'status', p_status
        );
    END IF;

    UPDATE public.profile
    SET status = p_status
    WHERE id = v_member.id;

    INSERT INTO public.admin_audit_logs (
        admin_user_id,
        action,
        details
    )
    VALUES (
        p_admin_id,
        'TEST_ACCOUNT_STATUS_CHANGED',
        jsonb_build_object(
            'admin_id', v_admin.admin_id,
            'role', v_admin.role,
            'member_id', p_member_id,
            'old_status', v_member.status,
            'new_status', p_status
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'changed', true,
        'member_id', p_member_id,
        'status', p_status
    );

END;
$function$;

REVOKE ALL ON FUNCTION
public.update_test_account_status(uuid, text, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.update_test_account_status(uuid, text, text)
TO service_role;