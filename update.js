(() => {
  'use strict';
  const MANIFEST = 'https://raw.githubusercontent.com/stikerpo-spec/DONT-STOP/main/update-manifest.json';
  const WINDOWS = 'https://github.com/stikerpo-spec/DONT-STOP/releases/download/windows-latest/DONT-STOP-Setup.exe';
  const ANDROID = 'https://github.com/stikerpo-spec/DONT-STOP/releases/download/android-latest/DONT-STOP.apk';
  const SEEN_KEY = 'dontStop:lastWhatsNewVersion';

  const isNative = () => !location.hostname.endsWith('.github.io') &&
    (location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1' || /Capacitor/i.test(navigator.userAgent) || Boolean(window.Capacitor));
  const isAndroidNative = () => /Android|Capacitor/i.test(navigator.userAgent) || Boolean(window.Capacitor);
  const semver = value => String(value || '0.0.0').split('.').map(x => Math.max(0, Number.parseInt(x, 10) || 0));
  const compareVersion = (a, b) => {
    const x = semver(a), y = semver(b);
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  };
  const localBuild = () => ({ version: String((window.DontStopBuild || {}).version || '0.0.0'), channel: String((window.DontStopBuild || {}).channel || 'production') });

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

    const language = window.DontStopI18n?.language || String(document.documentElement.lang || 'en').slice(0,2);
    const sourceCategories = Array.isArray(manifest.categories) && manifest.categories.length
      ? manifest.categories
      : [{title:'ÄNDERUNGEN',summary:'Fehlerbehebungen und Verbesserungen.',details:Array.isArray(manifest.notes)?manifest.notes:[]}];
    const categories = sourceCategories.map(category => {
      const localized = category.localized && (category.localized[language] || category.localized.en);
      return localized ? { ...category, ...localized } : category;
    });

    const overlay=document.createElement('div');
    overlay.id='dsWhatsNewOverlay';
    overlay.setAttribute('role','presentation');
    Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'10000',display:'grid',placeItems:'center',padding:'18px',background:'rgba(2,5,14,.84)',backdropFilter:'blur(14px)'});

    const card=document.createElement('section');
    card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','dsWhatsNewTitle');
    Object.assign(card.style,{width:'min(480px,100%)',maxHeight:'min(84vh,680px)',overflowY:'auto',padding:'22px',borderRadius:'24px',border:'1px solid rgba(135,201,255,.2)',background:'radial-gradient(ellipse at 50% 0%,rgba(90,116,255,.2),transparent 55%),linear-gradient(155deg,#14233e,#080f1d)',color:'#f4f8ff',boxShadow:'0 30px 100px rgba(0,0,0,.62)',fontFamily:'Inter,system-ui,sans-serif'});

    const eyebrow=document.createElement('div');
    eyebrow.textContent='UPDATE INSTALLIERT';
    Object.assign(eyebrow.style,{display:'inline-flex',padding:'6px 10px',borderRadius:'999px',background:'rgba(80,201,232,.1)',border:'1px solid rgba(80,201,232,.24)',color:'#8de6f4',fontSize:'9px',fontWeight:'950',letterSpacing:'.16em'});

    const title=document.createElement('h2');
    title.id='dsWhatsNewTitle';title.textContent='WAS IST NEU?';
    Object.assign(title.style,{margin:'14px 0 5px',fontSize:'27px',letterSpacing:'-.05em'});

    const subtitle=document.createElement('p');
    subtitle.textContent='DON’T STOP Version '+manifest.version+' ist bereit.';
    Object.assign(subtitle.style,{margin:'0 0 17px',color:'#9fb3cd',fontSize:'12px',lineHeight:'1.5'});

    const categoryList=document.createElement('div');
    Object.assign(categoryList.style,{display:'grid',gap:'9px',marginBottom:'18px'});

    categories.forEach((category,index)=>{
      const details=document.createElement('details');
      if(category.localized)details.setAttribute('data-i18n-skip','');
      Object.assign(details.style,{border:'1px solid rgba(148,198,245,.14)',borderRadius:'14px',background:'rgba(5,14,28,.48)',overflow:'hidden'});
      const summary=document.createElement('summary');
      Object.assign(summary.style,{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'12px',padding:'13px 14px',cursor:'pointer',listStyle:'none',fontSize:'11px',fontWeight:'950',letterSpacing:'.08em'});
      const label=document.createElement('span');
      label.textContent=String(category.title||'UPDATE');
      const more=document.createElement('span');
      more.textContent='MEHR INFOS  +';
      Object.assign(more.style,{color:'#82dff0',fontSize:'9px',whiteSpace:'nowrap'});
      summary.append(label,more);
      summary.addEventListener('click',()=>{window.setTimeout(()=>{more.textContent=details.open?'WENIGER INFOS  −':'MEHR INFOS  +';},0);});
      const summaryText=document.createElement('p');
      summaryText.textContent=String(category.summary||'Weitere Informationen zu diesem Update.');
      Object.assign(summaryText.style,{margin:'0',padding:'0 14px 11px',color:'#9db1cb',fontSize:'10px',lineHeight:'1.5'});
      const detailsBody=document.createElement('div');
      Object.assign(detailsBody.style,{padding:'0 14px 13px',borderTop:'1px solid rgba(148,198,245,.1)'});
      const items=Array.isArray(category.details)?category.details:[];
      if(items.length){
        const list=document.createElement('ul');
        Object.assign(list.style,{margin:'10px 0 0',paddingLeft:'17px',color:'#dbe7f6',fontSize:'11px',lineHeight:'1.65'});
        items.forEach(item=>{const li=document.createElement('li');li.textContent=String(item);li.style.marginBottom='6px';list.appendChild(li);});
        detailsBody.appendChild(list);
      }
      details.append(summary,summaryText,detailsBody);
      categoryList.appendChild(details);
    });

    const button=document.createElement('button');
    button.type='button';button.textContent='ALLES KLAR · WEITER';
    Object.assign(button.style,{width:'100%',minHeight:'48px',border:'0',borderRadius:'13px',background:'linear-gradient(110deg,#277fdf,#7d63f6)',color:'#fff',font:'950 11px system-ui',letterSpacing:'.08em',cursor:'pointer',boxShadow:'0 9px 24px rgba(60,117,255,.2)'});
    button.addEventListener('click',()=>{try{localStorage.setItem(SEEN_KEY,manifest.version);}catch{}overlay.remove();});
    card.append(eyebrow,title,subtitle,categoryList,button);
    overlay.appendChild(card);document.body.appendChild(overlay);button.focus();
  }
  function createUpdateScreen(version) {
    document.getElementById('dsUpdateScreen')?.remove();
    if(!document.getElementById('dsUpdateScreenStyles')){
      const style=document.createElement('style');
      style.id='dsUpdateScreenStyles';
      style.textContent=`
        #dsUpdateScreen{position:fixed;inset:0;z-index:20000;display:grid;place-items:center;overflow:auto;padding:22px;background:radial-gradient(ellipse at 18% 10%,rgba(55,151,226,.2),transparent 42%),radial-gradient(ellipse at 88% 20%,rgba(124,83,245,.22),transparent 42%),linear-gradient(145deg,#050b16,#071426 58%,#070a18);color:#f4f8ff;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
        #dsUpdateScreen *{box-sizing:border-box}
        #dsUpdateScreen .ds-update-card{width:min(560px,100%);padding:clamp(24px,5vw,42px);border:1px solid rgba(133,204,255,.2);border-radius:27px;background:linear-gradient(155deg,rgba(17,35,60,.96),rgba(7,15,29,.97));box-shadow:0 35px 100px rgba(0,0,0,.52),0 0 70px rgba(52,151,255,.08);text-align:center}
        #dsUpdateScreen .ds-update-logo{display:inline-flex;align-items:center;justify-content:center;width:66px;height:66px;margin-bottom:17px;border-radius:20px;background:linear-gradient(135deg,#237cda,#7763ef);box-shadow:0 12px 30px rgba(54,130,245,.3);font-size:30px;font-weight:1000}
        #dsUpdateScreen .ds-update-eyebrow{color:#7ee5f5;font-size:10px;font-weight:950;letter-spacing:.2em}
        #dsUpdateScreen h1{margin:12px 0 7px;font-size:clamp(27px,6vw,36px);letter-spacing:-.06em}
        #dsUpdateScreen .ds-update-version{margin:0;color:#91a9c6;font-size:11px}
        #dsUpdateScreen .ds-update-spinner{width:24px;height:24px;margin:27px auto 15px;border:3px solid rgba(137,197,255,.18);border-top-color:#6ce4f2;border-radius:50%;animation:dsUpdateSpin .8s linear infinite}
        #dsUpdateScreen .ds-update-spinner[hidden]{display:none}
        #dsUpdateScreen .ds-update-status{margin:6px 0;color:#eaf5ff;font-size:14px;font-weight:900}
        #dsUpdateScreen .ds-update-detail{min-height:33px;margin:5px 0 20px;color:#9eb3ce;font-size:11px;line-height:1.55}
        #dsUpdateScreen .ds-update-progress-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 9px;color:#9fb6d3;font-size:10px;font-weight:850;letter-spacing:.08em}
        #dsUpdateScreen .ds-update-percent{color:#f4f8ff;font-size:13px;font-variant-numeric:tabular-nums}
        #dsUpdateScreen .ds-update-track{position:relative;height:13px;overflow:hidden;border:1px solid rgba(129,191,255,.2);border-radius:99px;background:rgba(2,8,18,.76);box-shadow:inset 0 2px 6px rgba(0,0,0,.35)}
        #dsUpdateScreen .ds-update-fill{width:0;height:100%;border-radius:99px;background:linear-gradient(90deg,#2c8cf4,#42d8e9 62%,#8d70ff);box-shadow:0 0 18px rgba(75,197,255,.45);transition:width .18s ease}
        #dsUpdateScreen .ds-update-track.indeterminate .ds-update-fill{width:36%!important;animation:dsUpdateIndeterminate 1.15s ease-in-out infinite}
        #dsUpdateScreen .ds-update-foot{margin:22px 0 0;color:#6f86a3;font-size:9px;line-height:1.5}
        #dsUpdateScreen .ds-update-error{margin-top:20px;padding:13px;border:1px solid rgba(255,111,135,.24);border-radius:14px;background:rgba(137,30,57,.13);color:#ffb1bf;font-size:11px;line-height:1.5}
        #dsUpdateScreen .ds-update-retry{width:100%;min-height:46px;margin-top:12px;border:0;border-radius:12px;background:linear-gradient(110deg,#277fdf,#7d63f6);color:#fff;font:900 11px system-ui;cursor:pointer}
        @keyframes dsUpdateSpin{to{transform:rotate(360deg)}}
        @keyframes dsUpdateIndeterminate{0%{transform:translateX(-110%)}100%{transform:translateX(310%)}}
        @media(prefers-reduced-motion:reduce){#dsUpdateScreen .ds-update-spinner,#dsUpdateScreen .ds-update-track.indeterminate .ds-update-fill{animation:none}}
      `;
      document.head.appendChild(style);
    }
    const overlay=document.createElement('div');
    overlay.id='dsUpdateScreen';
    overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-labelledby','dsUpdateHeading');
    overlay.innerHTML=`
      <section class="ds-update-card">
        <div class="ds-update-logo">DS</div>
        <div class="ds-update-eyebrow">DON’T STOP · LIVE UPDATE</div>
        <h1 id="dsUpdateHeading">UPDATE WIRD INSTALLIERT</h1>
        <p class="ds-update-version">Neue Version ${String(version).replace(/[&<>"']/g,'')}</p>
        <div class="ds-update-spinner" id="dsUpdateSpinner"></div>
        <div class="ds-update-status" id="dsUpdateStatus">Update wird vorbereitet …</div>
        <p class="ds-update-detail" id="dsUpdateDetail">Bitte schließe das Spiel nicht.</p>
        <div class="ds-update-progress-row"><span id="dsUpdateStage">DOWNLOAD</span><strong class="ds-update-percent" id="dsUpdatePercent">0 %</strong></div>
        <div class="ds-update-track" id="dsUpdateTrack" role="progressbar" aria-label="Update-Fortschritt" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="ds-update-fill" id="dsUpdateFill"></div></div>
        <div id="dsUpdateError" hidden></div>
        <p class="ds-update-foot" id="dsUpdateFoot">Dein Spielstand bleibt erhalten · Bitte warte, bis der Balken voll ist.</p>
      </section>`;
    document.body.appendChild(overlay);
    const get=id=>overlay.querySelector('#'+id);
    const setProgress=(percent,status,detail,stage='DOWNLOAD')=>{
      const track=get('dsUpdateTrack'),fill=get('dsUpdateFill'),label=get('dsUpdatePercent');
      get('dsUpdateStatus').textContent=status||'Update wird geladen …';
      get('dsUpdateDetail').textContent=detail||'Bitte schließe das Spiel nicht.';
      get('dsUpdateStage').textContent=stage;
      if(percent===null||percent===undefined||!Number.isFinite(Number(percent))){
        track.classList.add('indeterminate');track.removeAttribute('aria-valuenow');label.textContent='…';
      }else{
        const safe=Math.max(0,Math.min(100,Math.round(Number(percent))));
        track.classList.remove('indeterminate');fill.style.width=safe+'%';track.setAttribute('aria-valuenow',String(safe));label.textContent=safe+' %';
      }
    };
    const showError=(message,retry)=>{
      get('dsUpdateSpinner').hidden=true;
      get('dsUpdateStatus').textContent='UPDATE FEHLGESCHLAGEN';
      get('dsUpdateDetail').textContent='Das Spiel wurde nicht aktualisiert. Prüfe deine Verbindung und versuche es erneut.';
      get('dsUpdateStage').textContent='FEHLER';
      const error=get('dsUpdateError');error.hidden=false;error.className='ds-update-error';error.textContent=String(message||'Unbekannter Fehler');
      const button=document.createElement('button');button.type='button';button.className='ds-update-retry';button.textContent='UPDATE ERNEUT VERSUCHEN';button.addEventListener('click',retry);
      error.appendChild(button);
      get('dsUpdateFoot').textContent='Dein bisheriger Spielstand bleibt erhalten.';
    };
    return {overlay,setProgress,showError};
  }
  const formatBytes=value=>{
    const bytes=Math.max(0,Number(value)||0);
    if(bytes<1024)return bytes+' B';
    if(bytes<1024*1024)return (bytes/1024).toFixed(0)+' KB';
    return (bytes/(1024*1024)).toFixed(1)+' MB';
  };

  function makeButton(latest) {
    if (document.getElementById('dsUpdateButton')) return;
    const button=document.createElement('button');button.id='dsUpdateButton';button.type='button';button.textContent='UPDATE '+latest.version;
    Object.assign(button.style,{position:'fixed',right:'14px',top:'14px',zIndex:'900',minHeight:'42px',padding:'0 14px',border:'0',borderRadius:'12px',background:'linear-gradient(135deg,#735cff,#a24dff)',color:'#fff',font:'800 12px system-ui',cursor:'pointer',touchAction:'manipulation',boxShadow:'0 8px 25px rgba(0,0,0,.25)'});
    button.onclick=async()=>{
      button.disabled=true;button.textContent='UPDATE LÄDT…';
      const android=/Android|Capacitor/i.test(navigator.userAgent)||Boolean(window.Capacitor);
      const url=android?(latest.downloads?.android||ANDROID):(latest.downloads?.windows||WINDOWS);
      const screen=createUpdateScreen(latest.version);
      const showError=error=>{
        screen.showError(error?.message||String(error),()=>{
          screen.overlay.remove();
          button.disabled=false;button.textContent='UPDATE '+latest.version;
          button.click();
        });
      };
      try{
        if(android&&window.Capacitor?.registerPlugin){
          const updater=window.Capacitor.registerPlugin('DontStopUpdater');
          if(updater?.downloadAndInstall){
            let progressHandle=null;
            if(updater.addListener){
              progressHandle=await updater.addListener('downloadProgress',progress=>{
                const percent=Number.isFinite(Number(progress?.percent))?Number(progress.percent):null;
                const detail=progress?.total>0
                  ? formatBytes(progress.received)+' von '+formatBytes(progress.total)+' geladen'
                  : 'Update-Datei wird heruntergeladen …';
                screen.setProgress(percent,'UPDATE WIRD GELADEN',detail,'DOWNLOAD');
              });
            }
            screen.setProgress(0,'UPDATE WIRD GELADEN','Die neue Android-Version wird heruntergeladen …','DOWNLOAD');
            await updater.downloadAndInstall({url,fileName:'DONT-STOP.apk',sha256:latest.downloads?.androidSha256||''});
            if(progressHandle?.remove)await progressHandle.remove();
            screen.setProgress(100,'DOWNLOAD ABGESCHLOSSEN','Android öffnet jetzt den System-Installer. Bitte bestätige dort die Installation.','INSTALLATION');
            const foot=screen.overlay.querySelector('#dsUpdateFoot');
            if(foot)foot.textContent='Nach der Installation kannst du DON’T STOP über „Öffnen“ starten.';
            return;
          }
        }
        if(!android&&window.DontStopElectronUpdater?.downloadAndInstall){
          const removeProgress=window.DontStopElectronUpdater.onProgress?.(progress=>{
            if(progress?.stage==='installing'){
              screen.setProgress(100,'INSTALLATION WIRD GESTARTET','Die neue Version wird eingerichtet. DON’T STOP startet danach automatisch neu.','INSTALLATION');
              const spinner=screen.overlay.querySelector('#dsUpdateSpinner');if(spinner)spinner.hidden=false;
            }else{
              const percent=Number.isFinite(Number(progress?.percent))?Number(progress.percent):null;
              const detail=progress?.total>0
                ? formatBytes(progress.received)+' von '+formatBytes(progress.total)+' geladen'
                : 'Update-Datei wird heruntergeladen …';
              screen.setProgress(percent,'UPDATE WIRD GELADEN',detail,'DOWNLOAD');
            }
          });
          screen.setProgress(0,'UPDATE WIRD GELADEN','Die neue Windows-Version wird heruntergeladen …','DOWNLOAD');
          await window.DontStopElectronUpdater.downloadAndInstall(url,latest.downloads?.windowsSha256||'');
          removeProgress?.();
          return;
        }
        screen.setProgress(null,'UPDATE WIRD GEÖFFNET','Der Download wird im Browser gestartet.','DOWNLOAD');
        const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';document.body.appendChild(link);link.click();link.remove();
        screen.setProgress(100,'DOWNLOAD GEÖFFNET','Bitte installiere die heruntergeladene Version.','INSTALLATION');
        const foot=screen.overlay.querySelector('#dsUpdateFoot');
        if(foot)foot.textContent='Der automatische Neustart ist nur in der installierten App verfügbar.';
      }catch(error){
        console.error("DON'T STOP update failed",error);
        showError(error);
      }
    };
    document.body.appendChild(button);
  }

  async function check() {
    const build = localBuild();
    if (!isNative() || build.channel === 'preview') return;
    try {
      const latest = await getManifest();
      const downloads = latest.downloads || {};
      const validChecksum = value => /^[a-f0-9]{64}$/i.test(String(value || ''));
      if (isAndroidNative()) {
        if (latest.androidUpdateAvailable !== true
          || downloads.android !== ANDROID
          || !validChecksum(downloads.androidSha256)) return;
      } else {
        if (downloads.windows !== WINDOWS || !validChecksum(downloads.windowsSha256)) return;
      }
      const difference = compareVersion(latest.version, build.version);
      if (difference > 0) makeButton(latest);
      else if (difference === 0) showWhatsNew(latest);
    } catch (error) {
      console.debug('Update check skipped:', error);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(check,1200),{once:true});
  else setTimeout(check,1200);
})();
