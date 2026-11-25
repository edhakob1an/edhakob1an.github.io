/* Ana Katana: back up and restore every save (coins, missions, tower, daily, settings, custom art) as one file.
   Shown in the home-screen web app, where deleting the icon would otherwise delete the saves. */
(function(){
'use strict';
const NR=window.NR=window.NR||{};
const $=id=>document.getElementById(id);
const OURS=k=>/^(ana-katana-|neon-ronin-)/.test(k);
const row=$('setSaves'); if(!row) return;
if(!NR.webapp){ row.hidden=true; return; }
row.hidden=false;

function collect(){ const data={}; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(OURS(k)) data[k]=localStorage.getItem(k); } }catch(e){} return {game:'ana-katana',v:1,date:new Date().toISOString(),data}; }
async function backup(){
  const d=new Date(), stamp=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const name='ana-katana-save-'+stamp+'.json', file=new File([JSON.stringify(collect())],name,{type:'application/json'});
  try{ if(navigator.canShare&&navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:'Ana Katana save'}); return; } }
  catch(e){ if(e&&e.name==='AbortError') return; }
  const url=URL.createObjectURL(file), a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000); if(NR.toast) NR.toast('Save file downloaded');
}
function restore(text){
  let s=null; try{ s=JSON.parse(text); }catch(e){}
  if(!s||s.game!=='ana-katana'||!s.data||typeof s.data!=='object'){ if(NR.toast) NR.toast('That file is not an Ana Katana save'); return; }
  const when=s.date?new Date(s.date).toLocaleDateString():'an unknown date';
  if(!confirm('Replace everything on this phone with the save from '+when+'?')) return;
  try{ const old=[]; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(OURS(k)) old.push(k); } old.forEach(k=>localStorage.removeItem(k));
    for(const k in s.data) if(OURS(k)) localStorage.setItem(k,String(s.data[k])); }
  catch(e){ if(NR.toast) NR.toast('Could not restore: storage is full or blocked'); return; }
  location.reload();
}
$('bkExport').addEventListener('click',backup);
$('bkImport').addEventListener('click',()=>$('bkFile').click());
$('bkFile').addEventListener('change',e=>{ const f=e.target.files&&e.target.files[0]; e.target.value=''; if(!f) return; f.text().then(restore).catch(()=>NR.toast&&NR.toast('Could not read that file')); });
})();
