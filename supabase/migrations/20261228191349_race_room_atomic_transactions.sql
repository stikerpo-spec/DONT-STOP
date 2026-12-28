CREATE UNIQUE INDEX IF NOT EXISTS ds_race_room_members_one_room_per_player
  ON public.ds_race_room_members (user_id);

CREATE OR REPLACE FUNCTION public.ds_create_race_room(
  p_room_code text,
  p_host_id uuid,
  p_mode text DEFAULT 'casual'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_room public.ds_race_rooms%ROWTYPE;
BEGIN
  IF p_host_id IS NULL OR COALESCE(p_room_code, '') !~ '^[A-Z0-9]{6}$'
     OR COALESCE(p_mode, '') NOT IN ('casual', 'time_attack') THEN
    RETURN jsonb_build_object('status', 'invalid_input');
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.ds_race_room_members
    WHERE user_id = p_host_id
  ) THEN
    RETURN jsonb_build_object('status', 'already_in_room');
  END IF;

  BEGIN
    INSERT INTO public.ds_race_rooms (room_code, host_id, mode)
    VALUES (p_room_code, p_host_id, p_mode)
    RETURNING * INTO v_room;

    INSERT INTO public.ds_race_room_members (room_id, user_id, ready)
    VALUES (v_room.id, p_host_id, true);
  EXCEPTION WHEN unique_violation THEN
    IF EXISTS (
      SELECT 1
      FROM public.ds_race_room_members
      WHERE user_id = p_host_id
    ) THEN
      RETURN jsonb_build_object('status', 'already_in_room');
    END IF;
    RETURN jsonb_build_object('status', 'room_code_taken');
  END;

  RETURN jsonb_build_object('status', 'created', 'room', to_jsonb(v_room));
END;
$function$;

CREATE OR REPLACE FUNCTION public.ds_join_race_room(
  p_room_id uuid,
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_room public.ds_race_rooms%ROWTYPE;
  v_existing_room uuid;
  v_member_count integer;
BEGIN
  IF p_room_id IS NULL OR p_user_id IS NULL THEN
    RETURN jsonb_build_object('status', 'invalid_input');
  END IF;

  SELECT *
  INTO v_room
  FROM public.ds_race_rooms
  WHERE id = p_room_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'room_not_found');
  END IF;

  IF v_room.status <> 'waiting' OR v_room.expires_at <= pg_catalog.now() THEN
    RETURN jsonb_build_object('status', 'room_not_available');
  END IF;

  SELECT room_id
  INTO v_existing_room
  FROM public.ds_race_room_members
  WHERE user_id = p_user_id
  LIMIT 1;

  IF v_existing_room = p_room_id THEN
    RETURN jsonb_build_object('status', 'already_joined', 'room', to_jsonb(v_room));
  ELSIF v_existing_room IS NOT NULL THEN
    RETURN jsonb_build_object('status', 'already_in_room');
  END IF;

  SELECT pg_catalog.count(*)
  INTO v_member_count
  FROM public.ds_race_room_members
  WHERE room_id = p_room_id;

  IF v_member_count >= v_room.max_players THEN
    RETURN jsonb_build_object('status', 'room_full');
  END IF;

  BEGIN
    INSERT INTO public.ds_race_room_members (room_id, user_id, ready)
    VALUES (p_room_id, p_user_id, false);
  EXCEPTION WHEN unique_violation THEN
    RETURN jsonb_build_object('status', 'already_in_room');
  END;

  RETURN jsonb_build_object('status', 'joined', 'room', to_jsonb(v_room));
END;
$function$;

CREATE OR REPLACE FUNCTION public.ds_set_race_room_ready(
  p_room_id uuid,
  p_user_id uuid,
  p_ready boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_room public.ds_race_rooms%ROWTYPE;
  v_ready boolean;
BEGIN
  IF p_room_id IS NULL OR p_user_id IS NULL THEN
    RETURN jsonb_build_object('status', 'invalid_input');
  END IF;

  SELECT *
  INTO v_room
  FROM public.ds_race_rooms
  WHERE id = p_room_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'room_not_found');
  END IF;

  IF v_room.status <> 'waiting' OR v_room.expires_at <= pg_catalog.now() THEN
    RETURN jsonb_build_object('status', 'room_not_waiting');
  END IF;

  UPDATE public.ds_race_room_members
  SET ready = COALESCE(p_ready, false),
      last_seen = pg_catalog.now()
  WHERE room_id = p_room_id
    AND user_id = p_user_id
  RETURNING ready INTO v_ready;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'not_member');
  END IF;

  RETURN jsonb_build_object('status', 'updated', 'ready', v_ready);
END;
$function$;

CREATE OR REPLACE FUNCTION public.ds_start_race_room(
  p_room_id uuid,
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_room public.ds_race_rooms%ROWTYPE;
  v_member_count integer;
  v_all_ready boolean;
BEGIN
  IF p_room_id IS NULL OR p_user_id IS NULL THEN
    RETURN jsonb_build_object('status', 'invalid_input');
  END IF;

  SELECT *
  INTO v_room
  FROM public.ds_race_rooms
  WHERE id = p_room_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'room_not_found');
  END IF;

  IF v_room.host_id <> p_user_id THEN
    RETURN jsonb_build_object('status', 'host_only');
  END IF;

  IF v_room.status <> 'waiting' OR v_room.expires_at <= pg_catalog.now() THEN
    RETURN jsonb_build_object('status', 'room_already_started');
  END IF;

  SELECT pg_catalog.count(*), COALESCE(pg_catalog.bool_and(ready), false)
  INTO v_member_count, v_all_ready
  FROM public.ds_race_room_members
  WHERE room_id = p_room_id;

  IF v_member_count < 2 THEN
    RETURN jsonb_build_object('status', 'need_more_players');
  END IF;

  IF NOT v_all_ready THEN
    RETURN jsonb_build_object('status', 'players_not_ready');
  END IF;

  UPDATE public.ds_race_rooms
  SET status = 'running',
      started_at = pg_catalog.now()
  WHERE id = p_room_id
  RETURNING * INTO v_room;

  RETURN jsonb_build_object('status', 'started', 'room', to_jsonb(v_room));
END;
$function$;

REVOKE ALL ON FUNCTION public.ds_create_race_room(text, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ds_join_race_room(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ds_set_race_room_ready(uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ds_start_race_room(uuid, uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.ds_create_race_room(text, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.ds_join_race_room(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.ds_set_race_room_ready(uuid, uuid, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.ds_start_race_room(uuid, uuid) TO service_role;
