/* Ana Katana: the 4-second opening cutscene. It plays after the first tap on the title screen (so it has sound),
   over the main menu, and any tap or key skips it.
   0.0 rain over the city, lightning   1.3 Ana in silhouette, lightning shows her   2.15 she draws: one cut across the screen
   2.45 the picture splits along the cut   3.1 title slams in   3.75 fade to the menu */
(function(){
'use strict';
const NR=window.NR=window.NR||{};
NR.INTRO_ON=false;   /* switched off for now: set to true to play the cutscene again */
const W=384, H=216, DUR=4.0, TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, ease=k=>1-Math.pow(1-clamp(k,0,1),3), rnd=(a,b)=>a+Math.random()*(b-a);
function cv(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }

NR.intro={play(done){
  done=done||function(){};
  const map=(NR.stageMaps&&(NR.stageMaps.roof||NR.stageMaps.sakura))||null, hero=NR.charArt&&NR.charArt.hero, KS=(NR.style&&NR.style.katana)||null;
  if(!map||!hero){ done(); return; }
  const box=document.createElement('div');
  box.setAttribute('aria-hidden','true');
  box.style.cssText='position:fixed;inset:0;z-index:9999;background:#000;opacity:1;transition:opacity .25s linear;touch-action:none;cursor:pointer';
  const can=cv(2,2); can.style.cssText='width:100%;height:100%;display:block'; box.appendChild(can); document.body.appendChild(box);
  const d=can.getContext('2d');
  /* the picture is drawn at the game's own 2x resolution, then scaled up crisp; text is drawn at screen resolution */
  const buf=cv(W*2,H*2), b=buf.getContext('2d'); b.imageSmoothingEnabled=false;
  const frz=cv(W*2,H*2), f=frz.getContext('2d'); f.imageSmoothingEnabled=false;
  const glow=cv(192,108), gl=glow.getContext('2d');
  const img=hero.frames[0], hw=img.width/(hero.res||2), hh=img.height/(hero.res||2);
  const sil=NR.tint(img,'#07060d'), rimC=NR.tint(img,'#2ee6ff'), rimP=NR.tint(img,'#ff3cb4');
  const drops=[]; for(let i=0;i<150;i++) drops.push({x:rnd(-60,W),y:rnd(-20,H),v:rnd(260,340),l:rnd(5,10)});
  const parts=[];
  let t0=performance.now(), last=t0, ended=false, frozen=false, fired={};
  const once=(k,at,t,fn)=>{ if(t>=at&&!fired[k]){ fired[k]=1; fn(); } };
  const sfx=k=>{ try{ if(NR.sfx) NR.sfx(k); }catch(e){} };
  function size(){ const dpr=Math.min(window.devicePixelRatio||1,2), w=Math.round(innerWidth*dpr), h=Math.round(innerHeight*dpr); if(can.width!==w||can.height!==h){ can.width=w; can.height=h; } }
  function finish(){ if(ended) return; ended=true; box.style.opacity='0'; setTimeout(()=>{ box.remove(); removeEventListener('keydown',skip,true); },260); done(); }
  function skip(e){ if(e){ e.preventDefault(); e.stopPropagation(); } finish(); }
  box.addEventListener('pointerdown',skip); addEventListener('keydown',skip,true);

  /* ---- shot pieces, all in world units (384x216) ---- */
  function city(t,zoom,dark){
    b.setTransform(2,0,0,2,0,0); b.globalCompositeOperation='source-over'; b.globalAlpha=1;
    const z=zoom, cx=192, cy=92; b.save(); b.translate(cx,cy); b.scale(z,z); b.translate(-cx,-cy); b.drawImage(map.base,0,0,W,H);
    if(map.signs&&map.signs[0]){ b.globalCompositeOperation='lighter'; b.globalAlpha=.55; b.drawImage(map.signs[0].c,0,0,W,H); b.globalAlpha=1; b.globalCompositeOperation='source-over'; }
    b.restore();
    b.fillStyle=`rgba(4,3,14,${dark})`; b.fillRect(0,0,W,H);
  }
  function rain(dt,a){
    for(const q of drops){ q.x+=q.v*.16*dt; q.y+=q.v*dt; if(q.y>H+10){ q.y=rnd(-30,-5); q.x=rnd(-60,W); } }
    b.strokeStyle='rgba(170,205,255,1)'; b.globalAlpha=a; b.lineWidth=.5; b.beginPath();
    for(const q of drops){ b.moveTo(q.x,q.y); b.lineTo(q.x-q.l*.16,q.y-q.l); } b.stroke(); b.globalAlpha=1;
  }
  function flash(a,c){ if(a<=0) return; b.fillStyle=c||'#fff'; b.globalAlpha=clamp(a,0,1); b.fillRect(0,0,W,H); b.globalAlpha=1; }
  function ana(t,k){
    const s=5.6+.5*k, w=hw*s, h=hh*s, x=158-w/2, y=H+18-h;
    b.save(); b.imageSmoothingEnabled=false;
    b.globalAlpha=.9; b.drawImage(rimC,x-1.6,y-.6,w,h); b.drawImage(rimP,x+1.6,y-.3,w,h); b.globalAlpha=1;
    b.drawImage(sil,x,y,w,h);
    const lt=t-1.72; if(lt>0&&lt<.22){ b.globalAlpha=1-lt/.22; b.drawImage(img,x,y,w,h); b.globalAlpha=1; }
    b.restore();
    return {x,y,w,h};
  }
  function cutArc(k){
    /* one huge stroke of the blade across the screen */
    const a0=-2.5, a1=a0+2.9*ease(k*1.4); b.save(); b.translate(200,150); b.scale(1,.42); b.rotate(-.18);
    b.globalAlpha=1-clamp((k-.6)/.4,0,1);
    b.fillStyle=KS?KS.edge:'rgba(70,220,255,.6)'; b.beginPath(); b.arc(0,0,214,a0,a1); b.arc(-14,0,196,a1,a0,true); b.closePath(); b.fill();
    b.fillStyle=KS?KS.core:'#f6fdff'; b.beginPath(); b.arc(0,0,208,a0,a1); b.arc(-10,0,200,a1,a0,true); b.closePath(); b.fill();
    b.restore(); b.globalAlpha=1;
  }
  const CUT=[[-10,170],[394,96]];   /* where the picture splits */
  function burst(){ for(let i=0;i<70;i++){ const u=Math.random(), x=CUT[0][0]+(CUT[1][0]-CUT[0][0])*u, y=CUT[0][1]+(CUT[1][1]-CUT[0][1])*u, a=rnd(0,TAU), sp=rnd(30,160);
    parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-40,life:rnd(.4,.9),c:Math.random()<.6?'#ff2a5a':'#ff8ad8',s:Math.random()<.3?2:1}); } }
  function stepParts(dt){ for(const p of parts){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=220*dt; p.life-=dt; } for(let i=parts.length-1;i>=0;i--) if(parts[i].life<=0) parts.splice(i,1);
    for(const p of parts){ b.globalAlpha=clamp(p.life*2,0,1); b.fillStyle=p.c; b.fillRect(p.x,p.y,p.s,p.s); } b.globalAlpha=1; }
  function split(k){
    /* the frozen frame slides apart along the cut */
    const e=ease(k), dx=-.18, dy=-1, off=34*e, ax=CUT[0][0], ay=CUT[0][1], bx=CUT[1][0], by=CUT[1][1];
    const g=b.createLinearGradient(0,0,0,H); g.addColorStop(0,'#2a0614'); g.addColorStop(.5,`rgb(255,${Math.round(220-180*e)},${Math.round(240-160*e)})`); g.addColorStop(1,'#14040c');
    b.fillStyle=g; b.fillRect(0,0,W,H);
    for(const side of [1,-1]){ b.save(); b.beginPath();
      if(side>0){ b.moveTo(ax,ay); b.lineTo(bx,by); b.lineTo(W+20,-20); b.lineTo(-20,-20); }
      else { b.moveTo(ax,ay); b.lineTo(bx,by); b.lineTo(W+20,H+20); b.lineTo(-20,H+20); }
      b.closePath(); b.clip(); b.setTransform(1,0,0,1,0,0); b.drawImage(frz,(dx*off*side)*2,(dy*off*side)*2); b.restore(); b.setTransform(2,0,0,2,0,0); }
    b.strokeStyle='#ffffff'; b.globalAlpha=1-e; b.lineWidth=2.5*(1-e)+.5; b.beginPath(); b.moveTo(ax,ay); b.lineTo(bx,by); b.stroke(); b.globalAlpha=1;
  }
  function fog(t){
    b.fillStyle='#05040b'; b.fillRect(0,0,W,H);
    for(const [x,y,r,c] of [[110+20*Math.sin(t),80,150,'255,60,180'],[290-20*Math.sin(t*.8),140,170,'46,230,255'],[190,200,140,'120,90,255']]){
      const g=b.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,`rgba(${c},.28)`); g.addColorStop(1,`rgba(${c},0)`); b.fillStyle=g; b.fillRect(0,0,W,H); }
  }

  function frame(now){
    if(ended) return; requestAnimationFrame(frame);
    const t=(now-t0)/1000, dt=Math.min(.05,(now-last)/1000); last=now; size();
    b.setTransform(2,0,0,2,0,0); b.imageSmoothingEnabled=false;
    let shake=0, title=null;
    if(t<1.3){
      city(t,1.34-.16*ease(t/1.3),.35); rain(dt,.45);
      once('th1',.32,t,()=>sfx('thunder'));
      const lf=t-.32; if(lf>0) flash(lf<.08?.75:Math.max(0,.5-(lf-.08)*2.2),'#dfe8ff');
      flash(1-t/.3,'#000');
    } else if(t<2.45){
      const k=(t-1.3)/1.15; city(t,1.2+.05*k,.72);
      const rg=b.createLinearGradient(0,0,W,0); rg.addColorStop(0,'rgba(60,0,40,.35)'); rg.addColorStop(1,'rgba(0,30,60,.35)'); b.fillStyle=rg; b.fillRect(0,0,W,H);
      rain(dt,.35);
      const A=ana(t,k);
      once('th2',1.72,t,()=>sfx('crack'));
      const lt=t-1.72; if(lt>0&&lt<.3) flash(.28*(1-lt/.3),'#e8f0ff');
      const gt=t-1.98; if(gt>0&&gt<.25){ const gx=A.x+A.w*.62, gy=A.y+A.h*.2, gk=Math.sin(gt/.25*Math.PI); b.fillStyle='#fff'; b.globalAlpha=gk; b.fillRect(gx-5*gk,gy-.4,10*gk,.8); b.fillRect(gx-.4,gy-5*gk,.8,10*gk); b.globalAlpha=1; }
      if(t>=2.15){ once('sl',2.15,t,()=>sfx('slash')); cutArc((t-2.15)/.3); shake=(t-2.15)<.2?3:0; }
      if(t>=2.4&&!frozen){ frozen=true; f.setTransform(1,0,0,1,0,0); f.drawImage(buf,0,0); }
    } else if(t<3.1){
      if(!frozen){ frozen=true; f.drawImage(buf,0,0); }
      once('cut',2.45,t,()=>{ sfx('kill'); sfx('clang'); burst(); });
      split((t-2.45)/.5); stepParts(dt); shake=t<2.6?4:0;
      flash(1-(t-2.45)/.12,'#fff');
    } else {
      fog(t); rain(dt,.18); stepParts(dt);
      once('tk',3.1,t,()=>sfx('taiko')); once('sp',3.28,t,()=>sfx('special'));
      title=t; shake=t>3.28&&t<3.4?5:0;
      if(t>3.28) flash(.6-(t-3.28)*4,'#ffffff');
    }
    /* compose: crisp upscale, soft glow, letterbox */
    const cw=can.width, ch=can.height, sc=Math.min(cw/W,ch/H), rw=W*sc, rh=H*sc, ox=(cw-rw)/2+(Math.random()*2-1)*shake*sc*.5, oy=(ch-rh)/2+(Math.random()*2-1)*shake*sc*.5;
    d.setTransform(1,0,0,1,0,0); d.globalCompositeOperation='source-over'; d.globalAlpha=1; d.fillStyle='#000'; d.fillRect(0,0,cw,ch);
    d.imageSmoothingEnabled=false; d.drawImage(buf,ox,oy,rw,rh);
    gl.globalCompositeOperation='source-over'; gl.clearRect(0,0,192,108); gl.imageSmoothingEnabled=true; gl.drawImage(buf,0,0,192,108);
    d.imageSmoothingEnabled=true; d.globalCompositeOperation='screen'; d.globalAlpha=.32; d.drawImage(glow,ox,oy,rw,rh); d.globalAlpha=1; d.globalCompositeOperation='source-over';
    if(t<1.3){ /* where we are, typed out */
      const s='NEO-TOKYO · 2084', n=Math.floor(clamp((t-.35)/.7,0,1)*s.length); if(n>0){ d.font=`600 ${Math.round(rh*.042)}px "Chakra Petch",sans-serif`; d.fillStyle='#8ff4ff'; d.shadowColor='rgba(46,230,255,.8)'; d.shadowBlur=rh*.02;
        let x=ox+rw*.06; const y=oy+rh*.9; for(const ch2 of s.slice(0,n)){ d.fillText(ch2,x,y); x+=d.measureText(ch2).width+rh*.012; } d.shadowBlur=0; } }
    if(title!=null){
      const tk=title-3.1, cx=ox+rw/2;
      d.textAlign='center'; d.textBaseline='alphabetic';
      if(tk>0){ const k=clamp(tk/.15,0,1), s=1.5-.5*ease(k); d.save(); d.translate(cx,oy+rh*.36); d.scale(s,s); d.globalAlpha=k;
        d.font=`${Math.round(rh*.075)}px "Yuji Boku","Hiragino Mincho ProN",serif`; d.fillStyle='#ff3a52'; d.shadowColor='rgba(255,58,82,.8)'; d.shadowBlur=rh*.03; d.fillText('アナ・カタナ',0,0); d.restore(); }
      const tk2=title-3.28; if(tk2>0){ const k=clamp(tk2/.12,0,1), s=1.35-.35*ease(k); d.save(); d.translate(cx,oy+rh*.6); d.scale(s,s); d.globalAlpha=k;
        d.font=`italic 700 ${Math.round(rh*.2)}px "Chakra Petch",sans-serif`; d.shadowColor='rgba(46,230,255,.75)'; d.shadowBlur=rh*.04;
        const g=d.createLinearGradient(0,-rh*.16,0,0); g.addColorStop(0,'#ffffff'); g.addColorStop(.55,'#ffffff'); g.addColorStop(1,'#9ff3ff'); d.fillStyle=g; d.fillText('ANA KATANA',0,0); d.restore(); }
      const tk3=title-3.45; if(tk3>0){ d.globalAlpha=clamp(tk3/.25,0,1); d.font=`600 ${Math.round(rh*.04)}px "Chakra Petch",sans-serif`; d.fillStyle='#2ee6ff';
        const s='NEO-TOKYO · 2084', sp=rh*.018; let tw=0; for(const c2 of s) tw+=d.measureText(c2).width+sp; let x=cx-tw/2; d.textAlign='left';
        for(const c2 of s){ d.fillText(c2,x,oy+rh*.71); x+=d.measureText(c2).width+sp; } d.globalAlpha=1; }
      d.textAlign='start';
    }
    if(t>=DUR-.25) finish();
  }
  requestAnimationFrame(frame);
}};
})();
