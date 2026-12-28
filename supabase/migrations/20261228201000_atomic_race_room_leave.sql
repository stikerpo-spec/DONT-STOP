CREATE OR REPLACE FUNCTION public.ds_leave_race_room(
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_room_id uuid;
  v_room public.ds_race_rooms%ROWTYPE;
  v_next_host uuid;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('status', 'invalid_input');
  END IF;

  SELECT room_id
  INTO v_room_id
  FROM public.ds_race_room_members
  WHERE user_id = p_user_id
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'not_in_room');
  END IF;

  SELECT *
  INTO v_room
  FROM public.ds_race_rooms
  WHERE id = v_room_id
  FOR UPDATE;

  DELETE FROM public.ds_race_room_members
  WHERE room_id = v_room_id
    AND user_id = p_user_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'not_in_room');
  END IF;

  IF v_room.id IS NULL THEN
    RETURN jsonb_build_object('status', 'left', 'room_deleted', true);
  END IF;

  IF v_room.host_id = p_user_id THEN
    SELECT user_id
    INTO v_next_host
    FROM public.ds_race_room_members
    WHERE room_id = v_room_id
    ORDER BY joined_at ASC
    LIMIT 1;

    IF v_next_host IS NOT NULL THEN
      UPDATE public.ds_race_rooms
      SET host_id = v_next_host
      WHERE id = v_room_id;
      RETURN jsonb_build_object('status', 'left', 'transferred_to', v_next_host);
    END IF;

    DELETE FROM public.ds_race_rooms
    WHERE id = v_room_id;
    RETURN jsonb_build_object('status', 'left', 'room_deleted', true);
  END IF;

  RETURN jsonb_build_object('status', 'left', 'room_id', v_room_id);
END;
$function$;

REVOKE ALL ON FUNCTION public.ds_leave_race_room(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ds_leave_race_room(uuid) TO service_role;
