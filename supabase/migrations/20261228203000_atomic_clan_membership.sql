CREATE OR REPLACE FUNCTION public.ds_create_clan(
  p_user_id uuid,
  p_name text,
  p_tag text,
  p_description text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_clan public.ds_clans%ROWTYPE;
BEGIN
  IF p_user_id IS NULL
     OR pg_catalog.char_length(pg_catalog.btrim(COALESCE(p_name,''))) NOT BETWEEN 3 AND 28
     OR COALESCE(p_tag,'') !~ '^[A-Z0-9]{2,5}$'
     OR pg_catalog.char_length(COALESCE(p_description,'')) > 180 THEN
    RETURN jsonb_build_object('status','invalid_clan');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.ds_clan_members
    WHERE user_id = p_user_id
  ) THEN
    RETURN jsonb_build_object('status','already_in_clan');
  END IF;

  BEGIN
    INSERT INTO public.ds_clans (name,tag,description,owner_id)
    VALUES (pg_catalog.btrim(p_name),p_tag,COALESCE(p_description,''),p_user_id)
    RETURNING * INTO v_clan;

    INSERT INTO public.ds_clan_members (clan_id,user_id,role)
    VALUES (v_clan.id,p_user_id,'owner');
  EXCEPTION WHEN unique_violation THEN
    IF EXISTS (
      SELECT 1 FROM public.ds_clan_members
      WHERE user_id = p_user_id
    ) THEN
      RETURN jsonb_build_object('status','already_in_clan');
    END IF;
    RETURN jsonb_build_object('status','clan_name_or_tag_taken');
  END;

  RETURN jsonb_build_object('status','created','clan',to_jsonb(v_clan));
END;
$function$;

CREATE OR REPLACE FUNCTION public.ds_join_clan(
  p_clan_id uuid,
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_clan public.ds_clans%ROWTYPE;
  v_member_count integer;
BEGIN
  IF p_clan_id IS NULL OR p_user_id IS NULL THEN
    RETURN jsonb_build_object('status','invalid_input');
  END IF;

  SELECT *
  INTO v_clan
  FROM public.ds_clans
  WHERE id = p_clan_id
  FOR UPDATE;

  IF NOT FOUND OR NOT v_clan.is_public THEN
    RETURN jsonb_build_object('status','clan_not_found');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.ds_clan_members
    WHERE user_id = p_user_id
  ) THEN
    RETURN jsonb_build_object('status','already_in_clan');
  END IF;

  SELECT pg_catalog.count(*)
  INTO v_member_count
  FROM public.ds_clan_members
  WHERE clan_id = p_clan_id;

  IF v_member_count >= v_clan.member_limit THEN
    RETURN jsonb_build_object('status','clan_full');
  END IF;

  BEGIN
    INSERT INTO public.ds_clan_members (clan_id,user_id,role)
    VALUES (p_clan_id,p_user_id,'member');
  EXCEPTION WHEN unique_violation THEN
    RETURN jsonb_build_object('status','already_in_clan');
  END;

  RETURN jsonb_build_object('status','joined','clan_id',p_clan_id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.ds_leave_clan(
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_clan_id uuid;
  v_role text;
  v_clan public.ds_clans%ROWTYPE;
  v_next_owner uuid;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('status','invalid_input');
  END IF;

  SELECT clan_id
  INTO v_clan_id
  FROM public.ds_clan_members
  WHERE user_id = p_user_id
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status','not_in_clan');
  END IF;

  SELECT *
  INTO v_clan
  FROM public.ds_clans
  WHERE id = v_clan_id
  FOR UPDATE;

  SELECT role
  INTO v_role
  FROM public.ds_clan_members
  WHERE clan_id = v_clan_id AND user_id = p_user_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status','not_in_clan');
  END IF;

  DELETE FROM public.ds_clan_members
  WHERE clan_id = v_clan_id AND user_id = p_user_id;

  IF v_role = 'owner' THEN
    SELECT user_id
    INTO v_next_owner
    FROM public.ds_clan_members
    WHERE clan_id = v_clan_id
    ORDER BY joined_at ASC
    LIMIT 1
    FOR UPDATE;

    IF v_next_owner IS NOT NULL THEN
      UPDATE public.ds_clan_members
      SET role = 'owner'
      WHERE clan_id = v_clan_id AND user_id = v_next_owner;

      UPDATE public.ds_clans
      SET owner_id = v_next_owner,
          updated_at = pg_catalog.now()
      WHERE id = v_clan_id;

      RETURN jsonb_build_object('status','left','transferred_to',v_next_owner);
    END IF;

    DELETE FROM public.ds_clans WHERE id = v_clan_id;
    RETURN jsonb_build_object('status','left','clan_deleted',true);
  END IF;

  RETURN jsonb_build_object('status','left','clan_id',v_clan_id);
END;
$function$;

REVOKE ALL ON FUNCTION public.ds_create_clan(uuid,text,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ds_join_clan(uuid,uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ds_leave_clan(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.ds_create_clan(uuid,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.ds_join_clan(uuid,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.ds_leave_clan(uuid) TO service_role;
