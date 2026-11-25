/* Ana Katana: phone layout, touch pad, pause menu, settings, haptics */
(function(){
'use strict';
const NR=window.NR=window.NR||{};
const $=id=>document.getElementById(id);
const root=document.documentElement;
NR.input=NR.input||{pressed:new Set(),held:new Set(),stick:{x:0,y:0},mode:'keys'};
const IN=NR.input;

/* ---------- settings ---------- */
const DEF={size:1,side:'right',vibe:true,fx:'auto',taunts:true,music:true};
const S=Object.assign({},DEF);
try{ Object.assign(S,JSON.parse(localStorage.getItem('neon-ronin-mobile')||'{}')); }catch(e){}
NR.settings=S;
function save(){ try{ localStorage.setItem('neon-ronin-mobile',JSON.stringify(S)); }catch(e){} }

/* ---------- phone detection (add #mobile to the link to force it on a computer) ---------- */
const coarse=(window.matchMedia&&matchMedia('(pointer:coarse)').matches)||(navigator.maxTouchPoints>0&&'ontouchstart' in window);
NR.mobile=coarse||location.hash==='#mobile';
if(NR.mobile) root.classList.add('mobile');

/* ---------- pause reasons: drawer, menu, rotate ---------- */
const reasons=new Set();
NR.setPause=function(r,on){ if(on) reasons.add(r); else reasons.delete(r); NR.paused=reasons.size>0; root.classList.toggle('paused',NR.paused); };
NR.paused=false;

/* ---------- haptics ---------- */
NR.buzz=function(p){ if(!NR.mobile||!S.vibe||!navigator.vibrate) return; try{ navigator.vibrate(p); }catch(e){} };

/* ---------- toast ---------- */
let toastT=0;
NR.toast=function(msg){ const el=$('toast'); if(!el) return; el.textContent=msg; el.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>{ el.hidden=true; },2600); };

/* ---------- banner: mission complete and unlock announcements, one at a time ---------- */
const bq=[]; let bOn=false, bT=0, bCur=null;
function nextBanner(){ const el=$('banner'); if(!el) return; const it=bq.shift(); bCur=it||null; if(!it){ el.hidden=true; bOn=false; return; } bOn=true;
  $('bnTitle').textContent=it[0]; $('bnText').textContent=it[1]; el.hidden=false; el.style.animation='none'; void el.offsetWidth; el.style.animation=''; clearTimeout(bT); bT=setTimeout(nextBanner,2300); }
/* a new run drops the previous run's 'mission complete' banners (unlock news stays) */
NR.dropBanners=title=>{ for(let i=bq.length-1;i>=0;i--) if(bq[i][0]===title) bq.splice(i,1); if(bCur&&bCur[0]===title){ clearTimeout(bT); nextBanner(); } };
NR.banner=function(t,x){ if(bq.length>=5) bq.splice(0,bq.length-4); bq.push([t,x]); if(!bOn) nextBanner(); };

/* ---------- touch pad ---------- */
const pad=document.createElement('div'); pad.id='pad';
pad.innerHTML=
  '<div id="stickZone"></div>'+
  '<div id="stickBase"><i id="stickKnob"></i></div>'+
  '<button class="pb" id="bSlash" data-act="slash" type="button" aria-label="Slash"><span>CUT</span><b id="bFirePips"></b></button>'+
  '<button class="pb" id="bDash" data-act="dash" type="button" aria-label="Dash"><span>DASH</span></button>'+
  '<button class="pb" id="bGun" data-act="gun" type="button" aria-label="Shoot"><span>GUN</span><b id="bGunPips"><i class="on"></i><i class="on"></i><i class="on"></i></b></button>'+
  '<button class="pb" id="bSp" data-act="sp" type="button" aria-label="Special"><span>SP</span></button>';
document.body.appendChild(pad);
pad.addEventListener('contextmenu',e=>e.preventDefault());
/* button labels follow the hero: Ana CUT / GUN / DASH, Jin FIRE / BLADE / ROLL */
NR.setHeroButtons=function(h){ if(!h||!h.buttons) return; const B=h.buttons, names={slash:'Main attack',gun:'Second weapon',dash:h.id==='jin'?'Roll':'Dash',sp:'Special'};
  for(const [id,k] of [['bSlash','slash'],['bGun','gun'],['bDash','dash'],['bSp','sp']]){ const b=$(id); if(!b) continue; b.querySelector('span').textContent=B[k]; b.setAttribute('aria-label',names[k]+': '+B[k].toLowerCase()); } };

const zone=$('stickZone'), base=$('stickBase'), knob=$('stickKnob');
let sid=null, ox=0, oy=0;
function stickRest(){ sid=null; base.classList.remove('live'); base.style.left=''; base.style.top=''; knob.style.transform=''; IN.stick.x=0; IN.stick.y=0; }
zone.addEventListener('pointerdown',e=>{
  e.preventDefault(); if(sid!==null) return;
  sid=e.pointerId; try{ zone.setPointerCapture(sid); }catch(_){}
  ox=e.clientX; oy=e.clientY; base.classList.add('live'); base.style.left=ox+'px'; base.style.top=oy+'px'; IN.mode='touch';
});
zone.addEventListener('pointermove',e=>{
  if(e.pointerId!==sid) return;
  const r=base.offsetWidth/2; let dx=e.clientX-ox, dy=e.clientY-oy, m=Math.hypot(dx,dy);
  if(m>r){ const k=(m-r)/m; ox+=dx*k; oy+=dy*k; base.style.left=ox+'px'; base.style.top=oy+'px'; dx=e.clientX-ox; dy=e.clientY-oy; m=Math.hypot(dx,dy); }
  const dz=r*.18, t=m<dz?0:Math.min(1,(m-dz)/(r-dz));
  IN.stick.x=m?dx/m*t:0; IN.stick.y=m?dy/m*t:0; knob.style.transform=`translate(${dx}px,${dy}px)`;
});
const endStick=e=>{ if(e.pointerId===sid) stickRest(); };
zone.addEventListener('pointerup',endStick); zone.addEventListener('pointercancel',endStick); zone.addEventListener('lostpointercapture',endStick);

pad.querySelectorAll('.pb').forEach(b=>{
  const act=b.dataset.act;
  b.addEventListener('pointerdown',e=>{ e.preventDefault(); try{ b.setPointerCapture(e.pointerId); }catch(_){} IN.pressed.add('t_'+act); IN.held.add(act); IN.mode='touch'; b.classList.add('down'); NR.buzz(8); });
  const up=()=>{ IN.held.delete(act); b.classList.remove('down'); };
  b.addEventListener('pointerup',up); b.addEventListener('pointercancel',up); b.addEventListener('lostpointercapture',up);
});

/* ---------- settings (pause menu and the settings screen share these controls) ---------- */
const menu=$('pauseMenu');
function syncMenu(){
  document.querySelectorAll('[data-set]').forEach(b=>{ const [k,v]=b.dataset.set.split(':'); b.setAttribute('aria-pressed',String(String(S[k])===v)); });
  const on=!NR.game||NR.game.soundOn();
  document.querySelectorAll('.sndbtn').forEach(b=>{ b.textContent=on?'Sound on':'Sound off'; b.setAttribute('aria-pressed',String(on)); });
  root.style.setProperty('--sz',S.size); root.classList.toggle('lefty',S.side==='left');
}
NR.syncSettings=syncMenu;
function openPause(){ if(!NR.game||NR.game.state()!=='play') return; menu.hidden=false; if(NR.hideIntro) NR.hideIntro(); $('mSkip').hidden=!NR.game.dojoActive(); NR.setPause('menu',true); IN.held.clear(); stickRest(); syncMenu(); if(NR.fillMissions) NR.fillMissions($('pMissions'),false); const ph=$('pHaz'), hz=NR.hazardText&&NR.hazardText(); if(ph){ ph.hidden=!hz; ph.innerHTML=''; if(hz){ const b=document.createElement('b'); b.textContent=(NR.game.mapName&&NR.game.mapName())||''; ph.appendChild(b); ph.appendChild(document.createTextNode(hz)); } } const r=$('mResume'); if(r) r.focus(); }
function closePause(){ menu.hidden=true; NR.setPause('menu',false); }
NR.openPause=openPause;
$('btnPause').addEventListener('click',openPause);
$('mResume').addEventListener('click',closePause);
$('mRestart').addEventListener('click',()=>{ closePause(); NR.game.start(); });
$('mSkip').addEventListener('click',()=>{ closePause(); NR.game.dojoSkip(); });
$('mMenu').addEventListener('click',()=>{ closePause(); NR.game.toTitle(); });
document.querySelectorAll('.sndbtn').forEach(b=>b.addEventListener('click',()=>{ NR.game.toggleSound(); syncMenu(); }));
document.querySelectorAll('[data-set]').forEach(b=>b.addEventListener('click',()=>{
  const [k,v]=b.dataset.set.split(':'); S[k]=v==='true'?true:v==='false'?false:isNaN(+v)?v:+v; save(); syncMenu();
  if(k==='fx'&&NR.game) NR.game.applyFx();
  if(k==='vibe'&&S.vibe) NR.buzz(30);
}));
const canFull=!!(document.fullscreenEnabled&&root.requestFullscreen);
document.querySelectorAll('.fsbtn').forEach(fsBtn=>{
  const standalone=navigator.standalone||(window.matchMedia&&(matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches));
  if(!canFull||!NR.mobile||standalone) fsBtn.hidden=true;
  fsBtn.addEventListener('click',()=>{
    if(document.fullscreenElement){ document.exitFullscreen().catch(()=>{}); return; }
    root.requestFullscreen({navigationUI:'hide'}).then(()=>{ try{ screen.orientation.lock('landscape').catch(()=>{}); }catch(e){} })
      .catch(()=>NR.toast('Full screen is not available here'));
  });
});
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase(); if(k!=='escape'&&k!=='p') return;
  const dr=$('drawer'); if(dr&&dr.classList.contains('open')) return;
  if(!menu.hidden){ e.preventDefault(); closePause(); } else if(NR.game&&NR.game.state()==='play'){ e.preventDefault(); openPause(); }
},true);
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&NR.game&&NR.game.state()==='play') openPause(); });

/* ---------- turn-your-phone screen ---------- */
function orient(){ const portrait=NR.mobile&&innerHeight>innerWidth*1.05; root.classList.toggle('portrait',portrait); NR.setPause('rotate',portrait); }
addEventListener('resize',orient); orient();

syncMenu();
})();
