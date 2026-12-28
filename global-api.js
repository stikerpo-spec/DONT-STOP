(() => {
  'use strict';
  const PROJECT_URL = 'https://puwaebgtyoiwtaukuyii.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable__AgMD-yeLNk6mcWtjkxsAQ_HEyAlafC';
  const ACCOUNT_URL = PROJECT_URL + '/functions/v1/ds-account';
  const PLAYER_URL = PROJECT_URL + '/functions/v1/ds-player';
  const SOCIAL_URL = PROJECT_URL + '/functions/v1/ds-social';
  const EVENT_KEY = 'dontStopRemoteEventsV1';
  const SESSION_KEY = 'dontStopRemoteSessionV1';
  const USER_KEY = 'dontStopRemoteUserV1';
  const state = { events: [], announcement: null, loadedAt: 0, loading: null, lastSaveAt: 0, saveTimer: 0, session: null, user: null };
  const now = () => Date.now();
  const safeParse = (key, fallback) => {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
  };
  const safeStore = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
  const eventFetch = async (url, init = {}) => {
    const response = await fetch(url, {
      ...init,
      headers: { apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json', Accept: 'application/json', ...(init.headers || {}) },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || data.error_description || data.error || 'Backend-Anfrage fehlgeschlagen.');
    return data;
  };
  async function invoke(url, body, token, options = {}) {
    return eventFetch(url, {
      method: 'POST',
      keepalive: Boolean(options.keepalive),
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      body: JSON.stringify(body),
    });
  }
  function loadSession() {
    state.session = safeParse(SESSION_KEY, null);
    state.user = safeParse(USER_KEY, null);
    return state.session;
  }
  function sessionIsValid() {
    return Boolean(state.session?.access_token && Number(state.session.expires_at || 0) > now() + 45000);
  }
  async function ensureSession() {
    loadSession();
    if (!state.session?.refresh_token) return null;
    if (sessionIsValid()) return state.session.access_token;
    try {
      const refreshed = await invoke(ACCOUNT_URL, { action: 'refresh', refresh_token: state.session.refresh_token });
      state.session = {
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token,
        expires_at: now() + Math.max(60, Number(refreshed.expires_in || 3600)) * 1000,
      };
      if (refreshed.user) state.user = { id: refreshed.user.id, username: refreshed.user.username };
      safeStore(SESSION_KEY, state.session);
      safeStore(USER_KEY, state.user);
      return state.session.access_token;
    } catch (error) {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(USER_KEY);
      state.session = null;
      state.user = null;
      window.dispatchEvent(new CustomEvent('dontstop:account', { detail: { signedIn: false, error: 'session_expired' } }));
      return null;
    }
  }
  async function fetchPublicState() {
    const timestamp = encodeURIComponent(new Date().toISOString());
    const [events, announcements, siteContent] = await Promise.all([
      eventFetch(PROJECT_URL + '/rest/v1/ds_global_events?select=id,title,event_type,multiplier,starts_at,ends_at,active&active=eq.true&starts_at=lte.' + timestamp + '&ends_at=gt.' + timestamp + '&order=created_at.desc'),
      eventFetch(PROJECT_URL + '/rest/v1/ds_announcements?select=title,body,active,updated_at&active=eq.true&id=eq.1&limit=1'),
      eventFetch(PROJECT_URL + '/rest/v1/ds_site_content?select=app_title,app_description,website_title,website_description&id=eq.1&limit=1'),
    ]);
    state.events = Array.isArray(events) ? events : [];
    state.announcement = Array.isArray(announcements) ? announcements[0] || null : null;
    state.siteContent = Array.isArray(siteContent) ? siteContent[0] || null : null;
    state.loadedAt = now();
    safeStore(EVENT_KEY, { events: state.events, announcement: state.announcement, siteContent: state.siteContent, loadedAt: state.loadedAt });
    renderNotices();
    window.dispatchEvent(new CustomEvent('dontstop:globalupdate', { detail: getState() }));
    return getState();
  }
  function getState() { return { events: state.events.slice(), announcement: state.announcement, loadedAt: state.loadedAt }; }
  function getCoinMultiplier() {
    return state.events.filter(event => event.event_type === 'coins_multiplier').reduce((max, event) => Math.max(max, Number(event.multiplier) || 1), 1);
  }
  function getGemMultiplier() {
    return state.events.filter(event => event.event_type === 'gems_multiplier').reduce((max, event) => Math.max(max, Number(event.multiplier) || 1), 1);
  }
  function renderNotices() {
    const content = state.siteContent || {};
    const appTitle = document.getElementById('appHeroTitle');
    const appDescription = document.getElementById('appHeroDescription');
    const websiteTitle = document.getElementById('websiteHeroTitle');
    const websiteDescription = document.getElementById('websiteHeroDescription');
    if (appTitle && content.app_title) appTitle.textContent = content.app_title;
    if (appDescription && content.app_description) appDescription.textContent = content.app_description;
    if (websiteTitle && content.website_title) websiteTitle.textContent = content.website_title;
    if (websiteDescription && content.website_description) websiteDescription.textContent = content.website_description;
    const activeEvents = state.events;
    const eventText = activeEvents.map(event => (event.event_type === 'coins_multiplier' ? '🪙' : '💎') + ' ' + (Number(event.multiplier) || 1) + '× ' + (event.event_type === 'coins_multiplier' ? 'COINS' : 'GEMS') + ' · ' + String(event.title || 'GLOBAL EVENT')).join('   •   ');
    const announcement = state.announcement && state.announcement.active;
    document.querySelectorAll('[data-ds-global-banner]').forEach(node => {
      const heading = node.querySelector('[data-ds-global-title]');
      const copy = node.querySelector('[data-ds-global-copy]');
      const pieces = [];
      if (announcement) pieces.push({ title: state.announcement.title || 'ANKÜNDIGUNG', body: state.announcement.body || '' });
      if (activeEvents.length) pieces.push({ title: eventText, body: '' });
      if (!pieces.length) { node.hidden = true; return; }
      node.hidden = false;
      if (heading) heading.textContent = pieces.map(piece => piece.title).filter(Boolean).join(' · ');
      if (copy) copy.textContent = pieces.map(piece => piece.body).filter(Boolean).join(' ');
    });
    const pill = document.getElementById('globalEventPill');
    if (pill) {
      if (!activeEvents.length) { pill.hidden = true; pill.textContent = ''; }
      else {
        pill.hidden = false;
        pill.textContent = activeEvents.map(event => (event.event_type === 'coins_multiplier' ? '🪙 ' : '💎 ') + (Number(event.multiplier) || 1) + '× ' + (event.event_type === 'coins_multiplier' ? 'COINS' : 'GEMS')).join(' · ');
      }
    }
  }
  function setSession(result, username) {
    state.session = {
      access_token: result.access_token,
      refresh_token: result.refresh_token,
      expires_at: now() + Math.max(60, Number(result.expires_in || 3600)) * 1000,
    };
    state.user = { id: result.user?.id || '', username: String(result.user?.username || username || 'Player') };
    safeStore(SESSION_KEY, state.session);
    safeStore(USER_KEY, state.user);
    try {
      localStorage.setItem('dontStopSessionV1', state.user.username);
      window.DontStopSave?.migrateGuestTo?.(state.user.username);
    } catch {}
    window.dispatchEvent(new CustomEvent('dontstop:account', { detail: { signedIn: true, user: state.user } }));
  }
  async function playerRequest(action, data = {}) {
    const token = await ensureSession();
    if (!token) throw new Error('Bitte melde dich mit deinem Spielerprofil an.');
    return invoke(PLAYER_URL, { action, ...data }, token);
  }
  async function socialRequest(action, data = {}, options = {}) {
    const token = await ensureSession();
    if (!token) throw new Error('Sign in to your player account to use online features.');
    return invoke(SOCIAL_URL, { action, ...data }, token, options);
  }
  function renderWalletUI() {
    const save = window.DontStopSave?.read?.() || {};
    const format = value => window.DontStopI18n?.formatNumber?.(value) ?? Math.max(0, Math.floor(Number(value) || 0)).toLocaleString('de-DE');
    const coins = format(save.coins || 0), gems = format(save.gems || 0);
    ['homeCoins','coinBalance'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = coins; });
    ['homeGems','gemBalance'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = gems; });
  }
  async function loadPlayer(options = {}) {
    if (!loadSession()?.refresh_token) return null;
    let result = await playerRequest('load');
    if (options.importLocal && result.state && !result.state.legacy_imported) {
      const local = window.DontStopSave?.read?.() || {};
      await playerRequest('import_local', { save: local });
      result = await playerRequest('load');
    }
    const local = window.DontStopSave?.read?.() || {};
    const remoteData = result.state?.save_data && typeof result.state.save_data === 'object' ? result.state.save_data : {};
    const serverUpdated = Date.parse(result.state?.updated_at || '') || 0;
    const localUpdated = Number(local.updatedAt || 0);
    const hasLocalSave = Boolean(window.DontStopSave?.hasSave?.());
    if (hasLocalSave && localUpdated > serverUpdated && result.state?.legacy_imported) {
      await playerRequest('save', { save: local });
      window.DontStopSave?.set?.({
        coins: Number(result.state?.coins || 0),
        gems: Number(result.state?.gems || 0),
      });
    } else {
      window.DontStopSave?.write?.({
        ...local,
        ...remoteData,
        coins: Number(result.state?.coins || 0),
        gems: Number(result.state?.gems || 0),
        playerName: state.user?.username || result.profile?.display_name || local.playerName || 'Player',
      });
    }
    renderWalletUI();
    return result;
  }
  async function savePlayerData(data) {
    return playerRequest('save', { save: data || window.DontStopSave?.read?.() || {} });
  }
  async function awardRun(baseAmount, durationSeconds, bonusAmount = 0, bonusKey = null) {
    if (!loadSession()?.refresh_token) return null;
    const result = await playerRequest('award_run', {
      base_amount: Math.max(0, Math.floor(Number(baseAmount) || 0)),
      duration_seconds: Math.max(0, Number(durationSeconds) || 0),
      bonus_amount: Math.max(0, Math.floor(Number(bonusAmount) || 0)),
      bonus_key: bonusKey,
    });
    const reward = result.result || {};
    if (Number.isFinite(Number(reward.balance))) window.DontStopSave?.set?.({ coins: Number(reward.balance) });
    return reward;
  }
  async function logout() {
    const token = await ensureSession();
    if (token) {
      try { await eventFetch(PROJECT_URL + '/auth/v1/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }); } catch {}
    }
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('dontStopSessionV1');
    state.session = null; state.user = null;
    window.dispatchEvent(new CustomEvent('dontstop:account', { detail: { signedIn: false } }));
  }
  async function register(username, password) {
    const result = await invoke(ACCOUNT_URL, { action: 'register', username, password });
    setSession(result, username);
    await loadPlayer({ importLocal: true });
    return result;
  }
  async function login(username, password) {
    const result = await invoke(ACCOUNT_URL, { action: 'login', username, password });
    setSession(result, result.user?.username || username);
    await loadPlayer({ importLocal: false });
    return result;
  }
  function scheduleSave(data) {
    if (!loadSession()?.refresh_token || state.saveTimer) return;
    if (now() - state.lastSaveAt < 5000) return;
    state.saveTimer = window.setTimeout(async () => {
      state.saveTimer = 0; state.lastSaveAt = now();
      try { await savePlayerData(data); } catch (error) { console.warn('Cloud save failed:', error); }
    }, 1400);
  }
  function flushSave() {
    if (!loadSession()?.refresh_token) return;
    state.lastSaveAt = now();
    const data = window.DontStopSave?.read?.() || {};
    ensureSession().then(token => {
      if (!token) return;
      return fetch(PLAYER_URL, {
        method: 'POST', keepalive: true,
        headers: { apikey: PUBLISHABLE_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save', save: data }),
      });
    }).catch(() => {});
  }

  window.DontStopGlobal = {
    refresh: async (force = false) => {
      if (force || now() - state.loadedAt > 25000) {
        if (!state.loading) state.loading = fetchPublicState().finally(() => { state.loading = null; });
        await state.loading;
      }
      return getState();
    },
    getState, getCoinMultiplier, getGemMultiplier, renderNotices,
    getUser: () => { loadSession(); return state.user; },
    hasSession: () => Boolean(loadSession()?.refresh_token),
    getAccessToken: ensureSession,
    getRealtimeConfig: () => ({ projectUrl: PROJECT_URL, publishableKey: PUBLISHABLE_KEY }),
    socialRequest,
    register, login, logout, loadPlayer, savePlayerData, awardRun,
  };
  const cached = safeParse(EVENT_KEY, null);
  if (cached?.events) { state.events = Array.isArray(cached.events) ? cached.events : []; state.announcement = cached.announcement || null; state.siteContent = cached.siteContent || null; state.loadedAt = Number(cached.loadedAt) || 0; }
  window.addEventListener('dontstop:saved', event => { scheduleSave(event.detail); renderWalletUI(); });
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
  window.addEventListener('online', () => { state.loadedAt = 0; window.DontStopGlobal.refresh(true).catch(() => {}); });
  document.addEventListener('DOMContentLoaded', () => {
    renderNotices();
    window.DontStopGlobal.refresh(true).catch(error => console.warn('Global game data unavailable:', error));
    if (loadSession()?.refresh_token && !document.getElementById('globalAccountPanel')) loadPlayer().catch(error => console.warn('Cloud player state unavailable:', error));
    renderWalletUI();
  }, { once: true });
  window.setInterval(() => {
    window.DontStopGlobal.refresh().catch(() => {});
    if (document.visibilityState === 'visible' && window.DontStopGlobal.hasSession()) {
      window.DontStopGlobal.loadPlayer().catch(() => {});
    }
  }, 60000);
})();