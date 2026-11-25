/* Ana Katana: the second batch of movie maps. Same stage-module hooks as movies.js
   (update, ambient, enemy, spd, block, frame, collide, blocked, spawn, slash, bullet, kill, amb,
   and the draw passes ground/scene/over/lights/emBase/emissive/post). Map data is in stages.js. */
(function(){
'use strict';
const NR=window.NR=window.NR||{}; NR.stageMods=NR.stageMods||{};

NR.defineMovies2=function(K,X){
const {R,W,CH,TAU,rnd,pick,clamp,angDiff,inPoly,sparks,light,dust,sfx,kill,killPlayer,spawnEnemy,track}=K;
const {S,live,buzz,spawnAt,followPaths,crushEllipse,stepP,drawPuffs,drawDots,FL,flame,slideDoors,glowSprite,tumble}=X;
const H=K.H||216, RS=NR.RS, hash=NR.hash;
const playing=()=>{ const G=K.G; return G.state==='play'&&!!G.p&&G.p.alive; };
const heroOn=()=>{ const G=K.G; return G.p&&G.p.alive&&G.state!=='title'; };

/* ---------- recoloured sprite frames (cached per source frame), built with blend modes so no pixel reads are needed ---------- */
const CACHE={};
function recol(img,key,steps){
  if(!img) return img; let m=CACHE[key]; if(!m) m=CACHE[key]=new WeakMap();
  let c=m.get(img); if(c) return c;
  c=document.createElement('canvas'); c.width=img.width; c.height=img.height; const x=c.getContext('2d');
  x.drawImage(img,0,0);
  for(const [op,col] of steps){ x.globalCompositeOperation=op; x.fillStyle=col; x.fillRect(0,0,c.width,c.height); }
  x.globalCompositeOperation='destination-in'; x.drawImage(img,0,0);
  m.set(img,c); return c;
}
const gray=img=>recol(img,'gray',[['saturation','#808080'],['screen','#383838']]);
const redMark=img=>recol(img,'red',[['saturation','#808080'],['multiply','#ff3a4a'],['screen','#3a0000']]);
const thermal=img=>recol(img,'therm',[['saturation','#808080'],['screen','#8a9a8a'],['multiply','#f4fff0']]);
const goldT=img=>recol(img,'gold',[['saturation','#808080'],['multiply','#ffcf5a'],['screen','#4a3000']]);
const darkT=img=>recol(img,'dark',[['saturation','#808080'],['multiply','#9a98a6'],['screen','#1a1a22']]);
const frostT=img=>recol(img,'frost',[['multiply','#b8d8ff'],['screen','#10203a']]);
const white=img=>NR.tint(img,'#ffffff');

/* an enemy that is frozen, blinded or stunned stands still */
function held(e,dt){
  if(e.frz>0){ e.frz-=dt; e.moving=false; if(e.pose==='atk'||e.pose==='wind') e.pose='idle'; if(e.state==='wind'||e.state==='aim'||e.state==='cwind'||e.state==='charge'){ e.state='chase'; e.cd=Math.max(e.cd||0,.4); } return true; }
  return false;
}
/* walk an enemy toward a point by hand (used while a map overrides its brain) */
function walkTo(e,tx,ty,sp,dt){
  const dx=tx-e.x, dy=ty-e.y, d=Math.hypot(dx,dy);
  if(d<1.5){ e.moving=false; return true; }
  const v=Math.min(sp*dt,d); e.x+=dx/d*v; e.y+=dy/d*v; e.moving=true; e.anim+=dt; if(Math.abs(dx)>1) e.face=dx>0?1:-1;
  K.collide(e); return false;
}
function poly(e,P){ e.beginPath(); P.forEach((q,i)=>i?e.lineTo(q[0],q[1]):e.moveTo(q[0],q[1])); e.closePath(); }
/* map neon flickering off: cut a rectangle out of the glow layer */
function cutRect(e,r,a){ e.globalCompositeOperation='destination-out'; e.globalAlpha=a==null?1:a; e.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]); e.globalCompositeOperation='source-over'; e.globalAlpha=1; }
/* draw on the screen canvas in world units */
function worldOn(d){ const v=R.view; if(!v) return false; const sx=v.cw/v.w, sy=v.ch/v.h; d.setTransform(sx,0,0,sy,-v.x*sx,-v.y*sy); return true; }
/* hinged door swinging open into a dark doorway */
function swingDoor(s,r,k,dark){
  const B=K.MAP.base, x0=r[0], y0=r[1], w=r[2]-r[0], h=r[3]-r[1];
  if(k<=0) return;
  s.fillStyle=dark||'#05060a'; s.fillRect(x0,y0,w,h);
  const ww=Math.max(1,w*(1-k*.82)); s.drawImage(B,x0*RS,y0*RS,w*RS,h*RS,x0,y0,ww,h);
  s.fillStyle=`rgba(0,0,0,${.35*k})`; s.fillRect(x0,y0,ww,h);
}
/* scanlines as a repeating pattern */
const SCAN={};
function scanPat(d,st){ if(SCAN[st]) return SCAN[st]; const c=document.createElement('canvas'); c.width=4; c.height=st*2; const x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,4,st); return SCAN[st]=d.createPattern(c,'repeat'); }
/* scrolling noise for night vision and film grain */
let NOISE=null;
function noiseCanvas(){ if(NOISE) return NOISE; const c=document.createElement('canvas'); c.width=160; c.height=90; const x=c.getContext('2d'), im=x.createImageData(160,90);
  for(let i=0;i<im.data.length;i+=4){ const v=Math.random()*255; im.data[i]=im.data[i+1]=im.data[i+2]=v; im.data[i+3]=255; } x.putImageData(im,0,0); return NOISE=c; }

/* =====================================================================
   FREEPORT VAULT: cut the turnstile and time runs backward for six seconds.
   Bullets fly back into the guns that fired them, everyone walks away backward.
   ===================================================================== */
function freeport(){ return {charge:.55, inv:0, spin:0, n:0, fx:[], glT:rnd(1,3), gl:0, scan:0}; }
const FP=()=>S('freeport',freeport);
const INV_T=6;
function invert(M){
  const G=K.G, D=K.MAP.D; M.inv=INV_T; M.charge=0; M.n=0; G.st.inversions++; track();
  sfx('rewind'); G.flash=Math.max(G.flash,.35); G.shake=Math.max(G.shake,4); buzz([30,30,60]);
  light(D.turn.x,D.turn.y-20,120,[255,80,90],1,.5); light(D.turn.x+20,D.turn.y-20,120,[90,150,255],1,.5);
  /* bullets in the air turn around */
  for(const b of G.bullets) if(!b.friendly){ b.vx=-b.vx*1.3; b.vy=-b.vy*1.3; b.friendly=true; b.kill1=true; b.cause='inverted'; b.life=2; M.n++; }
  /* every gunman gets back the bullet he is about to fire */
  for(const e of G.enemies){ if(e.dead) continue;
    if(e.state==='wind'||e.state==='aim'||e.state==='cwind'||e.state==='charge'){ e.state='chase'; e.pose='idle'; }
    if(e.type==='shooter'||e.type==='hacker'){ const p=G.p, a=p?Math.atan2(p.y-e.y,p.x-e.x):0, sx=e.x+Math.cos(a)*70, sy=e.y+Math.sin(a)*50;
      G.bullets.push({x:sx,y:sy,vx:(e.x-sx)/.45,vy:(e.y-sy)/.45,friendly:true,kill1:true,cause:'inverted',life:.6,inv:true}); M.n++; } }
  G.st.invBulletMax=Math.max(G.st.invBulletMax,M.n);
}
NR.stageMods.freeport={
  update(dt){
    const M=FP(), G=K.G;
    if(M.inv>0){ M.inv-=dt; M.spin=1;
      if(Math.random()<dt*40){ const x=rnd(10,W-10), y=rnd(100,210); M.fx.push({k:'up',x,y,z:0,vz:rnd(10,24),vx:0,vy:0,life:1,max:1,c:Math.random()<.5?'#ff6070':'#70a0ff'}); }
      if(M.inv<=0){ sfx('unrewind'); G.flash=Math.max(G.flash,.2); M.inv=0; } }
    else { M.charge=Math.min(1,M.charge+dt/14); if(M.charge>=1&&!M.rdy){ M.rdy=1; sfx('chime'); } if(M.charge<1) M.rdy=0; }
    M.spin=Math.max(0,M.spin-dt*1.5);
    stepP(M.fx,dt);
  },
  ambient(dt){ const M=FP(); M.glT-=dt; if(M.glT<=0){ M.glT=rnd(2,5); M.gl=.25; } M.gl=Math.max(0,M.gl-dt); M.scan=(M.scan+dt*.35)%1; },
  enemy(e,dt,d,dx,dy){
    if(held(e,dt)) return true;
    const M=FP(); if(M.inv<=0||e.state==='drop'||(e.z||0)>4) return false;
    /* moonwalk away from her, still facing her */
    const sp=e.spd*.75; e.x-=dx/d*sp*dt; e.y-=dy/d*sp*dt; e.moving=true; e.anim+=dt; e.face=dx>=0?1:-1; e.pose='idle'; K.collide(e); return true;
  },
  spawn(sp){ if(sp.turn){ const M=FP(); M.spin=1; light(sp.x,sp.y-14,60,sp.turn==='red'?[255,70,80]:[80,140,255],.9,.4); sfx('clack'); } return false; },
  slash(p,a,RK){ const M=FP(), D=K.MAP.D; if(M.inv>0||M.charge<1) return;
    const dx=D.turn.x-p.x, dy=D.turn.y-4-p.y; if(Math.hypot(dx,dy)<40*RK&&angDiff(Math.atan2(dy,dx),a)<1.4){ sparks(D.turn.x+rnd(-8,8),D.turn.y-12,14,[255,220,220]); invert(M); } },
  bullet(b){ const M=FP(), D=K.MAP.D; if(!b.friendly||b.inv||M.inv>0||M.charge<1) return; if(Math.abs(b.x-D.turn.x)<34&&b.y<D.turn.y+4&&b.y>D.turn.y-14){ b.life=0; sparks(b.x,b.y-8,10,[255,230,200]); invert(M); } },
  kill(e,cause,st){ if(FP().inv>0) st.invKills++; },
  amb(R){ const M=FP(); if(M.inv>0){ const k=Math.min(1,M.inv/INV_T*3,(INV_T-M.inv)*4); const l=(a,b)=>Math.round(a+(b-a)*k); R.amb=`rgb(${l(150,170)},${l(150,120)},${l(200,200)})`; } },
  lights(dyn){ const M=FP(), D=K.MAP.D, t=K.G.time;
    if(M.charge>=1&&M.inv<=0){ const k=.5+.5*Math.sin(t*5); dyn.push({x:D.turn.x-16,y:D.turn.y-6,r:40,c:[255,70,80],i:.3+.3*k},{x:D.turn.x+16,y:D.turn.y-6,r:40,c:[80,140,255],i:.3+.3*k}); }
    if(M.inv>0){ dyn.push({x:96,y:150,r:140,c:[255,60,80],i:.35},{x:290,y:150,r:140,c:[70,120,255],i:.35}); } },
  emBase(e,t){ const M=FP(), D=K.MAP.D, C0=D.cage;
    /* the turnstile bars turn when it runs */
    const sp=Math.max(M.spin,M.inv>0?1:0);
    if(sp>0){ e.save(); e.beginPath(); e.rect(C0[0],C0[1],C0[2]-C0[0],C0[3]-C0[1]); e.clip(); const w=C0[2]-C0[0], cx=(C0[0]+C0[2])/2;
      for(let i=0;i<14;i++){ const ph=((i/14+t*(M.inv>0?-.9:.6))%1+1)%1, x=cx+Math.cos(ph*TAU)*w*.5, front=Math.sin(ph*TAU)>0; e.globalAlpha=sp*(front?.55:.2); e.fillStyle=x<cx?'#ff6a78':'#7aa8ff'; e.fillRect(x-.6,C0[1],1.2,C0[3]-C0[1]); }
      e.restore(); e.globalAlpha=1; }
    /* ready: the frame pulses red on one side and blue on the other */
    if(M.charge>=1&&M.inv<=0){ const k=.5+.5*Math.sin(t*5), F=D.frame; e.globalAlpha=.35+.35*k; e.lineWidth=1; e.strokeStyle='#ff5a6a'; e.beginPath(); e.moveTo(D.turn.x,F[1]); e.lineTo(F[0],F[1]); e.lineTo(F[0],F[3]); e.stroke();
      e.strokeStyle='#6a9cff'; e.beginPath(); e.moveTo(D.turn.x,F[1]); e.lineTo(F[2],F[1]); e.lineTo(F[2],F[3]); e.stroke(); e.globalAlpha=1; }
    else if(M.inv<=0){ const F=D.frame; e.globalAlpha=.6; e.fillStyle='#ffffff'; e.fillRect(F[0],F[3]+2,(F[2]-F[0])*M.charge,.8); e.globalAlpha=1; }
    /* the monitors in the control rooms flicker, a scan line crosses the glass */
    if(M.gl>0&&Math.floor(t*25)%2){ for(const r of D.rooms) cutRect(e,r,.7); }
    for(const r of D.rooms){ const y=r[1]+(r[3]-r[1])*M.scan; e.globalAlpha=.2; e.fillStyle='#ffffff'; e.fillRect(r[0],y,r[2]-r[0],.6); } e.globalAlpha=1;
    D.cams.forEach((q,i)=>{ if(Math.floor(t*1.5+i*.7)%2){ e.fillStyle='#ff3a5a'; e.globalAlpha=.9; e.fillRect(q[0]-.5,q[1]-.5,1,1); e.globalAlpha=.25; e.beginPath(); e.arc(q[0],q[1],2.5,0,TAU); e.fill(); } }); e.globalAlpha=1;
  },
  emissive(e,t){ const M=FP(), G=K.G;
    drawDots(e,M.fx,'up');
    if(M.inv>0){ /* red and blue doubles trail every fighter */
      const k=Math.min(1,M.inv,(INV_T-M.inv)*3)*.45, o=1.6;
      const who=G.enemies.filter(en=>!en.dead); if(heroOn()) who.push(G.p);
      for(const en of who){ const fr=K.frameFor(en); e.globalAlpha=k; K.entImg(e,Object.assign({},en,{x:en.x-o}),fr,NR.tint(fr.img,'#ff3a50')); K.entImg(e,Object.assign({},en,{x:en.x+o}),fr,NR.tint(fr.img,'#3a6aff')); }
      e.globalAlpha=1; }
  },
  post(d,t){ const M=FP(); if(M.inv<=0) return; const k=Math.min(1,M.inv,(INV_T-M.inv)*3), cw=d.canvas.width, ch=d.canvas.height;
    d.globalCompositeOperation='screen'; let g=d.createLinearGradient(0,0,cw*.35,0); g.addColorStop(0,`rgba(255,40,70,${.3*k})`); g.addColorStop(1,'rgba(255,40,70,0)'); d.fillStyle=g; d.fillRect(0,0,cw*.35,ch);
    g=d.createLinearGradient(cw,0,cw*.65,0); g.addColorStop(0,`rgba(60,110,255,${.3*k})`); g.addColorStop(1,'rgba(60,110,255,0)'); d.fillStyle=g; d.fillRect(cw*.65,0,cw*.35,ch);
    /* tape-rewind lines */
    d.globalAlpha=.12*k; d.fillStyle='#fff'; for(let i=0;i<3;i++){ const y=((t*-.7+i/3)%1+1)%1*ch; d.fillRect(0,y,cw,ch*.012); }
    d.globalAlpha=1; d.globalCompositeOperation='source-over'; }
};

/* =====================================================================
   NOIR ALLEY: black and white, only blood is red. Lightning freezes everyone as white shapes.
   One enemy at a time is marked in red.
   ===================================================================== */
function noir(){ return {boltT:rnd(6,8), sil:0, flash:0, markT:3, fx:[], stT:0, spT:0, flick:0, flickT:rnd(2,5), lamp:1, lampT:rnd(4,9)}; }
const NO=()=>S('noir',noir);
NR.stageMods.noir={
  update(dt){
    const M=NO(), G=K.G;
    M.boltT-=dt; M.sil=Math.max(0,M.sil-dt); M.flash=Math.max(0,M.flash-dt);
    if(M.boltT<=0&&playing()){ M.boltT=rnd(7,11); M.sil=.5; M.flash=.5; G.flash=Math.max(G.flash,.55); sfx('thunder'); buzz(40);
      for(const e of G.enemies) if(!e.dead){ e.frz=1; e.boltHit=1; } }
    /* the mark: one enemy in red */
    if(!G.enemies.some(e=>e.mark&&!e.dead)){ M.markT-=dt; if(M.markT<=0){ const c=G.enemies.filter(e=>!e.dead&&e.state==='chase'); if(c.length){ const e=pick(c); e.mark=true; M.markT=rnd(3,6); sfx('bell2'); } } }
  },
  ambient(dt){ const M=NO(), D=K.MAP.D;
    M.stT-=dt; if(M.stT<=0){ M.stT=.16; for(const g of D.grates) M.fx.push({k:'steam',x:g[0]+rnd(-3,3),y:g[1],z:0,vz:rnd(8,14),vx:rnd(-3,5),vy:0,r:2,grow:4,life:2.4,max:2.4,a:.22,c:'#d8d8d8'}); }
    M.spT-=dt; if(M.spT<=0){ M.spT=.05; const P=K.MAP.poly; let x=rnd(70,320), y=rnd(96,210); if(inPoly(x,y,P)) M.fx.push({k:'drop',x,y,t:0,life:.35,max:.35}); }
    M.flickT-=dt; if(M.flickT<=0){ M.flickT=rnd(2,6); M.flick=rnd(.15,.4); } M.flick=Math.max(0,M.flick-dt);
    M.lampT-=dt; if(M.lampT<=0){ M.lampT=rnd(5,10); M.lamp=0; } if(M.lamp<1) M.lamp=Math.min(1,M.lamp+dt*1.5);
    stepP(M.fx,dt); },
  enemy(e,dt){ if(e.frz>0){ held(e,dt); return true; } e.boltHit=0; return false; },
  frame(e,fr){ const M=NO();
    if(M.sil>0){ fr.img=white(fr.img); fr.glow=fr.img; return; }
    if(e.mark&&!e.dead){ fr.img=redMark(fr.img); fr.glow=fr.glow?redMark(fr.glow):null; return; }
    fr.img=gray(fr.img); if(fr.glow) fr.glow=gray(fr.glow); },
  spawn(sp){ if(sp.door){ light(135,90,50,[255,40,50],1,.4); sfx('creak'); } return false; },
  kill(e,cause,st){ const G=K.G; if(e.boltHit||e.frz>0) st.boltKills++;
    if(e.mark){ st.markKills++; G.special=Math.min(1,G.special+.3); for(let i=0;i<2;i++) K.bloodBurst(e.x,e.y,rnd(0,TAU),30); R.pool(e.x,e.y+1,10,4); light(e.x,e.y-6,70,[255,30,40],1,.4); } },
  amb(R){ const M=NO(); R.amb=M.sil>0?'rgb(40,40,48)':'rgb(150,150,160)'; },
  ground(s){ const M=NO(); s.strokeStyle='rgba(230,230,230,.5)'; s.lineWidth=.4; for(const q of M.fx) if(q.k==='drop'){ const k=1-q.life/q.max; s.globalAlpha=.6*(1-k); s.beginPath(); s.ellipse(q.x,q.y,.5+k*3,.3+k*1.1,0,0,TAU); s.stroke(); } s.globalAlpha=1; },
  over(s){ drawPuffs(s,NO().fx,'steam'); },
  lights(dyn){ const M=NO(), D=K.MAP.D; dyn.push({x:D.lamp[0],y:D.lamp[1]+50,r:60,c:[240,240,240],i:.55*M.lamp},{x:135,y:88,r:50,c:[255,40,50],i:M.flick>0&&Math.floor(K.G.time*30)%2?.15:.55});
    if(M.sil>0) dyn.push({x:192,y:120,r:300,c:[255,255,255],i:.8*M.sil/.5}); },
  emBase(e,t){ const M=NO(), D=K.MAP.D;
    if(M.flick>0&&Math.floor(t*30)%2) cutRect(e,D.sign,.85);
    if(M.lamp<1) cutRect(e,D.lampR,1-M.lamp);
    /* the marked one gets a thin red outline */
    for(const en of K.G.enemies) if(en.mark&&!en.dead){ const fr=K.frameFor(en); e.globalAlpha=.55+.25*Math.sin(t*8); K.entImg(e,en,fr,NR.tint(fr.img,'#ff2030')); e.globalAlpha=1; } },
  post(d,t){ const M=NO(); if(M.sil<=0) return; const cw=d.canvas.width, ch=d.canvas.height;
    /* the frame goes black for an instant, leaving only the white shapes */
    d.globalCompositeOperation='multiply'; d.globalAlpha=Math.min(1,M.sil/.5)*.55; d.fillStyle='#000'; d.fillRect(0,0,cw,ch); d.globalAlpha=1; d.globalCompositeOperation='source-over';
    if(worldOn(d)){ const G=K.G; const who=G.enemies.filter(e=>!e.dead); if(heroOn()) who.push(G.p); d.globalAlpha=Math.min(1,M.sil/.3); for(const en of who){ const fr=K.frameFor(en); K.entImg(d,en,fr,white(fr.img)); } d.globalAlpha=1; d.setTransform(1,0,0,1,0,0); } }
};

/* =====================================================================
   PAPAL GARDEN: a kangaroo bounds through and flattens whatever it lands on.
   Then white smoke rises from the chapel and fills the courtyard; inside it they lose track of you.
   ===================================================================== */
function garden(){ return {roo:null, next:rnd(8,11), puffs:[], smokeT:0, fx:[], chT:0, ff:[], lfT:0}; }
const GD=()=>S('garden',garden);
const ROO_HOP=46, ROO_T=.42;
function rooBox(){ const M=GD(), r=M.roo, sp=K.MAP.spr; if(!r||r.ph==='warn') return null;
  if(!M.flip) M.flip=[NR.flip(sp.r0),NR.flip(sp.r1),NR.flip(sp.r2)];
  let img, x=r.x, z=0;
  if(r.ph==='hop'){ x=r.x+r.dir*ROO_HOP*r.k; z=Math.sin(Math.PI*r.k)*22; img=r.k<.15?2:1; } else img=r.t>.08?2:0;
  const im=r.dir>0?[sp.r0,sp.r1,sp.r2][img]:M.flip[img], w=im.width/RS, h=im.height/RS;
  return {im,x0:Math.round((x-w/2)*2)/2,y0:r.y-z-h+1,w,h,y:r.y}; }
function smokeAt(M,x,y){ let c=0; for(const q of M.puffs){ const k=q.life/q.max, a=Math.min(1,(1-k)*4,k*3); const d=Math.hypot(x-q.x,(y-q.y)*1.6); if(d<q.r) c+=a*(1-d/q.r)*1.4; } return Math.min(1,c); }
NR.stageMods.garden={
  update(dt){
    const M=GD(), G=K.G, D=K.MAP.D;
    if(!M.roo&&M.smokeT<=0){ M.next-=dt; if(M.next<=0&&playing()){ const dir=Math.random()<.5?1:-1; M.roo={dir,y:pick(D.lanes),x:dir>0?-34:W+34,ph:'warn',t:1.3,k:0,n:0}; sfx('rustle'); } }
    const r=M.roo;
    if(r){
      if(r.ph==='warn'){ r.t-=dt; if(Math.random()<dt*10){ const ex=r.dir>0?4:W-4; for(let i=0;i<2;i++) M.fx.push({k:'leaf',x:ex+rnd(-4,4),y:r.y+rnd(-8,4),z:rnd(4,14),vz:rnd(10,30),vx:r.dir*rnd(10,40),vy:rnd(-5,5),g:60,life:1.2,max:1.2,c:pick(['#3f7a3a','#5fa84a','#2e5a2c'])}); }
        if(Math.floor((r.t+dt)/.4)!==Math.floor(r.t/.4)) sfx('thump'); if(r.t<=0){ r.ph='hop'; r.k=0; } }
      else if(r.ph==='hop'){ r.k+=dt/ROO_T; if(r.k>=1){ r.x+=r.dir*ROO_HOP; r.k=0; r.ph='land'; r.t=.16;
          const n=crushEllipse(r.x,r.y,13,6,'roo',r.dir>0?0:Math.PI); r.n+=n; G.st.rooMax=Math.max(G.st.rooMax,r.n);
          G.shake=Math.max(G.shake,3); sfx('thump'); buzz(16); for(let i=0;i<8;i++) dust(r.x+rnd(-8,8),r.y+rnd(-2,2));
          for(let i=0;i<5;i++) M.fx.push({k:'grav',x:r.x+rnd(-6,6),y:r.y,z:1,vz:rnd(20,50),vx:rnd(-30,30),vy:rnd(-10,10),g:200,life:.6,max:.6,c:'#9a9fb4'});
          if(n) track(); } }
      else if(r.ph==='land'){ r.t-=dt; if(r.t<=0){ if((r.dir>0&&r.x>W+40)||(r.dir<0&&r.x<-40)){ M.roo=null; M.smokeT=10; M.pT=0; M.pn=0; sfx('bell'); } else r.ph='hop'; } }
    }
    /* white smoke from the chapel chimney spreads over the courtyard */
    if(M.smokeT>0){ M.smokeT-=dt; M.pT-=dt; if(M.pn<16&&M.pT<=0){ M.pT=.14; M.pn++; const P=K.MAP.poly; let tx=0,ty=0; for(let i=0;i<20;i++){ tx=rnd(110,280); ty=rnd(100,195); if(inPoly(tx,ty,P)) break; }
        M.puffs.push({x:D.chimney[0],y:D.chimney[1],sx:D.chimney[0],sy:D.chimney[1],tx,ty,r:6,rmax:rnd(22,32),life:rnd(8.5,10),max:10,t:0}); }
      if(M.smokeT<=0){ M.next=rnd(12,16); } }
    for(const q of M.puffs){ q.t+=dt; q.life-=dt; const k=Math.min(1,q.t/2.2), e2=1-Math.pow(1-k,2); q.x=q.sx+(q.tx-q.sx)*e2+Math.sin(q.t*.6+q.rmax)*3; q.y=q.sy+(q.ty-q.sy)*e2; q.r=6+(q.rmax-6)*e2; }
    M.puffs=M.puffs.filter(q=>q.life>0);
    stepP(M.fx,dt); followPaths();
  },
  ambient(dt){ const M=GD(), D=K.MAP.D;
    M.chT-=dt; if(M.chT<=0){ M.chT=.3; M.fx.push({k:'chim',x:D.chimney[0]+rnd(-1,1),y:D.chimney[1],z:0,vz:rnd(5,8),vx:rnd(2,5),vy:0,r:1.5,grow:2.5,life:3,max:3,a:.25,c:'#c8ccd8'}); }
    while(M.ff.length<16) M.ff.push({x:rnd(20,370),y:rnd(60,200),ph:rnd(0,TAU),v:rnd(.5,1.2)});
    for(const f of M.ff){ f.ph+=dt*f.v; f.x+=Math.cos(f.ph*1.3)*6*dt; f.y+=Math.sin(f.ph)*4*dt; }
    M.lfT-=dt; if(M.lfT<=0){ M.lfT=rnd(.3,.8); M.fx.push({k:'leaf',x:rnd(0,W),y:rnd(60,200),z:rnd(30,60),vz:-rnd(6,10),vx:rnd(4,10),vy:rnd(-2,2),g:0,life:6,max:6,c:pick(['#3f7a3a','#7a6a3a','#5fa84a'])}); }
  },
  enemy(e,dt,d,dx,dy){
    if(held(e,dt)) return true;
    const M=GD(); if(!M.puffs.length||e.state==='enter'||e.state==='drop') return false;
    const G=K.G, p=G.p; if(!p||!p.alive) return false;
    if(smokeAt(M,p.x,p.y)>.45&&d>26){ /* lost her in the smoke: wander */
      if(!e.wand||Math.hypot(e.wand.x-e.x,e.wand.y-e.y)<4){ e.wand={x:clamp(p.x+rnd(-70,70),20,360),y:clamp(p.y+rnd(-40,40),96,200)}; }
      if(e.state==='wind'||e.state==='aim'){ e.state='chase'; e.pose='idle'; }
      walkTo(e,e.wand.x,e.wand.y,e.spd*.45,dt); e.pose='idle'; return true; }
    e.wand=null; return false;
  },
  spawn(sp){ if(sp.chapel){ light(192,86,50,[255,200,140],.9,.4); sfx('creak'); }
    if(sp.gate){ const e=spawnAt({x:sp.x+rnd(-3,3),y:sp.y,entry:{x:88,y:108}},[[100,128]]); return true; } return false; },
  kill(e,cause,st){ const M=GD(), p=K.G.p; if(M.puffs.length&&(smokeAt(M,e.x,e.y)>.35||(p&&smokeAt(M,p.x,p.y)>.35))) st.smokeKills++; },
  ground(s){ const M=GD(), r=M.roo;
    if(r&&r.ph!=='warn'){ const nx=r.ph==='hop'?r.x+r.dir*ROO_HOP:r.x, k=r.ph==='hop'?r.k:1;
      s.fillStyle=`rgba(5,8,12,${.15+.35*k})`; s.beginPath(); s.ellipse(nx,r.y,6+7*k,2.5+3*k,0,0,TAU); s.fill();
      if(r.ph==='hop'){ const cx=r.x+r.dir*ROO_HOP*r.k; s.fillStyle='rgba(5,8,12,.3)'; s.beginPath(); s.ellipse(cx,r.y,10,3,0,0,TAU); s.fill(); } } },
  scene(s,list){ const b=rooBox(); if(b) list.push([b.y,()=>s.drawImage(b.im,b.x0,b.y0,b.w,b.h)]); },
  over(s){ const M=GD(), t=K.G.time;
    drawPuffs(s,M.fx,'chim');
    for(const q of M.fx) if(q.k==='leaf'||q.k==='grav'){ s.fillStyle=q.c; s.globalAlpha=Math.min(1,q.life/q.max*3); s.fillRect(q.x,q.y-q.z,q.k==='leaf'?1.2:1,q.k==='leaf'?.6:1); } s.globalAlpha=1;
    for(const q of M.puffs){ const k=q.life/q.max, a=Math.min(1,(1-k)*4,k*3)*.62;
      for(let i=0;i<3;i++){ const ox=Math.cos(i*2.1+t*.3+q.rmax)*q.r*.35, oy=Math.sin(i*2.1+t*.25)*q.r*.18, rr=q.r*(.7+.12*i);
        const g=s.createRadialGradient(q.x+ox,q.y+oy-6,0,q.x+ox,q.y+oy-6,rr); g.addColorStop(0,`rgba(240,242,250,${a})`); g.addColorStop(.6,`rgba(225,228,240,${a*.6})`); g.addColorStop(1,'rgba(225,228,240,0)');
        s.fillStyle=g; s.beginPath(); s.ellipse(q.x+ox,q.y+oy-6,rr,rr*.7,0,0,TAU); s.fill(); } } },
  lights(dyn){ const M=GD(), D=K.MAP.D, t=K.G.time; dyn.push({x:D.fountain[0],y:D.fountain[1],r:44,c:[90,200,255],i:.3+.08*Math.sin(t*2.3)});
    if(M.puffs.length) dyn.push({x:192,y:140,r:150,c:[220,225,255],i:.18*Math.min(1,M.puffs.length/6)}); },
  emBase(e,t){ const M=GD(), D=K.MAP.D;
    /* fountain sparkle */
    for(let i=0;i<14;i++){ const a=i/14*TAU+t*.8, r=8+((i*7)%9), x=D.fountain[0]+Math.cos(a)*r*1.4, y=D.fountain[1]+Math.sin(a)*r*.6, on=Math.sin(t*6+i*2.7); if(on<.4) continue; e.globalAlpha=(on-.4)*1.3; e.fillStyle=i%3?'#bff4ff':'#ffffff'; e.fillRect(x,y,.8,.8); }
    for(let i=0;i<8;i++){ const y=D.fountain[1]-14+((t*18+i*3)%10); e.globalAlpha=.5; e.fillStyle='#d8f8ff'; e.fillRect(D.fountain[0]-1.5+(i%3),y,.6,1.2); }
    e.globalAlpha=1;
    for(const f of M.ff){ const a=Math.max(0,Math.sin(f.ph*3)); if(a<.2) continue; e.globalAlpha=a*.85; e.fillStyle='#d8ff7a'; e.fillRect(f.x,f.y,.8,.8); e.globalAlpha=a*.2; e.beginPath(); e.arc(f.x,f.y,2,0,TAU); e.fill(); }
    e.globalAlpha=1;
    D.lanterns.forEach((q,i)=>{ const sw=Math.sin(t*1.3+i)*.8; e.globalAlpha=.6+.3*Math.sin(t*3+i*1.7); e.fillStyle=i%2?'#ff9ad8':'#ffd08a'; e.fillRect(q[0]+sw-.6,q[1]-.6,1.2,1.6); }); e.globalAlpha=1;
    { const b=rooBox(); if(b) glowSprite(e,b.im,null,b.x0,b.y0,b.w,b.h,b.y,null); }
    const r=M.roo; if(r&&r.ph==='warn'){ const on=Math.floor(t*8)%2; e.save(); e.setLineDash([5,4]); e.lineDashOffset=-t*50*r.dir; e.lineWidth=1; e.strokeStyle=on?'rgba(255,90,70,.9)':'rgba(255,190,80,.45)';
      for(const o of [-8,8]){ e.beginPath(); e.moveTo(0,r.y+o); e.lineTo(W,r.y+o); e.stroke(); } e.restore(); }
    if(r&&r.ph==='hop'){ const nx=r.x+r.dir*ROO_HOP; e.strokeStyle=`rgba(255,80,70,${.4+.5*r.k})`; e.lineWidth=.8; e.beginPath(); e.ellipse(nx,r.y,13*(1.3-r.k*.3),6*(1.3-r.k*.3),0,0,TAU); e.stroke(); } }
};

/* =====================================================================
   BORDER TUNNEL: the work lights die and the screen goes to night vision. They can't see you,
   you see them white-hot.
   ===================================================================== */
function tunnel(){ return {ph:'lit', t:rnd(11,14), nv:0, fx:[], dT:0, flick:0, guess:null}; }
const TN=()=>S('tunnel',tunnel);
NR.stageMods.tunnel={
  update(dt){
    const M=TN(), G=K.G;
    M.t-=dt;
    if(M.ph==='lit'){ if(M.t<=0&&playing()){ M.ph='flick'; M.t=1.6; sfx('buzz'); } }
    else if(M.ph==='flick'){ if(Math.random()<dt*6) sfx('buzz'); if(M.t<=0){ M.ph='dark'; M.t=8; sfx('powerdown'); sfx('nv'); G.st.nvRuns++; for(const e of G.enemies) e.wand=null; } }
    else if(M.ph==='dark'){ if(M.t<=0){ M.ph='back'; M.t=.5; sfx('powerup'); } }
    else if(M.ph==='back'){ if(M.t<=0){ M.ph='lit'; M.t=rnd(13,17); } }
    const want=M.ph==='dark'?1:0; M.nv+=(want-M.nv)*Math.min(1,dt*(want?8:5));
    stepP(M.fx,dt);
  },
  ambient(dt){ const M=TN(); M.dT-=dt; if(M.dT<=0){ M.dT=rnd(.15,.5); M.fx.push({k:'dust',x:rnd(110,360),y:rnd(90,200),z:rnd(70,110),vz:-rnd(20,40),vx:rnd(-3,3),vy:0,life:3,max:3,c:'#8a6a4a',s:.7}); } },
  enemy(e,dt,d,dx,dy){
    if(held(e,dt)) return true;
    const M=TN(); if(M.ph!=='dark'||e.state==='enter'||e.state==='drop'||(e.z||0)>2) return false;
    if(d<24&&e.type!=='shooter') return false;     /* close enough to hear her */
    const p=K.G.p; if(!e.wand||Math.hypot(e.wand.x-e.x,e.wand.y-e.y)<4) e.wand={x:clamp((p?p.x:192)+rnd(-80,80),110,350),y:clamp((p?p.y:140)+rnd(-40,40),96,200)};
    if(e.state==='aim'||e.state==='wind'){ e.state='chase'; e.pose='idle'; }
    walkTo(e,e.wand.x,e.wand.y,e.spd*.5,dt); e.pose='idle'; return true;
  },
  frame(e,fr){ const M=TN(); if(M.nv>.5&&!e.dead){ fr.glow=thermal(fr.img); } },
  spawn(sp){ if(sp.ladder){ const D=K.MAP.D; spawnEnemy({x:D.ladder[0]+rnd(-2,2),y:D.ladder[1]+2,z:48,vz:-5,src:'ladder'}); sfx('clack'); return true; } return false; },
  kill(e,cause,st){ if(TN().ph==='dark') st.nvKills++; if(e.src==='ladder') st.ladderKills++; },
  amb(R){ const M=TN(); if(M.ph==='flick'){ R.staticMul=Math.random()<.4?.25:1; }
    if(M.nv>.01){ const k=M.nv, l=(a,b)=>Math.round(a+(b-a)*k); R.amb=`rgb(${l(150,110)},${l(150,120)},${l(200,110)})`; R.staticMul=Math.min(R.staticMul,1-k*.8); } },
  over(s){ drawDots(s,TN().fx,'dust'); },
  lights(dyn){ const M=TN(), D=K.MAP.D;
    if(M.nv>.5&&heroOn()){ const p=K.G.p; dyn.push({x:p.x,y:p.y-4,r:60,c:[200,255,200],i:.35}); }
    if(M.ph==='flick'&&Math.random()<.5) return;
    if(M.ph==='lit'||M.ph==='flick'||M.ph==='back') D.bulbs.forEach((q,i)=>dyn.push({x:q[0],y:q[1]+30,r:34,c:[255,190,110],i:.25+.04*Math.sin(K.G.time*3+i)})); },
  emBase(e,t){ const M=TN(), D=K.MAP.D;
    if(M.ph==='dark'||(M.ph==='flick'&&Math.floor(t*14)%3===0)){ for(const q of D.bulbs) cutRect(e,[q[0]-5,q[1]-6,q[0]+5,q[1]+6],.95); }
    else D.bulbs.forEach((q,i)=>{ const sw=Math.sin(t*1.1+i*.8)*.6; e.globalAlpha=.5; e.fillStyle='#ffe2a8'; e.fillRect(q[0]-1+sw,q[1]-1,2,2.5); }); e.globalAlpha=1;
    /* moonlight down the ladder shaft */
    const L=D.shaft, g=e.createLinearGradient(0,L[1],0,L[3]); g.addColorStop(0,'rgba(200,220,255,.22)'); g.addColorStop(1,'rgba(200,220,255,0)'); e.fillStyle=g; e.fillRect(L[0],L[1],L[2]-L[0],L[3]-L[1]);
    D.screens.forEach((q,i)=>{ if(Math.sin(t*7+i*3)>.85) cutRect(e,[q[0]-4,q[1]-3,q[0]+4,q[1]+3],.8); }); },
  post(d,t){ const M=TN(), k=M.nv; if(k<.02) return; const cw=d.canvas.width, ch=d.canvas.height;
    d.globalAlpha=k; d.globalCompositeOperation='multiply'; d.fillStyle='#4cff60'; d.fillRect(0,0,cw,ch); d.globalCompositeOperation='screen';
    /* white-hot bodies */
    if(worldOn(d)){ const G=K.G; const who=G.enemies.filter(en=>!en.dead); if(heroOn()) who.push(G.p);
      d.globalAlpha=.9*k; for(const en of who){ const fr=K.frameFor(en); K.entImg(d,Object.assign({},en,{y:en.y-(en.z||0),z:0}),fr,thermal(fr.img)); }
      d.setTransform(1,0,0,1,0,0); }
    /* grain, scanlines, goggles */
    const N=noiseCanvas(), ox=Math.random()*cw*.5, oy=Math.random()*ch*.5; d.globalAlpha=.16*k; d.drawImage(N,-ox,-oy,cw*1.6,ch*1.6);
    d.globalCompositeOperation='source-over';
    const g=d.createRadialGradient(cw/2,ch/2,ch*.32,cw/2,ch/2,cw*.6); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,`rgba(0,6,0,${.85*k})`); d.globalAlpha=1; d.fillStyle=g; d.fillRect(0,0,cw,ch);
    d.globalCompositeOperation='source-over'; d.globalAlpha=1; }
};

/* =====================================================================
   WARD C: the hurricane cuts the power, every cell door swings open at once and the inmates pour out.
   Only the lighthouse beam sweeping through the windows lights the ward, and it blinds whoever it crosses.
   ===================================================================== */
function ward(){ return {ph:'idle', t:rnd(10,13), door:0, spawned:0, n:0, fx:[], rip:[], ripT:0, flash:0, beamA:2.6, lamp:1}; }
const WD=()=>S('ward',ward);
function beamDir(M,t){ return 2.75+.62*Math.sin(t*1.25); }
NR.stageMods.ward={
  update(dt){
    const M=WD(), G=K.G, D=K.MAP.D;
    M.t-=dt; M.flash=Math.max(0,M.flash-dt);
    if(M.ph==='idle'){ if(M.t<=0&&playing()){ M.ph='storm'; M.t=1.4; sfx('thunder'); G.flash=Math.max(G.flash,.5); M.flash=.3; } }
    else if(M.ph==='storm'){ if(Math.random()<dt*14){ const f=D.fuse; sparks(rnd(f[0],f[2]),rnd(f[1],f[3]),4,[255,230,150]); } M.lamp=Math.random()<.5?0:1;
      if(M.t<=0){ M.ph='out'; M.t=9; M.spawned=0; M.n=Math.min(6,2+Math.floor(G.kills/10)); sfx('powerdown'); sfx('creak'); setTimeout(()=>sfx('slam'),250); G.shake=Math.max(G.shake,3); M.lamp=0; } }
    else if(M.ph==='out'){
      M.door=Math.min(1,M.door+dt*3);
      const el=9-M.t; if(M.door>=1&&M.spawned<M.n&&el>.4+M.spawned*.35&&G.p&&G.p.alive){ const dr=D.doors[M.spawned%D.doors.length], x=(dr[0]+dr[2])/2;
        const e=spawnAt({x:x+rnd(-3,3),y:dr[3]-1,entry:{x:x+rnd(-6,6),y:dr[3]+14},src:'cell'}); if(e){ e.state='enter'; if(Math.random()<.4) K.taunt(e,'enter'); } M.spawned++; dust(x,dr[3]+1); }
      if(Math.random()<dt*.35){ M.flash=.18; G.flash=Math.max(G.flash,.25); sfx('thunder'); }
      /* the lighthouse beam blinds whoever it crosses */
      const a=beamDir(M,G.time), O=D.beam;
      for(const e of G.enemies){ if(e.dead||(e.blT||0)>0){ if(e.blT>0) e.blT-=dt; continue; } const dx=e.x-O[0], dy=e.y-O[1], ea=Math.atan2(dy,dx); if(angDiff(ea,a)<.11&&Math.hypot(dx,dy)<340){ e.frz=.7; e.blT=1.6; e.blind=1; } }
      if(M.t<=0){ M.ph='restore'; M.t=1; sfx('powerup'); M.lamp=1; } }
    else if(M.ph==='restore'){ if(M.t<.5&&M.door>0){ M.door=Math.max(0,M.door-dt*3); if(M.door===0) sfx('slam'); } if(M.t<=0){ M.ph='idle'; M.t=rnd(15,19); M.door=0; } }
    followPaths(); stepP(M.fx,dt);
  },
  ambient(dt){ const M=WD(), P=K.MAP.poly;
    M.ripT-=dt; if(M.ripT<=0){ M.ripT=rnd(.08,.2); const x=rnd(20,350), y=rnd(76,205); if(inPoly(x,y,P)) M.rip.push({x,y,t:0}); }
    for(const r of M.rip) r.t+=dt; M.rip=M.rip.filter(r=>r.t<.7); },
  enemy(e,dt){ if(held(e,dt)) return true; e.blind=0; return false; },
  kill(e,cause,st){ const M=WD(); if(M.ph==='out') st.darkKills++; if(e.src==='cell') st.cellKills++; if(e.blind||e.frz>0) st.blindKills++; },
  amb(R){ const M=WD();
    if(M.ph==='storm'){ R.staticMul=Math.random()<.5?.3:1; }
    if(M.ph==='out'||(M.ph==='restore'&&M.t>.6)){ R.amb='rgb(44,52,82)'; R.staticMul=.12; } },
  ground(s){ const M=WD(), D=K.MAP.D;
    if(M.door>0) for(const r of D.doors) swingDoor(s,r,M.door,'#040509');
    s.lineWidth=.4; for(const r of M.rip){ const k=r.t/.7; s.strokeStyle=`rgba(190,225,255,${.5*(1-k)})`; s.beginPath(); s.ellipse(r.x,r.y,.6+k*4,.3+k*1.5,0,0,TAU); s.stroke(); } },
  lights(dyn){ const M=WD(), D=K.MAP.D, t=K.G.time;
    dyn.push({x:D.lamp[0],y:D.lamp[1]+6,r:40,c:[255,200,120],i:M.lamp?.6:0});
    if(M.ph==='out'||M.ph==='restore'){ const a=beamDir(M,t), O=D.beam; for(const r of [50,100,150,200,260]) dyn.push({x:O[0]+Math.cos(a)*r,y:O[1]+Math.sin(a)*r*.75,r:26+r*.12,c:[255,250,215],i:.75});
      if(M.flash>0) dyn.push({x:192,y:120,r:300,c:[200,220,255],i:M.flash*3}); } },
  emBase(e,t){ const M=WD(), D=K.MAP.D;
    /* rain blowing in through the windows */
    const Wn=D.rain; e.save(); poly(e,Wn); e.clip(); e.strokeStyle='#bfe0ff'; e.lineWidth=.5; e.globalAlpha=.35; e.beginPath();
    for(let i=0;i<70;i++){ const ph=(t*1.6+i*.137)%1, x=330+((i*53.7)%70)-ph*120, y=-10+ph*240+((i*31)%40); e.moveTo(x,y); e.lineTo(x-4,y+6); } e.stroke(); e.restore(); e.globalAlpha=1;
    /* the lighthouse turns far out at sea */
    const L=D.lighthouse, on=Math.max(0,Math.sin(t*2.2)); e.globalAlpha=.3+.7*on; e.fillStyle='#fff6d0'; e.fillRect(L[0]-.8,L[1]-.8,1.6,1.6); e.globalAlpha=.25*on; e.beginPath(); e.arc(L[0],L[1],4,0,TAU); e.fill(); e.globalAlpha=1;
    for(let i=0;i<10;i++){ const hh=hash(i*41+Math.floor(t*2)), x=D.sea[0]+(hh%1000)/1000*(D.sea[2]-D.sea[0]), y=D.sea[1]+((hh>>10)%100)/100*(D.sea[3]-D.sea[1]); e.globalAlpha=.5; e.fillStyle='#e8f4ff'; e.fillRect(x,y,2,.6); } e.globalAlpha=1;
    if(!M.lamp) cutRect(e,[D.lamp[0]-6,D.lamp[1]-7,D.lamp[0]+6,D.lamp[1]+5],.95);
    if(M.ph==='out'){ for(const r of D.leds) cutRect(e,r,.9); }
    if(M.ph==='out'||M.ph==='restore'){ const a=beamDir(M,t), O=D.beam, w=.11, Lb=360;
      const g=e.createRadialGradient(O[0],O[1],10,O[0],O[1],Lb); g.addColorStop(0,'rgba(255,250,215,.42)'); g.addColorStop(1,'rgba(255,250,215,0)');
      e.fillStyle=g; e.beginPath(); e.moveTo(O[0],O[1]); e.lineTo(O[0]+Math.cos(a-w)*Lb,O[1]+Math.sin(a-w)*Lb*.75); e.lineTo(O[0]+Math.cos(a+w)*Lb,O[1]+Math.sin(a+w)*Lb*.75); e.closePath(); e.fill(); } },
  emissive(e,t){ for(const en of K.G.enemies) if(en.blind&&en.frz>0&&!en.dead){ e.fillStyle='#fff8c0'; e.globalAlpha=.8; const y=en.y-(en.z||0)-24; e.fillRect(en.x-3+Math.sin(t*12)*2,y,1,1); e.fillRect(en.x+2+Math.cos(t*12)*2,y-1,1,1); } e.globalAlpha=1; }
};

/* =====================================================================
   NIGHT GARAGE: a getaway car drifts a lap through the garage. Its headlights blind whoever they hit,
   and it runs over whatever is in its way. The elevator brings more of them down.
   ===================================================================== */
function catmull(P,n){ const out=[]; for(let i=0;i<P.length-1;i++){ const p0=P[Math.max(0,i-1)], p1=P[i], p2=P[i+1], p3=P[Math.min(P.length-1,i+2)];
  for(let j=0;j<n;j++){ const t=j/n, t2=t*t, t3=t2*t; out.push([.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
    .5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]); } }
  out.push(P[P.length-1]); const L=[0]; for(let i=1;i<out.length;i++) L.push(L[i-1]+Math.hypot(out[i][0]-out[i-1][0],out[i][1]-out[i-1][1])); return {pts:out,len:L,total:L[L.length-1]}; }
function along(C,s){ const L=C.len; let lo=0, hi=L.length-1; s=clamp(s,0,C.total); while(hi-lo>1){ const m=(lo+hi)>>1; if(L[m]<=s) lo=m; else hi=m; }
  const a=C.pts[lo], b=C.pts[hi], k=(s-L[lo])/((L[hi]-L[lo])||1); return {x:a[0]+(b[0]-a[0])*k, y:a[1]+(b[1]-a[1])*k, h:Math.atan2(b[1]-a[1],b[0]-a[0])}; }
function garage(){ return {car:null, next:rnd(7,9), el:{age:9,dur:0}, elQ:0, fx:[], tube:-1, tubeT:rnd(2,5)}; }
const GR=()=>S('garage',garage);
function elevK2(el){ const a=el.age; if(a>=el.dur) return 0; return a<.3?0:a<.7?(a-.3)/.4:a<2.2?1:Math.max(0,1-(a-2.2)/.4); }
NR.stageMods.garage={
  update(dt){
    const M=GR(), G=K.G, D=K.MAP.D;
    if(!M.C) M.C=catmull(D.route,10);
    if(!M.car){ M.next-=dt; if(M.next<=0&&playing()){ M.car={ph:'warn',t:1.6,s:0,n:0,last:null,smk:0}; sfx('screech'); } }
    const c=M.car;
    if(c){
      if(c.ph==='warn'){ c.t-=dt; if(c.t<=0){ c.ph='run'; const q=along(M.C,0); c.x=q.x; c.y=q.y; c.h=q.h; sfx('engine'); sfx('whoosh'); } }
      else {
        const q0=along(M.C,c.s), v=q0.h, q1=along(M.C,c.s+6), curv=Math.abs(angDiff(q1.h,v));
        const sp=curv>.08?165:235; c.s+=sp*dt; const q=along(M.C,c.s); c.x=q.x; c.y=q.y; c.h=q.h; c.drift=curv;
        G.shake=Math.max(G.shake,1.5);
        /* run over */
        for(const e of G.enemies){ if(e.dead||(e.z||0)>8) continue; const dx=(e.x-q.x)/24, dy=(e.y-q.y)/9; if(dx*dx+dy*dy<1){ kill(e,q.h,'getaway'); c.n++; G.st.carRunMax=Math.max(G.st.carRunMax,c.n); track(); } }
        const p=G.p; if(p&&p.alive&&p.inv<=0&&G.state==='play'){ const dx=(p.x-q.x)/22, dy=(p.y-q.y)/8; if(dx*dx+dy*dy<1) killPlayer(q.h); }
        /* headlights blind */
        const fx=q.x+Math.cos(q.h)*24, fy=q.y+Math.sin(q.h)*9;
        for(const e of G.enemies){ if(e.dead||e.frz>0) continue; const dx=e.x-fx, dy=e.y-fy, d=Math.hypot(dx,dy); if(d<95&&d>4&&angDiff(Math.atan2(dy,dx),q.h)<.34){ e.frz=1.2; e.blind=1; } }
        /* tyre marks and drift smoke */
        if(!c.last||Math.hypot(q.x-c.last[0],q.y-c.last[1])>3){ c.last=[q.x,q.y]; const d=R.dc, nx=-Math.sin(q.h), ny=Math.cos(q.h);
          d.fillStyle=`rgba(8,8,12,${curv>.08?.22:.08})`; for(const o of [-6,6]) d.fillRect(q.x-Math.cos(q.h)*18+nx*o-1,q.y-Math.sin(q.h)*7+ny*o*.5,2,1); }
        if(curv>.06&&Math.random()<dt*40) M.fx.push({k:'smk',x:q.x-Math.cos(q.h)*20+rnd(-4,4),y:q.y+rnd(-2,3),z:0,vz:rnd(4,10),vx:rnd(-8,8),vy:rnd(-3,3),r:2.5,grow:7,life:1.4,max:1.4,a:.4,c:'#c4c8d8'});
        if(c.s>=M.C.total){ M.car=null; M.next=rnd(12,16); } } }
    const el=M.el; el.age+=dt;
    if(M.elQ>0){ M.elQ-=dt; if(M.elQ<=0&&G.p&&G.p.alive){ const e=spawnAt({x:D.elev.x+rnd(-2,2),y:D.elev.y,entry:{x:D.elev.x+rnd(-8,8),y:D.elev.y+18},src:'lift'}); if(e) e.state='enter'; } }
    stepP(M.fx,dt); followPaths();
  },
  ambient(dt){ const M=GR(); M.tubeT-=dt; if(M.tubeT<=0){ M.tubeT=rnd(2,6); M.tube=(Math.random()*4)|0; M.tubeD=rnd(.2,.6); } if(M.tubeD>0) M.tubeD-=dt; else M.tube=-1; },
  enemy(e,dt){ if(held(e,dt)) return true; e.blind=0; return false; },
  spawn(sp){ if(sp.elev){ const M=GR(); if(M.el.age<M.el.dur) return true; M.el={age:0,dur:2.6}; M.elQ=.75; sfx('ding'); return true; } return false; },
  kill(e,cause,st){ if(e.blind||e.frz>0) st.blindKills++; if(e.src==='lift') st.liftKills++; },
  ground(s){ const M=GR(), D=K.MAP.D, c=M.car;
    const k=elevK2(M.el); if(M.el.age<M.el.dur) slideDoors(s,D.elev.r,k,'#1a1c26','rgba(255,225,180,.55)');
    if(c&&c.ph==='run'){ s.save(); s.translate(c.x,c.y); s.rotate(c.h); s.fillStyle='rgba(2,3,8,.45)'; s.beginPath(); s.ellipse(0,0,27,10,0,0,TAU); s.fill(); s.restore(); } },
  scene(s,list){ const M=GR(), c=M.car, sp=K.MAP.spr; if(!c||c.ph!=='run') return;
    if(!M.flip) M.flip=NR.flip(sp.car); const left=Math.cos(c.h)<0, img=left?sp.car:M.flip, w=64, h=37;
    const base=left?Math.PI:0; let rot=Math.atan2(Math.sin(c.h-base),Math.cos(c.h-base))*.55; rot=clamp(rot,-.45,.45);
    list.push([c.y+6,()=>{ s.save(); s.translate(Math.round(c.x*2)/2,c.y-8); s.rotate(rot); s.drawImage(img,-w/2,-h/2-2,w,h); s.restore(); }]); },
  over(s){ drawPuffs(s,GR().fx,'smk'); },
  lights(dyn){ const M=GR(), D=K.MAP.D, c=M.car, t=K.G.time;
    if(c&&c.ph==='warn'){ const k=1-c.t/1.6; dyn.push({x:D.route[0][0]-40,y:D.route[0][1],r:60+80*k,c:[255,245,220],i:.4+.6*k}); }
    if(c&&c.ph==='run'){ const fx=c.x+Math.cos(c.h)*40, fy=c.y+Math.sin(c.h)*16; dyn.push({x:fx,y:fy,r:70,c:[255,245,215],i:1},{x:c.x+Math.cos(c.h)*80,y:c.y+Math.sin(c.h)*30,r:60,c:[255,245,215],i:.7},{x:c.x-Math.cos(c.h)*24,y:c.y,r:30,c:[255,40,40],i:.6}); }
    D.tubes.forEach((r,i)=>{ if(i!==M.tube||Math.floor(t*25)%2) dyn.push({x:(r[0]+r[2])/2,y:r[3]+40,r:70,c:[200,220,255],i:.18}); }); },
  emBase(e,t){ const M=GR(), D=K.MAP.D, c=M.car;
    if(M.tube>=0&&Math.floor(t*25)%2) cutRect(e,D.tubes[M.tube],.9);
    D.city.forEach((q,i)=>{ if(Math.sin(t*(.7+i%4*.3)+i*2.3)>.2){ e.globalAlpha=.8; e.fillStyle=i%3?'#ffd9a0':'#a0e8ff'; e.fillRect(q[0],q[1],.8,.8); } }); e.globalAlpha=1;
    if(c&&c.ph==='warn'&&M.C){ const on=Math.floor(t*8)%2; e.save(); e.setLineDash([5,4]); e.lineDashOffset=-t*50; e.lineWidth=1; e.strokeStyle=on?'rgba(255,70,60,.9)':'rgba(255,170,60,.45)';
      for(const o of [-9,9]){ e.beginPath(); M.C.pts.forEach((p,i)=>{ const q=M.C.pts[Math.min(i+1,M.C.pts.length-1)], h=Math.atan2(q[1]-p[1],q[0]-p[0]), x=p[0]-Math.sin(h)*o, y=p[1]+Math.cos(h)*o*.6; i?e.lineTo(x,y):e.moveTo(x,y); }); e.stroke(); }
      e.restore(); }
    if(c&&c.ph==='run'){ const sp=K.MAP.spr, left=Math.cos(c.h)<0; glowSprite(e,left?sp.car:(M.flip||sp.car),null,c.x-32,c.y-29,64,37,c.y+6,null);
      const fx=c.x+Math.cos(c.h)*26, fy=c.y-6+Math.sin(c.h)*9, Lb=110, w=.3, g=e.createRadialGradient(fx,fy,4,fx,fy,Lb); g.addColorStop(0,'rgba(255,248,220,.55)'); g.addColorStop(1,'rgba(255,248,220,0)');
      e.fillStyle=g; e.beginPath(); e.moveTo(fx,fy); e.lineTo(fx+Math.cos(c.h-w)*Lb,fy+Math.sin(c.h-w)*Lb*.5+6); e.lineTo(fx+Math.cos(c.h+w)*Lb,fy+Math.sin(c.h+w)*Lb*.5+6); e.closePath(); e.fill();
      e.fillStyle='#ffffff'; e.globalAlpha=.9; e.fillRect(fx-1,fy-1,2,2); e.globalAlpha=1;
      e.fillStyle='#ff3030'; e.globalAlpha=.8; e.fillRect(c.x-Math.cos(c.h)*28-1,c.y-10,2,1.4); e.globalAlpha=1; } },
  emissive(e,t){ drawBlind(e,t); }
};
function drawBlind(e,t){ for(const en of K.G.enemies) if(en.blind&&en.frz>0&&!en.dead){ e.fillStyle='#fff8c0'; e.globalAlpha=.85; const y=en.y-(en.z||0)-25; for(let i=0;i<3;i++){ const a=t*7+i*TAU/3; e.fillRect(en.x+Math.cos(a)*4-.5,y+Math.sin(a)*1.5,1,1); } } e.globalAlpha=1; }

/* =====================================================================
   TEMPLE STEPS: an eclipse darkens everything but the torches. Carved stone balls roll down the
   pyramid stairs and across the plaza; lure them into the lanes.
   ===================================================================== */
function temple(){ return {ph:'day', t:rnd(14,18), ec:0, balls:[], next:rnd(5,7), fx:[], ff:[], ring:0, rip:[], ripT:0, wfT:0}; }
const TP=()=>S('temple',temple);
function newBall(M){ const D=K.MAP.D, a=D.stairTop, b=D.stairFoot, tx=rnd(D.lane[0],D.lane[1]), ty=232;
  const LA=Math.hypot(b[0]-a[0],b[1]-a[1]), LB=Math.hypot(tx-b[0],ty-b[1]); M.balls.push({ph:'warn',t:1.3,s:0,LA,LB,tx,ty,x:a[0],y:a[1],z:0,rot:0,n:0}); }
NR.stageMods.temple={
  update(dt){
    const M=TP(), G=K.G, D=K.MAP.D;
    M.t-=dt;
    if(M.ph==='day'){ if(M.t<=0&&playing()){ M.ph='dim'; M.t=5; sfx('rumble'); } }
    else if(M.ph==='dim'){ M.ec=1-M.t/5; if(M.t<=0){ M.ph='total'; M.t=8; M.ec=1; M.ring=.6; sfx('bell'); sfx('powerdown'); } }
    else if(M.ph==='total'){ if(M.t<=0){ M.ph='back'; M.t=4; } }
    else if(M.ph==='back'){ M.ec=M.t/4; if(M.t<=0){ M.ph='day'; M.t=rnd(16,20); M.ec=0; } }
    M.ring=Math.max(0,M.ring-dt);
    M.next-=dt; if(M.next<=0&&playing()){ newBall(M); if(M.ph==='total'&&Math.random()<.6) newBall(M); M.next=M.ph==='total'?rnd(3,4.5):rnd(6,9); sfx('rumble'); }
    for(const b of M.balls){
      if(b.ph==='warn'){ b.t-=dt; if(b.t<=0){ b.ph='roll'; sfx('crumble'); } continue; }
      const sp=b.s<b.LA?125:175; b.s+=sp*dt; b.rot+=sp*dt/10;
      if(b.s<b.LA){ const k=b.s/b.LA, a=D.stairTop, f=D.stairFoot; b.x=a[0]+(f[0]-a[0])*k; b.y=a[1]+(f[1]-a[1])*k; b.z=Math.abs(Math.sin(b.s/5))*3; if(Math.random()<dt*8) sfx('clack'); }
      else { const k=Math.min(1,(b.s-b.LA)/b.LB), f=D.stairFoot; b.x=f[0]+(b.tx-f[0])*k; b.y=f[1]+(b.ty-f[1])*k; b.z=0; if(!b.landed){ b.landed=1; G.shake=Math.max(G.shake,3); sfx('thud'); for(let i=0;i<8;i++) dust(b.x+rnd(-6,6),b.y); }
        G.shake=Math.max(G.shake,1.2);
        const a=Math.atan2(b.ty-f[1],b.tx-f[0]);
        for(const e of G.enemies){ if(e.dead||(e.z||0)>8) continue; const dx=(e.x-b.x)/11, dy=(e.y-b.y)/6.5; if(dx*dx+dy*dy<1){ kill(e,a,'stone'); b.n++; G.st.stoneMax=Math.max(G.st.stoneMax,b.n); track(); } }
        const p=G.p; if(p&&p.alive&&p.inv<=0&&G.state==='play'){ const dx=(p.x-b.x)/10, dy=(p.y-b.y)/6; if(dx*dx+dy*dy<1) killPlayer(a); }
        if(Math.random()<dt*20) dust(b.x+rnd(-5,5),b.y+2);
        if(k>=1) b.done=1; } }
    M.balls=M.balls.filter(b=>!b.done);
    stepP(M.fx,dt); followPaths();
  },
  ambient(dt){ const M=TP(), D=K.MAP.D;
    while(M.ff.length<14) M.ff.push({x:rnd(0,W),y:rnd(40,210),ph:rnd(0,TAU),v:rnd(.4,1.1)});
    for(const f of M.ff){ f.ph+=dt*f.v; f.x+=Math.cos(f.ph*1.2)*5*dt; f.y+=Math.sin(f.ph)*4*dt; }
    M.wfT-=dt; if(M.wfT<=0){ M.wfT=.12; const P=D.foam; M.fx.push({k:'foam',x:rnd(P[0],P[2]),y:P[1]+rnd(-2,2),z:0,vz:rnd(6,14),vx:rnd(-6,6),vy:rnd(0,4),r:2,grow:4,life:1.2,max:1.2,a:.35,c:'#d8f0ff'}); }
    M.ripT-=dt; if(M.ripT<=0){ M.ripT=.25; const P=D.pool; M.rip.push({x:rnd(P[0],P[2]),y:rnd(P[1],P[3]),t:0}); } for(const r of M.rip) r.t+=dt; M.rip=M.rip.filter(r=>r.t<1);
    const fl=D.flames; if(Math.random()<dt*10){ const f=pick(fl); M.fx.push({k:'emb',x:f[0]+rnd(-1.5,1.5),y:f[1]-4,z:0,vz:rnd(10,22),vx:rnd(-3,4),vy:0,life:rnd(.8,1.4),max:1.4,c:pick(['#ffb347','#ff7a2a','#ffd27a'])}); } },
  enemy(e,dt){ return held(e,dt); },
  spawn(sp){ if(sp.stairs){ const D=K.MAP.D, a=D.stairTop; spawnAt({x:a[0]+8,y:a[1]+10,entry:{x:a[0]+22,y:a[1]+40},src:'stairs'},[[D.stairFoot[0],D.stairFoot[1]+6]]); return true; } return false; },
  kill(e,cause,st){ if(TP().ph==='total') st.darkKills++; },
  amb(R){ const M=TP(), k=M.ec; if(k>0){ const l=(a,b)=>Math.round(a+(b-a)*k); R.amb=`rgb(${l(150,18)},${l(150,22)},${l(200,40)})`; R.staticMul=1-k*.75; } },
  ground(s){ const M=TP();
    s.lineWidth=.5; for(const r of M.rip){ s.strokeStyle=`rgba(190,235,255,${.4*(1-r.t)})`; s.beginPath(); s.ellipse(r.x,r.y,1+r.t*6,.4+r.t*2,0,0,TAU); s.stroke(); }
    for(const b of M.balls) if(b.ph==='roll'){ s.fillStyle='rgba(3,6,6,.45)'; s.beginPath(); s.ellipse(b.x,b.y,9,3.2,0,0,TAU); s.fill(); } },
  scene(s,list){ const M=TP(), sp=K.MAP.spr; for(const b of M.balls) if(b.ph==='roll') list.push([b.y,()=>{ s.save(); s.translate(b.x,b.y-b.z-9); s.rotate(b.rot); s.drawImage(sp.ball,-10,-10,20,20); s.restore(); }]); },
  over(s){ const M=TP(); drawPuffs(s,M.fx,'foam'); },
  lights(dyn){ const M=TP(), D=K.MAP.D, t=K.G.time;
    D.flames.forEach((f,i)=>dyn.push({x:f[0],y:f[1]+2,r:30+M.ec*14,c:[255,150,60],i:.3+M.ec*.35+.12*(Math.sin(t*9+i*2)*.5+Math.sin(t*13.3+i)*.5)}));
    D.pillars.forEach(r=>dyn.push({x:(r[0]+r[2])/2,y:r[3],r:26,c:[200,120,255],i:.15+M.ec*.3}));
    for(const b of M.balls) if(b.ph==='roll') dyn.push({x:b.x,y:b.y-6,r:24,c:[90,255,220],i:.35});
    if(M.ring>0) dyn.push({x:D.sun[0],y:D.sun[1],r:90,c:[255,255,255],i:M.ring*1.6}); },
  emBase(e,t){ const M=TP(), D=K.MAP.D, sp=K.MAP.spr, Sx=D.sun[0], Sy=D.sun[1], k=M.ec;
    /* the corona swells as the eclipse deepens */
    e.globalAlpha=.15+.4*k; e.strokeStyle='#fff6e0'; e.lineWidth=.6+.6*k; e.beginPath(); e.arc(Sx,Sy,D.sun[2]+.3,0,TAU); e.stroke();
    for(let i=0;i<16;i++){ const a=i/16*TAU+t*.05, r1=D.sun[2]+.8, r2=r1+(1+2.5*k)*(.6+.4*Math.sin(t*2+i*1.7)); e.globalAlpha=(.08+.3*k); e.beginPath(); e.moveTo(Sx+Math.cos(a)*r1,Sy+Math.sin(a)*r1); e.lineTo(Sx+Math.cos(a)*r2,Sy+Math.sin(a)*r2); e.stroke(); }
    if(M.ring>0){ e.globalAlpha=M.ring/.6; e.fillStyle='#ffffff'; e.beginPath(); e.arc(Sx+D.sun[2]*.7,Sy-D.sun[2]*.7,2.5,0,TAU); e.fill(); }
    e.globalAlpha=1;
    for(let i=0;i<30;i++){ const hh=hash(i*53+7), x=150+(hh%1000)/1000*230, y=((hh>>10)%100)/100*38, a=Math.max(0,Math.sin(t*(.6+(hh>>17)%5*.25)+i)); if(a<.3) continue; e.globalAlpha=a*(.25+.75*k); e.fillStyle='#e8f0ff'; e.fillRect(x,y,.7,.7); } e.globalAlpha=1;
    /* waterfall */
    const WF=D.falls; e.save(); poly(e,WF); e.clip(); e.strokeStyle='#d8f4ff'; e.lineWidth=.6; for(let i=0;i<22;i++){ const x=WF[0][0]+((i*7.3)%30), y=((t*90+i*23)%80)+WF[0][1]-10; e.globalAlpha=.35; e.beginPath(); e.moveTo(x,y); e.lineTo(x+1.5,y+7); e.stroke(); } e.restore(); e.globalAlpha=1;
    D.flames.forEach((f,i)=>flame(e,f[0],f[1],1.05,t,i*1.7,FL.fire));
    /* the glyphs on the pillars light up, row by row, brighter in the eclipse */
    D.pillars.forEach((r,i)=>{ const rows=Math.floor((r[3]-r[1])/5); for(let j=0;j<rows;j++){ const a=Math.sin(t*2.2-j*.7+i*1.3); if(a<.2) continue; e.globalAlpha=(.25+.55*k)*a; e.fillStyle=i%2?'#ff9ae4':'#8affea';
      const y=r[1]+2+j*5, w=r[2]-r[0]; e.fillRect(r[0]+w*.25,y,w*.2,1); e.fillRect(r[0]+w*.55,y+1.5,w*.2,1); } }); e.globalAlpha=1;
    for(const f of M.ff){ const a=Math.max(0,Math.sin(f.ph*3)); if(a<.2) continue; e.globalAlpha=a*.8; e.fillStyle='#d8ff7a'; e.fillRect(f.x,f.y,.8,.8); } e.globalAlpha=1;
    for(const b of M.balls){
      if(b.ph==='warn'){ const f=D.stairFoot, on=Math.floor(t*8)%2; e.save(); e.setLineDash([4,3]); e.lineDashOffset=-t*40; e.lineWidth=1; e.strokeStyle=on?'rgba(90,255,220,.95)':'rgba(255,120,200,.5)';
        const a=Math.atan2(b.ty-f[1],b.tx-f[0]), nx=-Math.sin(a), ny=Math.cos(a); for(const o of [-9,9]){ e.beginPath(); e.moveTo(f[0]+nx*o,f[1]+ny*o); e.lineTo(b.tx+nx*o,b.ty+ny*o); e.stroke(); }
        e.beginPath(); e.moveTo(D.stairTop[0],D.stairTop[1]); e.lineTo(f[0],f[1]); e.stroke(); e.restore(); }
      else { e.save(); e.translate(b.x,b.y-b.z-9); e.rotate(b.rot); e.globalAlpha=.85; e.drawImage(sp.ballG,-10,-10,20,20); e.restore(); e.globalAlpha=1; } } },
  emissive(e){ drawDots(e,TP().fx,'emb'); }
};

/* =====================================================================
   DESERT MOTEL: a coin flips over the lot. Heads, they slow down. Tails, the stranger walks in:
   nothing touches him for five seconds, then one cut does.
   ===================================================================== */
function motel(){ return {coin:null, next:rnd(7,9), slow:0, tw:[], twT:rnd(3,6), flick:[0,0], fT:[rnd(2,5),rnd(3,6)], doors:[0,0], dT:[0,0], label:null}; }
const MO=()=>S('motel',motel);
function strangerAlive(){ return K.G.enemies.some(e=>e.stranger&&!e.dead); }
NR.stageMods.motel={
  update(dt){
    const M=MO(), G=K.G, D=K.MAP.D;
    if(!M.coin){ M.next-=dt; if(M.next<=0&&playing()){ M.coin={ph:'up',t:0,z:0,spin:0,x:D.coin[0],y:D.coin[1],face:Math.random()<.5?'heads':'tails'}; sfx('coin'); } }
    const c=M.coin;
    if(c){ c.t+=dt;
      if(c.ph==='up'){ const k=Math.min(1,c.t/.9); c.z=80*(1-(1-k)*(1-k)); c.spin+=dt*26; if(k>=1){ c.ph='down'; c.t=0; } }
      else if(c.ph==='down'){ const k=Math.min(1,c.t/.8); c.z=80*(1-k*k); c.spin+=dt*26*(1-k*.5); if(k>=1){ c.ph='land'; c.t=0; c.z=0; sfx('coinland'); G.shake=Math.max(G.shake,1.5);
          M.label={text:c.face==='heads'?'HEADS':'TAILS',t:2.2};
          if(c.face==='heads'){ M.slow=8; G.st.heads++; sfx('powerdown'); }
          else if(!strangerAlive()){ const e=spawnEnemy({x:D.road[0],y:D.road[1],entry:{x:D.road[0],y:D.road[1]-30},type:'tank',src:'stranger'}); if(e){ e.stranger=true; e.invT=5; e.spd=36; e.hp=3; sfx('slam'); } }
          else { for(const e of G.enemies) if(e.stranger&&!e.dead){ e.invT=5; e.hp=3; } sfx('slam'); } } }
      else if(c.ph==='land'){ if(c.t>2.4){ M.coin=null; M.next=rnd(14,18); } } }
    if(M.label){ M.label.t-=dt; if(M.label.t<=0) M.label=null; }
    M.slow=Math.max(0,M.slow-dt);
    for(let i=0;i<2;i++){ if(M.dT[i]>0){ M.dT[i]-=dt; M.doors[i]=Math.min(1,M.doors[i]+dt*4); } else M.doors[i]=Math.max(0,M.doors[i]-dt*3); }
  },
  ambient(dt){ const M=MO();
    M.twT-=dt; if(M.twT<=0){ M.twT=rnd(5,10); const dir=Math.random()<.5?1:-1; M.tw.push({x:dir>0?-8:W+8,y:rnd(100,205),vx:dir*rnd(28,50),r:rnd(3,4.5),rot:0,z:0,vz:0}); }
    for(const q of M.tw){ q.x+=q.vx*dt; q.rot+=q.vx*dt/q.r; q.vz-=200*dt; q.z+=q.vz*dt; if(q.z<=0){ q.z=0; q.vz=rnd(20,45); } } M.tw=M.tw.filter(q=>q.x>-20&&q.x<W+20&&!q.dead);
    for(let i=0;i<2;i++){ M.fT[i]-=dt; if(M.fT[i]<=0){ M.fT[i]=rnd(2,7); M.flick[i]=rnd(.15,.5); } M.flick[i]=Math.max(0,M.flick[i]-dt); } },
  enemy(e,dt){ if(held(e,dt)) return true;
    if(e.stranger&&e.invT>0){ e.invT-=dt; if(e.invT<=0){ e.invT=0; e.hp=1; sfx('ding'); light(e.x,e.y-10,50,[255,255,255],1,.3); } }
    return false; },
  spd(e){ return MO().slow>0&&!e.stranger?.45:1; },
  block(e,a,cause){ if(e.stranger&&e.invT>0){ sparks(e.x,e.y-12,10,[230,240,255]); sfx('clang'); K.G.stop=Math.max(K.G.stop,.03); e.kx=0; return true; } return false; },
  frame(e,fr){ if(e.stranger){ fr.img=darkT(fr.img); fr.glow=null; } else if(MO().slow>0&&!e.dead){ fr.img=frostT(fr.img); } },
  spawn(sp){ if(sp.room!=null){ const M=MO(); M.dT[sp.room]=1.2; sfx('creak'); light(sp.x,sp.y-6,40,[255,190,110],.9,.4); } return false; },
  slash(p,a,RK){ for(const q of MO().tw){ const dx=q.x-p.x, dy=q.y-p.y; if(Math.hypot(dx,dy)<26*RK&&angDiff(Math.atan2(dy,dx),a)<1.4){ q.dead=true; for(let i=0;i<10;i++) K.G.parts.push({k:'s',x:q.x,y:q.y,z:q.r+q.z,vx:rnd(-50,50),vy:rnd(-20,20),life:.4,max:.4,c:[160,120,70]}); } } },
  kill(e,cause,st){ if(e.stranger) st.strangerKills++; else if(MO().slow>0) st.headsKills++; },
  ground(s){ const M=MO(), D=K.MAP.D, c=M.coin;
    M.doors.forEach((k,i)=>swingDoor(s,D.doors[i],k,'#0a0806'));
    for(const q of M.tw){ s.fillStyle='rgba(20,10,4,.3)'; s.beginPath(); s.ellipse(q.x,q.y,q.r,1.2,0,0,TAU); s.fill(); }
    if(c){ const k=c.ph==='land'?1:1-c.z/80; s.fillStyle=`rgba(4,4,10,${.2+.4*k})`; s.beginPath(); s.ellipse(c.x,c.y,3+5*k,1.2+1.6*k,0,0,TAU); s.fill(); } },
  scene(s,list){ const M=MO(), c=M.coin;
    for(const q of M.tw) list.push([q.y,()=>tumble(s,q)]);
    if(c) list.push([c.y+1,()=>{ const r=7, y=c.y-c.z-(c.ph==='land'?2:10);
      if(c.ph==='land'){ s.fillStyle='#8a8f9e'; s.beginPath(); s.ellipse(c.x,c.y-1,r,r*.42,0,0,TAU); s.fill(); s.fillStyle='#d8dde8'; s.beginPath(); s.ellipse(c.x,c.y-1.6,r,r*.42,0,0,TAU); s.fill();
        s.fillStyle='#7a7f8e'; if(c.face==='heads') starPath(s,c.x,c.y-1.6,3,1.3,.42); else { s.fillRect(c.x-2.5,c.y-2.1,5,.9); s.fillRect(c.x-.5,c.y-3,1,2.6); } return; }
      const cs=Math.cos(c.spin), w=Math.max(.6,Math.abs(cs)*r); s.fillStyle='#5a5f6e'; s.beginPath(); s.ellipse(c.x+(cs>0?.6:-.6),y,w,r,0,0,TAU); s.fill();
      s.fillStyle=cs>0?'#eef2fa':'#c8ccd8'; s.beginPath(); s.ellipse(c.x,y,w,r,0,0,TAU); s.fill(); }]); },
  lights(dyn){ const M=MO(), D=K.MAP.D, c=M.coin; if(c&&c.ph!=='land') dyn.push({x:c.x,y:c.y-c.z*.5,r:30,c:[230,235,255],i:.4});
    for(const e of K.G.enemies) if(e.stranger&&!e.dead&&e.invT>0) dyn.push({x:e.x,y:e.y-8,r:24,c:[200,210,255],i:.3}); },
  emBase(e,t){ const M=MO(), D=K.MAP.D;
    D.signs.forEach((r,i)=>{ if(M.flick[i]>0&&Math.floor(t*30)%2) cutRect(e,r,.85); });
    D.lamps.forEach((L,i)=>{ for(let j=0;j<3;j++){ const a=t*(3+j)+i*2+j*2.1, x=L[0]+Math.cos(a)*(3+j*1.5), y=L[1]+Math.sin(a*1.3)*2.5; e.globalAlpha=.8; e.fillStyle='#fff0c8'; e.fillRect(x,y,.6,.6); } }); e.globalAlpha=1;
    for(let i=0;i<24;i++){ const hh=hash(i*61+5), x=(hh%1000)/1000*W, y=((hh>>10)%100)/100*24, a=Math.max(0,Math.sin(t*(.5+(hh>>17)%5*.3)+i)); if(a<.4) continue; e.globalAlpha=a*.8; e.fillStyle='#eef0ff'; e.fillRect(x,y,.6,.6); } e.globalAlpha=1;
    if(M.slow>0){ /* a cold shimmer over the lot while they are slowed */ e.globalAlpha=.08+.04*Math.sin(t*3); e.fillStyle='#a8d8ff'; e.fillRect(0,80,W,136); e.globalAlpha=1; } },
  emissive(e,t){ const M=MO(), c=M.coin;
    if(c&&c.ph!=='land'){ const y=c.y-c.z-10; e.globalAlpha=.55; e.fillStyle='#ffffff'; if(Math.cos(c.spin)>.85) e.fillRect(c.x-1,y-6,2,2); e.globalAlpha=1; }
    for(const en of K.G.enemies) if(en.stranger&&!en.dead){ const fr=K.frameFor(en);
      if(en.invT>0){ e.globalAlpha=.18+.12*Math.sin(t*14); K.entImg(e,en,fr,NR.tint(fr.img,'#c8d8ff')); e.globalAlpha=1;
        const k=en.invT/5; e.strokeStyle='rgba(220,230,255,.8)'; e.lineWidth=.8; e.beginPath(); e.arc(en.x,en.y-(en.z||0)-32,3,-Math.PI/2,-Math.PI/2+TAU*k); e.stroke(); }
      else { e.strokeStyle=`rgba(255,80,90,${.5+.4*Math.sin(t*10)})`; e.lineWidth=.8; e.beginPath(); e.ellipse(en.x,en.y+1,9,3,0,0,TAU); e.stroke(); } }
    if(M.label){ const L=M.label, a=Math.min(1,L.t*2,(2.2-L.t)*6); e.globalAlpha=a; e.font='8px "DotGothic16",monospace'; e.textAlign='center'; e.fillStyle=L.text==='HEADS'?'#bfe4ff':'#ff8a8a';
      e.fillText(L.text,K.MAP.D.coin[0],K.MAP.D.coin[1]-26); e.font='5px "DotGothic16",monospace'; e.fillStyle='#e8e8f0'; e.fillText(L.text==='HEADS'?'they slow down':'the stranger is coming',K.MAP.D.coin[0],K.MAP.D.coin[1]-19); e.textAlign='start'; e.globalAlpha=1; } }
};
function starPath(s,x,y,r1,r0,sy){ s.beginPath(); for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?r0:r1; i?s.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*sy):s.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r*sy); } s.closePath(); s.fill(); }

/* =====================================================================
   PRISON YARD: two tower searchlights sweep the yard. Whoever a beam rests on gets a red lock-on,
   then the tower fires on that spot.
   ===================================================================== */
function prison(){ return {spots:K.MAP.D.towers.map((T,i)=>({i,T,t:rnd(0,20),ph:'scan',pt:0,x:T.c[0],y:T.c[1],tx:0,ty:0,pl:false})), win:[], winT:0, fx:[]}; }
const PR=()=>S('prison',prison);
function spotPos(sp){ const T=sp.T; return [T.c[0]+T.a[0]*Math.sin(sp.t*T.w[0]+T.ph), T.c[1]+T.a[1]*Math.sin(sp.t*T.w[1]+T.ph*1.7)]; }
NR.stageMods.prison={
  update(dt){
    const M=PR(), G=K.G, p=G.p;
    for(const sp of M.spots){
      if(sp.ph==='scan'){ sp.t+=dt*(playing()?1:.6); [sp.x,sp.y]=spotPos(sp);
        if(!playing()) continue;
        const who=G.enemies.filter(e=>!e.dead&&(e.z||0)<6&&e.state!=='enter'); if(p&&p.alive&&p.inv<=0) who.push(p);
        let lock=null;
        for(const e of who){ const dx=(e.x-sp.x)/17, dy=(e.y-sp.y)/8, k='dw'+sp.i; if(dx*dx+dy*dy<1){ e[k]=(e[k]||0)+dt; if(e[k]>(e===p?.85:.7)&&(!lock||e===p)) lock=e; } else e[k]=0; }
        if(lock){ sp.ph='lock'; sp.pt=.75; sp.x=lock.x; sp.y=lock.y; sp.pl=lock===p; sfx('lockon'); for(const e of who) e['dw'+sp.i]=0; } }
      else if(sp.ph==='lock'){ sp.pt-=dt; if(sp.pt<=0){ sp.ph='fire'; sp.pt=.35; sfx('burst'); G.shake=Math.max(G.shake,3);
          const n=crushEllipse(sp.x,sp.y,11,5.5,'tower',Math.PI/2); if(n) track();
          if(sp.pl&&p&&p.alive){ G.st.lockDodges++; track(); }
          for(let i=0;i<10;i++){ const x=sp.x+rnd(-10,10), y=sp.y+rnd(-4,4); sparks(x,y,3,[255,230,160]); dust(x,y); R.dc.fillStyle='rgba(10,8,8,.55)'; R.dc.fillRect(x,y,1,1); } } }
      else if(sp.ph==='fire'){ sp.pt-=dt; if(sp.pt<=0){ sp.ph='cool'; sp.pt=.7; } }
      else if(sp.ph==='cool'){ sp.pt-=dt; if(sp.pt<=0){ sp.ph='scan'; const q=spotPos(sp); sp.x=q[0]; sp.y=q[1]; } }
    }
  },
  ambient(dt){ const M=PR(); M.winT-=dt; if(M.winT<=0){ M.winT=rnd(.5,1.5); M.win=K.MAP.D.windows.map(()=>Math.random()<.4); } },
  enemy(e,dt){ return held(e,dt); },
  spawn(sp){ if(sp.door){ light(sp.x,sp.y-8,40,[120,255,220],.8,.3); sfx('clack'); } return false; },
  lights(dyn){ const M=PR(); for(const sp of M.spots){ dyn.push({x:sp.x,y:sp.y,r:34,c:[255,250,225],i:sp.ph==='fire'?1:.75});
      if(sp.ph==='lock'&&Math.floor(K.G.time*12)%2) dyn.push({x:sp.x,y:sp.y,r:30,c:[255,40,40],i:.7});
      if(sp.ph==='fire') dyn.push({x:sp.T.l[0],y:sp.T.l[1]+4,r:30,c:[255,210,140],i:1}); } },
  emBase(e,t){ const M=PR(), D=K.MAP.D;
    D.windows.forEach((r,i)=>{ if(M.win[i]){ e.globalAlpha=.5; e.fillStyle='#ffd890'; e.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]); } }); e.globalAlpha=1;
    D.alarms.forEach((q,i)=>{ if(Math.floor(t*2+i*.5)%2){ e.fillStyle='#ff5ad0'; e.globalAlpha=.8; e.fillRect(q[0]-.6,q[1]-.6,1.2,1.2); e.globalAlpha=.2; e.beginPath(); e.arc(q[0],q[1],3,0,TAU); e.fill(); } }); e.globalAlpha=1;
    for(const sp of M.spots){ const L=sp.T.l, rx=17, ry=8, dx=sp.x-L[0], dy=sp.y-L[1], d=Math.hypot(dx,dy)||1, nx=-dy/d, ny=dx/d;
      const g=e.createLinearGradient(L[0],L[1],sp.x,sp.y); g.addColorStop(0,'rgba(255,250,225,.5)'); g.addColorStop(1,'rgba(255,250,225,.16)');
      e.fillStyle=g; e.beginPath(); e.moveTo(L[0]+nx*1.5,L[1]+ny*1.5); e.lineTo(sp.x+nx*rx*.95,sp.y+ny*ry*.95); e.lineTo(sp.x-nx*rx*.95,sp.y-ny*ry*.95); e.lineTo(L[0]-nx*1.5,L[1]-ny*1.5); e.closePath(); e.fill();
      e.fillStyle='rgba(255,250,225,.22)'; e.beginPath(); e.ellipse(sp.x,sp.y,rx,ry,0,0,TAU); e.fill();
      e.fillStyle='#ffffff'; e.globalAlpha=.9; e.beginPath(); e.arc(L[0],L[1],2,0,TAU); e.fill(); e.globalAlpha=1;
      if(sp.ph==='lock'){ const k=sp.pt/.75, on=Math.floor(t*14)%2; e.strokeStyle=on?'rgba(255,40,50,.95)':'rgba(255,160,60,.6)'; e.lineWidth=1; e.beginPath(); e.ellipse(sp.x,sp.y,4+10*k,2+4.5*k,0,0,TAU); e.stroke();
        e.beginPath(); e.moveTo(sp.x-14,sp.y); e.lineTo(sp.x-6,sp.y); e.moveTo(sp.x+6,sp.y); e.lineTo(sp.x+14,sp.y); e.stroke(); }
      if(sp.ph==='fire'&&Math.floor(t*30)%2){ e.fillStyle='#fff0b0'; e.beginPath(); e.arc(L[0]+(sp.i?-3:3),L[1]+3,2.5,0,TAU); e.fill(); e.strokeStyle='rgba(255,240,180,.7)'; e.lineWidth=.5; e.beginPath(); for(let i=0;i<3;i++){ e.moveTo(L[0],L[1]+3); e.lineTo(sp.x+rnd(-9,9),sp.y+rnd(-3,3)); } e.stroke(); } } }
};

/* =====================================================================
   DESERT CAMPER: blue chemical barrels stand around the camp. Cut or shoot one and it bursts into a
   yellow cloud that kills anyone who stays in it.
   ===================================================================== */
function camper(){ return {bar:K.MAP.D.barrels.map(([x,y])=>({x,y,s:'up',t:0})), clouds:[], fx:[], smT:0, eyes:0, eyeT:rnd(3,6), lab:0}; }
const CA=()=>S('camper',camper);
function burst(M,b){ const G=K.G; if(b.s!=='up') return; b.s='gone'; b.t=15; sfx('hiss'); sfx('bang'); G.shake=Math.max(G.shake,2.5);
  M.clouds.push({x:b.x,y:b.y,r:6,life:6.5,max:6.5,n:0}); for(let i=0;i<14;i++) M.fx.push({k:'goo',x:b.x,y:b.y,z:8,vz:rnd(20,60),vx:rnd(-50,50),vy:rnd(-20,20),g:200,life:.7,max:.7,c:pick(['#d8ff40','#a8f020','#f0ff80'])});
  const d=R.dc; d.fillStyle='rgba(150,220,40,.35)'; d.beginPath(); d.ellipse(b.x,b.y+1,10,4,0,0,TAU); d.fill(); light(b.x,b.y-6,60,[200,255,80],1,.4); }
function inCloud(M,x,y){ for(const c of M.clouds){ const dx=(x-c.x)/c.r, dy=(y-c.y)/(c.r*.6); if(dx*dx+dy*dy<1&&c.life>.5) return c; } return null; }
NR.stageMods.camper={
  update(dt){
    const M=CA(), G=K.G, p=G.p;
    for(const b of M.bar) if(b.s==='gone'){ b.t-=dt; if(b.t<=0){ b.s='up'; b.fade=0; for(let i=0;i<6;i++) dust(b.x+rnd(-4,4),b.y); } } else if(b.fade<1) b.fade=Math.min(1,(b.fade||0)+dt*2);
    for(const c of M.clouds){ c.life-=dt; c.r=Math.min(26,c.r+dt*40);
      if(Math.random()<dt*14) M.fx.push({k:'gas',x:c.x+rnd(-c.r,c.r)*.8,y:c.y+rnd(-c.r,c.r)*.4,z:rnd(0,6),vz:rnd(2,6),vx:rnd(-4,4),vy:rnd(-2,2),r:rnd(4,7),grow:4,life:2,max:2,a:.38*Math.min(1,c.life),c:pick(['#c8f040','#e0ff60','#a8d830'])}); }
    /* breathing it in */
    for(const e of G.enemies){ if(e.dead||(e.z||0)>8) continue; const c=inCloud(M,e.x,e.y); if(c){ e.tox=(e.tox||0)+dt; if(e.tox>.45){ kill(e,rnd(0,TAU),'toxic'); c.n++; G.st.toxMax=Math.max(G.st.toxMax,c.n); track(); } } else e.tox=Math.max(0,(e.tox||0)-dt); }
    if(p&&p.alive&&G.state==='play'){ const c=inCloud(M,p.x,p.y); if(c&&p.inv<=0){ p.tox=(p.tox||0)+dt; if(p.tox>.7) killPlayer(Math.PI/2); } else p.tox=Math.max(0,(p.tox||0)-dt*2); }
    M.clouds=M.clouds.filter(c=>c.life>0);
    stepP(M.fx,dt);
  },
  ambient(dt){ const M=CA(), D=K.MAP.D; M.smT-=dt; if(M.smT<=0){ M.smT=.35; M.fx.push({k:'vent',x:D.vent[0]+rnd(-1,1),y:D.vent[1],z:0,vz:rnd(5,9),vx:rnd(3,6),vy:0,r:1.5,grow:3,life:3,max:3,a:.25,c:'#9a96a8'}); }
    M.eyeT-=dt; if(M.eyeT<=0){ M.eyeT=rnd(4,9); M.eye=pick(D.eyes); M.eyes=1.6; } M.eyes=Math.max(0,M.eyes-dt); M.lab+=dt; },
  enemy(e,dt){ return held(e,dt); },
  collide(e){ for(const b of CA().bar){ if(b.s!=='up') continue; const dx=e.x-b.x, dy=(e.y-b.y)*2, d=Math.hypot(dx,dy); if(d<6&&d>0){ e.x=b.x+dx/d*6; e.y=b.y+dy/d*3; } } },
  slash(p,a,RK){ const M=CA(); for(const b of M.bar){ if(b.s!=='up') continue; const dx=b.x-p.x, dy=b.y-4-p.y; if(Math.hypot(dx,dy)<30*RK&&angDiff(Math.atan2(dy,dx),a)<1.4) burst(M,b); } },
  bullet(b){ if(!b.friendly) return; const M=CA(); for(const q of M.bar){ if(q.s==='up'&&Math.abs(b.x-q.x)<6&&Math.abs(b.y-q.y)<5){ b.life=0; burst(M,q); return; } } },
  spawn(sp){ if(sp.camper){ light(196,78,50,[255,170,90],1,.4); sfx('creak'); } return false; },
  ground(s){ const M=CA(); for(const b of M.bar) if(b.s==='up'){ s.fillStyle='rgba(4,3,6,.45)'; s.beginPath(); s.ellipse(b.x,b.y,6,2,0,0,TAU); s.fill(); } },
  scene(s,list){ const M=CA(), sp=K.MAP.spr; for(const b of M.bar){ if(b.s==='up') list.push([b.y,()=>{ s.globalAlpha=b.fade==null?1:b.fade; s.drawImage(sp.barrel,b.x-6,b.y-23,12,24); s.globalAlpha=1; }]);
      else if(b.t>11) list.push([b.y,()=>{ s.globalAlpha=Math.min(1,(b.t-11)); s.drawImage(sp.barrelB,b.x-12,b.y-23.5,24,24.5); s.globalAlpha=1; }]); } },
  over(s){ const M=CA(); drawPuffs(s,M.fx,'vent'); drawPuffs(s,M.fx,'gas');
    for(const q of M.fx) if(q.k==='goo'){ s.fillStyle=q.c; s.fillRect(q.x,q.y-q.z,1,1); } },
  lights(dyn){ const M=CA(), D=K.MAP.D, t=K.G.time;
    dyn.push({x:D.door[0],y:D.door[1]+8,r:40,c:[255,160,80],i:.45+.1*Math.sin(t*7)*Math.sin(t*3.1)});
    dyn.push({x:D.lab[0],y:D.lab[1],r:46,c:[200,255,80],i:.35+.08*Math.sin(t*2)});
    for(const c of M.clouds) dyn.push({x:c.x,y:c.y-4,r:c.r*1.6,c:[200,255,70],i:.45*Math.min(1,c.life)}); },
  emBase(e,t){ const M=CA(), D=K.MAP.D;
    D.flasks.forEach((q,i)=>{ const k=(M.lab*1.5+i*.37)%1; e.globalAlpha=.8*(1-k); e.fillStyle=i%2?'#c0ff60':'#ff9ad8'; e.fillRect(q[0],q[1]-k*4,.7,.7); }); e.globalAlpha=1;
    for(let i=0;i<26;i++){ const hh=hash(i*37+11), x=(hh%1000)/1000*W, y=((hh>>10)%100)/100*20, a=Math.max(0,Math.sin(t*(.5+(hh>>17)%5*.3)+i)); if(a<.4) continue; e.globalAlpha=a*.8; e.fillStyle='#eef0ff'; e.fillRect(x,y,.6,.6); } e.globalAlpha=1;
    if(M.eyes>0&&M.eye&&!(M.eyes>.7&&M.eyes<.8)){ e.fillStyle='#ffe060'; e.globalAlpha=.9; e.fillRect(M.eye[0],M.eye[1],.8,.6); e.fillRect(M.eye[0]+2.2,M.eye[1],.8,.6); e.globalAlpha=1; }
    for(const b of M.bar) if(b.s==='up'){ e.globalAlpha=.35+.2*Math.sin(t*3+b.x); e.fillStyle='#ffd040'; e.fillRect(b.x-5,b.y-12,10,1.2); } e.globalAlpha=1; },
  emissive(e,t){ const M=CA(), p=K.G.p; for(const c of M.clouds){ e.globalAlpha=.12*Math.min(1,c.life); e.fillStyle='#d8ff50'; e.beginPath(); e.ellipse(c.x,c.y-3,c.r,c.r*.6,0,0,TAU); e.fill(); } e.globalAlpha=1;
    if(p&&p.alive&&p.tox>0){ e.globalAlpha=Math.min(1,p.tox/.7); e.strokeStyle='#e0ff40'; e.lineWidth=.8; e.beginPath(); e.arc(p.x,p.y-30,3,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,p.tox/.7)); e.stroke(); e.globalAlpha=1; } }
};

/* =====================================================================
   TRADING FLOOR: when the board spikes green, cash rains from the ceiling and they stop to grab it.
   When it crashes red, they come at you twice as fast.
   ===================================================================== */
function trading(){ return {ph:'flat', t:rnd(9,12), next:'bull', bills:[], piles:[], fx:[], scroll:0, mon:-1, monT:rnd(1,3), paper:[], paT:0}; }
const TR=()=>S('trading',trading);
function addPile(M,x,y){ for(const p of M.piles) if(Math.hypot(p.x-x,p.y-y)<10){ p.n++; return; } M.piles.push({x,y,n:1}); }
NR.stageMods.trading={
  update(dt){
    const M=TR(), G=K.G;
    M.t-=dt;
    if(M.ph==='flat'){ if(M.t<=0&&playing()){ if(M.next==='bull'){ M.ph='bull'; M.t=6; sfx('ding'); sfx('cash'); M.next='crash'; } else { M.ph='crash'; M.t=6; sfx('alarm'); M.piles=[]; M.bills=[]; G.shake=Math.max(G.shake,3); M.next='bull'; } } }
    else if(M.ph==='bull'){ const P=K.MAP.poly; if(Math.random()<dt*22){ let x=0,y=0; for(let i=0;i<10;i++){ x=rnd(110,270); y=rnd(104,200); if(inPoly(x,y,P)) break; } M.bills.push({x,y,z:rnd(90,130),ph:rnd(0,TAU),c:pick(['#9adf8a','#7ac87a','#c8f0b0'])}); }
      if(M.t<=0){ M.ph='flat'; M.t=rnd(5,7); } }
    else if(M.ph==='crash'){ if(M.t<=0){ M.ph='flat'; M.t=rnd(9,12); } }
    for(const b of M.bills){ b.ph+=dt*6; b.z-=dt*34; b.x+=Math.sin(b.ph)*dt*14; if(b.z<=0){ b.dead=1; addPile(M,b.x,b.y); } }
    M.bills=M.bills.filter(b=>!b.dead); M.piles=M.piles.filter(p=>p.n>0);
    stepP(M.fx,dt);
  },
  ambient(dt){ const M=TR(); M.scroll+=dt; M.monT-=dt; if(M.monT<=0){ M.monT=rnd(.5,2); M.mon=(Math.random()*K.MAP.D.monitors.length)|0; M.monD=rnd(.1,.4); } if(M.monD>0) M.monD-=dt; else M.mon=-1;
    M.paT-=dt; if(M.paT<=0){ M.paT=rnd(.4,1); const dir=Math.random()<.5?1:-1; M.paper.push({x:dir>0?100:280,y:rnd(110,190),vx:dir*rnd(20,40),z:rnd(0,3),ph:rnd(0,TAU),life:3}); }
    for(const q of M.paper){ q.life-=dt; q.x+=q.vx*dt; q.ph+=dt*8; q.z=Math.abs(Math.sin(q.ph))*3; } M.paper=M.paper.filter(q=>q.life>0); },
  enemy(e,dt,d){
    if(held(e,dt)) return true;
    const M=TR(); if(!M.piles.length||e.state==='enter'||e.state==='drop'||(e.z||0)>2||d<15) { e.greedy=0; return false; }
    if(e.grabT>0){ e.grabT-=dt; e.moving=false; e.pose='atk'; if(e.grabT<=0){ const p=e.pile; if(p&&p.n>0){ p.n--; sfx('cash'); sparks(p.x,p.y-2,4,[160,255,140]); } e.pile=null; e.pose='idle'; } return true; }
    let best=null, bd=150; for(const p of M.piles){ const q=Math.hypot(p.x-e.x,p.y-e.y); if(q<bd){ bd=q; best=p; } }
    if(!best){ e.greedy=0; return false; }
    e.greedy=1; if(e.state==='wind'||e.state==='aim'){ e.state='chase'; e.pose='idle'; }
    if(walkTo(e,best.x,best.y,e.spd*1.1,dt)||Math.hypot(best.x-e.x,best.y-e.y)<3){ e.grabT=1.3; e.pile=best; }
    return true;
  },
  spd(){ return TR().ph==='crash'?1.9:1; },
  kill(e,cause,st){ const M=TR(); if(e.greedy||e.grabT>0) st.greedKills++; if(M.ph==='crash') st.crashKills++; },
  ground(s){ const M=TR();
    for(const p of M.piles){ for(let i=0;i<Math.min(6,p.n);i++){ s.fillStyle=i%2?'#6aa86a':'#8ccf8a'; s.fillRect(p.x-3+((i*5)%5)-1,p.y-1-i*.6,5,1.4); } }
    for(const q of M.paper){ s.fillStyle='#d8dce8'; s.globalAlpha=Math.min(1,q.life); s.fillRect(q.x,q.y-q.z,2,1.2); } s.globalAlpha=1;
    for(const b of M.bills){ s.fillStyle='rgba(0,0,0,.25)'; s.fillRect(b.x-1,b.y,2,.6); } },
  over(s){ const M=TR(); for(const b of M.bills){ const w=Math.abs(Math.cos(b.ph))*2.4+.4; s.fillStyle=b.c; s.fillRect(b.x-w/2,b.y-b.z,w,1.3); } },
  lights(dyn){ const M=TR(), t=K.G.time;
    if(M.ph==='bull') dyn.push({x:192,y:20,r:130,c:[60,255,120],i:.4+.15*Math.sin(t*6)},{x:192,y:150,r:120,c:[150,255,150],i:.15});
    if(M.ph==='crash'){ const on=Math.floor(t*4)%2; dyn.push({x:192,y:20,r:140,c:[255,40,60],i:on?.7:.35},{x:100,y:150,r:90,c:[255,40,60],i:on?.35:.1},{x:290,y:150,r:90,c:[255,40,60],i:on?.1:.35}); } },
  emBase(e,t){ const M=TR(), D=K.MAP.D;
    /* the ticker scrolls; its colour follows the market */
    const col=M.ph==='bull'?'#7aff9a':M.ph==='crash'?'#ff5a6a':null;
    D.rows.forEach((r,i)=>{ const w=r[2]-r[0], off=(M.scroll*(28+i*9))%14; e.save(); e.beginPath(); e.rect(r[0],r[1],w,r[3]-r[1]); e.clip();
      for(let x=r[0]-14+(i%2?off:-off+14);x<r[2];x+=14){ const hh=hash(Math.floor((x-r[0]+M.scroll*(28+i*9))/14)*7+i), up=hh%3; e.globalAlpha=col?.32:.22; e.fillStyle=col||(up?'#7aff9a':'#ff5a6a'); e.fillRect(x,r[1]+1,6+(hh%5),r[3]-r[1]-2); }
      e.restore(); }); e.globalAlpha=1;
    if(col){ e.globalAlpha=.07+.05*Math.sin(t*8); e.fillStyle=col; e.fillRect(D.ticker[0],D.ticker[1],D.ticker[2]-D.ticker[0],D.ticker[3]-D.ticker[1]); e.globalAlpha=1; }
    D.screens.forEach((r,i)=>{ const w=r[2]-r[0], h=r[3]-r[1]; e.strokeStyle=M.ph==='crash'?'#ff6070':'#80ff90'; e.lineWidth=.6; e.globalAlpha=.8; e.beginPath();
      for(let k=0;k<=12;k++){ const x=r[0]+2+k/12*(w-4), tr=M.ph==='bull'?-k/12*.6:M.ph==='crash'?k/12*.6:0, n=Math.sin(k*1.7+t*2+i)*.15+Math.sin(k*3.1-t*3)*.08; const y=r[1]+h*(.5+tr*.6+n); k?e.lineTo(x,y):e.moveTo(x,y); } e.stroke(); }); e.globalAlpha=1;
    if(M.mon>=0){ const q=D.monitors[M.mon]; cutRect(e,[q[0]-4,q[1]-3,q[0]+4,q[1]+3],.85); }
    D.phones.forEach((q,i)=>{ if(Math.floor(t*3+i*1.3)%4===0){ e.fillStyle='#ff4050'; e.globalAlpha=.9; e.fillRect(q[0],q[1],1,1); } }); e.globalAlpha=1;
    if(M.ph==='crash'){ const on=Math.floor(t*3)%2; e.fillStyle='#ff4060'; e.globalAlpha=on?.9:.4; for(let i=0;i<5;i++){ const x=80+i*56, y=36+((t*20+i*7)%8); e.beginPath(); e.moveTo(x-3,y); e.lineTo(x+3,y); e.lineTo(x,y+4); e.closePath(); e.fill(); } e.globalAlpha=1; } },
  emissive(e,t){ const M=TR();
    if(M.ph==='crash'){ e.globalAlpha=.22+.12*Math.sin(t*12); for(const en of K.G.enemies) if(!en.dead){ const fr=K.frameFor(en); K.entImg(e,en,fr,NR.tint(fr.img,'#ff2040')); } e.globalAlpha=1; }
    for(const en of K.G.enemies) if(en.grabT>0&&!en.dead){ e.fillStyle='#9aff9a'; e.globalAlpha=.8; e.font='6px "DotGothic16",monospace'; e.fillText('$',en.x-1.5,en.y-28-Math.sin(t*8)*1.5); } e.globalAlpha=1; }
};

/* =====================================================================
   FRONTIER TOWN: when the church bell strikes, everyone freezes for a heartbeat, then it's a quick draw:
   for a moment every shot kills and the gun never runs dry. A dentist's wagon rolls down the street.
   ===================================================================== */
function frontier(){ return {ph:'idle', t:rnd(10,13), draw:0, swing:0, sw:0, wag:null, wnext:rnd(8,11), prT:0, fx:[], lab:0}; }
const FR=()=>S('frontier',frontier);
NR.stageMods.frontier={
  update(dt){
    const M=FR(), G=K.G, D=K.MAP.D, p=G.p;
    M.t-=dt; M.swing=Math.max(0,M.swing-dt); M.sw=Math.max(0,M.sw-dt); M.lab=Math.max(0,M.lab-dt);
    if(M.ph==='idle'){ if(M.t<=0&&playing()){ M.ph='freeze'; M.t=.8; M.swing=2.5; sfx('bell'); G.slow=Math.max(G.slow,.5); buzz([20,40,20]); for(const e of G.enemies) if(!e.dead){ e.frz=.9; e.pose='idle'; } } }
    else if(M.ph==='freeze'){ if(M.t<=0){ M.ph='draw'; M.t=2.8; M.draw=2.8; M.lab=.9; sfx('gun'); light(p?p.x:192,p?p.y:140,80,[255,220,150],.8,.3); } }
    else if(M.ph==='draw'){ M.draw=M.t; const g=K.gun(); if(p&&p.alive){ G.ammo=g.shots; if(G.reload) G.reload=0; p.fireCd=Math.min(p.fireCd,.07); }
      if(M.t<=0){ M.ph='idle'; M.draw=0; M.t=rnd(15,19); } }
    /* the wagon */
    if(!M.wag){ M.wnext-=dt; if(M.wnext<=0&&playing()){ M.wag={ph:'warn',t:1.8,k:0,n:0}; sfx('bell2'); } }
    const w=M.wag;
    if(w){ if(w.ph==='warn'){ w.t-=dt; if(Math.floor((w.t+dt)/.45)!==Math.floor(w.t/.45)) sfx('bell2'); if(w.t<=0){ w.ph='run'; w.x=D.wagon.a[0]; w.y=D.wagon.a[1]; sfx('creak'); sfx('engine'); } }
      else { const a=D.wagon.a, b=D.wagon.b, L=Math.hypot(b[0]-a[0],b[1]-a[1]); w.k+=150*dt/L; w.x=a[0]+(b[0]-a[0])*w.k; w.y=a[1]+(b[1]-a[1])*w.k; const ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
        G.shake=Math.max(G.shake,1.2);
        for(const e of G.enemies){ if(e.dead||(e.z||0)>8) continue; const dx=(e.x-w.x)/24, dy=(e.y-w.y)/9; if(dx*dx+dy*dy<1){ kill(e,ang,'wagon'); w.n++; track(); } }
        if(p&&p.alive&&p.inv<=0&&G.state==='play'){ const dx=(p.x-w.x)/22, dy=(p.y-w.y)/8; if(dx*dx+dy*dy<1) killPlayer(ang); }
        if(Math.random()<dt*20) M.fx.push({k:'snow',x:w.x+rnd(-14,14),y:w.y+rnd(-2,2),z:0,vz:rnd(8,20),vx:rnd(-10,20),vy:rnd(-4,4),r:2,grow:4,life:.8,max:.8,a:.5,c:'#e8f0ff'});
        if(w.k>=1){ M.wag=null; M.wnext=rnd(12,16); } } }
    /* footprints in the snow */
    M.prT-=dt; if(M.prT<=0){ M.prT=.11; const who=G.enemies.filter(e=>!e.dead&&e.moving&&!(e.z>1)); if(p&&p.alive&&p.moving&&G.state==='play') who.push(p);
      const d=R.dc; d.fillStyle='rgba(20,26,60,.22)'; for(const q of who){ q.stepL=!q.stepL; d.fillRect(q.x+(q.stepL?-1.5:.5),q.y+rnd(-.3,.3),1,.6); } }
    stepP(M.fx,dt); followPaths();
  },
  enemy(e,dt){ return held(e,dt); },
  bullet(b){ if(b.friendly&&FR().draw>0&&!b.qd){ b.qd=1; b.kill1=true; b.pierce=true; } },
  spawn(sp){ if(sp.saloon){ FR().sw=1.6; sfx('creak'); light(88,118,40,[255,190,110],.9,.3); } return false; },
  kill(e,cause,st){ if(FR().draw>0||FR().ph==='freeze') st.drawKills++; },
  ground(s){ const M=FR(), D=K.MAP.D, B=K.MAP.base;
    /* saloon doors swing */
    if(M.sw>0){ const r=D.saloon, w=(r[2]-r[0])/2, h=r[3]-r[1], k=Math.cos(M.sw*14)*Math.min(1,M.sw)*.8; s.fillStyle='#1a1008'; s.fillRect(r[0],r[1],r[2]-r[0],h);
      s.fillStyle='rgba(255,190,110,.35)'; s.fillRect(r[0],r[1],r[2]-r[0],h);
      const lw=Math.max(1,w*(1-Math.abs(k))); s.drawImage(B,r[0]*RS,r[1]*RS,w*RS,h*RS,r[0],r[1],lw,h); s.drawImage(B,(r[0]+w)*RS,r[1]*RS,w*RS,h*RS,r[2]-lw,r[1],lw,h); }
    /* the church bell swings */
    if(M.swing>0){ const r=D.bellR, ang=Math.sin(M.swing*9)*.45*Math.min(1,M.swing); s.fillStyle='#141526'; s.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);
      s.save(); s.translate((r[0]+r[2])/2,r[1]); s.rotate(ang); s.drawImage(B,r[0]*RS,r[1]*RS,(r[2]-r[0])*RS,(r[3]-r[1])*RS,-(r[2]-r[0])/2,0,r[2]-r[0],r[3]-r[1]); s.restore(); }
    const w=M.wag; if(w&&w.ph==='run'){ s.fillStyle='rgba(10,14,40,.4)'; s.beginPath(); s.ellipse(w.x,w.y,24,7,-.24,0,TAU); s.fill(); } },
  scene(s,list){ const M=FR(), w=M.wag, sp=K.MAP.spr; if(w&&w.ph==='run'){ const ww=50, hh=ww*sp.wagon.height/sp.wagon.width, bob=Math.abs(Math.sin(K.G.time*14))*.8;
      list.push([w.y,()=>s.drawImage(sp.wagon,Math.round((w.x-ww/2)*2)/2,w.y-hh+3-bob,ww,hh)]); } },
  over(s){ drawPuffs(s,FR().fx,'snow'); },
  lights(dyn){ const M=FR(), D=K.MAP.D, t=K.G.time, w=M.wag;
    D.lanterns.forEach((q,i)=>dyn.push({x:q[0],y:q[1]+6,r:30,c:[255,190,110],i:.45+.1*Math.sin(t*6+i*2)*Math.sin(t*2.7+i)}));
    if(w&&w.ph==='warn'){ const k=1-w.t/1.8; dyn.push({x:D.wagon.a[0]-40,y:D.wagon.a[1]+10,r:50+40*k,c:[255,200,120],i:.3+.5*k}); }
    if(w&&w.ph==='run') dyn.push({x:w.x-10,y:w.y-14,r:40,c:[255,200,120],i:.7});
    if(M.draw>0&&heroOn()){ const p=K.G.p; dyn.push({x:p.x,y:p.y-6,r:50,c:[255,220,150],i:.5}); }
    if(M.swing>2) dyn.push({x:D.bell[0],y:D.bell[1],r:60,c:[255,230,170],i:(M.swing-2)*2}); },
  emBase(e,t){ const M=FR(), D=K.MAP.D, w=M.wag;
    D.windows.forEach((r,i)=>{ const f=.55+.25*Math.sin(t*(3+i%3)+i*1.7)*Math.sin(t*1.3+i); e.globalAlpha=f*.45; e.fillStyle='#ffc070'; e.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]); }); e.globalAlpha=1;
    D.signs.forEach((r,i)=>{ if(Math.sin(t*(2+i)+i*4)>-.85){ e.globalAlpha=.55+.2*Math.sin(t*9+i); e.fillStyle=i%2?'#7af0ff':'#ff6ad0'; e.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]); } }); e.globalAlpha=1;
    if(w&&w.ph==='warn'){ const a=D.wagon.a, b=D.wagon.b, on=Math.floor(t*8)%2, ang=Math.atan2(b[1]-a[1],b[0]-a[0]), nx=-Math.sin(ang), ny=Math.cos(ang); e.save(); e.setLineDash([5,4]); e.lineDashOffset=t*50; e.lineWidth=1; e.strokeStyle=on?'rgba(255,80,60,.9)':'rgba(255,190,80,.45)';
      for(const o of [-10,10]){ e.beginPath(); e.moveTo(a[0]+nx*o,a[1]+ny*o); e.lineTo(b[0]+nx*o,b[1]+ny*o); e.stroke(); } e.restore(); }
    if(w&&w.ph==='run'){ const sp=K.MAP.spr, ww=50, hh=ww*sp.wagon.height/sp.wagon.width; glowSprite(e,sp.wagon,sp.wagonG,w.x-ww/2,w.y-hh+3,ww,hh,w.y,null,.9); } },
  emissive(e,t){ const M=FR(), p=K.G.p;
    if(M.lab>0&&heroOn()){ e.globalAlpha=Math.min(1,M.lab*3); e.font='9px "DotGothic16",monospace'; e.textAlign='center'; e.fillStyle='#ffd27a'; e.fillText('DRAW!',p.x,p.y-34-(.9-M.lab)*8); e.textAlign='start'; e.globalAlpha=1; }
    if(M.draw>0&&heroOn()){ e.strokeStyle='rgba(255,210,120,.8)'; e.lineWidth=.8; e.beginPath(); e.arc(p.x,p.y-30,4,-Math.PI/2,-Math.PI/2+TAU*M.draw/2.8); e.stroke(); } },
  post(d,t){ const M=FR(); if(M.ph!=='freeze'&&M.draw<=0) return; const cw=d.canvas.width, ch=d.canvas.height, k=M.ph==='freeze'?.5:Math.min(.35,M.draw*.3);
    d.globalCompositeOperation='multiply'; d.globalAlpha=k; d.fillStyle='#ffd8a0'; d.fillRect(0,0,cw,ch); d.globalAlpha=1; d.globalCompositeOperation='source-over';
    const g=d.createRadialGradient(cw/2,ch/2,ch*.35,cw/2,ch/2,cw*.6); g.addColorStop(0,'rgba(40,20,0,0)'); g.addColorStop(1,`rgba(40,20,0,${k*1.4})`); d.fillStyle=g; d.fillRect(0,0,cw,ch); }
};

/* =====================================================================
   TWIST DINER: a briefcase glows on the counter. Cut it open and gold light floods the room,
   freezing everyone it touches.
   ===================================================================== */
function diner(){ return {charge:.6, open:0, openT:0, cone:0, fx:[], beat:0, tiles:[], sT:0, dT:0, door:0}; }
const DN=()=>S('diner',diner);
function openCase(M){ const G=K.G, D=K.MAP.D, O=D.cone.o; M.charge=0; M.openT=3.2; M.cone=1.8; sfx('golden'); sfx('clack'); G.flash=Math.max(G.flash,.25); buzz([20,30,40]);
  let n=0; for(const e of G.enemies){ if(e.dead) continue; const dx=e.x-O[0], dy=e.y-O[1], d=Math.hypot(dx,dy); if(dy>-4&&d<D.cone.len&&angDiff(Math.atan2(dy,dx),Math.PI/2)<D.cone.half){ e.frz=4; e.gold=1; n++; } }
  G.st.caseMax=Math.max(G.st.caseMax,n); track(); light(O[0],O[1]+20,120,[255,210,90],1,.6); }
function caseBox(M){ const c=K.MAP.D.case; return M.open>.5?[c[0]-12,c[1]-25.5,24,25.5]:[c[0]-11,c[1]-19,22,19]; }
function floorQuad(F,i,j,n,m){ const P=(u,v)=>{ const tx=F.tl[0]+(F.tr[0]-F.tl[0])*u, ty=F.tl[1]+(F.tr[1]-F.tl[1])*u, bx=F.bl[0]+(F.br[0]-F.bl[0])*u, by=F.bl[1]+(F.br[1]-F.bl[1])*u; return [tx+(bx-tx)*v,ty+(by-ty)*v]; };
  return [P(i/n,j/m),P((i+1)/n,j/m),P((i+1)/n,(j+1)/m),P(i/n,(j+1)/m)]; }
NR.stageMods.diner={
  update(dt){
    const M=DN(), G=K.G;
    if(M.openT>0){ M.openT-=dt; M.open=Math.min(1,M.open+dt*6); if(M.openT<=0) sfx('clack'); } else { M.open=Math.max(0,M.open-dt*4); M.charge=Math.min(1,M.charge+dt/12); if(M.charge>=1&&!M.rdy){ M.rdy=1; sfx('chime'); } if(M.charge<1) M.rdy=0; }
    M.cone=Math.max(0,M.cone-dt);
    if(M.dT>0){ M.dT-=dt; M.door=Math.min(1,M.door+dt*4); } else M.door=Math.max(0,M.door-dt*3);
    stepP(M.fx,dt);
  },
  ambient(dt){ const M=DN(), D=K.MAP.D; M.beat+=dt; if(M.beat>.48){ M.beat=0; for(let i=0;i<4;i++) M.tiles.push({i:(Math.random()*D.floor.n)|0,j:(Math.random()*D.floor.m)|0,t:.45,c:pick(['#ff5ac8','#5af0ff','#ffd27a'])}); }
    for(const q of M.tiles) q.t-=dt; M.tiles=M.tiles.filter(q=>q.t>0);
    M.sT-=dt; if(M.sT<=0){ M.sT=.3; M.fx.push({k:'steam',x:D.steam[0]+rnd(-1,1),y:D.steam[1],z:0,vz:rnd(5,9),vx:rnd(-1,2),vy:0,r:1.2,grow:2.5,life:1.8,max:1.8,a:.3,c:'#e8e8f0'}); } },
  enemy(e,dt){ if(held(e,dt)) return true; e.gold=0; return false; },
  frame(e,fr){ if(e.gold&&e.frz>0&&!e.dead){ fr.img=goldT(fr.img); fr.glow=NR.tint(fr.img,'#ffd060'); } },
  slash(p,a,RK){ const M=DN(), D=K.MAP.D; if(M.charge<1||M.openT>0) return; const dx=D.case[0]-p.x, dy=D.case[1]-2-p.y; if(Math.hypot(dx,dy)<42*RK&&angDiff(Math.atan2(dy,dx),a)<1.35){ sparks(D.case[0],D.case[1]-6,10,[255,230,150]); openCase(M); } },
  bullet(b){ const M=DN(), D=K.MAP.D; if(!b.friendly||M.charge<1||M.openT>0) return; if(Math.abs(b.x-D.case[0])<12&&b.y<D.case[1]+16&&b.y>D.case[1]-8){ b.life=0; openCase(M); } },
  spawn(sp){ if(sp.door){ DN().dT=1.2; sfx('creak'); light(116,52,40,[255,200,150],.8,.3); }
    if(sp.stage){ light(330,70,46,[255,90,210],1,.45); light(330,84,30,[255,240,250],.9,.25); sparks(330,60,8,[255,170,240]); sfx('chime'); } return false; },
  kill(e,cause,st){ if(e.gold&&e.frz>0) st.goldKills++; },
  ground(s){ const M=DN(), D=K.MAP.D; if(M.door>0) swingDoor(s,D.door,M.door,'#0a0608'); },
  scene(s,list){ const M=DN(), D=K.MAP.D, sp=K.MAP.spr, c=D.case;
    list.push([c[1]-4,()=>{ const b=caseBox(M); s.drawImage(M.open>.5?sp.caseO:sp.caseC,b[0],b[1],b[2],b[3]); }]); },
  over(s){ drawPuffs(s,DN().fx,'steam'); },
  lights(dyn){ const M=DN(), D=K.MAP.D, t=K.G.time, c=D.case;
    if(M.charge>=1&&M.openT<=0) dyn.push({x:c[0],y:c[1]-4,r:30,c:[255,210,90],i:.35+.2*Math.sin(t*4)});
    if(M.cone>0){ const k=Math.min(1,M.cone); for(const r of [30,70,110]) dyn.push({x:c[0],y:c[1]+r,r:30+r*.5,c:[255,215,110],i:k*.9}); }
    dyn.push({x:D.juke[0],y:D.juke[1]+16,r:40,c:Math.floor(t*2)%2?[255,80,200]:[80,230,255],i:.45}); },
  emBase(e,t){ const M=DN(), D=K.MAP.D, F=D.floor, c=D.case;
    for(const q of M.tiles){ const Q=floorQuad(F,q.i,q.j,F.n,F.m); e.globalAlpha=.16*Math.sin(q.t/.45*Math.PI); e.fillStyle=q.c; poly(e,Q); e.fill(); } e.globalAlpha=1;
    /* neon trim: a bright pulse runs along it */
    const P=D.trim; let tot=0; const seg=[]; for(let i=1;i<P.length;i++){ const l=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); seg.push(l); tot+=l; }
    for(let k=0;k<3;k++){ let s0=((t*90+k*tot/3)%tot); for(let i=0;i<seg.length;i++){ if(s0<=seg[i]){ const u=s0/seg[i], x=P[i][0]+(P[i+1][0]-P[i][0])*u, y=P[i][1]+(P[i+1][1]-P[i][1])*u; e.globalAlpha=.8; e.fillStyle=k%2?'#7af4ff':'#ff7ad8'; e.fillRect(x-1.2,y-.6,2.4,1.2); e.globalAlpha=.25; e.beginPath(); e.arc(x,y,4,0,TAU); e.fill(); break; } s0-=seg[i]; } } e.globalAlpha=1;
    const J=D.jukeR; for(let i=0;i<5;i++){ e.globalAlpha=.25+.2*Math.sin(t*5+i); e.fillStyle=`hsl(${(t*80+i*60)%360},100%,65%)`; e.fillRect(J[0]+2+i*3.5,J[1]+14+Math.sin(t*4+i)*2,2,2); } e.globalAlpha=1;
    if(Math.sin(t*5.3)>.92) cutRect(e,D.sign,.8);
    D.tails.forEach((q,i)=>{ if(Math.floor(t*1.2+i*.5)%3){ e.fillStyle='#ff3040'; e.globalAlpha=.7; e.fillRect(q[0]-1,q[1]-.6,2,1.2); } }); e.globalAlpha=1;
    /* the case: glints when ready, a flood of gold when open */
    { const b=caseBox(M), sp=K.MAP.spr; glowSprite(e,M.open>.5?sp.caseO:sp.caseC,M.open>.5?sp.caseG:null,b[0],b[1],b[2],b[3],c[1],null,.95); }
    if(M.charge>=1&&M.openT<=0){ for(let i=0;i<4;i++){ const a=t*2+i*TAU/4; if(Math.sin(t*6+i*2)>.3){ e.globalAlpha=.85; e.fillStyle='#fff0a0'; e.fillRect(c[0]+Math.cos(a)*11-.5,c[1]-9+Math.sin(a)*2.5-.5,1,1); } } e.globalAlpha=1; }
    else e.globalAlpha=1;
    if(M.cone>0){ const k=Math.min(1,M.cone), O=D.cone.o, L=D.cone.len, h=D.cone.half, g=e.createRadialGradient(O[0],O[1],2,O[0],O[1],L); g.addColorStop(0,`rgba(255,225,120,${.55*k})`); g.addColorStop(1,'rgba(255,225,120,0)');
      e.fillStyle=g; e.beginPath(); e.moveTo(O[0],O[1]); for(let i=0;i<=12;i++){ const a=Math.PI/2-h+2*h*i/12; e.lineTo(O[0]+Math.cos(a)*L,O[1]+Math.sin(a)*L*.7); } e.closePath(); e.fill();
      for(let i=0;i<10;i++){ const a=Math.PI/2+(i/9-.5)*2*h, r=((t*60+i*17)%L); e.globalAlpha=.6*k*(1-r/L); e.fillStyle='#fff4c0'; e.fillRect(O[0]+Math.cos(a)*r,O[1]+Math.sin(a)*r*.7,1,1); } e.globalAlpha=1; } },
  emissive(e,t){ for(const en of K.G.enemies) if(en.gold&&en.frz>0&&!en.dead){ const k=Math.min(1,en.frz); e.strokeStyle=`rgba(255,220,110,${.7*k})`; e.lineWidth=.7; e.beginPath(); e.arc(en.x,en.y-(en.z||0)-30,3,-Math.PI/2,-Math.PI/2+TAU*en.frz/4); e.stroke(); } }
};

};
})();
