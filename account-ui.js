(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const panel = $('globalAccountPanel');
  if (!panel) return;
  let mode = 'login';
  let busy = false;
  const localSave = () => window.DontStopSave?.read?.() || {};
  function showStatus(text, success = false) {
    const node = $('globalAccountMessage');
    if (!node) return;
    node.textContent = text || '';
    node.classList.toggle('success', Boolean(success));
  }
  function render() {
    const user = window.DontStopGlobal?.getUser?.();
    const signedIn = Boolean(window.DontStopGlobal?.hasSession?.() && user?.username);
    panel.innerHTML = '';
    if (signedIn) {
      const heading = document.createElement('div');
      heading.className = 'account-head';
      const copy = document.createElement('div');
      const title = document.createElement('strong'); title.textContent = 'SPIELERKONTO';
      const name = document.createElement('h2'); name.textContent = 'Hallo, ' + user.username;
      const description = document.createElement('p'); description.textContent = 'Dein Konto ist mit dem DON’T STOP Backend verbunden.';
      copy.append(title, name, description);
      const badge = document.createElement('span'); badge.className = 'account-badge'; badge.textContent = 'ONLINE';
      heading.append(copy, badge);
      const info = document.createElement('div'); info.className = 'account-info';
      info.textContent = 'Spieler-ID: ' + user.id;
      const actions = document.createElement('div'); actions.className = 'account-actions';
      const sync = document.createElement('button'); sync.type = 'button'; sync.className = 'account-button'; sync.textContent = 'SPIELSTAND SYNCHRONISIEREN';
      sync.addEventListener('click', async () => {
        sync.disabled = true;
        try { await window.DontStopGlobal.loadPlayer(); showStatus('Cloud-Spielstand wurde aktualisiert.', true); }
        catch (error) { showStatus(error.message); }
        finally { sync.disabled = false; }
      });
      const logout = document.createElement('button'); logout.type = 'button'; logout.className = 'account-button secondary'; logout.textContent = 'ABMELDEN';
      logout.addEventListener('click', async () => { await window.DontStopGlobal.logout(); render(); });
      actions.append(sync, logout);
      const message = document.createElement('p'); message.id = 'globalAccountMessage'; message.className = 'account-message';
      panel.append(heading, info, actions, message);
      return;
    }
    const heading = document.createElement('div'); heading.className = 'account-head';
    const copy = document.createElement('div');
    const title = document.createElement('strong'); title.textContent = 'GLOBAL PLAYER ACCOUNT';
    const name = document.createElement('h2'); name.textContent = mode === 'register' ? 'Konto erstellen' : 'Spieler anmelden';
    const description = document.createElement('p'); description.textContent = 'Melde dich auf Website, Windows und Android mit demselben Spielerprofil an. Dein bisheriger lokaler Spielstand kann beim ersten Konto-Login übernommen werden.';
    copy.append(title, name, description);
    const badge = document.createElement('span'); badge.className = 'account-badge muted'; badge.textContent = 'GAST';
    heading.append(copy, badge);
    const form = document.createElement('form'); form.className = 'account-form'; form.id = 'globalAccountForm';
    const usernameLabel = document.createElement('label'); usernameLabel.textContent = 'SPIELERNAME';
    const username = document.createElement('input'); username.id = 'globalUsername'; username.required = true; username.maxLength = 20; username.minLength = 3; username.autocomplete = 'username'; username.placeholder = 'Dein Spielername';
    usernameLabel.append(username);
    const passwordLabel = document.createElement('label'); passwordLabel.textContent = 'PASSWORT';
    const password = document.createElement('input'); password.id = 'globalPassword'; password.required = true; password.type = 'password'; password.minLength = 8; password.maxLength = 72; password.autocomplete = mode === 'register' ? 'new-password' : 'current-password'; password.placeholder = 'Mindestens 8 Zeichen';
    passwordLabel.append(password);
    form.append(usernameLabel, passwordLabel);
    if (mode === 'register') {
      const confirmLabel = document.createElement('label'); confirmLabel.textContent = 'PASSWORT WIEDERHOLEN';
      const confirm = document.createElement('input'); confirm.id = 'globalPasswordConfirm'; confirm.required = true; confirm.type = 'password'; confirm.minLength = 8; confirm.maxLength = 72; confirm.autocomplete = 'new-password'; confirm.placeholder = 'Passwort wiederholen';
      confirmLabel.append(confirm); form.append(confirmLabel);
    }
    const submit = document.createElement('button'); submit.type = 'submit'; submit.className = 'account-button primary'; submit.textContent = mode === 'register' ? 'KONTO ERSTELLEN' : 'ANMELDEN';
    form.append(submit);
    const switcher = document.createElement('button'); switcher.type = 'button'; switcher.className = 'account-switch'; switcher.textContent = mode === 'register' ? 'Ich habe schon ein Konto' : 'Noch kein Konto? Jetzt registrieren';
    switcher.addEventListener('click', () => { mode = mode === 'register' ? 'login' : 'register'; render(); });
    const note = document.createElement('p'); note.className = 'account-note';
    note.textContent = 'Wichtig: Bewahre Spielername und Passwort gut auf. Es ist kein E-Mail-Postfach für Passwort-Resets hinterlegt.';
    const message = document.createElement('p'); message.id = 'globalAccountMessage'; message.className = 'account-message';
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (busy) return;
      const enteredName = username.value.trim();
      const enteredPass = password.value;
      if (mode === 'register' && enteredPass !== $('globalPasswordConfirm').value) { showStatus('Die Passwörter stimmen nicht überein.'); return; }
      busy = true; submit.disabled = true; showStatus('Verbindung zum globalen Konto wird hergestellt ...');
      try {
        if (mode === 'register') await window.DontStopGlobal.register(enteredName, enteredPass);
        else await window.DontStopGlobal.login(enteredName, enteredPass);
        render();
        showStatus('Konto verbunden. Dein Spielstand ist bereit.', true);
      } catch (error) { showStatus(error.message || 'Anmeldung fehlgeschlagen.'); }
      finally { busy = false; if (submit.isConnected) submit.disabled = false; }
    });
    panel.append(heading, form, switcher, note, message);
  }
  window.addEventListener('dontstop:account', render);
  document.addEventListener('DOMContentLoaded', async () => {
    render();
    if (window.DontStopGlobal?.hasSession?.()) {
      try { await window.DontStopGlobal.loadPlayer(); }
      catch (error) { showStatus('Cloud-Synchronisierung nicht verfügbar: ' + error.message); }
      render();
    }
  }, { once: true });
  render();
})();