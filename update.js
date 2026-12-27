(() => {
  'use strict';
  const MANIFEST = 'https://raw.githubusercontent.com/stikerpo-spec/DONT-STOP/main/update-manifest.json';
  const WINDOWS = 'https://github.com/stikerpo-spec/DONT-STOP/releases/download/windows-latest/DONT-STOP-Setup.exe';
  const ANDROID = 'https://github.com/stikerpo-spec/DONT-STOP/releases/download/android-latest/DONT-STOP.apk';
  const SEEN_KEY = 'dontStop:lastWhatsNewVersion';

  const isNative = () => !location.hostname.endsWith('.github.io') &&
    (location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1' || /Capacitor/i.test(navigator.userAgent) || Boolean(window.Capacitor));
  const semver = value => String(value || '0.0.0').split('.').map(x => Math.max(0, Number.parseInt(x, 10) || 0));
  const compareVersion = (a, b) => {
    const x = semver(a), y = semver(b);
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  };
  const localBuild = () => ({ version: String((window.DontStopBuild || {}).version || '0.0.0') });

  async function getManifest() {
    const response = await fetch(MANIFEST + '?t=' + Date.now(), { cache: 'no-store' });
    if (!response.ok) throw new Error('Update-Information konnte nicht geladen werden (HTTP ' + response.status + ').');
    const manifest = await response.json();
    if (!manifest || typeof manifest.version !== 'string') throw new Error('Update-Information ist ungültig.');
    return manifest;
  }

  function showWhatsNew(manifest) {
    if (compareVersion(localBuild().version, manifest.version) !== 0) return;
    try { if (localStorage.getItem(SEEN_KEY) === manifest.version) return; } catch {}
    if (document.getElementById('dsWhatsNewOverlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'dsWhatsNewOverlay';
    overlay.setAttribute('role', 'presentation');
    Object.assign(overlay.style, {position:'fixed',inset:'0',zIndex:'10000',display:'grid',placeItems:'center',padding:'20px',background:'rgba(2,4,12,.82)',backdropFilter:'blur(12px)'});
    const card = document.createElement('section');
    card.setAttribute('role','dialog'); card.setAttribute('aria-modal','true'); card.setAttribute('aria-labelledby','dsWhatsNewTitle');
    Object.assign(card.style,{width:'min(460px,100%)',maxHeight:'min(82vh,720px)',overflowY:'auto',padding:'26px',borderRadius:'24px',border:'1px solid rgba(255,255,255,.14)',background:'linear-gradient(160deg,#151b31,#080c18)',color:'#f7f9ff',boxShadow:'0 28px 90px rgba(0,0,0,.58)',fontFamily:'Inter,system-ui,sans-serif'});
    const eyebrow=document.createElement('div'); eyebrow.textContent='UPDATE INSTALLIERT';
    Object.assign(eyebrow.style,{display:'inline-block',padding:'6px 10px',borderRadius:'999px',background:'rgba(122,92,255,.18)',color:'#c6baff',fontSize:'10px',fontWeight:'900',letterSpacing:'.12em'});
    const title=document.createElement('h2'); title.id='dsWhatsNewTitle'; title.textContent='WAS IST NEU?';
    Object.assign(title.style,{margin:'14px 0 6px',fontSize:'28px',letterSpacing:'-.04em'});
    const subtitle=document.createElement('p'); subtitle.textContent='DON’T STOP Version '+manifest.version+' ist installiert.';
    Object.assign(subtitle.style,{margin:'0 0 18px',color:'#aab4cf',lineHeight:'1.5'});
    const list=document.createElement('ul'); Object.assign(list.style,{margin:'0 0 22px',paddingLeft:'20px',color:'#e8ecfa',lineHeight:'1.65'});
    (Array.isArray(manifest.notes)?manifest.notes:[]).forEach(note=>{const li=document.createElement('li');li.textContent=String(note);li.style.marginBottom='9px';list.appendChild(li);});
    const button=document.createElement('button'); button.type='button';button.textContent='WEITER ZUM SPIEL';
    Object.assign(button.style,{width:'100%',minHeight:'48px',border:'0',borderRadius:'14px',background:'linear-gradient(135deg,#735cff,#a24dff)',color:'#fff',font:'900 13px system-ui',cursor:'pointer'});
    button.addEventListener('click',()=>{try{localStorage.setItem(SEEN_KEY,manifest.version);}catch{}overlay.remove();});
    card.append(eyebrow,title,subtitle,list,button);overlay.appendChild(card);document.body.appendChild(overlay);button.focus();
  }

  function makeButton(latest) {
    if (document.getElementById('dsUpdateButton')) return;
    const button=document.createElement('button');button.id='dsUpdateButton';button.type='button';button.textContent='UPDATE '+latest.version;
    Object.assign(button.style,{position:'fixed',right:'14px',top:'14px',zIndex:'900',minHeight:'42px',padding:'0 14px',border:'0',borderRadius:'12px',background:'linear-gradient(135deg,#735cff,#a24dff)',color:'#fff',font:'800 12px system-ui',cursor:'pointer',touchAction:'manipulation',boxShadow:'0 8px 25px rgba(0,0,0,.25)'});
    button.onclick=async()=>{
      button.disabled=true;button.textContent='UPDATE LÄDT…';
      const android=/Android|Capacitor/i.test(navigator.userAgent)||Boolean(window.Capacitor);
      const url=android?(latest.downloads?.android||ANDROID):(latest.downloads?.windows||WINDOWS);
      try{
        if(android&&window.Capacitor?.registerPlugin){const updater=window.Capacitor.registerPlugin('DontStopUpdater');if(updater?.downloadAndInstall){await updater.downloadAndInstall({url,fileName:'DONT-STOP.apk'});return;}}
        if(!android&&window.DontStopElectronUpdater?.downloadAndInstall){await window.DontStopElectronUpdater.downloadAndInstall(url);return;}
        const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';document.body.appendChild(link);link.click();link.remove();
        button.disabled=false;button.textContent='UPDATE ERNEUT VERSUCHEN';
      }catch(error){console.error("DON'T STOP update failed",error);button.disabled=false;button.textContent='UPDATE ERNEUT VERSUCHEN';}
    };
    document.body.appendChild(button);
  }

  async function check() {
    if (!isNative()) return;
    try {const latest=await getManifest();const difference=compareVersion(latest.version,localBuild().version);if(difference>0)makeButton(latest);else if(difference===0)showWhatsNew(latest);}
    catch(error){console.debug('Update check skipped:',error);}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(check,1200),{once:true});
  else setTimeout(check,1200);
})();
