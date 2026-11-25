/* Ana Katana: procedural placeholder art (sprites, map, neon signs, light list) */
(function(){
'use strict';
const NR = window.NR = window.NR || {};
const W = NR.W = 384, H = NR.H = 216;
NR.RS = 2; /* world canvases render at 2x so painted maps stay crisp; sprites keep chunky pixels */
NR.WALK = {x0:78, x1:378, y0:80, y1:180};
const cv = NR.cv = (w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; };
NR.rng = function(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; };
const C = NR.C = {pink:[255,60,180],cyan:[40,225,255],green:[70,255,160],orange:[255,150,50],red:[255,45,70],violet:[175,95,255],yellow:[255,220,90],white:[225,235,255],teal:[40,255,220],warm:[255,190,120]};
const rgba = NR.rgba = (c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mixW = (c,k)=>c.map(v=>Math.round(v+(255-v)*k));
function dk(hex,k){ const n=parseInt(hex.slice(1),16); const f=1-k; return `rgb(${((n>>16)&255)*f|0},${((n>>8)&255)*f|0},${(n&255)*f|0})`; }

/* ---------- light + tint helpers ---------- */
const lightCache = new Map();
NR.lightSprite = function(c){
  const k=c.join(','); let s=lightCache.get(k); if(s) return s;
  s=cv(64,64); const x=s.getContext('2d');
  const g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,rgba(c,1)); g.addColorStop(.22,rgba(c,.6)); g.addColorStop(.55,rgba(c,.18)); g.addColorStop(1,rgba(c,0));
  x.fillStyle=g; x.fillRect(0,0,64,64); lightCache.set(k,s); return s;
};
const tintCache = new WeakMap();
NR.tint = function(src,color){
  let m=tintCache.get(src); if(!m){ m={}; tintCache.set(src,m); }
  if(m[color]) return m[color];
  const c=cv(src.width,src.height), x=c.getContext('2d');
  x.drawImage(src,0,0); x.globalCompositeOperation='source-in'; x.fillStyle=color; x.fillRect(0,0,c.width,c.height);
  m[color]=c; return c;
};
NR.flip = function(src){ const c=cv(src.width,src.height), x=c.getContext('2d'); x.translate(src.width,0); x.scale(-1,1); x.drawImage(src,0,0); return c; };

/* ---------- characters ---------- */
const SW=24, SH=22; NR.FOOT=21;
const POSES=['idle','run0','run1','run2','run3','atk','wind','cheer'];
function drawChar(x,s,pose){
  const p=(px,py,w,h,col)=>{ x.fillStyle=col; x.fillRect(px+4,py+2,w,h); };
  const big=!!s.big, run=pose.startsWith('run'), fi=run?+pose[3]:0;
  const bob=run&&(fi===1||fi===3)?-1:0;
  let L=[6,9], lh=[5,5];
  if(run){ L=[[4,10],[6,8],[10,4],[8,6]][fi].slice(); lh=[[4,5],[5,4],[5,4],[4,5]][fi]; }
  const lw=big?3:2; if(big) L=L.map(v=>v<8?v-1:v);
  for(let i=0;i<2;i++){ p(L[i],19-lh[i],lw,lh[i], i===0?dk(s.pants,.3):s.pants); p(L[i],18,lw,1,s.shoes); }
  const tx=big?3:5, tw=big?10:6, ty=8+bob, th=6-bob;
  if(pose!=='cheer') p(tx-1,ty+1,1,4,dk(s.top,.45));
  p(tx,ty,tw,th,s.top); p(tx,ty,1,th,dk(s.top,.3));
  if(s.top2) p(tx+tw-3,ty+1,2,th-2,s.top2);
  p(tx,ty+th-1,tw,1,dk(s.pants,.35));
  if(s.scarf){ const wv=run?(fi%2):0; p(tx,ty,tw,2,s.scarf); p(tx-3,ty+1+wv,3,1,s.scarf); p(tx-5,ty+2+wv,2,1,dk(s.scarf,.25)); }
  const hx=5, hy=1+bob;
  p(hx,hy,6,6,s.skin); p(hx,hy+5,6,1,dk(s.skin,.22)); p(hx+1,hy+6,4,1,dk(s.skin,.32));
  p(hx+4,hy+3,1,1,'#16131f');
  if(s.visor) p(hx+2,hy+2,4,1,s.visor);
  switch(s.hair){
    case 'long': { p(hx-1,hy-1,7,3,s.hc); p(hx-1,hy+2,2,4,s.hc); p(hx+5,hy+1,1,1,s.hc); const sw=run?[0,1,0,-1][fi]:0; p(hx-3,hy+1+sw,2,2,s.hc); p(hx-4,hy+2+sw,1,3,s.hc); break; }
    case 'mohawk': p(hx,hy,6,1,dk(s.skin,.2)); p(hx+1,hy-2,4,3,s.hc); p(hx+2,hy-3,2,1,s.hc); break;
    case 'slick': p(hx,hy-1,6,2,s.hc); p(hx-1,hy,1,3,s.hc); break;
    case 'cap': p(hx-1,hy-1,7,2,s.hc); p(hx+5,hy+1,3,1,s.hc); break;
    default: p(hx,hy,6,1,dk(s.skin,.15));
  }
  const fx=tx+tw-1, blade='#eaf3ff', hilt='#2a2230', wpn=s.weapon;
  if(pose==='cheer'){ p(tx-1,ty-4,1,5,s.top); p(fx+1,ty-4,1,5,s.top); p(tx-1,ty-5,1,1,s.skin); p(fx+1,ty-5,1,1,s.skin); return; }
  if(pose==='atk'){
    p(fx,ty+2,3,2,s.top); p(fx+3,ty+2,1,2,s.skin);
    if(wpn==='katana'){ p(fx+4,ty+2,1,1,hilt); p(fx+5,ty+2,5,1,blade); }
    else if(wpn==='knife') p(fx+4,ty+2,3,1,'#cdd5e6');
    else if(wpn==='bat') p(fx+4,ty+2,6,2,'#8b5b3b');
    else if(wpn==='gun'){ p(fx+4,ty+2,4,1,'#2b2b36'); p(fx+4,ty+3,1,1,'#2b2b36'); }
    else p(fx+3,ty+2,2,2,s.skin);
  } else if(pose==='wind'){
    p(fx,ty-2,2,4,s.top); p(fx,ty-3,2,1,s.skin);
    if(wpn==='katana'){ p(fx,ty-4,1,1,hilt); p(fx,ty-10,1,6,blade); }
    else if(wpn==='knife') p(fx,ty-6,1,3,'#cdd5e6');
    else if(wpn==='bat') p(fx-1,ty-9,2,7,'#8b5b3b');
    else if(wpn==='gun'){ p(fx+2,ty+2,4,1,'#2b2b36'); }
  } else {
    p(fx,ty+1,2,4,s.top); p(fx,ty+5,2,1,s.skin);
    if(wpn==='katana'){ p(fx+2,ty+5,1,1,hilt); for(let i=1;i<=6;i++) p(fx+2+i,ty+5+(i>>1),1,1,blade); }
    else if(wpn==='knife') p(fx+2,ty+5,2,1,'#cdd5e6');
    else if(wpn==='bat') p(fx+2,ty,1,6,'#8b5b3b');
    else if(wpn==='gun'){ p(fx+2,ty+4,3,1,'#2b2b36'); p(fx+2,ty+5,1,1,'#2b2b36'); }
  }
}
NR.makeChar = function(s){
  const f={}, fl={};
  for(const pose of POSES){ const c=cv(SW,SH); drawChar(c.getContext('2d'),s,pose); f[pose]=c; fl[pose]=NR.flip(c); }
  return {f,fl,spec:s};
};
NR.SPECS = {
  hero:{skin:'#f3c9a6',hair:'long',hc:'#1a1b2e',top:'#eceff7',top2:'#b4bcd4',pants:'#2b2e46',shoes:'#0d0d14',scarf:'#ff2d55',weapon:'katana'},
  shooter:{skin:'#e2b896',hair:'slick',hc:'#0f0f16',top:'#20232f',top2:'#d9dce6',pants:'#181a24',shoes:'#08080c',visor:'#ff2a4a',weapon:'gun'},
  tank:{skin:'#c99474',hair:'bald',top:'#40355a',pants:'#22202c',shoes:'#0b0b10',weapon:'none',big:true}
};
NR.GRUNTS = [
  {skin:'#e8b894',hair:'mohawk',hc:'#2fe6ff',top:'#3d5c4a',top2:'#c8d0c0',pants:'#263040',shoes:'#0e0e14',weapon:'katana'},
  {skin:'#d9a37f',hair:'mohawk',hc:'#7dff6a',top:'#5a2e3c',top2:'#e0c27a',pants:'#20263a',shoes:'#0e0e14',weapon:'bat'},
  {skin:'#f0c8a8',hair:'mohawk',hc:'#ff4fb8',top:'#2c3f5e',top2:'#d5dbe6',pants:'#2a2a36',shoes:'#0e0e14',weapon:'knife'},
  {skin:'#c58e6c',hair:'slick',hc:'#e7d26a',top:'#4b4f2a',top2:'#c9c9b0',pants:'#24242e',shoes:'#0e0e14',weapon:'katana'}
];
NR.civilian = function(r){
  const pk=a=>a[(r()*a.length)|0];
  return {skin:pk(['#f0c8a8','#d9a37f','#c58e6c','#e8b894','#a8735a']),hair:pk(['slick','cap','bald','long','mohawk']),
    hc:pk(['#14141c','#e7d26a','#ff4fb8','#2fe6ff','#d8d8e8','#7a3b2e']),top:pk(['#5a2e6c','#2c5e6e','#7a3040','#3d3d5c','#c9c9d6','#2a4a3a','#8a6a2a']),
    top2:null,pants:pk(['#1c1e2c','#262a3e','#3a2a2a']),shoes:'#0b0b10',weapon:'none'};
};

/* ---------- map ---------- */
NR.SIGN_TEXT = 'ラーメン電脳カラオケBAROPEN未来銀行薬ホテル街占い修理酒NEO-9';
NR.buildMap = function(){
  const r=NR.rng(7);
  const base=cv(W,H), x=base.getContext('2d');
  const emitStatic=cv(W,H), es=emitStatic.getContext('2d');
  const signs=[], lights=[], solids=[], props=[];
  const P=(px,py,w,h,col)=>{ x.fillStyle=col; x.fillRect(px,py,w,h); };
  const E=(px,py,w,h,col)=>{ es.fillStyle=col; es.fillRect(px,py,w,h); };
  const FONT=s=>`${s}px "DotGothic16","MS Gothic",monospace`;

  function textSign(cx,y,text,col,size,o){
    o=o||{}; x.font=FONT(size);
    const vert=!!o.v; const tw=vert?size:Math.ceil(x.measureText(text).width); const th=vert?[...text].length*size:size;
    const pw=tw+6, ph=th+5; const sx=Math.round(vert?cx:cx-pw/2), sy=y;
    P(sx,sy,pw,ph,'#090b1a'); P(sx,sy+ph,pw,1,'#04050d');
    const e=cv(pw,ph), ex=e.getContext('2d');
    ex.strokeStyle=rgba(col,.95); ex.lineWidth=1; ex.strokeRect(.5,.5,pw-1,ph-1);
    ex.font=FONT(size); ex.textBaseline='top';
    const draw=()=>{ if(vert) [...text].forEach((ch,i)=>ex.fillText(ch,3,3+i*size)); else ex.fillText(text,3,3); };
    ex.fillStyle=rgba(mixW(col,.2),1); draw(); ex.globalAlpha=.35; ex.fillStyle='#fff'; draw(); ex.globalAlpha=1;
    signs.push({x:sx,y:sy,c:e,flick:o.flick||0,ph:r()*10});
    lights.push({x:o.lx!=null?o.lx:sx+pw/2, y:o.ly!=null?o.ly:sy+ph+16, r:o.lr||66, c:col, i:o.li||.85});
    return {sx,sy,pw,ph};
  }

  // ground
  P(0,0,W,H,'#0c1025');
  P(0,58,W,H-58,'#1b2244');
  for(let i=0;i<1500;i++){ P(r()*W|0,58+r()*(H-58)|0,1,1,r()<.5?'#222a51':'#161c3a'); }
  P(0,58,W,16,'#252d54'); for(let gx=0;gx<W;gx+=10) P(gx,58,1,16,'#1e2547'); P(0,65,W,1,'#1e2547');
  P(0,74,W,2,'#323c6c'); P(0,76,W,1,'#0f1329');
  for(let gx=84;gx<W;gx+=22) P(gx,98,12,1,'#343e78');
  const px0=118, py0=112;
  P(px0,py0,W-px0,72,'#1e2650');
  for(let gx=px0;gx<W;gx+=14) P(gx,py0,1,72,'#192045');
  for(let gy=py0;gy<184;gy+=14) P(px0,gy,W-px0,1,'#192045');
  for(let gx=px0;gx<W;gx+=4){ P(gx,py0-3,2,1,'#3a478a'); P(gx+1,py0-2,2,1,'#3a478a'); P(gx+2,py0-1,2,1,'#2c376e'); }
  for(let gy=py0;gy<184;gy+=4){ P(px0-3,gy,1,2,'#3a478a'); P(px0-2,gy+1,1,2,'#3a478a'); P(px0-1,gy+2,1,2,'#2c376e'); }
  for(let k=0;k<12;k++){ let cx=84+r()*290, cy=80+r()*100; for(let s=0;s<16;s++){ P(cx|0,cy|0,1,1,'#10152d'); cx+=r()*2-.6; cy+=r()*2-1; } }
  [[150,150,'#1a2a2a'],[300,128,'#2a1a2c'],[96,160,'#181d3a']].forEach(([mx,my,c])=>{ x.fillStyle=c; x.beginPath(); x.ellipse(mx,my,9,3,0,0,Math.PI*2); x.fill(); });

  // shop row
  const shops=[
    {w:52,wall:'#24204a',sign:'ラーメン',col:C.pink,kind:'window',win:C.orange},
    {w:44,wall:'#1c2a46',sign:'電脳',col:C.cyan,kind:'shutter'},
    {w:56,wall:'#2a1f44',sign:'カラオケ',col:C.violet,kind:'window',win:C.pink,flick:1},
    {w:40,wall:'#1d2440',sign:'BAR',col:C.red,kind:'door',flick:.7},
    {w:50,wall:'#22284a',sign:'未来銀行',col:C.yellow,kind:'shutter'},
    {w:52,wall:'#1a2b3e',sign:'薬',col:C.green,kind:'window',win:C.teal}
  ];
  let sx=74;
  for(const s of shops){
    P(sx,0,s.w,58,s.wall); P(sx,0,1,58,'#0b0e20');
    for(let wx=sx+4;wx<sx+s.w-5;wx+=8){ const lit=r()<.3; P(wx,4,4,6,lit?'#3a4882':'#141a36'); if(lit) E(wx,4,4,6,'rgba(130,160,255,.22)'); }
    const cx=sx+s.w/2;
    textSign(cx,18,s.sign,s.col,10,{flick:s.flick});
    if(s.kind==='window'){
      for(let ax=sx+2;ax<sx+s.w-2;ax+=6){ P(ax,33,3,3,dk('#'+s.col.map(v=>v.toString(16).padStart(2,'0')).join(''),.45)); P(ax+3,33,3,3,'#0e1022'); }
      P(sx+4,37,s.w-8,18,'#0b0e22'); E(sx+5,38,s.w-10,16,rgba(s.win,.3));
      for(let k=0;k<3;k++) P(sx+7+k*((s.w-14)/3|0),46,6,8,'#07081a');
      lights.push({x:cx,y:66,r:44,c:s.win,i:.6});
    } else if(s.kind==='shutter'){
      P(sx+3,36,s.w-6,22,'#2a3157'); for(let gy=37;gy<58;gy+=2) P(sx+3,gy,s.w-6,1,'#20264a');
    } else {
      P(sx+3,36,s.w-6,22,'#141936'); P(cx-6,38,12,20,'#2a3157'); P(cx-5,39,10,19,'#06070f');
      textSign(cx+13,40,'OPEN',C.green,7,{flick:0,lr:30,li:.5,ly:62});
    }
    sx+=s.w;
  }
  P(368,0,16,58,'#1a1d3c');
  textSign(370,4,'ホテル',C.pink,10,{v:true,flick:.4,lx:372,ly:62,lr:58});

  // left building
  P(0,0,72,H,'#10142c');
  for(let gy=6;gy<176;gy+=12) for(let gx=4;gx<50;gx+=10){
    const v=r(); P(gx,gy,6,7,v<.22?'#34467e':v<.27?'#a3814e':'#151a36');
    if(v<.22) E(gx,gy,6,7,'rgba(120,150,255,.18)'); else if(v<.27) E(gx,gy,6,7,'rgba(255,190,120,.3)');
    if(r()<.25) P(gx,gy+8,5,3,'#2a3156');
  }
  P(70,0,2,H,'#080b1c');
  P(5,74,48,36,'#080a18'); P(5,74,48,1,'#2a3260');
  es.save(); es.beginPath(); es.arc(29,90,11,0,Math.PI*2); es.closePath();
  const sg=es.createLinearGradient(0,79,0,101); sg.addColorStop(0,'#ffd36a'); sg.addColorStop(1,'#ff3c8a'); es.fillStyle=sg; es.fill();
  es.globalCompositeOperation='destination-out'; for(let k=0;k<5;k++) es.fillRect(16,92+k*2.2,28,1); es.restore();
  es.fillStyle='rgba(40,225,255,.95)'; es.font=FONT(8); es.textBaseline='top'; es.fillText('NEO-9',15,100);
  lights.push({x:30,y:112,r:62,c:C.orange,i:.8});
  textSign(56,6,'電脳街',C.cyan,9,{v:true,lx:84,ly:30,lr:62});
  textSign(56,50,'占い',C.pink,9,{v:true,flick:.5,lx:84,ly:66,lr:58});
  textSign(56,124,'修理',C.green,9,{v:true,lx:84,ly:140,lr:60});
  textSign(56,154,'酒',C.red,9,{v:true,lx:82,ly:168,lr:46,li:.7});

  // fence + crowd strip
  P(72,197,W-72,19,'#0d1127');
  for(let gy=186;gy<196;gy++) for(let gx=72;gx<W;gx++) if((gx+gy)%4===0||(gx-gy+400)%4===0) P(gx,gy,1,1,'#2a3360');
  P(72,184,W-72,1,'#4a5590'); P(72,196,W-72,1,'#2a3260');
  for(let gx=80;gx<W;gx+=32) P(gx,183,2,14,'#3d4880');

  // kiosk prop
  { const k=cv(24,34), kx=k.getContext('2d'), Q=(a,b,c,d,e)=>{kx.fillStyle=e;kx.fillRect(a,b,c,d);};
    Q(1,0,22,6,'#cdd2ea'); Q(1,0,22,1,'#f0f2ff'); Q(1,6,22,26,'#1a1f3e'); Q(1,6,4,26,'#12162f'); Q(1,32,22,2,'#0a0c1a');
    props.push({c:k,x:194,y:112,sy:146});
    E(200,121,8,18,'rgba(255,70,190,.9)'); E(209,121,7,18,'rgba(60,230,255,.9)');
    E(202,124,4,4,'rgba(255,230,250,.9)'); E(203,129,2,8,'rgba(60,10,60,.8)'); E(210,124,5,1,'#fff'); E(210,127,5,1,'#fff'); E(210,130,3,1,'#fff');
    x.fillStyle='rgba(0,0,10,.45)'; x.fillRect(193,145,26,3);
    solids.push({x:195,y:134,w:22,h:12});
    lights.push({x:204,y:142,r:52,c:C.pink,i:.7},{x:213,y:140,r:40,c:C.cyan,i:.6});
  }
  // streetlights
  for(const lx of [150,302]){
    const k=cv(14,36), kx=k.getContext('2d'), Q=(a,b,c,d,e)=>{kx.fillStyle=e;kx.fillRect(a,b,c,d);};
    Q(10,6,2,30,'#2e3664'); Q(11,6,1,30,'#3d4880'); Q(2,4,10,2,'#3a4478'); Q(1,5,6,2,'#4c5794');
    props.push({c:k,x:lx-10,y:161,sy:197});
    E(lx-9,168,5,1,'rgba(235,245,255,1)');
    lights.push({x:lx-6,y:180,r:72,c:[190,215,255],i:.95});
  }
  signs.push({x:0,y:0,c:emitStatic,flick:0,ph:0});
  return {base,signs,lights,solids,props,crowd:true,user:false};
};
})();
