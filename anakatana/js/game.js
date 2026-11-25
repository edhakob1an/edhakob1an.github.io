/* Ana Katana: game logic */
(function(){
'use strict';
const NR=window.NR, W=NR.W, H=NR.H, WALK=NR.WALK, FOOT=NR.FOOT;
const $=id=>document.getElementById(id);
const TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[(Math.random()*a.length)|0];
const angDiff=(a,b)=>{ let d=(a-b)%TAU; if(d>Math.PI) d-=TAU; else if(d<-Math.PI) d+=TAU; return Math.abs(d); };
const canvas=$('view');
const R=new NR.Renderer(canvas);
let MAP=null, SM=null, ETY={}; /* ETY: extra enemy types (enemies.js) */ /* SM: the stage module of the map on screen (movies.js) */ const SPR={grunts:[]}; let crowd=[], peds=[];
/* stageId: the level picked in level select (saved). mapId: the map on screen right now (daily, tower and dojo borrow maps). */
let stageId='sakura'; try{ stageId=localStorage.getItem('neon-ronin-stage')||'sakura'; }catch(e){}
let mapId=null;
function loadBest(){ try{ return +localStorage.getItem('neon-ronin-best-'+stageId)||0; }catch(e){ return 0; } }
let best=0;
NR.paused=false;

function fresh(){ return {state:'title',time:0,kills:0,combo:0,comboT:0,special:0,ammo:3,ammoT:0,p:null,enemies:[],bullets:[],parts:[],ghosts:[],slashes:[],dyn:[],rings:[],timers:[],shake:0,stop:0,flash:0,slow:0,spawnT:1,cheer:0,deadT:0,flip:false,train:null,trainT:6,ship:null,shipT:8,crate:null,crateT:9,bellCharge:1,bellAmp:0,bellPh:0,waves:[],corpses:[],traffic:null,trafficT:9,club:{phase:'on',t:15,strobe:0,nextStrobe:0},laser:null,laserT:10,mirrors:null,phT:11,phFlash:0,sweep:0,tea:{phase:'idle',t:12,t2:0,drum:0,beat:0},raid:null,raidT:10,ripples:[],stalks:null,canopy:[],tock:6,tubes:null,tubeT:10,doors:[0,0,0,0,0],rush:null,rushT:13,st:mkStats(),cuts:[],specialN:0,
  bubbles:[],tauntT:2,tracers:[],flashes:[],dieT:0,cine:null,spawned:0,goal:null,cleared:false,clearT:0,over:false,overT:0,timeLeft:null,dojo:null,arena:null,boss:null,bossSpawned:false,reload:0,introT:0,mod:{}}; }
/* per-run stats that missions read */
function mkStats(){ return {kills:0,maxCombo:0,cause:{},deflects:0,specialMax:0,shooterDeflectKills:0,shipKills:0,crateMax:0,crateSpawnKills:0,bellMax:0,iceKills:0,carMax:0,darkKills:0,lasersSurvived:0,mirrorsBroken:0,bounceKills:0,phantomsCut:0,silKills:0,balconyKills:0,mudKills:0,stalkMax:0,canopyKills:0,outageKills:0,pillarsBroken:0,floodMax:0,elevKills:0,ballMax:0,steamMax:0,stompMax:0,tankerMax:0,rigKills:0,bunkerKills:0,tideMax:0,wavesSurvived:0,inversions:0,invKills:0,invBulletMax:0,markKills:0,boltKills:0,rooMax:0,smokeKills:0,nvRuns:0,nvKills:0,ladderKills:0,cellKills:0,blindKills:0,carRunMax:0,liftKills:0,stoneMax:0,heads:0,headsKills:0,strangerKills:0,lockDodges:0,toxMax:0,greedKills:0,crashKills:0,drawKills:0,caseMax:0,goldKills:0}; }
function track(){ if(NR.missions&&G.state==='play'&&RUN.mode!=='dojo') NR.missions.check(mapId,G.st); }
/* RUN describes the current run: mode (stage, daily, tower, dojo), its twist, hero and plan. It survives restarts. */
let RUN={mode:'stage'};
const tw=k=>RUN.twist===k&&G.state!=='title';
/* current weapons: from the loadout screen, fixed for the daily, or the gunslinger's kit */
const DEF_BLADE={reach:27,cd:.22,cone:1.15,r:23}, DEF_GUN={shots:3,recharge:3.2,pellets:1,spread:0,life:1.2,speed:380};
let GEAR={blade:DEF_BLADE,gun:DEF_GUN}, HERO=null;
function blade(){ return GEAR.blade; }
function gun(){ return GEAR.gun; }
const isJin=()=>!!(G.p&&G.p.hero==='jin');
function setGear(){
  const L=NR.loadout?NR.loadout():{}, HS=NR.HEROES||{};
  const hid=RUN.hero||L.hero||'ana'; HERO=HS[hid]||HS.ana||{id:'ana'};
  let b=RUN.fixedGear?NR.GEAR.blade[0]:(L.blade||DEF_BLADE), g=RUN.fixedGear?NR.GEAR.gun[0]:(L.gun||DEF_GUN);
  if(HERO.id==='jin'){ b=HERO.blade; const P=HERO.pistols; g={shots:P.mag,recharge:P.reload,pellets:1,spread:P.spread,life:P.life,speed:P.speed,pistol:true,rate:P.rate}; }
  if(RUN.twist==='gun') g=Object.assign({},g,g.pistol?{recharge:g.recharge*.5}:{shots:Math.max(6,g.shots*2),recharge:.55});
  GEAR={blade:b,gun:g};
}
let G=fresh();

/* ---------- audio ---------- */
const AC={ctx:null,on:true,noise:null};
try{ AC.on=localStorage.getItem('neon-ronin-sound')!=='off'; }catch(e){}
function audio(){
  if(AC.ctx){ if(AC.ctx.state==='suspended') AC.ctx.resume().catch(()=>{}); return AC.ctx; }
  try{ const Ctor=window.AudioContext||window.webkitAudioContext; AC.ctx=new Ctor();
    const len=AC.ctx.sampleRate*.6, b=AC.ctx.createBuffer(1,len,AC.ctx.sampleRate), d=b.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=Math.random()*2-1; AC.noise=b; }catch(e){ AC.ctx=null; }
  return AC.ctx;
}
function env(g,t,peak,att,dec){ g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+att); g.gain.exponentialRampToValueAtTime(.0001,t+att+dec); }
function noise(t,type,f0,f1,dur,peak,q){
  const c=AC.ctx, n=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain();
  n.buffer=AC.noise; f.type=type; f.Q.value=q||1; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+dur);
  n.connect(f); f.connect(g); g.connect(c.destination); env(g,t,peak,.008,dur); n.start(t); n.stop(t+dur+.05);
}
function tone(t,type,f0,f1,dur,peak){
  const c=AC.ctx, o=c.createOscillator(), g=c.createGain();
  o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  o.connect(g); g.connect(c.destination); env(g,t,peak,.005,dur); o.start(t); o.stop(t+dur+.05);
}
function sfx(k){
  if(!AC.on||!AC.ctx||!AC.noise) return; const t=AC.ctx.currentTime;
  try{
    if(k==='slash') noise(t,'bandpass',3600,700,.13,.32,1.4);
    else if(k==='kill'){ tone(t,'sine',160,45,.18,.5); noise(t,'lowpass',2400,200,.12,.35); }
    else if(k==='gun'){ noise(t,'highpass',3000,800,.08,.35); tone(t,'square',700,90,.07,.12); }
    else if(k==='dash') noise(t,'bandpass',600,2600,.1,.15,.8);
    else if(k==='clang'){ tone(t,'triangle',1900,1700,.14,.22); tone(t,'triangle',2700,2500,.1,.12); }
    else if(k==='enemyshot'){ noise(t,'bandpass',1800,500,.1,.22); tone(t,'sawtooth',420,80,.08,.08); }
    else if(k==='death'){ tone(t,'sawtooth',240,38,.7,.28); noise(t,'lowpass',1600,120,.5,.35); }
    else if(k==='special'){ tone(t,'sine',90,700,.35,.35); noise(t,'bandpass',400,5000,.4,.3,.7); }
    else if(k==='hit') tone(t,'square',220,120,.06,.15);
    else if(k==='rumble'){ noise(t,'lowpass',380,120,2.6,.5,.6); tone(t,'sine',55,38,2.4,.25); }
    else if(k==='doors'){ noise(t,'highpass',2500,1200,.35,.12); }
    else if(k==='bell'){ tone(t,'sine',112,110,3.2,.55); tone(t,'sine',224,221,2.4,.22); tone(t,'sine',336,330,1.6,.12); tone(t,'triangle',560,550,.8,.08); noise(t,'lowpass',900,200,.15,.3); }
    else if(k==='wave'){ noise(t,'bandpass',1800,5200,.22,.18,2); }
    else if(k==='shotgun'){ noise(t,'lowpass',3500,300,.22,.55); tone(t,'square',160,50,.15,.2); }
    else if(k==='mission'){ tone(t,'sine',784,784,.16,.14); tone(t+.12,'sine',1047,1047,.16,.14); tone(t+.24,'sine',1568,1568,.4,.12); }
    else if(k==='crack'){ noise(t,'highpass',3000,800,.18,.35); tone(t,'square',220,120,.12,.08); }
    else if(k==='thud'){ tone(t,'sine',80,34,.4,.6); noise(t,'lowpass',900,120,.3,.4); noise(t+.05,'bandpass',2500,1200,.35,.12,.8); }
    else if(k==='tock'){ tone(t,'sine',520,380,.08,.25); tone(t+.01,'triangle',1040,700,.05,.08); }
    else if(k==='rustle'){ noise(t,'bandpass',4000,2500,.6,.12,.7); }
    else if(k==='bang'){ noise(t,'lowpass',1600,150,.25,.45); tone(t,'square',120,60,.1,.12); }
    else if(k==='buzz'){ tone(t,'sawtooth',120,118,.5,.05); noise(t,'highpass',5000,4000,.15,.12); }
    else if(k==='shout'){ for(let i=0;i<4;i++) noise(t+i*.18+Math.random()*.06,'bandpass',600+Math.random()*500,400,.16,.18,3); }
    else if(k==='raidhorn'){ tone(t,'sawtooth',98,92,1.3,.12); tone(t,'sawtooth',147,140,1.3,.07); noise(t,'lowpass',500,300,1.2,.08,.5); }
    else if(k==='bikes'){ tone(t,'sawtooth',62,150,1.6,.1); tone(t+.2,'sawtooth',70,170,1.5,.08); noise(t,'bandpass',260,900,1.6,.22,.8); }
    else if(k==='crash'){ noise(t,'lowpass',2400,90,.6,.55); tone(t,'sine',90,28,.5,.4); tone(t,'square',400,90,.2,.1); }
    else if(k==='taiko'){ tone(t,'sine',96,46,.5,.75); noise(t,'lowpass',320,70,.22,.35); }
    else if(k==='taikoHi'){ tone(t,'sine',170,92,.28,.55); noise(t,'bandpass',900,400,.12,.3,1.2); }
    else if(k==='drumroll'){ for(let i=0;i<12;i++) tone(t+i*.085,'sine',120,62,.1,.08+.32*(i/11)); }
    else if(k==='shatter'){ noise(t,'highpass',7000,2500,.28,.3); for(let i=0;i<5;i++) tone(t+i*.035,'triangle',2400+Math.random()*2600,1800+Math.random()*1800,.12,.06); }
    else if(k==='mirror'){ tone(t,'sine',880,1320,.7,.12); tone(t+.05,'sine',1320,1760,.6,.08); noise(t,'bandpass',3000,6000,.6,.1,4); }
    else if(k==='lockon'){ for(let i=0;i<3;i++) tone(t+i*.16,'square',1760,1760,.07,.06); }
    else if(k==='zap'){ tone(t,'sawtooth',900,120,.35,.16); noise(t,'highpass',4000,1500,.3,.22); tone(t,'square',60,50,.3,.12); }
    else if(k==='hum'){ tone(t,'sawtooth',110,118,2.4,.06); tone(t,'sine',220,236,2.4,.08); }
    else if(k==='kick'){ tone(t,'sine',150,42,.22,.7); }
    else if(k==='powerdown'){ tone(t,'sawtooth',220,30,.9,.18); tone(t,'sine',110,20,1.1,.4); noise(t,'lowpass',800,60,.6,.25); }
    else if(k==='strobe'){ noise(t,'highpass',6000,4000,.04,.25); }
    else if(k==='powerup'){ tone(t,'sine',40,160,.25,.35); noise(t,'highpass',3000,9000,.9,.25,.6); tone(t,'sine',150,42,.3,.8); }
    else if(k==='horn'){ for(const d of [0,.32]){ tone(t+d,'square',415,415,.22,.07); tone(t+d,'square',523,523,.22,.06); } }
    else if(k==='whoosh'){ noise(t,'bandpass',300,2600,.55,.4,.9); tone(t,'sawtooth',180,70,.5,.08); }
    else if(k==='siren'){ for(let i=0;i<4;i++){ tone(t+i*.4,'square',i%2?660:880,i%2?650:870,.36,.06); } }
    else if(k==='slam'){ tone(t,'sine',90,30,.6,.6); noise(t,'lowpass',1800,90,.5,.6,.7); tone(t,'square',140,60,.15,.15); }
    else if(k==='creak'){ tone(t,'sawtooth',170,110,.45,.06); noise(t,'bandpass',900,500,.3,.1,3); }
    else if(k==='splash'){ noise(t,'bandpass',1400,600,.28,.18,1.2); }
    else if(k==='engine'){ tone(t,'sawtooth',62,88,2.6,.07); noise(t,'bandpass',700,1100,2.6,.14,.9); }
    else if(k==='land'){ noise(t,'lowpass',900,120,.12,.3); tone(t,'sine',120,50,.12,.25); }
    else if(k==='thunder'){ noise(t,'lowpass',420,60,2.2,.55,.5); tone(t,'sine',48,28,1.8,.3); }
    else if(k==='chime'){ tone(t,'sine',988,980,.5,.16); tone(t+.32,'sine',784,780,.7,.16); }
    else if(k==='slowmo'){ tone(t,'sine',220,38,1.6,.22); noise(t,'lowpass',900,90,1.5,.22,.6); for(const d of [.45,1.05]){ tone(t+d,'sine',70,40,.22,.5); tone(t+d+.18,'sine',62,36,.2,.35); } }
    else if(k==='clear'){ tone(t,'sine',523,523,.2,.14); tone(t+.1,'sine',659,659,.2,.14); tone(t+.2,'sine',784,784,.25,.14); tone(t+.32,'sine',1047,1047,.7,.16); noise(t,'highpass',4000,9000,.8,.1,.6); }
    else if(k==='pistol'){ noise(t,'bandpass',2600,700,.07,.3,1.2); tone(t,'square',520,110,.05,.08); }
    else if(k==='reload'){ tone(t,'square',900,700,.04,.06); noise(t+.08,'highpass',3000,2000,.05,.1); }
    else if(k==='reloaded'){ tone(t,'square',1200,1150,.04,.08); tone(t+.07,'square',1600,1550,.05,.08); }
    else if(k==='deadeye'){ tone(t,'sine',1400,300,.5,.12); for(let i=0;i<3;i++) tone(t+.1+i*.09,'square',2093,2093,.05,.05); noise(t,'lowpass',600,80,.6,.2); }
    else if(k==='ding'){ tone(t,'sine',1319,1319,.9,.16); tone(t+.02,'sine',2637,2637,.5,.05); }
    else if(k==='holo'){ noise(t,'highpass',5000,2000,.2,.18); tone(t,'square',1600,200,.18,.06); }
    else if(k==='roll'){ noise(t,'bandpass',500,1600,.18,.18,.8); }
    else if(k==='crumble'){ noise(t,'lowpass',1400,90,.75,.5,.7); tone(t,'sine',70,28,.6,.45); for(let i=0;i<5;i++) noise(t+.05+i*.07,'bandpass',2400+Math.random()*1500,900,.06,.12,2); }
    else if(k==='rebuild'){ for(let i=0;i<8;i++) tone(t+i*.05,'square',300+i*140,320+i*140,.04,.035); noise(t,'highpass',5000,9000,.5,.06,.7); }
    else if(k==='glitch'){ for(let i=0;i<5;i++) tone(t+i*.03,'square',800+Math.random()*2400,200+Math.random()*600,.03,.04); noise(t,'highpass',6000,3000,.15,.08); }
    else if(k==='dart'){ noise(t,'highpass',6500,2500,.12,.2); tone(t,'triangle',2200,900,.08,.05); }
    else if(k==='click'){ tone(t,'square',2600,2400,.02,.08); noise(t,'highpass',5000,3000,.03,.14); tone(t+.09,'square',2000,1900,.02,.06); }
    else if(k==='boil'){ noise(t,'lowpass',320,160,1.6,.3,.6); tone(t,'sawtooth',55,48,1.5,.08); for(let i=0;i<8;i++) tone(t+.2+i*.14+Math.random()*.05,'sine',160+Math.random()*160,420+Math.random()*300,.05,.06); }
    else if(k==='bubble'){ for(let i=0;i<9;i++) tone(t+i*.11+Math.random()*.04,'sine',220+Math.random()*180,600+Math.random()*300,.05,.07); }
    else if(k==='steam'){ noise(t,'highpass',1800,5200,1.3,.42,.5); noise(t,'bandpass',900,500,1.3,.2,.8); }
    else if(k==='roar'){ tone(t,'sawtooth',96,52,2.2,.2); tone(t+.05,'sawtooth',142,78,2.1,.12); tone(t,'square',48,40,2.2,.09); noise(t,'lowpass',700,140,2.3,.42,.6); }
    else if(k==='stomp'){ tone(t,'sine',64,22,1.1,.9); noise(t,'lowpass',1000,50,.9,.7,.6); tone(t,'square',90,40,.3,.18); }
    else if(k==='charge'){ tone(t,'sawtooth',180,1400,1.7,.06); tone(t,'sine',90,700,1.7,.12); noise(t,'bandpass',400,4000,1.7,.1,1.5); }
    else if(k==='beam'){ noise(t,'bandpass',1400,500,1.7,.42,.7); tone(t,'sawtooth',120,96,1.7,.11); tone(t,'sine',58,50,1.7,.3); }
    else if(k==='clack'){ noise(t,'highpass',4200,2600,.035,.2); tone(t,'square',1500,1200,.02,.04); }
    else if(k==='flood'){ noise(t,'lowpass',1100,240,2.2,.55,.6); tone(t,'sine',52,36,2,.35); noise(t+.2,'bandpass',600,300,1.6,.2,.9); }
    else if(k==='bell2'){ tone(t,'sine',1568,1568,1.2,.1); tone(t,'sine',2093,2093,.8,.05); }
    else if(k==='coin'){ for(let i=0;i<6;i++) tone(t+i*.07,'triangle',2800+i*40,2700+i*40,.06,.07*(1-i/7)); tone(t,'sine',4200,4100,.6,.04); }
    else if(k==='coinland'){ tone(t,'triangle',3100,3000,.5,.12); tone(t+.12,'triangle',3300,3200,.35,.08); tone(t+.2,'triangle',3000,2950,.6,.06); }
    else if(k==='cash'){ tone(t,'square',1760,1760,.05,.08); tone(t+.06,'square',2637,2637,.25,.07); noise(t,'highpass',6000,4000,.25,.12); }
    else if(k==='alarm'){ for(let i=0;i<6;i++){ tone(t+i*.22,'sawtooth',i%2?440:330,i%2?430:320,.2,.06); } }
    else if(k==='screech'){ noise(t,'bandpass',2600,3400,1.1,.3,6); tone(t,'sawtooth',900,700,1,.04); }
    else if(k==='burst'){ for(let i=0;i<5;i++){ noise(t+i*.07,'highpass',2500,700,.06,.3); tone(t+i*.07,'square',300,70,.05,.1); } }
    else if(k==='hiss'){ noise(t,'highpass',2500,6000,1.4,.32,.6); }
    else if(k==='rewind'){ tone(t,'sawtooth',90,1200,.6,.08); noise(t,'bandpass',800,5000,.6,.2,2); tone(t+.6,'sine',60,30,.4,.35); }
    else if(k==='unrewind'){ tone(t,'sawtooth',1200,90,.5,.08); noise(t,'bandpass',5000,800,.5,.18,2); }
    else if(k==='thump'){ tone(t,'sine',90,40,.25,.5); noise(t,'lowpass',600,100,.15,.3); }
    else if(k==='golden'){ tone(t,'sine',523,523,1.4,.12); tone(t,'sine',659,659,1.4,.1); tone(t,'sine',784,784,1.4,.1); noise(t,'highpass',6000,9000,1.2,.08,.6); }
    else if(k==='nv'){ tone(t,'sine',3200,3400,.5,.05); noise(t,'highpass',8000,6000,.4,.05); }
  }catch(e){}
}

/* ---------- music: decoded once, looped sample-accurately between two matching downbeats with a short crossfade ---------- */
const MUSIC={
  /* 105 BPM. Plays the intro once, then loops the 52 bars between the groove's first downbeat (0:18.36) and the matching downbeat at 2:17.2, skipping the fade-out */
  menu:{url:'music/menu.mp3',loop:[18.333,18.333+208*60/105],vol:.72},
  /* stage themes. bpm and bar0 (a downbeat) give the beat grid, used to put lightning on the bar line */
  /* 124 BPM. Intro and drop play once, then the 64 bars from the drop (0:12.15) to the matching downbeat at 2:16.06 loop, skipping the ending */
  sakura:{url:'music/sakura.mp3',loop:[12.125,136.025],vol:.6,bpm:123.972,bar0:12.1509},
  /* 130 BPM. Intro plays once, then 64 bars loop from the drop (0:14.85, bar 6) to the section start at 2:13.0 (bar 70), skipping the last section and the stop */
  train:{url:'music/train.mp3',loop:[14.817,132.978],vol:.6,bpm:129.993,bar0:3.7699},
  /* 140 BPM. Intro plays once, then 72 bars loop from bar 8 (0:17.2) to bar 80 (2:20.6), skipping the ending */
  roof:{url:'music/roof.mp3',loop:[17.190,140.617],vol:.6,bpm:140.002,bar0:3.5064}
};
/* each stage's own theme; stages without one borrow from the rotation */
const STAGE_MUSIC={sakura:'sakura',station:'train',roof:'roof'};
const MU={bufs:{},used:{},loading:{},voice:null,bus:null,lp:null,unlocked:false,game:null,fx:''};
const MKEY='ana-katana-music-v1', MS={heard:{},last:null,bag:[]};
try{ const m=JSON.parse(localStorage.getItem(MKEY)||'{}'); if(m.heard) MS.heard=m.heard; if(m.last) MS.last=m.last; if(Array.isArray(m.bag)) MS.bag=m.bag; }catch(e){}
function msSave(){ try{ localStorage.setItem(MKEY,JSON.stringify(MS)); }catch(e){} }
const themes=()=>[...new Set(Object.values(STAGE_MUSIC))].filter(id=>MUSIC[id]);
/* the first run on a stage plays its own theme; after that every new run takes the next song from a shuffled bag of all
   stage themes, never the same one twice in a row. Retries keep the song that is playing. */
function pickMusic(stage,commit){
  const own=STAGE_MUSIC[stage];
  if(stage==='club'&&!own) return null; /* Club Oni keeps its built-in beat until it has a theme */
  let pick=null;
  if(own&&!MS.heard[stage]) pick=own;
  else {
    const list=themes(); if(!list.length) return null;
    MS.bag=MS.bag.filter(id=>list.includes(id));
    if(!MS.bag.length){ MS.bag=list.slice(); for(let i=MS.bag.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; [MS.bag[i],MS.bag[j]]=[MS.bag[j],MS.bag[i]]; } msSave(); }
    pick=MS.bag.find(id=>id!==MS.last)||MS.bag[0];
  }
  if(commit&&pick){ if(own===pick) MS.heard[stage]=1; MS.last=pick; const i=MS.bag.indexOf(pick); if(i>=0) MS.bag.splice(i,1); msSave(); }
  return pick;
}
function musicOn(){ return AC.on&&!(NR.settings&&NR.settings.music===false); }
function loadTrack(id){
  const c=AC.ctx, T=MUSIC[id]; if(!c||!T) return; MU.used[id]=performance.now(); if(MU.bufs[id]||MU.loading[id]) return;
  MU.loading[id]=fetch(T.url).then(r=>r.arrayBuffer()).then(ab=>new Promise((res,rej)=>c.decodeAudioData(ab,res,rej)))
    .then(b=>{ MU.bufs[id]=b; trimBufs(); }).catch(()=>{}).then(()=>{ MU.loading[id]=null; });
}
/* a decoded song takes ~50 MB, so only the menu theme, the playing song and one preloaded song stay in memory */
function trimBufs(){
  const keep=new Set(['menu',MU.game,MU.voice&&MU.voice.id]), ids=Object.keys(MU.bufs).filter(id=>!keep.has(id)).sort((a,b)=>(MU.used[a]||0)-(MU.used[b]||0));
  while(Object.keys(MU.bufs).length>3&&ids.length) delete MU.bufs[ids.shift()];
}
function musicBus(){
  const c=AC.ctx; if(!MU.bus){ MU.lp=c.createBiquadFilter(); MU.lp.type='lowpass'; MU.lp.frequency.value=20000; MU.lp.Q.value=.7;
    MU.bus=c.createGain(); MU.bus.connect(MU.lp); MU.lp.connect(c.destination); }
  return MU.bus;
}
function musicSeg(v,T,when,offset){
  const c=AC.ctx, XF=.04, ls=T.loop[0], le=T.loop[1], dur=le-offset;
  const s=c.createBufferSource(), sg=c.createGain(); s.buffer=v.buf; s.connect(sg); sg.connect(v.g);
  if(offset>0){ sg.gain.setValueAtTime(0,when); sg.gain.linearRampToValueAtTime(1,when+XF); } else sg.gain.setValueAtTime(1,when);
  sg.gain.setValueAtTime(1,when+dur-XF); sg.gain.linearRampToValueAtTime(0,when+dur);
  s.start(when,offset); s.stop(when+dur+.05); v.srcs.push(s);
  s.onended=()=>{ const i=v.srcs.indexOf(s); if(i>=0) v.srcs.splice(i,1); try{ sg.disconnect(); }catch(e){} };
  const next=when+dur-XF;
  v.timer=setTimeout(()=>{ if(v.alive) musicSeg(v,T,next,ls-XF); },Math.max(0,(next-c.currentTime-1.5)*1000));
}
function musicStart(id){
  const c=AC.ctx, T=MUSIC[id], buf=MU.bufs[id]; if(!c||!buf) return;
  const g=c.createGain(), t=c.currentTime+.05; g.connect(musicBus());
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(T.vol,t+(id==='menu'?1.5:.6));
  const v={id,g,buf,srcs:[],alive:true,timer:0,t0:t}; MU.voice=v; musicSeg(v,T,t,0);
}
function musicStop(fade){
  const v=MU.voice; if(!v) return; MU.voice=null; v.alive=false; clearTimeout(v.timer);
  const c=AC.ctx, t=c.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value,t); v.g.gain.linearRampToValueAtTime(0,t+fade);
  for(const s of v.srcs){ try{ s.stop(t+fade+.05); }catch(e){} }
  setTimeout(()=>{ try{ v.g.disconnect(); }catch(e){} },(fade+.3)*1000);
}
/* seconds until the next bar line of the song you're hearing (null if no song with a beat grid is playing) */
function musicToBar(){
  const v=MU.voice, c=AC.ctx; if(!v||!c||c.state!=='running'||G.state==='title') return null; const T=MUSIC[v.id]; if(!T||!T.bpm) return null;
  let p=c.currentTime-(c.outputLatency||c.baseLatency||0)-v.t0; const ls=T.loop[0], le=T.loop[1]; if(p>le) p=ls+((p-le)%(le-ls));
  const bar=240/T.bpm, k=(p-T.bar0)/bar; return (Math.ceil(k+1e-6)-k)*bar;
}
/* muffle the music while paused and during the death slow-mo, open it back up on Go again */
function musicFx(){
  let k=''; if(G.state!=='title'){ if(NR.paused) k='pause'; else if(G.p&&!G.p.alive) k='dead'; }
  if(k===MU.fx) return; MU.fx=k; const c=AC.ctx, t=c.currentTime;
  const [f,g,tc]=k==='pause'?[900,.5,.08]:k==='dead'?[600,.75,.2]:[20000,1,.12];
  MU.lp.frequency.cancelScheduledValues(t); MU.lp.frequency.setTargetAtTime(f,t,tc);
  MU.bus.gain.cancelScheduledValues(t); MU.bus.gain.setTargetAtTime(g,t,tc);
}
/* called every frame: the menu theme on every menu screen, the stage song during runs (kept through retries) */
function musicUpdate(){
  if(!AC.ctx) return;
  let want=null;
  if(MU.unlocked&&musicOn()) want=G.state==='title'?(document.documentElement.classList.contains('splash')?null:'menu'):MU.game;
  if(want) loadTrack(want);
  const cur=MU.voice&&MU.voice.id;
  if(cur&&cur!==want) musicStop(want?.6:.8);
  if(want&&!MU.voice&&MU.bufs[want]&&AC.ctx.state==='running') musicStart(want);
  if(MU.bus) musicFx();
}
/* browsers only allow sound after a touch, click or key press */
function unlockAudio(){ const c=audio(); if(c&&c.state!=='running') c.resume().catch(()=>{}); MU.unlocked=true; }
for(const ev of ['pointerdown','pointerup','touchend','click','keydown']) addEventListener(ev,unlockAudio,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{ const c=AC.ctx; if(!c) return; if(document.hidden){ if(c.state==='running') c.suspend().catch(()=>{}); } else c.resume().catch(()=>{}); });

/* ---------- input ---------- */
const keys=new Set();
NR.input=NR.input||{pressed:new Set(),held:new Set(),stick:{x:0,y:0},mode:'keys'};
const IN=NR.input, pressed=IN.pressed;
let mouse={x:W/2,y:H/2}, lastMouse=-1e9, padAim=0, padAimT=-1e9; const padPrev={};
const isField=t=>t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT');
addEventListener('keydown',e=>{
  if(isField(e.target)||NR.paused) return;
  const k=e.key.toLowerCase();
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  if(k==='tab') return;
  IN.mode='keys';
  if(!keys.has(k)) pressed.add(k); keys.add(k);
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>{ keys.clear(); IN.held.clear(); });
function toWorld(ev){ const r=canvas.getBoundingClientRect(); return {x:(ev.clientX-r.left)/r.width*W, y:(ev.clientY-r.top)/r.height*H}; }
canvas.addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse') return; mouse=toWorld(e); lastMouse=performance.now(); IN.mode='mouse'; });
let mouseHeld=false;
canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse') return; mouse=toWorld(e); lastMouse=performance.now(); IN.mode='mouse';
  pressed.add(e.button===2?'mouse2':'mouse0'); if(e.button===0) mouseHeld=true;
});
addEventListener('pointerup',e=>{ if(e.pointerType==='mouse'&&e.button===0) mouseHeld=false; });
addEventListener('blur',()=>{ mouseHeld=false; });
$('stage').addEventListener('contextmenu',e=>e.preventDefault());

function readInput(){
  let mx=0,my=0;
  if(keys.has('a')||keys.has('arrowleft')) mx--; if(keys.has('d')||keys.has('arrowright')) mx++;
  if(keys.has('w')||keys.has('arrowup')) my--; if(keys.has('s')||keys.has('arrowdown')) my++;
  mx+=IN.stick.x; my+=IN.stick.y;
  const has=(...a)=>a.some(k=>pressed.has(k));
  const inp={slash:has('j','mouse0','t_slash','pad_slash')||IN.held.has('slash'), dash:has(' ','k','shift','t_dash','pad_dash'), gun:has('l','mouse2','t_gun','pad_gun'), special:has('e','i','t_sp','pad_sp'), restart:has('r'), any:pressed.size>0,
    fire:keys.has('j')||mouseHeld||IN.held.has('slash')};
  try{
    const pads=navigator.getGamepads?navigator.getGamepads():[];
    for(const g of pads){ if(!g) continue;
      const ax=g.axes[0]||0, ay=g.axes[1]||0; if(Math.hypot(ax,ay)>.22){ mx+=ax; my+=ay; IN.mode='pad'; }
      const rx=g.axes[2]||0, ry=g.axes[3]||0; if(Math.hypot(rx,ry)>.4){ padAim=Math.atan2(ry,rx); padAimT=performance.now(); }
      const btn=i=>!!(g.buttons[i]&&g.buttons[i].pressed);
      const edge=(i,name)=>{ const k=g.index+':'+i, v=btn(i); if(v&&!padPrev[k]){ inp[name]=true; inp.any=true; } padPrev[k]=v; };
      edge(2,'slash'); edge(5,'slash'); edge(0,'dash'); edge(4,'dash'); edge(6,'gun'); edge(7,'gun'); edge(1,'special'); edge(3,'special'); edge(9,'restart');
      if(btn(2)||btn(5)) inp.fire=true;
      if(btn(12)) my--; if(btn(13)) my++; if(btn(14)) mx--; if(btn(15)) mx++;
    }
  }catch(e){}
  const len=Math.hypot(mx,my); if(len>1){ mx/=len; my/=len; }
  inp.prev=has('arrowleft','a'); inp.next=has('arrowright','d');
  inp.mx=mx; inp.my=my; pressed.clear(); return inp;
}

/* ---------- sprites ---------- */
/* art priority: your uploads in the drawer > built-in Nano Banana art > procedural placeholder */
function artFor(e){
  const ua=NR.userAssets&&NR.userAssets[e.slot]; if(ua&&ua.frames&&ua.frames.length) return ua;
  const ca=(NR.charArt&&NR.charArt[e.slot])||(NR.extraArt&&NR.extraArt[e.slot]); if(!ca) return null;
  return Array.isArray(ca)?ca[(e.var||0)%ca.length]:ca;
}
const CH=12; /* chest height of the fighters, for slashes, lasers and bullets */
function frameFor(e){
  const ua=artFor(e);
  if(ua){
    const n=ua.frames.length; let i=0;
    if(e.moving&&n>1) i=1+Math.floor(e.anim*11)%(n-1);
    const fl=e.face<0, fr={img:(fl?ua.flipped:ua.frames)[i], glow:ua.glow?(fl?ua.glowF:ua.glow)[i]:null, user:true, res:ua.res||1};
    if(SM&&SM.frame) SM.frame(e,fr); return fr;
  }
  const set=e.spr; let pose='idle';
  if(e.pose==='atk'||e.pose==='wind'||e.pose==='cheer') pose=e.pose;
  else if(e.moving) pose='run'+(Math.floor(e.anim*11)%4);
  const fr={img:(e.face<0?set.fl:set.f)[pose], user:false, res:1}; if(SM&&SM.frame) SM.frame(e,fr); return fr;
}
/* top-left corner and size of a sprite frame in world units */
function placeOf(fr,x,y,sc){ sc=sc||1; const w=fr.img.width/fr.res*sc, h=fr.img.height/fr.res*sc; return fr.user?{x:Math.round((x-w/2)*2)/2,y:Math.round((y-h+1)*2)/2,w,h}:{x:Math.round(x-(fr.img.width>>1)),y:Math.round(y-FOOT),w,h}; }
function drawEnt(s,e0,sil){
  const z=e0.z||0, e=z?Object.assign({},e0,{y:e0.y-z}):e0;
  const fr=frameFor(e), img=fr.img, cl=e0.cloak||0;
  if(cl>.02){ s.save(); s.globalAlpha=(sil||1)*Math.max(.07,1-cl*.93); if(cl>.5&&Math.floor(G.time*13+e0.anim*5)%7===0) s.translate(rnd(-1,1),0); }
  if(!e0.phantom&&!sil&&cl<.5){ s.fillStyle=z?'rgba(3,4,14,.3)':'rgba(3,4,14,.5)'; const sw=Math.max(4,(e.big?14:fr.user?10:8)-z*.08);
  s.fillRect(Math.round(e0.x-sw/2),Math.round(e0.y-1),sw,2); s.fillRect(Math.round(e0.x-sw/2+2),Math.round(e0.y+1),Math.max(1,sw-4),1); }
  const im=sil?NR.tint(img,'#05040b'):(e.hitT>0?NR.tint(img,'#ffffff'):img);
  if(sil){ s.save(); s.globalAlpha=sil; }
  if(e0.phantom){ s.save(); s.globalAlpha=phantomAlpha(e0); if(Math.floor(G.time*9+e0.anim*7)%11===0) s.translate(1,0); }
  if(fr.user){
    const art=artFor(e), sc=e.scale||1, w=img.width/fr.res*sc, h=img.height/fr.res*sc; let bob=0, rot=0;
    if(e.moving&&art.frames.length<2) bob=-Math.abs(Math.sin(e.anim*16))*1.5;
    if(e.pose==='atk') rot=.32*e.face; else if(e.pose==='wind') rot=-.22*e.face;
    if(e.roll>0) rot=e.face*(1-e.roll)*TAU*.9;
    if(rot){ s.save(); s.translate(Math.round(e.x*2)/2,Math.round((e.y+bob-(e.roll>0?h*.35:0))*2)/2); s.rotate(rot); s.drawImage(im,-w/2,e.roll>0?-h/2:-h+1,w,h); s.restore(); }
    else { const q=placeOf(fr,e.x,e.y+bob,sc); s.drawImage(im,q.x,q.y,q.w,q.h); }
  } else s.drawImage(im,Math.round(e.x-(img.width>>1)),Math.round(e.y-FOOT));
  if(e0.phantom) s.restore();
  if(sil) s.restore();
  if(cl>.02) s.restore();
}

/* ---------- world helpers ---------- */
const RECT=[[WALK.x0,WALK.y0],[WALK.x1,WALK.y0],[WALK.x1,WALK.y1],[WALK.x0,WALK.y1]];
const mapArea=()=>(MAP&&MAP.poly)||RECT;
const area=()=>G.arena||mapArea();
function inPoly(x,y,P){ let c=false; for(let i=0,j=P.length-1;i<P.length;j=i++){ const xi=P[i][0],yi=P[i][1],xj=P[j][0],yj=P[j][1]; if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi)) c=!c; } return c; }
function clampArea(e){ if(G.arena) clampTo(e,G.arena); clampTo(e,mapArea()); }
function clampTo(e,P){
  if(inPoly(e.x,e.y,P)) return;
  let bx=e.x, by=e.y, bd=1e9;
  for(let i=0,j=P.length-1;i<P.length;j=i++){
    const ax=P[j][0], ay=P[j][1], dx=P[i][0]-ax, dy=P[i][1]-ay;
    const t=clamp(((e.x-ax)*dx+(e.y-ay)*dy)/((dx*dx+dy*dy)||1),0,1), px=ax+dx*t, py=ay+dy*t, d=(px-e.x)**2+(py-e.y)**2;
    if(d<bd){ bd=d; bx=px; by=py; }
  }
  let cx=0, cy=0; for(const q of P){ cx+=q[0]; cy+=q[1]; } cx/=P.length; cy/=P.length;
  const k=.6/Math.max(1,Math.hypot(cx-bx,cy-by)); e.x=bx+(cx-bx)*k; e.y=by+(cy-by)*k;
}
function collide(e){
  clampArea(e);
  for(const s of MAP.solids){
    const x0=s.x-3, x1=s.x+s.w+3, y0=s.y-2, y1=s.y+s.h+2;
    if(e.x>x0&&e.x<x1&&e.y>y0&&e.y<y1){
      const l=e.x-x0, r=x1-e.x, t=e.y-y0, b=y1-e.y, m=Math.min(l,r,t,b);
      if(m===l) e.x=x0; else if(m===r) e.x=x1; else if(m===t) e.y=y0; else e.y=y1;
    }
  }
  const cp=crateSolid(); if(cp) pushOut(e,cp);
  if(G.mirrors) for(const m of G.mirrors) pushOut(e,m.poly);
  if(G.stalks) for(const st of G.stalks) if(st.state==='up'||(st.state==='grow'&&st.g>.5)) pushOut(e,[[st.x-3,st.y-2.5],[st.x+3,st.y-2.5],[st.x+3,st.y+1.5],[st.x-3,st.y+1.5]]);
  if(MAP.holes){ for(const h of MAP.holes) if(Math.abs(e.x-h.cx)<h.r+4&&Math.abs(e.y-h.cy)<h.r+4) holeOut(e,h); if(!inside(e)) clampArea(e); }
  if(SM&&SM.collide) SM.collide(e);
}
/* step off a prop to the nearest side that is still on the floor, so nobody gets squeezed off the map */
function holeOut(e,h){
  const P=h.p, ins=inPoly(e.x,e.y,P); let best=null, bd=1e9, any=null, ad=1e9;
  for(let i=0,j=P.length-1;i<P.length;j=i++){
    const ax=P[j][0], ay=P[j][1], dx=P[i][0]-ax, dy=P[i][1]-ay, L=Math.hypot(dx,dy)||1;
    const t=clamp(((e.x-ax)*dx+(e.y-ay)*dy)/(L*L),0,1), px=ax+dx*t, py=ay+dy*t, d=Math.hypot(px-e.x,py-e.y);
    if(!ins&&d>=3) continue;
    let nx=dy/L, ny=-dx/L; if(nx*(px-h.cx)+ny*(py-h.cy)<0){ nx=-nx; ny=-ny; }
    const qx=px+nx*3, qy=py+ny*3, c=Math.hypot(qx-e.x,qy-e.y);
    if(c<ad){ ad=c; any=[qx,qy]; }
    if(c<bd&&inPoly(qx,qy,area())){ bd=c; best=[qx,qy]; }
  }
  const q=best||any; if(q){ e.x=q[0]; e.y=q[1]; }
}
/* an enemy that jumps in from behind a counter or a ledge drifts onto the floor while it is in the air */
function landIn(e){ if(!e||inside(e)) return; const q={x:e.x,y:e.y}; clampTo(q,mapArea()); const dx=q.x-e.x, dy=q.y-e.y, d=Math.hypot(dx,dy)||1; e.landTo={x:q.x+dx/d*4,y:q.y+dy/d*4}; }
/* steer around props on the floor instead of grinding into them */
function avoidHoles(e,tx,ty){
  if(!MAP.holes) return [tx,ty]; const tl=Math.hypot(tx,ty)||1, ux=tx/tl, uy=ty/tl;
  for(const h of MAP.holes){ const hx=h.cx-e.x, hy=(h.cy-e.y)*1.4, hd=Math.hypot(hx,hy)||1, near=h.r+16; if(hd>near) continue;
    if((ux*hx+uy*hy)/hd<.2) continue;
    let nx=-uy, ny=ux; if(nx*(e.x-h.cx)+ny*(e.y-h.cy)<0){ nx=-nx; ny=-ny; }
    const k=Math.min(1.4,(near-hd)/12+.5); tx+=nx*k*tl; ty+=ny*k*tl; }
  return [tx,ty];
}
function nearestOnPoly(x,y,P){
  let bx=x, by=y, bd=1e9;
  for(let i=0,j=P.length-1;i<P.length;j=i++){
    const ax=P[j][0], ay=P[j][1], dx=P[i][0]-ax, dy=P[i][1]-ay;
    const t=clamp(((x-ax)*dx+(y-ay)*dy)/((dx*dx+dy*dy)||1),0,1), px=ax+dx*t, py=ay+dy*t, d=(px-x)**2+(py-y)**2;
    if(d<bd){ bd=d; bx=px; by=py; }
  }
  return [bx,by,Math.sqrt(bd)];
}
function pushOut(e,P){
  const [bx,by,d]=nearestOnPoly(e.x,e.y,P), ins=inPoly(e.x,e.y,P); if(!ins&&d>=3) return;
  let cx=0, cy=0; for(const q of P){ cx+=q[0]; cy+=q[1]; } cx/=P.length; cy/=P.length;
  const ox=bx-cx, oy=by-cy, ol=Math.hypot(ox,oy)||1; e.x=bx+ox/ol*3; e.y=by+oy/ol*3;
}
function crateSolid(){ const K=MAP&&MAP.crate, c=G.crate; return K&&c&&c.solid?K.footW:null; }
const inside=e=>inPoly(e.x,e.y,area());
function blocked(x,y){ for(const s of MAP.solids) if(!s.low&&x>s.x&&x<s.x+s.w&&y>s.y-6&&y<s.y+s.h) return true;
  if(MAP.holes) for(const h of MAP.holes) if(!h.low&&Math.abs(x-h.cx)<h.r&&Math.abs(y-h.cy)<h.r&&inPoly(x,y,h.p)) return true; const cp=crateSolid(); if(cp&&inPoly(x,y,cp)) return true; return !!(SM&&SM.blocked&&SM.blocked(x,y)); }
function light(x,y,r,c,i,dur){ G.dyn.push({x,y,r,c,i,t:dur,dur}); }
function sparks(x,y,n,c){ for(let i=0;i<n;i++){ const a=rnd(0,TAU), sp=rnd(40,160); G.parts.push({k:'s',x,y,z:8,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.7,life:rnd(.12,.3),max:.3,c:c||[255,240,170]}); } }
function dust(x,y){ G.parts.push({k:'d',x:x+rnd(-2,2),y,z:1,vz:rnd(6,14),life:.35,max:.35}); }
function bloodBurst(x,y,a,n){
  for(let i=0;i<n;i++){ const aa=a+rnd(-.75,.75), sp=rnd(40,175); G.parts.push({k:'b',x,y,z:rnd(6,11),vx:Math.cos(aa)*sp,vy:Math.sin(aa)*sp*.75,vz:rnd(20,120),s:Math.random()<.35?2:1}); }
  for(let i=0;i<14;i++) R.splat(x+Math.cos(a)*i*2.4+rnd(-1.5,1.5), y+Math.sin(a)*i*1.8+rnd(-1,1), i<5?2:1);
}
const BLOOD_DEF={drop:'#d4143a',glow:'#ff2048',light:[255,40,60]};
function bloodStyle(){ return (NR.style&&NR.style.blood)||BLOOD_DEF; }
function nearestEnemy(x,y){ let b=null,bd=1e9; for(const e of G.enemies){ if(e.dead) continue; const d=Math.hypot(e.x-x,e.y-y); if(d<bd){bd=d;b=e;} } return b; }

/* ---------- sakura petals ---------- */
let petals=[];
const PETAL_COLS=['#ffc2e6','#ff8fd0','#ffe1f2','#ff6fc2','#ffb0dc'];
function newPetal(q,anywhere){
  q=q||{};
  if(anywhere){ q.x=rnd(-10,W); q.y=rnd(-10,H); }
  else if(Math.random()<.55){ q.x=rnd(-12,-3); q.y=rnd(-10,H*.85); } else { q.x=rnd(-10,W*.9); q.y=rnd(-12,-3); }
  q.vx=rnd(9,22); q.vy=rnd(5,13); q.ph=rnd(0,TAU); q.sw=rnd(.8,2.4); q.s=Math.random()<.3?2:1;
  q.glow=Math.random()<.7; q.c=pick(PETAL_COLS); q.kx=0; q.ky=0; return q;
}
function initPetals(){ petals=[]; for(let i=0;i<90;i++) petals.push(newPetal(null,true)); }
function updPetals(dt){
  if(!MAP||!MAP.petals) return; const damp=Math.pow(.04,dt);
  for(const q of petals){
    q.ph+=dt*q.sw; q.x+=(q.vx+Math.sin(q.ph)*9+q.kx)*dt; q.y+=(q.vy+Math.cos(q.ph*.7)*4+q.ky)*dt; q.kx*=damp; q.ky*=damp;
    if(q.x>W+12||q.y>H+12||q.x<-30||q.y<-30) newPetal(q,false);
  }
}
function pushPetals(x,y,r,a,cone,force){
  for(const q of petals){ const dx=q.x-x, dy=q.y-y, d=Math.hypot(dx,dy); if(d>r) continue;
    const pa=Math.atan2(dy,dx); if(cone&&angDiff(pa,a)>cone) continue;
    const f=force*(1-d/r)*rnd(.6,1.2), dir=cone?a+rnd(-.5,.5):pa; q.kx+=Math.cos(dir)*f; q.ky+=Math.sin(dir)*f; }
}
function burstPetals(x,y,r,force){ if(MAP&&MAP.petals) pushPetals(x,y,r,0,0,force); }
function drawPetal(c,q){ const flat=Math.sin(q.ph*2)>0; c.fillStyle=q.c; if(q.s===2) c.fillRect(Math.round(q.x*2)/2,Math.round(q.y*2)/2,flat?2:1,flat?1:2); else c.fillRect(Math.round(q.x*2)/2,Math.round(q.y*2)/2,flat?1:.5,flat?.5:1); }

/* ---------- player ---------- */
function makePlayer(){ const st=(MAP&&MAP.start)||[160,150], hid=(HERO&&HERO.id)||'ana';
  return {hero:hid,slot:hid==='jin'?'jin':'hero',spr:SPR.hero,x:st[0],y:st[1],vx:0,vy:0,face:1,aim:0,anim:0,alive:true,atkT:0,atkCd:0,dashT:0,dashCd:0,dvx:0,dvy:0,inv:0,ghostT:0,pose:'idle',moving:false,hitT:0,fireCd:0,lastShot:0,side:1,roll:0}; }
function updatePlayer(dt,inp){
  const p=G.p; p.atkCd-=dt; p.dashCd-=dt; p.inv-=dt; p.atkT-=dt; p.anim+=dt; p.fireCd-=dt;
  const now=performance.now();
  if(now-lastMouse<2500) p.aim=Math.atan2(mouse.y-(p.y-8),mouse.x-p.x);
  else if(now-padAimT<350) p.aim=padAim;
  else if(inp.mx||inp.my) p.aim=Math.atan2(inp.my,inp.mx);
  if(Math.abs(Math.cos(p.aim))>.2) p.face=Math.cos(p.aim)>=0?1:-1;
  if(p.dashT>0){
    p.dashT-=dt; p.x+=p.dvx*dt; p.y+=p.dvy*dt; p.ghostT-=dt; if(p.roll>0) p.roll=Math.max(0,p.dashT/.16);
    if(p.ghostT<=0){ p.ghostT=.018; const fr=frameFor(p); G.ghosts.push({fr,x:p.x,y:p.y,t:.2}); }
  } else {
    p.roll=0;
    const ice=onIce(p.x,p.y), mud=onMud(p.x,p.y), sp=ice?96:mud?46:84, k=Math.min(1,dt*(ice?2.4:16));
    if(mud&&Math.hypot(p.vx,p.vy)>20&&Math.random()<dt*16) mudSplash(p.x,p.y); p.vx+=(inp.mx*sp-p.vx)*k; p.vy+=(inp.my*sp-p.vy)*k;
    if(ice&&Math.hypot(p.vx,p.vy)>30&&Math.random()<dt*14) G.parts.push({k:'s',x:p.x+rnd(-3,3),y:p.y,z:1,vx:-p.vx*.2,vy:-p.vy*.2,life:.25,max:.25,c:[220,240,255]});
    p.x+=p.vx*dt; p.y+=p.vy*dt;
  }
  p.moving=Math.hypot(p.vx,p.vy)>14||p.dashT>0;
  if(p.moving&&Math.random()<dt*9) dust(p.x,p.y);
  if(inp.dash&&p.dashCd<=0){
    const a=(inp.mx||inp.my)?Math.atan2(inp.my,inp.mx):p.aim, J=p.hero==='jin', sp=J?240:280;
    p.dvx=Math.cos(a)*sp; p.dvy=Math.sin(a)*sp; p.dashT=J?.16:.13; p.dashCd=J?.55:.42; p.inv=J?.3:.2; p.ghostT=0; p.vx=p.dvx*.45; p.vy=p.dvy*.45;
    if(J){ p.roll=1; p.face=Math.cos(a)>=0?1:-1; if(G.reload>0){ G.reload=0; G.ammo=gun().shots; sfx('reloaded'); sparks(p.x,p.y-10,6,[255,210,120]); } }
    for(let i=0;i<4;i++) dust(p.x,p.y); sfx(J?'roll':'dash'); dojoEvent('dash');
  }
  /* buttons: Ana cuts with the main button and shoots with the second; Jin fires with the main button and cuts with the second.
     A twist that removes one weapon moves the other onto both buttons. */
  if(p.hero==='jin'){
    if(tw('blade')){ if((inp.slash||inp.gun)&&p.atkCd<=0) doSlash(); }
    else { if(inp.slash||inp.fire) firePistol(); if(inp.gun&&p.atkCd<=0&&!tw('gun')) doSlash(); }
  } else {
    if(tw('gun')){ if(inp.slash||inp.gun) fireGun(); }
    else { if(inp.slash&&p.atkCd<=0) doSlash(); if(inp.gun&&!tw('blade')) fireGun(); }
  }
  if(inp.special&&G.special>=1) (p.hero==='jin'?deadEye:doSpecial)();
  collide(p);
  p.pose=p.atkT>0?'atk':'idle';
}
/* aim assist for thumbs, keys and gamepads: turn toward the best target near where you're aiming */
const assistOn=()=>!(IN.mode==='mouse'&&performance.now()-lastMouse<2500);
function assistAim(a,range,cone){
  const p=G.p; let best=null, bs=1e9;
  for(const e of G.enemies){ if(e.dead||(e.z||0)>12) continue; const dx=e.x-p.x, dy=e.y-p.y, d=Math.hypot(dx,dy); if(d>range) continue;
    const ad=angDiff(Math.atan2(dy,dx),a); if(ad>cone&&d>24) continue; const sc=d+ad*28; if(sc<bs){ bs=sc; best=e; } }
  for(const b of G.bullets){ if(b.friendly) continue; const dx=b.x-p.x, dy=b.y-p.y, d=Math.hypot(dx,dy); if(d<30&&range<100){ const sc=d*.6; if(sc<bs){ bs=sc; best=b; } } }
  if(G.raid&&G.raid.warn<=0) for(const b of G.raid.bikes){ if(b.crash) continue; const dx=b.x-p.x, dy=b.y-p.y, d=Math.hypot(dx,dy); if(d<range+8){ const sc=d-6; if(sc<bs){ bs=sc; best=b; } } }
  if(MAP.bell&&G.bellCharge>=1&&range<100&&!best){ const B=MAP.bell, d=Math.hypot(B.hit[0]-p.x,B.hit[1]-p.y); if(d<46) best={x:B.hit[0],y:B.hit[1]}; }
  return best?Math.atan2(best.y-p.y,best.x-p.x):a;
}
function doSlash(){
  const B=blade(), RK=B.reach/27;
  const p=G.p; if(assistOn()) p.aim=assistAim(p.aim,52*RK,1.5); const a=p.aim; p.atkCd=B.cd; p.atkT=B.twin?.08:.12;
  p.face=Math.cos(a)>=0?1:-1; p.vx+=Math.cos(a)*70; p.vy+=Math.sin(a)*70;
  G.flip=!G.flip; G.slashes.push({x:p.x,y:p.y-CH,a,t:0,dur:B.twin?.12:.17,flip:G.flip,r:B.r});
  if(B.twin) G.slashes.push({x:p.x+Math.cos(a)*3,y:p.y-CH+2,a:a+(G.flip?.25:-.25),t:-.04,dur:.12,flip:!G.flip,r:B.r-3});
  if(B.wave){ G.cuts.push({x:p.x+Math.cos(a)*10,y:p.y+Math.sin(a)*7,vx:Math.cos(a)*280,vy:Math.sin(a)*240,a,life:.34,hit:new Set()}); sfx('wave'); }
  const KS=(NR.style&&NR.style.katana)||{light:[200,235,255]};
  light(p.x+Math.cos(a)*14,p.y-4+Math.sin(a)*10,44,KS.light,.9,.1);
  if(KS.petals) for(let i=0;i<7;i++){ const aa=a+rnd(-1,1), r=rnd(10,24); G.parts.push({k:'s',x:p.x+Math.cos(aa)*r,y:p.y+Math.sin(aa)*r*.7,z:CH,vx:Math.cos(aa)*40,vy:Math.sin(aa)*30,life:rnd(.3,.6),max:.6,c:[255,170,225]}); }
  sfx('slash'); if(MAP.petals) pushPetals(p.x,p.y-10,40,a,1.3,150);
  if(G.stalks) for(const st of G.stalks){ if(st.state!=='up') continue; const sx=st.x-p.x, sy=st.y-4-p.y; if(Math.hypot(sx,sy)<26*RK&&angDiff(Math.atan2(sy,sx),a)<1.4) fellStalk(st,a); }
  if(G.raid&&G.raid.warn<=0) for(const b of G.raid.bikes){ if(b.crash) continue; const bx=b.x-p.x, by=b.y-p.y; if(Math.hypot(bx,by)<36*RK&&angDiff(Math.atan2(by,bx),a)<1.4) crashBike(b,a); }
  if(G.mirrors) for(const m of G.mirrors){ if(m.broken) continue; const mx=m.x+1-p.x, my=m.y-6-p.y; if(Math.hypot(mx,my)<26*RK&&angDiff(Math.atan2(my,mx),a)<1.3) breakMirror(m,a); }
  if(MAP.bell){ const B=MAP.bell, bx=B.hit[0]-p.x, by=B.hit[1]-p.y; if(Math.hypot(bx,by)<46*RK&&angDiff(Math.atan2(by,bx),a)<1.4) ringBell(a); }
  if(SM&&SM.slash) SM.slash(p,a,RK);
  for(const e of G.enemies){
    if(e.dead||(e.z||0)>12) continue; const dx=e.x-p.x, dy=e.y-p.y, d=Math.hypot(dx,dy), reach=B.reach+(e.big?4:0);
    if(d<reach&&(d<9||angDiff(Math.atan2(dy,dx),a)<B.cone)) hurt(e,a,'slash');
  }
  for(const b of G.bullets){
    if(b.friendly) continue; const dx=b.x-p.x, dy=b.y-p.y, d=Math.hypot(dx,dy);
    if(d<28*RK&&angDiff(Math.atan2(dy,dx),a)<1.35){
      b.friendly=true; b.deflected=true; G.st.deflects++; track(); dojoEvent('deflect'); const t=nearestEnemy(b.x,b.y); const na=t?Math.atan2(t.y-b.y,t.x-b.x):a;
      b.vx=Math.cos(na)*320; b.vy=Math.sin(na)*320; b.life=1.5;
      sparks(b.x,b.y,8,[255,235,150]); light(b.x,b.y,30,[255,220,140],.9,.12); G.stop=Math.max(G.stop,.045); sfx('clang'); NR.buzz&&NR.buzz(18);
    }
  }
}
function fireGun(){
  const p=G.p; if(G.ammo<=0||p.fireCd>0){ return; }
  p.fireCd=.12; if(assistOn()) p.aim=assistAim(p.aim,240,1.1); NR.buzz&&NR.buzz(10);
  const GN=gun(); G.ammo--; const a=p.aim; p.face=Math.cos(a)>=0?1:-1; p.atkT=.08;
  for(let i=0;i<GN.pellets;i++){ const aa=GN.pellets>1?a+GN.spread*((i/(GN.pellets-1))-.5)*2+rnd(-.05,.05):a, sp=GN.speed*(GN.pellets>1?rnd(.9,1.08):1);
    G.bullets.push({x:p.x+Math.cos(aa)*8,y:p.y+Math.sin(aa)*6,vx:Math.cos(aa)*sp,vy:Math.sin(aa)*sp,friendly:true,life:GN.life,pellet:GN.pellets>1}); }
  light(p.x+Math.cos(a)*10,p.y-6,GN.pellets>1?56:40,C.orange,1,.08); G.shake=Math.max(G.shake,GN.pellets>1?3:1.5); sfx(GN.pellets>1?'shotgun':'gun');
}
function doSpecial(){
  const p=G.p; G.special=0; G.specialN=0; G.slow=.45; p.inv=.9; G.flash=.7; G.shake=6; sfx('special'); NR.buzz&&NR.buzz([30,40,60]);
  G.rings.push({x:p.x,y:p.y-6,t:0,dur:.5});
  const list=G.enemies.filter(e=>!e.dead&&Math.hypot(e.x-p.x,e.y-p.y)<120).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
  list.forEach((e,i)=>G.timers.push({t:.06+i*.05,fn:()=>{ if(e.dead) return; e.hp=1; const a=Math.atan2(e.y-p.y,e.x-p.x); G.slashes.push({x:e.x,y:e.y-CH,a:rnd(0,TAU),t:0,dur:.2,flip:Math.random()<.5,r:16}); kill(e,a,'special'); }}));
  for(const b of G.bullets) if(!b.friendly) b.life=0;
}
/* ---------- Jin: dual pistols, roll reload, Dead Eye ---------- */
function startReload(){ if(G.reload>0) return; G.reload=gun().recharge; sfx('reload'); }
function firePistol(){
  const p=G.p, g=gun(); if(p.fireCd>0||G.reload>0) return;
  if(G.ammo<=0){ startReload(); return; }
  if(assistOn()) p.aim=assistAim(p.aim,260,.75);
  const a=p.aim+rnd(-g.spread,g.spread); p.face=Math.cos(p.aim)>=0?1:-1; p.fireCd=g.rate; p.lastShot=0; G.ammo--; p.side=-p.side;
  const ox=-Math.sin(a)*2.5*p.side, oy=Math.cos(a)*1.5*p.side, mx=p.x+Math.cos(a)*9+ox, my=p.y+Math.sin(a)*6+oy;
  G.bullets.push({x:mx,y:my,vx:Math.cos(a)*g.speed,vy:Math.sin(a)*g.speed,friendly:true,life:g.life,pistol:true});
  G.flashes.push({x:mx,y:my-CH,a,t:.05}); light(mx,my-6,30,[255,200,120],.9,.06);
  G.shake=Math.max(G.shake,.7); sfx('pistol'); NR.buzz&&NR.buzz(5);
  if(G.ammo<=0) startReload();
}
function updPistols(dt){
  const g=gun(), p=G.p; if(!g.pistol||!p) return;
  if(G.reload>0){ G.reload-=dt; if(G.reload<=0){ G.reload=0; G.ammo=g.shots; sfx('reloaded'); } }
  else if(G.ammo<g.shots){ p.lastShot+=dt; if(p.lastShot>1.6) startReload(); }
}
function deadEye(){
  const p=G.p; G.special=0; G.specialN=0; G.slow=.95; p.inv=1.3; G.flash=.3; G.shake=3; sfx('deadeye'); NR.buzz&&NR.buzz([20,30,20,30,60]);
  G.rings.push({x:p.x,y:p.y-6,t:0,dur:.4});
  const list=G.enemies.filter(e=>!e.dead&&!e.phantom&&e.x>-4&&e.x<W+4&&e.y>0&&e.y<H+6&&(e.z||0)<30)
    .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,8);
  list.forEach((e,i)=>{ e.marked=1; G.timers.push({t:.3+i*.06,fn:()=>{ e.marked=0; if(e.dead) return; const a=Math.atan2(e.y-p.y,e.x-p.x), sd=i%2?1:-1;
    G.tracers.push({x1:p.x+Math.cos(a)*9-Math.sin(a)*2.5*sd,y1:p.y-CH+Math.sin(a)*6,x2:e.x,y2:e.y-(e.z||0)-CH,t:0,dur:.16});
    p.face=Math.cos(a)>=0?1:-1; sfx('pistol'); e.hp=1; kill(e,a,'special'); }}); });
  for(const b of G.bullets) if(!b.friendly) b.life=0;
}
const C=NR.C;

/* ---------- enemies ---------- */
const heat=()=>G.kills+(RUN.heat||0);
function spawnEnemy(at){
  if(G.cleared||G.over) return;
  const k=heat(), r=Math.random(); let type='grunt';
  if(k>=22&&r<.13) type='tank'; else if(k>=6&&r<.32) type='shooter';
  if(tw('heavy')&&r<.34) type='tank';
  if(tw('gunmen')) type='shooter';
  if(type==='grunt'&&!at&&ETY._pick){ const t2=ETY._pick(k); if(t2) type=t2; }
  if(at&&at.type) type=at.type;
  if(at&&at.boss) type='tank';
  let x, y, entry=null, leap=at&&at.leap||0;
  if(at){ x=at.x; y=at.y; entry=at.entry||null; }
  else if(MAP.spawns&&MAP.spawns.length){
    const pool=MAP.spawns.filter(s=>!(s.track&&G.train));
    let tot=0; for(const sp of pool) tot+=sp.w||1; let roll=Math.random()*tot, sp=pool[0];
    for(const c of pool){ roll-=c.w||1; if(roll<=0){ sp=c; break; } }
    if(SM&&SM.spawn&&SM.spawn(sp)) return;
    if(sp.canopy){ canopyDrop(); return; }
    if(sp.balcony){ spawnEnemy({x:rnd(112,280),y:rnd(124,136),z:44,vz:20,src:'balcony'}); return; }
    if(sp.booth) light(318,120,40,[255,200,160],.9,.3);
    if(sp.track){ x=rnd(70,330); y=60; entry={x:x+rnd(-6,6),y:rnd(88,96)}; for(let i=0;i<3;i++) dust(x,y); }
    else if(sp.water){ x=rnd(112,288); y=70; entry={x:x+rnd(-6,6),y:rnd(88,98)}; sparks(x,y-2,9,[120,220,255]); sfx('splash'); }
    else { x=sp.x+rnd(-4,4); y=sp.y; entry={x:sp.ex+rnd(-8,8),y:sp.ey+rnd(-3,3)}; leap=sp.leap||0; }
    if(sp.vault){ landIn(spawnEnemy({x:sp.x,y:sp.y,z:9,vz:70})); return; }
    if(sp.drop){ landIn(spawnEnemy({x:sp.x,y:sp.y,z:sp.drop,vz:15})); return; }
    if(sp.house) light(x,y-12,42,[255,190,120],.9,.3);
    if(sp.bridge) light(x-30,y,36,[255,190,110],.7,.3);
    if(sp.apt!=null){ G.doors[sp.apt]=1.3; light(x,y-10,46,[255,170,90],1,.4); for(let i=0;i<8;i++) dust(x+rnd(-8,8),y+2); sfx('bang'); G.shake=Math.max(G.shake,2); }
    if(sp.backstage){ light(x,y-10,40,[170,120,255],.9,.3); }
    if(sp.alley){ light(x,y-8,40,[255,80,200],.9,.3); sparks(x,y-10,6,[255,150,230]); }
    if(sp.hall&&MAP.hallFx){ const f=MAP.hallFx; light(f.x,f.y+12,60,[255,170,90],1,.35); }
    if(sp.bamboo) sparks(Math.min(x,380),y-6,10,[230,245,255]);
    if(sp.door&&MAP.doorFx){ const f=MAP.doorFx; light(f.x,f.y+14,46,f.c,1,.35); sparks(f.x+4,f.y+16,6,[220,170,255]); }
    if(sp.gate&&MAP.gate){ light(MAP.gate.x,MAP.gate.y+8,64,[255,60,130],1,.4); sparks(MAP.gate.x,MAP.gate.y+14,10,[255,120,200]); burstPetals(MAP.gate.x,MAP.gate.y+14,40,90); }
  } else {
    const s=Math.random();
    if(s<.45){ x=W+10; y=rnd(WALK.y0+6,WALK.y1-6); }
    else if(s<.78){ x=rnd(96,360); y=WALK.y0-16; }
    else { x=WALK.x0-14; y=rnd(84,104); }
  }
  const e={type,slot:type,x,y,vx:0,vy:0,face:x>G.p.x?-1:1,anim:Math.random(),hp:type==='tank'?3:1,big:type==='tank',state:'enter',cd:rnd(.4,1),hitT:0,kx:0,ky:0,pose:'idle',moving:false,
    spd:type==='tank'?30:type==='shooter'?38:rnd(44,58), spr:SPR[type]||(type==='hacker'?SPR.shooter:pick(SPR.grunts)), entry, var:(Math.random()*3)|0};
  if(at&&at.z){ e.z=at.z; e.vz=at.vz||0; e.state='drop'; }
  if(at&&at.src) e.src=at.src;
  if(leap&&entry&&!e.z) e.leap=leap;
  if(at&&at.boss){ e.boss=true; e.hp=e.maxHp=at.hp||10; e.scale=1.38; e.spd=36; G.boss=e; }
  if(ETY[type]&&ETY[type].init) ETY[type].init(e,at||{});
  G.enemies.push(e); G.spawned++;
  if(e.boss) G.timers.push({t:1.2,fn:()=>taunt(e,'boss',true)});
  else if(Math.random()<.3) G.timers.push({t:rnd(.4,1.2),fn:()=>taunt(e,e.big?'heavy':'enter')});
  return e;
}
/* ---------- taunts: short Japanese speech bubbles ---------- */
const TAUNT={
  enter:['殺せ!','いたぞ!','囲め!','逃がすな!','かかれ!','やっちまえ!','首を取れ!','一人だけだ!'],
  aim:['撃て!','死ね!','動くな!','狙え!'],
  atk:['おらぁ!','死ねぇ!','くたばれ!'],
  fear:['ひっ…!','下がれ!','嘘だろ…','速すぎる!'],
  monster:['化け物だ!','化け物め!','助けてくれ!'],
  gloat:['ざまあみろ!','終わりだ','弱いな','次は誰だ?'],
  heavy:['潰してやる!','来い!'],
  boss:['首をもらう!','鬼将軍だ!'],
  shield:['通さん!','無駄だ!','盾を見ろ!'],
  overload:['一緒に来い!','ドカンだ!','止められるか!'],
  lancer:['串刺しだ!','届くぞ!','間合いが違う!'],
  hacker:['起動!','行け、ドローン!','ハック完了!']
};
NR.TAUNT_TEXT=Object.values(TAUNT).flat().join('');
function taunt(e,kind,force){
  if(NR.settings&&NR.settings.taunts===false) return;
  if(!e||e.holo||e.phantom||e.dead||(RUN.mode==='dojo'&&!(G.dojo&&G.dojo.spar))) return;
  if(!force&&(G.tauntT>0||G.bubbles.length>=2)) return;
  if(G.bubbles.some(b=>b.e===e)) return;
  if(e.type==='shinobi'||e.type==='drone') return;
  const L=(kind==='enter'&&TAUNT[e.type])||TAUNT[kind]; G.bubbles.push({e,text:pick(L),t:0,dur:kind==='gloat'?2.6:1.5,hot:kind!=='fear'&&kind!=='monster'});
  G.tauntT=rnd(1.4,2.4);
}
function updBubbles(rdt){ G.tauntT-=rdt; for(const b of G.bubbles) b.t+=rdt; G.bubbles=G.bubbles.filter(b=>b.t<b.dur&&!b.e.dead); }
function drawBubbles(){
  if(!G.bubbles.length||G.state!=='play') return; const d=R.d;
  for(const b of G.bubbles){
    const e=b.e, fr=frameFor(e), hh=fr.img.height/fr.res*(e.scale||1);
    const [sx,sy,sc]=R.toScreen(e.x,e.y-(e.z||0)-hh-2), fs=Math.max(11,6*sc), pad=fs*.32;
    d.font=fs+'px "DotGothic16","MS Gothic",monospace'; d.textBaseline='middle'; d.textAlign='center';
    const tw2=d.measureText(b.text).width, bw=tw2+pad*2.2, bh=fs+pad*1.5;
    const pop=b.t<.14?.55+.45*Math.sin(b.t/.14*Math.PI/2)*1.08:1, fade=Math.min(1,(b.dur-b.t)/.25);
    const cx=Math.max(bw/2+4,Math.min(d.canvas.width-bw/2-4,sx)), by=sy-bh-fs*.35;
    const jit=b.hot&&b.t<.4?(Math.random()-.5)*fs*.06:0;
    d.save(); d.globalAlpha=fade; d.translate(cx+jit,by+bh); d.scale(pop,pop); d.translate(0,-bh);
    const k=Math.max(2,fs*.14), x0=-bw/2, x1=bw/2, tx=Math.max(x0+2*k,Math.min(x1-2*k,sx-cx));
    const shape=o=>{ d.beginPath(); d.moveTo(x0+k,-o); d.lineTo(x1-k,-o); d.lineTo(x1+o,k); d.lineTo(x1+o,bh-k); d.lineTo(x1-k,bh+o);
      d.lineTo(tx+k*.9+o,bh+o); d.lineTo(tx-k*.3,bh+k*1.8+o*1.6); d.lineTo(tx-k*.8-o,bh+o); d.lineTo(x0+k,bh+o); d.lineTo(x0-o,bh-k); d.lineTo(x0-o,k); d.closePath(); d.fill(); };
    d.fillStyle='#120e1c'; shape(k*.6);
    d.fillStyle=b.hot?'#fff1f4':'#eef2ff'; shape(0);
    d.fillStyle=b.hot?'#c4102e':'#2a2440'; d.fillText(b.text,0,bh/2+fs*.04);
    d.restore();
  }
  d.textAlign='start'; d.textBaseline='alphabetic';
}
function hurt(e,a,cause){
  if(SM&&SM.block&&SM.block(e,a,cause)) return;
  const TT=ETY[e.type]; if(TT&&TT.block&&TT.block(e,a,cause)) return;
  if(e.hp>1){ e.hp--; e.hitT=.09; const kb=e.boss?40:130; e.kx=Math.cos(a)*kb; e.ky=Math.sin(a)*kb;
    if(!e.boss||e.state!=='charge'){ e.state='stagger'; e.st=e.boss?.12:.3; e.pose='idle'; }
    sparks(e.x,e.y-8,7); light(e.x,e.y-6,30,[255,240,200],.8,.1); G.stop=Math.max(G.stop,.035); G.shake+=1.5; sfx('hit');
    if(e.boss&&e.hp===Math.ceil(e.maxHp/2)) taunt(e,'heavy',true); }
  else kill(e,a,cause);
}
/* record what kind of kill this was, for missions */
function noteKill(e,cause){
  const st=G.st; st.kills=G.kills; st.maxCombo=Math.max(st.maxCombo,G.combo); st.cause[cause]=(st.cause[cause]||0)+1;
  if(cause==='special'){ G.specialN++; st.specialMax=Math.max(st.specialMax,G.specialN); }
  if(e.src==='ship') st.shipKills++; if(e.src==='crate') st.crateSpawnKills++; if(e.src==='balcony') st.balconyKills++; if(e.src==='canopy') st.canopyKills++;
  if(MAP.ice&&onIce(e.x,e.y)) st.iceKills++;
  if(MAP.club&&clubDark()>.5) st.darkKills++;
  if(MAP.tea&&teaSil()>.8) st.silKills++;
  if(MAP.mud&&onMud(e.x,e.y)) st.mudKills++;
  if(MAP.hall&&G.tubes&&G.tubes.some(t=>t.dead>0)) st.outageKills++;
  if(SM&&SM.kill) SM.kill(e,cause,st);
  track();
}
function kill(e,a,cause){
  if(e.dead) return; e.dead=true;
  if(e.phantom){ if(cause==='slash'||cause==='gun'||cause==='wave') G.st.phantomsCut++; shatterPhantom(e); return; }
  if(e.holo){ holoBurst(e); dojoKill(e,cause); return; }
  G.kills++; G.combo++; G.comboT=1.7; noteKill(e,cause||'other'); G.special=Math.min(1,G.special+(e.big?.22:.08)*(tw('charge')?3:1));
  G.stop=Math.max(G.stop,e.big?.09:.055); G.shake=Math.min(8,G.shake+2.4+(G.combo>4?1:0));
  const TT=ETY[e.type];
  if(TT&&TT.mech){ sparks(e.x,e.y-(e.z||0),14,[255,170,90]); sparks(e.x,e.y-(e.z||0),6,[140,220,255]); light(e.x,e.y-6,34,[255,150,80],.8,.16); }
  else {
  R.pool(e.x+Math.cos(a)*5,e.y+1,e.big?8:6,e.big?3.5:2.5);
  { const fr=frameFor({...e,pose:'idle',moving:false,hitT:0}); addCorpse(fr,e.x+Math.cos(a)*4,e.y,Math.cos(a),false,e.scale); }
  bloodBurst(e.x,e.y,a,e.big?42:26); light(e.x,e.y-6,38,bloodStyle().light,.8,.16); }
  G.cheer=1.3; sfx('kill'); burstPetals(e.x,e.y-8,34,110); NR.buzz&&NR.buzz(G.combo>4?26:14);
  if(G.combo>=2){ const el=$('combo'); el.textContent='x'+G.combo; el.hidden=false; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  if(cause!=='clear'){ let nb=null, nd=80; for(const o of G.enemies){ if(o.dead||o.phantom||o.holo) continue; const d=Math.hypot(o.x-e.x,o.y-e.y); if(d<nd){ nd=d; nb=o; } }
    if(nb&&Math.random()<(G.combo>=6?.35:.18)) taunt(nb,G.combo>=6?'monster':'fear'); }
  if(e.boss){ G.boss=null; G.stop=.25; G.flash=.6; for(let i=0;i<3;i++) bloodBurst(e.x,e.y,a+rnd(-1,1),30); }
  if(RUN.mode==='tower'&&G.goal&&!G.cleared){ if(G.goal.type==='kill'&&G.kills>=G.goal.n) floorClear(); if(e.boss) floorClear(); }
  if(G.dojo&&G.dojo.spar) dojoEvent('spar');
  if(TT&&TT.died) TT.died(e,a,cause);
}
function strike(e){
  const p=G.p, dx=p.x-e.x, dy=p.y-e.y, d=Math.hypot(dx,dy), reach=e.boss?37:e.big?30:25;
  G.slashes.push({x:e.x,y:e.y-CH*(e.scale||1),a:e.atkA,t:0,dur:.15,flip:false,r:e.boss?27:e.big?20:17,enemy:true});
  sfx('slash');
  if(e.phantom) return;
  if(p.alive&&p.inv<=0&&d<reach&&angDiff(Math.atan2(dy,dx),e.atkA)<1.25) killPlayer(e.atkA);
}
function updEnemy(e,dt){
  const p=G.p; e.anim+=dt; e.hitT-=dt;
  if(e.phantom){ e.life-=dt; if(e.fade<1) e.fade=Math.min(1,e.fade+dt*2.5); if(e.life<=0){ kill(e,0,'expire'); return; } }
  const dx=p.x-e.x, dy=p.y-e.y, d=Math.hypot(dx,dy)||1;
  if(e.state==='dummy'){
    e.moving=false; e.face=dx>=0?1:-1; if(e.fade<1) e.fade=Math.min(1,e.fade+dt*3);
    if(e.turret&&p.alive){ e.cd-=dt; if(e.cd<=0){ e.cd=1.7; const a=Math.atan2(dy,dx);
      G.bullets.push({x:e.x+Math.cos(a)*8,y:e.y+Math.sin(a)*6,vx:Math.cos(a)*105,vy:Math.sin(a)*105,friendly:false,life:3.2,soft:true});
      light(e.x+Math.cos(a)*10,e.y-6,30,[255,90,120],.9,.08); sfx('enemyshot'); } }
    return;
  }
  if(SM&&SM.enemy&&SM.enemy(e,dt,d,dx,dy)){ settle(e); return; }
  const TT=ETY[e.type];
  if(TT&&TT.pre&&TT.pre(e,dt,d,dx,dy)){ settle(e); return; }
  if(e.state==='cwind'){ e.wt-=dt; e.moving=false; e.pose='wind'; e.face=Math.cos(e.atkA)>=0?1:-1;
    if(e.wt<=0){ e.state='charge'; e.ct=.4; sfx('whoosh'); } return; }
  if(e.state==='charge'){ e.ct-=dt; e.moving=true; e.anim+=dt*2; e.x+=Math.cos(e.atkA)*270*dt; e.y+=Math.sin(e.atkA)*200*dt;
    if(Math.random()<dt*40) dust(e.x,e.y);
    if(p.alive&&p.inv<=0&&Math.hypot(p.x-e.x,p.y-e.y)<14) killPlayer(e.atkA);
    collide(e); if(e.ct<=0){ e.state='recover'; e.rt=.7; e.pose='idle'; } return; }
  if(e.state==='drop'){
    e.vz-=240*dt; e.z+=e.vz*dt; e.moving=false; e.face=dx>=0?1:-1;
    if(e.landTo){ const k=Math.min(1,dt*7); e.x+=(e.landTo.x-e.x)*k; e.y+=(e.landTo.y-e.y)*k; }
    if(e.z<=0){ e.z=0; e.state='chase'; e.cd=rnd(.3,.7); for(let i=0;i<6;i++) dust(e.x+rnd(-4,4),e.y); G.shake=Math.max(G.shake,1.2); sfx('land'); collide(e); }
    return;
  }
  if(e.state==='stagger'){ e.st-=dt; e.x+=e.kx*dt; e.y+=e.ky*dt; const fr=onIce(e.x,e.y)?.975:.86; e.kx*=fr; e.ky*=fr; e.moving=false; if(e.st<=0) e.state='chase'; }
  else if(e.state==='wind'){ e.wt-=dt; e.pose='wind'; e.moving=false; if(e.wt<=0){ strike(e); e.state='recover'; e.rt=e.big?.7:.55; e.pose='atk'; } }
  else if(e.state==='recover'){ e.rt-=dt; e.moving=false; if(e.rt<=0){ e.state='chase'; e.pose='idle'; e.cd=rnd(.2,.6); } }
  else if(e.state==='aim'){
    e.at-=dt; e.pose='atk'; e.moving=false;
    if(e.at>.25){ const ta=Math.atan2(dy,dx); let df=ta-e.aimA; df=Math.atan2(Math.sin(df),Math.cos(df)); e.aimA+=df*Math.min(1,dt*6); e.face=Math.cos(e.aimA)>=0?1:-1; }
    if(e.at<=0&&e.phantom){ sparks(e.x+Math.cos(e.aimA)*8,e.y-CH,6,[200,240,255]); sfx('clang'); e.state='chase'; e.pose='idle'; e.cd=rnd(1.8,2.8); }
    else if(e.at<=0){ const a=e.aimA; G.bullets.push({x:e.x+Math.cos(a)*8,y:e.y+Math.sin(a)*6,vx:Math.cos(a)*200,vy:Math.sin(a)*200,friendly:false,life:2.4});
      light(e.x+Math.cos(a)*10,e.y-6,36,C.red,1,.08); sfx('enemyshot'); e.state='chase'; e.pose='idle'; e.cd=rnd(1.8,2.8); }
  } else {
    let tx=0, ty=0, hk; e.pose='idle'; e.cd-=dt;
    /* still entering but already past its entry point and not inside yet (a gunman backing away can walk off the map): head for the middle */
    if(e.state==='enter'&&!e.entry&&!inside(e)){ const st=MAP.start||[192,130]; e.entry={x:st[0],y:st[1]}; }
    if(e.state==='enter'&&e.entry){ const ex=e.entry.x-e.x, ey=e.entry.y-e.y, ed=Math.hypot(ex,ey)||1; tx=ex/ed; ty=ey/ed;
      if(e.leap){ if(!e.leapD) e.leapD=ed; const k=clamp(1-ed/e.leapD,0,1); e.z=Math.sin(Math.PI*k)*e.leap; if(ed<4){ e.z=0; e.leap=0; dust(e.x,e.y); dust(e.x+3,e.y); sfx('land'); } }
      if(ed<4) e.entry=null; }
    else if(!p.alive){ tx=-dx/d*.3; ty=-dy/d*.3; }
    else if(TT&&TT.chase&&(hk=TT.chase(e,dt,d,dx,dy))!==undefined){ if(hk===true) return; tx=hk[0]; ty=hk[1]; }
    else if(e.type==='shooter'){
      const want=d>130?1:d<75?-1:0; tx=dx/d*want; ty=dy/d*want;
      const side=(e.anim%6<3)?1:-1; tx+=-dy/d*.45*side; ty+=dx/d*.45*side;
      if(e.cd<=0&&d<190&&inside(e)){ e.state='aim'; e.at=.9; e.aimA=Math.atan2(dy,dx); if(Math.random()<.3) taunt(e,'aim'); }
    } else {
      tx=dx/d; ty=dy/d; const reach=e.boss?29:e.big?24:19;
      if(e.boss&&d>60&&d<170&&e.cd<=0&&e.state==='chase'&&Math.random()<dt*.9){ e.state='cwind'; e.wt=.6; e.atkA=Math.atan2(dy,dx); e.moving=false; sfx('creak'); return; }
      if(d<reach&&e.cd<=0&&e.state==='chase'){ e.state='wind'; e.wt=e.boss?.5:e.big?.5:.36; e.atkA=Math.atan2(dy,dx); e.face=dx>=0?1:-1; e.moving=false; if(Math.random()<.1) taunt(e,'atk'); return; }
    }
    for(const o of G.enemies){ if(o===e||o.dead) continue; const ox=e.x-o.x, oy=e.y-o.y, od=Math.hypot(ox,oy); if(od<13&&od>0){ tx+=ox/od*.9; ty+=oy/od*.9; } }
    if(e.state!=='enter'&&MAP.holes) [tx,ty]=avoidHoles(e,tx,ty);
    const tl=Math.hypot(tx,ty);
    let tvx=0, tvy=0; if(tl>.05){ const m=Math.min(1,tl); tvx=tx/tl*e.spd*m; tvy=ty/tl*e.spd*m; }
    if(onIce(e.x,e.y)){ const k=Math.min(1,dt*2.2); e.vx+=(tvx-e.vx)*k; e.vy+=(tvy-e.vy)*k; }
    else if(tl>.05){ e.vx=tvx; e.vy=tvy; } else { e.vx*=.8; e.vy*=.8; }
    const mk=(onMud(e.x,e.y)?.55:1)*(e.leap&&e.state==='enter'?1.9:1), sk=SM&&SM.spd?SM.spd(e):1; e.x+=e.vx*dt*mk*sk; e.y+=e.vy*dt*mk*sk; e.moving=Math.hypot(e.vx,e.vy)>8;
    if(mk<1&&e.moving&&Math.random()<dt*8) mudSplash(e.x,e.y);
    if(Math.abs(dx)>3) e.face=dx>=0?1:-1;
    if(e.state==='enter'&&inside(e)&&!(e.leap&&e.entry)) e.state='chase';
    if(e.leapD&&e.state!=='enter'&&e.z>0){ e.z=Math.max(0,e.z-dt*90); if(e.z===0){ dust(e.x,e.y); sfx('land'); } }
  }
  if(MAP.ice&&e.state!=='chase'&&e.state!=='enter'&&e.state!=='stagger'&&e.state!=='drop'&&onIce(e.x,e.y)&&Math.hypot(e.vx,e.vy)>4){ e.x+=e.vx*dt; e.y+=e.vy*dt; const k=1-Math.min(1,dt*1.6); e.vx*=k; e.vy*=k; }
  if(e.state!=='enter') collide(e);
  if(TT&&TT.post) TT.post(e,dt);
}
/* whatever a map or enemy type did this frame, a grounded fighter ends it on the floor */
function settle(e){ if(!e.dead&&!e.drone&&e.state!=='enter'&&e.state!=='drop'&&!(e.z>2)) collide(e); }
function killPlayer(a){
  const p=G.p; if(!p.alive||G.cleared||G.over) return;
  if(RUN.mode==='dojo'){ dojoHit(a); return; }
  p.alive=false; p.roll=0;
  R.pool(p.x,p.y+1,7,3); { const fr=frameFor({...p,pose:'idle',moving:false,hitT:0}); addCorpse(fr,p.x+Math.cos(a)*3,p.y,Math.cos(a),true); }
  bloodBurst(p.x,p.y,a,40); light(p.x,p.y-6,60,bloodStyle().light,1,.4);
  G.stop=.14; G.shake=8; G.flash=.45; G.deadT=0; G.dieT=.0001; sfx('death'); sfx('slowmo'); NR.buzz&&NR.buzz([70,50,160]);
  G.bubbles=[];
  { let nb=null, nd=1e9; for(const o of G.enemies){ if(o.dead||o.phantom||o.holo) continue; const d=Math.hypot(o.x-p.x,o.y-p.y); if(d<nd){ nd=d; nb=o; } } if(nb) G.timers.push({t:.12,fn:()=>taunt(nb,'gloat',true)}); }
  if(RUN.mode==='stage'&&G.kills>best){ best=G.kills; G.newBest=true; try{ localStorage.setItem('neon-ronin-best-'+stageId,String(best)); }catch(e){} }
  if(RUN.mode==='stage'&&NR.leaderboard) NR.leaderboard.submit('stage:'+mapId,G.kills);
  recordEnd();
}
/* death and floor-clear camera: slow time, zoom on Ana */
function deathScale(t){ return t<1.4?.22:Math.min(1,.22+(t-1.4)*1.6); }
function camNow(){
  const p=G.p; if(!p) return null;
  if(!p.alive&&G.dieT>0){ const k=Math.min(1,G.dieT/.9), e=1-Math.pow(1-k,3); return {x:p.x,y:p.y-10,z:1+.8*e,v:.55*Math.min(1,G.dieT/.8)}; }
  if(G.cine){ const t=G.cine.t, k=Math.min(1,t/.6), e=1-Math.pow(1-k,3), out=t>2.2?Math.min(1,(t-2.2)/.5):0; return {x:G.cine.x,y:G.cine.y,z:1+.45*e*(1-out),v:.35*e*(1-out),vc:G.cine.vc||[255,170,40]}; }
  return null;
}

/* ---------- bodies: the last 20 stay on the ground, older ones fade out; blood stays forever ---------- */
const MAX_CORPSES=20;
function addCorpse(fr,x,y,dir,hero,sc){
  G.corpses.push({img:fr.img,res:fr.res/(sc||1),x,y,rot:dir>=0?Math.PI/2:-Math.PI/2,fade:1,hero:!!hero});
  let alive=G.corpses.filter(c=>!c.going&&!c.hero);
  while(alive.length>MAX_CORPSES){ alive[0].going=true; alive.shift(); }
}
function updCorpses(dt){
  for(const c of G.corpses) if(c.going) c.fade-=dt*1.6;
  G.corpses=G.corpses.filter(c=>c.fade>0);
}
function drawCorpses(s,sil){
  for(const c of G.corpses){
    const w=c.img.width/c.res, h=c.img.height/c.res, im=sil?NR.tint(c.img,'#05040b'):c.img;
    s.save(); s.globalAlpha=Math.max(0,Math.min(1,c.fade))*(sil||1); s.translate(Math.round(c.x*2)/2,Math.round(c.y*2)/2); s.rotate(c.rot);
    s.drawImage(im,-w/2,-h+3,w,h); s.restore();
  }
  s.globalAlpha=1;
}

/* ---------- train ---------- */
function trainSpeed(tr){ return tr.st==='in'?Math.max(0,1-tr.t/3):tr.st==='out'?Math.min(1,tr.t/2.6):0; }
function updTrain(dt){
  const T=MAP.train; if(!T) return;
  if(!G.train){
    G.trainT-=dt;
    if(G.trainT<2.4&&!G.warned){ G.warned=true; sfx('chime'); }
    if(G.trainT<=0&&G.p.alive){ G.train={x:-T.w-40,st:'in',t:0,open:false}; G.warned=false; sfx('rumble'); }
    return;
  }
  const tr=G.train; tr.t+=dt;
  if(tr.st==='in'){
    const k=Math.min(1,tr.t/3), e=1-Math.pow(1-k,3); tr.x=-T.w-40+(T.stopX+T.w+40)*e;
    if(k>=1){ tr.st='stop'; tr.t=0; }
  } else if(tr.st==='stop'){
    if(tr.t>.5&&!tr.open&&!tr.closed){
      tr.open=true; sfx('doors');
      const n=Math.min(8,3+Math.floor(G.kills/8));
      for(let i=0;i<n;i++){ const d=T.doors[i%T.doors.length];
        G.timers.push({t:.2+i*.3,fn:()=>{ if(!G.train||!G.p.alive||G.enemies.length>=18) return; const dx=G.train.x+d*T.w+rnd(-3,3);
          spawnEnemy({x:dx,y:T.y+1,entry:{x:dx+rnd(-6,6),y:rnd(90,104)}}); }}); }
    }
    if(tr.t>4.3&&tr.open){ tr.open=false; tr.closed=true; sfx('doors'); }
    if(tr.t>5){ tr.st='out'; tr.t=0; sfx('rumble'); }
  } else {
    const k=tr.t/2.6; tr.x=T.stopX+(W+40-T.stopX)*k*k;
    if(k>=1){ G.train=null; G.trainT=rnd(18,26); return; }
  }
  const sp=trainSpeed(tr);
  if(sp>.15){
    G.shake=Math.max(G.shake,sp*1.2);
    for(const e of G.enemies){ if(!e.dead&&e.y<74&&e.x>tr.x-4&&e.x<tr.x+T.w+6){ e.dead=false; kill(e,0,'train'); } }
  }
}

/* ---------- gunship ---------- */
function shipGeo(){
  const S=MAP.ship, s=G.ship; if(!S||!s) return null;
  const bob=Math.sin(G.time*2.3)*1.5, dx=s.x, dy=S.gy-S.alt-s.lift+bob;
  const sx=dx-S.door[0]*S.w, sy=dy-S.door[1]*S.h;
  return {sx,sy,dx,dy,lx:sx+S.lens[0]*S.w,ly:sy+S.lens[1]*S.h};
}
function updShip(dt){
  const S=MAP.ship; if(!S) return;
  if(!G.ship){
    G.shipT-=dt;
    if(G.shipT<=0&&G.p.alive){ G.ship={st:'in',t:0,hx:rnd(150,240),x:-100,lift:30,tx:192,ty:S.gy,n:0}; sfx('engine'); }
    return;
  }
  const s=G.ship; s.t+=dt;
  if(s.st==='in'){
    const k=Math.min(1,s.t/3), e=1-Math.pow(1-k,3); s.x=-100+(s.hx+100)*e; s.lift=(1-e)*30;
    if(k>=1){ s.st='hover'; s.t=0; s.n=Math.min(6,2+Math.floor(G.kills/10)); }
  } else if(s.st==='hover'){
    s.lift=0; G.shake=Math.max(G.shake,.35);
    if(!s.dropped&&s.t>.6){
      s.dropped=true;
      for(let i=0;i<s.n;i++) G.timers.push({t:.15+i*.45,fn:()=>{ if(!G.ship||!G.p.alive||G.enemies.length>=18) return;
        spawnEnemy({x:G.ship.x+rnd(-3,3),y:S.gy+rnd(-8,8),z:S.alt,src:'ship'}); }});
    }
    if(s.t>.6+s.n*.45+1.6){ s.st='out'; s.t=0; sfx('engine'); }
  } else {
    const k=s.t/2.4; s.x=s.hx+(W+130-s.hx)*k*k; s.lift=-k*k*40;
    if(k>=1){ G.ship=null; G.shipT=rnd(20,28); return; }
  }
  const p=G.p, wantX=p&&p.alive?p.x:s.x+20, wantY=p&&p.alive?p.y:S.gy+30, f=Math.min(1,dt*1.6);
  s.tx+=(wantX-s.tx)*f; s.ty+=(wantY-s.ty)*f;
}

/* ---------- crane container ---------- */
const CRATE_ALT=230;
function updCrate(dt){
  const K=MAP.crate; if(!K) return;
  if(!G.crate){
    G.crateT-=dt;
    if(G.crateT<=0&&G.p.alive){ G.crate={st:'drop',t:0,alt:CRATE_ALT,open:false,solid:false}; sfx('siren'); }
    return;
  }
  const c=G.crate; c.t+=dt;
  if(c.st==='drop'){
    const k=Math.min(1,c.t/2.6); c.alt=CRATE_ALT*(1-k*k);
    if(k>=1){
      c.alt=0; c.st='land'; c.t=0; c.solid=true;
      G.shake=Math.max(G.shake,7); sfx('slam'); NR.buzz&&NR.buzz(45);
      for(const q of K.footW) for(let i=0;i<5;i++) dust(q[0]+rnd(-6,6),q[1]+rnd(-2,2));
      let slamN=0; const crushed=(x,y)=>inPoly(x,y,K.footW)||nearestOnPoly(x,y,K.footW)[2]<3;
      for(const e of G.enemies){ if(!e.dead&&(e.z||0)<4&&crushed(e.x,e.y)){ kill(e,Math.PI/2,'crate'); slamN++; } }
      G.st.crateMax=Math.max(G.st.crateMax,slamN); track();
      const p=G.p; if(p.alive&&p.inv<=0&&crushed(p.x,p.y)) killPlayer(Math.PI/2);
      else if(p.alive) pushOut(p,K.footW);
      for(const e of G.enemies) if(!e.dead) collide(e);
    }
  } else if(c.st==='land'){
    if(c.t>.7){
      c.st='open'; c.t=0; c.open=true; sfx('creak');
      const n=Math.min(7,3+Math.floor(G.kills/9)), d=K.doorW;
      for(let i=0;i<n;i++) G.timers.push({t:.25+i*.32,fn:()=>{ if(!G.crate||!G.p.alive||G.enemies.length>=18) return;
        spawnEnemy({x:d[0]+3,y:d[1]+rnd(-2,2),entry:{x:d[0]+rnd(16,26),y:d[1]+rnd(-6,10)},src:'crate'}); }});
      c.hold=.25+n*.32+5;
    }
  } else if(c.st==='open'){
    if(c.t>c.hold){ c.st='lift'; c.t=0; c.solid=false; sfx('siren'); }
  } else {
    const k=Math.min(1,c.t/2.2); c.alt=CRATE_ALT*k*k;
    if(k>=1){ G.crate=null; G.crateT=rnd(18,26); }
  }
}
function drawCrateBody(s,K,c){
  const x=Math.round(K.sx*2)/2, y=Math.round((K.sy-c.alt)*2)/2;
  s.drawImage(c.open?K.o:K.c,x,y,K.w,K.h);
  s.strokeStyle='#2f3542'; s.lineWidth=.6; s.beginPath();
  K.attach.forEach((a,i)=>{ const ax=K.sx+a[0]*K.w, ay=K.sy-c.alt+a[1]*K.h, up=ay+8; s.moveTo(ax,ay); s.lineTo(ax+K.slope[i]*up,-8); });
  s.stroke();
}

/* ---------- bamboo sky: falling stalks, canopy drops, fireflies ---------- */
function initStalks(){ G.stalks=MAP.stalks.spots.map(([x,y])=>({x,y,state:'up',ang:0,dir:1,t:0,g:1})); }
function fellStalk(st,a){
  st.state='fall'; st.t=0; st.dir=Math.cos(a)>=0?1:-1; sfx('crack'); NR.buzz&&NR.buzz(12);
  for(let i=0;i<8;i++) G.parts.push({k:'s',x:st.x,y:st.y,z:rnd(4,16),vx:rnd(-40,40),vy:rnd(-15,15),life:.4,max:.4,c:[150,220,120]});
}
function leafFall(x,y,n){ for(let i=0;i<n;i++) G.parts.push({k:'l',x:x+rnd(-10,10),y:y+rnd(-4,4),z:rnd(30,80),vz:-rnd(35,60),vx:rnd(-8,8),ph:rnd(0,TAU),life:2.4,max:2.4,c:Math.random()<.5?'#5fa84a':'#86c56a'}); }
function updBamboo(dt){
  const S=MAP.stalks; if(!S||G.state!=='play') return;
  if(!G.stalks) initStalks();
  for(const st of G.stalks){
    if(st.state==='fall'){
      st.t+=dt; const k=Math.min(1,st.t/.6); st.ang=st.dir*Math.PI/2*k*k;
      if(k>=1){
        st.state='down'; st.t=0; st.regrow=rnd(15,19); G.shake=Math.max(G.shake,5); sfx('thud'); NR.buzz&&NR.buzz(35);
        let stN=0; const x0=st.x, x1=st.x+st.dir*66, lo=Math.min(x0,x1), hi=Math.max(x0,x1);
        for(const e of G.enemies){ if(!e.dead&&(e.z||0)<6&&e.x>lo-3&&e.x<hi+3&&Math.abs(e.y-st.y)<7){ kill(e,Math.PI/2,'bamboo'); stN++; } }
        G.st.stalkMax=Math.max(G.st.stalkMax,stN); track();
        const p=G.p; if(p.alive&&p.inv<=0&&p.x>lo-2&&p.x<hi+2&&Math.abs(p.y-st.y)<6) killPlayer(Math.PI/2);
        for(let i=0;i<22;i++){ const f=Math.random(); G.parts.push({k:'s',x:st.x+st.dir*66*f,y:st.y+rnd(-3,3),z:rnd(1,6),vx:rnd(-50,50),vy:rnd(-20,20),life:rnd(.3,.6),max:.6,c:Math.random()<.5?[120,200,100]:[170,230,140]}); }
        stampStalk(st);
      }
    } else if(st.state==='down'){ st.t+=dt; if(st.t>=st.regrow){ st.state='grow'; st.g=0; st.ang=0; } }
    else if(st.state==='grow'){ st.g=Math.min(1,st.g+dt/1.6); if(st.g>=1) st.state='up'; }
  }
  for(const c of G.canopy) c.t+=dt; G.canopy=G.canopy.filter(c=>c.t<c.dur);
  G.tock-=dt; if(G.tock<=0){ G.tock=rnd(7,10); sfx('tock'); const sp=MAP.bambooFx.spout; for(let i=0;i<4;i++) G.parts.push({k:'s',x:sp[0]+rnd(-2,2),y:sp[1],z:2,vx:rnd(-15,15),vy:rnd(-6,6),life:.3,max:.3,c:[160,220,255]}); }
}
function stampStalk(st){
  const S=MAP.stalks, d=R.dc; d.save(); d.translate(st.x,st.y); d.rotate(st.dir*Math.PI/2); d.globalAlpha=.95; d.drawImage(S.c,-S.bx*S.w,-S.h,S.w,S.h); d.restore(); d.globalAlpha=1;
}
/* someone is about to drop from the canopy: leaves fall and a shadow grows first */
function canopyDrop(){
  const P=area(); let x=0,y=0; for(let i=0;i<30;i++){ x=rnd(96,300); y=rnd(92,164); if(inPoly(x,y,P)&&Math.hypot(x-G.p.x,y-G.p.y)>30) break; }
  G.canopy.push({x,y,t:0,dur:.85}); leafFall(x,y,14); sfx('rustle');
  G.timers.push({t:.8,fn:()=>{ if(!G.p.alive) return; spawnEnemy({x,y,z:72,vz:-20,src:'canopy'}); leafFall(x,y,6); }});
}
function drawCanopyMarks(s){ for(const c of G.canopy){ const k=c.t/c.dur; s.fillStyle=`rgba(4,8,6,${.15+.4*k})`; s.beginPath(); s.ellipse(c.x,c.y,3+k*6,1.5+k*2.5,0,0,TAU); s.fill(); } }
function stalkXf(c,st){ c.translate(Math.round(st.x*2)/2,Math.round(st.y*2)/2); c.rotate(st.ang); if(st.state==='grow') c.scale(.4+.6*st.g,st.g); }
function drawStalk(s,st){
  const S=MAP.stalks;
  if(st.state==='up'){ s.fillStyle='rgba(2,6,4,.45)'; s.beginPath(); s.ellipse(st.x,st.y+1,5,1.6,0,0,TAU); s.fill(); }
  s.save(); stalkXf(s,st); s.drawImage(S.c,-S.bx*S.w,-S.h,S.w,S.h); s.restore();
}
function lanternPos(st){ const S=MAP.stalks, dx=(S.lantern[0]-S.bx)*S.w, dy=(S.lantern[1]-1)*S.h, c=Math.cos(st.ang), sn=Math.sin(st.ang), g=st.state==='grow'?st.g:1; return [st.x+(dx*c-dy*sn)*g, st.y+(dx*sn+dy*c)*g]; }
function bambooLights(dyn){
  if(!G.stalks) return; const t=G.time;
  for(const st of G.stalks){ if(st.state==='down') continue; const [lx,ly]=lanternPos(st); dyn.push({x:lx,y:ly+18,r:30,c:[255,180,100],i:(.45+.08*Math.sin(t*7+st.x))*(st.state==='grow'?st.g:1)}); }
}
function bambooEmissive(e,t){
  const S=MAP.stalks, F=MAP.bambooFx;
  for(const st of G.stalks||[]){ if(st.state==='down') continue; e.save(); stalkXf(e,st); e.globalAlpha=.85; e.drawImage(S.g,-S.bx*S.w,-S.h,S.w,S.h); e.restore(); }
  e.globalAlpha=1;
  // fireflies drifting through the clearing and over the stream
  for(let i=0;i<30;i++){ const zone=i<16?F.flies:[90,70,310,170], ph=i*2.3;
    const x=zone[0]+(zone[2]-zone[0])*(.5+.5*Math.sin(t*.13*(1+i%5*.2)+ph)), y=zone[1]+(zone[3]-zone[1])*(.5+.5*Math.sin(t*.17*(1+i%3*.3)+ph*1.7));
    const b=Math.max(0,Math.sin(t*(1.4+i%4*.4)+ph)); if(b<.2) continue; e.globalAlpha=b; e.fillStyle='#d8ff7a'; e.fillRect(x,y,1,1); }
  // light glinting on the stream
  const [x0,y0,x1,y1]=F.stream;
  for(let i=0;i<10;i++){ const ph=t*.6+i*1.9, x=x0+((i*23+t*12)%(x1-x0)), y=y0+((i*31)%(y1-y0)), a=Math.max(0,Math.sin(ph*3)); if(a<.4) continue; e.globalAlpha=a*.8; e.fillStyle='#a8e8ff'; e.fillRect(x,y,1.5,.5); }
  e.globalAlpha=1;
}

/* ---------- the corridor: dying lights, bursting doors, gang rushes ---------- */
function updHall(dt){
  const H=MAP.hall; if(!H||G.state!=='play') return;
  if(!G.tubes) G.tubes=H.tubes.map(()=>({dead:0,blip:0}));
  for(let i=0;i<5;i++) G.doors[i]=Math.max(0,G.doors[i]-dt);
  for(const tb of G.tubes){ tb.dead=Math.max(0,tb.dead-dt); tb.blip=Math.max(0,tb.blip-dt); if(!tb.dead&&Math.random()<dt*.35) tb.blip=rnd(.05,.25); }
  G.tubeT-=dt; if(G.tubeT<=0){ G.tubeT=rnd(9,14); const tb=pick(G.tubes.filter(x=>!x.dead)); if(tb){ tb.dead=rnd(4,6); sfx('buzz'); const i=G.tubes.indexOf(tb), T=H.tubes[i]; sparks((T[0]+T[1])/2,H.tubeY+2,10,[220,240,255]); } }
  if(!G.rush){ G.rushT-=dt; if(G.rushT<=0&&G.p.alive){ G.rush={side:Math.random()<.5?-1:1,warn:1.6,n:Math.min(8,5+Math.floor(G.kills/15))}; sfx('shout'); } }
  else if(G.rush.warn>0){ G.rush.warn-=dt; if(G.rush.warn<=0){ const r=G.rush, x=r.side<0?-12:W+12, ex=r.side<0?26:W-26;
      for(let i=0;i<r.n;i++) G.timers.push({t:i*.22,fn:()=>{ if(!G.p.alive||G.enemies.length>=18) return; spawnEnemy({x,y:rnd(114,134),entry:{x:ex+r.side*-rnd(0,20),y:rnd(114,134)}}); }});
      G.rush.done=r.n*.22+.5; } }
  else { G.rush.done-=dt; if(G.rush.done<=0){ G.rush=null; G.rushT=rnd(14,19); } }
}
function tubeI(i){ const tb=G.tubes&&G.tubes[i]; if(!tb) return 1; if(tb.dead>0) return tb.dead<.5&&Math.floor(G.time*20)%2?1:0; if(tb.blip>0) return Math.floor(G.time*30)%2?.15:1; return 1; }
function drawDoors(s){
  const H=MAP.hall;
  for(let i=0;i<H.doors.length;i++){ const o=G.doors[i]; if(o<=0) continue; const k=Math.min(1,o/.3), x=H.doors[i];
    s.fillStyle=`rgba(6,5,10,${.9*k})`; s.fillRect(x-H.doorHalf+1,H.doorTop+1,H.doorHalf*2-2,H.doorBot-H.doorTop-1);
    s.fillStyle=`rgba(255,170,90,${.18*k})`; s.fillRect(x-H.doorHalf+1,H.doorBot-4,H.doorHalf*2-2,4); }
}
function hallLights(dyn){
  const H=MAP.hall;
  H.tubes.forEach((T,i)=>{ const I=tubeI(i), cx=(T[0]+T[1])/2; dyn.push({x:cx,y:118,r:82,c:[215,235,255],i:.8*I},{x:cx,y:90,r:46,c:[215,235,255],i:.45*I}); });
  for(let i=0;i<H.doors.length;i++) if(G.doors[i]>0) dyn.push({x:H.doors[i],y:112,r:36,c:[255,170,90],i:.7*Math.min(1,G.doors[i])});
  const r=G.rush; if(r&&r.warn>0){ const x=r.side<0?0:W; dyn.push({x,y:122,r:90,c:[255,40,40],i:Math.floor(G.time*8)%2?.9:.45}); }
}
function hallEmissive(e,t){
  const H=MAP.hall;
  H.tubes.forEach((T,i)=>{ const I=tubeI(i); if(I<=0) return; e.globalAlpha=I; e.fillStyle='#eef7ff'; e.fillRect(T[0],H.tubeY-1,T[1]-T[0],2); e.globalAlpha=I*.35; e.fillRect(T[0]-2,H.tubeY-2,T[1]-T[0]+4,4); });
  e.globalAlpha=1;
  const r=G.rush; if(r&&r.warn>0){ e.fillStyle=`rgba(255,40,40,${Math.floor(t*8)%2?.5:.2})`; const x=r.side<0?0:W-14; e.fillRect(x,84,14,54); }
}

/* ---------- rain village: mud and hoverbike raids ---------- */
function onMud(x,y){ const M=MAP&&MAP.mud; if(!M) return false; for(const m of M){ const dx=(x-m[0])/m[2], dy=(y-m[1])/m[3]; if(dx*dx+dy*dy<1) return true; } return false; }
function mudSplash(x,y){ const c=MAP.mudColor||[96,74,52]; for(let i=0;i<2;i++) G.parts.push({k:'s',x:x+rnd(-3,3),y:y+rnd(-1,1),z:1,vx:rnd(-30,30),vy:rnd(-10,10),life:.3,max:.3,c}); }
function drawRipples(s){
  const M=MAP.mud;
  if(G.state==='play'||G.state==='title'){ for(const m of M) if(Math.random()<m[2]*m[3]/900){ const a=rnd(0,TAU), r=Math.sqrt(Math.random()); G.ripples.push({x:m[0]+Math.cos(a)*r*m[2]*.85,y:m[1]+Math.sin(a)*r*m[3]*.8,t:0}); } }
  s.lineWidth=.5;
  for(const r of G.ripples){ r.t+=1/60; const k=r.t/.6; s.strokeStyle=`rgba(170,195,230,${.5*(1-k)})`; s.beginPath(); s.ellipse(r.x,r.y,.5+k*3.5,.3+k*1.4,0,0,TAU); s.stroke(); }
  G.ripples=G.ripples.filter(r=>r.t<.6);
}
function updRaid(dt){
  const RD=MAP.raid; if(!RD||G.state!=='play') return;
  if(!G.raid){
    G.raidT-=dt;
    if(G.raidT<=0&&G.p.alive){
      const dir=Math.random()<.5?1:-1, n=Math.min(5,2+Math.floor(G.kills/12)), bikes=[];
      for(let i=0;i<n;i++) bikes.push({x:dir>0?-40-i*62:W+40+i*62,y:RD.y+rnd(-3,3),crash:false});
      G.raid={dir,warn:2.2,bikes}; sfx('raidhorn'); NR.buzz&&NR.buzz([30,60,30]);
    }
    return;
  }
  const r=G.raid;
  if(r.warn>0){ r.warn-=dt; if(r.warn<=.6&&!r.roar){ r.roar=true; sfx('bikes'); } return; }
  let live=false;
  for(const b of r.bikes){
    if(b.crash){ b.x+=b.vx*dt; b.vx*=Math.pow(.12,dt); b.spin+=dt*b.sd; b.ct-=dt;
      if(Math.random()<dt*30) sparks(b.x,b.y-4,1,[255,160,60]);
      if(b.ct>0) live=true; else if(!b.stamped){ b.stamped=true; stampWreck(b); }
      continue; }
    b.x+=r.dir*RD.speed*dt; if(r.dir>0?b.x<W+60:b.x>-60) live=true;
    if(b.x<-40||b.x>W+40) continue;
    for(const e of G.enemies){ if(!e.dead&&(e.z||0)<4&&Math.abs(e.x-b.x)<18&&Math.abs(e.y-b.y)<RD.half) kill(e,r.dir>0?0:Math.PI,'bike'); }
    const p=G.p; if(p.alive&&p.inv<=0&&Math.abs(p.x-b.x)<15&&Math.abs(p.y-b.y)<RD.half) killPlayer(r.dir>0?0:Math.PI);
    if(Math.random()<dt*26) G.parts.push({k:'s',x:b.x-r.dir*22,y:b.y+3,z:2,vx:-r.dir*rnd(40,90),vy:rnd(-12,12),life:.35,max:.35,c:onMud(b.x,b.y)?[96,74,52]:[255,150,60]});
    if(!b.shook&&p.alive&&Math.abs(p.x-b.x)<46){ b.shook=true; G.shake=Math.max(G.shake,2.5); NR.buzz&&NR.buzz(14); }
  }
  if(!live){ G.raid=null; G.raidT=rnd(15,20); }
}
/* cutting a rider off his bike counts as a kill; the bike spins out and stays on the road as a wreck */
function crashBike(b,a){
  if(b.crash) return; const RD=MAP.raid;
  b.crash=true; b.vx=G.raid.dir*RD.speed*.45; b.ct=1.2; b.spin=0; b.sd=(Math.random()<.5?-1:1)*rnd(5,8);
  G.kills++; G.combo++; G.comboT=1.7; G.special=Math.min(1,G.special+.15); noteKill({x:b.x,y:b.y},'rider');
  G.stop=Math.max(G.stop,.08); G.shake=Math.min(8,G.shake+4);
  bloodBurst(b.x,b.y,a,24); light(b.x,b.y-8,60,[255,150,60],1,.3); sparks(b.x,b.y-8,18,[255,190,90]);
  sfx('kill'); sfx('crash'); NR.buzz&&NR.buzz(30);
  if(G.combo>=2){ const el=$('combo'); el.textContent='x'+G.combo; el.hidden=false; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
}
function stampWreck(b){
  const RD=MAP.raid, d=R.dc;
  d.fillStyle='rgba(10,8,8,.55)'; d.beginPath(); d.ellipse(b.x,b.y+3,18,5,0,0,TAU); d.fill();
  d.save(); d.translate(b.x,b.y+2); d.rotate(b.spin*.08); d.globalAlpha=.9; d.drawImage(NR.tint(RD.c,'#2a2220'),-RD.w/2,-RD.h*.75,RD.w,RD.h*.75); d.globalAlpha=.7; d.drawImage(RD.c,-RD.w/2,-RD.h*.75,RD.w,RD.h*.75); d.restore(); d.globalAlpha=1;
}
function bikeImg(b,glow){ const RD=MAP.raid, right=G.raid.dir>0; return glow?(right?RD.g:RD.gf):(right?RD.c:RD.cf); }
function drawBike(s,b){
  const RD=MAP.raid, hover=b.crash?0:Math.sin(G.time*18+b.x*.1)*.6;
  if(b.x<-60||b.x>W+60) return;
  s.fillStyle='rgba(3,4,12,.45)'; s.beginPath(); s.ellipse(b.x,b.y+5,18,3.5,0,0,TAU); s.fill();
  s.save(); s.translate(Math.round(b.x*2)/2,Math.round((b.y+6+hover)*2)/2); if(b.crash) s.rotate(Math.sin(b.spin)*.5);
  s.drawImage(bikeImg(b,false),-RD.w/2,-RD.h,RD.w,RD.h); s.restore();
}
function villageLights(dyn){
  const t=G.time, RD=MAP.raid, r=G.raid;
  for(const l of MAP.lanternsV){ const n=Math.sin(t*6.7+l[0]*.2)*.5+Math.sin(t*11.9+l[1])*.5; dyn.push({x:l[0],y:l[1]+4,r:28,c:[255,185,110],i:.5+.1*n}); }
  const alarm=r&&r.warn>0, tw=MAP.tower;
  if(alarm||Math.floor(t*1.2)%2===0) dyn.push({x:tw[0],y:tw[1]+30,r:alarm?90:40,c:[255,40,40],i:alarm?(Math.floor(t*8)%2?.9:.3):.35});
  if(!r) return;
  if(alarm&&Math.floor(t*6)%2===0) for(const x of [60,190,320]) dyn.push({x,y:RD.y,r:44,c:[255,120,40],i:.6});
  if(alarm){ const ex=r.dir>0?0:W; dyn.push({x:ex,y:RD.y,r:90,c:[255,90,60],i:Math.min(1,(2.2-r.warn)/2)}); }
  for(const b of r.bikes){ if(b.x<-60||b.x>W+60) continue; if(b.crash){ dyn.push({x:b.x,y:b.y,r:40,c:[255,140,50],i:.7*Math.max(0,b.ct)}); continue; }
    dyn.push({x:b.x+r.dir*44,y:b.y,r:56,c:[255,70,60],i:.6},{x:b.x,y:b.y+5,r:26,c:[255,140,40],i:.5}); }
}
function villageEmissive(e,t){
  const RD=MAP.raid, r=G.raid, tw=MAP.tower, v=MAP.visor;
  // scarecrow visor sweeps, watchtower beacon
  e.fillStyle='#7ff6ff'; e.globalAlpha=.6+.4*Math.sin(t*2.2); e.fillRect(v[0]-2+Math.sin(t*.9)*1.5,v[1]-.5,2,1);
  const alarm=r&&r.warn>0; e.globalAlpha=alarm?(Math.floor(t*8)%2?1:.3):(.5+.5*Math.sin(t*3)); e.fillStyle='#ff4040'; e.beginPath(); e.arc(tw[0],tw[1],2.2,0,TAU); e.fill();
  e.globalAlpha=1;
  if(!r) return;
  if(r.warn>0){ const on=Math.floor(t*6)%2===0; e.save(); e.setLineDash([5,4]); e.lineDashOffset=-t*40*r.dir; e.lineWidth=1; e.strokeStyle=on?'rgba(255,120,40,.9)':'rgba(255,170,60,.45)';
    for(const sd of [-RD.half-1,RD.half+1]){ e.beginPath(); e.moveTo(0,RD.y+sd); e.lineTo(W,RD.y+sd); e.stroke(); } e.restore(); }
  for(const b of r.bikes){ if(b.x<-60||b.x>W+60) continue; const hover=b.crash?0:Math.sin(G.time*18+b.x*.1)*.6;
    e.save(); e.translate(Math.round(b.x*2)/2,Math.round((b.y+6+hover)*2)/2); if(b.crash){ e.rotate(Math.sin(b.spin)*.5); e.globalAlpha=Math.max(0,b.ct); }
    e.drawImage(bikeImg(b,true),-RD.w/2,-RD.h,RD.w,RD.h); e.restore(); e.globalAlpha=1;
    if(!b.crash){ const hx=b.x+(r.dir>0?RD.head[0]-.5:.5-RD.head[0])*RD.w, hy=b.y+6-RD.h+RD.head[1]*RD.h;
      const g=e.createLinearGradient(hx,hy,hx+r.dir*60,hy+4); g.addColorStop(0,'rgba(255,90,80,.45)'); g.addColorStop(1,'rgba(255,90,80,0)');
      e.fillStyle=g; e.beginPath(); e.moveTo(hx,hy-1); e.lineTo(hx+r.dir*60,hy-6); e.lineTo(hx+r.dir*60,hy+12); e.lineTo(hx,hy+1.5); e.closePath(); e.fill(); }
  }
}

/* ---------- blue lantern teahouse: silhouette fight ---------- */
function teaSil(){
  if(!MAP||!MAP.tea||!G.tea) return 0; const c=G.tea;
  if(c.phase==='rise'){ const k=c.t2/1.1; return (Math.floor(c.t2*14)%3===0?.2:1)*k*k*.85; }
  if(c.phase==='sil') return 1;
  if(c.phase==='fall') return Math.max(0,1-c.t2/.7);
  return 0;
}
function updTea(dt){
  if(!MAP.tea||G.state!=='play') return; const c=G.tea;
  if(c.phase==='idle'){ c.t-=dt; if(c.t<=0&&G.p.alive){ c.phase='rise'; c.t2=0; sfx('drumroll'); } }
  else if(c.phase==='rise'){ c.t2+=dt; if(c.t2>=1.1){ c.phase='sil'; c.t2=0; c.drum=.46; c.beat=0;
      G.flash=Math.max(G.flash,.5); G.shake=Math.max(G.shake,3); sfx('taiko'); NR.buzz&&NR.buzz(40);
      const n=Math.min(5,2+Math.floor(G.kills/10));
      for(let i=0;i<n;i++) G.timers.push({t:.25+i*.4,fn:()=>{ if(!G.p.alive||G.enemies.length>=16) return; spawnEnemy({x:rnd(112,280),y:rnd(124,136),z:44,vz:20,src:'balcony'}); }}); } }
  else if(c.phase==='sil'){ c.t2+=dt; c.drum-=dt; if(c.drum<=0){ c.drum=.46; sfx(c.beat++%4===3?'taikoHi':'taiko'); } if(c.t2>=5.6){ c.phase='fall'; c.t2=0; } }
  else { c.t2+=dt; if(c.t2>=.7){ c.phase='idle'; c.t=rnd(16,21); } }
}
/* the screens flood the room with blue and every fighter becomes a black shape */
function teaWash(k){
  const s=R.s; s.save();
  s.globalCompositeOperation='multiply'; s.globalAlpha=k; s.fillStyle='rgb(60,105,200)'; s.fillRect(0,0,W,H);
  s.globalCompositeOperation='screen'; s.globalAlpha=k*.92;
  const g=s.createLinearGradient(0,0,0,H); g.addColorStop(0,'rgb(175,218,255)'); g.addColorStop(.55,'rgb(95,160,250)'); g.addColorStop(1,'rgb(40,90,200)');
  s.fillStyle=g; s.fillRect(0,0,W,H); s.restore();
  drawCorpses(s,k);
  const who=G.enemies.slice(); if(G.p&&G.p.alive&&G.state!=='title') who.push(G.p);
  who.sort((a,b)=>a.y-b.y); for(const e of who) drawEnt(s,e,k);
  s.fillStyle='#05040b'; s.globalAlpha=k; for(const q of G.parts) if(q.k==='b') s.fillRect(Math.round(q.x),Math.round(q.y-q.z),q.s,q.s); s.globalAlpha=1;
}
function teaLights(dyn){
  const T=MAP.tea, t=G.time, k=teaSil();
  for(const l of T.lanterns){ const n=Math.sin(t*7.1+l[0]*.3)*.5+Math.sin(t*12.7+l[1])*.5; dyn.push({x:l[0],y:l[1]+6,r:20,c:[255,185,110],i:(.4+.08*n)*(1-k)}); }
  dyn.push({x:T.guitar[0],y:T.guitar[1],r:20,c:[255,60,200],i:.35+.2*Math.sin(t*3)});
}
function teaEmissive(e,t){
  const T=MAP.tea, F=T.floor, k=teaSil();
  // glass floor: a slow ripple of light, flooding bright during the silhouette
  for(let i=0;i<F.cols;i++) for(let j=0;j<F.rows;j++){
    const w=Math.max(0,Math.sin(t*1.6-i*.55-j*.35)), a=Math.max(.04+.13*w*w,.36*k); if(a<.03) continue;
    const p0=quadPt(F,(i+.06)/F.cols,(j+.08)/F.rows), p1=quadPt(F,(i+.94)/F.cols,(j+.08)/F.rows), p2=quadPt(F,(i+.94)/F.cols,(j+.92)/F.rows), p3=quadPt(F,(i+.06)/F.cols,(j+.92)/F.rows);
    e.fillStyle=`rgba(160,215,255,${a})`; e.beginPath(); e.moveTo(p0[0],p0[1]); e.lineTo(p1[0],p1[1]); e.lineTo(p2[0],p2[1]); e.lineTo(p3[0],p3[1]); e.closePath(); e.fill();
  }
  // paper screens flare
  if(k>0){ e.fillStyle=`rgba(228,242,255,${.45*k})`; for(const r of T.screens) e.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]); }
  // koi in the tank
  const [x0,y0,x1,y1]=T.tank;
  for(let i=0;i<5;i++){ const sp=.28+i*.07, ph=t*sp+i*1.7, x=x0+3+(x1-x0-6)*(.5+.5*Math.sin(ph)), y=y0+5+i*5+Math.sin(t*1.3+i)*1.5, dir=Math.cos(ph)>=0?1:-1;
    e.globalAlpha=.9; e.fillStyle=i%2?'#ff9a50':'#fff2e6'; e.beginPath(); e.ellipse(x,y,2.4,1,0,0,TAU); e.fill();
    e.beginPath(); e.moveTo(x-dir*2,y); e.lineTo(x-dir*3.8,y-1.1); e.lineTo(x-dir*3.8,y+1.1); e.closePath(); e.fill();
    if(i%2===0){ e.fillStyle='#ff6a3a'; e.fillRect(x-.5,y-.5,1,.6); } }
  e.globalAlpha=1;
}

/* ---------- kagami hall: reflections, standing mirrors, mirror copies ---------- */
function initMirrors(){
  const M=MAP.smirror; if(!M){ G.mirrors=null; return; }
  G.mirrors=M.spots.map(([x,y])=>({x,y,broken:false,flash:0,
    seg:[[x-4.6,y-3.2],[x+7.2,y-5.5]], poly:[[x-6,y-5],[x+9,y-8],[x+9,y-3],[x-6,y+1]]}));
}
function phantomAlpha(e){ return Math.max(0,Math.min(1,e.fade))*(.8+.1*Math.sin(G.time*11+e.anim*5))*(e.life<1.2?e.life/1.2:1); }
function glassBurst(x,y,n){
  for(let i=0;i<n;i++){ const a=rnd(0,TAU), sp=rnd(40,170); G.parts.push({k:'s',x,y,z:rnd(4,CH+6),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.6,life:rnd(.25,.6),max:.6,c:Math.random()<.5?[200,240,255]:[255,170,240]}); }
  const d=R.dc; for(let i=0;i<n;i++){ d.fillStyle=Math.random()<.5?'rgba(200,235,255,.75)':'rgba(255,170,240,.6)'; d.fillRect(x+rnd(-10,10),y+rnd(-3,4),Math.random()<.3?1:.5,.5); }
}
function shatterPhantom(e){
  glassBurst(e.x,e.y,18); light(e.x,e.y-8,34,[180,235,255],.9,.18); sfx('shatter'); NR.buzz&&NR.buzz(8);
  G.stop=Math.max(G.stop,.03);
}
function breakMirror(m,a){
  m.broken=true; G.st.mirrorsBroken++; track(); glassBurst(m.x+1,m.y-2,40); for(let i=0;i<14;i++){ const aa=a+rnd(-.8,.8), sp=rnd(60,180); G.parts.push({k:'s',x:m.x,y:m.y-4,z:rnd(6,30),vx:Math.cos(aa)*sp,vy:Math.sin(aa)*sp*.6,life:rnd(.3,.7),max:.7,c:[230,245,255]}); }
  light(m.x,m.y-14,52,[255,170,240],1,.25); sfx('shatter'); G.shake=Math.max(G.shake,3); G.stop=Math.max(G.stop,.05); NR.buzz&&NR.buzz(30);
}
function segHit(px,py,a,b){ return segDist(px,py,a,b); }
/* intact mirrors reflect bullets like real mirrors; broken ones let them through */
function bounceMirror(b){
  for(const m of G.mirrors){
    if(m.broken||b.mcool>0) continue;
    const [a,c]=m.seg; if(segDist(b.x,b.y,a,c)>2.6) continue;
    const ex=c[0]-a[0], ey=c[1]-a[1], l=Math.hypot(ex,ey), nx=-ey/l, ny=ex/l, d=b.vx*nx+b.vy*ny;
    b.vx-=2*d*nx; b.vy-=2*d*ny; b.bounced=true; b.mcool=.12; b.x+=b.vx*.02; b.y+=b.vy*.02;
    m.flash=1; sparks(b.x,b.y,6,[230,245,255]); light(b.x,b.y,26,[230,240,255],.9,.1); sfx('clang');
  }
  if(b.mcool>0) b.mcool-=1/60;
}
function updMirrors(dt){
  if(!MAP.smirror||G.state!=='play') return;
  if(!G.mirrors) initMirrors();
  for(const m of G.mirrors) m.flash=Math.max(0,m.flash-dt*4);
  G.phFlash=Math.max(0,G.phFlash-dt*1.8); G.sweep+=dt;
  G.phT-=dt;
  if(G.phT<=0&&G.p.alive){
    G.phT=rnd(14,19); G.phFlash=1; sfx('mirror'); NR.buzz&&NR.buzz([15,30,15]);
    const n=Math.min(7,3+Math.floor(G.kills/10)), real=G.kills>=6?2:1;
    const sources=MAP.panels.map(P=>({x:(P.x0+P.x1)/2,y:84,ex:0,ey:rnd(98,108),panel:true})).concat(G.mirrors.filter(m=>!m.broken).map(m=>({x:m.x,y:m.y+3,ex:0,ey:m.y+14,m})));
    const pickN=pickSome(sources,Math.min(sources.length,n+real));
    pickN.forEach((src,i)=>G.timers.push({t:.35+i*.12,fn:()=>{
      if(!G.p.alive) return; if(src.m){ if(src.m.broken) return; src.m.flash=1; }
      const x=src.x+rnd(-3,3), entry={x:src.x+rnd(-8,8),y:src.ey};
      spawnEnemy({x,y:src.y,entry});
      const e=G.enemies[G.enemies.length-1];
      if(i>=real){ e.phantom=true; e.hp=1; e.life=rnd(8,10); e.fade=0; }
      sparks(x,src.y-14,6,[220,240,255]);
    }}));
  }
}
/* figures in the wall mirrors: real people only. Copies have no reflection */
function wallReflections(e){
  const P=MAP.panels; if(!P) return;
  const who=G.enemies.filter(en=>!en.dead&&!en.phantom&&(en.z||0)<2); if(G.p&&G.p.alive) who.push(G.p);
  e.save(); e.beginPath(); for(const p of P) e.rect(p.x0,p.y0,p.x1-p.x0,p.y1-p.y0); e.clip();
  for(const en of who){
    const fr=frameFor(en), k=Math.max(.55,.92-(en.y-86)*.0032), fy=77-(en.y-86)*.17;
    const w=fr.img.width/fr.res*k, h=fr.img.height/fr.res*k;
    e.globalAlpha=.95; e.drawImage(fr.img,en.x-w/2,fy-h,w,h);
  }
  e.restore(); e.globalAlpha=1;
}
function floorReflections(s){
  const who=G.enemies.filter(en=>!en.dead&&!en.phantom&&(en.z||0)<2); if(G.p&&G.p.alive&&G.state!=='title') who.push(G.p);
  s.save(); s.beginPath(); const P=MAP.poly; P.forEach((q,i)=>i?s.lineTo(q[0],q[1]):s.moveTo(q[0],q[1])); s.closePath(); s.clip();
  s.globalAlpha=.2;
  for(const en of who){ const fr=frameFor(en), w=fr.img.width/fr.res, h=fr.img.height/fr.res;
    s.save(); s.translate(Math.round(en.x*2)/2,Math.round(en.y*2)/2+1); s.scale(1,-.8); s.drawImage(fr.img,-w/2,-h+1,w,h); s.restore(); }
  s.restore(); s.globalAlpha=1;
}
function drawStandMirror(s,m){
  const M=MAP.smirror; s.drawImage(m.broken?M.b:M.c,m.x-M.w/2,m.y-M.h+1,M.w,M.h);
}
function mirrorEmissive(e,t){
  const P=MAP.panels;
  wallReflections(e);
  // a slow light streak sweeping across the wall mirrors, and a white flare when copies come out
  e.save(); e.beginPath(); for(const p of P) e.rect(p.x0,p.y0,p.x1-p.x0,p.y1-p.y0); e.clip();
  const sx=((G.sweep*60)%420)-40; const g=e.createLinearGradient(sx-14,0,sx+14,0); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(.5,'rgba(255,255,255,.55)'); g.addColorStop(1,'rgba(255,255,255,0)');
  e.fillStyle=g; e.beginPath(); e.moveTo(sx-14,77); e.lineTo(sx+4,40); e.lineTo(sx+18,40); e.lineTo(sx,77); e.closePath(); e.fill();
  if(G.phFlash>0){ e.globalAlpha=G.phFlash*(Math.floor(t*30)%2?.9:.4); e.fillStyle='#f4fbff'; for(const p of P) e.fillRect(p.x0,p.y0,p.x1-p.x0,p.y1-p.y0); }
  e.restore(); e.globalAlpha=1;
  const M=MAP.smirror;
  for(const m of G.mirrors||[]){ const x=m.x-M.w/2, y=m.y-M.h+1;
    e.globalAlpha=m.broken?(Math.random()<.18?.15:.7):.85; e.drawImage(m.broken?M.bg:M.g,x,y,M.w,M.h);
    if(m.flash>0&&!m.broken){ e.globalAlpha=m.flash*.8; e.drawImage(NR.tint(M.c,'#ffffff'),x,y,M.w,M.h); } }
  e.globalAlpha=1;
  // copies shimmer
  for(const en of G.enemies){ if(!en.phantom||en.dead) continue; const fr=frameFor(en), q=placeOf(fr,en.x,en.y);
    e.globalAlpha=phantomAlpha(en)*(.12+.1*Math.sin(G.time*7+en.anim*3)); e.drawImage(NR.tint(fr.img,'#bff4ff'),q.x,q.y,q.w,q.h); }
  e.globalAlpha=1;
}

/* ---------- neo edo castle: laser grid, holo koi, crest ---------- */
function quadPt(Q,u,v){ const tx=Q.tl[0]+(Q.tr[0]-Q.tl[0])*u, ty=Q.tl[1]+(Q.tr[1]-Q.tl[1])*u, bx=Q.bl[0]+(Q.br[0]-Q.bl[0])*u, by=Q.bl[1]+(Q.br[1]-Q.bl[1])*u; return [tx+(bx-tx)*v, ty+(by-ty)*v]; }
function pickSome(arr,n){ const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; [a[i],a[j]]=[a[j],a[i]]; } return a.slice(0,n); }
/* beams are lines across the frame: rows run left to right, columns front to back */
function beamSeg(Q,b){ return b.row?[quadPt(Q,0,b.k),quadPt(Q,1,b.k)]:[quadPt(Q,b.k,0),quadPt(Q,b.k,1)]; }
function segDist(px,py,a,b){ const dx=b[0]-a[0], dy=b[1]-a[1], t=clamp(((px-a[0])*dx+(py-a[1])*dy)/((dx*dx+dy*dy)||1),0,1); return Math.hypot(px-(a[0]+dx*t),py-(a[1]+dy*t)); }
function updLaser(dt){
  const Q=MAP.lasers; if(!Q||G.state!=='play') return;
  if(!G.laser){
    G.laserT-=dt;
    if(G.laserT<=0&&G.p.alive){
      const k=G.kills, opts=['rows','cols']; if(k>=8) opts.push('sweep'); if(k>=15) opts.push('grid');
      const kind=pick(opts); let beams=[];
      if(kind==='rows') beams=pickSome([.16,.4,.64,.88],k>=20?3:2).map(v=>({row:true,k:v}));
      else if(kind==='cols') beams=pickSome([.1,.28,.5,.72,.9],k>=20?4:3).map(u=>({row:false,k:u}));
      else if(kind==='grid') beams=pickSome([.25,.5,.75],1).map(v=>({row:true,k:v})).concat(pickSome([.2,.5,.8],2).map(u=>({row:false,k:u})));
      else { const dir=Math.random()<.5?1:-1; beams=[{row:false,k:dir>0?0:1,sweep:dir}]; }
      G.laser={kind,beams,phase:'warn',t:0,warn:kind==='sweep'?1.2:1.5}; sfx('lockon');
    }
    return;
  }
  const L=G.laser; L.t+=dt;
  if(L.phase==='warn'){ if(L.t>=L.warn){ L.phase='fire'; L.t=0; sfx(L.kind==='sweep'?'hum':'zap'); G.shake=Math.max(G.shake,2.5); NR.buzz&&NR.buzz(30); } return; }
  const dur=L.kind==='sweep'?2.4:.5;
  if(L.kind==='sweep'){ const b=L.beams[0], f=Math.min(1,L.t/dur); b.k=b.sweep>0?f:1-f; }
  for(const b of L.beams){
    const [p0,p1]=beamSeg(Q,b);
    for(const e of G.enemies){ if(!e.dead&&(e.z||0)<4&&segDist(e.x,e.y,p0,p1)<3.4) kill(e,(b.row?Math.PI/2:0)+rnd(-.5,.5),'laser'); }
    const p=G.p; if(p.alive&&p.inv<=0&&segDist(p.x,p.y,p0,p1)<3.4) killPlayer(b.row?Math.PI/2:0);
    if(Math.random()<dt*20){ const end=Math.random()<.5?p0:p1; sparks(end[0],end[1],2,[255,90,90]); }
  }
  if(L.t>=dur){ G.laser=null; G.laserT=rnd(13,18); if(G.p.alive){ G.st.lasersSurvived++; track(); } }
}
function castleLights(dyn){
  const t=G.time, Q=MAP.lasers;
  dyn.push({x:194,y:44,r:92,c:[255,40,60],i:.42+.18*Math.sin(t*1.8)});
  for(const l of MAP.lanterns){ const n=Math.sin(t*7.3+l[0])*.5+Math.sin(t*13.1+l[1])*.5; dyn.push({x:l[0],y:l[1]+6,r:20,c:[255,180,100],i:.42+.08*n}); }
  if(Math.floor(t*1.6)%2===0) dyn.push({x:MAP.led[0],y:MAP.led[1],r:16,c:[255,40,40],i:.6});
  const L=G.laser; if(!L) return;
  for(const b of L.beams){ const [p0,p1]=beamSeg(Q,b); const on=L.phase==='fire', i=on?.85:(Math.floor(t*8)%2?.25:.1);
    for(const f of [.15,.5,.85]) dyn.push({x:p0[0]+(p1[0]-p0[0])*f,y:p0[1]+(p1[1]-p0[1])*f,r:on?40:26,c:[255,40,50],i}); }
}
function castleEmissive(e,t){
  const Q=MAP.lasers, L=G.laser, alarm=!!L, P=[Q.tl,Q.tr,Q.br,Q.bl];
  // energy pulses running round the cyan frame (red when the grid arms)
  const per=[], lens=[]; let tot=0; for(let i=0;i<4;i++){ const a=P[i], b=P[(i+1)%4], l=Math.hypot(b[0]-a[0],b[1]-a[1]); lens.push(l); tot+=l; }
  const speed=alarm?160:45;
  for(let k=0;k<7;k++){ let d=((t*speed+k*tot/7)%tot+tot)%tot, i=0; while(d>lens[i]){ d-=lens[i]; i++; } const a=P[i], b=P[(i+1)%4], f=d/lens[i];
    const x=a[0]+(b[0]-a[0])*f, y=a[1]+(b[1]-a[1])*f; e.fillStyle=alarm?'#ff5060':'#8ff8ff'; e.globalAlpha=.95; e.fillRect(x-1,y-.5,2,1);
    e.globalAlpha=.35; e.fillRect(x-(b[0]-a[0])/lens[i]*3-1,y-(b[1]-a[1])/lens[i]*3-.5,2,1); }
  e.globalAlpha=1;
  if(alarm){ e.strokeStyle=Math.floor(t*8)%2?'rgba(255,60,70,.75)':'rgba(255,60,70,.35)'; e.lineWidth=.8; e.beginPath(); P.forEach((q,i)=>i?e.lineTo(q[0],q[1]):e.moveTo(q[0],q[1])); e.closePath(); e.stroke(); }
  // the beams
  if(L) for(const b of L.beams){
    const [p0,p1]=beamSeg(Q,b);
    if(L.phase==='warn'){
      const on=Math.floor(t*10)%2===0; e.save(); e.setLineDash([3,3]); e.lineDashOffset=-t*30; e.strokeStyle=on?'rgba(255,60,70,.9)':'rgba(255,60,70,.35)'; e.lineWidth=.8;
      e.beginPath(); e.moveTo(p0[0],p0[1]); e.lineTo(p1[0],p1[1]); e.stroke(); e.restore();
    } else {
      const fl=.8+.2*Math.random();
      e.globalAlpha=.45*fl; e.strokeStyle='#ff2040'; e.lineWidth=3.5; e.beginPath(); e.moveTo(p0[0],p0[1]); e.lineTo(p1[0],p1[1]); e.stroke();
      e.globalAlpha=fl; e.strokeStyle='#ffd6dc'; e.lineWidth=1; e.beginPath(); e.moveTo(p0[0],p0[1]); e.lineTo(p1[0],p1[1]); e.stroke();
      e.globalAlpha=1;
    }
    e.fillStyle='#ff6070'; for(const q of [p0,p1]) e.fillRect(q[0]-1.5,q[1]-1.5,3,3);
  }
  // holographic koi swimming in the air over the zen garden
  const K=MAP.koi;
  for(let i=0;i<3;i++){
    const sp=.5+i*.17, ph=t*sp+i*2.1, x=K.x+Math.cos(ph)*K.rx*(1-i*.15), y=K.y+Math.sin(ph*1.3)*K.ry+Math.sin(t*2+i)*1.5-i*4;
    const hd=Math.atan2(Math.cos(ph*1.3)*1.3*K.ry,-Math.sin(ph)*K.rx), col=i===1?'255,150,230':'140,250,255';
    for(let tr=3;tr>=0;tr--){ const tp=ph-tr*.09, tx=K.x+Math.cos(tp)*K.rx*(1-i*.15), ty=K.y+Math.sin(tp*1.3)*K.ry+Math.sin((t-tr*.09)*2+i)*1.5-i*4;
      e.globalAlpha=tr?.12*(4-tr)/3:(.7+.3*Math.sin(t*12+i))*(Math.random()<.04?.3:1); e.fillStyle=`rgb(${col})`;
      if(tr){ e.fillRect(tx-1,ty-.5,2,1); continue; }
      e.save(); e.translate(tx,ty); e.rotate(hd); e.beginPath(); e.ellipse(0,0,3.6,1.4,0,0,TAU); e.fill();
      e.beginPath(); e.moveTo(-3,0); e.lineTo(-5.6,-1.8+Math.sin(t*14+i)*.6); e.lineTo(-5.6,1.8+Math.sin(t*14+i)*.6); e.closePath(); e.fill(); e.restore(); }
  }
  e.globalAlpha=1;
  if(Math.floor(t*1.6)%2===0){ e.fillStyle='#ff3040'; e.fillRect(MAP.led[0]-.5,MAP.led[1]-.5,1.5,1.5); }
  // the gate roof sits in front of the courtyard, so it hides beams and glow behind it
  if(MAP.fg){ e.globalCompositeOperation='destination-out'; for(const f of MAP.fg) e.drawImage(f.c,f.x,f.y,f.w,f.h); e.globalCompositeOperation='source-over'; }
}

/* ---------- club oni: beat, dance floor, mirror ball, blackout ---------- */
const BPM=124, BEAT=60/BPM;
const CLUB_COLS=[[255,50,200],[60,230,255],[170,90,255],[255,190,60]];
const club={t0:null,next:0,step:0,on:false,master:null};
/* the beat clock: follows the music when it plays, game time otherwise */
function beatNow(){
  if(club.on&&AC.ctx&&club.t0!=null) return Math.max(0,(AC.ctx.currentTime-club.t0)/BEAT);
  return G.time/BEAT;
}
function clubDark(){
  if(!MAP||!MAP.club) return 0; const c=G.club;
  if(c.phase==='dark') return 1;
  if(c.phase==='flicker'){ const k=Math.floor(c.t2*16); return (k*7919)%5<3?1:0; }
  if(c.phase==='return') return Math.max(0,1-c.t2/.18);
  return 0;
}
function clubNeon(){ if(MAP&&MAP.tea) return 1-teaSil()*.6; if(!MAP||!MAP.club) return 1; const d=clubDark(); return 1-d*.72; }
function updClub(dt){
  if(!MAP.club||G.state!=='play') return; const c=G.club;
  if(c.strobe>0) c.strobe-=dt;
  if(c.phase==='on'){ c.t-=dt; if(c.t<=0){ c.phase='flicker'; c.t2=0; sfx('powerdown'); NR.buzz&&NR.buzz([20,40,20,40,60]); } }
  else if(c.phase==='flicker'){ c.t2+=dt; if(c.t2>.75){ c.phase='dark'; c.t2=0; c.nextStrobe=rnd(.5,.8); } }
  else if(c.phase==='dark'){
    c.t2+=dt; c.nextStrobe-=dt;
    if(c.nextStrobe<=0){ c.strobe=.06; c.nextStrobe=rnd(.55,.95); sfx('strobe'); }
    if(c.t2>4.2){ c.phase='return'; c.t2=0; G.flash=Math.max(G.flash,.55); G.shake=Math.max(G.shake,4); sfx('powerup'); club.restart=true; NR.buzz&&NR.buzz(40); }
  } else if(c.phase==='return'){ c.t2+=dt; if(c.t2>.4){ c.phase='on'; c.t=rnd(18,24); } }
}
function floorPt(F,u,v){ const tx=F.tl[0]+(F.tr[0]-F.tl[0])*u, ty=F.tl[1]+(F.tr[1]-F.tl[1])*u, bx=F.bl[0]+(F.br[0]-F.bl[0])*u, by=F.bl[1]+(F.br[1]-F.bl[1])*u; return [tx+(bx-tx)*v, ty+(by-ty)*v]; }
/* how lit each tile is right now: a new pattern every bar, re-struck on every beat */
function tileLevel(i,j,b){
  const F=MAP.club.floor, bar=Math.floor(b/4), beat=Math.floor(b), f=b-beat, decay=Math.pow(1-f,1.6), pat=bar%4;
  const cx=(F.cols-1)/2, cy=(F.rows-1)/2;
  if(pat===0) return ((i+j+beat)%2===0)?decay:0;
  if(pat===1){ const r=Math.hypot(i-cx,(j-cy)*1.3), ring=(beat%4)*1.6; return Math.abs(r-ring)<1?decay:0; }
  if(pat===2){ const d=(i+j)%8; return d===(beat*2)%8||d===(beat*2+1)%8?decay:0; }
  const h=Math.sin(i*12.9898+j*78.233+beat*37.719)*43758.5453; return (h-Math.floor(h))>.72?decay:0;
}
function clubFloor(e,t){
  const C2=MAP.club, F=C2.floor, d=clubDark(), b=beatNow(), col=CLUB_COLS[Math.floor(b/4)%4];
  if(d<1){
    e.save(); e.globalAlpha=1-d;
    for(let i=0;i<F.cols;i++) for(let j=0;j<F.rows;j++){
      const lv=tileLevel(i,j,b); if(lv<.04) continue;
      const a=floorPt(F,(i+.06)/F.cols,(j+.08)/F.rows), b1=floorPt(F,(i+.94)/F.cols,(j+.08)/F.rows), c=floorPt(F,(i+.94)/F.cols,(j+.92)/F.rows), q=floorPt(F,(i+.06)/F.cols,(j+.92)/F.rows);
      e.fillStyle=`rgba(${col[0]},${col[1]},${col[2]},${.32*lv})`; e.beginPath(); e.moveTo(a[0],a[1]); e.lineTo(b1[0],b1[1]); e.lineTo(c[0],c[1]); e.lineTo(q[0],q[1]); e.closePath(); e.fill();
    }
    // mirror ball sparkles drifting across the room
    for(let k=0;k<14;k++){ const sp=ballSpot(k,t); e.globalAlpha=(1-d)*(.5+.5*Math.sin(t*9+k)); e.fillStyle=k%3===0?'#ffe6a0':k%3===1?'#a6f6ff':'#ffb0ec'; e.fillRect(sp.x,sp.y,1,1); }
    e.restore();
  }
}
function clubEmissive(e,t){
  const d=clubDark();
  drawBall(e,true);
  // in the dark you only see their eyes
  if(d>0) for(const en of G.enemies){ if(en.dead) continue; const fr=frameFor(en), hgt=fr.img.height/fr.res, y=en.y-(en.z||0)-hgt*.8, x=en.x+en.face*1.5;
    e.globalAlpha=d*(.8+.2*Math.sin(t*20+en.anim)); e.fillStyle='#ff2a3a'; e.fillRect(x-2,y,1.5,1); e.fillRect(x+.5,y,1.5,1); }
  e.globalAlpha=1;
}
function ballSpot(k,t){ const F=MAP.club.floor, cx=(F.tl[0]+F.br[0])/2, cy=(F.tl[1]+F.br[1])/2+4, a=t*.55+k*2.39996, r=48+((k*37)%60); return {x:cx+Math.cos(a)*r*1.25, y:cy+Math.sin(a)*r*.42}; }
function clubLights(dyn,d){
  if(d>=1) return; const b=beatNow(), col=CLUB_COLS[Math.floor(b/4)%4], f=b-Math.floor(b), k=1-d;
  const F=MAP.club.floor, cx=(F.tl[0]+F.br[0])/2, cy=(F.tl[1]+F.br[1])/2;
  dyn.push({x:cx,y:cy,r:110,c:col,i:(.25+.4*Math.pow(1-f,2))*k});
  for(let i=0;i<6;i++){ const sp=ballSpot(i*2,G.time); dyn.push({x:sp.x,y:sp.y,r:16,c:CLUB_COLS[i%4],i:.55*k}); }
}
function setClubLighting(d){
  if(!MAP.club||d<=0){ R.amb=MAP.amb||'rgb(150,150,200)'; R.staticMul=1; }
  else { const lerp=(a,b)=>Math.round(a+(b-a)*d); R.amb=`rgb(${lerp(150,14)},${lerp(150,12)},${lerp(200,28)})`; R.staticMul=1-d*.94; }
  if(SM&&SM.amb) SM.amb(R);
  if(tw('dark')){ R.amb='rgb(30,30,54)'; R.staticMul=Math.min(R.staticMul,.28); }
}
function drawBall(c,glow){
  const B=MAP.club.ball, sway=Math.sin(G.time*.8)*.04;
  c.save(); c.translate(B.x,B.y); c.rotate(sway);
  if(!glow){ c.strokeStyle='#3a3f52'; c.lineWidth=.8; c.beginPath(); c.moveTo(0,-B.h*B.cy); c.lineTo(0,-B.y-4); c.stroke(); }
  c.globalAlpha=glow?(1-clubDark()*.85)*(.6+.4*Math.sin(G.time*3)):1;
  c.drawImage(glow?B.g:B.c,-B.w*B.cx,-B.h*B.cy,B.w,B.h);
  c.restore(); c.globalAlpha=1;
}
/* a small synth club loop on the club stage; it cuts out with the power */
function clubMusic(){
  const want=!!(MAP&&MAP.club&&AC.on&&AC.ctx&&G.state==='play'&&!NR.paused&&!document.hidden&&G.club.phase!=='dark'&&G.club.phase!=='flicker');
  if(!want){ club.on=false; return; }
  const c=AC.ctx;
  if(!club.on||club.restart){ club.on=true; club.restart=false; club.t0=c.currentTime+.05; club.next=club.t0; club.step=0; }
  const BASS=[55,55,65.41,55,73.42,55,82.41,49];
  while(club.next<c.currentTime+.2){
    const t=club.next, st=club.step;
    try{
      if(st%2===0){ const o=c.createOscillator(), g=c.createGain(); o.type='sine'; o.frequency.setValueAtTime(150,t); o.frequency.exponentialRampToValueAtTime(42,t+.2); o.connect(g); g.connect(c.destination); env(g,t,.55,.004,.22); o.start(t); o.stop(t+.3); }
      else noise(t,'highpass',8000,7000,.05,.09);
      if(st%8===2||st%8===6) noise(t,'bandpass',1800,1200,.14,.2,.8);
      const o2=c.createOscillator(), f=c.createBiquadFilter(), g2=c.createGain(); o2.type='sawtooth'; o2.frequency.setValueAtTime(BASS[st%8],t);
      f.type='lowpass'; f.frequency.setValueAtTime(900,t); f.frequency.exponentialRampToValueAtTime(160,t+BEAT*.45); o2.connect(f); f.connect(g2); g2.connect(c.destination); env(g2,t,.12,.005,BEAT*.42); o2.start(t); o2.stop(t+BEAT*.5);
    }catch(e){}
    club.next+=BEAT/2; club.step++;
  }
}

/* ---------- scramble crossing: hovercar traffic ---------- */
const CAR_SPEED=470, WARN_T=1.9;
function laneDist(L,x,y){ const rx=x-L.a[0], ry=y-L.a[1]; return {s:rx*L.ux+ry*L.uy, d:Math.abs(rx*L.uy-ry*L.ux)}; }
function updTraffic(dt){
  const TR=MAP.traffic; if(!TR) return;
  if(!G.traffic){
    G.trafficT-=dt;
    if(G.trafficT<=0&&G.p.alive){
      const both=G.kills>25&&Math.random()<.3, first=(Math.random()*2)|0, n=1+(G.kills>12?1:0)+(G.kills>30?1:0);
      const runs=[{lane:first,warn:WARN_T,cars:[]}]; if(both) runs.push({lane:1-first,warn:WARN_T+1.3,cars:[]});
      for(const r of runs) for(let i=0;i<n;i++) r.cars.push({s:-45-i*95});
      G.traffic={runs}; sfx('horn');
    }
    return;
  }
  let live=false;
  for(const r of G.traffic.runs){
    const L=TR.lanes[r.lane];
    if(r.warn>0){ r.warn-=dt; live=true; if(r.warn<=.45&&!r.whoosh){ r.whoosh=true; sfx('whoosh'); } continue; }
    for(const c of r.cars){
      c.s+=CAR_SPEED*dt; if(c.s<L.len+60) live=true;
      if(c.s<-30||c.s>L.len+30) continue;
      const hit=(x,y)=>{ const q=laneDist(L,x,y); return q.d<12&&Math.abs(q.s-c.s)<28; };
      for(const e of G.enemies){ if(!e.dead&&(e.z||0)<4&&hit(e.x,e.y)){ kill(e,Math.atan2(L.uy,L.ux)+rnd(-.4,.4),'car'); G.traffic.hits=(G.traffic.hits||0)+1; G.st.carMax=Math.max(G.st.carMax,G.traffic.hits); track(); } }
      const p=G.p; if(p.alive&&p.inv<=0&&hit(p.x,p.y)) killPlayer(Math.atan2(L.uy,L.ux));
      if(Math.random()<dt*30){ const px=L.a[0]+L.ux*(c.s-30), py=L.a[1]+L.uy*(c.s-30); G.parts.push({k:'s',x:px+rnd(-4,4),y:py,z:2,vx:-L.ux*60,vy:-L.uy*60,life:.3,max:.3,c:[255,120,220]}); }
      if(!c.shook){ const q=laneDist(L,G.p.x,G.p.y); if(Math.abs(q.s-c.s)<60){ c.shook=true; G.shake=Math.max(G.shake,3); NR.buzz&&NR.buzz(20); } }
    }
  }
  if(!live){ G.traffic=null; G.trafficT=rnd(12,17); }
}
function carsOnScreen(){
  const TR=MAP.traffic, out=[]; if(!TR||!G.traffic) return out;
  for(const r of G.traffic.runs){ if(r.warn>0) continue; const L=TR.lanes[r.lane];
    for(const c of r.cars){ if(c.s<-50||c.s>L.len+50) continue; out.push({L,x:L.a[0]+L.ux*c.s,y:L.a[1]+L.uy*c.s}); } }
  return out;
}
function drawCar(s,car,glow){ const L=car.L; s.drawImage(glow?L.g:L.c,Math.round((car.x-L.w/2)*2)/2,Math.round((car.y-10-L.h/2)*2)/2,L.w,L.h); }

/* ---------- frozen shrine: ice and the bell ---------- */
function onIce(x,y){ const I=MAP&&MAP.ice; if(!I) return false; const dx=(x-I.cx)/I.rx, dy=(y-I.cy)/I.ry; return dx*dx+dy*dy<1; }
function ringBell(a){
  const B=MAP.bell, dir=Math.cos(a)<0?-1:1;
  if(G.bellCharge>=1){
    G.bellCharge=0; G.bellAmp=.55*dir; G.bellPh=0; sfx('bell'); G.shake=Math.max(G.shake,7); G.flash=Math.max(G.flash,.35);
    G.waves.push({x:B.x,y:B.hit[1]+6,r:0,hit:new Set()}); light(B.x,B.y+20,90,[120,240,255],1,.6);
    sparks(B.x,B.y+22,16,[160,245,255]); NR.buzz&&NR.buzz([40,30,90]);
  } else {
    G.bellAmp=(Math.abs(G.bellAmp)<.18?.18:Math.abs(G.bellAmp))*dir; G.bellPh=0; sfx('clang'); sparks(B.x,B.y+22,6,[255,230,160]);
  }
}
function updBell(dt){
  const B=MAP.bell; if(!B) return;
  G.bellCharge=Math.min(1,G.bellCharge+dt/B.cool); G.bellPh+=dt*6.5; G.bellAmp*=Math.exp(-dt*1.1);
  for(const w of G.waves){
    w.r+=270*dt;
    for(const e of G.enemies){ if(e.dead||w.hit.has(e)) continue; const dx=(e.x-w.x), dy=(e.y-w.y)/.55, d=Math.hypot(dx,dy); if(d<w.r){ w.hit.add(e); e.hp=1; kill(e,Math.atan2(e.y-w.y,e.x-w.x),'bell'); w.kills=(w.kills||0)+1; G.st.bellMax=Math.max(G.st.bellMax,w.kills); track(); } }
    for(const b of G.bullets){ if(!b.friendly&&Math.hypot(b.x-w.x,(b.y-w.y)/.55)<w.r){ b.life=0; sparks(b.x,b.y,4,[160,245,255]); } }
  }
  G.waves=G.waves.filter(w=>w.r<420);
}
function bellAngle(){ return G.bellAmp*Math.sin(G.bellPh); }

/* ---------- weather (rain + lightning) ---------- */
let drops=[], splashes=[], storm={next:6,bolt:0,thunder:-1};
function newDrop(q,any){ q=q||{}; q.x=rnd(-40,W+10); q.y=any?rnd(-20,H):rnd(-40,-6); q.gy=rnd(56,H+4);
  if(MAP&&MAP.snow){ q.v=rnd(14,34); q.ph=rnd(0,TAU); q.s=Math.random()<.3?1:.5; } else { q.v=rnd(250,330); q.len=rnd(5,9); } return q; }
function initRain(){ drops=[]; splashes=[]; for(let i=0;i<230;i++) drops.push(newDrop(null,true)); }
function updWeather(dt){
  if(!MAP) return;
  if(MAP.snow){ for(const q of drops){ q.ph+=dt*1.4; q.x+=(9+Math.sin(q.ph)*7)*dt; q.y+=q.v*dt; if(q.y>=q.gy||q.x>W+12) newDrop(q,false); } }
  if(MAP.rain){
    for(const q of drops){ q.x+=q.v*.16*dt; q.y+=q.v*dt; if(q.y>=q.gy){ if(Math.random()<.5) splashes.push({x:q.x,y:q.gy,t:.16}); newDrop(q,false); } }
    for(const s of splashes) s.t-=dt; splashes=splashes.filter(s=>s.t>0);
  }
  if(MAP.lightning){
    storm.next-=dt; storm.bolt=Math.max(0,storm.bolt-dt*5);
    if(storm.next<=0){
      const w=storm.synced?null:musicToBar(); /* lightning waits for the next bar line of the music */
      if(w!=null&&w>.03){ storm.next=w; storm.synced=true; }
      else { storm.synced=false; storm.next=rnd(7,14); storm.bolt=1; storm.second=rnd(.12,.22); storm.thunder=rnd(.35,1.1); }
    }
    if(storm.second>0){ storm.second-=dt; if(storm.second<=0) storm.bolt=Math.max(storm.bolt,.8); }
    if(storm.thunder>0){ storm.thunder-=dt; if(storm.thunder<=0) sfx('thunder'); }
  }
  rainAmbience();
}
function rainAmbience(){
  const kind=MAP&&(MAP.rain?'rain':MAP.snow?'snow':''), want=!!(kind&&AC.on&&AC.ctx&&!document.hidden);
  if(AC.rain&&AC.rain.kind!==kind){ try{ AC.rain.n.stop(); }catch(e){} AC.rain=null; }
  if(want&&!AC.rain){
    try{ const c=AC.ctx, len=c.sampleRate*3, b=c.createBuffer(1,len,c.sampleRate), d=b.getChannelData(0); for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
      const n=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain(); n.buffer=b; n.loop=true; f.type='lowpass'; f.frequency.value=kind==='snow'?420:1400; g.gain.value=kind==='snow'?.06:.05;
      n.connect(f); f.connect(g); g.connect(c.destination); n.start(); AC.rain={n,g,kind}; }catch(e){}
  } else if(!want&&AC.rain){ try{ AC.rain.n.stop(); }catch(e){} AC.rain=null; }
}

/* ---------- step ---------- */
function updateWorld(dt){
  updTrain(dt); updShip(dt); updCrate(dt); updBell(dt); updCorpses(dt); updTraffic(dt); updClub(dt); updLaser(dt); updMirrors(dt); updTea(dt); updRaid(dt); updBamboo(dt); updHall(dt);
  if(SM&&SM.update) SM.update(dt);
  if(ETY._update) ETY._update(dt);
  for(let i=G.timers.length-1;i>=0;i--){ const t=G.timers[i]; t.t-=dt; if(t.t<=0){ G.timers.splice(i,1); t.fn(); } }
  if(G.p.alive) G.p.hitT-=dt;
  for(const e of G.enemies) if(!e.dead) updEnemy(e,dt);
  G.enemies=G.enemies.filter(e=>!e.dead);
  for(const b of G.bullets){
    b.x+=b.vx*dt; b.y+=b.vy*dt; b.life-=dt;
    if(b.x<-10||b.x>W+10||b.y<-10||b.y>H+10) b.life=0;
    if(blocked(b.x,b.y)){ b.life=0; sparks(b.x,b.y,5); }
    if(G.mirrors&&b.life>0) bounceMirror(b);
    if(SM&&SM.bullet&&b.life>0) SM.bullet(b);
    if(b.life<=0) continue;
    if(b.friendly&&G.raid&&G.raid.warn<=0){ let hit=false; for(const k of G.raid.bikes){ if(!k.crash&&Math.abs(k.x-b.x)<16&&Math.abs(k.y-b.y)<9){ crashBike(k,Math.atan2(b.vy,b.vx)); b.life=0; hit=true; break; } } if(hit) continue; }
    if(b.friendly&&MAP.bell&&Math.hypot(b.x-MAP.bell.x,b.y-(MAP.bell.y+22))<12){ ringBell(Math.atan2(b.vy,b.vx)); b.life=0; continue; }
    if(b.friendly){ for(const e of G.enemies){ if(!e.dead&&(e.z||0)<12&&Math.hypot(e.x-b.x,e.y-b.y)<(e.big?9:7)){ const sh=e.type==='shooter'; if(b.kill1) e.hp=1; hurt(e,Math.atan2(b.vy,b.vx),b.deflected?'deflect':(b.cause||'gun')); if(e.dead){ if(b.bounced) G.st.bounceKills++; if(b.deflected&&sh) G.st.shooterDeflectKills++; track(); } if(!b.pierce){ b.life=0; break; } } } }
    else if(G.p.alive&&G.p.inv<=0&&Math.hypot(G.p.x-b.x,G.p.y-b.y)<6){ killPlayer(Math.atan2(b.vy,b.vx)); b.life=0; }
  }
  G.bullets=G.bullets.filter(b=>b.life>0);
  for(const q of G.parts){
    if(q.k==='b'){ q.x+=q.vx*dt; q.y+=q.vy*dt; q.z+=q.vz*dt; q.vz-=300*dt; if(q.z<=0){ R.splat(q.x,q.y,q.s); q.dead=true; } }
    else if(q.k==='s'){ q.x+=q.vx*dt; q.y+=q.vy*dt; q.vx*=.9; q.vy*=.9; q.life-=dt; if(q.life<=0) q.dead=true; }
    else if(q.k==='l'){ q.ph=(q.ph||0)+dt*5; q.z+=q.vz*dt; q.x+=Math.sin(q.ph)*dt*16+q.vx*dt; q.life-=dt; if(q.z<=0||q.life<=0) q.dead=true; }
    else { q.z+=q.vz*dt; q.life-=dt; if(q.life<=0) q.dead=true; }
  }
  G.parts=G.parts.filter(q=>!q.dead);
  for(const s of G.slashes) s.t+=dt; G.slashes=G.slashes.filter(s=>s.t<s.dur);
  for(const c of G.cuts){ c.x+=c.vx*dt; c.y+=c.vy*dt; c.life-=dt;
    for(const e of G.enemies){ if(e.dead||c.hit.has(e)||(e.z||0)>12) continue; if(Math.hypot(e.x-c.x,e.y-c.y)<(e.big?11:9)){ c.hit.add(e); hurt(e,c.a,'wave'); } }
    for(const b of G.bullets){ if(!b.friendly&&Math.hypot(b.x-c.x,b.y-c.y)<9){ b.life=0; sparks(b.x,b.y,5,[200,240,255]); } }
    if(blocked(c.x,c.y)) c.life=0; }
  G.cuts=G.cuts.filter(c=>c.life>0);
  for(const g of G.ghosts) g.t-=dt; G.ghosts=G.ghosts.filter(g=>g.t>0);
  for(const r of G.rings) r.t+=dt; G.rings=G.rings.filter(r=>r.t<r.dur);
  for(const l of G.dyn) l.t-=dt; G.dyn=G.dyn.filter(l=>l.t>0);
  if(G.p.alive){
    if(spawnsOn()){
      G.spawnT-=dt; const h=heat();
      let maxA=Math.min(3+Math.floor(h/5),15), interval=Math.max(.42,1.5-h*.014);
      if(tw('horde')){ maxA=Math.min(maxA+5,20); interval*=.5; }
      if(G.spawnT<=0&&G.enemies.filter(e=>!e.phantom&&!e.holo).length<maxA&&spawnCap()){ spawnEnemy(); G.spawnT=interval*rnd(.7,1.2); }
    }
    const GN=gun(); if(GN.pistol) updPistols(dt); else if(G.ammo<GN.shots){ G.ammoT+=dt; if(G.ammoT>=GN.recharge){ G.ammo++; G.ammoT=0; } }
  }
  for(const f of G.flashes) f.t-=dt; G.flashes=G.flashes.filter(f=>f.t>0);
  for(const r of G.tracers) r.t+=dt; G.tracers=G.tracers.filter(r=>r.t<r.dur);
  if(G.comboT>0){ G.comboT-=dt; if(G.comboT<=0){ G.combo=0; $('combo').hidden=true; } }
}

/* ---------- drawing ---------- */
/* draw a fighter's mask or glow with the same lean and bob as its sprite */
function entImg(c,en,fr,img){
  const y=en.y-(en.z||0);
  if(fr.user){ const art=artFor(en), sc=en.scale||1, w=fr.img.width/fr.res*sc, h=fr.img.height/fr.res*sc; let rot=0, bob=0;
    if(en.moving&&art&&art.frames.length<2) bob=-Math.abs(Math.sin(en.anim*16))*1.5;
    if(en.pose==='atk') rot=.32*en.face; else if(en.pose==='wind') rot=-.22*en.face;
    if(rot){ c.save(); c.translate(Math.round(en.x*2)/2,Math.round((y+bob)*2)/2); c.rotate(rot); c.drawImage(img,-w/2,-h+1,w,h); c.restore(); return; }
    const q=placeOf(fr,en.x,y+bob,sc); c.drawImage(img,q.x,q.y,q.w,q.h); return; }
  const q=placeOf(fr,en.x,y,en.scale); c.drawImage(img,q.x,q.y,q.w,q.h);
}
function cutEnt(c,en){ if(en.holo||en.roll>0||(en.cloak||0)>.5) return; const fr=frameFor(en); entImg(c,en,fr,fr.img); }
function glowEnt(c,en){ if(en.holo||en.roll>0||(en.cloak||0)>.5) return; const fr=frameFor(en); if(!fr.glow) return; entImg(c,en,fr,fr.glow); }
/* training dummies are holograms: drawn as light on a projector disc */
function drawHolo(c,en,t){
  const fr=frameFor(en), q=placeOf(fr,en.x,en.y,en.scale), fl=Math.sin(t*23+en.anim*9)>.92;
  c.globalAlpha=.55+.15*Math.sin(t*5+en.anim*3); c.strokeStyle=en.turret?'#ff6a8a':'#5fe8ff'; c.lineWidth=.8;
  c.beginPath(); c.ellipse(en.x,en.y+.5,8,2.6,0,0,TAU); c.stroke();
  c.globalAlpha=en.fade==null?.5:.5*en.fade; if(fl) c.globalAlpha*=.4;
  const col=en.hitT>0?'#ffffff':en.turret?'#ff7a9a':'#6ff2ff';
  c.drawImage(NR.tint(fr.img,col),q.x+(fl?1:0),q.y,q.w,q.h);
  c.globalAlpha=.18; c.fillStyle=col; for(let y=q.y+((t*20)%2);y<q.y+q.h;y+=2) c.fillRect(q.x+q.w*.25,y,q.w*.5,.4);
  c.globalAlpha=1;
}
function drawCut(e,c){
  const K=(NR.style&&NR.style.katana)||null, k=Math.max(0,c.life/.34);
  e.save(); e.translate(c.x,c.y-CH); e.scale(1,.78); e.rotate(c.a); e.globalAlpha=.85*k;
  e.fillStyle=K?K.edge:'rgba(70,220,255,.5)'; e.beginPath(); e.arc(-6,0,13,-1,1); e.arc(-11,0,11,1,-1,true); e.closePath(); e.fill();
  e.fillStyle=K?K.core:'#f6fdff'; e.beginPath(); e.arc(-6,0,11,-.9,.9); e.arc(-9,0,10,.9,-.9,true); e.closePath(); e.fill();
  e.restore(); e.globalAlpha=1;
}
function drawSlash(e,s){
  const k=s.t/s.dur, prog=Math.min(1,k*3.2), R0=s.r;
  e.save(); e.translate(s.x,s.y); e.scale(1,.78); e.rotate(s.a); if(s.flip) e.scale(1,-1);
  const a0=-1.2, a1=a0+2.4*prog;
  e.globalAlpha=Math.pow(1-k,.6);
  const K=(!s.enemy&&NR.style&&NR.style.katana)||null;
  e.fillStyle=s.enemy?'rgba(255,70,90,.55)':(K?K.edge:'rgba(70,220,255,.5)');
  e.beginPath(); e.arc(0,0,R0+2,a0,a1); e.arc(-5,0,R0-3,a1,a0,true); e.closePath(); e.fill();
  e.fillStyle=s.enemy?'#ffd0d6':(K?K.core:'#f6fdff');
  e.beginPath(); e.arc(0,0,R0,a0,a1); e.arc(-4,0,R0-2,a1,a0,true); e.closePath(); e.fill();
  e.restore(); e.globalAlpha=1;
}
function drawEmissive(){
  const e=R.e, t=G.time;
  for(const s of MAP.signs){
    let a=1, ox=0; if(s.flick){ const n=Math.sin(t*s.flick*6+s.ph)+Math.sin(t*11.3+s.ph*3)*.8; if(n>1.35) a=.15; }
    if(s.pulse){ a=.6+.4*(.5+.5*Math.sin(t*1.8)); const g=t%6.3; if(g<.14){ ox=(Math.floor(g*60)%2?2:-2); a*=.7; } }
    e.globalAlpha=a*clubNeon(); e.drawImage(s.c,s.x+ox,s.y,s.w||s.c.width,s.h||s.c.height);
  }
  e.globalAlpha=1;
  if(MAP.club) clubFloor(e,t);
  if(MAP.tea) teaEmissive(e,t);
  if(MAP.raid) villageEmissive(e,t);
  if(MAP.stalks) bambooEmissive(e,t);
  if(MAP.hall) hallEmissive(e,t);
  const T=MAP.train, tr=G.train;
  if(T&&tr){
    const tx=Math.round(tr.x*2)/2;
    e.globalCompositeOperation='destination-out'; e.drawImage(tr.open?T.o:T.c,tx,T.y-T.h,T.w,T.h);
    e.globalCompositeOperation='source-over'; e.drawImage(tr.open?T.og:T.cg,tx,T.y-T.h,T.w,T.h);
  }
  if(MAP.traffic){
    for(const car of carsOnScreen()) drawCar(e,car,true);
    if(G.traffic) for(const r of G.traffic.runs){ if(r.warn<=0) continue; const L=MAP.traffic.lanes[r.lane], on=Math.floor(t*6)%2===0, nx=-L.uy, ny=L.ux;
      e.save(); e.setLineDash([5,4]); e.lineDashOffset=-t*40; e.lineWidth=1.2; e.strokeStyle=on?'rgba(255,70,50,.95)':'rgba(255,170,60,.5)';
      for(const sd of [-12,12]){ e.beginPath(); e.moveTo(L.a[0]+nx*sd,L.a[1]+ny*sd); e.lineTo(L.b[0]+nx*sd,L.b[1]+ny*sd); e.stroke(); }
      e.setLineDash([]); if(on){ e.fillStyle='rgba(255,60,40,.12)'; e.beginPath(); e.moveTo(L.a[0]+nx*12,L.a[1]+ny*12); e.lineTo(L.b[0]+nx*12,L.b[1]+ny*12); e.lineTo(L.b[0]-nx*12,L.b[1]-ny*12); e.lineTo(L.a[0]-nx*12,L.a[1]-ny*12); e.closePath(); e.fill(); }
      e.restore(); }
  }
  if(SM&&SM.emBase) SM.emBase(e,t);
  if(G.arena) drawArena(e,t);
  if(isJin()&&G.p.alive&&G.state!=='title'){ const p=G.p; e.globalAlpha=.6; e.strokeStyle='#ffc65a'; e.lineWidth=.7; e.beginPath(); e.ellipse(p.x,p.y+.5,7,2.4,0,0,TAU); e.stroke(); e.globalAlpha=1; }
  for(const en of G.enemies) if(en.boss){ const k=.35+.15*Math.sin(t*6); e.globalAlpha=k; e.fillStyle='#ff2040'; e.beginPath(); e.ellipse(en.x,en.y+.5,14,4.5,0,0,TAU); e.fill(); e.globalAlpha=1; }
  // fighters standing in front of neon block its glow
  e.globalCompositeOperation='destination-out';
  for(const en of G.enemies) if(!en.phantom) cutEnt(e,en);
  if(G.p&&G.p.alive&&G.state!=='title') cutEnt(e,G.p);
  if(MAP.crowd){ for(const c of crowd) cutEnt(e,c); for(const c of peds) cutEnt(e,c); }
  if(MAP.occ){ const who=G.enemies.filter(en=>!en.phantom&&!en.dead); if(G.p&&G.p.alive&&G.state!=='title') who.push(G.p);
    for(const o of MAP.occ){ if(!who.some(en=>en.y<o.sy&&en.x>o.x0-7&&en.x<o.x1+7&&en.y>o.y0-2)) continue;
      e.globalCompositeOperation='source-over'; e.drawImage(o.g,o.x0,o.y0,o.w,o.h); e.globalCompositeOperation='destination-out';
      for(const en of who) if(en.y>=o.sy&&en.x>o.x0-7&&en.x<o.x1+7) cutEnt(e,en); } }
  const K=MAP.crate, cr=G.crate;
  if(K&&cr){
    const x0=Math.round(K.sx*2)/2, y0=Math.round((K.sy-cr.alt)*2)/2;
    e.drawImage(cr.open?K.o:K.c,x0,y0,K.w,K.h);
    e.globalCompositeOperation='source-over'; e.drawImage(cr.open?K.og:K.cg,x0,y0,K.w,K.h);
    if(cr.alt<=8){ e.globalCompositeOperation='destination-out'; for(const en of G.enemies) if(en.y>K.cy+6) cutEnt(e,en); if(G.p&&G.p.alive&&G.p.y>K.cy+6) cutEnt(e,G.p); }
    e.globalCompositeOperation='source-over';
    if(cr.st==='drop'||cr.st==='lift'){
      const blink=Math.floor(G.time*8)%2===0; e.strokeStyle=blink?'rgba(255,60,60,.95)':'rgba(255,60,60,.35)'; e.lineWidth=1; e.setLineDash([3,2]);
      e.beginPath(); K.footW.forEach((q,i)=>i?e.lineTo(q[0],q[1]):e.moveTo(q[0],q[1])); e.closePath(); e.stroke(); e.setLineDash([]);
    }
    e.globalCompositeOperation='destination-out';
  }
  const S=MAP.ship, sg=shipGeo();
  if(S&&sg){
    const x0=Math.round(sg.sx*2)/2, y0=Math.round(sg.sy*2)/2;
    e.drawImage(S.c,x0,y0,S.w,S.h);
    e.globalCompositeOperation='source-over';
    e.globalAlpha=.75+Math.random()*.25; e.drawImage(S.g,x0,y0,S.w,S.h); e.globalAlpha=1;
    // searchlight cone from the nose lens to a spot that hunts the player
    const s=G.ship, ax=s.tx-sg.lx, ay=s.ty-sg.ly, d=Math.hypot(ax,ay)||1, nx=-ay/d, ny=ax/d, r0=1.5, r1=14;
    const gr=e.createLinearGradient(sg.lx,sg.ly,s.tx,s.ty); gr.addColorStop(0,'rgba(255,70,70,.45)'); gr.addColorStop(1,'rgba(255,70,70,.1)');
    e.fillStyle=gr; e.beginPath(); e.moveTo(sg.lx+nx*r0,sg.ly+ny*r0); e.lineTo(s.tx+nx*r1,s.ty+ny*r1*.6); e.lineTo(s.tx-nx*r1,s.ty-ny*r1*.6); e.lineTo(sg.lx-nx*r0,sg.ly-ny*r0); e.closePath(); e.fill();
    e.fillStyle='rgba(255,90,90,.22)'; e.beginPath(); e.ellipse(s.tx,s.ty,r1,r1*.45,0,0,TAU); e.fill();
    e.fillStyle='#ffd0d0'; e.fillRect(sg.lx-.5,sg.ly-.5,1.5,1.5);
  }
  e.globalCompositeOperation='source-over';
  for(const en of G.enemies) if(!en.phantom) glowEnt(e,en);
  if(G.p&&G.p.alive&&G.state!=='title') glowEnt(e,G.p);
  for(const g of G.ghosts){ e.globalAlpha=g.t/.2*.55; const q=placeOf(g.fr,g.x,g.y); const TR=NR.style&&NR.style.trail, tc=TR&&TR.hues?`hsl(${(Math.floor(g.t*40+G.time*6)*40)%360},100%,65%)`:((TR&&TR.color)||'#46e9ff'); e.drawImage(NR.tint(g.fr.img,tc),q.x,q.y,q.w,q.h); }
  e.globalAlpha=1;
  for(const en of G.enemies) if(en.holo) drawHolo(e,en,t);
  for(const en of G.enemies) if(en.boss&&!en.dead&&en.pose!=='atk'&&en.pose!=='wind'){ const fr=frameFor(en), q=placeOf(fr,en.x,en.y-(en.z||0),en.scale); e.globalAlpha=en.hitT>0?.6:.16+.1*Math.sin(t*6); e.drawImage(NR.tint(fr.img,'#ff2448'),q.x,q.y,q.w,q.h); e.globalAlpha=1; }
  drawDojo(e,t);
  for(const en of G.enemies){
    const art=artFor(en);
    if(en.holo) continue;
    if(en.state==='wind'&&Math.floor(t*30)%2===0){ const sc=en.scale||1; e.fillStyle='#fff'; e.fillRect(Math.round(en.x+en.face*(art?7:5)*sc),Math.round(en.y-(art?(en.big?30:24):(en.big?19:17))*sc),2,2); }
    if(en.state==='cwind'){ const k=Math.floor(t*16)%2; e.strokeStyle=k?'rgba(255,40,60,.9)':'rgba(255,200,80,.6)'; e.lineWidth=2; e.beginPath(); e.moveTo(en.x,en.y-6); e.lineTo(en.x+Math.cos(en.atkA)*90,en.y-6+Math.sin(en.atkA)*70); e.stroke(); }
    if(ETY[en.type]&&ETY[en.type].em) ETY[en.type].em(e,en,t);
    if(en.marked){ const r=6+2*Math.sin(t*20), cx=en.x, cy=en.y-(en.z||0)-CH; e.strokeStyle='#ff3050'; e.lineWidth=1; e.beginPath(); e.arc(cx,cy,r,0,TAU); e.stroke();
      e.fillStyle='#ff3050'; e.fillRect(cx-r-3,cy-.5,4,1); e.fillRect(cx+r-1,cy-.5,4,1); e.fillRect(cx-.5,cy-r-3,1,4); e.fillRect(cx-.5,cy+r-1,1,4); }
    if(en.type==='shooter'&&art&&!(NR.userAssets&&NR.userAssets.shooter)){ e.fillStyle='rgba(255,40,60,.95)'; e.fillRect(en.x+(en.face>0?.5:-3),en.y-(en.z||0)-22.5,2.5,1); }
    if(en.state==='aim'){
      const lock=en.at<.25; if(!lock||Math.floor(t*24)%2===0){
        e.strokeStyle=lock?'rgba(255,60,80,.95)':'rgba(255,40,70,.4)'; e.lineWidth=1; e.beginPath();
        const sx=en.x+Math.cos(en.aimA)*8, sy=en.y-CH+Math.sin(en.aimA)*6; e.moveTo(sx,sy); e.lineTo(sx+Math.cos(en.aimA)*320,sy+Math.sin(en.aimA)*320); e.stroke();
      }
    }
    if(en.type==='shooter'&&!art){ const bob=en.moving&&Math.floor(en.anim*11)%2===1?-1:0; e.fillStyle='rgba(255,50,70,.9)'; e.fillRect(Math.round(en.x)+(en.face>0?-1:-3),Math.round(en.y)-16+bob,4,1); }
  }
  for(const s of G.slashes) if(s.t>=0) drawSlash(e,s);
  for(const c of G.cuts) drawCut(e,c);
  for(const b of G.bullets){
    const col=b.pistol&&!b.deflected?'#ffc860':b.friendly?'#66eeff':'#ff4d7a'; e.strokeStyle=col; e.lineWidth=b.pistol?1.4:2; e.beginPath();
    e.moveTo(b.x-b.vx*.025,b.y-CH-b.vy*.025); e.lineTo(b.x,b.y-CH); e.stroke();
    e.fillStyle='#fff'; e.fillRect(Math.round(b.x)-1,Math.round(b.y-CH)-1,b.pistol?1.5:2,b.pistol?1.5:2);
  }
  for(const r of G.tracers){ const k=1-r.t/r.dur; e.globalAlpha=k; e.strokeStyle='#ffd27a'; e.lineWidth=2.2*k+.4; e.beginPath(); e.moveTo(r.x1,r.y1); e.lineTo(r.x2,r.y2); e.stroke();
    e.fillStyle='#fff'; e.fillRect(r.x2-1.5,r.y2-1.5,3,3); }
  e.globalAlpha=1;
  for(const f of G.flashes){ e.fillStyle='#fff3c8'; e.save(); e.translate(f.x,f.y); e.rotate(f.a); e.beginPath(); e.moveTo(0,-1.6); e.lineTo(7,0); e.lineTo(0,1.6); e.closePath(); e.fill(); e.restore(); }
  for(const q of G.parts){
    if(q.k==='s'){ e.globalAlpha=q.life/q.max; e.fillStyle=NR.rgba(q.c,1); e.fillRect(Math.round(q.x),Math.round(q.y-q.z),1,1); }
    else if(q.k==='b'){ e.globalAlpha=.45; e.fillStyle=bloodStyle().glow; e.fillRect(Math.round(q.x),Math.round(q.y-q.z),q.s,q.s); }
  }
  e.globalAlpha=1;
  if(MAP.pond){ const pd=MAP.pond; for(let i=0;i<7;i++){ const ph=t*1.7+i*2.1, a2=Math.sin(ph); if(a2<.35) continue;
      const px=pd.x+((i*37+Math.floor(ph/TAU)*13)%pd.w), py=pd.y+((i*23+Math.floor(ph/TAU)*7)%pd.h);
      e.globalAlpha=(a2-.35)*1.4; e.fillStyle=i%3?'#9ff4ff':'#ffd0f0'; e.fillRect(px,py,1,.5); }
    e.globalAlpha=1; }
  if(MAP.petals){ for(const q of petals) if(q.glow){ e.globalAlpha=.85; drawPetal(e,q); } e.globalAlpha=1; }
  if(MAP.rain){
    e.strokeStyle='rgba(170,205,255,1)'; e.lineWidth=.5; e.globalAlpha=.28+(MAP.lightning?storm.bolt*.4:0); e.beginPath();
    for(const q of drops){ e.moveTo(q.x,q.y); e.lineTo(q.x-q.len*.16,q.y-q.len); } e.stroke();
    e.fillStyle='#d6e8ff';
    for(const s of splashes){ e.globalAlpha=s.t/.16*.6; e.fillRect(s.x-1,s.y-.5,.5,.5); e.fillRect(s.x+.5,s.y-.5,.5,.5); e.fillRect(s.x-.25,s.y,.5,.5); }
    e.globalAlpha=1;
  }
  if(MAP.bell){ const B=MAP.bell, ready=G.bellCharge>=1; e.save(); e.translate(B.x,B.y); e.rotate(bellAngle());
    e.globalAlpha=ready?.75+.25*Math.sin(t*5):.15+.45*G.bellCharge; e.drawImage(B.g,-B.px*B.w,0,B.w,B.h); e.restore(); e.globalAlpha=1;
    for(const w of G.waves){ const k=Math.min(1,w.r/420); e.globalAlpha=(1-k)*.9; e.strokeStyle='#c8faff'; e.lineWidth=3*(1-k)+.5; e.beginPath(); e.ellipse(w.x,w.y,w.r,w.r*.55,0,0,TAU); e.stroke();
      e.globalAlpha=(1-k)*.35; e.strokeStyle='#5fe8ff'; e.lineWidth=6*(1-k)+1; e.beginPath(); e.ellipse(w.x,w.y,Math.max(1,w.r-5),Math.max(1,(w.r-5)*.55),0,0,TAU); e.stroke(); }
    e.globalAlpha=1; }
  if(MAP.club) clubEmissive(e,t);
  if(MAP.lasers) castleEmissive(e,t);
  if(MAP.smirror) mirrorEmissive(e,t);
  if(MAP.snow){ e.fillStyle='#eef6ff'; e.globalAlpha=.7; for(const q of drops) e.fillRect(q.x,q.y,q.s,q.s); e.globalAlpha=1; }
  if(SM&&SM.emissive) SM.emissive(e,t);
  if(ETY._em) ETY._em(e,t);
  for(const r of G.rings){ const k=r.t/r.dur; e.globalAlpha=1-k; e.strokeStyle='#bff8ff'; e.lineWidth=3*(1-k)+1; e.beginPath(); e.ellipse(r.x,r.y,8+k*120,(8+k*120)*.7,0,0,TAU); e.stroke(); }
  e.globalAlpha=1;
}
function render(){
  const s=R.begin(), list=[];
  const T=MAP.train, tr=G.train;
  if(T&&tr){ s.drawImage(tr.open?T.o:T.c,Math.round(tr.x*2)/2,T.y-T.h,T.w,T.h); }
  const S=MAP.ship, sg=shipGeo();
  if(S&&sg){ const k=Math.max(.15,1-(S.alt+G.ship.lift)/120); s.fillStyle=`rgba(2,3,10,${.45*k})`; s.beginPath(); s.ellipse(sg.sx+S.w*.55,S.gy+4,S.w*.32,7,0,0,TAU); s.fill(); }
  for(const pr of MAP.props) list.push([pr.sy,()=>s.drawImage(pr.c,pr.x,pr.y)]);
  if(MAP.occ) for(const o of MAP.occ) list.push([o.sy,()=>s.drawImage(o.c,o.x0,o.y0,o.w,o.h)]);
  const K=MAP.crate, cr=G.crate;
  if(K&&cr){
    if(cr.alt>0){ s.fillStyle=`rgba(0,2,12,${.12+.5*(1-cr.alt/CRATE_ALT)})`; s.beginPath(); K.footW.forEach((q,i)=>i?s.lineTo(q[0],q[1]):s.moveTo(q[0],q[1])); s.closePath(); s.fill(); }
    if(cr.alt<=8) list.push([K.cy+6,()=>drawCrateBody(s,K,cr)]);
  }
  drawCorpses(s);
  if(MAP.mud) drawRipples(s);
  if(SM){ if(SM.ground) SM.ground(s); if(SM.scene) SM.scene(s,list); }
  if(MAP.stalks){ if(!G.stalks) initStalks(); drawCanopyMarks(s); for(const st of G.stalks) if(st.state!=='down') list.push([st.y,()=>drawStalk(s,st,false)]); }
  if(MAP.hall) drawDoors(s);
  if(MAP.raid&&G.raid) for(const b of G.raid.bikes) list.push([b.y+5,()=>drawBike(s,b)]);
  if(MAP.smirror){ if(!G.mirrors) initMirrors(); floorReflections(s); for(const m of G.mirrors||[]) list.push([m.y-3,()=>drawStandMirror(s,m)]); }
  const cars=carsOnScreen();
  for(const car of cars){ s.fillStyle='rgba(2,3,10,.4)'; s.save(); s.translate(car.x,car.y); s.rotate(Math.atan2(car.L.uy,car.L.ux)); s.beginPath(); s.ellipse(0,0,26,7,0,0,TAU); s.fill(); s.restore(); list.push([car.y+8,()=>drawCar(s,car,false)]); }
  const B=MAP.bell;
  if(B){ s.fillStyle='rgba(3,6,18,.35)'; s.beginPath(); s.ellipse(B.x,B.y+B.h+26,11,3,0,0,TAU); s.fill();
    s.save(); s.translate(B.x,B.y); s.rotate(bellAngle()); s.drawImage(B.c,-B.px*B.w,0,B.w,B.h); s.restore(); }
  if(MAP.crowd){
    for(const c of crowd){ c.pose=G.cheer>0&&Math.sin(G.time*14+c.ph)>-.2?'cheer':'idle'; list.push([c.y,()=>drawEnt(s,c)]); }
    for(const c of peds) list.push([c.y,()=>drawEnt(s,c)]);
  }
  for(const e of G.enemies) if(!e.holo){ const TT=ETY[e.type]; list.push([e.y,TT&&TT.drawAfter?()=>{ drawEnt(s,e); TT.drawAfter(s,e); }:()=>drawEnt(s,e)]); }
  if(G.p&&G.p.alive&&G.state!=='title') list.push([G.p.y,()=>drawEnt(s,G.p)]);
  list.sort((a,b)=>a[0]-b[0]); for(const it of list) it[1]();
  if(S&&sg) s.drawImage(S.c,Math.round(sg.sx*2)/2,Math.round(sg.sy*2)/2,S.w,S.h);
  if(MAP.club) drawBall(s,false);
  if(MAP.fg) for(const f of MAP.fg) s.drawImage(f.c,f.x,f.y,f.w,f.h);
  if(SM&&SM.over) SM.over(s);
  if(K&&cr&&cr.alt>8) drawCrateBody(s,K,cr);
  for(const q of G.parts){
    if(q.k==='b'){ s.fillStyle=bloodStyle().drop; s.fillRect(Math.round(q.x),Math.round(q.y-q.z),q.s,q.s); }
    else if(q.k==='d'){ s.globalAlpha=q.life/q.max*.5; s.fillStyle='#8f9ad0'; s.fillRect(Math.round(q.x),Math.round(q.y-q.z),1,1); s.globalAlpha=1; }
    else if(q.k==='l'){ s.fillStyle=q.c; s.fillRect(q.x,q.y-q.z,Math.sin(q.ph)>0?1.5:1,.5); }
  }
  if(MAP.petals) for(const q of petals) if(!q.glow) drawPetal(s,q);
  const dyn=G.dyn.map(l=>({x:l.x,y:l.y,r:l.r,c:l.c,i:l.i*(l.t/l.dur)}));
  if(MAP.pond) dyn.push({x:MAP.pond.x+MAP.pond.w/2,y:MAP.pond.y+MAP.pond.h/2+6,r:42,c:[70,220,255],i:.22+.14*Math.sin(G.time*2.2)});
  if(T&&tr){
    for(const d of T.doors) dyn.push({x:tr.x+d*T.w,y:T.y+12,r:tr.open?48:30,c:[255,200,130],i:tr.open?.85:.3});
    if(tr.st!=='stop') dyn.push({x:tr.x+T.w+14,y:T.y-6,r:70,c:[200,240,255],i:.9});
  }
  if(T&&!tr&&G.state==='play'&&G.trainT<2.4&&Math.floor(G.time*4)%2===0) for(const x of [90,190,290]) dyn.push({x,y:74,r:44,c:[255,170,50],i:.7});
  const dark=clubDark();
  if(G.p&&G.p.alive&&G.state!=='title'){ const bo=tw('dark'); dyn.push({x:G.p.x,y:G.p.y-2,r:(bo?52:26)+dark*8,c:[170,205,255],i:(bo?.7:.35)+dark*.1}); }
  for(const en of G.enemies) if(en.holo) dyn.push({x:en.x,y:en.y-4,r:26,c:en.turret?[255,90,140]:[80,220,255],i:.4});
  if(MAP.club) clubLights(dyn,dark);
  if(MAP.lasers) castleLights(dyn);
  for(const b of G.bullets) dyn.push({x:b.x,y:b.y,r:b.pistol?14:18,c:b.pistol&&!b.deflected?[255,190,90]:b.friendly?C.cyan:C.red,i:.7});
  for(const en of G.enemies) if(en.state==='wind'||en.state==='cwind') dyn.push({x:en.x,y:en.y-6,r:en.boss?34:22,c:C.red,i:.55});
  if(S&&sg){
    dyn.push({x:G.ship.tx,y:G.ship.ty,r:30,c:[255,60,60],i:.85});
    dyn.push({x:sg.dx,y:S.gy,r:40,c:[255,200,130],i:G.ship.st==='hover'?.6:.25});
    dyn.push({x:sg.sx+S.w*.33,y:S.gy+6,r:44,c:[80,230,255],i:.45});
  }
  if(K&&cr){
    if(cr.open) dyn.push({x:K.doorW[0]+6,y:K.doorW[1],r:46,c:[255,170,80],i:.85});
    if((cr.st==='drop'||cr.st==='lift')&&Math.floor(G.time*5)%2===0){ const q=K.footW; dyn.push({x:(q[0][0]+q[2][0])/2,y:(q[0][1]+q[2][1])/2,r:70,c:[255,40,40],i:.55}); }
  }
  for(const car of cars){ const L=car.L; dyn.push({x:car.x+L.ux*42,y:car.y+L.uy*42,r:60,c:[230,240,255],i:.95},{x:car.x,y:car.y,r:40,c:[255,80,210],i:.8}); }
  if(MAP.traffic&&G.traffic) for(const r of G.traffic.runs){ if(r.warn<=0||Math.floor(G.time*6)%2) continue; const L=MAP.traffic.lanes[r.lane];
    for(const k of [.18,.5,.82]) dyn.push({x:L.a[0]+L.ux*L.len*k,y:L.a[1]+L.uy*L.len*k,r:40,c:[255,60,40],i:.7}); }
  if(B&&G.bellCharge>=1) dyn.push({x:B.x,y:B.y+24,r:40,c:[100,235,255],i:.35+.2*Math.sin(G.time*4)});
  if(MAP.tea) teaLights(dyn);
  if(MAP.raid) villageLights(dyn);
  if(MAP.stalks) bambooLights(dyn);
  if(MAP.hall) hallLights(dyn);
  if(SM&&SM.lights) SM.lights(dyn);
  if(ETY._lights) ETY._lights(dyn);
  setClubLighting(dark);
  R.lightPass(dyn,Math.max(G.flash*.55,MAP.lightning?storm.bolt*.7:0,MAP.club&&G.club.strobe>0?.95:0));
  if(MAP.tea){ const k=teaSil(); if(k>0) teaWash(k); }
  drawEmissive();
  const sh=G.shake; R.present((Math.random()*2-1)*sh*.6,(Math.random()*2-1)*sh*.6,G.time,camNow());
  if(SM&&SM.post) SM.post(R.d,G.time);
  drawBubbles();
}

/* ---------- modes: dojo, tower, daily ---------- */
const pad2=n=>String(n).padStart(2,'0');
const fmtT=s=>{ s=Math.ceil(s); return Math.floor(s/60)+':'+pad2(s%60); };
let introTimer=0;
function intro(top,main,sub,long){
  const el=$('intro'); if(!el) return; $('inTop').textContent=top; $('inMain').textContent=main; $('inSub').textContent=sub||'';
  el.classList.toggle('long',!!long);
  el.hidden=false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); clearTimeout(introTimer); introTimer=setTimeout(()=>{ el.hidden=true; },long?4600:2600); G.introT=long?3:2;
}
/* the first time on a map, its rules are shown while the first wave holds back */
const SEEN_KEY='ana-katana-maps-seen';
function firstVisit(){
  if(RUN.mode!=='stage'||!NR.hazardText) return; let seen={}; try{ seen=JSON.parse(localStorage.getItem(SEEN_KEY)||'{}')||{}; }catch(e){}
  if(seen[mapId]) return; const hz=NR.hazardText(); if(!hz) return; seen[mapId]=1; try{ localStorage.setItem(SEEN_KEY,JSON.stringify(seen)); }catch(e){}
  intro('NEW MAP',MAP.name,hz,true);
}
function hideIntro(){ const el=$('intro'); if(el) el.hidden=true; clearTimeout(introTimer); }
NR.hideIntro=hideIntro;
/* tight quarters: a laser-fenced box around the start point */
function makeArena(){
  const s=MAP.start, P=mapArea(); let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(const q of P){ x0=Math.min(x0,q[0]); x1=Math.max(x1,q[0]); y0=Math.min(y0,q[1]); y1=Math.max(y1,q[1]); }
  const ax0=Math.max(x0+6,s[0]-78), ax1=Math.min(x1-6,s[0]+78), ay0=Math.max(y0+3,s[1]-28), ay1=Math.min(y1-3,s[1]+28);
  return [[ax0,ay0],[ax1,ay0],[ax1,ay1],[ax0,ay1]];
}
function drawArena(e,t){
  const A=G.arena; if(!A) return; e.save(); e.lineWidth=1; e.setLineDash([4,3]); e.lineDashOffset=-t*30;
  for(const [c,w,a] of [['rgba(255,60,180,.35)',3,1],['#ffd0f0',.8,1]]){ e.strokeStyle=c; e.lineWidth=w; e.globalAlpha=a*(.75+.25*Math.sin(t*9)); e.beginPath(); A.forEach((q,i)=>i?e.lineTo(q[0],q[1]-6):e.moveTo(q[0],q[1]-6)); e.closePath(); e.stroke(); }
  e.setLineDash([]); e.globalAlpha=1; e.fillStyle='#ff6ad0'; for(const q of A) e.fillRect(q[0]-1,q[1]-12,2,12);
  e.restore();
}
function spawnBoss(){
  G.bossSpawned=true; const sp=(MAP.spawns||[]).filter(s=>s.x!=null&&s.ex!=null&&!s.apt);
  const s=sp.length?sp.reduce((a,b)=>(b.w||1)>(a.w||1)?b:a):{x:W/2,y:H+12,ex:W/2,ey:H-40};
  spawnEnemy({x:s.x,y:s.y,entry:{x:s.ex,y:s.ey},boss:true,hp:G.goal.hp}); sfx('horn'); G.shake=4;
}
function floorClear(){
  if(G.cleared) return; const p=G.p; G.cleared=true; G.clearT=0; p.inv=99;
  G.cine={x:p.x,y:p.y-10,t:0}; G.flash=.5; G.shake=6; sfx('clear'); NR.buzz&&NR.buzz([40,40,90]);
  const rest=G.enemies.filter(e=>!e.dead&&!e.phantom&&!e.holo);
  rest.forEach((e,i)=>G.timers.push({t:.2+i*.07,fn:()=>{ if(e.dead) return; e.hp=1; const a=Math.atan2(e.y-p.y,e.x-p.x); G.slashes.push({x:e.x,y:e.y-CH,a:rnd(0,TAU),t:0,dur:.2,flip:Math.random()<.5,r:16}); kill(e,a,'clear'); }}));
  for(const b of G.bullets) if(!b.friendly) b.life=0;
  G.clearInfo=NR.modes?NR.modes.towerCleared(RUN.plan):null;
}
function timeUp(){
  const p=G.p; G.over=true; G.overT=0; p.inv=99; G.cine={x:p.x,y:p.y-10,t:0,vc:[40,190,255]}; G.flash=.4; sfx('clear');
  for(const b of G.bullets) if(!b.friendly) b.life=0;
  recordEnd();
}
/* --- dojo --- */
const DOJO_STEPS=['move','main','dash','deflect','second','special','spar'];
function dojoText(st){
  const J=isJin(), M=NR.mobile;
  switch(st){
    case 'move': return ['Walk into the glowing rings',M?'Drag anywhere on the left half of the screen.':'WASD or the arrow keys.'];
    case 'main': return J?['Shoot the 3 dummies',M?'Tap FIRE, or hold it to keep firing.':'J or left click. Hold to keep firing.']:['Cut the 3 dummies',M?'Tap CUT. Hold it to keep cutting.':'J or left click.'];
    case 'dash': return J?['Roll 3 times',(M?'Tap ROLL.':'Space.')+' Nothing hits you mid-roll, and a roll finishes a reload.']:['Dash 3 times',(M?'Tap DASH.':'Space.')+' Nothing hits you mid-dash.'];
    case 'deflect': return J?['Knock 3 bullets back',(M?'Tap BLADE':'L or right click')+' just before a bullet reaches you.']:['Cut 3 bullets out of the air',(M?'Tap CUT':'Slash')+' just before a bullet reaches you. It flies back at the shooter.'];
    case 'second': return J?['Cut 2 dummies with the wakizashi',(M?'Tap BLADE.':'L or right click.')+' Short reach, very fast.']:['Shoot the 2 far dummies',(M?'Tap GUN.':'L or right click.')+' 3 shots that reload slowly.'];
    case 'special': return J?['Dead Eye is ready. Use it',(M?'Tap SP.':'E.')+' Marks everyone on screen and fires.']:['Your special is full. Use it',(M?'Tap SP.':'E.')+' Cuts down everyone around you.'];
    case 'spar': return ['Sparring: get 8 kills','Real enemies, but nothing can kill you in the Dojo.'];
    default: return ['Free practice','Nothing can kill you here. Leave from the pause menu.'];
  }
}
function dojoPanel(){
  const D=G.dojo, el=$('dojoPanel'); if(!el) return; if(!D||G.state==='title'){ el.hidden=true; document.documentElement.classList.remove('dojo-tut'); return; }
  el.hidden=false; const [a,b]=dojoText(D.free?'free':D.step);
  $('djStep').textContent=D.free?'DOJO':'STEP '+(D.i+1)+' / '+DOJO_STEPS.length; $('djText').textContent=a; $('djSub').textContent=b;
  $('djProg').textContent=D.free?'':(D.prog+' / '+D.need); el.classList.toggle('done',!!D.flash);
  if(D.free){ clearTimeout(D.hideT); el.hidden=false; D.hideT=setTimeout(()=>{ if(G.dojo===D&&D.free) el.hidden=true; },4500); }
  document.documentElement.classList.toggle('dojo-tut',!D.free);
}
function dummy(x,y,opt){
  const e={type:'grunt',slot:opt&&opt.turret?'shooter':'grunt',x,y,vx:0,vy:0,face:-1,anim:Math.random()*9,hp:1,big:false,state:'dummy',cd:1.1,hitT:0,kx:0,ky:0,pose:'idle',moving:false,spd:0,
    spr:pick(SPR.grunts),entry:null,var:(Math.random()*3)|0,holo:true,fade:0,turret:!!(opt&&opt.turret)};
  clampArea(e); G.enemies.push(e); sparks(e.x,e.y-12,8,[120,240,255]); return e;
}
function holoBurst(e){
  for(let i=0;i<16;i++){ const a=rnd(0,TAU), sp=rnd(30,120); G.parts.push({k:'s',x:e.x+rnd(-4,4),y:e.y,z:rnd(4,24),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.6,life:rnd(.2,.5),max:.5,c:e.turret?[255,120,160]:[110,240,255]}); }
  light(e.x,e.y-8,40,e.turret?[255,90,140]:[80,220,255],.9,.2); sfx('holo'); G.stop=Math.max(G.stop,.04); G.shake=Math.max(G.shake,1.5);
}
function dojoBegin(){
  G.dojo={i:0,step:null,prog:0,need:0,hits:0,spar:false,free:!!RUN.free,t:0};
  if(G.dojo.free){ G.dojo.spar=true; G.spawnT=1.2; } else dojoSetup();
  dojoPanel();
}
function dojoSetup(){
  const D=G.dojo, st=DOJO_STEPS[D.i], S=MAP.start, J=isJin(); D.step=st; D.prog=0; D.t=0; D.flash=0;
  for(const e of G.enemies) if(e.holo) e.dead=true; G.enemies=G.enemies.filter(e=>!e.dead);
  G.bullets=G.bullets.filter(b=>b.friendly);
  if(st==='move'){ D.need=2; D.rings=[[S[0]-78,S[1]-6],[S[0]+82,S[1]+8]]; }
  else if(st==='main'){ D.need=3; const ox=J?84:34; for(const [x,y] of [[ox,-12],[ox+14,2],[ox-4,14]]) dummy(S[0]+x,S[1]+y); }
  else if(st==='dash'){ D.need=3; }
  else if(st==='deflect'){ D.need=3; dummy(S[0]+92,S[1]-10,{turret:true}); }
  else if(st==='second'){ D.need=2; if(J){ dummy(S[0]+26,S[1]-4); dummy(S[0]-26,S[1]+4); } else { dummy(S[0]-112,S[1]-8); dummy(S[0]+118,S[1]+10); } }
  else if(st==='special'){ D.need=3; dojoRing(); }
  else if(st==='spar'){ D.need=8; D.spar=true; D.k0=G.kills; G.spawnT=1; }
  dojoPanel();
}
function dojoRing(){ const p=G.p; G.special=1; for(let i=0;i<5;i++){ const a=i/5*TAU+.3; dummy(p.x+Math.cos(a)*42,p.y+Math.sin(a)*15); } }
function dojoProgress(){
  const D=G.dojo; if(!D||D.free||D.flash) return; D.prog++; sfx('reloaded'); dojoPanel();
  if(D.prog>=D.need){ D.flash=1; dojoPanel(); sfx('chime');
    G.timers.push({t:.9,fn:()=>{ if(G.dojo!==D) return; D.i++; if(D.i>=DOJO_STEPS.length) dojoFinish(); else dojoSetup(); }}); }
}
function dojoFinish(){
  const D=G.dojo; D.free=true; D.spar=true; D.flash=0; G.spawnT=1.5;
  const coins=NR.modes?NR.modes.dojoDone():0;
  if(NR.banner) NR.banner('Training complete',coins?'+'+coins+' coins':'Free practice is open');
  sfx('clear'); dojoPanel();
}
function dojoKill(e,cause){
  const D=G.dojo; if(!D||D.free) return; const st=D.step, J=isJin();
  const ok=st==='main'?(J?cause==='gun':cause==='slash'):st==='second'?(J?cause==='slash':cause==='gun'):st==='special'?cause==='special':false;
  if(ok) dojoProgress();
  else if(st!=='special') G.timers.push({t:.8,fn:()=>{ if(G.dojo===D&&D.step===st&&!D.flash) dummy(e.x,e.y,{turret:e.turret}); }});
}
function dojoEvent(k){ const D=G.dojo; if(!D||D.free) return; if((k==='dash'&&D.step==='dash')||(k==='deflect'&&D.step==='deflect')||(k==='spar'&&D.step==='spar')) dojoProgress(); }
function dojoHit(a){
  const p=G.p; if(p.inv>0) return; p.inv=.9; G.dojo.hits++; p.vx+=Math.cos(a)*140; p.vy+=Math.sin(a)*100; p.hitT=.15;
  sparks(p.x,p.y-10,10,[255,80,110]); light(p.x,p.y-6,46,[255,40,70],1,.25); G.shake=Math.max(G.shake,4); sfx('hit'); NR.buzz&&NR.buzz(40);
}
function updDojo(dt){
  const D=G.dojo, p=G.p; D.t+=dt;
  if(D.free||D.flash) return;
  if(D.step==='move'){ const r=D.rings[D.prog]; if(r&&Math.hypot(p.x-r[0],p.y-r[1])<10){ sparks(r[0],r[1]-4,10,[120,240,255]); dojoProgress(); } }
  if(D.step==='special'&&!G.enemies.some(e=>e.holo&&!e.dead)&&G.timers.length===0) dojoRing();
}
function drawDojo(e,t){
  const D=G.dojo; if(!D||D.free||D.step!=='move') return; const r=D.rings[D.prog]; if(!r) return;
  for(let k=0;k<2;k++){ const ph=((t*1.2+k*.5)%1); e.globalAlpha=(1-ph)*.9; e.strokeStyle='#7ff4ff'; e.lineWidth=1; e.beginPath(); e.ellipse(r[0],r[1],5+ph*9,(5+ph*9)*.4,0,0,TAU); e.stroke(); }
  e.globalAlpha=.25+.15*Math.sin(t*6); e.fillStyle='#5fe8ff'; e.fillRect(r[0]-.5,r[1]-30,1,30); e.globalAlpha=1;
}
NR.dojoSkip=function(){ const D=G.dojo; if(!D||D.free) return; for(const e of G.enemies) if(e.holo) e.dead=true; G.enemies=G.enemies.filter(e=>!e.dead); G.bullets=[]; D.i=DOJO_STEPS.length-1; dojoFinish(); };
function updMode(dt,rdt){
  if(RUN.mode==='tower'&&G.goal&&!G.cleared&&G.p.alive&&G.introT<=0){
    if(G.goal.type==='survive'){ G.goal.left-=dt; if(G.goal.left<=0){ G.goal.left=0; floorClear(); } }
    if(G.goal.type==='boss'&&!G.bossSpawned) spawnBoss();
  }
  if(G.cleared){ G.clearT+=rdt; if(G.clearT>2.5&&G.state==='play') showClear(); }
  if(G.timeLeft!=null&&!G.over&&G.p.alive&&G.introT<=0){ G.timeLeft-=dt; if(G.timeLeft<=0){ G.timeLeft=0; timeUp(); } }
  if(G.over){ G.overT+=rdt; if(G.overT>2.3&&G.state==='play') showDead('time'); }
  if(G.dojo) updDojo(dt);
}
function spawnsOn(){ if(G.cleared||G.over||G.introT>0) return false; if(RUN.mode==='dojo') return !!(G.dojo&&G.dojo.spar); return true; }
function spawnCap(){ if(RUN.mode==='tower'&&G.goal&&(G.goal.type==='kill'||G.goal.type==='boss')) return G.spawned<G.goal.n; return true; }

/* ---------- HUD + flow ---------- */
const hc={};
function hud(force){
  const set=(id,v)=>{ if(force||hc[id]!==v){ hc[id]=v; const el=$(id); if(el) el.textContent=v; } };
  set('kills',String(G.kills));
  const bv=RUN.mode==='tower'?(RUN.plan?RUN.plan.n:0):RUN.mode==='daily'?Math.max(RUN.dayBest||0,G.kills):Math.max(best,G.kills);
  set('best',String(bv));
  const sp=Math.round(G.special*100);
  if(force||hc.sp!==sp){ hc.sp=sp; $('meterFill').style.width=sp+'%'; $('meter').classList.toggle('ready',sp>=100);
    const b=$('bSp'); if(b){ b.classList.toggle('ready',sp>=100); b.style.setProperty('--fill',sp+'%'); } }
  const rl=G.reload>0, J=isJin();
  if(force||hc.am!==G.ammo||hc.rl!==rl){ hc.am=G.ammo; hc.rl=rl;
    for(const id of ['pips','bGunPips','bFirePips']){ const el=$(id); if(el) [...el.children].forEach((c,i)=>c.classList.toggle('on',i<G.ammo)); }
    const bg=$('bGun'); if(bg) bg.classList.toggle('empty',!J&&G.ammo<=0);
    const bs=$('bSlash'); if(bs) bs.classList.toggle('empty',J&&!tw('blade')&&(G.ammo<=0||rl));
    const gb=document.querySelector('.hud .gun'); if(gb) gb.classList.toggle('reloading',rl); }
  let gl='', gv='', gb=-1;
  if(G.state!=='title'&&!G.cleared){
    if(RUN.mode==='tower'&&G.goal){ const g=G.goal;
      if(g.type==='kill'){ gl='Kills'; gv=Math.min(G.kills,g.n)+' / '+g.n; gb=Math.min(1,G.kills/g.n); }
      else if(g.type==='survive'){ gl='Survive'; gv=fmtT(Math.max(0,g.left)); gb=Math.max(0,g.left/g.t); }
      else { gl='Oni Shogun'; gb=G.boss?G.boss.hp/G.boss.maxHp:(G.bossSpawned?0:1); } }
    if(G.timeLeft!=null){ gl='Time'; gv=fmtT(Math.max(0,G.timeLeft)); gb=G.timeLeft/90; }
    if(G.dojo&&G.dojo.free&&$('dojoPanel').hidden){ gl='Hits taken'; gv=String(G.dojo.hits); }
  }
  const key=gl+'|'+gv+'|'+(gb<0?'':Math.round(gb*100));
  if(force||hc.goal!==key){ hc.goal=key; const el=$('goal'); if(el){ el.hidden=!gl; $('goalLab').textContent=gl; $('goalVal').textContent=gv;
    $('goalBar').parentNode.hidden=gb<0; $('goalBar').style.width=(gb<0?0:Math.round(gb*100))+'%'; el.classList.toggle('boss',gl==='Oni Shogun'); } }
}
function buildPips(){
  const n=gun().shots, J=isJin();
  const fill=(id,k)=>{ const el=$(id); if(!el) return; el.innerHTML=''; for(let i=0;i<k;i++){ const p=document.createElement('i'); p.className='on'; el.appendChild(p); } };
  fill('pips',n); fill('bGunPips',J?0:n); fill('bFirePips',J?n:0);
  const lab=document.querySelector('.hud .gun .lab'); if(lab) lab.textContent=J?'PISTOLS':'GUN';
  hc.am=-1;
}
function setPlaying(on){ document.documentElement.classList.toggle('playing',!!on); if(!on){ IN.held.clear(); IN.stick.x=IN.stick.y=0; mouseHeld=false; } }
function setModeHud(){
  const r=document.documentElement, hid=(HERO&&HERO.id)||'ana';
  r.dataset.mode=G.state==='title'?'title':RUN.mode; r.dataset.hero=hid;
  r.classList.toggle('no-gun',RUN.twist==='blade'&&G.state!=='title'); r.classList.toggle('no-blade',RUN.twist==='gun'&&G.state!=='title');
  const bl=$('bestLab'); if(bl) bl.textContent=RUN.mode==='tower'?'FLOOR':RUN.mode==='daily'?'TODAY':'BEST';
  if(NR.setHeroButtons) NR.setHeroButtons(HERO||(NR.HEROES&&NR.HEROES.ana));
  dojoPanel();
}
/* which stage, twist, hero and plan this run uses */
function stageIds(){ return stageList().filter(m=>m.id!=='custom'&&m.id!=='fallback').map(m=>m.id); }
function prepRun(){
  const ids=stageIds();
  RUN.twist=null; RUN.hero=null; RUN.fixedGear=false; RUN.heat=0; RUN.plan=null; RUN.stage=null;
  if(RUN.mode==='daily'&&NR.modes){ const P=NR.modes.dailyPlan(ids); RUN.plan=P; RUN.stage=P.stage; RUN.twist=P.twist; RUN.hero=P.hero; RUN.fixedGear=true; RUN.dayBest=NR.modes.dailyBest(); }
  else if(RUN.mode==='tower'&&NR.modes){ const P=NR.modes.towerPlan(ids); RUN.plan=P; RUN.stage=P.stage; RUN.twist=P.twist; RUN.heat=P.heat; }
  else if(RUN.mode==='dojo') RUN.hero=RUN.tryHero||null;
}
function loadStage(id){
  let m=id==='dojo'?(NR.stageMaps.dojo||NR.stageMaps.teahouse):stageList().find(s=>s.id===id);
  if(!m){ m=stageList()[0]; id=m.id; }
  MAP=m; mapId=id; SM=(MAP.mod&&NR.stageMods&&NR.stageMods[MAP.mod])||null; R.setMap(MAP); R.clearDecals(); initRain();
}
function modeStart(){
  const P=RUN.plan;
  if(RUN.twist==='tight') G.arena=makeArena();
  if(RUN.twist==='rush') G.timeLeft=90;
  if(RUN.mode==='tower'&&P){ G.goal=Object.assign({},P.goal); if(G.goal.type==='survive') G.goal.left=G.goal.t;
    intro('FLOOR '+pad2(P.n)+(P.boss?' · BOSS':''),MAP.name,(P.twist?NR.TWISTS[P.twist].name+' · ':'')+NR.goalText(P.goal)); sfx('ding'); }
  else if(RUN.mode==='daily'&&P){ intro('DAILY CHALLENGE',MAP.name,NR.TWISTS[P.twist].name+' · '+HERO.name); sfx('ding'); }
  else if(RUN.mode==='dojo') dojoBegin();
  else firstVisit();
}
let starting=false;
function start(){
  if(starting) return; starting=true;
  try{
    if(NR.dropBanners) NR.dropBanners('Mission complete');
    if(NR.menu) NR.menu.hideAll();
    prepRun();
    const want=RUN.mode==='dojo'?'dojo':(RUN.stage||stageId), fromMenu=G.state==='title', moved=want!==mapId;
    if(want!==mapId||!MAP) loadStage(want); else R.clearDecals();
    if(fromMenu||moved||!MU.game) MU.game=pickMusic(mapId,true);
    audio(); G=fresh(); G.state='play'; setGear(); G.p=makePlayer(); G.spawnT=.8;
    G.ammo=gun().shots; buildPips(); if(NR.missions) NR.missions.runStart(mapId);
    $('dead').hidden=true; $('clear').hidden=true; $('combo').hidden=true; hideIntro();
    setModeHud(); modeStart(); hud(true); setPlaying(true); perf.t=0; perf.n=0;
  } finally { starting=false; }
}
function play(opts){ RUN=Object.assign({mode:'stage'},opts||{}); start(); }
const nameOf=id=>{ const m=stageList().find(s=>s.id===id); return m?m.name:id; };
/* results are saved the moment you die or time runs out, so restarting during the slow-mo can't dodge them */
function recordEnd(){
  if(G.result) return G.result; let r=null;
  if(RUN.mode==='daily'&&NR.modes) r=NR.modes.dailyRecord(G.kills);
  else if(RUN.mode==='tower'&&NR.modes&&RUN.plan&&!G.cleared) r=NR.modes.towerDied(RUN.plan.n);
  return G.result=r||{};
}
function showDead(reason){
  G.state='dead'; G.deadT=0; setPlaying(false); hideIntro();
  const r=recordEnd();
  $('deadTitle').textContent=reason==='time'?'Time!':'Cut down';
  let A=['Kills',G.kills], B=['Best',best], note='', nb=!!G.newBest, coins=G.kills, again='Go again', mis=true;
  if(RUN.mode==='daily'){ B=['Today',r.best||G.kills]; nb=!!r.newBest; coins=G.kills*2; note='Daily · '+MAP.name+' · '+NR.TWISTS[RUN.twist].name+' · double coins'; RUN.dayBest=r.best; }
  else if(RUN.mode==='tower'){ A=['Floor',RUN.plan.n]; B=['Record',r.best||0]; nb=false; mis=false;
    note=r.to<RUN.plan.n?'You fall to floor '+r.to+(r.to===r.check&&r.check>1?', the last checkpoint':''):'The checkpoint holds. You stay on floor '+r.to; again='Climb from floor '+r.to; }
  $('dkA').textContent=A[0]; $('deadKills').textContent=A[1]; $('dkB').textContent=B[0]; $('deadBest').textContent=B[1];
  $('newBest').hidden=!nb; const dn=$('deadNote'); dn.textContent=note; dn.hidden=!note; $('btnAgain').textContent=again;
  if(mis&&NR.fillMissions) NR.fillMissions($('deadMissions'),true); else $('deadMissions').hidden=true;
  if(NR.store) NR.store.addCoins(coins); $('deadCoins').textContent='+'+coins+(coins===1?' coin':' coins');
  $('dead').hidden=false; $('btnAgain').focus();
}
function showClear(){
  G.state='clear'; setPlaying(false); hideIntro(); const I=G.clearInfo||{};
  $('clN').textContent=RUN.plan.n; $('clCoins').textContent='+'+(I.coins||0)+' coins';
  const nx=I.next; $('clNext').textContent=nx?'Next: floor '+nx.n+' · '+nameOf(nx.stage)+' · '+(nx.twist?NR.TWISTS[nx.twist].name+' · ':'')+NR.goalText(nx.goal):'';
  $('clCheck').hidden=!I.checkpoint; $('clGo').textContent='Floor '+(nx?nx.n:RUN.plan.n+1);
  $('clear').hidden=false; $('clGo').focus();
}
function sim(dt,inp,rdt){
  if(G.p.alive&&G.state==='play'&&!G.over) updatePlayer(dt,inp);
  updateWorld(dt); updMode(dt,rdt);
}
function step(rdt,inp){
  G.time+=rdt; G.shake=Math.max(0,G.shake-rdt*16); G.flash=Math.max(0,G.flash-rdt*2.4); G.cheer-=rdt;
  for(const c of crowd) c.anim+=rdt;
  if(G.state==='title') return;
  updBubbles(rdt); if(G.introT>0) G.introT-=rdt;
  if(inp.restart&&RUN.mode!=='dojo'&&G.state!=='clear'){ start(); return; }
  const dying=!G.p.alive; if(dying) G.dieT+=rdt; if(G.cine) G.cine.t+=rdt;
  if(G.state==='dead'){ G.deadT+=rdt; if(G.deadT>.7&&(inp.slash||inp.dash||inp.gun)){ start(); return; } }
  if(G.stop>0){ G.stop-=rdt; return; }
  let dt=rdt; if(G.slow>0){ G.slow-=rdt; dt*=.35; }
  if(dying) dt*=deathScale(G.dieT); else if(G.cine&&G.cine.t<1.1) dt*=.3;
  sim(dt,inp,rdt);
  if(tw('fast')&&!dying&&!G.cine&&G.state==='play') sim(dt,Object.assign({},inp,{slash:IN.held.has('slash'),dash:false,gun:false,special:false}),0);
  if(dying&&G.state==='play'&&G.dieT>1.85) showDead();
}
let last=performance.now();
/* effects quality: 'auto' watches the first seconds of play and lowers effects on slow phones */
const perf={t:0,n:0,done:false};
function applyFx(){ const fx=(NR.settings&&NR.settings.fx)||'auto'; R.low=fx==='low'||(fx==='auto'&&perf.lowered===true); R.resize(); }
function loop(now){
  requestAnimationFrame(loop);
  const raw=Math.max(0,(now-last)/1000), dt=Math.min(.033,raw); last=now;
  const inp=readInput();
  if(!NR.paused&&!document.hidden){
    step(dt,inp); updPetals(dt); updWeather(dt); if(SM&&SM.ambient) SM.ambient(dt);
    if(G.state==='play'&&!perf.done&&raw<.25&&(NR.settings&&NR.settings.fx||'auto')==='auto'){ perf.t+=raw; perf.n++;
      if(perf.t>4){ perf.done=true; if(perf.t/perf.n>.024){ perf.lowered=true; applyFx(); NR.toast&&NR.toast('Effects lowered for smoother play'); } } }
  } else rainAmbience();
  clubMusic(); musicUpdate();
  render(); hud(false);
}
NR.renderer=R; NR.sfx=sfx;
function toggleSound(){ AC.on=!AC.on; try{ localStorage.setItem('neon-ronin-sound',AC.on?'on':'off'); }catch(e){} if(AC.on) audio(); if(NR.syncSettings) NR.syncSettings(); }
function toTitle(){ G=fresh(); RUN={mode:'stage'}; MU.game=null; hideIntro(); if(mapId!==stageId) loadStage(stageId); R.clearDecals(); setPlaying(false);
  $('dead').hidden=true; $('clear').hidden=true; $('combo').hidden=true; setModeHud(); hud(true); if(NR.menu) NR.menu.show('main'); }
NR.game={start,play,toTitle,applyFx,toggleSound,state:()=>G.state,soundOn:()=>AC.on,mode:()=>RUN.mode,hero:()=>HERO&&HERO.id,
  stages:()=>stageList(), stageIds, mapName:()=>MAP&&MAP.name, stageId:()=>stageId, mapId:()=>mapId, setStage:id=>NR.applyMap(id), nameOf,
  bestFor:id=>{ try{ return +localStorage.getItem('neon-ronin-best-'+id)||0; }catch(e){ return 0; } },
  dojoActive:()=>RUN.mode==='dojo'&&G.state==='play'&&!!G.dojo&&!G.dojo.free, dojoSkip:()=>NR.dojoSkip(),
  preview:id=>{ if(G.state!=='title'||!id||!MAP) return; if(id!==mapId) loadStage(id); },
  prepMusic:stage=>{ const id=pickMusic(stage,false); if(id) loadTrack(id); },
  ready:false, unlockAudio};
$('btnAgain').addEventListener('click',()=>start());
$('btnMenu').addEventListener('click',toTitle);
$('clGo').addEventListener('click',()=>start());
$('clMenu').addEventListener('click',toTitle);
addEventListener('keydown',e=>{ if((G.state==='dead'||G.state==='clear')&&e.key==='Escape'){ e.preventDefault(); toTitle(); } });

/* ---------- stages ---------- */
NR.stageMaps={};
const ORDER=['sakura','station','roof','harbor','shrine','crossing','club','castle','mirrors','teahouse','village','bamboo','corridor','lobby','hotel','vault','bathhouse','kaiju','highway','hillhouse','waveplanet','freeport','noir','garden','tunnel','ward','garage','temple','motel','prison','camper','trading','frontier','diner'];
function stageList(){
  const l=ORDER.map(id=>NR.stageMaps[id]).filter(Boolean);
  const um=NR.userAssets&&NR.userAssets.map;
  if(um) l.push(Object.assign(um,{id:'custom',name:'Your map',tag:'Your map · 2084',blurb:'Your own arena. One cut kills them. One hit kills you.'}));
  if(!l.length&&NR.procMap) l.push(Object.assign(NR.procMap,{id:'fallback',name:'Back Alley',tag:'Back Alley · 2084',blurb:''}));
  return l;
}
NR.applyMap=function(id){
  const list=stageList();
  if(id) stageId=id;
  else if(stageId==='custom'&&!(NR.userAssets&&NR.userAssets.map)) stageId='sakura';
  if(!list.find(s=>s.id===stageId)) stageId=list[0].id;
  loadStage(stageId); best=loadBest();
  try{ localStorage.setItem('neon-ronin-stage',stageId); }catch(e){}
  if(NR.menu) NR.menu.onStage(MAP);
  if(G.state==='play'&&RUN.mode==='stage') start();
  hud(true);
};
async function init(){
  try{ await Promise.race([document.fonts.load('10px "DotGothic16"',NR.SIGN_TEXT+NR.TAUNT_TEXT),new Promise(r=>setTimeout(r,3000))]); }catch(e){}
  NR.procMap=NR.buildMap();
  SPR.hero=NR.makeChar(NR.SPECS.hero); SPR.shooter=NR.makeChar(NR.SPECS.shooter); SPR.tank=NR.makeChar(NR.SPECS.tank);
  SPR.grunts=NR.GRUNTS.map(s=>NR.makeChar(s));
  const r=NR.rng(99);
  crowd=[]; for(let i=0;i<14;i++) crowd.push({slot:'crowd',spr:NR.makeChar(NR.civilian(r)),x:86+i*21+(r()*8-4),y:206+r()*8,face:r()<.5?1:-1,ph:r()*6,anim:0,pose:'idle',moving:false,hitT:0});
  peds=[{slot:'ped',spr:NR.makeChar(NR.civilian(r)),x:246,y:70,face:1,anim:0,pose:'idle',moving:false,hitT:0},{slot:'ped',spr:NR.makeChar(NR.civilian(r)),x:258,y:71,face:-1,anim:0,pose:'idle',moving:false,hitT:0}];
  const loads=[NR.SAKURA,NR.STATION,NR.ROOF,NR.HARBOR,NR.SHRINE,NR.CROSSING,NR.CLUB,NR.CASTLE,NR.MIRRORS,NR.TEAHOUSE,NR.VILLAGE,NR.BAMBOO,NR.CORRIDOR,NR.LOBBY,NR.HOTEL,NR.VAULT,NR.BATHHOUSE,NR.KAIJU,NR.HIGHWAY,NR.HILLHOUSE,NR.WAVEPLANET,NR.FREEPORT,NR.NOIR,NR.GARDEN,NR.TUNNEL,NR.WARD,NR.GARAGE,NR.TEMPLE,NR.MOTEL,NR.PRISON,NR.CAMPER,NR.TRADING,NR.FRONTIER,NR.DINER,NR.DOJO].filter(Boolean);
  /* the splash counts maps in as they arrive (the first visit downloads all of them; after that they come from the cache) */
  let got=0; const tot=loads.length, sp=document.getElementById('spGo'), tick=()=>{ got++; if(sp&&!NR.game.ready) sp.textContent='Loading '+Math.round(got/tot*100)+'%'; };
  const loadP=loads.map(cfg=>NR.loadImageMap(cfg).then(m=>{ NR.stageMaps[cfg.id]=m; }).catch(()=>{}).then(tick));
  await Promise.all(loadP.concat([NR.loadChars().catch(()=>{})]));
  try{ if(NR.Assets) await NR.Assets.restore(); }catch(e){}
  NR.applyMap(stageId); initPetals(); initRain(); setModeHud();
  audio(); loadTrack('menu');
  if(NR.leaderboard&&NR.leaderboard.init) NR.leaderboard.init();
  if(window.ResizeObserver) new ResizeObserver(()=>R.resize()).observe(canvas); else addEventListener('resize',()=>R.resize());
  R.resize(); hud(true); requestAnimationFrame(loop);
  NR.game.ready=true; if(NR.onReady) NR.onReady();
}
/* what the stage modules in movies.js can reach */
NR.core={
  get G(){ return G; }, get MAP(){ return MAP; }, get RUN(){ return RUN; },
  R,W,H,CH,TAU,C,rnd,pick,clamp,angDiff,inPoly,pushOut,nearestOnPoly,clampArea,onMud,
  kill,hurt,killPlayer,sparks,light,dust,sfx,track,spawnEnemy,frameFor,placeOf,bloodStyle,bloodBurst,addCorpse,cutEnt,glowEnt,drawEnt,taunt,
  collide,inside,area,artFor,get HERO(){ return HERO; }, tw, entImg, blocked, gun, isJin, get SM(){ return SM; }
};
if(NR.defineMovies) NR.defineMovies(NR.core);
if(NR.defineMovies2) NR.defineMovies2(NR.core,NR.movieKit||{});
if(NR.defineEnemies){ NR.defineEnemies(NR.core); ETY=NR.enemyTypes||{}; }
init();
})();
