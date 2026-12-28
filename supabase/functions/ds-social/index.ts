import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
const publicKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
const SERVICE_KEY = secretKeys.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const PUBLIC_KEY = publicKeys.default ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function response(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: CORS });
}

async function requestJson(url: string, key: string, method: string, body?: unknown, bearer?: string, prefer?: string): Promise<any> {
  const result = await fetch(url, {
    method,
    headers: {
      apikey: key,
      ...(bearer ? { Authorization: "Bearer " + bearer } : {}),
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const raw = await result.text();
  let payload: any = null;
  try { payload = raw ? JSON.parse(raw) : null; } catch { payload = raw; }
  if (!result.ok) {
    const message = typeof payload === "object"
      ? (payload?.message ?? payload?.hint ?? payload?.details ?? payload?.error_description ?? "Request failed")
      : String(payload);
    throw new Error(message);
  }
  return payload;
}

async function db(path: string, method = "GET", body?: unknown, prefer?: string): Promise<any> {
  return requestJson(URL + "/rest/v1/" + path, SERVICE_KEY, method, body, undefined, prefer);
}

async function authenticatedUser(req: Request): Promise<{ id: string } | null> {
  const bearer = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!bearer || bearer.length < 60 || bearer.length > 4096) return null;
  try {
    const user = await requestJson(URL + "/auth/v1/user", PUBLIC_KEY, "GET", undefined, bearer);
    return user?.id ? { id: String(user.id) } : null;
  } catch {
    return null;
  }
}

function cleanText(value: unknown, max: number): string {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
}
function uuid(value: unknown): string {
  const text = String(value ?? "");
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(text) ? text : "";
}
function safeNumber(value: unknown, min: number, max: number): number | null {
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
}
function roomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, b => alphabet[b % alphabet.length]).join("");
}
async function profileFor(id: string): Promise<any> {
  const rows = await db("ds_player_profiles?select=id,display_name,level&id=eq." + encodeURIComponent(id) + "&limit=1");
  return Array.isArray(rows) ? rows[0] ?? null : null;
}
async function membersForRoom(roomId: string): Promise<any[]> {
  const members = await db("ds_race_room_members?select=room_id,user_id,ready,joined_at,last_seen&room_id=eq." + encodeURIComponent(roomId) + "&order=joined_at.asc");
  if (!Array.isArray(members) || !members.length) return [];
  const ids = members.map((m: any) => m.user_id).filter(Boolean);
  const profiles = await db("ds_player_profiles?select=id,display_name,level&id=in.(" + ids.map(encodeURIComponent).join(",") + ")");
  const byId = new Map((Array.isArray(profiles) ? profiles : []).map((p: any) => [p.id, p]));
  return members.map((m: any) => ({
    ...m,
    display_name: byId.get(m.user_id)?.display_name ?? "Runner",
    level: Number(byId.get(m.user_id)?.level ?? 1),
  }));
}

async function handleAction(userId: string, body: any): Promise<Response> {
  const action = cleanText(body?.action, 40);

  if (action === "search_players") {
    const query = cleanText(body?.query, 20).replace(/[%_*(),]/g, "");
    if (query.length < 2) return response(200, { ok: true, players: [] });
    const rows = await db("ds_player_profiles?select=id,display_name,level&display_name=ilike.*" + encodeURIComponent(query) + "*&id=neq." + encodeURIComponent(userId) + "&order=level.desc&limit=10");
    return response(200, { ok: true, players: rows ?? [] });
  }

  if (action === "friend_requests") {
    const [outgoing, incoming] = await Promise.all([
      db("ds_friend_requests?select=id,sender_id,recipient_id,status,created_at&sender_id=eq." + encodeURIComponent(userId) + "&order=created_at.desc&limit=100"),
      db("ds_friend_requests?select=id,sender_id,recipient_id,status,created_at&recipient_id=eq." + encodeURIComponent(userId) + "&order=created_at.desc&limit=100"),
    ]);
    const requests = [...(outgoing ?? []), ...(incoming ?? [])];
    const otherIds = [...new Set(requests.map((r: any) => r.sender_id === userId ? r.recipient_id : r.sender_id))];
    const profiles = otherIds.length
      ? await db("ds_player_profiles?select=id,display_name,level&id=in.(" + otherIds.map(encodeURIComponent).join(",") + ")")
      : [];
    const byId = new Map((profiles ?? []).map((p: any) => [p.id, p]));
    return response(200, {
      ok: true,
      requests: requests.map((r: any) => {
        const otherId = r.sender_id === userId ? r.recipient_id : r.sender_id;
        return { ...r, direction: r.sender_id === userId ? "outgoing" : "incoming", player: byId.get(otherId) ?? { id: otherId, display_name: "Runner" } };
      }),
    });
  }

  if (action === "friend_request") {
    const recipientId = uuid(body?.recipient_id);
    if (!recipientId || recipientId === userId) return response(400, { error: "invalid_player" });
    const recipient = await profileFor(recipientId);
    if (!recipient) return response(404, { error: "player_not_found" });
    const [outgoing, incoming] = await Promise.all([
      db("ds_friend_requests?select=id,status&sender_id=eq." + encodeURIComponent(userId) + "&recipient_id=eq." + encodeURIComponent(recipientId) + "&limit=1"),
      db("ds_friend_requests?select=id,status&sender_id=eq." + encodeURIComponent(recipientId) + "&recipient_id=eq." + encodeURIComponent(userId) + "&limit=1"),
    ]);
    const existing = (outgoing ?? [])[0];
    const reciprocal = (incoming ?? [])[0];
    if (reciprocal?.status === "pending") {
      const updated = await db("ds_friend_requests?id=eq." + encodeURIComponent(reciprocal.id), "PATCH", { status: "accepted", updated_at: new Date().toISOString() }, "return=representation");
      return response(200, { ok: true, accepted: true, request: updated?.[0] ?? null });
    }
    if (existing?.status === "accepted" || reciprocal?.status === "accepted") return response(200, { ok: true, already_friends: true });
    if (existing?.id) {
      await db("ds_friend_requests?id=eq." + encodeURIComponent(existing.id), "PATCH", { status: "pending", updated_at: new Date().toISOString() }, "return=minimal");
    } else {
      await db("ds_friend_requests", "POST", { sender_id: userId, recipient_id: recipientId, status: "pending" }, "return=minimal");
    }
    return response(200, { ok: true, sent: true, player: recipient });
  }

  if (action === "friend_respond") {
    const requestId = uuid(body?.request_id);
    const accept = body?.accept === true;
    if (!requestId) return response(400, { error: "invalid_request" });
    const updated = await db(
      "ds_friend_requests?id=eq." + encodeURIComponent(requestId) + "&recipient_id=eq." + encodeURIComponent(userId) + "&status=eq.pending",
      "PATCH",
      { status: accept ? "accepted" : "declined", updated_at: new Date().toISOString() },
      "return=representation",
    );
    if (!Array.isArray(updated) || !updated.length) return response(404, { error: "request_not_found" });
    return response(200, { ok: true, status: accept ? "accepted" : "declined" });
  }

  if (action === "friend_remove") {
    const friendId = uuid(body?.friend_id);
    if (!friendId || friendId === userId) return response(400, { error: "invalid_player" });
    await db("ds_friend_requests?sender_id=eq." + encodeURIComponent(userId) + "&recipient_id=eq." + encodeURIComponent(friendId), "DELETE");
    await db("ds_friend_requests?sender_id=eq." + encodeURIComponent(friendId) + "&recipient_id=eq." + encodeURIComponent(userId), "DELETE");
    return response(200, { ok: true });
  }

  if (action === "clan_list") {
    const clans = await db("ds_clans?select=id,name,tag,description,owner_id,is_public,member_limit,created_at&is_public=eq.true&order=created_at.desc&limit=40");
    const ids = (clans ?? []).map((c: any) => c.id);
    const members = ids.length ? await db("ds_clan_members?select=clan_id,user_id,role&clan_id=in.(" + ids.map(encodeURIComponent).join(",") + ")") : [];
    const counts = new Map<string, number>();
    for (const m of members ?? []) counts.set(m.clan_id, (counts.get(m.clan_id) ?? 0) + 1);
    const mine = (members ?? []).find((m: any) => m.user_id === userId);
    return response(200, {
      ok: true,
      clans: (clans ?? []).map((c: any) => ({ ...c, member_count: counts.get(c.id) ?? 0, my_role: mine?.clan_id === c.id ? mine.role : null })),
      my_clan_id: mine?.clan_id ?? null,
    });
  }

  if (action === "clan_create") {
    const name = cleanText(body?.name, 28);
    const tag = cleanText(body?.tag, 5).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const description = cleanText(body?.description, 180);
    if (name.length < 3 || !/^[A-Z0-9]{2,5}$/.test(tag)) return response(400, { error: "invalid_clan", message: "Clan name needs 3–28 characters and tag needs 2–5 letters or numbers." });
    const existingMembership = await db("ds_clan_members?select=clan_id&user_id=eq." + encodeURIComponent(userId) + "&limit=1");
    if (existingMembership?.length) return response(409, { error: "already_in_clan" });
    const existingClan = await db("ds_clans?select=id&name=ilike." + encodeURIComponent(name) + "&limit=1");
    if (existingClan?.length) return response(409, { error: "clan_name_taken" });
    const created = await db("ds_clans", "POST", { name, tag, description, owner_id: userId }, "return=representation");
    const clan = created?.[0];
    if (!clan?.id) return response(500, { error: "clan_create_failed" });
    try {
      await db("ds_clan_members", "POST", { clan_id: clan.id, user_id: userId, role: "owner" }, "return=minimal");
    } catch (error) {
      await db("ds_clans?id=eq." + encodeURIComponent(clan.id), "DELETE");
      throw error;
    }
    return response(200, { ok: true, clan });
  }

  if (action === "clan_join") {
    const clanId = uuid(body?.clan_id);
    if (!clanId) return response(400, { error: "invalid_clan" });
    const [clanRows, current] = await Promise.all([
      db("ds_clans?select=id,name,tag,is_public,member_limit&id=eq." + encodeURIComponent(clanId) + "&limit=1"),
      db("ds_clan_members?select=clan_id&user_id=eq." + encodeURIComponent(userId) + "&limit=1"),
    ]);
    const clan = clanRows?.[0];
    if (!clan || !clan.is_public) return response(404, { error: "clan_not_found_or_private" });
    if (current?.length) return response(409, { error: "already_in_clan" });
    const members = await db("ds_clan_members?select=user_id&clan_id=eq." + encodeURIComponent(clanId));
    if ((members ?? []).length >= Number(clan.member_limit || 50)) return response(409, { error: "clan_full" });
    await db("ds_clan_members", "POST", { clan_id: clanId, user_id: userId, role: "member" }, "return=minimal");
    return response(200, { ok: true, clan });
  }

  if (action === "clan_leave") {
    const membership = await db("ds_clan_members?select=clan_id,role,joined_at&user_id=eq." + encodeURIComponent(userId) + "&limit=1");
    const mine = membership?.[0];
    if (!mine) return response(404, { error: "not_in_clan" });
    if (mine.role === "owner") {
      const others = await db("ds_clan_members?select=user_id,role,joined_at&clan_id=eq." + encodeURIComponent(mine.clan_id) + "&user_id=neq." + encodeURIComponent(userId) + "&order=joined_at.asc&limit=1");
      if (others?.length) {
        const nextOwner = others[0];
        await db("ds_clans?id=eq." + encodeURIComponent(mine.clan_id), "PATCH", { owner_id: nextOwner.user_id, updated_at: new Date().toISOString() }, "return=minimal");
        await db("ds_clan_members?clan_id=eq." + encodeURIComponent(mine.clan_id) + "&user_id=eq." + encodeURIComponent(nextOwner.user_id), "PATCH", { role: "owner" }, "return=minimal");
        await db("ds_clan_members?clan_id=eq." + encodeURIComponent(mine.clan_id) + "&user_id=eq." + encodeURIComponent(userId), "DELETE");
        return response(200, { ok: true, transferred_to: nextOwner.user_id });
      }
      await db("ds_clans?id=eq." + encodeURIComponent(mine.clan_id) + "&owner_id=eq." + encodeURIComponent(userId), "DELETE");
    } else {
      await db("ds_clan_members?clan_id=eq." + encodeURIComponent(mine.clan_id) + "&user_id=eq." + encodeURIComponent(userId), "DELETE");
    }
    return response(200, { ok: true });
  }

  if (action === "clan_details") {
    const clanId = uuid(body?.clan_id);
    if (!clanId) return response(400, { error: "invalid_clan" });
    const membership = await db("ds_clan_members?select=clan_id&user_id=eq." + encodeURIComponent(userId) + "&clan_id=eq." + encodeURIComponent(clanId) + "&limit=1");
    if (!membership?.length) return response(403, { error: "clan_members_only" });
    const [clans, members] = await Promise.all([
      db("ds_clans?select=id,name,tag,description,owner_id,is_public,member_limit,created_at&id=eq." + encodeURIComponent(clanId) + "&limit=1"),
      db("ds_clan_members?select=user_id,role,joined_at&clan_id=eq." + encodeURIComponent(clanId) + "&order=joined_at.asc"),
    ]);
    const ids = (members ?? []).map((m: any) => m.user_id);
    const profiles = ids.length ? await db("ds_player_profiles?select=id,display_name,level&id=in.(" + ids.map(encodeURIComponent).join(",") + ")") : [];
    const byId = new Map((profiles ?? []).map((p: any) => [p.id, p]));
    return response(200, {
      ok: true,
      clan: clans?.[0] ?? null,
      members: (members ?? []).map((m: any) => ({ ...m, player: byId.get(m.user_id) ?? { display_name: "Runner" } })),
    });
  }

  if (action === "room_create") {
    await db("ds_race_rooms?expires_at=lt." + encodeURIComponent(new Date().toISOString()), "DELETE");
    const mode = body?.mode === "time_attack" ? "time_attack" : "casual";
    let created: any = null;
    let status = "";
    for (let attempt = 0; attempt < 4 && !created; attempt++) {
      const result = await requestJson(URL + "/rest/v1/rpc/ds_create_race_room", SERVICE_KEY, "POST", {
        p_room_code: roomCode(),
        p_host_id: userId,
        p_mode: mode,
      });
      status = String(result?.status ?? "");
      if (status === "created") created = result.room;
      else if (status === "already_in_room") return response(409, { error: "already_in_room" });
      else if (status !== "room_code_taken") break;
    }
    if (!created?.id) return response(500, { error: "room_create_failed", reason: status || "unknown" });
    return response(200, { ok: true, room: created, members: await membersForRoom(created.id) });
  }

  if (action === "room_join") {
    await db("ds_race_rooms?expires_at=lt." + encodeURIComponent(new Date().toISOString()), "DELETE");
    const code = cleanText(body?.room_code, 6).toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) return response(400, { error: "invalid_room_code" });
    const rooms = await db("ds_race_rooms?select=id,room_code,host_id,status,mode,max_players,created_at,expires_at&room_code=eq." + encodeURIComponent(code) + "&status=eq.waiting&expires_at=gt." + encodeURIComponent(new Date().toISOString()) + "&limit=1");
    const room = rooms?.[0];
    if (!room) return response(404, { error: "room_not_found", message: "No open lobby was found for that code." });
    const joined = await requestJson(URL + "/rest/v1/rpc/ds_join_race_room", SERVICE_KEY, "POST", {
      p_room_id: room.id,
      p_user_id: userId,
    });
    const status = String(joined?.status ?? "");
    if (status === "room_full") return response(409, { error: "room_full" });
    if (status === "already_in_room") return response(409, { error: "already_in_room" });
    if (status === "room_not_available") return response(409, { error: "room_not_available" });
    if (status === "room_not_found") return response(404, { error: "room_not_found" });
    if (status !== "joined" && status !== "already_joined") return response(400, { error: "room_join_failed", reason: status || "unknown" });
    return response(200, { ok: true, room: joined.room ?? room, members: await membersForRoom(room.id) });
  }

  if (action === "room_status") {
    const roomId = uuid(body?.room_id);
    if (!roomId) return response(400, { error: "invalid_room" });
    const member = await db("ds_race_room_members?select=room_id&room_id=eq." + encodeURIComponent(roomId) + "&user_id=eq." + encodeURIComponent(userId) + "&limit=1");
    if (!member?.length) return response(403, { error: "room_members_only" });
    await db("ds_race_room_members?room_id=eq." + encodeURIComponent(roomId) + "&user_id=eq." + encodeURIComponent(userId), "PATCH", { last_seen: new Date().toISOString() }, "return=minimal");
    const rooms = await db("ds_race_rooms?select=id,room_code,host_id,status,mode,max_players,created_at,started_at,expires_at&id=eq." + encodeURIComponent(roomId) + "&limit=1");
    const room = rooms?.[0];
    if (!room) return response(404, { error: "room_not_found" });
    return response(200, { ok: true, room, members: await membersForRoom(roomId) });
  }

  if (action === "room_ready") {
    const roomId = uuid(body?.room_id);
    if (!roomId) return response(400, { error: "invalid_room" });
    const result = await requestJson(URL + "/rest/v1/rpc/ds_set_race_room_ready", SERVICE_KEY, "POST", {
      p_room_id: roomId,
      p_user_id: userId,
      p_ready: body?.ready === true,
    });
    const status = String(result?.status ?? "");
    if (status === "not_member") return response(403, { error: "room_members_only" });
    if (status === "room_not_found") return response(404, { error: "room_not_found" });
    if (status === "room_not_waiting") return response(409, { error: "room_not_waiting" });
    if (status !== "updated") return response(400, { error: "room_ready_failed", reason: status || "unknown" });
    return response(200, { ok: true, ready: result.ready === true });
  }

  if (action === "room_start") {
    const roomId = uuid(body?.room_id);
    if (!roomId) return response(400, { error: "invalid_room" });
    const result = await requestJson(URL + "/rest/v1/rpc/ds_start_race_room", SERVICE_KEY, "POST", {
      p_room_id: roomId,
      p_user_id: userId,
    });
    const status = String(result?.status ?? "");
    if (status === "host_only") return response(403, { error: "host_only" });
    if (status === "room_not_found") return response(404, { error: "room_not_found" });
    if (status === "need_more_players") return response(409, { error: "need_more_players", message: "Invite at least one more runner before starting." });
    if (status === "players_not_ready") return response(409, { error: "players_not_ready", message: "Every runner must be ready before the race can start." });
    if (status === "room_already_started") return response(409, { error: "room_already_started" });
    if (status !== "started") return response(400, { error: "room_start_failed", reason: status || "unknown" });
    return response(200, { ok: true, room: result.room, members: await membersForRoom(roomId) });
  }

  if (action === "room_leave") {
    const membership = await db("ds_race_room_members?select=room_id&user_id=eq." + encodeURIComponent(userId) + "&limit=1");
    const roomId = membership?.[0]?.room_id;
    if (!roomId) return response(200, { ok: true });
    const rooms = await db("ds_race_rooms?select=id,host_id,status&id=eq." + encodeURIComponent(roomId) + "&limit=1");
    const room = rooms?.[0];
    await db("ds_race_room_members?room_id=eq." + encodeURIComponent(roomId) + "&user_id=eq." + encodeURIComponent(userId), "DELETE");
    if (room?.host_id === userId) {
      const next = await db("ds_race_room_members?select=user_id&room_id=eq." + encodeURIComponent(roomId) + "&order=joined_at.asc&limit=1");
      if (next?.length) {
        await db("ds_race_rooms?id=eq." + encodeURIComponent(roomId), "PATCH", { host_id: next[0].user_id }, "return=minimal");
      } else {
        await db("ds_race_rooms?id=eq." + encodeURIComponent(roomId), "DELETE");
      }
    }
    return response(200, { ok: true, room_id: roomId });
  }

  if (action === "leaderboard") {
    const scope = body?.scope === "weekly" ? "weekly" : "all";
    let since: string | null = null;
    if (scope === "weekly") {
      const monday = new Date();
      const day = monday.getUTCDay();
      monday.setUTCDate(monday.getUTCDate() - ((day + 6) % 7));
      monday.setUTCHours(0, 0, 0, 0);
      since = monday.toISOString();
    }
    const ranking = await requestJson(URL + "/rest/v1/rpc/ds_leaderboard_entries", SERVICE_KEY, "POST", {
      p_since: since,
      p_limit: 100,
    });
    return response(200, { ok: true, scope, verified: false, entries: Array.isArray(ranking) ? ranking : [] });
  }

  if (action === "submit_score") {
    const score = safeNumber(body?.score, 1, 20000000);
    const duration = safeNumber(body?.duration_seconds, 3, 3600);
    const dodges = safeNumber(body?.dodges ?? 0, 0, 20000);
    const coins = safeNumber(body?.coins_collected ?? 0, 0, 100000);
    const world = cleanText(body?.world, 16);
    if (body?.mode !== "normal" || score === null || duration === null || dodges === null || coins === null ||
        !["city","night","desert","snow","cyber","volcano"].includes(world)) {
      return response(400, { error: "invalid_score_submission" });
    }
    const maximumPlausible = Math.floor(400 * duration + 0.6 * duration * duration + 2000);
    if (score > maximumPlausible || dodges > duration * 25 || coins > duration * 100) {
      return response(400, { error: "implausible_score_submission" });
    }
    const profile = await profileFor(userId);
    if (!profile) return response(404, { error: "player_profile_missing" });
    const last = await db("ds_competitive_scores?select=created_at&user_id=eq." + encodeURIComponent(userId) + "&order=created_at.desc&limit=1");
    if (last?.length && Date.now() - Date.parse(last[0].created_at) < 8000) {
      return response(429, { error: "score_rate_limited", message: "Please wait a few seconds before submitting another result." });
    }
    const row = await db("ds_competitive_scores", "POST", {
      user_id: userId,
      display_name: profile.display_name,
      score,
      duration_seconds: duration,
      dodges,
      coins_collected: coins,
      world,
      mode: "normal",
    }, "return=representation");
    return response(200, { ok: true, verified: false, score: row?.[0] ?? null });
  }

  return response(400, { error: "unknown_action" });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return response(405, { error: "method_not_allowed" });
  if (!URL || !SERVICE_KEY || !PUBLIC_KEY) return response(500, { error: "server_not_configured" });
  try {
    const user = await authenticatedUser(req);
    if (!user) return response(401, { error: "login_required", message: "Sign in to your DON'T STOP player account first." });
    const body = await req.json();
    return await handleAction(user.id, body);
  } catch (error) {
    console.error("ds-social request failed:", error);
    return response(400, { error: "social_request_failed", message: error instanceof Error ? error.message : "Social request failed." });
  }
});
