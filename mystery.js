(() => {
  'use strict';

  const DISCOVERY_KEY = 'dontstop.project07.discovered';
  const COPY = {
    de: {
      buttonLabel: 'Unbekanntes Signal öffnen',
      kicker: 'UNBEKANNTE ÜBERTRAGUNG',
      title: 'UNBEKANNTE DATEI',
      fragment: 'DATEI-FRAGMENT 01 / ??',
      lines: [
        'DATEI: PROJECT_07',
        'STATUS: UNBEKANNT',
        'LETZTE ÄNDERUNG: ???',
        'ZUGRIFF: UNVOLLSTÄNDIG'
      ],
      message: 'Ein Teil dieser Datei fehlt. Ihr Ursprung ist nicht bekannt.',
      signal: 'SIGNALZEIT: 07:07',
      close: 'SCHLIESSEN'
    },
    en: {
      buttonLabel: 'Open unknown signal',
      kicker: 'UNKNOWN TRANSMISSION',
      title: 'UNKNOWN FILE',
      fragment: 'FILE FRAGMENT 01 / ??',
      lines: [
        'FILE: PROJECT_07',
        'STATUS: UNKNOWN',
        'LAST MODIFIED: ???',
        'ACCESS: INCOMPLETE'
      ],
      message: 'Part of this file is missing. Its origin is unknown.',
      signal: 'SIGNAL TIME: 07:07',
      close: 'CLOSE'
    },
    fr: {
      buttonLabel: 'Ouvrir le signal inconnu',
      kicker: 'TRANSMISSION INCONNUE',
      title: 'FICHIER INCONNU',
      fragment: 'FRAGMENT DE FICHIER 01 / ??',
      lines: [
        'FICHIER : PROJECT_07',
        'ÉTAT : INCONNU',
        'DERNIÈRE MODIFICATION : ???',
        'ACCÈS : INCOMPLET'
      ],
      message: 'Une partie de ce fichier est manquante. Son origine est inconnue.',
      signal: 'HEURE DU SIGNAL : 07:07',
      close: 'FERMER'
    }
  };

  window.DontStopMystery = Object.freeze({ translations: Object.freeze(COPY) });

  const game = document.querySelector('.game');
  if (!game) return;

  let discovered = false;
  try { discovered = localStorage.getItem(DISCOVERY_KEY) === '1'; } catch {}

  const style = document.createElement('style');
  style.id = 'dsMysteryStyles';
  style.textContent = [
    '.ds-mystery-signal{position:absolute;left:clamp(13px,3vw,26px);top:50%;z-index:95;display:none;place-items:center;width:44px;height:44px;padding:0;border:1px solid rgba(106,234,255,.72);border-radius:14px;background:rgba(3,13,27,.88);color:#c7f8ff;font:900 23px system-ui;cursor:pointer;box-shadow:0 0 0 1px rgba(106,234,255,.12),0 0 22px rgba(74,222,255,.35);backdrop-filter:blur(9px);transform:translateY(-50%);touch-action:manipulation}',
    '.ds-mystery-signal.is-visible{display:grid;animation:dsMysteryPulse 1s steps(2,end) infinite}',
    '.ds-mystery-signal:focus-visible{outline:2px solid #fff;outline-offset:3px}',
    '.ds-mystery-backdrop{position:fixed;inset:0;z-index:300;display:grid;place-items:center;padding:18px;background:rgba(1,4,12,.88);backdrop-filter:blur(13px)}',
    '.ds-mystery-card{width:min(440px,100%);padding:clamp(22px,5vw,32px);border:1px solid rgba(93,220,255,.3);border-radius:22px;background:radial-gradient(ellipse at 50% 0%,rgba(38,142,191,.16),transparent 58%),linear-gradient(155deg,#101d31,#050b16);box-shadow:0 26px 90px rgba(0,0,0,.7),0 0 42px rgba(50,193,241,.08);color:#f0f8ff;font-family:Inter,system-ui,sans-serif}',
    '.ds-mystery-kicker{color:#7fe8f7;font-size:9px;font-weight:950;letter-spacing:.2em}',
    '.ds-mystery-title{margin:12px 0 5px;font-size:clamp(25px,6vw,34px);line-height:1.04;letter-spacing:-.05em}',
    '.ds-mystery-fragment{margin-bottom:19px;color:#7e94af;font-size:9px;font-weight:900;letter-spacing:.15em}',
    '.ds-mystery-code{padding:15px;border:1px solid rgba(123,177,214,.16);border-radius:13px;background:rgba(0,0,0,.25);color:#bdeaf4;font:800 11px/1.9 ui-monospace,SFMono-Regular,Consolas,monospace;overflow-wrap:anywhere}',
    '.ds-mystery-message{margin:17px 0 10px;color:#b1c2d7;font-size:12px;line-height:1.6}',
    '.ds-mystery-signal-time{margin:0 0 18px;color:#74e0ef;font:900 10px ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.12em}',
    '.ds-mystery-close{width:100%;min-height:44px;border:1px solid rgba(118,210,255,.26);border-radius:12px;background:linear-gradient(110deg,#176c9d,#4559bb);color:#fff;font:900 11px system-ui;letter-spacing:.12em;cursor:pointer;touch-action:manipulation}',
    '@keyframes dsMysteryPulse{0%,100%{opacity:1;filter:brightness(1)}50%{opacity:.42;filter:brightness(1.7)}}',
    '@media(prefers-reduced-motion:reduce){.ds-mystery-signal.is-visible{animation:none}}'
  ].join('\n');
  document.head.appendChild(style);

  const signalButton = document.createElement('button');
  signalButton.type = 'button';
  signalButton.className = 'ds-mystery-signal';
  signalButton.textContent = '◈';
  signalButton.hidden = true;
  signalButton.addEventListener('click', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    openFile();
  });
  game.appendChild(signalButton);

  let modal = null;
  let hideTimer = 0;

  function language() {
    const current = window.DontStopI18n && window.DontStopI18n.language;
    return COPY[current] ? current : 'en';
  }

  function make(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function renderFile() {
    if (!modal) return;
    const t = COPY[language()];
    modal.setAttribute('aria-label', t.title);
    modal.replaceChildren();

    const card = make('section', 'ds-mystery-card');
    const kicker = make('div', 'ds-mystery-kicker', t.kicker);
    const title = make('h2', 'ds-mystery-title', t.title);
    const fragment = make('div', 'ds-mystery-fragment', t.fragment);
    const code = make('div', 'ds-mystery-code');
    t.lines.forEach(line => code.appendChild(make('div', '', line)));
    const message = make('p', 'ds-mystery-message', t.message);
    const signal = make('p', 'ds-mystery-signal-time', t.signal);
    const close = make('button', 'ds-mystery-close', t.close);
    close.type = 'button';
    close.addEventListener('click', closeFile);

    card.append(kicker, title, fragment, code, message, signal, close);
    modal.appendChild(card);
    close.focus();
  }

  function openFile() {
    if (discovered || modal) return;
    discovered = true;
    try { localStorage.setItem(DISCOVERY_KEY, '1'); } catch {}
    window.clearTimeout(hideTimer);
    signalButton.classList.remove('is-visible');
    signalButton.hidden = true;

    modal = make('div', 'ds-mystery-backdrop');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    document.body.appendChild(modal);
    renderFile();
    document.addEventListener('keydown', onModalKeydown);
  }

  function closeFile() {
    if (!modal) return;
    document.removeEventListener('keydown', onModalKeydown);
    modal.remove();
    modal = null;
  }

  function onModalKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeFile();
    }
  }

  function revealSignal() {
    if (discovered) return;
    window.clearTimeout(hideTimer);
    signalButton.hidden = false;
    signalButton.setAttribute('aria-label', COPY[language()].buttonLabel);
    signalButton.title = COPY[language()].buttonLabel;
    signalButton.classList.add('is-visible');
    hideTimer = window.setTimeout(() => {
      signalButton.classList.remove('is-visible');
      signalButton.hidden = true;
    }, 7500);
  }

  window.addEventListener('dontstop:mysterysignal', revealSignal);
  window.addEventListener('dontstop:languagechange', () => {
    signalButton.setAttribute('aria-label', COPY[language()].buttonLabel);
    signalButton.title = COPY[language()].buttonLabel;
    if (modal) renderFile();
  });
})();