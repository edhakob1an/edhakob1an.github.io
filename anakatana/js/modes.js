/* Ana Katana: daily challenge, the tower, the dojo screen, and the Google Play leaderboard bridge */
(function(){
'use strict';
const NR=window.NR=window.NR||{};
const $=id=>document.getElementById(id);

/* ---------- saved progress for the modes ---------- */
const KEY='ana-katana-modes-v1';
const S={daily:{day:null,best:0,tries:0,hist:{},streak:0,last:null},tower:{floor:1,best:0,check:1},dojo:{done:false},local:{}};
try{ const s=JSON.parse(localStorage.getItem(KEY)||'null');
  if(s&&typeof s==='object'){ Object.assign(S.daily,s.daily||{}); Object.assign(S.tower,s.tower||{}); Object.assign(S.dojo,s.dojo||{}); S.local=s.local||{};
    S.tower.floor=Math.max(1,S.tower.floor|0); S.tower.check=Math.max(1,S.tower.check|0); } }catch(e){}
function persist(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }

/* ---------- leaderboards ----------
   In the Android build (Capacitor + @openforge/capacitor-game-connect) scores go to Google Play Games.
   Put the leaderboard IDs from Play Console into NR.LEADERBOARDS (progress.js). On the web, scores stay on this device. */
function plugin(){ const C=window.Capacitor; try{ return C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.CapacitorGameConnect||null; }catch(e){ return null; } }
function boardId(key){ const L=NR.LEADERBOARDS||{}; if(key==='daily') return L.daily; if(key==='tower') return L.tower; if(key.indexOf('stage:')===0) return (L.stage||{})[key.slice(6)]; return ''; }
NR.leaderboard={
  native:()=>!!plugin(),
  init(){ const P=plugin(); if(P) P.signIn().catch(()=>{}); },
  submit(key,score){ score=Math.max(0,score|0); if(!score) return;
    if(!S.local[key]||score>S.local[key]){ S.local[key]=score; persist(); }
    const P=plugin(), id=boardId(key); if(P&&id) P.submitScore({leaderboardID:id,totalScoreAmount:score}).catch(()=>{}); },
  show(key){ const P=plugin(), id=boardId(key);
    if(P&&id){ P.showLeaderboard({leaderboardID:id}).catch(()=>NR.toast&&NR.toast('Could not open Google Play Games')); return; }
    if(NR.toast) NR.toast('Google Play leaderboards open in the Android app. Here your scores stay on this device.'); },
  best:key=>S.local[key]||0
};

/* ---------- daily ---------- */
const today=()=>NR.dayKey();
const yesterday=()=>NR.dayKey(new Date(Date.now()-864e5));
function rollDay(){ const k=today(); if(S.daily.day!==k){ S.daily.day=k; S.daily.best=0; S.daily.tries=0; } }
function streakNow(){ const D=S.daily; return D.last===today()||D.last===yesterday()?D.streak:0; }

NR.modes={
  dailyPlan(ids){ return NR.dailyPlan(today(),ids); },
  dailyBest(){ rollDay(); return S.daily.best; },
  dailyState(){ rollDay(); return Object.assign({},S.daily,{streak:streakNow()}); },
  dailyRecord(kills){
    rollDay(); const D=S.daily, k=today(); D.tries++;
    if(D.last!==k){ D.streak=D.last===yesterday()?D.streak+1:1; D.last=k; }
    const nb=kills>D.best; if(nb) D.best=kills; D.hist[k]=D.best;
    const keys=Object.keys(D.hist).sort(); while(keys.length>14) delete D.hist[keys.shift()];
    persist(); NR.leaderboard.submit('daily',kills);
    return {best:D.best,newBest:nb&&kills>0,tries:D.tries};
  },
  towerPlan(ids){ return NR.towerFloor(S.tower.floor,ids); },
  towerState:()=>Object.assign({},S.tower),
  towerDied(n){ const T=S.tower, to=Math.max(T.check,n-NR.TOWER.fall); T.floor=to; persist(); return {to,best:T.best,check:T.check}; },
  towerCleared(plan){
    const T=S.tower, n=plan.n; T.best=Math.max(T.best,n); T.floor=n+1; let checkpoint=false;
    if(plan.boss){ T.check=n+1; checkpoint=true; }
    persist(); NR.leaderboard.submit('tower',T.best); if(NR.store) NR.store.addCoins(plan.coins);
    return {coins:plan.coins,checkpoint,next:NR.towerFloor(n+1,NR.game.stageIds())};
  },
  dojoDone(){ if(S.dojo.done) return 0; S.dojo.done=true; persist(); if(NR.store) NR.store.addCoins(50); return 50; },
  dojoState:()=>Object.assign({},S.dojo)
};

/* ---------- daily screen ---------- */
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtDay=k=>{ const [y,m,d]=k.split('-').map(Number); return d+' '+MON[m-1]; };
let tickT=0;
function untilReset(){ const n=new Date(), next=Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()+1), s=Math.max(0,(next-n)/1000|0);
  const h=s/3600|0, m=(s%3600)/60|0; return 'New challenge in '+(h?h+'h ':'')+m+'m'; }
function openDaily(){
  const g=NR.game, P=NR.modes.dailyPlan(g.stageIds()), D=NR.modes.dailyState(), H=NR.HEROES[P.hero], T=NR.TWISTS[P.twist];
  if(g.preview) g.preview(P.stage); if(g.prepMusic) g.prepMusic(P.stage);
  $('dyDate').textContent=fmtDay(P.key)+' · UTC';
  $('dyStage').textContent=g.nameOf(P.stage); $('dyTwist').textContent=T.name; $('dyTwDesc').textContent=T.desc;
  $('dyHero').textContent=H.name+' · '+H.role; $('dyGear').textContent=H.id==='ana'?'Everyone gets the Tachi and the Type-3.':'Everyone gets the same twin pistols and wakizashi.';
  $('dyBest').textContent=D.best; $('dyTries').textContent=D.tries; $('dyStreak').textContent=D.streak;
  const ul=$('dyHist'); ul.innerHTML='';
  for(let i=6;i>=0;i--){ const k=NR.dayKey(new Date(Date.now()-i*864e5)), v=D.hist[k], li=document.createElement('li');
    if(i===0) li.className='today'; if(v==null) li.classList.add('none');
    const sp=document.createElement('span'); sp.textContent=i===0?'Today':fmtDay(k); const b=document.createElement('b'); b.textContent=v==null?'–':v; li.append(sp,b); ul.appendChild(li); }
  const tick=()=>{ $('dyReset').textContent=untilReset(); }; tick(); clearInterval(tickT); tickT=setInterval(()=>{ if($('daily').hidden){ clearInterval(tickT); return; } tick(); },15000);
}
$('dyBack').addEventListener('click',()=>NR.menu.show('main'));
$('dyPlay').addEventListener('click',()=>{ if(NR.game.unlockAudio) NR.game.unlockAudio(); NR.game.play({mode:'daily'}); });
$('dyBoard').addEventListener('click',()=>NR.leaderboard.show('daily'));
NR.menu.register('daily',$('daily'),openDaily,'dyPlay');

/* ---------- dojo screen ---------- */
let djHero=null;
function openDojo(){
  if(!djHero) djHero=NR.loadout().hero||'ana';
  if(NR.game.preview) NR.game.preview('dojo'); if(NR.game.prepMusic) NR.game.prepMusic('dojo');
  const st=NR.modes.dojoState(); $('djTutDone').hidden=!st.done; $('djReward').hidden=!!st.done;
  const host=$('djHeroes'); host.innerHTML='';
  for(const id of Object.keys(NR.HEROES)) host.appendChild(NR.menu.heroCard(id,djHero===id,false,()=>{ djHero=id; openDojo(); }));
  $('djHeroDesc').textContent=NR.HEROES[djHero].name+': '+NR.HEROES[djHero].desc;
}
$('djBack').addEventListener('click',()=>NR.menu.show('main'));
$('djTut').addEventListener('click',()=>{ if(NR.game.unlockAudio) NR.game.unlockAudio(); NR.game.play({mode:'dojo',tryHero:djHero}); });
$('djFree').addEventListener('click',()=>{ if(NR.game.unlockAudio) NR.game.unlockAudio(); NR.game.play({mode:'dojo',tryHero:djHero,free:true}); });
NR.menu.register('dojo',$('dojo'),openDojo,'djTut');
})();
