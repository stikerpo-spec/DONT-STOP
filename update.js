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

    const categories = Array.isArray(manifest.categories) && manifest.categories.length
      ? manifest.categories
      : [{title:'ÄNDERUNGEN',summary:'Fehlerbehebungen und Verbesserungen.',details:Array.isArray(manifest.notes)?manifest.notes:[]}];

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
        if(!android&&window.DontStopElectronUpdater?.downloadAndInstall){button.textContent='INSTALLIERE · NEUSTART…';await window.DontStopElectronUpdater.downloadAndInstall(url);return;}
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
