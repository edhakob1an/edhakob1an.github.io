/* Ana Katana: user asset slots. Cut out, shrink to game pixels, auto-glow maps. */
(function(){
'use strict';
const NR=window.NR, W=NR.W, H=NR.H, cv=NR.cv;
const $=id=>document.getElementById(id);
NR.userAssets={};
const KEY='neon-ronin-assets-v1';
const SLOTS=[
  {id:'map',label:'Arena map',hint:'Adds a level called Your map. Upload a wide 16:9 top-down map; bright neon in the image glows and lights the floor.',h:0},
  {id:'hero',label:'Ana',hint:'Built-in: your ronin. Full body, facing right.',h:27},
  {id:'jin',label:'Jin',hint:'The gunslinger. Built-in art is a placeholder until his sprites are in. Full body, facing right.',h:27},
  {id:'grunt',label:'Thug',hint:'Built-in: your mohawk thug. Melee enemy, facing right.',h:27},
  {id:'shooter',label:'Gunman',hint:'Built-in: your suited gunman. Ranged enemy, facing right.',h:27},
  {id:'tank',label:'Heavy',hint:'Built-in: your cyborg bruiser. Takes 3 hits.',h:34}
];
const store={};

function loadURL(url){ return new Promise((res,rej)=>{ const im=new Image(); im.onload=()=>res(im); im.onerror=()=>rej(new Error('That file could not be read as an image.')); im.src=url; }); }
function readFile(f){ return new Promise((res,rej)=>{ const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.onerror=()=>rej(new Error('That file could not be opened.')); fr.readAsDataURL(f); }); }
function scaleTo(src,sx,sy,sw,sh,tw,th){
  let c=cv(sw,sh); c.getContext('2d').drawImage(src,sx,sy,sw,sh,0,0,sw,sh);
  while(c.width>tw*2||c.height>th*2){ const n=cv(Math.max(tw,Math.ceil(c.width/2)),Math.max(th,Math.ceil(c.height/2))), x=n.getContext('2d'); x.imageSmoothingEnabled=true; x.imageSmoothingQuality='high'; x.drawImage(c,0,0,n.width,n.height); c=n; }
  const o=cv(tw,th), x=o.getContext('2d'); x.imageSmoothingEnabled=true; x.imageSmoothingQuality='high'; x.drawImage(c,0,0,tw,th); return o;
}
function removeBg(c){
  const x=c.getContext('2d'), w=c.width, h=c.height, img=x.getImageData(0,0,w,h), p=img.data;
  const at=(i,j)=>(j*w+i)*4, keys=[at(0,0),at(w-1,0),at(0,h-1),at(w-1,h-1),at(w>>1,0)].map(k=>[p[k],p[k+1],p[k+2]]);
  const near=k=>{ if(p[k+3]<24) return true; for(const c2 of keys){ const dr=p[k]-c2[0], dg=p[k+1]-c2[1], db=p[k+2]-c2[2]; if(dr*dr+dg*dg+db*db<5200) return true; } return false; };
  const seen=new Uint8Array(w*h), q=new Int32Array(w*h); let qh=0, qt=0;
  const push=(i,j)=>{ const n=j*w+i; if(seen[n]) return; seen[n]=1; if(near(n*4)) q[qt++]=n; };
  for(let i=0;i<w;i++){ push(i,0); push(i,h-1); } for(let j=0;j<h;j++){ push(0,j); push(w-1,j); }
  while(qh<qt){ const n=q[qh++], i=n%w, j=(n/w)|0; p[n*4+3]=0; if(i>0) push(i-1,j); if(i<w-1) push(i+1,j); if(j>0) push(i,j-1); if(j<h-1) push(i,j+1); }
  x.putImageData(img,0,0);
}
function bbox(c){
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let x0=1e9,y0=1e9,x1=-1,y1=-1;
  for(let j=0;j<c.height;j++) for(let i=0;i<c.width;i++) if(d[(j*c.width+i)*4+3]>40){ if(i<x0)x0=i; if(i>x1)x1=i; if(j<y0)y0=j; if(j>y1)y1=j; }
  return x1<0?null:{x0,y0,x1,y1};
}
function harden(c){ const x=c.getContext('2d'), img=x.getImageData(0,0,c.width,c.height), d=img.data; for(let i=3;i<d.length;i+=4) d[i]=d[i]>=110?255:0; x.putImageData(img,0,0); }

function processChar(im,slot,cut){
  const s=Math.min(1,768/Math.max(im.width,im.height)); const src=scaleTo(im,0,0,im.width,im.height,Math.max(1,Math.round(im.width*s)),Math.max(1,Math.round(im.height*s)));
  const ar=src.width/src.height, n=ar>=1.8?Math.max(2,Math.min(12,Math.round(ar))):1, fw=Math.floor(src.width/n);
  const frames=[]; for(let i=0;i<n;i++){ const f=cv(fw,src.height); f.getContext('2d').drawImage(src,i*fw,0,fw,src.height,0,0,fw,src.height); if(cut) removeBg(f); frames.push(f); }
  let u=null; for(const f of frames){ const b=bbox(f); if(!b) continue; u=u?{x0:Math.min(u.x0,b.x0),y0:Math.min(u.y0,b.y0),x1:Math.max(u.x1,b.x1),y1:Math.max(u.y1,b.y1)}:b; }
  if(!u) throw new Error('Nothing was left after removing the background. Try turning off "Remove background".');
  const bw=u.x1-u.x0+1, bh=u.y1-u.y0+1, th=slot.h*NR.RS, tw=Math.max(2,Math.min(120,Math.round(bw*th/bh)));
  const out=frames.map(f=>{ const o=scaleTo(f,u.x0,u.y0,bw,bh,tw,th); harden(o); return o; });
  return {frames:out,flipped:out.map(NR.flip),res:NR.RS};
}
function processMap(im){
  const RS=NR.RS, BW=W*RS, BH=H*RS;
  const s=Math.max(BW/im.width,BH/im.height), sw=BW/s, sh=BH/s;
  const base=scaleTo(im,(im.width-sw)/2,(im.height-sh)/2,sw,sh,BW,BH);
  const d=base.getContext('2d').getImageData(0,0,BW,BH).data;
  const emit=cv(BW,BH), ex=emit.getContext('2d'), ed=ex.createImageData(BW,BH), e=ed.data;
  const G=12*RS, gw=Math.ceil(BW/G), gh=Math.ceil(BH/G), cells=new Float32Array(gw*gh*4);
  for(let j=0;j<BH;j++) for(let i=0;i<BW;i++){
    const k=(j*BW+i)*4, r=d[k], g=d[k+1], b=d[k+2], mx=Math.max(r,g,b), mn=Math.min(r,g,b), sat=mx?(mx-mn)/mx:0;
    const em=Math.max(Math.min(1,Math.max(0,(mx-165)/70))*Math.min(1,Math.max(0,(sat-.3)/.35)), mx>222?Math.min(.75,(mx-222)/30*.75):0);
    if(em>.02){ e[k]=r; e[k+1]=g; e[k+2]=b; e[k+3]=em*255; const c=((j/G|0)*gw+(i/G|0))*4; cells[c]+=r*em; cells[c+1]+=g*em; cells[c+2]+=b*em; cells[c+3]+=em; }
  }
  ex.putImageData(ed,0,0);
  const lights=[];
  for(let cy=0;cy<gh;cy++) for(let cx=0;cx<gw;cx++){
    const c=(cy*gw+cx)*4, wgt=cells[c+3]/(RS*RS); if(wgt<10) continue;
    const r=cells[c]/cells[c+3], g=cells[c+1]/cells[c+3], b=cells[c+2]/cells[c+3], m=Math.max(r,g,b)||1;
    lights.push({x:(cx+.5)*12,y:(cy+.5)*12+8,r:34+Math.min(26,wgt*.4),c:[r/m*255|0,g/m*255|0,b/m*255|0],i:Math.min(.75,.25+wgt/120),w:wgt});
  }
  lights.sort((a,b)=>b.w-a.w);
  return {base,signs:[{x:0,y:0,c:emit,w:W,h:H,flick:0,ph:0}],lights:lights.slice(0,30),solids:[],props:[],crowd:false,user:true};
}

function save(){ try{ localStorage.setItem(KEY,JSON.stringify(store)); }catch(e){ status('Saved for this session only. The browser would not store these images.'); } }
function status(t){ const el=$('status'); if(el) el.textContent=t; }
async function apply(id,data){
  const slot=SLOTS.find(s=>s.id===id);
  if(id==='map'){ const im=await loadURL(data.src); NR.userAssets.map=processMap(im); }
  else { const ims=await Promise.all(data.frames.map(loadURL)); const frames=ims.map(im=>{ const c=cv(im.width,im.height); c.getContext('2d').drawImage(im,0,0); return c; }); NR.userAssets[id]={frames,flipped:frames.map(NR.flip),res:data.res||1}; }
  preview(slot);
}
async function upload(slot,file){
  status('Processing '+slot.label.toLowerCase()+'…');
  try{
    const url=await readFile(file), im=await loadURL(url);
    if(slot.id==='map'){ const m=processMap(im); NR.userAssets.map=m; store.map={src:m.base.toDataURL('image/png')}; if(NR.applyMap) NR.applyMap(); }
    else { const cut=$('cut-'+slot.id).checked; const res=processChar(im,slot,cut); NR.userAssets[slot.id]=res; store[slot.id]={frames:res.frames.map(c=>c.toDataURL('image/png')),cut,res:res.res}; }
    save(); preview(slot);
    const n=slot.id==='map'?0:NR.userAssets[slot.id].frames.length;
    status(slot.label+' updated'+(n>1?` with ${n} animation frames.`:'.'));
  }catch(e){ status(e.message||'That image could not be used.'); }
}
function clear(slot){
  delete NR.userAssets[slot.id]; delete store[slot.id]; save();
  if(slot.id==='map'&&NR.applyMap) NR.applyMap();
  preview(slot); status(slot.label+' reset to the built-in art.');
}
function preview(slot){
  const box=$('pv-'+slot.id); if(!box) return; box.innerHTML='';
  const st=$('st-'+slot.id), ua=NR.userAssets[slot.id];
  if(st){ st.textContent=ua?'Yours':'Built-in'; st.classList.toggle('def',!ua); }
  if(!ua) return;
  const src=slot.id==='map'?ua.base:ua.frames[0];
  const c=cv(src.width,src.height); c.getContext('2d').drawImage(src,0,0);
  const k=slot.id==='map'?76/src.width:Math.max(1,Math.floor(70/Math.max(src.width,src.height)));
  c.style.width=Math.round(src.width*k)+'px'; c.style.height=Math.round(src.height*k)+'px'; box.appendChild(c);
}
function buildUI(){
  const host=$('slots'); if(!host) return;
  for(const s of SLOTS){
    const row=document.createElement('div'); row.className='slot'+(s.id==='map'?' map':'');
    row.innerHTML=`<div class="pv" id="pv-${s.id}"></div><div class="info"><h3>${s.label} <span class="state def" id="st-${s.id}">Built-in</span></h3><div class="hint">${s.hint}</div>
      <div class="row"><label class="btn up">Upload<input id="file-${s.id}" type="file" accept="image/*"></label>
      ${s.id==='map'?'':`<label class="chk"><input type="checkbox" id="cut-${s.id}" checked>Remove background</label>`}
      <button class="btn" type="button" id="clr-${s.id}">Reset</button></div></div>`;
    host.appendChild(row);
    $('file-'+s.id).addEventListener('change',ev=>{ const f=ev.target.files&&ev.target.files[0]; if(f) upload(s,f); ev.target.value=''; });
    $('clr-'+s.id).addEventListener('click',()=>clear(s));
    row.addEventListener('dragover',ev=>{ ev.preventDefault(); row.style.borderColor='var(--cyan)'; });
    row.addEventListener('dragleave',()=>{ row.style.borderColor=''; });
    row.addEventListener('drop',ev=>{ ev.preventDefault(); row.style.borderColor=''; const f=ev.dataTransfer.files&&ev.dataTransfer.files[0]; if(f) upload(s,f); });
  }
  const dr=$('drawer');
  let opener=null;
  const open=v=>{ dr.classList.toggle('open',v); dr.setAttribute('aria-hidden',String(!v)); if(NR.setPause) NR.setPause('drawer',v); else NR.paused=v; if(v){ opener=document.activeElement; $('btnClose').focus(); } else if(opener&&opener.focus) opener.focus(); };
  NR.openAssets=()=>open(true);
  $('btnClose').addEventListener('click',()=>open(false));
  addEventListener('keydown',e=>{ if(e.key==='Escape'&&dr.classList.contains('open')) open(false); });
}
NR.Assets={
  async restore(){
    let saved=null; try{ saved=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){}
    if(saved&&typeof saved==='object'){
      for(const id of Object.keys(saved)){ if(!SLOTS.some(s=>s.id===id)) continue; try{ await apply(id,saved[id]); store[id]=saved[id]; const cb=$('cut-'+id); if(cb&&saved[id].cut===false) cb.checked=false; }catch(e){} }
    }
  }
};
buildUI();
})();
