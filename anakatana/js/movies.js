/* Ana Katana: the movie maps. Each map's mechanics live in a stage module here; game.js calls its hooks
   (update, ambient, collide, blocked, spawn, slash, bullet, kill, amb, and the draw passes ground/scene/over/lights/emBase/emissive)
   while that map is on screen. Map data (positions, sprites) is in stages.js. */
(function(){
'use strict';
const NR=window.NR=window.NR||{}; NR.stageMods=NR.stageMods||{};

NR.defineMovies=function(K){
const {R,W,CH,TAU,rnd,pick,clamp,angDiff,inPoly,pushOut,sparks,light,dust,sfx,kill,killPlayer,spawnEnemy,track,cutEnt}=K;
const RS=NR.RS, hash=NR.hash;

/* ---------- shared helpers ---------- */
/* per-run state for the module, kept in G.mod (a fresh run or a different map starts it over) */
function S(id,make){ const G=K.G; if(!G.mod||G.mod._id!==id){ G.mod=make(); G.mod._id=id; } return G.mod; }
const live=()=>{ const G=K.G; return G.state==='play'&&!!G.p&&G.p.alive; };
const buzz=v=>{ if(NR.buzz) NR.buzz(v); };
/* spawn with a walking route: entry is the first point, the rest are followed in order */
function spawnAt(o,path){ const e=spawnEnemy(o); if(e&&path&&path.length) e.path=path.map(q=>({x:q[0],y:q[1]})); return e; }
function followPaths(){ for(const e of K.G.enemies) if(e.path&&e.state==='enter'&&e.entry&&Math.hypot(e.entry.x-e.x,e.entry.y-e.y)<5){ if(e.path.length) e.entry=e.path.shift(); else e.path=null; } }
/* kill everyone standing inside an ellipse on the floor; returns how many enemies died */
function crushEllipse(x,y,rx,ry,cause,a,zmax){
  const G=K.G; let n=0;
  for(const e of G.enemies){ if(e.dead||(e.z||0)>(zmax||8)) continue; const dx=(e.x-x)/rx, dy=(e.y-y)/ry; if(dx*dx+dy*dy<1){ kill(e,a==null?Math.atan2(e.y-y,e.x-x):a,cause); n++; } }
  const p=G.p; if(p&&p.alive&&p.inv<=0&&G.state==='play'){ const dx=(p.x-x)/rx, dy=(p.y-y)/ry; if(dx*dx+dy*dy<1) killPlayer(a==null?Math.atan2(p.y-y,p.x-x):a); }
  return n;
}
/* simple particles: x/y move on the floor, z is height; g is gravity on z, ay is gravity on screen y */
function stepP(L,dt){
  let j=0;
  for(let i=0;i<L.length;i++){ const q=L[i]; q.life-=dt; if(q.life<=0) continue;
    if(q.ay) q.vy+=q.ay*dt; q.x+=(q.vx||0)*dt; q.y+=(q.vy||0)*dt;
    if(q.vz) q.z+=q.vz*dt;
    if(q.g){ q.vz-=q.g*dt; if(q.z<0){ q.z=0; q.vz=q.bounce&&Math.abs(q.vz)>20?-q.vz*q.bounce:0; q.vx*=.6; q.vy*=.6; if(!q.bounce) q.g=0; } }
    if(q.grow) q.r+=q.grow*dt; if(q.drag){ const k=Math.pow(q.drag,dt); q.vx*=k; q.vy*=k; }
    L[j++]=q; }
  L.length=j;
}
function drawPuffs(s,L,k){ for(const q of L){ if(q.k!==k) continue; const f=1-q.life/q.max, a=q.a*Math.min(1,f*5)*(1-f); if(a<.01) continue;
  s.globalAlpha=a; s.fillStyle=q.c; s.beginPath(); s.ellipse(q.x,q.y-(q.z||0),q.r,q.r*.8,0,0,TAU); s.fill(); } s.globalAlpha=1; }
function drawDots(e,L,k){ for(const q of L){ if(q.k!==k) continue; e.globalAlpha=Math.min(1,q.life/q.max*2)*(q.a||1); e.fillStyle=q.c; const z=q.s||1; e.fillRect(q.x-z/2,q.y-(q.z||0)-z/2,z,z); } e.globalAlpha=1; }
function drawRocks(s,L){ for(const q of L){ if(q.k!=='rock'&&q.k!=='deb') continue; s.globalAlpha=Math.min(1,q.life/q.max*3); s.fillStyle=q.c; s.fillRect(q.x-q.s/2,q.y-(q.z||0)-q.s/2,q.s,q.s); } s.globalAlpha=1; }
const FL={fire:['#ff5a1a','#ffae3a','#fff3c0'],blue:['#1a6aff','#5ad8ff','#eaffff'],pink:['#ff2a9a','#ff7ad0','#fff0fa'],spirit:['#3a9cff','#9fe6ff','#ffffff']};
/* a flickering flame drawn as light, base at x,y */
function flame(e,x,y,s,t,ph,c){
  const f=Math.sin(t*13+ph)*.5+Math.sin(t*23.7+ph*2.3)*.5, h=(5+f*1.3)*s, w=2.2*s, lean=f*.5*s;
  e.globalAlpha=.5; e.fillStyle=c[0]; e.beginPath(); e.moveTo(x-w,y); e.quadraticCurveTo(x-w*.9,y-h*.6,x+lean,y-h); e.quadraticCurveTo(x+w*.9,y-h*.6,x+w,y); e.closePath(); e.fill();
  e.globalAlpha=.75; e.fillStyle=c[1]; e.beginPath(); e.moveTo(x-w*.6,y); e.quadraticCurveTo(x-w*.5,y-h*.45,x+lean*.7,y-h*.72); e.quadraticCurveTo(x+w*.5,y-h*.45,x+w*.6,y); e.closePath(); e.fill();
  e.globalAlpha=.9; e.fillStyle=c[2]; e.beginPath(); e.ellipse(x+lean*.3,y-h*.2,w*.3,h*.18,0,0,TAU); e.fill(); e.globalAlpha=1;
}
/* elevator doors: the two painted door halves slide apart, revealing the car */
function slideDoors(s,r,k,inside,lit){
  const B=K.MAP.base, x0=r[0], y0=r[1], w=r[2]-r[0], h=r[3]-r[1], hw=w/2, off=hw*k*.96;
  s.save(); s.beginPath(); s.rect(x0,y0,w,h); s.clip();
  s.fillStyle=inside; s.fillRect(x0,y0,w,h);
  if(lit){ const g=s.createLinearGradient(0,y0,0,y0+h); g.addColorStop(0,lit); g.addColorStop(1,'rgba(0,0,0,0)'); s.fillStyle=g; s.fillRect(x0+1,y0,w-2,h); }
  s.drawImage(B,x0*RS,y0*RS,hw*RS,h*RS,x0-off,y0,hw,h); s.drawImage(B,(x0+hw)*RS,y0*RS,hw*RS,h*RS,x0+hw+off,y0,hw,h);
  s.restore();
}
/* hide map neon behind a sprite, draw its own glow, then let fighters standing in front hide it */
function glowSprite(e,img,gimg,x,y,w,h,frontY,xf,ga){
  const G=K.G; e.save(); if(xf) xf(e);
  e.globalCompositeOperation='destination-out'; e.drawImage(img,x,y,w,h);
  e.globalCompositeOperation='source-over'; if(gimg){ e.globalAlpha=ga==null?.85:ga; e.drawImage(gimg,x,y,w,h); }
  e.restore();
  e.globalCompositeOperation='destination-out';
  const cx=x+w/2, hw=w/2+14;
  for(const en of G.enemies) if(en.y>frontY&&Math.abs(en.x-cx)<hw) cutEnt(e,en);
  if(G.p&&G.p.alive&&G.state!=='title'&&G.p.y>frontY&&Math.abs(G.p.x-cx)<hw) cutEnt(e,G.p);
  e.globalCompositeOperation='source-over'; e.globalAlpha=1;
}
const elevKill=(e,cause,st)=>{ if(e.src==='elev') st.elevKills++; };

/* =====================================================================
   THE LOBBY: stone pillars you can cut or shoot down onto enemies. They always rebuild, in green code.
   ===================================================================== */
const PIL_H=53;
function pilFoot(p,small){ const w=small?7:9.5, t=small?5:8; return [[p.x-w,p.y-t],[p.x+w,p.y-t],[p.x+w,p.y+1.5],[p.x-w,p.y+1.5]]; }
function lobby(){ const D=K.MAP.D; return {pil:D.pillars.map(([x,y])=>({x,y,hp:6,s:'up',t:0,dir:1,sh:0,ang:0,chunks:null})), el:D.elev.map(()=>({age:9,dur:0,n:0})), spin:0, spinV:.6, glitch:0, glitchT:rnd(12,20)}; }
const LO=()=>S('lobby',lobby);
function elevK(el){ const a=el.age; if(a>=el.dur) return 0; return a<.35?0:a<.75?(a-.35)/.4:a<2.45?1:Math.max(0,1-(a-2.45)/.4); }
function hitPillar(pl,dmg,a){
  const G=K.G; if(pl.s!=='up') return; const was=pl.hp;
  pl.hp-=dmg; pl.sh=.18; sparks(pl.x+rnd(-4,4),pl.y-rnd(4,30),6,[210,235,245]); for(let i=0;i<3;i++) dust(pl.x+rnd(-8,8),pl.y);
  if(pl.hp<=0){ pl.s='fall'; pl.t=0; pl.dir=Math.cos(a)>=0?1:-1; pl.ang=0; sfx('crack'); buzz(14); G.st.pillarsBroken++; track(); }
  else sfx(was>3&&pl.hp<=3?'crack':'hit');
}
function landPillar(pl){
  const G=K.G; pl.s='down'; pl.t=0; pl.ang=0; G.shake=Math.max(G.shake,6); sfx('crumble'); buzz(30);
  const x0=pl.x, x1=pl.x+pl.dir*48, lo=Math.min(x0,x1), hi=Math.max(x0,x1), a=pl.dir>0?0:Math.PI;
  for(const e of G.enemies){ if(e.dead||(e.z||0)>6) continue; if(e.x>lo-4&&e.x<hi+4&&Math.abs(e.y-pl.y)<8) kill(e,a,'pillar'); }
  const p=G.p; if(p&&p.alive&&p.inv<=0&&G.state==='play'&&p.x>lo-3&&p.x<hi+3&&Math.abs(p.y-pl.y)<7) killPlayer(a);
  pl.chunks=[]; for(let i=0;i<9;i++){ const f=(i+.5)/9; pl.chunks.push({x:pl.x+pl.dir*(10+38*f)+rnd(-2,2),y:pl.y+rnd(-4,3),w:rnd(3,6.5),h:rnd(2,4),r:rnd(-.6,.6),c:pick(['#5d6b78','#7d8c99','#4a5662','#93a3b0'])}); }
  for(let i=0;i<26;i++) dust(pl.x+pl.dir*48*Math.random(),pl.y+rnd(-3,3));
  for(let i=0;i<16;i++) G.parts.push({k:'s',x:pl.x+pl.dir*48*Math.random(),y:pl.y+rnd(-3,3),z:rnd(2,10),vx:rnd(-50,50),vy:rnd(-20,20),life:rnd(.3,.6),max:.6,c:[170,200,215]});
  light(pl.x+pl.dir*24,pl.y,60,[150,220,255],.6,.3);
}
function pillarImgs(pl,sp){ if(pl.s==='down') return [sp.p2,sp.g2]; if(pl.s==='build'||(pl.s==='up'&&pl.hp>3)) return [sp.p0,sp.g0]; return [sp.p1,sp.g1]; }
function drawPillar(s,pl,sp){
  if(pl.s!=='fall'&&pl.s!=='down'){ s.fillStyle='rgba(2,4,10,.45)'; s.beginPath(); s.ellipse(pl.x,pl.y,11,3,0,0,TAU); s.fill(); }
  if(pl.s==='fall'){ s.save(); s.translate(pl.x,pl.y); s.rotate(pl.ang); s.drawImage(sp.p1,-18,-PIL_H,36,55); s.restore(); return; }
  if(pl.s==='down'){ s.drawImage(sp.p2,pl.x-18,pl.y-PIL_H,36,55); return; }
  if(pl.s==='build'){ const k=Math.min(1,pl.t/1.4); s.globalAlpha=1-k; s.drawImage(sp.p2,pl.x-18,pl.y-PIL_H,36,55); s.globalAlpha=1;
    const h=55*k; s.save(); s.beginPath(); s.rect(pl.x-20,pl.y+2-h,40,h); s.clip(); s.drawImage(sp.p0,pl.x-18,pl.y-PIL_H,36,55); s.restore(); return; }
  const jx=pl.sh>0?rnd(-1,1):0; s.drawImage(pl.hp<=3?sp.p1:sp.p0,pl.x-18+jx,pl.y-PIL_H,36,55);
}
function codeRain(e,t,r,seed,boost,gl){
  const [x,y,w,h]=r; e.save(); e.beginPath(); e.rect(x,y,w,h); e.clip();
  const n=Math.floor(w/2.2), ox=gl?rnd(-1.5,1.5):0;
  for(let i=0;i<n;i++){ const hh=hash(seed*977+i), v=7+hh%13, ph=(hh>>4)%101, len=4+(hh>>8)%6, cx=x+.8+i*2.2+ox, span=h+len*2.2+8;
    const head=y-len*2.2+((t*v*boost+ph)%span);
    for(let j=0;j<len;j++){ const cy=head-j*2.2; if(cy<y-2||cy>y+h) continue;
      e.globalAlpha=j===0?.95:(1-j/len)*.6; e.fillStyle=j===0?'#e8ffee':'#38ff78'; const g=hash(hh+j*7+Math.floor(t*5+j*.7))&3; e.fillRect(cx,cy,g===0?.8:1.2,g===1?1:1.6); } }
  e.restore(); e.globalAlpha=1;
}
function rebuildFx(e,pl,t){
  const k=Math.min(1,pl.t/1.4), top=pl.y+2-55*k; e.fillStyle='#7dffa8';
  for(let i=0;i<9;i++){ const cx=pl.x-9.5+i*2.2; for(let j=0;j<6;j++){ const y=pl.y-52+((t*40*(1+i%3*.3)+j*9+i*7)%56);
    e.globalAlpha=(1-k*.6)*(.3+.7*((hash(i*31+j+Math.floor(t*10))&7)/7)); e.fillRect(cx,y,1.2,1.6); } }
  e.globalAlpha=.9; e.fillStyle='#c8ffd8'; e.fillRect(pl.x-11,top,22,.8);
  if(pl.chunks){ e.fillStyle='#5dff8a'; e.globalAlpha=Math.max(0,1-pl.t/.8); for(const c of pl.chunks) if(Math.random()<.4) e.fillRect(c.x+rnd(-3,3),c.y-rnd(0,4),1,1.4); }
  e.globalAlpha=1;
}
NR.stageMods.lobby={
  update(dt){
    const M=LO(), G=K.G, D=K.MAP.D; followPaths();
    for(const pl of M.pil){ pl.sh=Math.max(0,pl.sh-dt);
      if(pl.s==='fall'){ pl.t+=dt; const k=Math.min(1,pl.t/.42); pl.ang=pl.dir*Math.PI/2*k*k; if(k>=1) landPillar(pl); }
      else if(pl.s==='down'){ pl.t+=dt; if(pl.t>=18){ const near=q=>q&&!q.dead&&Math.abs(q.x-pl.x)<11&&Math.abs(q.y-pl.y)<9;
          if(!G.enemies.some(near)&&!(G.p&&G.p.alive&&near(G.p))){ pl.s='build'; pl.t=0; sfx('rebuild'); } } }
      else if(pl.s==='build'){ pl.t+=dt; if(pl.t>=1.4){ pl.s='up'; pl.hp=6; pl.chunks=null; } }
    }
    M.el.forEach((el,i)=>{ if(el.age>=el.dur) return; const E=D.elev[i], was=el.age; el.age+=dt;
      if(was<.35&&el.age>=.35) sfx('doors');
      for(let j=0;j<el.n;j++){ const at=.75+j*.4; if(was<at&&el.age>=at&&G.p&&G.p.alive) spawnAt({x:E.x+rnd(-4,4),y:53,entry:{x:E.path[0][0]+rnd(-3,3),y:E.path[0][1]},src:'elev'},E.path.slice(1)); }
      if(was<2.45&&el.age>=2.45) sfx('doors'); });
  },
  ambient(dt){ const M=LO(); M.spin+=M.spinV*dt; M.spinV+=(.6-M.spinV)*Math.min(1,dt*.8);
    M.glitch=Math.max(0,M.glitch-dt); M.glitchT-=dt; if(M.glitchT<=0){ M.glitchT=rnd(14,24); M.glitch=.45; if(K.G.state==='play') sfx('glitch'); } },
  spawn(sp){ const M=LO();
    if(sp.elev!=null){ const el=M.el[sp.elev]; if(el.age<el.dur){ M.spinV=4; return false; } el.age=0; el.dur=2.85; el.n=1+(Math.random()<.45?1:0); sfx('ding'); return true; }
    if(sp.rev){ M.spinV=4; light(192,170,56,[180,220,255],.8,.5); }
    if(sp.gate){ light(sp.x,sp.y-42,40,[80,255,150],.8,.4); sparks(sp.x,sp.y-46,5,[120,255,170]); }
    return false; },
  collide(e){ for(const pl of LO().pil){ if(pl.s==='up'||(pl.s==='build'&&pl.t>.5)) pushOut(e,pilFoot(pl,false)); else if(pl.s==='down'||pl.s==='build') pushOut(e,pilFoot(pl,true)); } },
  slash(p,a,RK){ for(const pl of LO().pil){ if(pl.s!=='up') continue; const dx=pl.x-p.x, dy=(pl.y-3)-p.y, d=Math.hypot(dx,dy); if(d<27*RK&&(d<12||angDiff(Math.atan2(dy,dx),a)<1.3)) hitPillar(pl,2,a); } },
  bullet(b){ for(const pl of LO().pil){ if(pl.s==='fall') continue; const small=pl.s==='down'||(pl.s==='build'&&pl.t<.5), w=small?7:9.5;
    if(Math.abs(b.x-pl.x)<w&&b.y>pl.y-(small?5:8)&&b.y<pl.y+2){ b.life=0; sparks(b.x,b.y,5,[210,235,245]); if(pl.s==='up') hitPillar(pl,1,Math.atan2(b.vy,b.vx)); return; } } },
  kill:elevKill,
  ground(s){ const M=LO(), D=K.MAP.D;
    M.el.forEach((el,i)=>{ const k=elevK(el); if(k>0) slideDoors(s,D.elev[i].r,k,'#0c1820','rgba(200,235,255,.85)'); });
    for(const pl of M.pil) if(pl.chunks){ const fade=pl.s==='build'?Math.max(0,1-pl.t/.8):1; if(fade<=0) continue; s.globalAlpha=fade;
      for(const c of pl.chunks){ s.save(); s.translate(c.x,c.y); s.rotate(c.r); s.fillStyle='rgba(3,6,12,.5)'; s.fillRect(-c.w/2,0,c.w,1); s.fillStyle=c.c; s.fillRect(-c.w/2,-c.h,c.w,c.h); s.fillStyle='rgba(255,255,255,.18)'; s.fillRect(-c.w/2,-c.h,c.w,.6); s.restore(); }
      s.globalAlpha=1; } },
  scene(s,list){ const sp=K.MAP.spr; for(const pl of LO().pil) list.push([pl.y,()=>drawPillar(s,pl,sp)]); },
  lights(dyn){ const M=LO(), D=K.MAP.D;
    M.el.forEach((el,i)=>{ const k=elevK(el); if(k>0) dyn.push({x:D.elev[i].x,y:58,r:46,c:[190,225,255],i:.8*k}); });
    for(const pl of M.pil) if(pl.s==='build') dyn.push({x:pl.x,y:pl.y-6,r:40,c:[80,255,150],i:.7});
    if(M.spinV>1.2) dyn.push({x:192,y:172,r:56,c:[170,215,255],i:Math.min(.6,(M.spinV-1)*.2)});
    if(M.glitch>0) dyn.push({x:182,y:20,r:90,c:[80,255,150],i:.6}); },
  emBase(e,t){ const M=LO(), D=K.MAP.D, sp=K.MAP.spr, gl=M.glitch>0;
    D.screens.forEach((r,i)=>codeRain(e,t,r,i+1,gl?3:1,gl));
    const Dr=D.door; for(let k=0;k<3;k++){ const th=M.spin+k*TAU/3, x=Dr.x+Dr.r*Math.sin(th), f=Math.cos(th); if(f<-.2) continue; e.globalAlpha=.12+.3*Math.max(0,f); e.fillStyle='#cfeaff'; e.fillRect(x-.4,Dr.y0,.8,Dr.y1-Dr.y0); }
    e.globalAlpha=1;
    M.el.forEach((el,i)=>{ const k=elevK(el); if(k<=0) return; const r=D.elev[i].r, w=(r[2]-r[0])*k*.96; e.globalAlpha=.35*k; e.fillStyle='#bfe4ff'; e.fillRect(D.elev[i].x-w/2,r[1]+1,w,1.5); e.globalAlpha=1; });
    for(const pl of M.pil){ const [img,gimg]=pillarImgs(pl,sp);
      const xf=pl.s==='fall'?(c=>{ c.translate(pl.x,pl.y); c.rotate(pl.ang); c.translate(-pl.x,-pl.y); }):pl.s==='build'?(c=>{ const h=55*Math.min(1,pl.t/1.4); c.beginPath(); c.rect(pl.x-20,pl.y+2-h,40,h); c.clip(); }):null;
      glowSprite(e,img,gimg,pl.x-18,pl.y-PIL_H,36,55,pl.y,xf);
      if(pl.s==='build') rebuildFx(e,pl,t); }
  }
};

/* =====================================================================
   HOTEL 237: elevators bring more of them down; every few rides they open on a flood that sweeps the lane.
   ===================================================================== */
function hotel(){ return {next:rnd(6,9), n:0, ev:null, wave:null, needle:[-2.7,-2.7], clackT:rnd(8,14), clacks:0, amb:[], fx:[], emT:0}; }
const HO=()=>S('hotel',hotel);
const laneW=y=>13+(y-50)*.12;
function startElev(M,flood,n,i){
  const D=K.MAP.D, p=K.G.p;
  if(i==null) i=p&&Math.random()<.6?(Math.abs(p.x-D.elev[0].x)<Math.abs(p.x-D.elev[1].x)?0:1):(Math.random()<.5?0:1);
  M.ev={i,flood,n:flood?0:n,ph:'arrive',t:0,dur:flood?2.3:1.6,spawned:0}; sfx(flood?'hum':'chime');
}
function doorK(ev){ if(!ev) return 0; return ev.ph==='arrive'?0:ev.ph==='open'?Math.min(1,ev.t/.45):ev.ph==='close'?Math.max(0,1-ev.t/.45):1; }
function stainLane(w){ const d=R.dc; for(let i=0;i<16;i++){ const y=rnd(58,176), hw=laneW(y); d.fillStyle=pick(['rgba(90,6,20,.5)','rgba(120,10,28,.4)','rgba(70,4,14,.55)']); d.beginPath(); d.ellipse(w.cx+rnd(-hw,hw)*.8,y,rnd(4,10),rnd(1.5,3.5),0,0,TAU); d.fill(); } }
function drawFlood(s,w,t){
  const top=50, bot=Math.min(w.front,236), a=w.done?Math.max(0,1-w.drain/3.2):1; if(a<=0||bot<=top) return;
  s.save(); s.globalAlpha=.93*a;
  const g=s.createLinearGradient(0,top,0,bot+8); g.addColorStop(0,'#3a020a'); g.addColorStop(1,'#7a0818'); s.fillStyle=g;
  s.beginPath(); const N=12;
  for(let i=0;i<=N;i++){ const y=top+(bot-top)*i/N; s.lineTo(w.cx-laneW(y)-Math.sin(t*5+y*.3)*1.2,y); }
  if(!w.done) for(let i=0;i<=8;i++){ const f=i/8, hw=laneW(bot); s.lineTo(w.cx-hw+2*hw*f,bot+4+Math.sin(f*Math.PI)*6+Math.sin(t*14+i*1.7)*2); }
  for(let i=N;i>=0;i--){ const y=top+(bot-top)*i/N; s.lineTo(w.cx+laneW(y)+Math.sin(t*5.5+y*.27)*1.2,y); }
  s.closePath(); s.fill();
  /* waves rolling down the lane, and a lighter crest at the front */
  s.clip(); s.lineWidth=1;
  for(let i=0;i<14;i++){ const y=top+((i*11+t*(w.done?14:70))%Math.max(1,bot-top+8)), hw=laneW(y);
    s.strokeStyle=i%2?'rgba(25,0,4,.55)':'rgba(190,24,48,.45)'; s.beginPath(); s.moveTo(w.cx-hw-2,y);
    for(let k=1;k<=6;k++){ const f=k/6; s.lineTo(w.cx-hw-2+(2*hw+4)*f,y+Math.sin(f*6+t*7+i)*1.2); } s.stroke(); }
  if(!w.done){ s.fillStyle='rgba(215,40,60,.8)'; const hw=laneW(bot); s.fillRect(w.cx-hw-2,bot-1,2*hw+4,3); }
  s.restore();
}
function polyBox(q){ let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(const p of q){ x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); y0=Math.min(y0,p[1]); y1=Math.max(y1,p[1]); } return [x0,y0,x1,y1]; }
NR.stageMods.hotel={
  update(dt){
    const M=HO(), G=K.G, D=K.MAP.D, p=G.p; followPaths();
    if(!M.ev&&!M.wave){ M.next-=dt; if(M.next<=0&&live()){ const fl=M.n%3===2||(M.n>0&&Math.random()<.22); startElev(M,fl,2+(Math.random()<.4?1:0)); M.n++; M.next=rnd(9,15); } }
    const ev=M.ev;
    if(ev){ ev.t+=dt; const E=D.elev[ev.i];
      if(ev.ph==='arrive'){ const k=Math.min(1,ev.t/ev.dur); M.needle[ev.i]=k<.15?-2.7+2.3*(k/.15):-.4-2.3*((k-.15)/.85);
        if(k>=1){ ev.ph='open'; ev.t=0; sfx('ding'); sfx('doors'); } }
      else if(ev.ph==='open'){
        if(ev.flood&&!M.wave&&ev.t>=.28){ M.wave={cx:E.x,front:50,v:0,n:0,done:false,drain:0}; sfx('flood'); G.shake=Math.max(G.shake,4); buzz([40,30,80]); }
        if(ev.t>=.45){ ev.ph=ev.flood?'flood':'out'; ev.t=0; } }
      else if(ev.ph==='out'){ if(ev.spawned<ev.n&&ev.t>=.1+ev.spawned*.42){ ev.spawned++; if(p&&p.alive) spawnAt({x:E.x+rnd(-5,5),y:53,entry:{x:E.x+rnd(-10,10),y:rnd(70,86)},src:'elev'}); }
        if(ev.t>=.6+ev.n*.42){ ev.ph='close'; ev.t=0; sfx('doors'); } }
      else if(ev.ph==='flood'){ if(ev.t>1.8){ ev.ph='close'; ev.t=0; sfx('doors'); } }
      else if(ev.ph==='close'){ if(ev.t>=.45) M.ev=null; }
    }
    const w=M.wave;
    if(w&&!w.done){ w.v=Math.min(240,w.v+700*dt); w.front+=w.v*dt;
      for(const e of G.enemies){ if(e.dead||(e.z||0)>12) continue; if(e.y<w.front+3&&e.y>w.front-34&&Math.abs(e.x-w.cx)<laneW(e.y)+3){ kill(e,Math.PI/2+rnd(-.3,.3),'flood'); w.n++; G.st.floodMax=Math.max(G.st.floodMax,w.n); track(); } }
      if(p&&p.alive&&p.inv<=0&&G.state==='play'&&p.y<w.front+3&&p.y>w.front-34&&Math.abs(p.x-w.cx)<laneW(p.y)+2) killPlayer(Math.PI/2);
      for(let i=0;i<3;i++) M.fx.push({k:'spray',x:w.cx+rnd(-1,1)*laneW(w.front),y:w.front+rnd(-2,2),z:rnd(0,4),vx:rnd(-40,40),vy:rnd(20,80),vz:rnd(30,90),g:300,life:.6,max:.6,c:pick(['#8a0a1c','#b3122a','#5e0612']),s:pick([1,1,1.5,2])});
      if(w.front>232){ w.done=true; w.drain=0; stainLane(w); } }
    else if(w&&w.done){ w.drain+=dt; if(w.drain>3.2) M.wave=null; }
    stepP(M.fx,dt);
    /* somebody keeps typing in the corner */
    M.clackT-=dt; if(M.clackT<=0&&G.state==='play'){ if(!M.clacks) M.clacks=6+(Math.random()*8|0); M.clacks--; sfx('clack'); if(M.clacks) M.clackT=rnd(.07,.16); else { M.clackT=rnd(14,24); G.timers.push({t:.25,fn:()=>sfx('bell2')}); } }
  },
  ambient(dt){ const M=HO(), D=K.MAP.D; M.emT-=dt;
    if(M.emT<=0){ M.emT=.18; const f=pick(D.fire); M.amb.push({k:'emb',x:f[0]+rnd(-2,2),y:f[1]-2,z:0,vz:rnd(8,16),vx:rnd(-3,3),vy:0,life:rnd(.6,1.2),max:1.2,c:pick(['#ffb050','#ff8030','#ffe0a0'])}); }
    stepP(M.amb,dt); },
  spawn(sp){ const M=HO(), D=K.MAP.D;
    if(sp.elev){ if(M.ev||M.wave) return false; startElev(M,false,1+(Math.random()<.5?1:0)); return true; }
    if(sp.room!=null){ const r=D.rooms[sp.room]; light(r[0],r[1]+12,50,r[2],.9,.4); }
    if(sp.glass) light(192,190,46,[170,200,255],.7,.3);
    return false; },
  kill:elevKill,
  amb(R){ const M=HO(), t=K.G.time, ev=M.ev, w=M.wave; let red=0;
    if(ev&&ev.flood&&ev.ph==='arrive') red=(Math.floor(t*14)%3===0?1:.35)*Math.min(1,ev.t/.4);
    else if(w&&!w.done) red=.7+.3*Math.sin(t*9);
    else if(w&&w.done) red=.6*Math.max(0,1-w.drain/1.5);
    if(red>0){ const l=(a,b)=>Math.round(a+(b-a)*red); R.amb=`rgb(${l(150,205)},${l(150,70)},${l(200,80)})`; R.staticMul=1-red*.35; } },
  ground(s){ const M=HO(), D=K.MAP.D, sp=K.MAP.spr, t=K.G.time, ev=M.ev;
    if(M.wave) drawFlood(s,M.wave,t);
    if(ev){ const k=doorK(ev); if(k>0) slideDoors(s,D.elev[ev.i].r,k,ev.flood?'#4a0410':'#1c120a',ev.flood?'rgba(255,40,60,.5)':'rgba(255,214,160,.9)'); }
    for(let i=0;i<2;i++){ const x=D.elev[i].x; s.drawImage(sp.dial,x-11,.5,22,9.5);
      const a=M.needle[i]+(ev&&ev.i===i?0:Math.sin(t*1.3+i)*.03); s.strokeStyle='#2a1406'; s.lineWidth=.8; s.beginPath(); s.moveTo(x,9); s.lineTo(x+Math.cos(a)*6.5,9+Math.sin(a)*6.5); s.stroke(); s.fillStyle='#e9c46a'; s.fillRect(x-.6,8.4,1.2,1.2); } },
  over(s){ const M=HO(); for(const q of M.fx) if(q.k==='spray'){ s.fillStyle=q.c; s.fillRect(q.x,q.y-q.z,q.s,q.s); } },
  lights(dyn){ const M=HO(), D=K.MAP.D, t=K.G.time, ev=M.ev, w=M.wave;
    for(const c of D.chand) dyn.push({x:c[0],y:c[1]+4,r:30,c:[255,200,130],i:.18+.06*Math.sin(t*3.1+c[0])});
    dyn.push({x:330,y:98,r:70,c:[255,140,60],i:.55+.25*(Math.sin(t*9.3)*.5+Math.sin(t*15.7)*.3+Math.sin(t*4.1)*.2)});
    if(ev){ const E=D.elev[ev.i], k=doorK(ev); if(k>0) dyn.push({x:E.x,y:58,r:48,c:ev.flood?[255,40,50]:[255,210,150],i:.85*k});
      if(ev.ph==='arrive') dyn.push({x:E.x,y:6,r:18,c:ev.flood?[255,40,40]:[255,200,90],i:Math.floor(t*4)%2?.8:.4}); }
    if(w){ const a=w.done?Math.max(0,1-w.drain/3.2):1; dyn.push({x:w.cx,y:Math.min(w.front,220),r:70,c:[255,30,50],i:.8*a}); } },
  emBase(e,t){ const M=HO(), D=K.MAP.D, sp=K.MAP.spr, ev=M.ev, w=M.wave;
    /* snow past the windows */
    D.windows.forEach((q,wi)=>{ const [x0,y0,x1,y1]=polyBox(q); e.save(); e.beginPath(); q.forEach((p,i)=>i?e.lineTo(p[0],p[1]):e.moveTo(p[0],p[1])); e.closePath(); e.clip(); e.fillStyle='#f2f8ff';
      for(let i=0;i<22;i++){ const v=10+(i%5)*3, x=x0-2+((i*7.3+wi*3+t*4+Math.sin(t*.9+i)*3)%(x1-x0+4)), y=y0-2+((i*13.7+t*v)%(y1-y0+4)); e.globalAlpha=.4+.15*(i%3); const z=i%4?.6:1; e.fillRect(x,y,z,z); }
      e.restore(); });
    e.globalAlpha=1;
    D.fire.forEach((f,i)=>flame(e,f[0],f[1],f[2],t,i*1.7,FL.fire));
    /* the floor dials sit over the old indicators */
    for(let i=0;i<2;i++){ const x=D.elev[i].x; e.globalCompositeOperation='destination-out'; e.drawImage(sp.dial,x-11,.5,22,9.5); e.globalCompositeOperation='source-over';
      if(ev&&ev.i===i&&ev.ph==='arrive'){ e.globalAlpha=Math.floor(t*4)%2?.9:.45; e.fillStyle=ev.flood?'#ff3040':'#ffc860'; e.beginPath(); e.arc(x,2.2,1.2,0,TAU); e.fill(); e.globalAlpha=1; } }
    if(w){ const a=w.done?Math.max(0,1-w.drain/3.2):1, bot=Math.min(w.front,236); e.globalAlpha=.32*a; e.fillStyle='#ff5a6a';
      for(let i=0;i<16;i++){ const y=50+((i*17+t*60)%Math.max(1,bot-50)), hw=laneW(y); e.fillRect(w.cx+Math.sin(i*2.3+t*2)*hw*.7-2,y,4,.6); }
      if(!w.done){ e.globalAlpha=.55; e.fillStyle='#ff8a90'; const hw=laneW(bot); e.fillRect(w.cx-hw,bot+3,hw*2,1); }
      e.globalAlpha=1; } },
  emissive(e){ drawDots(e,HO().amb,'emb'); }
};

/* =====================================================================
   THE IDOL VAULT: a boulder rolls out of the wall (on a timer, or when anyone steps on the plate); the walls fire darts.
   ===================================================================== */
function vault(){ return {ballT:rnd(10,13), ball:null, cd:0, dartT:rnd(6,9), darts:[], warn:null, plate:0, fx:[]}; }
const VA=()=>S('vault',vault);
function triggerBall(M){ if(M.ball||M.cd>0) return false; const T=K.MAP.D.tunnel; M.ball={ph:'warn',t:0,x:T[0],y:T[1],vx:0,vy:1,sp:0,rot:0,n:0}; sfx('rumble'); buzz([20,40,20]); return true; }
function smashBall(M){
  const b=M.ball, G=K.G; M.ball=null; M.cd=6; G.shake=Math.max(G.shake,7); sfx('crash'); buzz(40);
  for(let i=0;i<14;i++){ const a=rnd(0,TAU), sp=rnd(30,110); M.fx.push({k:'rock',x:b.x,y:b.y,z:rnd(6,20),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.6,vz:rnd(30,110),g:320,bounce:.3,life:rnd(.9,1.6),max:1.6,s:rnd(1.5,3.5),c:pick(['#6b6a73','#8a8792','#4f4e57','#a39fa8'])}); }
  for(let i=0;i<18;i++) dust(b.x+rnd(-14,14),b.y+rnd(-5,5));
  sparks(b.x,b.y-10,10,[255,120,230]); light(b.x,b.y-8,70,[255,120,230],.8,.35);
  const d=R.dc; d.strokeStyle='rgba(10,10,16,.6)'; d.lineWidth=.6;
  for(let i=0;i<7;i++){ const a=rnd(0,TAU); let x=b.x, y=b.y; d.beginPath(); d.moveTo(x,y); for(let j=0;j<3;j++){ x+=Math.cos(a+rnd(-.5,.5))*rnd(3,6); y+=Math.sin(a+rnd(-.5,.5))*rnd(1.5,3); d.lineTo(x,y); } d.stroke(); }
}
function ballXf(b){ return c=>{ c.translate(b.x,b.y-15); c.rotate(b.rot); c.translate(-b.x,-(b.y-15)); }; }
function drawBallS(s,b,sp){
  if(b.ph==='warn'){ const k=Math.min(1,b.t/1.3), jx=rnd(-.6,.6); s.globalAlpha=.3+.7*k; s.drawImage(sp.ball,b.x-15+jx,b.y-28,30,30.5); s.globalAlpha=1;
    s.fillStyle=`rgba(0,0,0,${.7*(1-k)})`; s.beginPath(); s.arc(b.x,b.y-13,15.5,0,TAU); s.fill(); return; }
  s.fillStyle='rgba(2,2,8,.5)'; s.beginPath(); s.ellipse(b.x,b.y+1,14,4,0,0,TAU); s.fill();
  s.save(); ballXf(b)(s); s.drawImage(sp.ball,b.x-15,b.y-30.25,30,30.5); s.restore();
}
function snakes(s,t,P){
  for(let i=0;i<3;i++){ const ph=i*2.1, cx=P[0]+12+i*8, cy=P[1]+12+i*16;
    const at=tt=>[cx+Math.sin(tt*.35+ph)*8+Math.sin(tt*.9+ph)*2, cy+Math.sin(tt*.27+ph*1.3)*6];
    for(let j=11;j>=0;j--){ const q=at(t-j*.22), q2=at(t-j*.22+.05), nx=-(q2[1]-q[1]), ny=q2[0]-q[0], nl=Math.hypot(nx,ny)||1, wig=Math.sin(t*5-j*.8)*1.1;
      s.fillStyle=j===0?'#5b8f3a':j%2?'#2e5a26':'#37692c'; s.fillRect(q[0]+nx/nl*wig-.8,q[1]+ny/nl*wig*.6-.8,1.8,1.6); }
    const h=at(t); if(Math.sin(t*3+i*5)>.93){ s.fillStyle='#ff3040'; s.fillRect(h[0]+1,h[1]-.2,1.4,.5); } }
}
NR.stageMods.vault={
  update(dt){
    const M=VA(), G=K.G, D=K.MAP.D, p=G.p;
    M.cd=Math.max(0,M.cd-dt); M.plate=Math.max(0,M.plate-dt);
    if(!M.ball){ M.ballT-=dt; if(M.ballT<=0&&live()){ triggerBall(M); M.ballT=rnd(15,21); } }
    const P=D.plate, on=q=>q&&!q.dead&&(q.z||0)<4&&q.x>P[0]&&q.x<P[2]&&q.y>P[1]&&q.y<P[3];
    if(G.state==='play'&&((p&&p.alive&&on(p))||G.enemies.some(on))){ if(M.plate<=0) sfx('click'); M.plate=.25; if(triggerBall(M)) M.ballT=rnd(15,21); }
    const b=M.ball;
    if(b){ b.t+=dt;
      if(b.ph==='warn'){ G.shake=Math.max(G.shake,1.4); if(Math.random()<dt*30) M.fx.push({k:'grit',x:b.x+rnd(-15,15),y:b.y-rnd(26,32),vx:0,vy:rnd(30,60),life:.45,max:.45,s:1,c:'#8a8070'});
        if(b.t>=1.3){ b.ph='roll'; b.t=0; const tx=p&&p.alive?p.x:192, ty=p&&p.alive?p.y:140; const a=clamp(Math.atan2(ty-b.y,tx-b.x),.45,Math.PI-.45); b.vx=Math.cos(a); b.vy=Math.sin(a); b.sp=70; sfx('whoosh'); } }
      else { b.sp=Math.min(210,b.sp+180*dt); b.x+=b.vx*b.sp*dt; b.y+=b.vy*b.sp*dt; b.rot+=b.sp*dt/15*(b.vx>=0?1:-1);
        G.shake=Math.max(G.shake,1.8); if(Math.random()<dt*25) dust(b.x+rnd(-10,10),b.y);
        const a=Math.atan2(b.vy,b.vx);
        for(const e of G.enemies){ if(e.dead||(e.z||0)>10) continue; const dx=(e.x-b.x)/15, dy=(e.y-b.y)/8.5; if(dx*dx+dy*dy<1){ kill(e,a,'ball'); b.n++; G.st.ballMax=Math.max(G.st.ballMax,b.n); track(); } }
        if(p&&p.alive&&p.inv<=0&&G.state==='play'){ const dx=(p.x-b.x)/14, dy=(p.y-b.y)/8; if(dx*dx+dy*dy<1) killPlayer(a); }
        const stairs=b.x>150&&b.x<224&&b.y>166;
        if(b.y>240){ M.ball=null; M.cd=6; }
        else if(!stairs&&(!inPoly(b.x,b.y,K.MAP.poly)||(b.x>165&&b.x<222&&b.y<74))) smashBall(M); } }
    /* darts: three rows light up, then fire across the room */
    if(!M.warn){ M.dartT-=dt; if(M.dartT<=0&&live()){ const rows=D.rows.slice(), out=[];
        if(Math.random()<.75){ let bi=0, bd=1e9; rows.forEach((r,i)=>{ const d=Math.abs(p.y-(r+8)); if(d<bd){ bd=d; bi=i; } }); out.push(rows.splice(bi,1)[0]); }
        while(out.length<3) out.push(rows.splice(Math.random()*rows.length|0,1)[0]);
        M.warn={side:Math.random()<.5?1:-1,rows:out,t:.75}; sfx('click'); } }
    else { M.warn.t-=dt; if(M.warn.t<=0){ const w=M.warn; for(const r of w.rows) M.darts.push({x:w.side>0?D.dartX[0]:D.dartX[1],y:r,vx:w.side*300}); sfx('dart'); M.warn=null; M.dartT=rnd(9,14); } }
    for(const d of M.darts){ d.x+=d.vx*dt;
      for(const e of G.enemies){ if(e.dead||(e.z||0)>12) continue; if(Math.abs(e.x-d.x)<5&&Math.abs(e.y-(d.y+8))<5.5){ kill(e,d.vx>0?0:Math.PI,'dart'); d.dead=true; sparks(d.x,d.y,4,[255,220,160]); break; } }
      if(!d.dead&&p&&p.alive&&p.inv<=0&&G.state==='play'&&Math.abs(p.x-d.x)<4&&Math.abs(p.y-(d.y+8))<5){ killPlayer(d.vx>0?0:Math.PI); d.dead=true; }
      if(!d.dead&&(d.x>D.dartX[1]+4||d.x<D.dartX[0]-4)){ d.dead=true; sparks(d.x,d.y,3,[255,210,150]); } }
    M.darts=M.darts.filter(d=>!d.dead);
    stepP(M.fx,dt);
  },
  spawn(sp){ if(sp.pit){ sparks(sp.x-6,sp.y,8,[120,220,140]); sfx('splash'); } return false; },
  /* a quick cut knocks darts out of the air */
  slash(p,a,RK){ for(const d of VA().darts){ const dx=d.x-p.x, dy=d.y+8-p.y, dd=Math.hypot(dx,dy); if(dd<28*RK&&angDiff(Math.atan2(dy,dx),a)<1.35){ d.dead=true; sparks(d.x,d.y,6,[255,235,150]); sfx('clang'); } } },
  ground(s){ snakes(s,K.G.time,K.MAP.D.pit); },
  scene(s,list){ const M=VA(), sp=K.MAP.spr; if(M.ball){ const b=M.ball; list.push([b.y,()=>drawBallS(s,b,sp)]); } },
  over(s){ const M=VA(); drawRocks(s,M.fx); for(const q of M.fx) if(q.k==='grit'){ s.fillStyle=q.c; s.fillRect(q.x,q.y,1,1); } },
  lights(dyn){ const M=VA(), D=K.MAP.D, t=K.G.time;
    D.torches.forEach((q,i)=>dyn.push({x:q[0],y:q[1]+4,r:30,c:q[2]?[255,90,220]:[80,200,255],i:.2+.12*(Math.sin(t*9+i*2)*.5+Math.sin(t*14.3+i)*.5)}));
    if(M.ball) dyn.push({x:M.ball.x,y:M.ball.y-8,r:44,c:[255,120,230],i:M.ball.ph==='warn'?.4:.6});
    if(M.plate>0) dyn.push({x:193,y:88,r:40,c:[120,240,255],i:.8});
    if(M.warn&&Math.floor(t*10)%2) for(const r of M.warn.rows) dyn.push({x:M.warn.side>0?92:300,y:r+4,r:22,c:[255,40,40],i:.8}); },
  emBase(e,t){ const M=VA(), D=K.MAP.D, sp=K.MAP.spr;
    D.torches.forEach((q,i)=>flame(e,q[0],q[1],.85,t,i*2.1,q[2]?FL.pink:FL.blue));
    const sh=D.shaft; e.fillStyle='#ffe7a6';
    for(let i=0;i<26;i++){ const hh=hash(i*131+7), x=sh[0]+(hh%40)/40*(sh[1]-sh[0])+Math.sin(t*.4+i)*3, y=sh[2]+(((hh>>6)%70)+t*(2+(hh>>12)%4))%(sh[3]-sh[2]);
      e.globalAlpha=.2+.35*Math.max(0,Math.sin(t*1.3+i*2.1)); e.fillRect(x,y,.8,.8); }
    const I=D.idol; e.globalAlpha=.1+.07*Math.sin(t*2); e.fillStyle='#ffcf5a'; e.beginPath(); e.ellipse(I[0],I[1],9,12,0,0,TAU); e.fill();
    const gp=t%4.5; if(gp<.35){ const k=Math.sin(gp/.35*Math.PI); e.globalAlpha=k; e.fillStyle='#fffbe0'; const gx=I[0]-3, gy=I[1]-6; e.fillRect(gx-3*k,gy-.3,6*k,.6); e.fillRect(gx-.3,gy-3*k,.6,6*k); }
    e.globalAlpha=1;
    const P=D.plate; if(M.plate>0){ e.globalAlpha=.55; e.fillStyle='#8ff8ff'; e.fillRect(P[0]+2,P[1]+2,P[2]-P[0]-4,P[3]-P[1]-4); e.globalAlpha=1; }
    else if(!M.ball&&M.cd<=0){ e.globalAlpha=.12+.1*Math.sin(t*3); e.fillStyle='#ff6ad8'; e.fillRect(P[0]+3,P[1]+3,P[2]-P[0]-6,P[3]-P[1]-6); e.globalAlpha=1; }
    if(M.warn){ const on=Math.floor(t*10)%2; e.save(); e.setLineDash([3,3]); e.lineDashOffset=-t*30*M.warn.side; e.lineWidth=.8;
      for(const r of M.warn.rows){ e.strokeStyle=on?'rgba(255,60,60,.6)':'rgba(255,160,60,.3)'; e.beginPath(); e.moveTo(D.dartX[0],r); e.lineTo(D.dartX[1],r); e.stroke();
        e.setLineDash([]); e.fillStyle=on?'#ff4040':'#ff9a40'; e.fillRect(M.warn.side>0?D.dartX[0]-8:D.dartX[1],r-1,8,2); e.setLineDash([3,3]); }
      e.restore(); }
    const b=M.ball; if(b){ if(b.ph==='warn') glowSprite(e,sp.ball,sp.ballG,b.x-15,b.y-28,30,30.5,b.y,null,.3*Math.min(1,b.t/1.3));
      else glowSprite(e,sp.ball,sp.ballG,b.x-15,b.y-30.25,30,30.5,b.y,ballXf(b),.5); } },
  emissive(e){ const M=VA();
    for(const d of M.darts){ const dir=d.vx>0?1:-1; e.strokeStyle='#ffd9a0'; e.lineWidth=.8; e.beginPath(); e.moveTo(d.x-dir*8,d.y); e.lineTo(d.x,d.y); e.stroke(); e.fillStyle='#fff'; e.fillRect(d.x-.5,d.y-.5,1,1); e.fillStyle='#ff6ad8'; e.fillRect(d.x-dir*8-.5,d.y-1,1,2); } }
};

/* =====================================================================
   SPIRIT BATHHOUSE: hot baths slow you down; the boiler roars and steam blasts out of three of the baths and grates.
   ===================================================================== */
function bath(){ const D=K.MAP.D, Mm=K.MAP.mud;
  const vents=Mm.map(m=>({x:m[0],y:m[1],rx:m[2]+5,ry:m[3]+4,pool:true})).concat(D.grates.map(g=>({x:g[0],y:g[1],rx:13,ry:8.5,pool:false})));
  return {vents, ph:'idle', t:rnd(12,16), pick:[], n:0, amb:[], fx:[], puffT:0, wispT:0, lan:Array.from({length:6},()=>({x:rnd(60,384),y:rnd(188,210),v:rnd(3,6),ph:rnd(0,TAU)}))}; }
const BA=()=>S('bath',bath);
NR.stageMods.bath={
  update(dt){
    const M=BA(), G=K.G; M.t-=dt;
    if(M.ph==='idle'){ if(M.t<=0&&live()){ M.ph='roar'; M.t=1.5; sfx('boil'); G.shake=Math.max(G.shake,2); M.pick=M.vents.slice().sort(()=>Math.random()-.5).slice(0,3); M.n=0; } }
    else if(M.ph==='roar'){ if(M.t<=0){ M.ph='bubble'; M.t=1.2; sfx('bubble'); } }
    else if(M.ph==='bubble'){ for(const v of M.pick) if(Math.random()<dt*22) M.fx.push({k:'bub',x:v.x+rnd(-v.rx*.6,v.rx*.6),y:v.y+rnd(-v.ry*.45,v.ry*.45),life:.35,max:.35,r:rnd(.8,1.8)});
      if(M.t<=0){ M.ph='blast'; M.t=1.4; sfx('steam'); G.shake=Math.max(G.shake,4); buzz([30,30,60]); } }
    else if(M.ph==='blast'){
      for(const v of M.pick){ if(Math.random()<dt*45) M.fx.push({k:'steam',x:v.x+rnd(-v.rx*.6,v.rx*.6),y:v.y+rnd(-v.ry*.4,v.ry*.4),z:rnd(0,4),vz:rnd(40,95),vx:rnd(-10,10),vy:rnd(-3,3),r:rnd(3,5),grow:rnd(8,14),life:rnd(.8,1.3),max:1.3,a:.5,c:'#eef3fa'});
        if(M.t>.25){ const n=crushEllipse(v.x,v.y,v.rx,v.ry,'steam',-Math.PI/2,14); if(n){ M.n+=n; G.st.steamMax=Math.max(G.st.steamMax,M.n); track(); } } }
      if(M.t<=0){ M.ph='idle'; M.t=rnd(16,22); } }
    stepP(M.fx,dt);
  },
  ambient(dt){ const M=BA(), D=K.MAP.D, Mm=K.MAP.mud, roar=M.ph!=='idle';
    M.wispT-=dt; if(M.wispT<=0){ M.wispT=.12; const m=pick(Mm); M.amb.push({k:'wisp',x:m[0]+rnd(-m[2]*.6,m[2]*.6),y:m[1]+rnd(-m[3]*.4,m[3]*.4),z:0,vz:rnd(5,10),vx:rnd(-2,2),vy:0,r:1.6,grow:2.2,life:2.6,max:2.6,a:.22,c:'#e6eef8'}); }
    M.puffT-=dt; if(M.puffT<=0){ M.puffT=roar?.06:.22; const C0=D.boiler.chimney; M.amb.push({k:'smoke',x:C0[0]+rnd(-1.5,1.5),y:C0[1],z:0,vz:roar?rnd(26,40):rnd(10,16),vx:rnd(5,10),vy:0,r:2.5,grow:roar?6:3.5,life:4,max:4,a:roar?.5:.32,c:roar?'#3d3c48':'#6a6878'}); }
    for(const L of M.lan){ L.x+=L.v*dt; if(L.x>392){ L.x=56; L.y=rnd(188,210); } }
    stepP(M.amb,dt); },
  spawn(sp){ if(sp.doors){ light(192,96,50,[255,190,110],.9,.4); sfx('creak'); } return false; },
  over(s){ const M=BA(); drawPuffs(s,M.amb,'smoke'); drawPuffs(s,M.amb,'wisp'); drawPuffs(s,M.fx,'steam'); },
  lights(dyn){ const M=BA(), D=K.MAP.D, t=K.G.time, roar=M.ph!=='idle', F=D.boiler.fire;
    dyn.push({x:F[0],y:F[1],r:roar?70:50,c:[255,120,50],i:(roar?.9:.5)+.15*Math.sin(t*11)});
    if(M.ph==='blast') for(const v of M.pick) dyn.push({x:v.x,y:v.y,r:46,c:[235,245,255],i:.7});
    if(M.ph==='bubble') for(const v of M.pick) dyn.push({x:v.x,y:v.y,r:34,c:[255,140,60],i:.4+.3*Math.sin(t*20)});
    for(let i=0;i<3;i++){ const w=wispPos(i,t); dyn.push({x:w[0],y:w[1]+6,r:20,c:[120,200,255],i:.35}); } },
  emBase(e,t){ const M=BA(), D=K.MAP.D, roar=M.ph!=='idle';
    D.lanterns.forEach((l,i)=>{ const f=.5+.5*Math.sin(t*(2.3+i%4*.7)+i*1.7); e.globalAlpha=.1+.1*f; e.fillStyle='#ffb860'; e.beginPath(); e.ellipse(l[0],l[1]+2,2.8,3.4,0,0,TAU); e.fill(); });
    e.globalAlpha=1;
    const F=D.boiler.fire; for(let i=0;i<3;i++) flame(e,F[0]-3+i*3,F[1]+5,roar?1.5:1,t,i*1.9,FL.fire);
    const Sc=D.boiler.screen; e.globalAlpha=Math.sin(t*23)>.85?.15:.35; e.fillStyle='#7ff0ff'; e.fillRect(Sc[0]-3,Sc[1]-5,6,10); e.globalAlpha=1;
    if(M.ph==='roar'||M.ph==='bubble'){ const k=M.ph==='roar'?.35:.65+.35*Math.sin(t*20); for(const v of M.pick){ e.globalAlpha=.22*k; e.fillStyle='#ff8a3a'; e.beginPath(); e.ellipse(v.x,v.y,v.rx,v.ry,0,0,TAU); e.fill(); } e.globalAlpha=1; }
    for(const q of M.fx) if(q.k==='bub'){ const f=1-q.life/q.max; e.globalAlpha=.8*(1-f); e.strokeStyle='#f4fbff'; e.lineWidth=.5; e.beginPath(); e.ellipse(q.x,q.y,q.r*(1+f),q.r*.6*(1+f),0,0,TAU); e.stroke(); }
    e.globalAlpha=1;
    /* paper lanterns drifting down the river, and light on the water */
    const Rv=D.river, B=D.bridge;
    for(const L of M.lan){ if(L.x>B[0]-4&&L.x<B[1]+4) continue; const y=L.y+Math.sin(t*1.2+L.ph)*.8, fade=clamp((L.x-56)/12,0,1)*clamp((390-L.x)/10,0,1);
      e.globalAlpha=.9*fade; e.fillStyle='#ffcf7a'; e.fillRect(L.x-1,y-2.5,2,2.5); e.globalAlpha=.3*fade; e.fillStyle='#ff9a40'; e.beginPath(); e.ellipse(L.x,y-1.2,3.5,3,0,0,TAU); e.fill();
      e.globalAlpha=.25*fade; e.fillRect(L.x-.5,y+1,1,3+Math.sin(t*3+L.ph)); }
    for(let i=0;i<14;i++){ const x=60+((i*29+t*7)%(Rv[2]-60)), y=Rv[1]+4+((i*17)%(Rv[3]-Rv[1]-6)), a=Math.max(0,Math.sin(t*.8+i*1.9)); if(a<.4||(x>B[0]&&x<B[1])) continue; e.globalAlpha=a*.6; e.fillStyle=i%3?'#9fd8ff':'#ffd0a0'; e.fillRect(x,y,1.5,.5); }
    e.globalAlpha=1;
    for(let i=0;i<3;i++){ const w=wispPos(i,t); flame(e,w[0],w[1],.7,t*1.3,i*2.7,FL.spirit); e.globalAlpha=.25; e.fillStyle='#8fd8ff'; e.beginPath(); e.arc(w[0],w[1]-2,4,0,TAU); e.fill(); e.globalAlpha=1; } },
  emissive(e){ const M=BA(); for(const q of M.fx){ if(q.k!=='steam') continue; const f=1-q.life/q.max, a=.12*Math.min(1,f*5)*(1-f); e.globalAlpha=a; e.fillStyle='#f6faff'; e.beginPath(); e.ellipse(q.x,q.y-q.z,q.r,q.r*.8,0,0,TAU); e.fill(); } e.globalAlpha=1; }
};
/* three spirit lights wandering the alley and the far bank */
function wispPos(i,t){ return i===0?[26+16*Math.sin(t*.21),128+30*Math.sin(t*.13+1)]:i===1?[340+22*Math.sin(t*.17+2),196+6*Math.sin(t*.29)]:[20+10*Math.sin(t*.25+4),178+12*Math.sin(t*.19+3)]; }

/* =====================================================================
   KAIJU NIGHT: a giant foot comes down where its shadow grows; its breath sweeps a line across the street.
   ===================================================================== */
function kaiju(){ return {st:{ph:'idle',t:rnd(7,10),x:192,y:120,n:0}, bm:{ph:'idle',t:rnd(17,21)}, amb:[], fx:[], rings:[], debT:rnd(2,5), roarT:rnd(16,24), sparkT:[rnd(1,4),rnd(1,4)], flick:[0,0], emT:0, smT:0}; }
const KA=()=>S('kaiju',kaiju);
function footGeo(ST){ const off=ST.ph==='drop'?-150*(1-Math.pow(1-ST.t/.22,2)):ST.ph==='lift'?-170*Math.pow(1-ST.t/.7,2):0; return {x:ST.x-30,y:ST.y+16-82+off,w:60,h:82}; }
function crater(x,y){
  const d=R.dc; d.fillStyle='rgba(6,6,14,.5)'; d.beginPath(); d.ellipse(x,y,26,10,0,0,TAU); d.fill(); d.fillStyle='rgba(3,3,8,.55)'; d.beginPath(); d.ellipse(x,y+1,15,5.5,0,0,TAU); d.fill();
  d.strokeStyle='rgba(4,4,10,.75)'; d.lineWidth=.7;
  for(let i=0;i<10;i++){ const a=i/10*TAU+rnd(-.2,.2); let px=x+Math.cos(a)*14, py=y+Math.sin(a)*5; d.beginPath(); d.moveTo(px,py); for(let j=0;j<3;j++){ px+=Math.cos(a+rnd(-.5,.5))*rnd(4,8); py+=Math.sin(a+rnd(-.5,.5))*rnd(1.5,3.5); d.lineTo(px,py); } d.stroke(); }
  d.fillStyle='rgba(2,2,6,.6)'; for(const o of [-14,-5,5,14]){ d.beginPath(); d.ellipse(x+o,y+8+(Math.abs(o)<8?2:0),2,4,0,0,TAU); d.fill(); }
}
function scorch(x,y){ const d=R.dc; d.fillStyle='rgba(10,8,12,.3)'; d.beginPath(); d.ellipse(x,y,6,2.4,0,0,TAU); d.fill(); d.fillStyle='rgba(40,20,10,.25)'; d.fillRect(x-2,y-.5,4,1); }
function impact(M){
  const G=K.G, ST=M.st, p=G.p; G.shake=Math.max(G.shake,10); G.flash=Math.max(G.flash,.25); sfx('stomp'); buzz([60,40,120]);
  ST.n=crushEllipse(ST.x,ST.y,28,11,'stomp',Math.PI/2,10); if(ST.n){ G.st.stompMax=Math.max(G.st.stompMax,ST.n); track(); }
  for(const e of G.enemies){ if(e.dead||(e.z||0)>4||e.state==='enter'||e.state==='drop') continue; const dx=e.x-ST.x, dy=(e.y-ST.y)/.45, d=Math.hypot(dx,dy);
    if(d<75){ const a=Math.atan2(e.y-ST.y,e.x-ST.x), f=1-d/75; e.state='stagger'; e.st=.25+.3*f; e.kx=Math.cos(a)*170*f; e.ky=Math.sin(a)*120*f; e.pose='idle'; } }
  if(p&&p.alive){ const dx=p.x-ST.x, dy=(p.y-ST.y)/.45, d=Math.hypot(dx,dy); if(d<75){ const a=Math.atan2(p.y-ST.y,p.x-ST.x), f=1-d/75; p.vx+=Math.cos(a)*150*f; p.vy+=Math.sin(a)*110*f; } }
  M.rings.push({x:ST.x,y:ST.y,t:0});
  for(let i=0;i<26;i++){ const a=rnd(0,TAU); M.fx.push({k:'dust',x:ST.x+Math.cos(a)*26,y:ST.y+Math.sin(a)*10,z:0,vz:rnd(5,20),vx:Math.cos(a)*rnd(30,70),vy:Math.sin(a)*rnd(12,30),drag:.08,r:rnd(2,4),grow:6,life:rnd(.6,1.1),max:1.1,a:.45,c:'#5a5870'}); }
  for(let i=0;i<10;i++){ const a=rnd(0,TAU), sp=rnd(40,120); M.fx.push({k:'rock',x:ST.x+Math.cos(a)*20,y:ST.y+Math.sin(a)*8,z:rnd(2,10),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.5,vz:rnd(40,110),g:320,bounce:.3,life:rnd(.8,1.3),max:1.3,s:rnd(1.5,3),c:pick(['#4a4858','#5d5b6c','#3a3946'])}); }
  crater(ST.x,ST.y);
}
function footPoly(ST){ const x=ST.x, y=ST.y, P=[]; for(let i=0;i<10;i++){ const a=i/10*TAU; P.push([x+Math.cos(a)*24,y+Math.sin(a)*8]); } return P; }
NR.stageMods.kaiju={
  update(dt){
    const M=KA(), G=K.G, p=G.p, ST=M.st, BM=M.bm;
    ST.t-=dt;
    if(ST.ph==='idle'){ if(ST.t<=0&&live()&&BM.ph==='idle'){ ST.ph='shadow'; ST.t=2.1; ST.x=p.x; ST.y=p.y; ST.n=0; sfx('roar'); G.shake=Math.max(G.shake,2); } }
    else if(ST.ph==='shadow'){ if(ST.t>.9&&p&&p.alive){ const k=Math.min(1,dt*2.2); ST.x+=(p.x-ST.x)*k; ST.y+=(p.y-ST.y)*k; } if(ST.t<=0){ ST.ph='drop'; ST.t=.22; sfx('whoosh'); } }
    else if(ST.ph==='drop'){ if(ST.t<=0){ ST.ph='stay'; ST.t=1.1; impact(M); } }
    else if(ST.ph==='stay'){ if(ST.t<=0){ ST.ph='lift'; ST.t=.7; sfx('whoosh'); } }
    else if(ST.ph==='lift'){ if(ST.t<=0){ ST.ph='idle'; ST.t=rnd(13,19); } }
    BM.t-=dt;
    if(BM.ph==='idle'){ if(BM.t<=0&&live()&&ST.ph==='idle'&&ST.t>2.5){ BM.ph='charge'; BM.t=1.8; BM.dir=Math.random()<.5?1:-1; BM.y=clamp(p.y+rnd(-5,5),100,152); BM.sx=BM.dir>0?120:264; BM.x=BM.dir>0?-6:390; sfx('charge'); } }
    else if(BM.ph==='charge'){ if(BM.t<=0){ BM.ph='fire'; BM.t=1.6; BM.last=null; sfx('beam'); G.shake=Math.max(G.shake,3); } }
    else if(BM.ph==='fire'){ const k=1-Math.max(0,BM.t)/1.6; BM.x=BM.dir>0?-6+396*k:390-396*k; G.shake=Math.max(G.shake,2.5);
      crushEllipse(BM.x,BM.y,12,7,'beam',Math.PI/2,20);
      if(BM.last==null||Math.abs(BM.x-BM.last)>3.5){ BM.last=BM.x; scorch(BM.x,BM.y); }
      if(Math.random()<dt*50) M.fx.push({k:'emb',x:BM.x+rnd(-5,5),y:BM.y+rnd(-2,2),z:rnd(0,4),vz:rnd(20,60),vx:rnd(-30,30),vy:rnd(-10,10),life:rnd(.4,.9),max:.9,c:pick(['#bff4ff','#6fe0ff','#ffffff'])});
      if(BM.t<=0){ BM.ph='idle'; BM.t=rnd(19,25); } }
    M.roarT-=dt; if(M.roarT<=0&&G.state==='play'){ M.roarT=rnd(20,30); if(ST.ph==='idle'&&ST.t>3){ sfx('roar'); G.shake=Math.max(G.shake,2); } }
    for(const r of M.rings) r.t+=dt; M.rings=M.rings.filter(r=>r.t<.55);
    stepP(M.fx,dt);
  },
  ambient(dt){ const M=KA(), D=K.MAP.D;
    M.emT-=dt; if(M.emT<=0){ M.emT=.06; const f=pick(D.fires); M.amb.push({k:'emb',x:f[0]+rnd(-4,4)*f[2],y:f[1]-2*f[2],z:rnd(0,4),vz:rnd(14,30),vx:rnd(-6,10),vy:0,life:rnd(1.2,2.4),max:2.4,c:pick(['#ffb347','#ff7a2a','#ffd27a'])}); }
    M.smT-=dt; if(M.smT<=0){ M.smT=.18; const f=pick(D.fires); M.amb.push({k:'smoke',x:f[0]+rnd(-3,3),y:f[1]-6*f[2],z:0,vz:rnd(10,18),vx:rnd(4,10),vy:0,r:2.5,grow:4,life:3.5,max:3.5,a:.3,c:'#2a2733'}); }
    D.signs.forEach((s0,i)=>{ M.sparkT[i]-=dt; M.flick[i]=Math.max(0,M.flick[i]-dt);
      if(M.sparkT[i]<=0){ M.sparkT[i]=rnd(1.5,5); M.flick[i]=.25; for(let j=0;j<7;j++) M.amb.push({k:'spk',x:s0[0]+rnd(-2,2),y:s0[1],vx:rnd(-20,20),vy:rnd(-15,5),ay:160,life:rnd(.4,.8),max:.8,c:pick(['#fff4b0','#ffd060','#ffffff'])}); } });
    M.debT-=dt; if(M.debT<=0){ M.debT=rnd(3,6); M.amb.push({k:'deb',x:rnd(20,364),y:rnd(8,36),vx:rnd(-6,6),vy:rnd(0,10),ay:220,land:rnd(56,72),life:3,max:3,s:rnd(1.5,3),c:pick(['#4a4858','#5d5b6c'])}); }
    for(const q of M.amb) if(q.k==='deb'&&q.y>=q.land){ q.life=0; for(let i=0;i<4;i++) M.amb.push({k:'smoke',x:q.x+rnd(-2,2),y:q.y,z:0,vz:rnd(4,10),vx:rnd(-6,6),vy:0,r:1.5,grow:3,life:1.2,max:1.2,a:.35,c:'#56546a'}); }
    stepP(M.amb,dt); },
  collide(e){ const ST=KA().st; if(ST.ph==='stay'||(ST.ph==='lift'&&ST.t>.5)) pushOut(e,footPoly(ST)); },
  amb(R){ const BM=KA().bm; if(BM.ph==='fire'){ R.amb='rgb(165,190,235)'; R.staticMul=1.1; } },
  ground(s){ const ST=KA().st;
    if(ST.ph==='shadow'||ST.ph==='drop'){ const k=ST.ph==='drop'?1:1-Math.max(0,ST.t)/2.1, a=.15+.5*k; s.fillStyle=`rgba(0,0,6,${a})`; s.beginPath(); s.ellipse(ST.x,ST.y,8+22*k,3+8.5*k,0,0,TAU); s.fill(); }
    else if(ST.ph==='stay'||ST.ph==='lift'){ s.fillStyle='rgba(0,0,6,.5)'; s.beginPath(); s.ellipse(ST.x,ST.y+2,28,10,0,0,TAU); s.fill(); } },
  scene(s,list){ const M=KA(), ST=M.st, img=K.MAP.spr.foot;
    if(ST.ph==='drop'||ST.ph==='stay'||ST.ph==='lift'){ const F=footGeo(ST); list.push([ST.y+8,()=>{ if(F.y>-20) s.drawImage(img,0,0,120,5,F.x,-20,F.w,F.y+21); s.drawImage(img,F.x,F.y,F.w,F.h); }]); } },
  over(s){ const M=KA(); drawPuffs(s,M.amb,'smoke'); drawPuffs(s,M.fx,'dust'); drawRocks(s,M.fx); drawRocks(s,M.amb); },
  lights(dyn){ const M=KA(), D=K.MAP.D, t=K.G.time, BM=M.bm;
    D.fires.forEach((f,i)=>dyn.push({x:f[0],y:f[1]+6,r:40*f[2]/1.6,c:[255,140,50],i:.25+.15*(Math.sin(t*8+i*2)*.5+Math.sin(t*13.1+i)*.5)}));
    if(BM.ph==='charge') dyn.push({x:BM.sx,y:6,r:80,c:[120,220,255],i:.7*(1-BM.t/1.8)});
    if(BM.ph==='fire') dyn.push({x:BM.x,y:BM.y,r:90,c:[120,220,255],i:1});
    D.signs.forEach((s0,i)=>{ if(M.flick[i]>0) dyn.push({x:s0[0],y:s0[1],r:30,c:[255,230,160],i:.8}); }); },
  emBase(e,t){ const M=KA(), D=K.MAP.D, ST=M.st, sp=K.MAP.spr;
    D.search.forEach(([sx,sy],i)=>{ const a=-Math.PI/2+Math.sin(t*.35+i*2.2)*.55+(i?-.15:.15), L=230, w=.07;
      const g=e.createLinearGradient(sx,sy,sx+Math.cos(a)*L,sy+Math.sin(a)*L); g.addColorStop(0,i?'rgba(255,200,140,.2)':'rgba(140,240,255,.2)'); g.addColorStop(1,'rgba(140,200,255,0)');
      e.fillStyle=g; e.beginPath(); e.moveTo(sx,sy); e.lineTo(sx+Math.cos(a-w)*L,sy+Math.sin(a-w)*L); e.lineTo(sx+Math.cos(a+w)*L,sy+Math.sin(a+w)*L); e.closePath(); e.fill(); });
    D.fires.forEach((f,i)=>{ for(let j=-1;j<=1;j++) flame(e,f[0]+j*3*f[2],f[1]+Math.abs(j)*f[2],f[2]*(j?.75:1),t,i*2.3+j,FL.fire); });
    D.signs.forEach((s0,i)=>{ if(M.flick[i]>0){ e.globalAlpha=M.flick[i]*2; e.fillStyle='#ffe6a0'; e.beginPath(); e.arc(s0[0],s0[1],3,0,TAU); e.fill(); e.globalAlpha=1; } });
    if(ST.ph==='shadow'){ const on=Math.floor(t*(ST.t<.9?14:6))%2; e.save(); e.setLineDash([3,2]); e.lineDashOffset=-t*20; e.lineWidth=1; e.strokeStyle=on?'rgba(255,50,50,.9)':'rgba(255,150,50,.4)';
      e.beginPath(); e.ellipse(ST.x,ST.y,28,11,0,0,TAU); e.stroke(); e.restore(); }
    if(ST.ph==='drop'||ST.ph==='stay'||ST.ph==='lift'){ const F=footGeo(ST);
      glowSprite(e,sp.foot,sp.footG,F.x,F.y,F.w,F.h,ST.y+8,null,.9);
      if(F.y>-20){ e.globalCompositeOperation='destination-out'; e.drawImage(sp.foot,0,0,120,5,F.x,-20,F.w,F.y+21); e.globalCompositeOperation='source-over'; } }
    for(const r of M.rings){ const k=r.t/.55; e.globalAlpha=(1-k)*.8; e.strokeStyle='#d8f4ff'; e.lineWidth=2.5*(1-k)+.5; e.beginPath(); e.ellipse(r.x,r.y,12+k*90,(12+k*90)*.42,0,0,TAU); e.stroke(); }
    e.globalAlpha=1; },
  emissive(e,t){ const M=KA(), BM=M.bm;
    drawDots(e,M.amb,'emb'); drawDots(e,M.amb,'spk'); drawDots(e,M.fx,'emb');
    if(BM.ph==='charge'){ const k=1-BM.t/1.8; e.save(); e.setLineDash([5,4]); e.lineDashOffset=-t*50*BM.dir; e.lineWidth=1;
      e.strokeStyle=Math.floor(t*8)%2?'rgba(255,60,60,.9)':'rgba(255,170,60,.5)'; e.beginPath(); e.moveTo(0,BM.y); e.lineTo(W,BM.y); e.stroke(); e.restore();
      const g=e.createRadialGradient(BM.sx,0,0,BM.sx,0,30+40*k); g.addColorStop(0,`rgba(200,250,255,${.6*k})`); g.addColorStop(1,'rgba(80,200,255,0)'); e.fillStyle=g; e.fillRect(BM.sx-80,0,160,80); }
    if(BM.ph==='fire'){ const x=BM.x, y=BM.y, sx=BM.sx, sy=-30, a=Math.atan2(y-sy,x-sx), nx=-Math.sin(a), ny=Math.cos(a), fl=1+.15*Math.sin(t*60);
      for(const [w,c,al] of [[9,'#3fc8ff',.35],[5,'#9eeaff',.7],[2.2,'#ffffff',.95]]){ const w0=w*fl, w1=w*.6*fl; e.globalAlpha=al; e.fillStyle=c; e.beginPath(); e.moveTo(sx+nx*w0,sy+ny*w0); e.lineTo(x+nx*w1,y+ny*w1); e.lineTo(x-nx*w1,y-ny*w1); e.lineTo(sx-nx*w0,sy-ny*w0); e.closePath(); e.fill(); }
      e.globalAlpha=.8; e.fillStyle='#c8f6ff'; e.beginPath(); e.ellipse(x,y,14*fl,5*fl,0,0,TAU); e.fill(); e.globalAlpha=1; e.fillStyle='#fff'; e.beginPath(); e.ellipse(x,y,7,2.5,0,0,TAU); e.fill(); } }
};

/* =====================================================================
   RUST HIGHWAY: a war rig drives the upper road and drops raiders; when its horn blows it ploughs through the middle.
   ===================================================================== */
function highway(){ return {ev:null, next:rnd(5,7), n:0, tw:[], twT:rnd(2,5), amb:[], fx:[], sandT:0, flick:0, flickT:rnd(3,7), emT:0, smT:0, tankL:null}; }
const HW=()=>S('highway',highway);
const RIG_W=170, RIG_H=59.5;
function rigFront(ev){ return ev.dir>0?ev.x+RIG_W:ev.x; }
function rigBottom(ev){ return ev.kind==='top'?K.MAP.D.lanes.top+2:K.MAP.D.lanes.mid+8; }
function startRig(M){
  const kind=M.n%2===0?'top':'mid', dir=Math.random()<.5?1:-1; M.n++;
  M.ev={kind,dir,x:dir>0?-RIG_W-20:W+20,ph:kind==='mid'?'warn':'run',t:kind==='mid'?2.2:0,n:0,drops:[],last:null};
  if(kind==='top'){ const k=Math.min(4,2+Math.floor(K.G.kills/14)); for(let i=0;i<k;i++) M.ev.drops.push(rnd(110,280)); sfx('engine'); sfx('horn'); }
  else { sfx('raidhorn'); sfx('engine'); buzz([30,60,30]); }
}
function tumble(s,q){
  s.save(); s.translate(q.x,q.y-q.z-q.r); s.rotate(q.rot); s.strokeStyle='#8a6a42'; s.lineWidth=.6;
  for(let i=0;i<5;i++){ s.beginPath(); s.ellipse(0,0,q.r*(.6+.1*i),q.r*(.9-.08*i),i*.7,0,TAU); s.stroke(); }
  s.strokeStyle='#5e4628'; s.beginPath(); s.moveTo(-q.r,0); s.lineTo(q.r,0); s.moveTo(0,-q.r); s.lineTo(0,q.r); s.stroke(); s.restore();
}
NR.stageMods.highway={
  update(dt){
    const M=HW(), G=K.G, D=K.MAP.D, p=G.p;
    if(!M.ev){ M.next-=dt; if(M.next<=0&&live()) startRig(M); }
    const ev=M.ev;
    if(ev){
      if(ev.ph==='warn'){ ev.t-=dt; if(Math.random()<dt*20){ const ex=ev.dir>0?2:W-2; M.fx.push({k:'dust',x:ex,y:D.lanes.mid+rnd(-8,10),z:0,vz:rnd(4,10),vx:ev.dir*rnd(20,60),vy:rnd(-4,4),r:3,grow:6,life:1.4,max:1.4,a:.35,c:'#a5784e'}); }
        if(ev.t<=0){ ev.ph='run'; sfx('whoosh'); } }
      else {
        const sp=ev.kind==='mid'?330:240; ev.x+=ev.dir*sp*dt; const fx=rigFront(ev), by=rigBottom(ev);
        G.shake=Math.max(G.shake,ev.kind==='mid'?3.5:1.2);
        /* exhaust from the stacks and dust off the wheels */
        if(Math.random()<dt*24){ const st=pick(D.truck.stacks), sx=ev.dir>0?ev.x+st*RIG_W:ev.x+(1-st)*RIG_W; M.fx.push({k:'smoke',x:sx,y:by-RIG_H+6,z:0,vz:rnd(14,24),vx:-ev.dir*rnd(20,40),vy:0,r:2,grow:5,life:1.6,max:1.6,a:.55,c:'#1e1a1c'}); }
        if(Math.random()<dt*30){ const rx=ev.dir>0?ev.x+rnd(0,40):ev.x+RIG_W-rnd(0,40); M.fx.push({k:'dust',x:rx,y:by+rnd(-6,2),z:0,vz:rnd(4,12),vx:-ev.dir*rnd(10,40),vy:rnd(-5,5),r:3,grow:7,life:1.5,max:1.5,a:ev.kind==='mid'?.45:.25,c:'#a5784e'}); }
        if(ev.kind==='top'){
          ev.drops=ev.drops.filter(dx=>{ if((ev.dir>0&&fx>=dx)||(ev.dir<0&&fx<=dx)){ if(p&&p.alive){ const e=spawnEnemy({x:dx,y:rnd(66,74),z:26,vz:30,src:'rig'}); if(e&&Math.random()<.5) K.taunt(e,'enter'); } return false; } return true; });
        } else {
          const L=D.lanes.mid, x0=ev.x+6, x1=ev.x+RIG_W-4, a=ev.dir>0?0:Math.PI;
          for(const e of G.enemies){ if(e.dead||(e.z||0)>8) continue; if(Math.abs(e.y-L)<11&&e.x>x0&&e.x<x1){ kill(e,a,'tanker'); ev.n++; G.st.tankerMax=Math.max(G.st.tankerMax,ev.n); track(); } }
          if(p&&p.alive&&p.inv<=0&&G.state==='play'&&Math.abs(p.y-L)<10&&p.x>x0&&p.x<x1) killPlayer(a);
          if(ev.last==null||Math.abs(fx-ev.last)>5){ ev.last=fx; const d=R.dc; d.fillStyle='rgba(40,26,16,.18)'; d.fillRect(fx-3,L+3,6,1.2); d.fillRect(fx-3,L+7,6,1.2); }
          if(Math.random()<dt*30) sparks(fx,L+4,3,[255,200,120]);
        }
        if((ev.dir>0&&ev.x>W+30)||(ev.dir<0&&ev.x<-RIG_W-30)){ M.ev=null; M.next=rnd(8,12); }
      }
    }
    stepP(M.fx,dt);
  },
  ambient(dt){
    const M=HW(), D=K.MAP.D;
    /* tumbleweeds */
    M.twT-=dt; if(M.twT<=0){ M.twT=rnd(6,12); const dir=Math.random()<.5?1:-1; M.tw.push({x:dir>0?-8:W+8,y:rnd(72,184),vx:dir*rnd(30,55),r:rnd(3,4.5),rot:0,z:0,vz:0}); }
    for(const q of M.tw){ q.x+=q.vx*dt; q.rot+=q.vx*dt/q.r; q.vz-=200*dt; q.z+=q.vz*dt; if(q.z<=0){ q.z=0; q.vz=rnd(20,45); } }
    M.tw=M.tw.filter(q=>q.x>-20&&q.x<W+20&&!q.dead);
    /* blowing sand */
    M.sandT-=dt; while(M.sandT<=0){ M.sandT+=.03; M.amb.push({k:'sand',x:rnd(-20,W),y:rnd(60,216),vx:rnd(80,140),vy:rnd(-6,6),life:rnd(.6,1.2),max:1.2,s:rnd(1.5,3)}); }
    /* barrel fires */
    M.emT-=dt; if(M.emT<=0){ M.emT=.08; const f=pick(D.fires); M.amb.push({k:'emb',x:f[0]+rnd(-2,2),y:f[1]-3,z:0,vz:rnd(12,26),vx:rnd(-4,8),vy:0,life:rnd(.8,1.6),max:1.6,c:pick(['#ffb347','#ff7a2a','#ffd27a'])}); }
    M.smT-=dt; if(M.smT<=0){ M.smT=.25; const f=pick(D.fires); M.amb.push({k:'smoke',x:f[0]+rnd(-2,2),y:f[1]-8,z:0,vz:rnd(10,16),vx:rnd(6,12),vy:0,r:2,grow:4,life:3,max:3,a:.28,c:'#2a2226'}); }
    /* the billboard shorts out */
    M.flick=Math.max(0,M.flick-dt); M.flickT-=dt; if(M.flickT<=0){ M.flickT=rnd(3,8); M.flick=.35; const s0=D.sign; for(let i=0;i<6;i++) M.amb.push({k:'spk',x:rnd(s0[0],s0[2]),y:s0[3],vx:rnd(-15,15),vy:rnd(-10,5),ay:160,life:rnd(.4,.8),max:.8,c:pick(['#bff8ff','#7fe8ff','#ffffff'])}); }
    stepP(M.amb,dt);
  },
  spawn(sp){ if(sp.road){ dust(sp.x,sp.y+30); } return false; },
  slash(p,a,RK){ for(const q of HW().tw){ const dx=q.x-p.x, dy=q.y-p.y; if(Math.hypot(dx,dy)<26*RK&&angDiff(Math.atan2(dy,dx),a)<1.4){ q.dead=true; for(let i=0;i<10;i++) K.G.parts.push({k:'s',x:q.x,y:q.y,z:q.r+q.z,vx:rnd(-50,50),vy:rnd(-20,20),life:.4,max:.4,c:[160,120,70]}); } } },
  kill(e,cause,st){ if(e.src==='rig') st.rigKills++; },
  ground(s){ const M=HW(), ev=M.ev; if(ev&&ev.ph==='run'){ const by=rigBottom(ev); s.fillStyle='rgba(20,10,4,.35)'; s.beginPath(); s.ellipse(ev.x+RIG_W/2,by-2,RIG_W*.48,6,0,0,TAU); s.fill(); }
    for(const q of M.tw){ s.fillStyle='rgba(20,10,4,.3)'; s.beginPath(); s.ellipse(q.x,q.y,q.r,1.2,0,0,TAU); s.fill(); } },
  scene(s,list){ const M=HW(), ev=M.ev, sp=K.MAP.spr;
    if(ev&&ev.ph==='run'){ if(!M.tankL) M.tankL=NR.flip(sp.tanker); const by=rigBottom(ev), img=ev.dir>0?sp.tanker:M.tankL, bob=Math.sin(K.G.time*40)*.4;
      list.push([by,()=>s.drawImage(img,Math.round(ev.x*2)/2,by-RIG_H+bob,RIG_W,RIG_H)]); }
    for(const q of M.tw) list.push([q.y,()=>tumble(s,q)]); },
  over(s){ const M=HW(); drawPuffs(s,M.fx,'dust'); drawPuffs(s,M.fx,'smoke'); drawPuffs(s,M.amb,'smoke');
    s.fillStyle='#c79a66'; for(const q of M.amb) if(q.k==='sand'){ s.globalAlpha=.35*Math.min(1,q.life/q.max*2); s.fillRect(q.x,q.y,q.s,.5); } s.globalAlpha=1; },
  lights(dyn){ const M=HW(), D=K.MAP.D, t=K.G.time, ev=M.ev;
    D.fires.forEach((f,i)=>dyn.push({x:f[0],y:f[1]-2,r:34,c:[255,140,50],i:.25+.15*(Math.sin(t*9+i*2)*.5+Math.sin(t*14.1+i)*.5)}));
    if(ev&&ev.ph==='warn'){ const x=ev.dir>0?0:W; dyn.push({x,y:D.lanes.mid,r:90,c:[255,210,140],i:.5+.4*Math.sin(t*12)}); }
    if(ev&&ev.ph==='run'){ const fx=rigFront(ev), by=rigBottom(ev); dyn.push({x:fx+ev.dir*30,y:by-4,r:70,c:[255,230,170],i:ev.kind==='mid'?1:.6},{x:ev.x+RIG_W/2,y:by-10,r:60,c:[255,150,80],i:.25}); } },
  emBase(e,t){ const M=HW(), D=K.MAP.D, ev=M.ev, sp=K.MAP.spr;
    D.fires.forEach((f,i)=>flame(e,f[0],f[1],f[2],t,i*1.9,FL.fire));
    const C0=D.city; for(let i=0;i<14;i++){ const hh=hash(i*71+3), x=C0[0]+(hh%1000)/1000*(C0[2]-C0[0]), y=C0[1]+((hh>>10)%100)/100*(C0[3]-C0[1]), a=Math.max(0,Math.sin(t*(.6+(hh>>17)%5*.2)+i)); if(a<.5) continue; e.globalAlpha=(a-.5)*1.4; e.fillStyle=i%3?'#ff8ae0':'#8ff0ff'; e.fillRect(x,y,.8,.8); }
    e.globalAlpha=1;
    if(M.flick>0&&Math.floor(t*30)%2){ const s0=D.sign; e.globalCompositeOperation='destination-out'; e.globalAlpha=.85; e.fillRect(s0[0],s0[1],s0[2]-s0[0],s0[3]-s0[1]); e.globalCompositeOperation='source-over'; e.globalAlpha=1; }
    if(ev&&ev.ph==='warn'){ const L=D.lanes.mid, on=Math.floor(t*8)%2; e.save(); e.setLineDash([6,4]); e.lineDashOffset=-t*60*ev.dir; e.lineWidth=1; e.strokeStyle=on?'rgba(255,70,50,.95)':'rgba(255,170,60,.5)';
      for(const o of [-11,11]){ e.beginPath(); e.moveTo(0,L+o); e.lineTo(W,L+o); e.stroke(); }
      if(on){ e.fillStyle='rgba(255,60,40,.1)'; e.fillRect(0,L-11,W,22); } e.restore(); }
    if(ev&&ev.ph==='run'){ const fx=rigFront(ev), by=rigBottom(ev), hy=by-16;
      if(ev.kind==='mid') glowSprite(e,ev.dir>0?sp.tanker:(M.tankL||sp.tanker),null,ev.x,by-RIG_H,RIG_W,RIG_H,by,null);
      e.save(); if(ev.kind==='top'){ /* the billboard stands in front of the upper road */ e.beginPath(); e.rect(0,0,W,K.H); D.billboard.forEach((q,i)=>i?e.lineTo(q[0],q[1]):e.moveTo(q[0],q[1])); e.closePath(); e.clip('evenodd'); }
      const ba=ev.kind==='top'?.35:.5, g=e.createLinearGradient(fx,hy,fx+ev.dir*90,hy); g.addColorStop(0,`rgba(255,235,180,${ba})`); g.addColorStop(1,'rgba(255,235,180,0)');
      e.fillStyle=g; e.beginPath(); e.moveTo(fx,hy-2); e.lineTo(fx+ev.dir*90,hy-14); e.lineTo(fx+ev.dir*90,hy+16); e.lineTo(fx,hy+3); e.closePath(); e.fill();
      e.fillStyle='#fff3c8'; e.fillRect(fx-ev.dir*3-1,hy-1,2,2); e.restore(); } },
  emissive(e){ const M=HW(); drawDots(e,M.amb,'emb'); drawDots(e,M.amb,'spk'); }
};

/* =====================================================================
   HILL HOUSE: the stair lamp blinks in code, the lights die, the bookshelf opens on a hidden basement.
   ===================================================================== */
const MORSE='... --- ...';
function morseOn(t){ let at=0; for(const ch of MORSE){ const d=ch==='.'?.1:ch==='-'?.3:.2; if(ch!==' '&&t>=at&&t<at+d) return true; at+=d+.1; } return false; }
function hill(){ return {ph:'idle', t:rnd(10,13), dark:0, open:0, spawned:0, n:0, rip:[], ripT:0}; }
const HL=()=>S('hillhouse',hill);
NR.stageMods.hillhouse={
  update(dt){
    const M=HL(), G=K.G, D=K.MAP.D;
    M.t-=dt;
    if(M.ph==='idle'){ if(M.t<=0&&live()){ M.ph='morse'; M.t=2.4; } }
    else if(M.ph==='morse'){ const on=morseOn(2.4-M.t); if(on&&!M.mOn) sfx('buzz'); M.mOn=on; if(M.t<=0){ M.ph='dark'; M.t=6.5; M.spawned=0; M.n=Math.min(5,2+Math.floor(G.kills/12)); sfx('powerdown'); } }
    else if(M.ph==='dark'){
      const el=6.5-M.t;
      if(el>.5&&M.open===0){ sfx('creak'); G.shake=Math.max(G.shake,2); for(let i=0;i<8;i++) dust(D.shelf.x+rnd(0,30),D.shelf.y+rnd(-1,2)); }
      if(el>.5) M.open=Math.min(1,M.open+dt*3);
      if(M.open>=1&&M.spawned<M.n&&el>.9+M.spawned*.55&&G.p&&G.p.alive){ M.spawned++; const e=spawnAt({x:D.shelf.x+9+rnd(-2,2),y:D.shelf.y+2,entry:{x:D.shelf.x+6+rnd(-8,8),y:rnd(70,82)},src:'bunker'}); if(e&&Math.random()<.4) K.taunt(e,'enter'); }
      if(M.t<=0){ M.ph='restore'; M.t=.9; sfx('powerup'); } }
    else if(M.ph==='restore'){ if(M.t<=.5&&M.open>0){ M.open=Math.max(0,M.open-dt*3); if(M.open===0) sfx('slam'); } if(M.t<=0){ M.ph='idle'; M.t=rnd(15,20); M.open=0; } }
    const want=M.ph==='dark'?1:M.ph==='restore'?(M.t>.45?.6:0):0; M.dark+=(want-M.dark)*Math.min(1,dt*(want>M.dark?6:4));
    followPaths();
  },
  ambient(dt){ const M=HL(), D=K.MAP.D;
    M.ripT-=dt; while(M.ripT<=0){ M.ripT+=.08; const P=D.pool; M.rip.push({x:rnd(P[0]+4,P[2]-4),y:rnd(P[1]+2,P[3]-2),t:0}); }
    for(const r of M.rip) r.t+=dt; M.rip=M.rip.filter(r=>r.t<.6); },
  spawn(sp){ if(sp.stairs){ const e=spawnAt({x:44+rnd(-3,3),y:152,entry:{x:70,y:124},src:'stairs'},[[96,106]]); if(e) dust(70,126); return true; } return false; },
  kill(e,cause,st){ if(e.src==='bunker') st.bunkerKills++; if(HL().dark>.5) st.darkKills++; },
  amb(R){ const M=HL(); let d=M.dark;
    if(M.ph==='morse') R.staticMul=morseOn(2.4-M.t)?.45:1;
    if(d>.01){ const l=(a,b)=>Math.round(a+(b-a)*d); R.amb=`rgb(${l(150,22)},${l(150,20)},${l(200,40)})`; R.staticMul=1-d*.86; } },
  ground(s){ const M=HL(), D=K.MAP.D, sp=K.MAP.spr, S0=D.shelf;
    if(M.open>.5) s.drawImage(sp.shelfO,S0.x,S0.y-S0.h,S0.wo,S0.h); else s.drawImage(sp.shelf,S0.x+(M.open>0?rnd(-.5,.5):0),S0.y-S0.h,S0.w,S0.h); },
  lights(dyn){ const M=HL(), D=K.MAP.D, G=K.G, L=D.lamp, S0=D.shelf;
    const lampOn=M.ph==='morse'?morseOn(2.4-M.t):M.dark<.5; dyn.push({x:L[0],y:L[1],r:40,c:[255,190,110],i:lampOn?.7:0});
    if(M.open>0) dyn.push({x:S0.x+10,y:S0.y+4,r:46,c:[255,110,60],i:.7*M.open});
    if(M.dark>.1&&G.p&&G.p.alive&&G.state!=='title') dyn.push({x:G.p.x,y:G.p.y-4,r:42,c:[190,205,255],i:.5*M.dark}); },
  emBase(e,t){ const M=HL(), D=K.MAP.D, S0=D.shelf;
    /* rain on the glass and outside */
    const Wn=D.windows; e.save(); e.beginPath(); e.rect(Wn[0],Wn[1],Wn[2]-Wn[0],Wn[3]-Wn[1]); e.clip(); e.strokeStyle='#a8c8ff'; e.lineWidth=.4; e.globalAlpha=.3; e.beginPath();
    for(let i=0;i<46;i++){ const x=Wn[0]+((i*37.3)%(Wn[2]-Wn[0])), y=Wn[1]+((t*95+i*53)%(Wn[3]-Wn[1]+8))-4; e.moveTo(x,y); e.lineTo(x-.8,y+4); } e.stroke();
    e.fillStyle='#cfe2ff'; for(let i=0;i<10;i++){ const x=Wn[0]+((i*61.7)%(Wn[2]-Wn[0])), y=Wn[1]+((t*(6+i%4*3)+i*17)%(Wn[3]-Wn[1])); e.globalAlpha=.5; e.fillRect(x,y,.8,1.2); e.globalAlpha=.15; e.fillRect(x+.2,y-5,.4,5); }
    e.restore();
    const O=D.outside; e.strokeStyle='#9fbfff'; e.lineWidth=.4; e.globalAlpha=.28; e.beginPath();
    for(let i=0;i<60;i++){ const x=O[0]+((i*29.7+t*8)%(O[2]-O[0])), y=O[1]+((t*150+i*41)%(O[3]-O[1]+6))-6; e.moveTo(x,y); e.lineTo(x-1,y+5); } e.stroke(); e.globalAlpha=1;
    e.strokeStyle='#bfe0ff'; e.lineWidth=.4; for(const r of M.rip){ const k=r.t/.6; e.globalAlpha=.6*(1-k); e.beginPath(); e.ellipse(r.x,r.y,.5+k*3.5,.3+k*1.3,0,0,TAU); e.stroke(); }
    e.globalAlpha=1;
    /* the light strips on the facade die with the power */
    if(M.dark>.3){ e.globalCompositeOperation='destination-out'; e.globalAlpha=M.dark*.85; for(const r of D.strips) e.fillRect(r[0],r[1]-2,r[2]-r[0],r[3]-r[1]+4); e.globalCompositeOperation='source-over'; e.globalAlpha=1; }
    /* the lamp by the stairs */
    const L=D.lamp, on=M.ph==='morse'?morseOn(2.4-M.t):M.dark<.5; if(on){ e.globalAlpha=.8; e.fillStyle='#ffe6b0'; e.fillRect(L[0]-1,L[1]-2.5,2,4); e.globalAlpha=.25; e.beginPath(); e.arc(L[0],L[1],5,0,TAU); e.fill(); e.globalAlpha=1; }
    else { e.globalCompositeOperation='destination-out'; e.fillRect(L[0]-3,L[1]-5,6,9); e.globalCompositeOperation='source-over'; }
    /* a dim red glow from the basement when the shelf is open */
    if(M.open>.5){ const g=e.createLinearGradient(0,S0.y-30,0,S0.y+14); g.addColorStop(0,'rgba(255,90,50,0)'); g.addColorStop(1,`rgba(255,90,50,${.35*M.open})`); e.fillStyle=g; e.fillRect(S0.x+2,S0.y-30,16,40);
      e.globalAlpha=.25*M.open; e.fillStyle='#ff7040'; e.beginPath(); e.ellipse(S0.x+10,S0.y+8,14,4,0,0,TAU); e.fill(); e.globalAlpha=1; } }
};

/* =====================================================================
   WAVE PLANET: a giant wave crosses the whole sea; only the rocks and the lander are safe.
   ===================================================================== */
function waveSt(){ return {ph:'calm', t:rnd(12,15), front:0, sc:.3, cx:250, n:0, rip:[], ripT:0, fx:[], beep:0}; }
const WP=()=>S('waveplanet',waveSt);
const sheltered=q=>K.MAP.D.shelters.some(P=>inPoly(q.x,q.y,P));
/* where the wave is drawn: small on the horizon while it rises, then a wall wider than the screen */
function waveBox(M){ const D=K.MAP.D;
  if(M.ph==='rise'){ const k=M.t/4, h=D.wave.h*(.2+.22*k), w=D.wave.w*.2+(W*1.25-D.wave.w*.2)*k*k, cx=250-58*k; return {x:cx-w/2,y:D.horizon+1-h,w,h,bot:D.horizon+1}; }
  const h=D.wave.h*M.sc, w=Math.max(W*1.25,D.wave.w*M.sc); return {x:W/2-w/2,y:M.front+2-h,w,h,bot:M.front}; }
function reflectEnt(s,en,t){
  const fr=K.frameFor(en), sc=en.scale||1, w=fr.img.width/fr.res*sc, h=fr.img.height/fr.res*sc, z=en.z||0;
  s.save(); s.globalAlpha=.2*(1-(en.cloak||0)*.9); s.translate(Math.round(en.x*2)/2,en.y+1+z); s.scale(1,-.55); s.drawImage(fr.img,-w/2+Math.sin(t*4+en.x*.3)*.8,-h,w,h); s.restore();
}
NR.stageMods.waveplanet={
  update(dt){
    const M=WP(), G=K.G, D=K.MAP.D, p=G.p;
    if(M.ph==='calm'){ M.t-=dt; if(M.t<=0&&live()){ M.ph='rise'; M.t=0; sfx('rumble'); } }
    else if(M.ph==='rise'){ M.t+=dt; G.shake=Math.max(G.shake,M.t/4*2); M.beep-=dt; if(M.beep<=0){ M.beep=.5; sfx('click'); }
      if(M.t>=4){ M.ph='crash'; M.t=0; M.n=0; sfx('flood'); sfx('thunder'); buzz([60,40,120]); } }
    else if(M.ph==='crash'){ M.t+=dt; const k=Math.min(1,M.t/1.9); M.front=D.horizon+200*Math.pow(k,1.5); M.sc=.42+1.25*k; M.cx=240-48*k; G.shake=Math.max(G.shake,2+5*k);
      for(const e of G.enemies){ if(e.dead||(e.z||0)>20||e.y>M.front||sheltered(e)) continue; kill(e,Math.PI/2,'tide'); M.n++; G.st.tideMax=Math.max(G.st.tideMax,M.n); track(); }
      if(p&&p.alive&&p.inv<=0&&G.state==='play'&&p.y<M.front&&!sheltered(p)) killPlayer(Math.PI/2);
      for(let i=0;i<3;i++) M.fx.push({k:'spray',x:rnd(0,W),y:M.front+rnd(-2,4),z:rnd(0,10),vz:rnd(30,80),vx:rnd(-20,20),vy:rnd(10,60),g:220,life:.6,max:.6,s:pick([1,1.5,2])});
      if(k>=1){ M.ph='wash'; M.t=0; if(p&&p.alive&&G.state==='play'){ G.st.wavesSurvived++; track(); } } }
    else if(M.ph==='wash'){ M.t+=dt; if(M.t>=1.6){ M.ph='calm'; M.t=rnd(16,22); } }
    stepP(M.fx,dt);
  },
  ambient(dt){ const M=WP(), G=K.G;
    M.ripT-=dt; if(M.ripT<=0){ M.ripT=.18; const who=G.enemies.filter(e=>!e.dead&&e.moving&&!(e.z>2)); if(G.p&&G.p.alive&&G.state!=='title'&&(G.p.moving)) who.push(G.p); for(const q of who) if(M.rip.length<70) M.rip.push({x:q.x+rnd(-1,1),y:q.y,t:0}); }
    for(const r of M.rip) r.t+=dt; M.rip=M.rip.filter(r=>r.t<.8); },
  spawn(sp){ if(sp.lander){ light(100,84,40,[120,230,255],.8,.3); } if(sp.far) sparks(sp.x,sp.y,6,[150,230,255]); return false; },
  ground(s){ const M=WP(), G=K.G, D=K.MAP.D, sp=K.MAP.spr, t=G.time;
    /* reflections in the shallow water, and rings where people walk */
    for(const e of G.enemies) if(!e.dead&&!e.holo) reflectEnt(s,e,t);
    if(G.p&&G.p.alive&&G.state!=='title') reflectEnt(s,G.p,t);
    s.lineWidth=.5; for(const r of M.rip){ const k=r.t/.8; s.strokeStyle=`rgba(200,240,255,${.45*(1-k)})`; s.beginPath(); s.ellipse(r.x,r.y,1+k*7,.5+k*2.6,0,0,TAU); s.stroke(); }
    if(M.ph==='rise'){ const k=M.t/4, b=waveBox(M); s.globalAlpha=.55+.45*k; s.drawImage(sp.wave,b.x,b.y,b.w,b.h); s.globalAlpha=1; }
    if(M.ph==='crash'||M.ph==='wash'){ const bot=M.ph==='crash'?M.front:K.H, a=M.ph==='crash'?.35:.35*(1-M.t/1.6); s.fillStyle=`rgba(40,110,140,${a})`; s.fillRect(0,D.horizon,W,Math.max(0,bot-D.horizon));
      s.strokeStyle=`rgba(235,250,255,${a*1.2})`; s.lineWidth=.6; for(let i=0;i<26;i++){ const y=D.horizon+((i*13.7+t*30)%Math.max(1,bot-D.horizon)), x=(i*53.1+t*20)%W; s.beginPath(); s.moveTo(x,y); s.lineTo(x+8+i%5*2,y+.5); s.stroke(); } } },
  scene(s,list){ const M=WP(), D=K.MAP.D, sp=K.MAP.spr;
    if(M.ph==='crash'){ const b=waveBox(M); list.push([b.bot,()=>s.drawImage(sp.wave,b.x,b.y,b.w,b.h)]); } },
  over(s){ const M=WP(); s.fillStyle='#e8f8ff'; for(const q of M.fx) if(q.k==='spray'){ s.globalAlpha=Math.min(1,q.life/q.max*2); s.fillRect(q.x,q.y-q.z,q.s,q.s); } s.globalAlpha=1; },
  lights(dyn){ const M=WP(), D=K.MAP.D, t=K.G.time, B=D.beacon, fast=M.ph==='rise';
    const bOn=(t%(fast?.4:1.2))<(fast?.2:.25); dyn.push({x:B[0],y:B[1]+2,r:44,c:[255,140,50],i:bOn?.9:.15});
    if(M.ph==='crash') dyn.push({x:M.cx,y:M.front-30,r:160,c:[120,220,255],i:.5}); },
  emBase(e,t){ const M=WP(), D=K.MAP.D, sp=K.MAP.spr, Hh=D.hole;
    for(let i=0;i<34;i++){ const hh=hash(i*97+11), x=(hh%1000)/1000*W, y=2+((hh>>10)%100)/100*40; if(Math.abs(x-Hh.x)<78&&y<48) continue; const a=Math.max(0,Math.sin(t*(.8+(hh>>17)%5*.3)+i*1.7)); if(a<.3) continue; e.globalAlpha=a*.8; e.fillStyle=i%4?'#dfe8ff':'#ffd6f0'; e.fillRect(x,y,i%5?.6:1,i%5?.6:1); }
    e.save(); e.translate(Hh.x,Hh.y); e.rotate(Hh.rot);
    for(let i=0;i<22;i++){ const th=t*.35+i*TAU/22, x=Math.cos(th)*Hh.rx*(.85+.15*Math.sin(i*2.3)), y=Math.sin(th)*Hh.ry, front=Math.sin(th)>0; e.globalAlpha=(front?.8:.35)*(.6+.4*Math.sin(t*3+i)); e.fillStyle=i%3?'#fff0fa':'#bff4ff'; e.fillRect(x,y,1,.6); }
    e.restore(); e.globalAlpha=.08+.05*Math.sin(t*.9); e.fillStyle='#ffd0f0'; e.beginPath(); e.ellipse(Hh.x,Hh.y,Hh.rx*.9,22,Hh.rot,0,TAU); e.fill(); e.globalAlpha=1;
    const Ld=D.lander; Ld.cyan.forEach((q,i)=>{ if(Math.sin(t*2+i*1.3)>-.3){ e.globalAlpha=.85; e.fillStyle='#8ff4ff'; e.fillRect(q[0]-.6,q[1]-.6,1.2,1.2); } });
    Ld.orange.forEach((q,i)=>{ if(Math.floor(t*(M.ph==='rise'?6:1.5)+i)%2){ e.globalAlpha=.9; e.fillStyle='#ffa040'; e.fillRect(q[0]-.6,q[1]-.6,1.2,1.2); e.globalAlpha=.25; e.beginPath(); e.arc(q[0],q[1],2.5,0,TAU); e.fill(); } });
    const B=D.beacon, fast=M.ph==='rise', bOn=(t%(fast?.4:1.2))<(fast?.2:.25); if(bOn){ e.globalAlpha=.9; e.fillStyle='#ffb050'; e.beginPath(); e.arc(B[0],B[1],1.6,0,TAU); e.fill(); e.globalAlpha=.3; e.beginPath(); e.arc(B[0],B[1],6,0,TAU); e.fill(); }
    e.globalAlpha=1;
    for(let i=0;i<20;i++){ const x=(i*47.3+t*(5+i%3*2))%W, y=D.horizon+8+((i*29.1)%150), a=Math.max(0,Math.sin(t*.7+i*2.1)); if(a<.5) continue; e.globalAlpha=(a-.5)*1.2; e.fillStyle=i%4?'#bfefff':'#ffe0f4'; e.fillRect(x,y,2,.5); }
    e.globalAlpha=1;
    if(M.ph==='rise'){ const k=M.t/4; e.strokeStyle='#d8f6ff'; e.lineWidth=.5; for(let i=0;i<14;i++){ const y=205-((M.t*45+i*12)%150); e.globalAlpha=.25*k; e.beginPath(); e.moveTo((i*41)%W,y); e.lineTo((i*41)%W+30,y); e.stroke(); }
      e.globalAlpha=1; }
    if(M.ph==='rise'||M.ph==='crash'){ const on=Math.floor(t*6)%2; e.save(); e.setLineDash([3,2]); e.lineDashOffset=-t*20; e.lineWidth=1;
      for(const P of D.shelters){ e.strokeStyle=on?'rgba(120,255,240,.9)':'rgba(120,255,240,.45)'; e.fillStyle='rgba(120,255,240,.08)'; e.beginPath(); P.forEach((q,i)=>i?e.lineTo(q[0],q[1]):e.moveTo(q[0],q[1])); e.closePath(); e.fill(); e.stroke(); }
      e.restore(); }
    /* the wave hides everything behind it, including the neon */
    if(M.ph==='rise'||M.ph==='crash'){ const b=waveBox(M); glowSprite(e,sp.wave,sp.waveG,b.x,b.y,b.w,b.h,b.bot,null,M.ph==='rise'?.6*M.t/4:.7); } }
};

/* shared with the second batch of movie maps (movies2.js) */
NR.movieKit={S,live,buzz,spawnAt,followPaths,crushEllipse,stepP,drawPuffs,drawDots,drawRocks,FL,flame,slideDoors,glowSprite,tumble,reflectEnt};
};
})();
