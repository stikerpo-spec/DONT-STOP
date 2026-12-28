CREATE OR REPLACE FUNCTION public.ds_submit_competitive_score(
  p_user_id uuid,
  p_display_name text,
  p_score bigint,
  p_duration_seconds integer,
  p_dodges integer DEFAULT 0,
  p_coins_collected integer DEFAULT 0,
  p_world text DEFAULT 'city',
  p_mode text DEFAULT 'normal'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_row public.ds_competitive_scores%ROWTYPE;
BEGIN
  IF p_user_id IS NULL
     OR pg_catalog.char_length(pg_catalog.btrim(COALESCE(p_display_name,''))) NOT BETWEEN 1 AND 32
     OR p_score IS NULL OR p_score NOT BETWEEN 1 AND 20000000
     OR p_duration_seconds IS NULL OR p_duration_seconds NOT BETWEEN 3 AND 3600
     OR p_dodges IS NULL OR p_dodges NOT BETWEEN 0 AND 20000
     OR p_coins_collected IS NULL OR p_coins_collected NOT BETWEEN 0 AND 100000
     OR COALESCE(p_world,'') NOT IN ('city','night','desert','snow','cyber','volcano')
     OR COALESCE(p_mode,'') NOT IN ('normal','story') THEN
    RETURN jsonb_build_object('status','invalid_score');
  END IF;

  -- Serialize submissions for this account so simultaneous requests cannot bypass the cooldown.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_user_id::text, 0)
  );

  IF EXISTS (
    SELECT 1
    FROM public.ds_competitive_scores
    WHERE user_id = p_user_id
      AND created_at > pg_catalog.now() - interval '8 seconds'
  ) THEN
    RETURN jsonb_build_object('status','rate_limited');
  END IF;

  INSERT INTO public.ds_competitive_scores (
    user_id,display_name,score,duration_seconds,dodges,coins_collected,world,mode
  )
  VALUES (
    p_user_id,pg_catalog.btrim(p_display_name),p_score,p_duration_seconds,
    p_dodges,p_coins_collected,p_world,p_mode
  )
  RETURNING * INTO v_row;

  RETURN jsonb_build_object('status','submitted','score',to_jsonb(v_row));
END;
$function$;

REVOKE ALL ON FUNCTION public.ds_submit_competitive_score(uuid,text,bigint,integer,integer,integer,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ds_submit_competitive_score(uuid,text,bigint,integer,integer,integer,text,text)
  TO service_role;
