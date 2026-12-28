(() => {
  'use strict';
  const API = 'https://puwaebgtyoiwtaukuyii.supabase.co/functions/v1/ds-admin';
  const KEY = 'sb_publishable__AgMD-yeLNk6mcWtjkxsAQ_HEyAlafC';
  const TOKEN_KEY = 'dontStopAdminSessionV1';
  const $ = id => document.getElementById(id);
  const locale = () => ({ en: 'en-US', de: 'de-DE', fr: 'fr-FR' }[window.DontStopI18n?.language || 'en']);\n  const number = value => window.DontStopI18n?.formatNumber?.(value) ?? Math.max(0, Math.floor(Number(value) || 0)).toLocaleString(locale());\n  let cachedEvents = [];
  const message = (id, text, good = false) => {
    const node = $(id);
    if (!node) return;
    node.textContent = text || '';
    node.classList.toggle('success', Boolean(good));
  };
  const tokenData = () => {
    try { return JSON.parse(sessionStorage.getItem(TOKEN_KEY) || 'null'); } catch { return null; }
  };
  const saveToken = data => { try { sessionStorage.setItem(TOKEN_KEY, JSON.stringify(data)); } catch {} };
  const clearToken = () => { try { sessionStorage.removeItem(TOKEN_KEY); } catch {} };
  async function api(body, authenticated = true) {
    window.addEventListener('dontstop:languagechange', () => renderEvents(cachedEvents));\n  const saved = tokenData();
    if (authenticated && (!saved?.token || Number(saved.expires_at || 0) <= Date.now())) {
      clearToken();
      showLoggedOut();
      throw new Error('Admin-Sitzung abgelaufen. Bitte melde dich erneut an.');
    }
    const response = await fetch(API, {
      method: 'POST',
      headers: {
        apikey: KEY,
        'Content-Type': 'application/json',
        ...(authenticated ? { 'x-admin-session': saved.token } : {}),
      },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 && authenticated) { clearToken(); showLoggedOut(); }
      throw new Error(data.message || data.error || 'Backend-Anfrage fehlgeschlagen.');
    }
    return data;
  }
  function showLoggedOut() {
    $('loginPanel').hidden = false;
    $('dashboard').hidden = true;
    $('logoutBtn').hidden = true;
  }
  function showLoggedIn() {
    $('loginPanel').hidden = true;
    $('dashboard').hidden = false;
    $('logoutBtn').hidden = false;
  }
  function createEmpty(text) {
    const el = document.createElement('div');
    el.className = 'empty';
    el.textContent = text;
    return el;
  }
  function renderEvents(events = []) {
    const list = $('eventList');
    list.replaceChildren();
    if (!events.length) { list.appendChild(createEmpty('Noch keine aktiven Events.')); return; }
    events.forEach(event => {
      const row = document.createElement('div');
      row.className = 'list-row';
      const text = document.createElement('div');
      const title = document.createElement('b');
      const detail = document.createElement('small');
      const multiplier = Number(event.multiplier || 1);
      title.textContent = (event.event_type === 'coins_multiplier' ? '🪙 ' : '💎 ') + multiplier + '× · ' + String(event.title || 'GLOBAL EVENT');
      detail.textContent = 'Endet: ' + new Date(event.ends_at).toLocaleString(locale());
      text.append(title, detail);
      const stop = document.createElement('button');
      stop.type = 'button'; stop.className = 'action danger'; stop.textContent = 'BEENDEN';
      stop.addEventListener('click', async () => {
        if (!window.confirm('Dieses globale Event wirklich beenden?')) return;
        stop.disabled = true;
        try { await api({ action: 'end_event', event_id: event.id }); await refresh(); }
        catch (error) { message('eventMessage', error.message); stop.disabled = false; }
      });
      row.append(text, stop); list.appendChild(row);
    });
  }
  function renderPlayers(players = []) {
    const list = $('playerList');
    list.replaceChildren();
    if (!players.length) { list.appendChild(createEmpty('Keine Spieler gefunden.')); return; }
    players.forEach(player => {
      const row = document.createElement('div');
      row.className = 'list-row';
      const text = document.createElement('div');
      const title = document.createElement('b'); title.textContent = player.display_name;
      const detail = document.createElement('small'); detail.textContent = 'Level ' + number(player.level || 1) + ' · ' + player.id;
      text.append(title, detail);
      const reward = document.createElement('button');
      reward.type = 'button'; reward.className = 'action'; reward.textContent = '+ COINS';
      reward.addEventListener('click', async () => {
        const amount = Number(window.prompt('Wie viele Coins bekommt ' + player.display_name + '?', '1000'));
        if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1000000) return;
        reward.disabled = true;
        try {
          const result = await api({ action: 'grant_player', user_id: player.id, currency: 'coins', amount });
          message('playerMessage', number(result.result?.result?.amount || amount) + ' Coins an ' + player.display_name + ' vergeben.', true);
          await refresh();
        } catch (error) { message('playerMessage', error.message); }
        finally { reward.disabled = false; }
      });
      row.append(text, reward); list.appendChild(row);
    });
  }
  async function refresh() {
    const data = await api({ action: 'overview' });
    $('playerCount').textContent = number(data.player_count);
    $('onlineCount').textContent = number(data.online_players);
    $('totalCoins').textContent = number(data.total_coins);
    $('totalGems').textContent = number(data.total_gems);
    renderEvents(data.events || []);
    if (data.announcement) {
      $('announcementTitle').value = data.announcement.title || '';
      $('announcementBody').value = data.announcement.body || '';
      $('announcementActive').checked = Boolean(data.announcement.active);
    }
    if (data.site_content) {
      $('appHeroTitleInput').value = data.site_content.app_title || 'CITY.';
      $('appHeroDescriptionInput').value = data.site_content.app_description || '';
      $('websiteHeroTitleInput').value = data.site_content.website_title || 'CITY.';
      $('websiteHeroDescriptionInput').value = data.site_content.website_description || '';
    }
    renderPlayers(data.recent_players || []);
  }
  $('loginForm').addEventListener('submit', async event => {
    event.preventDefault();
    message('loginMessage', 'Prüfe Admin-Code ...');
    const button = $('loginForm').querySelector('button');
    button.disabled = true;
    try {
      const result = await api({ action: 'login', code: $('adminCode').value.trim() }, false);
      saveToken({ token: result.token, expires_at: Date.parse(result.expires_at) });
      $('adminCode').value = '';
      showLoggedIn();
      message('loginMessage', '');
      await refresh();
    } catch (error) { message('loginMessage', error.message); }
    finally { button.disabled = false; }
  });
  $('logoutBtn').addEventListener('click', async () => {
    try { await api({ action: 'logout' }); } catch {}
    clearToken(); showLoggedOut();
  });
  $('grantForm').addEventListener('submit', async event => {
    event.preventDefault();
    const currency = $('grantCurrency').value;
    const amount = Number($('grantAmount').value);
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1000000) { message('grantMessage', 'Bitte einen Betrag von 1 bis 1.000.000 eingeben.'); return; }
    if (!window.confirm(number(amount) + ' ' + currency.toUpperCase() + ' wirklich an alle ' + number($('playerCount').textContent.replaceAll('.','')) + ' registrierten Spieler vergeben?')) return;
    const button = $('grantForm').querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const result = await api({ action: 'grant_all', currency, amount });
      message('grantMessage', number(result.result?.recipients || 0) + ' Spieler haben jeweils ' + number(amount) + ' ' + currency.toUpperCase() + ' erhalten.', true);
      await refresh();
    } catch (error) { message('grantMessage', error.message); }
    finally { button.disabled = false; }
  });
  $('eventForm').addEventListener('submit', async event => {
    event.preventDefault();
    const duration = Number($('eventDuration').value);
    if (!Number.isInteger(duration) || duration < 1 || duration > 168) { message('eventMessage', 'Die Dauer muss zwischen 1 und 168 Stunden liegen.'); return; }
    const button = $('eventForm').querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const result = await api({
        action: 'start_event',
        title: $('eventTitle').value.trim(),
        event_type: $('eventType').value,
        multiplier: Number($('eventMultiplier').value),
        duration_minutes: duration * 60,
      });
      message('eventMessage', 'Event "' + (result.event?.title || $('eventTitle').value) + '" wurde gestartet.', true);
      await refresh();
    } catch (error) { message('eventMessage', error.message); }
    finally { button.disabled = false; }
  });
  $('announcementForm').addEventListener('submit', async event => {
    event.preventDefault();
    const button = $('announcementForm').querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await api({
        action: 'announcement',
        title: $('announcementTitle').value.trim(),
        body: $('announcementBody').value.trim(),
        active: $('announcementActive').checked,
      });
      message('announcementMessage', 'Ankündigung wurde global gespeichert.', true);
    } catch (error) { message('announcementMessage', error.message); }
    finally { button.disabled = false; }
  });
  $('siteContentForm').addEventListener('submit', async event => {
    event.preventDefault();
    const button = $('siteContentForm').querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await api({
        action: 'site_content',
        app_title: $('appHeroTitleInput').value.trim(),
        app_description: $('appHeroDescriptionInput').value.trim(),
        website_title: $('websiteHeroTitleInput').value.trim(),
        website_description: $('websiteHeroDescriptionInput').value.trim(),
      });
      message('siteContentMessage', 'Startseiten-Texte wurden global gespeichert.', true);
    } catch (error) { message('siteContentMessage', error.message); }
    finally { button.disabled = false; }
  });
  $('playerSearchForm').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const data = await api({ action: 'players', query: $('playerSearch').value.trim() });
      renderPlayers(data.players || []);
      message('playerMessage', (data.players || []).length + ' Spieler gefunden.', true);
    } catch (error) { message('playerMessage', error.message); }
  });
  $('refreshBtn').addEventListener('click', () => refresh().catch(error => message('eventMessage', error.message)));
  document.addEventListener('click', event => {
    const preset = event.target.closest('[data-grant-amount]');
    if (preset) $('grantAmount').value = preset.dataset.grantAmount;
  });
  const saved = tokenData();
  if (saved?.token && Number(saved.expires_at || 0) > Date.now()) {
    showLoggedIn();
    refresh().catch(error => { clearToken(); showLoggedOut(); message('loginMessage', error.message); });
  } else showLoggedOut();
})();