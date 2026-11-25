/* Ana Katana: renderer. World drawn at 2x (768x432) -> colored light multiply -> emissive neon -> upscale -> bloom + fog */
(function(){
'use strict';
const NR=window.NR, W=NR.W, H=NR.H, RS=NR.RS, cv=NR.cv;
const AMB='rgb(150,150,200)';
const BLOOD=['#e3183e','#b80f2f','#8c0a22','#ff2a4d'];

function makeFog(){
  const FW=192, FH=108, c=cv(FW,FH), x=c.getContext('2d'), r=NR.rng(42);
  for(let i=0;i<70;i++){
    const fx=r()*FW, fy=r()*FH, rad=10+r()*36, a=.04+r()*.12;
    const col=r()<.18?[255,120,220]:r()<.3?[90,240,255]:[140,165,255];
    for(const ox of [-FW,0,FW]){
      const g=x.createRadialGradient(fx+ox,fy,0,fx+ox,fy,rad);
      g.addColorStop(0,NR.rgba(col,a)); g.addColorStop(1,NR.rgba(col,0));
      x.fillStyle=g; x.fillRect(fx+ox-rad,fy-rad,rad*2,rad*2);
    }
  }
  return c;
}
function drawLight(ctx,l,mult){
  const s=NR.lightSprite(l.c); ctx.globalAlpha=Math.max(0,Math.min(1,l.i*(mult==null?1:mult)));
  ctx.drawImage(s,l.x-l.r,l.y-l.r,l.r*2,l.r*2);
}
/* a world canvas: RS x the game size, with a transform so all drawing uses game units */
function world(smooth){ const c=cv(W*RS,H*RS), x=c.getContext('2d'); x.setTransform(RS,0,0,RS,0,0); x.imageSmoothingEnabled=!!smooth; return [c,x]; }
function Renderer(canvas){
  this.canvas=canvas; this.d=canvas.getContext('2d');
  [this.scene,this.s]=world(false);
  [this.light,this.l]=world(true);
  [this.pools,this.p]=world(true);
  [this.emit,this.e]=world(false);
  [this.decal,this.dc]=world(false);
  [this.staticLight,this.sl]=world(true);
  this.b0=cv(384,216); this.b1=cv(192,108); this.b2=cv(96,54); this.b3=cv(48,27);
  this.fog=makeFog();
  this.amb=AMB; this.staticMul=1;
  this.resize();
}
Renderer.prototype.resize=function(){
  const r=this.canvas.getBoundingClientRect(); const dpr=Math.min(window.devicePixelRatio||1,this.low?1.25:2);
  const w=Math.max(W,Math.round(r.width*dpr)), h=Math.max(H,Math.round(r.height*dpr));
  if(this.canvas.width!==w||this.canvas.height!==h){ this.canvas.width=w; this.canvas.height=h; }
};
Renderer.prototype.setMap=function(m){
  this.map=m; const c=this.sl;
  c.globalCompositeOperation='source-over'; c.globalAlpha=1; c.clearRect(0,0,W,H);
  c.globalCompositeOperation='lighter'; for(const l of m.lights) drawLight(c,l); c.globalAlpha=1; c.globalCompositeOperation='source-over';
};
Renderer.prototype.clearDecals=function(){ this.dc.clearRect(0,0,W,H); };
Renderer.prototype.splat=function(x,y,s){
  const B=(NR.style&&NR.style.blood&&NR.style.blood.splat)||BLOOD; const d=this.dc; d.fillStyle=B[(Math.random()*B.length)|0];
  d.fillRect(Math.round(x),Math.round(y),s,Math.max(1,s-1));
  if(s>1&&Math.random()<.6) d.fillRect(Math.round(x+Math.random()*4-2),Math.round(y+Math.random()*2-1),1,1);
  if(Math.random()<.5){ d.fillRect(x+Math.random()*2-1,y+Math.random()*2-1,.5,.5); }
};
Renderer.prototype.pool=function(x,y,rx,ry){
  const P=(NR.style&&NR.style.blood&&NR.style.blood.pool)||['rgba(110,6,26,.92)','rgba(200,18,48,.85)'];
  const d=this.dc; d.fillStyle=P[0]; d.beginPath(); d.ellipse(x,y,rx,ry,0,0,Math.PI*2); d.fill();
  d.fillStyle=P[1]; d.beginPath(); d.ellipse(x-1,y-.5,rx*.6,ry*.6,0,0,Math.PI*2); d.fill();
};
Renderer.prototype.corpse=function(img,x,y,dir,res){
  const r=res||1, w=img.width/r, h=img.height/r;
  const d=this.dc; d.save(); d.translate(Math.round(x),Math.round(y)); d.rotate(dir>=0?Math.PI/2:-Math.PI/2);
  d.drawImage(img,-w/2,-h+3,w,h); d.restore();
};
Renderer.prototype.begin=function(){
  const s=this.s; s.globalCompositeOperation='source-over'; s.globalAlpha=1;
  s.drawImage(this.map.base,0,0,W,H); s.drawImage(this.decal,0,0,W,H);
  const e=this.e; e.globalCompositeOperation='source-over'; e.globalAlpha=1; e.clearRect(0,0,W,H);
  return s;
};
Renderer.prototype.lightPass=function(dyn,flash){
  const p=this.p; p.globalCompositeOperation='source-over'; p.globalAlpha=1; p.clearRect(0,0,W,H);
  p.globalAlpha=this.staticMul; p.drawImage(this.staticLight,0,0,W,H); p.globalAlpha=1; p.globalCompositeOperation='lighter';
  for(const l of dyn) drawLight(p,l); p.globalAlpha=1; p.globalCompositeOperation='source-over';
  const l=this.l; l.globalCompositeOperation='source-over'; l.globalAlpha=1; l.fillStyle=this.amb; l.fillRect(0,0,W,H);
  l.globalCompositeOperation='lighter'; l.drawImage(this.pools,0,0,W,H);
  if(flash>0){ l.globalAlpha=Math.min(1,flash); l.fillStyle='#fff'; l.fillRect(0,0,W,H); l.globalAlpha=1; }
  l.globalCompositeOperation='source-over';
  const s=this.s; s.globalCompositeOperation='multiply'; s.drawImage(this.light,0,0,W,H);
  s.globalCompositeOperation='lighter'; s.globalAlpha=.2; s.drawImage(this.pools,0,0,W,H);
  s.globalAlpha=1; s.globalCompositeOperation='source-over';
};
/* cam (optional): {x,y,z} zooms the view toward a world point; v adds a dark red vignette (death slow-mo, floor clears) */
Renderer.prototype.present=function(shx,shy,t,cam){
  this.s.drawImage(this.emit,0,0,W,H);
  const d=this.d, cw=this.canvas.width, ch=this.canvas.height, sc=cw/W;
  let vx=0, vy=0, vw=W, vh=H;
  if(cam&&cam.z>1.001){ vw=W/cam.z; vh=H/cam.z; vx=Math.max(0,Math.min(W-vw,cam.x-vw/2)); vy=Math.max(0,Math.min(H-vh,cam.y-vh/2)); }
  this.view={x:vx,y:vy,w:vw,h:vh,cw,ch};
  const part=(c,x,ox,oy)=>{ const f=c.width/W; x.drawImage(c,vx*f,vy*f,vw*f,vh*f,ox,oy,cw,ch); };
  d.globalCompositeOperation='source-over'; d.globalAlpha=1;
  d.fillStyle='#000'; d.fillRect(0,0,cw,ch);
  const ox=Math.round(shx)*sc, oy=Math.round(shy)*sc;
  d.imageSmoothingEnabled=cw<vw*RS; part(this.scene,d,ox,oy);
  // bloom: halve the emissive layer down a chain, then add the soft levels back
  const c0=this.b0.getContext('2d'), c1=this.b1.getContext('2d'), c2=this.b2.getContext('2d'), c3=this.b3.getContext('2d');
  c0.clearRect(0,0,384,216); c0.imageSmoothingEnabled=true; c0.globalAlpha=1; c0.drawImage(this.emit,0,0,384,216);
  c0.globalAlpha=.28; c0.drawImage(this.pools,0,0,384,216); c0.globalAlpha=1;
  c1.clearRect(0,0,192,108); c1.imageSmoothingEnabled=true; c1.drawImage(this.b0,0,0,192,108);
  c2.clearRect(0,0,96,54); c2.imageSmoothingEnabled=true; c2.drawImage(this.b1,0,0,96,54);
  c3.clearRect(0,0,48,27); c3.imageSmoothingEnabled=true; c3.drawImage(this.b2,0,0,48,27);
  d.imageSmoothingEnabled=true; d.globalCompositeOperation='lighter';
  if(!this.low){ d.globalAlpha=.35; part(this.b1,d,ox,oy); }
  d.globalAlpha=this.low?.7:.5; part(this.b2,d,ox,oy);
  d.globalAlpha=.65; part(this.b3,d,ox,oy);
  // drifting haze
  d.globalCompositeOperation='screen';
  const o1=((t*5)%W)/W*cw, o2=((t*2.5)%W)/W*cw;
  d.globalAlpha=.16; d.drawImage(this.fog,-o1,0,cw,ch); d.drawImage(this.fog,cw-o1,0,cw,ch);
  if(!this.low){ d.globalAlpha=.1; d.drawImage(this.fog,o2,ch*.15,cw,ch); d.drawImage(this.fog,o2-cw,ch*.15,cw,ch); }
  d.globalAlpha=1; d.globalCompositeOperation='source-over';
  if(cam&&cam.v>0){
    const c=cam.vc||[120,0,20], g=d.createRadialGradient(cw/2,ch/2,ch*.3,cw/2,ch/2,cw*.62);
    g.addColorStop(0,`rgba(${c},0)`); g.addColorStop(1,`rgba(${c},${cam.v})`); d.fillStyle=g; d.fillRect(0,0,cw,ch);
  }
};
/* world point -> canvas pixel, using the view of the last frame */
Renderer.prototype.toScreen=function(x,y){
  const v=this.view||{x:0,y:0,w:W,h:H,cw:this.canvas.width,ch:this.canvas.height};
  return [(x-v.x)/v.w*v.cw,(y-v.y)/v.h*v.ch,v.cw/v.w];
};
NR.Renderer=Renderer;
})();
