/* Ana Katana: missions, weapons and the reward ladder (data only; menu.js owns saving and screens) */
(function(){
'use strict';
const NR=window.NR=window.NR||{};

/* Each test reads the stats of the current run (see mkStats in game.js). */
const C=(k,n)=>s=>(s.cause[k]||0)>=n;
NR.MISSIONS={
  sakura:[
    {id:'sak1',text:'Get 25 kills',test:s=>s.kills>=25},
    {id:'sak2',text:'Reach a 10 combo',test:s=>s.maxCombo>=10},
    {id:'sak3',text:'Kill 3 enemies with one special',test:s=>s.specialMax>=3}],
  station:[
    {id:'sta1',text:'Let the train hit 5 enemies',test:C('train',5)},
    {id:'sta2',text:'Deflect 5 bullets',test:s=>s.deflects>=5},
    {id:'sta3',text:'Get 30 kills',test:s=>s.kills>=30}],
  roof:[
    {id:'roo1',text:'Kill 6 enemies dropped by the gunship',test:s=>s.shipKills>=6},
    {id:'roo2',text:'Kill 3 gunmen with their own bullets',test:s=>s.shooterDeflectKills>=3},
    {id:'roo3',text:'Get 35 kills',test:s=>s.kills>=35}],
  harbor:[
    {id:'har1',text:'Crush 3 enemies with containers',test:C('crate',3)},
    {id:'har2',text:'Crush 2 enemies with one container',test:s=>s.crateMax>=2},
    {id:'har3',text:'Kill 5 enemies who step out of a container',test:s=>s.crateSpawnKills>=5}],
  shrine:[
    {id:'shr1',text:'Ring the bell with 4 enemies in range',test:s=>s.bellMax>=4},
    {id:'shr2',text:'Kill 10 enemies on the ice',test:s=>s.iceKills>=10},
    {id:'shr3',text:'Reach a 12 combo',test:s=>s.maxCombo>=12}],
  crossing:[
    {id:'cro1',text:'Let traffic hit 4 enemies',test:C('car',4)},
    {id:'cro2',text:'Hit 2 enemies with one rush of traffic',test:s=>s.carMax>=2},
    {id:'cro3',text:'Get 40 kills',test:s=>s.kills>=40}],
  club:[
    {id:'clu1',text:'Get 8 kills in the dark',test:s=>s.darkKills>=8},
    {id:'clu2',text:'Reach a 15 combo',test:s=>s.maxCombo>=15},
    {id:'clu3',text:'Get 30 kills',test:s=>s.kills>=30}],
  castle:[
    {id:'cas1',text:'Let the lasers cut 5 enemies',test:C('laser',5)},
    {id:'cas2',text:'Survive 5 laser grids',test:s=>s.lasersSurvived>=5},
    {id:'cas3',text:'Deflect 8 bullets',test:s=>s.deflects>=8}],
  mirrors:[
    {id:'mir1',text:'Break all 4 standing mirrors',test:s=>s.mirrorsBroken>=4},
    {id:'mir2',text:'Kill with a bullet bounced off a mirror',test:s=>s.bounceKills>=1},
    {id:'mir3',text:'Get 25 kills without cutting a copy',test:s=>s.kills>=25&&s.phantomsCut===0}],
  teahouse:[
    {id:'tea1',text:'Get 10 kills in silhouette',test:s=>s.silKills>=10},
    {id:'tea2',text:'Kill 4 enemies who drop from the balcony',test:s=>s.balconyKills>=4},
    {id:'tea3',text:'Reach a 20 combo',test:s=>s.maxCombo>=20}],
  village:[
    {id:'vil1',text:'Cut 3 raiders off their bikes',test:C('rider',3)},
    {id:'vil2',text:'Let the raiders run over 3 enemies',test:C('bike',3)},
    {id:'vil3',text:'Get 15 kills in the mud',test:s=>s.mudKills>=15}],
  bamboo:[
    {id:'bam1',text:'Crush 4 enemies with bamboo',test:C('bamboo',4)},
    {id:'bam2',text:'Crush 2 enemies with one stalk',test:s=>s.stalkMax>=2},
    {id:'bam3',text:'Kill 6 enemies who drop from the canopy',test:s=>s.canopyKills>=6}],
  corridor:[
    {id:'cor1',text:'Get 30 kills',test:s=>s.kills>=30},
    {id:'cor2',text:'Get 8 kills while a light is out',test:s=>s.outageKills>=8},
    {id:'cor3',text:'Reach a 25 combo',test:s=>s.maxCombo>=25}],
  lobby:[
    {id:'lob1',text:'Bring down 4 pillars',test:s=>s.pillarsBroken>=4},
    {id:'lob2',text:'Crush 3 enemies under pillars',test:C('pillar',3)},
    {id:'lob3',text:'Get 30 kills',test:s=>s.kills>=30}],
  hotel:[
    {id:'hot1',text:'Let the flood take 6 enemies',test:C('flood',6)},
    {id:'hot2',text:'Drown 3 enemies in one flood',test:s=>s.floodMax>=3},
    {id:'hot3',text:'Kill 5 enemies who step out of an elevator',test:s=>s.elevKills>=5}],
  vault:[
    {id:'vau1',text:'Crush 5 enemies with the boulder',test:C('ball',5)},
    {id:'vau2',text:'Crush 3 enemies with one boulder',test:s=>s.ballMax>=3},
    {id:'vau3',text:'Let the darts hit 5 enemies',test:C('dart',5)}],
  bathhouse:[
    {id:'bat1',text:'Let the steam boil 6 enemies',test:C('steam',6)},
    {id:'bat2',text:'Boil 3 enemies in one blast',test:s=>s.steamMax>=3},
    {id:'bat3',text:'Get 10 kills in the hot baths',test:s=>s.mudKills>=10}],
  kaiju:[
    {id:'kai1',text:'Let the kaiju stomp 5 enemies',test:C('stomp',5)},
    {id:'kai2',text:'Let the breath beam burn 4 enemies',test:C('beam',4)},
    {id:'kai3',text:'Crush 3 enemies with one stomp',test:s=>s.stompMax>=3}],
  highway:[
    {id:'hwy1',text:'Let the war rig run over 5 enemies',test:C('tanker',5)},
    {id:'hwy2',text:'Run over 3 enemies with one charge',test:s=>s.tankerMax>=3},
    {id:'hwy3',text:'Kill 6 raiders who jump off the rig',test:s=>s.rigKills>=6}],
  hillhouse:[
    {id:'hil1',text:'Get 8 kills while the lights are out',test:s=>s.darkKills>=8},
    {id:'hil2',text:'Kill 5 enemies from the basement',test:s=>s.bunkerKills>=5},
    {id:'hil3',text:'Get 30 kills',test:s=>s.kills>=30}],
  waveplanet:[
    {id:'wav1',text:'Let the wave take 8 enemies',test:C('tide',8)},
    {id:'wav2',text:'Survive 3 waves',test:s=>s.wavesSurvived>=3},
    {id:'wav3',text:'Let one wave take 5 enemies',test:s=>s.tideMax>=5}],
  freeport:[
    {id:'frp1',text:'Turn time back 3 times',test:s=>s.inversions>=3},
    {id:'frp2',text:'Get 10 kills while time runs backward',test:s=>s.invKills>=10},
    {id:'frp3',text:'Let 4 gunmen catch their own bullets',test:C('inverted',4)}],
  noir:[
    {id:'noi1',text:'Kill 5 enemies marked in red',test:s=>s.markKills>=5},
    {id:'noi2',text:'Get 6 kills while the lightning holds them',test:s=>s.boltKills>=6},
    {id:'noi3',text:'Get 30 kills',test:s=>s.kills>=30}],
  garden:[
    {id:'gar1',text:'Let the kangaroo flatten 5 enemies',test:C('roo',5)},
    {id:'gar2',text:'Get 8 kills in the white smoke',test:s=>s.smokeKills>=8},
    {id:'gar3',text:'Let one kangaroo flatten 3 enemies',test:s=>s.rooMax>=3}],
  tunnel:[
    {id:'tun1',text:'Get 10 kills in night vision',test:s=>s.nvKills>=10},
    {id:'tun2',text:'Kill 5 enemies who drop down the ladder',test:s=>s.ladderKills>=5},
    {id:'tun3',text:'Get 30 kills',test:s=>s.kills>=30}],
  ward:[
    {id:'wrd1',text:'Get 8 kills while the power is out',test:s=>s.darkKills>=8},
    {id:'wrd2',text:'Kill 10 inmates',test:s=>s.cellKills>=10},
    {id:'wrd3',text:'Kill 4 enemies blinded by the lighthouse',test:s=>s.blindKills>=4}],
  garage:[
    {id:'gag1',text:'Let the getaway car hit 5 enemies',test:C('getaway',5)},
    {id:'gag2',text:'Kill 8 enemies blinded by the headlights',test:s=>s.blindKills>=8},
    {id:'gag3',text:'Kill 5 enemies who ride down the elevator',test:s=>s.liftKills>=5}],
  temple:[
    {id:'tem1',text:'Crush 6 enemies with rolling stones',test:C('stone',6)},
    {id:'tem2',text:'Crush 3 enemies with one stone',test:s=>s.stoneMax>=3},
    {id:'tem3',text:'Get 8 kills during the total eclipse',test:s=>s.darkKills>=8}],
  motel:[
    {id:'mot1',text:'Cut down the stranger',test:s=>s.strangerKills>=1},
    {id:'mot2',text:'Get 10 kills while they are slowed',test:s=>s.headsKills>=10},
    {id:'mot3',text:'Get 30 kills',test:s=>s.kills>=30}],
  prison:[
    {id:'pri1',text:'Let the towers shoot 6 enemies',test:C('tower',6)},
    {id:'pri2',text:'Slip out of 5 lock-ons aimed at you',test:s=>s.lockDodges>=5},
    {id:'pri3',text:'Get 30 kills',test:s=>s.kills>=30}],
  camper:[
    {id:'cam1',text:'Gas 8 enemies with the barrels',test:C('toxic',8)},
    {id:'cam2',text:'Gas 3 enemies with one barrel',test:s=>s.toxMax>=3},
    {id:'cam3',text:'Get 30 kills',test:s=>s.kills>=30}],
  trading:[
    {id:'trd1',text:'Kill 8 enemies while they grab cash',test:s=>s.greedKills>=8},
    {id:'trd2',text:'Get 10 kills during a crash',test:s=>s.crashKills>=10},
    {id:'trd3',text:'Get 30 kills',test:s=>s.kills>=30}],
  frontier:[
    {id:'fro1',text:'Get 6 kills during the quick draw',test:s=>s.drawKills>=6},
    {id:'fro2',text:'Let the wagon run over 4 enemies',test:C('wagon',4)},
    {id:'fro3',text:'Get 30 kills',test:s=>s.kills>=30}],
  diner:[
    {id:'din1',text:'Freeze 4 enemies with one opening',test:s=>s.caseMax>=4},
    {id:'din2',text:'Kill 10 frozen enemies',test:s=>s.goldKills>=10},
    {id:'din3',text:'Get 30 kills',test:s=>s.kills>=30}]
};
NR.MISSION_TOTAL=Object.values(NR.MISSIONS).reduce((n,l)=>n+l.length,0);

/* Weapons. reach/cone/cd drive the slash; shots/recharge/pellets drive the gun. */
NR.GEAR={
  blade:[
    {id:'tachi',name:'Tachi',desc:'Balanced reach and speed. The blade you started with.',reach:27,cd:.22,cone:1.15,r:23,stats:{Reach:2,Speed:2},at:0},
    {id:'nodachi',name:'Nodachi',desc:'A long field sword. Much more reach, slower swing.',reach:38,cd:.36,cone:1.3,r:31,stats:{Reach:3,Speed:1},at:3},
    {id:'twin',name:'Twin Fangs',desc:'Two short blades. Very fast, but you have to get close.',reach:21,cd:.11,cone:1.0,r:17,twin:true,stats:{Reach:1,Speed:3},at:7},
    {id:'kaze',name:'Kaze',desc:'Every swing also sends a cutting wave forward through everything in its path.',reach:26,cd:.3,cone:1.15,r:23,wave:true,stats:{Reach:2,Speed:1,Wave:3},at:16}
  ],
  gun:[
    {id:'type3',name:'Type-3',desc:'3 shots. Reloads one every 3 seconds.',shots:3,recharge:3.2,pellets:1,spread:0,life:1.2,speed:380,stats:{Shots:2,Range:3},at:0},
    {id:'scatter',name:'Scattergun',desc:'2 shells. Each one fires 5 pellets in a wide spread, at short range.',shots:2,recharge:4.5,pellets:5,spread:.5,life:.36,speed:360,stats:{Shots:1,Range:1,Spread:3},at:1},
    {id:'hachi',name:'Hachi-5',desc:'5 shots and a faster reload. Same single bullet.',shots:5,recharge:2.5,pellets:1,spread:0,life:1.2,speed:400,stats:{Shots:3,Range:3},at:10}
  ]
};

/* Everything missions unlock, in order. Cosmetics listed here appear in the store as mission rewards. */
NR.REWARDS=[
  {at:1,kind:'gun',id:'scatter'},
  {at:3,kind:'blade',id:'nodachi'},
  {at:4,kind:'hero',id:'jin'},
  {at:5,kind:'outfit',id:'kage'},
  {at:7,kind:'blade',id:'twin'},
  {at:10,kind:'gun',id:'hachi'},
  {at:13,kind:'trail',id:'prism'},
  {at:16,kind:'blade',id:'kaze'},
  {at:20,kind:'outfit',id:'hannya'},
  {at:25,kind:'katana',id:'ryujin'},
  {at:30,kind:'trail',id:'ember'},
  {at:39,kind:'outfit',id:'kensei'},
  {at:48,kind:'katana',id:'raijin'},
  {at:56,kind:'blood',id:'holo'},
  {at:65,kind:'trail',id:'uv'},
  {at:75,kind:'outfit',id:'akuma'},
  {at:88,kind:'katana',id:'tsuki'},
  {at:102,kind:'outfit',id:'legend'}
];
NR.REWARD_ITEMS={
  outfit:[
    {id:'kage',name:'Kage',note:'Shadow violet with a magenta edge',mission:5,jacket:[78,58,128],accentHue:270,rimHue:120},
    {id:'hannya',name:'Hannya',note:'Jade jacket, cream scarf',mission:20,jacket:[70,196,160],accentTint:[250,236,214],rimHue:-150},
    {id:'kensei',name:'Kensei',note:'Black and gold. For 39 missions.',mission:39,jacket:[44,42,54],accentTint:[255,200,70],rimHue:-150},
    {id:'akuma',name:'Akuma',note:'Dried-blood jacket, a scarf like a fresh cut. For 75 missions.',mission:75,jacket:[96,26,40],accentTint:[255,58,82],rimHue:-150},
    {id:'legend',name:'Legend',note:'White and gold. For every single mission.',mission:102,jacket:[250,244,230],accentTint:[255,200,70],rimHue:-150}
  ],
  katana:[
    {id:'ryujin',name:'Ryujin',note:'Dragon jade.',mission:25,core:'#eafff4',edge:'rgba(40,255,170,.6)',light:[120,255,200]},
    {id:'raijin',name:'Raijin',note:'Thunder yellow. For 48 missions.',mission:48,core:'#fffbe0',edge:'rgba(255,235,70,.62)',light:[255,240,140]},
    {id:'tsuki',name:'Tsukuyomi',note:'Cold moonlight. For 88 missions.',mission:88,core:'#f4f7ff',edge:'rgba(160,185,255,.6)',light:[190,205,255]}
  ],
  trail:[
    {id:'prism',name:'Prism',note:'Every afterimage a different color.',mission:13,color:'#c08cff',hues:true},
    {id:'ember',name:'Ember',note:'A trail of burning orange.',mission:30,color:'#ff7a2a'},
    {id:'uv',name:'Ultraviolet',note:'Blacklight ghosts. For 65 missions.',mission:65,color:'#7a5cff'}
  ],
  blood:[
    {id:'holo',name:'Hologram',note:'They were never really there. For 56 missions.',mission:56,splat:['#62ffb0','#2ad890','#13906a','#a8ffd8'],pool:['rgba(6,70,50,.9)','rgba(40,210,150,.85)'],drop:'#40f0a0',glow:'#80ffc8',light:[90,255,180]}
  ]
};

/* ---------- playable characters ---------- */
NR.HEROES={
  ana:{id:'ana',name:'Ana',kana:'アナ',role:'Katana',desc:'Cuts anything in reach, slashes bullets back at the shooter, carries a small gun for emergencies.',
    buttons:{slash:'CUT',gun:'GUN',dash:'DASH',sp:'SP'}},
  jin:{id:'jin',name:'Jin',kana:'ジン',role:'Gunslinger',desc:'Two pistols, 12 rounds, hold to keep firing. A short wakizashi for anyone who gets close and for knocking bullets back. Rolling while he reloads finishes the reload. Special: Dead Eye marks everyone on screen and fires.',
    buttons:{slash:'FIRE',gun:'BLADE',dash:'ROLL',sp:'SP'},
    pistols:{mag:12,rate:.13,reload:1.15,speed:430,life:.72,spread:.05},
    blade:{reach:22,cd:.2,cone:1.3,r:18}}
};

/* ---------- twists: shared by the daily challenge and the tower ---------- */
NR.TWISTS={
  gun:{name:'Gun only',desc:'No blade. Your gun reloads much faster.'},
  blade:{name:'Blade only',desc:'No gun. Cut or die.'},
  fast:{name:'Double speed',desc:'Everything runs twice as fast. You too.'},
  horde:{name:'Horde',desc:'More of them, arriving twice as fast.'},
  gunmen:{name:'Gunmen only',desc:'Every enemy carries a gun.'},
  heavy:{name:'Heavy hitters',desc:'Lots of heavies from the start. They take 3 hits.'},
  dark:{name:'Blackout',desc:'The power is out. Only neon and your own light.'},
  charge:{name:'Overcharge',desc:'Your special charges three times faster.'},
  tight:{name:'Tight quarters',desc:'A laser fence closes the arena in.'},
  rush:{name:'90-second rush',desc:'As many kills as you can in 90 seconds.'}
};
const TOWER_TW=['gun','blade','fast','horde','gunmen','heavy','dark','charge','tight'];
const DAILY_TW=['gun','blade','fast','horde','gunmen','heavy','dark','charge','tight','rush'];
function hash(n){ n|=0; n=n+0x6D2B79F5|0; let t=Math.imul(n^n>>>15,1|n); t=t+Math.imul(t^t>>>7,61|t)^t; return (t^t>>>14)>>>0; }
NR.hash=hash;

/* The Tower: every floor is one of the stages with a goal and (from floor 2) a twist.
   Every 5th floor is a boss floor and a checkpoint. Dying drops you 3 floors, never below the last checkpoint. */
NR.TOWER={fall:3,every:5};
NR.towerFloor=function(n,ids){
  const h=hash(n*7919+13), boss=n%NR.TOWER.every===0;
  const stage=ids[(n*5+3)%ids.length];
  let twist=n===1?null:TOWER_TW[h%TOWER_TW.length];
  if(boss&&n<15) twist=null;
  let goal;
  if(boss) goal={type:'boss',hp:8+Math.floor(n/5)*2,n:Math.min(30,6+n)};
  else if(n%3===0) goal={type:'survive',t:Math.min(60,24+n*1.5|0)};
  else goal={type:'kill',n:Math.min(40,6+Math.round(n*1.4))};
  return {n,stage,twist,goal,boss,heat:Math.min(40,(n-1)*2),coins:4+n*2};
};
NR.goalText=function(g){ return g.type==='boss'?'Kill the Oni Shogun':g.type==='survive'?'Survive '+g.t+' seconds':'Get '+g.n+' kills'; };

/* The daily challenge: same stage, twist and hero for everyone, changing at midnight UTC */
NR.dayKey=function(d){ d=d||new Date(); return d.toISOString().slice(0,10); };
NR.dailyPlan=function(key,ids){
  const [y,m,d]=key.split('-').map(Number), h=hash(y*10000+m*100+d);
  return {key,stage:ids[h%ids.length],twist:DAILY_TW[hash(h)%DAILY_TW.length],hero:hash(h+7)%3===0?'jin':'ana'};
};

/* Google Play leaderboard IDs: paste them from Play Console > Play Games Services > Leaderboards.
   Empty IDs just keep scores on the device. */
NR.LEADERBOARDS={daily:'',tower:'',stage:{}};
})();
