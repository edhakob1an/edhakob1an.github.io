/* Ana Katana: main menu, level select, store, settings screens, saved progress and cosmetics */
(function(){
'use strict';
const NR=window.NR=window.NR||{};
const $=id=>document.getElementById(id);
const cv=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; };

/* ---------- store catalogue ---------- */
const RED_SPLAT=['#e3183e','#b80f2f','#8c0a22','#ff2a4d'];
const ITEMS={
  outfit:[
    {id:'shiro',name:'Shiro',note:'White jacket, red scarf',price:0},
    {id:'kuro',name:'Kuro',note:'Black jacket, red scarf',price:40,jacket:[92,96,122]},
    {id:'sakura',name:'Sakura',note:'Pink jacket, cyan scarf',price:80,jacket:[255,174,214],accentHue:180,rimHue:150},
    {id:'yurei',name:'Yūrei',note:'Ghost-pale jacket, violet scarf',price:120,jacket:[186,238,255],accentHue:272},
    {id:'oni',name:'Oni',note:'Red jacket, black scarf',price:160,jacket:[232,64,78],accentTint:[58,56,72],rimHue:180},
    {id:'kin',name:'Kin',note:'Gold jacket, white scarf',price:250,jacket:[255,204,92],accentTint:[238,240,250],rimHue:-150}
  ],
  katana:[
    {id:'kurosawa',name:'Steel',note:'Cold blue steel. Where everyone starts.',price:0,core:'#f6fdff',edge:'rgba(70,220,255,.5)',light:[200,235,255]},
    {id:'oni',name:'Oni',note:'A red edge that bites.',price:50,core:'#ffe3e6',edge:'rgba(255,40,70,.6)',light:[255,90,110]},
    {id:'sakura',name:'Sakura',note:'Every cut leaves petals.',price:90,core:'#fff0f8',edge:'rgba(255,120,210,.55)',light:[255,170,230],petals:true},
    {id:'void',name:'Void',note:'Violet, like a dead screen.',price:130,core:'#efe4ff',edge:'rgba(150,60,255,.6)',light:[180,120,255]},
    {id:'kin',name:'Kin',note:'Gold. For showing off.',price:200,core:'#fff8e0',edge:'rgba(255,190,40,.6)',light:[255,220,140]}
  ],
  trail:[
    {id:'neon',name:'Neon',note:'The classic cyan afterimage.',price:0,color:'#46e9ff'},
    {id:'pink',name:'Hot Pink',note:'Leave them seeing pink.',price:30,color:'#ff4fd0'},
    {id:'crimson',name:'Crimson',note:'A red streak.',price:60,color:'#ff3040'},
    {id:'gold',name:'Gold Rush',note:'Flashy gold ghosts.',price:60,color:'#ffcf50'},
    {id:'phantom',name:'Phantom',note:'Pale white ghosts.',price:100,color:'#e8f0ff'}
  ],
  blood:[
    {id:'red',name:'Red',note:'The classic.',price:0,splat:RED_SPLAT,pool:['rgba(110,6,26,.92)','rgba(200,18,48,.85)'],drop:'#d4143a',glow:'#ff2048',light:[255,40,60]},
    {id:'ink',name:'Ink',note:'Black and low on gore.',price:40,splat:['#17151d','#221f2b','#0d0c12','#2f2b3a'],pool:['rgba(8,8,12,.9)','rgba(30,28,40,.85)'],drop:'#1b1922',glow:'rgba(0,0,0,0)',light:[120,110,150]},
    {id:'coolant',name:'Coolant',note:'Cyborgs bleed blue.',price:60,splat:['#25e0ff','#14a8d8','#0b6f99','#7af4ff'],pool:['rgba(6,60,90,.92)','rgba(20,170,220,.85)'],drop:'#22c8f0',glow:'#5ff0ff',light:[60,220,255]},
    {id:'neon',name:'Neon Pink',note:'Glowing and very loud.',price:90,splat:['#ff3cc8','#d01aa0','#8a0c6a','#ff8ae0'],pool:['rgba(90,6,70,.92)','rgba(230,40,170,.85)'],drop:'#f02cb8',glow:'#ff6ad8',light:[255,60,200]},
    {id:'gold',name:'Liquid Gold',note:'Expensive taste.',price:150,splat:['#ffd24a','#e0a820','#a67810','#ffe68a'],pool:['rgba(120,80,10,.9)','rgba(230,170,40,.85)'],drop:'#f0c040',glow:'#ffe070',light:[255,210,90]}
  ]
};
for(const cat in NR.REWARD_ITEMS) ITEMS[cat]=ITEMS[cat].concat(NR.REWARD_ITEMS[cat]);
const DEFAULT_EQ={outfit:'shiro',katana:'kurosawa',trail:'neon',blood:'red'};
const HAZ={
  sakura:'Cherry petals scatter with every cut. Enemies pour through the shrine gate and the fence.',
  station:'Every train that pulls in is full of syndicate. Stay off the tracks when it arrives.',
  roof:'Rain, lightning and a gunship dropping fresh blades onto the helipad.',
  harbor:'Watch the ground. The crane drops containers, and anyone underneath is flattened.',
  shrine:'The pond is solid ice. Cut the old bell when it glows to shake the whole courtyard.',
  crossing:'Hovercars tear through the lanes. When the lane lights flash, get off the road.',
  club:'The floor pulses on the beat until the power dies. In the dark you only see their eyes.',
  castle:'When the frame turns red, the laser grid cuts through anyone it touches.',
  bamboo:'Cut a bamboo stalk and it falls on whoever stands in its way. When leaves start falling, someone is about to drop from the canopy.',
  corridor:'A narrow hallway with nowhere to circle. They come from both ends and burst out of the doors, and the lights keep dying.',
  village:'The mud slows everyone down. When the watchtower siren sounds, hoverbike raiders charge down the road. Cut them down from the side.',
  teahouse:'When the paper screens flare blue, everyone turns to shadow and a squad drops from the balcony.',
  mirrors:'When the mirrors flicker, copies step out of the glass. Copies have no shadow and no reflection, and cutting one wastes your swing.',
  lobby:'Cut the stone pillars, or shoot them to bits, and they fall on whoever stands beside them. They always rebuild. The elevators and the revolving door keep bringing more.',
  hotel:'The elevators bring more of them down. When the lights flicker red, the doors open on a flood that sweeps everything in front of them.',
  vault:'Step on the plate in front of the idol, or wait, and a boulder rolls out of the wall at you. When rows of holes light up, darts cross the room.',
  bathhouse:'The hot baths slow everyone down. When the boiler roars, three baths and grates start to bubble, then blast steam.',
  kaiju:'A giant foot comes down where its shadow grows. When a red line crosses the street, its breath follows it.',
  highway:'A war rig drives the upper road and drops raiders into the sand. When its horn blows and the red lines flash, it ploughs straight through the middle.',
  hillhouse:'The stair lamp blinks in code, then the lights go out and the bookshelf swings open on a hidden basement. They come up out of the dark.',
  waveplanet:'The mountains on the horizon are a wave. When the beacon starts racing, get onto a rock or under the lander. Anything else gets washed away.',
  freeport:'When the turnstile glows, cut it or shoot it. For six seconds time runs backward: bullets fly back into their guns and everyone walks away from you.',
  noir:'Everything is black and white except blood. Lightning freezes them for a moment, and the one marked in red charges your special.',
  garden:'Watch the shadow where the kangaroo will land. After it passes, white smoke fills the courtyard and they lose track of you inside it.',
  tunnel:'When the work lights flicker, night vision is coming. In the dark they wander blind, and you see them white-hot.',
  ward:'When the storm cuts the power, every cell opens at once. The lighthouse beam blinds whoever it crosses.',
  garage:'When you hear tyres screech and the red lines flash, get off the route. The headlights blind whoever they hit.',
  temple:'Glyph lines show where the next stone will roll. During the total eclipse they come faster.',
  motel:'Heads, they slow down. Tails, the stranger walks in from the road. Nothing touches him until his ring runs out.',
  prison:'Keep out of the searchlights. If a beam rests on you, a red lock-on follows, then gunfire on that spot.',
  camper:'Cut or shoot a blue barrel to release a yellow cloud. Anyone who stays in it dies, you included.',
  trading:'Green board: cash rains down and they stop to grab it. Red board: they come at you twice as fast.',
  frontier:'When the bell strikes, get your gun ready. During the quick draw every shot kills and never runs out. Stay off the street when the wagon comes.',
  diner:'When the briefcase glints, cut or shoot it. Gold light floods the room in front of the counter and freezes everyone it touches.',
  custom:'Your own arena, built from your custom art.'
};

NR.hazardText=()=>{ const id=NR.game&&NR.game.mapId&&NR.game.mapId(); if(!id||id==='dojo') return ''; return HAZ[id]||''; };
/* ---------- saved progress ---------- */
const SAVE_KEY='ana-katana-save-v1';
const save={coins:0,owned:{outfit:['shiro'],katana:['kurosawa'],trail:['neon'],blood:['red']},eq:Object.assign({},DEFAULT_EQ),missions:{},granted:[],loadout:{blade:'tachi',gun:'type3',hero:'ana'}};
try{ const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null'); if(s&&typeof s==='object'){ save.coins=+s.coins||0; for(const k in save.owned){ if(s.owned&&Array.isArray(s.owned[k])) save.owned[k]=Array.from(new Set(save.owned[k].concat(s.owned[k]))); } if(s.eq) for(const k in DEFAULT_EQ) if(s.eq[k]&&find(k,s.eq[k])&&save.owned[k].includes(s.eq[k])) save.eq[k]=s.eq[k];
  if(s.missions&&typeof s.missions==='object') save.missions=s.missions; if(Array.isArray(s.granted)) save.granted=s.granted;
  if(s.loadout){ if(gearById('blade',s.loadout.blade)) save.loadout.blade=s.loadout.blade; if(gearById('gun',s.loadout.gun)) save.loadout.gun=s.loadout.gun; if(NR.HEROES[s.loadout.hero]) save.loadout.hero=s.loadout.hero; } } }catch(e){}
function persist(){ try{ localStorage.setItem(SAVE_KEY,JSON.stringify(save)); }catch(e){} }
function find(cat,id){ return ITEMS[cat].find(i=>i.id===id); }
function gearById(kind,id){ return NR.GEAR[kind].find(g=>g.id===id); }

/* ---------- missions, unlocks and loadout ---------- */
const doneCount=()=>Object.keys(save.missions).length;
const gearOpen=g=>doneCount()>=g.at;
function rewardName(r){ if(r.kind==='hero') return NR.HEROES[r.id].name+' the '+NR.HEROES[r.id].role.toLowerCase(); if(r.kind==='blade'||r.kind==='gun') return gearById(r.kind,r.id).name; const it=find(r.kind,r.id); return it?it.name:r.id; }
function rewardKind(r){ return {blade:'Katana',gun:'Gun',outfit:'Outfit',trail:'Dash trail',katana:'Slash color',blood:'Blood',hero:'Hero'}[r.kind]; }
const heroAt=id=>{ const r=NR.REWARDS.find(r=>r.kind==='hero'&&r.id===id); return r?r.at:0; };
const heroOpen=id=>doneCount()>=heroAt(id);
function nextReward(){ return NR.REWARDS.find(r=>r.at>doneCount()); }
function grantRewards(announce){
  for(const r of NR.REWARDS){
    if(r.at>doneCount()||save.granted.includes(r.at+':'+r.id)) continue;
    save.granted.push(r.at+':'+r.id);
    if(save.owned[r.kind]&&!save.owned[r.kind].includes(r.id)) save.owned[r.kind].push(r.id);
    if(announce&&NR.banner) NR.banner('Unlocked · '+rewardKind(r),rewardName(r));
  }
}
let runDone=new Set(), runStage=null;
NR.missions={
  forStage(id){ return (NR.MISSIONS[id]||[]).map(m=>({id:m.id,text:m.text,done:!!save.missions[m.id],fresh:runDone.has(m.id)})); },
  done:doneCount, total:()=>NR.MISSION_TOTAL,
  runStart(id){ runDone=new Set(); runStage=id; },
  check(id,st){
    const list=NR.MISSIONS[id]; if(!list) return; let any=false;
    for(const m of list){ if(save.missions[m.id]) continue; let ok=false; try{ ok=m.test(st); }catch(e){} if(!ok) continue;
      save.missions[m.id]=1; runDone.add(m.id); any=true; if(NR.banner) NR.banner('Mission complete',m.text); if(NR.sfx) NR.sfx('mission'); }
    if(any){ grantRewards(true); persist(); }
  }
};
NR.loadout=function(){ const b=gearById('blade',save.loadout.blade), g=gearById('gun',save.loadout.gun), h=save.loadout.hero; return {blade:gearOpen(b)?b:NR.GEAR.blade[0],gun:gearOpen(g)?g:NR.GEAR.gun[0],hero:heroOpen(h)?h:'ana'}; };
NR.store={
  coins:()=>save.coins,
  addCoins(n){ n=Math.max(0,n|0); if(!n) return; save.coins+=n; persist(); refreshCoins(); }
};

/* ---------- cosmetics: NR.style is read by the game while drawing ---------- */
function applyStyle(){
  NR.style={katana:find('katana',save.eq.katana),trail:find('trail',save.eq.trail),blood:find('blood',save.eq.blood)};
  applyOutfit(save.eq.outfit);
}
function rgb2hsv(r,g,b){ const mx=Math.max(r,g,b), mn=Math.min(r,g,b), d=mx-mn; let h=0; if(d){ if(mx===r) h=((g-b)/d)%6; else if(mx===g) h=(b-r)/d+2; else h=(r-g)/d+4; h*=60; if(h<0) h+=360; } return [h,mx?d/mx:0,mx/255]; }
function hsv2rgb(h,s,v){ const c=v*s, x=c*(1-Math.abs((h/60)%2-1)), m=v-c; let r=0,g=0,b=0;
  if(h<60){r=c;g=x;}else if(h<120){r=x;g=c;}else if(h<180){g=c;b=x;}else if(h<240){g=x;b=c;}else if(h<300){r=x;b=c;}else{r=c;b=x;}
  return [(r+m)*255,(g+m)*255,(b+m)*255]; }
/* recolour the hero: jacket = light grey band across the torso, accents = saturated reds (scarf, headband), rim = cyan edge light */
function recolor(src,o){
  const c=cv(src.width,src.height), x=c.getContext('2d'); x.drawImage(src,0,0);
  if(!o.jacket&&!o.accentHue&&!o.accentTint&&!o.rimHue) return c;
  const img=x.getImageData(0,0,c.width,c.height), d=img.data, w=c.width, h=c.height;
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3]) continue;
    const row=(i>>2)/w|0, hsv=rgb2hsv(d[i],d[i+1],d[i+2]), hh=hsv[0], ss=hsv[1], vv=hsv[2];
    if(o.jacket&&ss<.2&&vv>.42&&row>h*.3&&row<h*.62){ const k=Math.min(1.08,vv/.88); d[i]=Math.min(255,o.jacket[0]*k); d[i+1]=Math.min(255,o.jacket[1]*k); d[i+2]=Math.min(255,o.jacket[2]*k); continue; }
    if((hh<20||hh>335)&&ss>.6&&vv>.22){
      if(o.accentTint){ const k=Math.min(1.15,vv/.6); d[i]=Math.min(255,o.accentTint[0]*k); d[i+1]=Math.min(255,o.accentTint[1]*k); d[i+2]=Math.min(255,o.accentTint[2]*k); }
      else if(o.accentHue){ const q=hsv2rgb((hh+o.accentHue+720)%360,ss,vv); d[i]=q[0]; d[i+1]=q[1]; d[i+2]=q[2]; }
      continue;
    }
    if(o.rimHue&&hh>160&&hh<205&&ss>.35){ const q=hsv2rgb((hh+o.rimHue+720)%360,ss,vv); d[i]=q[0]; d[i+1]=q[1]; d[i+2]=q[2]; }
  }
  x.putImageData(img,0,0); return c;
}
const outfitCache={};
function outfitSet(id){
  const base=NR.charArtBase&&NR.charArtBase.hero; if(!base) return null;
  if(outfitCache[id]) return outfitCache[id];
  const o=find('outfit',id)||ITEMS.outfit[0];
  const frames=base.frames.map(f=>recolor(f,o)), glow=base.glow?base.glow.map(f=>recolor(f,o)):null;
  return outfitCache[id]={frames,flipped:frames.map(NR.flip),glow,glowF:glow?glow.map(NR.flip):null,res:base.res};
}
function applyOutfit(id){ const set=outfitSet(id); if(set&&NR.charArt) NR.charArt.hero=set; }
function swatches(cat,it){
  if(cat==='outfit'){ const j=it.jacket?`rgb(${it.jacket})`:'#e9edf5'; let a='#c8202e';
    if(it.accentTint) a=`rgb(${it.accentTint})`; else if(it.accentHue){ const q=hsv2rgb((355+it.accentHue)%360,.8,.78); a=`rgb(${q.map(Math.round)})`; } return [j,a]; }
  if(cat==='katana') return [it.edge.replace(/[\d.]+\)$/,'1)'),it.core];
  if(cat==='trail') return [it.color];
  return [it.splat[0],it.splat[2]];
}

/* ---------- preview painter (main menu hero and store) ---------- */
function drawSlashArc(x,cx,cy,R0,prog,alpha,K){
  x.save(); x.translate(cx,cy); x.scale(1,.78); x.rotate(-.15); x.globalAlpha=alpha;
  const a0=-1.2, a1=a0+2.4*prog;
  x.fillStyle=K.edge; x.beginPath(); x.arc(0,0,R0+4,a0,a1); x.arc(-10,0,R0-6,a1,a0,true); x.closePath(); x.fill();
  x.fillStyle=K.core; x.beginPath(); x.arc(0,0,R0,a0,a1); x.arc(-8,0,R0-4,a1,a0,true); x.closePath(); x.fill();
  x.restore(); x.globalAlpha=1;
}
function paintHero(canvas,t,opt){
  const x=canvas.getContext('2d'), W=canvas.width, H=canvas.height; x.imageSmoothingEnabled=false; x.clearRect(0,0,W,H);
  if(opt.hero==='jin') return paintJin(x,W,H,t,opt);
  const set=outfitSet(opt.outfit); if(!set) return;
  const K=find('katana',opt.katana), T=find('trail',opt.trail), B=find('blood',opt.blood);
  const sc=opt.scale||2, fl=H-opt.floor, cx=W/2+(opt.shift||0);
  const cyc=opt.store?(t%3.2):(t%4.5);
  let frame=0, dx=0, ghosts=0, slash=-1;
  if(opt.store){
    if(cyc<1.3) frame=1+Math.floor(t*11)%4;
    else if(cyc<1.6){ frame=2; const k=(cyc-1.3)/.3; dx=Math.sin(k*Math.PI)*12*sc; ghosts=4; }
    else if(cyc<2.2) frame=0;
    else { frame=0; slash=(cyc-2.2)/.35; }
  } else {
    frame=0; if(cyc>3.6) slash=(cyc-3.6)/.4;
  }
  // floor glow and, in the store, a few moving floor marks so the run cycle reads
  const g=x.createRadialGradient(cx,fl,2,cx,fl,W*.4); g.addColorStop(0,'rgba(46,230,255,.16)'); g.addColorStop(1,'rgba(46,230,255,0)'); x.fillStyle=g; x.fillRect(0,fl-30,W,60);
  if(opt.store){ x.fillStyle='rgba(120,140,220,.35)'; for(let i=0;i<6;i++){ const px=((i*40-t*(cyc<1.3?180:0))%(W+40)+W+40)%(W+40)-20; x.fillRect(px,fl+4,14,2); } }
  // blood tab: show splatter in the chosen colour
  if(opt.blood&&opt.showBlood){ const rnd=mulberry(7); for(let i=0;i<34;i++){ const a=rnd()*Math.PI*2, r=8+rnd()*46; x.fillStyle=B.splat[(rnd()*4)|0]; x.fillRect(Math.round(cx+44+Math.cos(a)*r*1.3),Math.round(fl-2+Math.sin(a)*r*.25),rnd()<.4?4:3,3); }
    x.fillStyle=B.pool[0]; x.beginPath(); x.ellipse(cx+50,fl,26,6,0,0,Math.PI*2); x.fill(); x.fillStyle=B.pool[1]; x.beginPath(); x.ellipse(cx+47,fl-1,15,4,0,0,Math.PI*2); x.fill(); }
  const img=set.frames[frame], w=img.width*sc/set.res, h=img.height*sc/set.res, hx=Math.round(cx-w/2+dx), hy=Math.round(fl-h+2);
  x.fillStyle='rgba(0,0,10,.5)'; x.beginPath(); x.ellipse(cx+dx,fl+1,w*.28,4,0,0,Math.PI*2); x.fill();
  for(let i=ghosts;i>0;i--){ x.globalAlpha=.42*(1-(i-1)/ghosts); x.drawImage(NR.tint(img,T.color),hx-i*7*sc/2,hy,w,h); }
  x.globalAlpha=1; x.drawImage(img,hx,hy,w,h);
  if(set.glow){ x.globalCompositeOperation='lighter'; x.globalAlpha=.8; x.drawImage(set.glow[frame],hx,hy,w,h); x.globalCompositeOperation='source-over'; x.globalAlpha=1; }
  if(slash>=0&&slash<=1){ const k=slash, prog=Math.min(1,k*3.2); drawSlashArc(x,cx+w*.36,fl-h*.52,w*.62,prog,Math.pow(1-k,.6),K);
    if(K.petals){ const rnd=mulberry(3); for(let i=0;i<8;i++){ x.globalAlpha=1-k; x.fillStyle='#ffb0dc'; x.fillRect(cx+w*.4+rnd()*40,fl-h*.7+rnd()*40+k*20,2,2); } x.globalAlpha=1; } }
}
function paintJin(x,W,H,t,opt){
  const ua=NR.userAssets&&NR.userAssets.jin, set=ua&&ua.frames&&ua.frames.length?ua:NR.charArt&&NR.charArt.jin; if(!set) return;
  const sc=opt.scale||2, fl=H-opt.floor, cx=W/2, img=set.frames[0], res=set.res||1, w=img.width*sc/res, h=img.height*sc/res, hx=Math.round(cx-w/2), hy=Math.round(fl-h+2);
  const g=x.createRadialGradient(cx,fl,2,cx,fl,W*.4); g.addColorStop(0,'rgba(255,190,90,.16)'); g.addColorStop(1,'rgba(255,190,90,0)'); x.fillStyle=g; x.fillRect(0,fl-30,W,60);
  x.fillStyle='rgba(0,0,10,.5)'; x.beginPath(); x.ellipse(cx,fl+1,w*.28,4,0,0,Math.PI*2); x.fill();
  x.drawImage(img,hx,hy,w,h);
  if(set.glow){ x.globalCompositeOperation='lighter'; x.globalAlpha=.8; x.drawImage(set.glow[0],hx,hy,w,h); x.globalCompositeOperation='source-over'; x.globalAlpha=1; }
  const c=t%4.5; if(c>3.5&&c<3.9&&Math.floor(c*14)%2===0){ x.fillStyle='#fff3c8'; x.beginPath(); x.moveTo(hx+w*.82,hy+h*.5); x.lineTo(hx+w*1.05,hy+h*.47); x.lineTo(hx+w*.82,hy+h*.56); x.fill(); }
}
function mulberry(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

/* ---------- screens ---------- */
const screens={main:$('menu'),levels:$('levels'),store:$('store'),settings:$('settings'),loadout:$('loadout')};
const hooks={}, firsts={main:'miNew',levels:'lvPlay',store:null,settings:null,loadout:'loStart'};
let cur='main', raf=0;
function show(name,noFocus){
  for(const k in screens) screens[k].hidden=(k!==name);
  cur=name; $('dead').hidden=true; const cl=$('clear'); if(cl) cl.hidden=true;
  if(name==='main'){ if(NR.game&&NR.game.ready&&NR.game.preview) NR.game.preview(NR.game.stageId()); refreshMain(); }
  if(hooks[name]) hooks[name]();
  if(name==='levels') openLevels();
  if(name==='store') openStore();
  if(name==='settings'&&NR.syncSettings) NR.syncSettings();
  if(name==='loadout') openLoadout();
  const first=firsts[name];
  if(!noFocus) requestAnimationFrame(()=>{ const el=first?$(first):screens[name].querySelector('button:not([disabled])'); if(el) el.focus({preventScroll:true}); });
  if(!raf) raf=requestAnimationFrame(tick);
}
function hideAll(){ for(const k in screens) screens[k].hidden=true; cur=null; }
NR.menu={show,hideAll,current:()=>cur,onStage(m){ if(cur==='main') refreshMain(); },
  register(name,el,onOpen,first){ screens[name]=el; hooks[name]=onOpen; firsts[name]=first||null; },
  heroCard, openTower(){ loFrom='main'; loMode='tower'; show('loadout'); }};

function tick(now){
  raf=0; if(!cur) return;
  const t=now/1000;
  if(cur==='main') paintHero($('heroPv'),t,{outfit:save.eq.outfit,katana:save.eq.katana,trail:save.eq.trail,blood:save.eq.blood,floor:8,scale:2,hero:NR.loadout().hero});
  if(cur==='store') paintHero($('stCanvas'),t,Object.assign({},save.eq,{[tab]:sel},{floor:20,scale:4,store:true,showBlood:tab==='blood'}));
  raf=requestAnimationFrame(tick);
}
function refreshCoins(){ $('miCoins').textContent=save.coins; $('stCoins').textContent=save.coins; }
function refreshMain(){
  refreshCoins();
  const g=NR.game; if(!g||!g.ready){ $('miStage').textContent='Loading…'; return; }
  const m=g.stages().find(s=>s.id===g.stageId()); if(!m) return;
  const b=g.bestFor(m.id); $('miStage').textContent=m.name+(b?' · Best '+b:'');
  $('miMis').textContent=doneCount()+' / '+NR.MISSION_TOTAL+' missions';
  if(NR.modes){ const P=NR.modes.dailyPlan(g.stageIds()), D=NR.modes.dailyState(), T=NR.modes.towerState();
    $('miDailySub').textContent=g.nameOf(P.stage)+' · '+NR.TWISTS[P.twist].name+(D.best?' · Best '+D.best:'');
    $('miTowerSub').textContent='Floor '+T.floor+(T.best?' · Record '+T.best:''); }
}
const ready=()=>NR.game&&NR.game.ready;
function go(fn){ return ()=>{ if(!ready()) return; if(NR.game.unlockAudio) NR.game.unlockAudio(); fn(); }; }
$('miNew').addEventListener('click',go(()=>{ loFrom='main'; loMode='stage'; show('loadout'); }));
$('miTower').addEventListener('click',go(()=>NR.menu.openTower()));
$('miDaily').addEventListener('click',go(()=>show('daily')));
$('miDojo').addEventListener('click',go(()=>show('dojo')));
$('miLevels').addEventListener('click',go(()=>show('levels')));
$('miStore').addEventListener('click',go(()=>show('store')));
$('miSettings').addEventListener('click',go(()=>show('settings')));
$('setBack').addEventListener('click',()=>show('main'));
$('setAssets').addEventListener('click',()=>{ if(NR.openAssets) NR.openAssets(); });

/* ---------- level select ---------- */
let lv=[], li=0;
function openLevels(){ if(gridOpen()) setGrid(false); lv=NR.game.stages(); li=Math.max(0,lv.findIndex(m=>m.id===NR.game.stageId())); renderLevel(0); }
function renderLevel(dir){
  const m=lv[li]; if(!m) return;
  if(m.id!==NR.game.stageId()) NR.game.setStage(m.id);
  $('lvNum').textContent=String(li+1).padStart(2,'0');
  $('lvName').textContent=m.name;
  $('lvHaz').textContent=HAZ[m.id]||m.blurb||'';
  $('lvBest').textContent=NR.game.bestFor(m.id);
  const ms=NR.missions.forStage(m.id), mk=$('lvMis'); mk.innerHTML=''; for(const x of ms){ const i=document.createElement('i'); if(x.done) i.className='on'; mk.appendChild(i); } mk.title=ms.filter(x=>x.done).length+' of '+ms.length+' missions';
  $('lvCount').textContent=(li+1)+' / '+lv.length;
  const dots=$('lvDots'); if(dots.children.length!==lv.length){ dots.innerHTML=''; lv.forEach(()=>dots.appendChild(document.createElement('i'))); dots.classList.toggle('many',lv.length>14); }
  [...dots.children].forEach((d,i)=>d.classList.toggle('on',i===li));
  const info=$('lvInfo'); info.classList.remove('swap','rev'); if(dir){ void info.offsetWidth; info.classList.add('swap'); if(dir<0) info.classList.add('rev'); }
}
function stepLevel(d){ if(!lv.length) return; li=(li+d+lv.length)%lv.length; renderLevel(d); }
/* the grid: every level at once, with its thumbnail, missions and best */
const thumbs={};
function thumbOf(m){ if(thumbs[m.id]) return thumbs[m.id]; const c=document.createElement('canvas'); c.width=192; c.height=108;
  try{ const x=c.getContext('2d'); x.imageSmoothingEnabled=true; x.drawImage(m.base,0,0,192,108); if(m.signs&&m.signs[0]){ x.globalCompositeOperation='lighter'; x.globalAlpha=.5; x.drawImage(m.signs[0].c,0,0,192,108); } }catch(e){}
  return thumbs[m.id]=c; }
function gridOpen(){ return !$('lvGrid').hidden; }
function setGrid(on){
  const g=$('lvGrid'), b=$('lvGridBtn'); g.hidden=!on; b.setAttribute('aria-expanded',on?'true':'false'); b.textContent=on?'Close':'All levels';
  for(const el of [$('lvPrev'),$('lvNext'),$('lvInfo'),$('lvDots')]) if(el) el.style.visibility=on?'hidden':'';
  if(!on){ b.focus({preventScroll:true}); return; }
  const w=$('lvGridW'); w.innerHTML='';
  lv.forEach((m,i)=>{ const t=document.createElement('button'); t.type='button'; t.className='lvt'+(i===li?' cur':''); t.setAttribute('role','listitem');
    const ms=NR.missions.forStage(m.id), done=ms.filter(x=>x.done).length; if(ms.length&&done===ms.length) t.classList.add('done');
    t.appendChild(thumbOf(m));
    const n=document.createElement('span'); n.className='tn'; n.textContent=String(i+1).padStart(2,'0'); t.appendChild(n);
    const nm=document.createElement('span'); nm.className='tname'; nm.textContent=m.name; t.appendChild(nm);
    const meta=document.createElement('span'); meta.className='tmeta'; const pips=document.createElement('span'); pips.className='lvmis'; for(const x of ms){ const d=document.createElement('i'); if(x.done) d.className='on'; pips.appendChild(d); }
    const bst=document.createElement('span'); bst.textContent='Best '+NR.game.bestFor(m.id); meta.appendChild(pips); meta.appendChild(bst); t.appendChild(meta);
    t.setAttribute('aria-label',m.name+', '+done+' of '+ms.length+' missions, best '+NR.game.bestFor(m.id));
    t.addEventListener('click',()=>{ const d=i>li?1:-1; li=i; setGrid(false); renderLevel(d); $('lvPlay').focus({preventScroll:true}); });
    w.appendChild(t); });
  const c=w.children[li]; if(c){ c.scrollIntoView({block:'center'}); c.focus({preventScroll:true}); }
}
$('lvGridBtn').addEventListener('click',()=>setGrid(!gridOpen()));
$('lvPrev').addEventListener('click',()=>stepLevel(-1));
$('lvNext').addEventListener('click',()=>stepLevel(1));
$('lvBack').addEventListener('click',()=>{ if(gridOpen()) setGrid(false); else show('main'); });
$('lvPlay').addEventListener('click',()=>{ loFrom='levels'; loMode='stage'; show('loadout'); });
let sx=null, sy=null;
screens.levels.addEventListener('pointerdown',e=>{ if(e.target.closest('button')||gridOpen()) return; sx=e.clientX; sy=e.clientY; });
screens.levels.addEventListener('pointerup',e=>{ if(sx==null) return; const dx=e.clientX-sx, dy=e.clientY-sy; sx=null; if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)) stepLevel(dx<0?1:-1); });
screens.levels.addEventListener('pointercancel',()=>{ sx=null; });

/* ---------- store ---------- */
let tab='outfit', sel=save.eq.outfit;
function openStore(){ sel=save.eq[tab]; renderStore(); }
function renderStore(){
  refreshCoins();
  document.querySelectorAll('#stTabs .tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
  const host=$('stItems'); host.innerHTML='';
  for(const it of ITEMS[tab]){
    const owned=save.owned[tab].includes(it.id), eq=save.eq[tab]===it.id;
    const b=document.createElement('button'); b.type='button'; b.className='item'+(owned?'':' locked'); b.setAttribute('aria-pressed',String(sel===it.id));
    const sw=document.createElement('span'); sw.className='sw'; for(const c of swatches(tab,it)){ const i=document.createElement('i'); i.style.background=c; sw.appendChild(i); }
    const nm=document.createElement('b'); nm.textContent=it.name;
    const st=document.createElement('span');
    if(eq){ st.className='st eq'; st.textContent='Equipped'; } else if(owned){ st.className='st own'; st.textContent='Owned'; } else if(it.mission){ st.className='st lock'; st.textContent=it.mission+' missions'; } else { st.className='coin'; st.textContent=it.price; }
    b.append(sw,nm,st);
    b.addEventListener('click',()=>{ sel=it.id; renderStore(); });
    host.appendChild(b);
  }
  const it=find(tab,sel); $('stName').textContent=it.name; $('stNote').textContent=it.note;
  const act=$('stAction'), owned=save.owned[tab].includes(it.id);
  act.disabled=false;
  if(save.eq[tab]===it.id){ act.textContent='Equipped'; act.disabled=true; }
  else if(owned) act.textContent='Equip';
  else if(it.mission){ act.textContent='Complete '+it.mission+' missions'; act.disabled=true; }
  else if(save.coins>=it.price) act.textContent='Buy for '+it.price;
  else { act.textContent='Need '+(it.price-save.coins)+' more'; act.disabled=true; }
}
$('stAction').addEventListener('click',()=>{
  const it=find(tab,sel); if(!it) return; const owned=save.owned[tab].includes(it.id);
  if(!owned){ if(it.mission||save.coins<it.price) return; save.coins-=it.price; save.owned[tab].push(it.id); if(NR.toast) NR.toast(it.name+' unlocked'); }
  save.eq[tab]=it.id; persist(); applyStyle(); renderStore(); $('stAction').focus();
});
document.querySelectorAll('#stTabs .tab').forEach(b=>b.addEventListener('click',()=>{ tab=b.dataset.tab; sel=save.eq[tab]; renderStore(); }));
$('stBack').addEventListener('click',()=>show('main'));

/* ---------- loadout ---------- */
let loFrom='main', loPick=null, loMode='stage';
function statDots(n){ return '◆'.repeat(Math.round(n))+'◇'.repeat(Math.max(0,3-Math.round(n))); }
function gearCard(kind,g){
  const open=gearOpen(g), on=save.loadout[kind]===g.id;
  const b=document.createElement('button'); b.type='button'; b.className='locard'+(open?'':' locked'); b.setAttribute('aria-pressed',String(on));
  const nm=document.createElement('b'); nm.textContent=g.name;
  const st=document.createElement('span'); st.className='lostat';
  st.textContent=open?Object.entries(g.stats).map(([k,v])=>k+' '+statDots(v)).join('  '):'Unlocks at '+g.at+(g.at===1?' mission':' missions');
  b.append(nm,st);
  b.addEventListener('click',()=>{ loPick={kind,g}; if(open){ save.loadout[kind]=g.id; persist(); } renderLoadout(); });
  return b;
}
/* hero cards are shared by the loadout and the dojo */
function heroCard(id,on,locked,onClick){
  const H=NR.HEROES[id], b=document.createElement('button'); b.type='button'; b.className='locard'+(locked?' locked':''); b.setAttribute('aria-pressed',String(!!on));
  const nm=document.createElement('b'); nm.textContent=H.name; const k=document.createElement('span'); k.className='hk'; k.textContent=H.kana; nm.appendChild(k);
  const st=document.createElement('span'); st.className='lostat'; st.textContent=locked?'Unlocks at '+heroAt(id)+' missions':H.role;
  b.append(nm,st); b.addEventListener('click',onClick); return b;
}
const JIN_KIT=[['Twin pistols','12 rounds. Hold to keep firing.'],['Wakizashi','Short, fast blade. Knocks bullets back.'],['Roll','Nothing hits you mid-roll. Finishes a reload.'],['Dead Eye','Marks up to 8 enemies on screen and fires.']];
function openLoadout(){ loPick=null; renderLoadout(); }
function renderLoadout(){
  const g=NR.game, tower=loMode==='tower'&&NR.modes;
  $('loMisBox').hidden=!!tower; $('loTowerBox').hidden=!tower;
  if(tower){
    const T=NR.modes.towerState(), P=NR.modes.towerPlan(g.stageIds());
    $('loStage').textContent='The Tower';
    $('toFloor').textContent='Floor '+P.n+(P.boss?' · Boss':'');
    $('toStage').textContent=g.nameOf(P.stage); $('toTwist').textContent=P.twist?NR.TWISTS[P.twist].name+': '+NR.TWISTS[P.twist].desc:'No twist on this floor.';
    const rows=[['Goal',NR.goalText(P.goal)],['Record',T.best?'floor '+T.best:'none yet'],['Checkpoint','floor '+T.check],['If you die','you fall '+NR.TOWER.fall+' floors'],['Clear it','+'+P.coins+' coins']];
    const ul=$('toList'); ul.innerHTML=''; for(const [k,v] of rows){ const li=document.createElement('li'); const b=document.createElement('b'); b.textContent=k+': '; li.append(b,document.createTextNode(v)); ul.appendChild(li); }
    const col=$('toTower'); col.innerHTML=''; const lo=Math.max(1,P.n-4), top=lo+9;
    for(let n=lo;n<=top;n++){ const i=document.createElement('i'); i.textContent=n; if(n<P.n) i.classList.add('done'); if(n===P.n) i.classList.add('now'); if(n%NR.TOWER.every===0) i.classList.add('boss'); if(n===T.check) i.classList.add('check'); col.appendChild(i); }
  } else {
    const m=g.stages().find(s=>s.id===g.stageId());
    $('loStage').textContent=m?m.name:'';
    const ul=$('loMissions'); ul.innerHTML='';
    const list=NR.missions.forStage(g.stageId());
    if(!list.length){ const li=document.createElement('li'); li.textContent='No missions on this level.'; ul.appendChild(li); }
    for(const x of list){ const li=document.createElement('li'); if(x.done) li.className='done'; const i=document.createElement('i'); const t=document.createElement('span'); t.textContent=x.text; li.append(i,t); ul.appendChild(li); }
    const n=doneCount(), nx=nextReward();
    $('loCount').textContent=n+' / '+NR.MISSION_TOTAL+' missions complete';
    if(nx){ $('loNext').textContent='Next unlock at '+nx.at+': '+rewardName(nx)+' ('+rewardKind(nx).toLowerCase()+')'; const prev=[...NR.REWARDS].reverse().find(r=>r.at<=n), base=prev?prev.at:0; $('loBar').style.width=Math.round(100*(n-base)/Math.max(1,nx.at-base))+'%'; }
    else { $('loNext').textContent='Every reward unlocked.'; $('loBar').style.width='100%'; }
  }
  const hh=$('loHeroes'); hh.innerHTML='';
  for(const id of Object.keys(NR.HEROES)){ const locked=!heroOpen(id);
    hh.appendChild(heroCard(id,save.loadout.hero===id,locked,()=>{ loPick={kind:'hero',id}; if(!locked){ save.loadout.hero=id; persist(); } renderLoadout(); })); }
  const hero=NR.loadout().hero, jin=hero==='jin';
  $('loAnaGear').hidden=jin; $('loJinGear').hidden=!jin;
  if(jin){ const k=$('loJinGear'); k.innerHTML=''; for(const [t,d] of JIN_KIT){ const c=document.createElement('div'); const b=document.createElement('b'); b.textContent=t; const sp=document.createElement('span'); sp.textContent=d; c.append(b,sp); k.appendChild(c); } }
  else { const hb=$('loBlades'), hg=$('loGuns'); hb.innerHTML=''; hg.innerHTML='';
    for(const b of NR.GEAR.blade) hb.appendChild(gearCard('blade',b));
    for(const x of NR.GEAR.gun) hg.appendChild(gearCard('gun',x)); }
  let desc;
  if(loPick&&loPick.kind==='hero'){ const H=NR.HEROES[loPick.id]; desc=(heroOpen(loPick.id)?'':'Locked. Try him in the Dojo. ')+H.name+': '+H.desc; }
  else if(jin) desc=NR.HEROES.jin.name+': '+NR.HEROES.jin.desc;
  else { const L=NR.loadout(), pick=loPick&&loPick.g?loPick.g:L.blade; desc=(loPick&&loPick.g&&!gearOpen(loPick.g)?'Locked. ':'')+pick.name+': '+pick.desc; }
  $('loDesc').textContent=desc;
  $('loStart').textContent=tower?'Climb':'Start';
  if(g.prepMusic) g.prepMusic(tower?NR.modes.towerPlan(g.stageIds()).stage:g.stageId());
}
$('loBack').addEventListener('click',()=>show(loFrom));
$('loStart').addEventListener('click',()=>{ if(NR.game.unlockAudio) NR.game.unlockAudio(); NR.game.play({mode:loMode==='tower'?'tower':'stage'}); });

/* missions on the pause and death screens */
NR.fillMissions=function(el,showNew){
  if(!el||!NR.game) return; el.innerHTML=''; const list=NR.game.mode()==='dojo'?[]:NR.missions.forStage(NR.game.mapId());
  for(const x of list){ const li=document.createElement('li'); if(x.done) li.className='done'; const i=document.createElement('i'); const t=document.createElement('span'); t.textContent=x.text; li.append(i,t);
    if(showNew&&x.fresh){ const n=document.createElement('em'); n.textContent='New'; li.appendChild(n); } el.appendChild(li); }
  el.hidden=!list.length;
};

/* ---------- keyboard ---------- */
addEventListener('keydown',e=>{
  if(!cur||NR.paused) return;
  const dr=$('drawer'); if(dr&&dr.classList.contains('open')) return;
  const k=e.key;
  if(cur==='levels'&&gridOpen()){ if(k==='Escape'||k==='Backspace'){ e.preventDefault(); setGrid(false); }
    else if(k.startsWith('Arrow')){ e.preventDefault(); const L=[...document.querySelectorAll('#lvGridW .lvt')]; let i=L.indexOf(document.activeElement); if(i<0) i=li;
      const cols=Math.max(1,Math.round($('lvGridW').clientWidth/(L[0]?L[0].offsetWidth:1))); i+=k==='ArrowRight'?1:k==='ArrowLeft'?-1:k==='ArrowDown'?cols:-cols; i=Math.max(0,Math.min(L.length-1,i)); L[i].focus(); L[i].scrollIntoView({block:'nearest'}); }
    return; }
  if(cur==='levels'&&(k==='g'||k==='G')){ e.preventDefault(); setGrid(true); return; }
  if(k==='Escape'||k==='Backspace'){ if(cur==='loadout'){ e.preventDefault(); show(loFrom); } else if(cur!=='main'){ e.preventDefault(); show('main'); } return; }
  if(cur==='loadout'&&k==='Enter'&&!e.target.closest('button')){ e.preventDefault(); $('loStart').click(); }
  if(cur==='main'&&(k==='ArrowDown'||k==='ArrowUp'||k==='s'||k==='w')){
    e.preventDefault(); const list=[...document.querySelectorAll('#mlist .mi:not([disabled])')];
    let i=list.indexOf(document.activeElement); i=i<0?0:(i+(k==='ArrowDown'||k==='s'?1:-1)+list.length)%list.length; list[i].focus();
  }
  if(cur==='levels'&&(k==='ArrowLeft'||k==='ArrowRight'||k==='a'||k==='d')){ e.preventDefault(); stepLevel(k==='ArrowLeft'||k==='a'?-1:1); }
  if(cur==='store'&&(k==='ArrowLeft'||k==='ArrowRight')&&!e.target.closest('.item')){ e.preventDefault(); const tabs=Object.keys(ITEMS); let i=tabs.indexOf(tab); i=(i+(k==='ArrowLeft'?-1:1)+tabs.length)%tabs.length; tab=tabs[i]; sel=save.eq[tab]; renderStore(); }
});

/* ---------- title screen: the first tap or key starts the music (browsers block sound before that) ---------- */
const root=document.documentElement; root.classList.add('splash');
let splashReady=false;
function closeSplash(){
  if(!splashReady||!root.classList.contains('splash')) return;
  if(NR.game&&NR.game.unlockAudio) NR.game.unlockAudio();
  root.classList.remove('splash'); show('main', true);
  const focusNew=()=>{ if(cur==='main'){ const b=$('miNew'); if(b) b.focus({preventScroll:true}); } };
  /* the opening cutscene plays once per launch, over the menu */
  if(NR.INTRO_ON&&NR.intro&&!NR.introPlayed){ NR.introPlayed=true; NR.intro.play(focusNew); } else setTimeout(focusNew,300);
}
$('splash').addEventListener('click',closeSplash);
addEventListener('keydown',e=>{ if(!root.classList.contains('splash')||NR.paused) return; if(e.key==='Tab') return; e.preventDefault(); e.stopPropagation(); closeSplash(); },true);

/* ---------- start-up: called by the game once maps and characters are loaded ---------- */
NR.onReady=function(){
  if(NR.charArt&&NR.charArt.hero&&!NR.charArtBase) NR.charArtBase={hero:NR.charArt.hero};
  applyStyle(); show('main', root.classList.contains('splash'));
  splashReady=true; const g=$('spGo'); g.textContent=NR.mobile?'Tap to start':'Press any key'; g.classList.add('ready');
};
NR.style={katana:find('katana',save.eq.katana),trail:find('trail',save.eq.trail),blood:find('blood',save.eq.blood)};
grantRewards(false); persist();
refreshCoins(); show('main');
})();
