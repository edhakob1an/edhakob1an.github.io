/* Ana Katana: the newer enemy types. game.js calls these hooks for any enemy whose type is listed here:
   init(e,at) when it spawns, pre(e,dt,d,dx,dy) before the usual AI (return true to skip it), chase(...) to replace the chase step
   (return [tx,ty] to steer, true when it took over), post(e,dt), block(e,a,cause) to shrug off a hit, died(e,a,cause), em(e,en,t) to draw light.
   _pick, _update, _lights and _em are called once per frame for shared things like bombs and drones. */
(function(){
'use strict';
const NR=window.NR=window.NR||{};

NR.defineEnemies=function(K){
const {R,W,H,TAU,rnd,pick,clamp,angDiff,inPoly,sparks,light,dust,sfx,kill,killPlayer,taunt,collide}=K;
const T={}; NR.enemyTypes=T;
const G=()=>K.G;
const buzz=v=>{ if(NR.buzz) NR.buzz(v); };
const live=()=>{ const g=G(); return g.state==='play'&&g.p&&g.p.alive; };
const count=t=>G().enemies.filter(e=>!e.dead&&e.type===t).length;
const isPH=slot=>{ const a=NR.charArt&&NR.charArt[slot]; return !a||a.placeholder; };
const feet=e=>e.y-(e.z||0)+1; /* bottom edge of the sprite */

/* ---------- the first time you meet each one, a banner says what it does ---------- */
const SEEN_KEY='ana-katana-seen-v1'; let seen={};
try{ seen=JSON.parse(localStorage.getItem(SEEN_KEY)||'{}')||{}; }catch(e){}
const INFO={shield:['Riot Shield','Blocks from the front. Get behind him.'],overload:['Overload','Explodes. Shoot him in a crowd, or cut and dash away.'],
  shinobi:['Shinobi','Invisible while he moves. Watch for red eyes.'],lancer:['Lancer','Twice your reach. Step off the red line.'],hacker:['Hacker','Sends drones. Kill him and they fall.']};
function meet(type){ const g=G(); if(seen[type]||g.state!=='play'||!INFO[type]||(K.RUN&&K.RUN.mode==='dojo')) return; seen[type]=1; try{ localStorage.setItem(SEEN_KEY,JSON.stringify(seen)); }catch(e){}
  if(NR.banner) NR.banner('New enemy · '+INFO[type][0],INFO[type][1]); }

/* which of the new types replaces a plain thug, by how hot the fight is */
T._pick=function(k){
  const r=Math.random();
  if(k>=8&&r<.10) return 'lancer';
  if(k>=10&&r<.19&&count('shield')<2) return 'shield';
  if(k>=12&&r<.25&&count('hacker')<1) return 'hacker';
  if(k>=14&&r<.33&&count('overload')<2) return 'overload';
  if(k>=18&&r<.40&&count('shinobi')<2) return 'shinobi';
  return null;
};

/* =========================================================
   RIOT SHIELD: blocks everything from the front, turns slowly
   ========================================================= */
T.shield={
  init(e){ const p=G().p; e.slot='shield'; e.spd=30; e.faceA=p?Math.atan2(p.y-e.y,p.x-e.x):Math.PI; e.blockT=0; meet('shield'); },
  pre(e,dt,d,dx,dy){
    e.blockT=Math.max(0,e.blockT-dt);
    const want=Math.atan2(dy,dx); let df=want-e.faceA; df=Math.atan2(Math.sin(df),Math.cos(df));
    const rate=(e.state==='stagger'?1:2.3)*dt; e.faceA+=clamp(df,-rate,rate);
    return false; },
  post(e){ if(e.state!=='wind') e.face=Math.cos(e.faceA)>=0?1:-1; },
  block(e,a,cause){
    if(!(cause==='slash'||cause==='gun'||cause==='deflect'||cause==='wave')) return false;
    if(angDiff(a+Math.PI,e.faceA)>1.15) return false;
    const g=G(), sx=e.x+Math.cos(e.faceA)*7, sy=e.y+Math.sin(e.faceA)*4;
    e.blockT=.18; sparks(sx,sy,9,[150,235,255]); light(sx,sy-6,34,[120,220,255],.9,.12); sfx('clang');
    e.kx=Math.cos(a)*50; e.ky=Math.sin(a)*40; e.x+=Math.cos(a)*2; e.y+=Math.sin(a)*1.5;
    if(cause==='slash'&&g.p){ g.p.vx-=Math.cos(a)*90; g.p.vy-=Math.sin(a)*70; g.stop=Math.max(g.stop,.04); buzz(12); }
    if(Math.random()<.25) taunt(e,'enter');
    return true; },
  em(c,e,t){
    const a0=e.faceA, k=e.blockT>0?1:.55;
    c.globalAlpha=.6*k; c.strokeStyle='#7fe8ff'; c.lineWidth=1; c.beginPath(); c.ellipse(e.x,e.y+.5,10,3.6,0,a0-1.15,a0+1.15); c.stroke();
    if(isPH('shield')){ const sx=e.x+Math.cos(a0)*7, sy=e.y+Math.sin(a0)*3.5, w=Math.abs(Math.sin(a0))*5+2;
      c.globalAlpha=.25+.3*k; c.fillStyle='#4fd8ff'; c.fillRect(sx-w/2,sy-21,w,18);
      c.globalAlpha=.8*k+.2; c.fillStyle='#c8f6ff'; c.fillRect(sx-w/2,sy-21,w,1); c.fillRect(sx-w/2,sy-4,w,1); c.fillRect(sx-w/2,sy-21,.8,18); c.fillRect(sx+w/2-.8,sy-21,.8,18); }
    c.globalAlpha=1; }
};

/* =========================================================
   OVERLOAD: sprints in, fuses, explodes. Cut him and the core drops; shoot him and it goes off right there.
   ========================================================= */
const bombs=()=>{ const g=G(); return g.xbombs||(g.xbombs=[]); };
const blasts=()=>{ const g=G(); return g.xblasts||(g.xblasts=[]); };
function explode(x,y){
  const g=G(); g.shake=Math.max(g.shake,9); g.flash=Math.max(g.flash,.3); sfx('crash'); sfx('bang'); buzz([40,30,80]);
  blasts().push({x,y,t:0});
  for(let i=0;i<26;i++){ const a=rnd(0,TAU), sp=rnd(50,170); g.parts.push({k:'s',x,y,z:rnd(2,14),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.6,life:rnd(.3,.7),max:.7,c:pick([[255,170,60],[255,110,40],[255,230,150]])}); }
  for(let i=0;i<14;i++) dust(x+rnd(-14,14),y+rnd(-5,5));
  light(x,y-6,100,[255,150,60],1,.45);
  const d=R.dc; d.fillStyle='rgba(12,8,8,.45)'; d.beginPath(); d.ellipse(x,y,20,8,0,0,TAU); d.fill(); d.fillStyle='rgba(30,14,8,.35)'; d.beginPath(); d.ellipse(x,y,11,4,0,0,TAU); d.fill();
  for(const o of g.enemies){ if(o.dead||(o.z||0)>14) continue; const dx=(o.x-x)/36, dy=(o.y-y)/20; if(dx*dx+dy*dy<1) kill(o,Math.atan2(o.y-y,o.x-x),'blast'); }
  const p=g.p; if(p&&p.alive&&p.inv<=0&&g.state==='play'){ const dx=(p.x-x)/30, dy=(p.y-y)/17; if(dx*dx+dy*dy<1) killPlayer(Math.atan2(p.y-y,p.x-x)); }
}
T.overload={
  init(e){ e.slot='overload'; e.spd=rnd(68,76); e.fuse=0; meet('overload'); },
  pre(e,dt){
    if(e.state!=='fuse') return false;
    e.fuse-=dt; e.moving=false; e.pose='wind'; e.x+=rnd(-.4,.4);
    if(Math.random()<dt*20) sparks(e.x,e.y-12,2,[255,190,90]);
    if(e.fuse<=0){ e.exploded=true; const x=e.x, y=e.y; kill(e,0,'blast'); explode(x,y); }
    return true; },
  chase(e,dt,d,dx,dy){
    if(d<21&&e.cd<=0&&e.state==='chase'){ e.state='fuse'; e.fuse=.7; sfx('lockon'); if(Math.random()<.6) taunt(e,'enter',true); return true; }
    return [dx/d,dy/d]; },
  died(e,a,cause){
    if(e.exploded) return; e.exploded=true;
    if(cause==='slash'||cause==='wave'){ bombs().push({x:e.x+Math.cos(a)*6,y:e.y+Math.sin(a)*3,t:.55}); sfx('lockon'); }
    else { const x=e.x, y=e.y; G().timers.push({t:cause==='blast'?.09:.02,fn:()=>explode(x,y)}); } },
  em(c,e,t){
    const f=e.state==='fuse'?(Math.floor(t*16)%2?1:.3):.55+.35*Math.sin(t*6+e.anim*3), cx=e.x, cy=isPH('overload')?e.y-12:feet(e)-16.5;
    c.globalAlpha=.5*f; c.fillStyle='#ff8a2a'; c.beginPath(); c.arc(cx,cy,4.5,0,TAU); c.fill();
    c.globalAlpha=f; c.fillStyle='#fff0c0'; c.fillRect(cx-1,cy-1,2,2); c.globalAlpha=1;
    if(e.state==='fuse'){ const on=Math.floor(t*12)%2; c.save(); c.setLineDash([3,2]); c.lineDashOffset=-t*30; c.strokeStyle=on?'rgba(255,60,40,.9)':'rgba(255,170,60,.45)'; c.lineWidth=1;
      c.beginPath(); c.ellipse(e.x,e.y,30,17,0,0,TAU); c.stroke(); c.restore(); } }
};

/* =========================================================
   SHINOBI: invisible on the move, blinks behind you, appears only to strike
   ========================================================= */
T.shinobi={
  init(e){ e.slot='shinobi'; e.spd=rnd(60,66); e.cloak=1; e.reveal=0; e.blinkCd=rnd(2,4); meet('shinobi'); },
  pre(e,dt){
    e.reveal=Math.max(0,e.reveal-dt); e.blinkCd-=dt;
    const show=e.reveal>0||e.state==='wind'||e.state==='recover'||e.state==='stagger'||e.hitT>0||!live();
    e.cloak+=((show?0:1)-e.cloak)*Math.min(1,dt*(show?14:5));
    return false; },
  chase(e,dt,d){
    const g=G(), p=g.p;
    if(d>50&&d<150&&e.blinkCd<=0&&Math.random()<dt*1.1&&inPoly(p.x,p.y,K.area())){
      const back=p.aim+Math.PI+rnd(-.5,.5); let bx=p.x+Math.cos(back)*20, by=p.y+Math.sin(back)*12;
      if(!inPoly(bx,by,K.area())){ bx=p.x-Math.cos(back)*20; by=p.y-Math.sin(back)*12; }
      if(!inPoly(bx,by,K.area())) return undefined;
      smoke(e.x,e.y); e.x=bx; e.y=by; smoke(bx,by); sfx('dash');
      e.state='wind'; e.wt=.48; e.atkA=Math.atan2(p.y-by,p.x-bx); e.face=Math.cos(e.atkA)>=0?1:-1; e.moving=false; e.reveal=.7; e.blinkCd=rnd(4,6);
      return true; }
    return undefined; },
  em(c,e,t){
    if(e.cloak<.3) return; const ph=isPH('shinobi'), fr=K.frameFor(e), h=fr.img.height/fr.res*(e.scale||1);
    const ey=ph?e.y-(e.z||0)-h*.78:feet(e)-(e.moving?20.8:22), ex=e.x+e.face*(ph?1.6:(e.moving?2.6:1.3)), b=.6+.4*Math.sin(t*7+e.anim*5);
    c.globalAlpha=b*e.cloak; c.fillStyle='#ff2840'; c.fillRect(ex-1.5,ey,1,.7); c.fillRect(ex+.5,ey,1,.7);
    c.globalAlpha=.25*b*e.cloak; c.beginPath(); c.arc(ex,ey+.3,2.5,0,TAU); c.fill(); c.globalAlpha=1; }
};
function smoke(x,y){ const g=G(); for(let i=0;i<10;i++) g.parts.push({k:'d',x:x+rnd(-5,5),y:y+rnd(-2,2),z:rnd(2,16),vz:rnd(4,14),life:.5,max:.5}); for(let i=0;i<5;i++) g.parts.push({k:'s',x:x+rnd(-4,4),y,z:rnd(4,18),vx:rnd(-20,20),vy:rnd(-8,8),life:.35,max:.35,c:[190,120,255]}); }

/* =========================================================
   LANCER: long thrust down a telegraphed line; skewers his own side too
   ========================================================= */
const REACH=50;
function segDist(px,py,ax,ay,bx,by){ const vx=bx-ax, vy=by-ay, t=clamp(((px-ax)*vx+(py-ay)*vy)/((vx*vx+vy*vy)||1),0,1); return Math.hypot(px-(ax+vx*t),(py-(ay+vy*t))/.75); }
T.lancer={
  init(e){ e.slot='lancer'; e.spd=rnd(38,44); meet('lancer'); },
  pre(e,dt){
    const g=G();
    if(e.state==='thrustw'){ e.wt-=dt; e.pose='wind'; e.moving=false; if(e.wt<=0){ e.state='thrust'; e.tt=.16; e.hits=new Set(); sfx('whoosh'); } return true; }
    if(e.state==='thrust'){
      e.tt-=dt; e.pose='atk'; e.moving=true; const a=e.atkA; e.x+=Math.cos(a)*170*dt; e.y+=Math.sin(a)*130*dt;
      const ax=e.x, ay=e.y, bx=e.x+Math.cos(a)*(REACH-14), by=e.y+Math.sin(a)*(REACH-14)*.75;
      const p=g.p; if(p&&p.alive&&p.inv<=0&&segDist(p.x,p.y,ax,ay,bx,by)<6) killPlayer(a);
      for(const o of g.enemies){ if(o===e||o.dead||e.hits.has(o)||(o.z||0)>6||o.drone) continue; if(segDist(o.x,o.y,ax,ay,bx,by)<5.5){ e.hits.add(o); kill(o,a,'spear'); } }
      collide(e); if(e.tt<=0){ e.state='recover'; e.rt=.75; e.pose='idle'; }
      return true; }
    return false; },
  chase(e,dt,d,dx,dy){
    if(d<REACH-4&&e.cd<=0&&e.state==='chase'){ e.state='thrustw'; e.wt=.6; e.atkA=Math.atan2(dy,dx); e.face=dx>=0?1:-1; e.moving=false; if(Math.random()<.15) taunt(e,'enter'); return true; }
    return [dx/d,dy/d]; },
  em(c,e,t){
    const a=e.state==='thrustw'||e.state==='thrust'?e.atkA:(e.face>0?0:Math.PI);
    if(e.state==='thrustw'){ const k=1-e.wt/.6, on=e.wt<.2?Math.floor(t*24)%2:1;
      if(on){ c.globalAlpha=.35+.5*k; c.strokeStyle=e.wt<.2?'#ff3050':'#ff6a80'; c.lineWidth=1; c.save(); c.setLineDash([4,3]);
        c.beginPath(); c.moveTo(e.x+Math.cos(a)*6,e.y-6+Math.sin(a)*4); c.lineTo(e.x+Math.cos(a)*REACH,e.y-6+Math.sin(a)*REACH*.75); c.stroke(); c.restore(); c.globalAlpha=1; } }
    if(isPH('lancer')){ const L=e.state==='thrust'?24:18, hx=e.x+Math.cos(a)*3, hy=e.y-11+Math.sin(a)*2, tx=hx+Math.cos(a)*L, ty=hy+Math.sin(a)*L*.75;
      c.globalAlpha=e.state==='thrust'?1:.75; c.strokeStyle='#ff6ad0'; c.lineWidth=1.4; c.beginPath(); c.moveTo(tx-Math.cos(a)*5,ty-Math.sin(a)*4); c.lineTo(tx,ty); c.stroke(); c.globalAlpha=1; } }
};
/* the spear shaft (stand-in art only) */
function lancerShaft(s,e){ if(!isPH('lancer')||e.dead) return; const a=e.state==='thrustw'||e.state==='thrust'?e.atkA:(e.face>0?0:Math.PI);
  const L=e.state==='thrust'?24:18, hx=e.x-Math.cos(a)*6, hy=e.y-11-Math.sin(a)*3, tx=e.x+Math.cos(a)*3+Math.cos(a)*(L-5), ty=e.y-11+Math.sin(a)*2+Math.sin(a)*(L-5)*.75;
  s.strokeStyle='#4a3a30'; s.lineWidth=1; s.beginPath(); s.moveTo(hx,hy); s.lineTo(tx,ty); s.stroke(); }

/* =========================================================
   HACKER: keeps his distance and launches drones that dive at you
   ========================================================= */
T.hacker={
  init(e){ e.slot='hacker'; e.spd=34; e.castCd=rnd(1.5,2.5); meet('hacker'); },
  pre(e,dt){
    e.castCd-=dt;
    if(e.state==='cast'){ e.ct-=dt; e.moving=false; e.pose='atk';
      if(e.ct<=0){ const g=G(); let n=2-g.enemies.filter(o=>!o.dead&&o.owner===e).length;
        for(let i=0;i<n;i++){ const dr=K.spawnEnemy({x:e.x+(i?8:-8),y:e.y+1,type:'drone',src:'drone'}); if(dr) dr.owner=e; }
        sfx('holo'); light(e.x,e.y-10,40,[90,240,220],.9,.3); e.state='chase'; e.castCd=rnd(6,8); }
      return true; }
    return false; },
  chase(e,dt,d,dx,dy){
    const g=G();
    if(e.castCd<=0&&K.inside(e)&&g.enemies.filter(o=>!o.dead&&o.owner===e).length<2){ e.state='cast'; e.ct=.8; e.moving=false; if(Math.random()<.5) taunt(e,'enter',true); sfx('lockon'); return true; }
    const want=d>170?1:d<110?-1:0; let tx=dx/d*want, ty=dy/d*want; const side=(e.anim%7<3.5)?1:-1; tx+=-dy/d*.4*side; ty+=dx/d*.4*side; return [tx,ty]; },
  died(e){ const g=G(); let i=0; for(const o of g.enemies) if(!o.dead&&o.owner===e){ const dr=o; dr.falling=true; g.timers.push({t:.15+(i++)*.18,fn:()=>{ if(!dr.dead){ kill(dr,Math.PI/2,'crash'); } }}); } },
  em(c,e,t){
    const cast=e.state==='cast', ph=isPH('hacker'), hx=e.x+e.face*(ph?5:2), hy=ph?e.y-11:feet(e)-18, f=cast?.9:.35+.15*Math.sin(t*9+e.anim);
    if(ph){ c.globalAlpha=f; c.fillStyle='#6ff6d8'; c.fillRect(hx-3,hy-1,6,2.2); c.globalAlpha=f*.5; c.fillRect(hx-4,hy-2,8,4); }
    else if(cast){ c.globalAlpha=.35+.3*Math.sin(t*30); c.fillStyle='#8ffff0'; c.beginPath(); c.ellipse(hx,hy,5,3,0,0,TAU); c.fill(); }
    if(cast){ const k=1-e.ct/.8; c.globalAlpha=1-k; c.strokeStyle='#8ffff0'; c.lineWidth=.8; c.beginPath(); c.ellipse(e.x,e.y,4+k*14,(4+k*14)*.4,0,0,TAU); c.stroke(); }
    c.globalAlpha=1; }
};

/* =========================================================
   DRONE: hovers, picks a moment, dives
   ========================================================= */
T.drone={
  mech:true,
  init(e){ e.slot='drone'; e.drone=true; e.scale=isPH('drone')?1.35:1; e.z=10; e.vz=0; e.state='fly'; e.spd=72; e.cd=rnd(.8,1.6); e.orb=rnd(0,TAU); e.entry=null; e.vx=0; e.vy=0; e.spr=null; },
  pre(e,dt,d,dx,dy){
    const g=G(), p=g.p; e.anim+=dt*3; e.moving=true;
    if(e.falling){ e.z=Math.max(0,e.z-dt*30); return true; }
    e.z=10+Math.sin(e.anim*2)*1.2; e.cd-=dt;
    if(e.state==='fly'){
      e.orb+=dt*1.3; const tx=p.x+Math.cos(e.orb)*30, ty=p.y+Math.sin(e.orb)*16, ax=tx-e.x, ay=ty-e.y, al=Math.hypot(ax,ay)||1;
      e.vx+=(ax/al*e.spd-e.vx)*Math.min(1,dt*3); e.vy+=(ay/al*e.spd*.8-e.vy)*Math.min(1,dt*3);
      for(const o of g.enemies){ if(o===e||o.dead||!o.drone) continue; const ox=e.x-o.x, oy=e.y-o.y, od=Math.hypot(ox,oy); if(od<12&&od>0){ e.vx+=ox/od*40*dt*10; e.vy+=oy/od*30*dt*10; } }
      e.x+=e.vx*dt; e.y+=e.vy*dt; e.face=e.vx>=0?1:-1;
      if(d<42&&e.cd<=0&&p.alive){ e.state='aim'; e.at=.45; e.atkA=Math.atan2(dy,dx); sfx('lockon'); } }
    else if(e.state==='aim'){ e.at-=dt; e.atkA=Math.atan2(dy,dx); e.face=dx>=0?1:-1; e.x+=Math.cos(e.atkA+Math.PI)*8*dt; if(e.at<=0){ e.state='dive'; e.dt2=.3; e.vx=Math.cos(e.atkA)*230; e.vy=Math.sin(e.atkA)*175; sfx('whoosh'); } }
    else if(e.state==='dive'){ e.dt2-=dt; e.x+=e.vx*dt; e.y+=e.vy*dt; e.z=Math.max(4,e.z-dt*30);
      if(p.alive&&p.inv<=0&&g.state==='play'&&Math.hypot(p.x-e.x,p.y-e.y)<7) killPlayer(e.atkA);
      if(e.dt2<=0){ e.state='fly'; e.cd=rnd(1.2,2.2); e.vx*=.3; e.vy*=.3; } }
    else { e.state='fly'; }
    e.x=clamp(e.x,4,W-4); e.y=clamp(e.y,24,H-4);
    return true; },
  em(c,e,t){
    const ph=isPH('drone'), ex=e.x+e.face*(ph?3.4:4.1), ey=ph?e.y-e.z-5.6:feet(e)-5.3, aim=e.state==='aim', b=aim?(Math.floor(t*20)%2?1:.4):.7;
    c.globalAlpha=b; c.fillStyle='#ff3048'; c.fillRect(ex-.8,ey-.8,1.6,1.6); c.globalAlpha=.3*b; c.beginPath(); c.arc(ex,ey,3,0,TAU); c.fill();
    if(aim){ c.globalAlpha=.6; c.strokeStyle='#ff3048'; c.lineWidth=.7; c.save(); c.setLineDash([2,2]); c.beginPath(); c.moveTo(e.x,e.y-e.z); c.lineTo(e.x+Math.cos(e.atkA)*60,e.y-e.z+Math.sin(e.atkA)*45+e.z*.5); c.stroke(); c.restore(); }
    c.globalAlpha=1; }
};
/* drone art: drawn here until a drawn drone arrives (idle frame + two rotor frames) */
function droneArt(){
  const cv=NR.cv, mk=(ph,glow)=>{ const c=cv(32,22), x=c.getContext('2d');
    const rot=(cx,cy)=>{ x.fillStyle=glow?'rgba(0,0,0,0)':'#3a3f4c'; x.fillRect(cx-1,cy-1,2,3);
      x.fillStyle=glow?'rgba(140,230,255,.0)':'rgba(200,215,235,.75)'; const w=ph===0?10:ph===1?8:4; x.fillRect(cx-w/2,cy-1,w,1); };
    if(!glow){ x.fillStyle='#262a35'; x.fillRect(4,6,24,2); x.fillRect(6,13,20,2);
      rot(4,5); rot(28,5); rot(3,13); rot(29,13);
      x.fillStyle='#2e3340'; x.fillRect(9,7,14,9); x.fillStyle='#454c5e'; x.fillRect(10,7,12,3); x.fillStyle='#1a1d26'; x.fillRect(9,15,14,2);
      x.fillStyle='#5a637a'; x.fillRect(11,8,6,1); x.fillStyle='#ff3048'; x.fillRect(20,11,3,3); x.fillStyle='#ffd0d6'; x.fillRect(21,11,1,1);
      x.fillStyle='#4fd8ff'; x.fillRect(10,16,2,1); x.fillRect(20,16,2,1); }
    else { x.fillStyle='#ff3048'; x.fillRect(20,11,3,3); x.fillStyle='#4fd8ff'; x.fillRect(10,16,2,1); x.fillRect(20,16,2,1); }
    return c; };
  const frames=[mk(0,false),mk(1,false),mk(2,false)], glow=[mk(0,true),mk(1,true),mk(2,true)];
  return {frames,flipped:frames.map(NR.flip),glow,glowF:glow.map(NR.flip),res:2,placeholder:true};
}
NR.extraArt=Object.assign(NR.extraArt||{},{drone:droneArt()});

/* ---------- shared per-frame work: dropped cores, blast rings, spear shafts ---------- */
T._update=function(dt){
  const B=bombs(); for(const b of B){ b.t-=dt; if(b.t<=0&&!b.done){ b.done=true; explode(b.x,b.y); } } const g=G(); if(B.some(b=>b.done)) g.xbombs=B.filter(b=>!b.done);
  const X=blasts(); for(const r of X) r.t+=dt; if(X.length) g.xblasts=X.filter(r=>r.t<.5);
};
T._lights=function(dyn){
  const g=G(), t=g.time;
  for(const b of bombs()) dyn.push({x:b.x,y:b.y,r:40,c:[255,120,40],i:Math.floor(t*14)%2?.9:.4});
  for(const e of g.enemies){ if(e.dead) continue;
    if(e.type==='overload') dyn.push({x:e.x,y:e.y-8,r:e.state==='fuse'?44:26,c:[255,140,50],i:e.state==='fuse'?(Math.floor(t*16)%2?.9:.3):.35});
    else if(e.type==='hacker') dyn.push({x:e.x,y:e.y-8,r:20,c:[90,240,210],i:.35});
    else if(e.type==='drone') dyn.push({x:e.x,y:e.y,r:16,c:[255,50,70],i:.3}); }
};
T._em=function(c,t){
  for(const b of bombs()){ const on=Math.floor(t*14)%2; c.globalAlpha=on?1:.4; c.fillStyle='#ffb050'; c.beginPath(); c.arc(b.x,b.y-2,2.4,0,TAU); c.fill();
    c.save(); c.setLineDash([3,2]); c.lineDashOffset=-t*30; c.strokeStyle=on?'rgba(255,60,40,.9)':'rgba(255,170,60,.45)'; c.lineWidth=1; c.globalAlpha=1; c.beginPath(); c.ellipse(b.x,b.y,30,17,0,0,TAU); c.stroke(); c.restore(); }
  for(const r of blasts()){ const k=r.t/.5; c.globalAlpha=(1-k)*.9; c.fillStyle='#ffd27a'; c.beginPath(); c.ellipse(r.x,r.y-4,10+k*22,(10+k*22)*.6,0,0,TAU); c.fill();
    c.globalAlpha=(1-k); c.strokeStyle='#ff8a3a'; c.lineWidth=3*(1-k)+.5; c.beginPath(); c.ellipse(r.x,r.y,12+k*40,(12+k*40)*.55,0,0,TAU); c.stroke(); }
  c.globalAlpha=1;
};
/* spear shafts are drawn on the scene layer, right after each lancer */
T.lancer.drawAfter=lancerShaft;
};
})();
