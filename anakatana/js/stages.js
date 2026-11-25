/* Ana Katana: stage configs built from your Nano Banana art, plus the image-map loader */
(function(){
'use strict';
const NR=window.NR, W=NR.W, H=NR.H, RS=NR.RS, cv=NR.cv;
const CY=[60,230,255], RED=[255,50,90], PINK=[255,130,215], PAPER=[255,195,228], VEND=[150,232,255], STRIP=[190,235,255], WARM=[255,190,110];

NR.SAKURA={
  id:'sakura', name:'Sakura Park', tag:'Sakura Park · 2084',
  blurb:'The syndicate has you cornered under the cherry trees. They come through the shrine gate and the fence. One cut kills them. One hit kills you.',
  base:'maps/sakura.webp', glow:'maps/sakura-glow.png',
  poly:[[122,84],[318,84],[324,100],[380,100],[380,174],[78,174],[80,156],[96,128],[110,104]],
  start:[232,136],
  spawns:[{x:240,y:72,ex:240,ey:96,w:3,gate:true},{x:234,y:226,ex:234,ey:166,w:3},{x:398,y:118,ex:370,ey:118,w:2},{x:398,y:156,ex:370,ey:156,w:2}],
  gate:{x:240,y:56}, pond:{x:342,y:72,w:38,h:22},
  lights:[
    {x:104,y:78,r:40,c:CY,i:.75},{x:94,y:104,r:40,c:CY,i:.75},{x:78,y:138,r:40,c:CY,i:.7},
    {x:240,y:64,r:56,c:RED,i:.7},{x:240,y:92,r:40,c:RED,i:.3},
    {x:277,y:64,r:34,c:PINK,i:.6},{x:311,y:64,r:34,c:PINK,i:.6},{x:358,y:86,r:46,c:CY,i:.55},{x:279,y:178,r:58,c:VEND,i:.85},
    {x:98,y:178,r:34,c:PAPER,i:.5},{x:138,y:178,r:34,c:PAPER,i:.5},{x:178,y:178,r:34,c:PAPER,i:.5},{x:318,y:178,r:34,c:PAPER,i:.5},{x:352,y:178,r:34,c:PAPER,i:.5},
    {x:155,y:62,r:44,c:PINK,i:.4},{x:195,y:62,r:44,c:PINK,i:.4},{x:40,y:160,r:48,c:PINK,i:.45},{x:365,y:58,r:44,c:PINK,i:.35},{x:70,y:80,r:40,c:[170,100,255],i:.35}
  ],
  petals:true
};

const turnstiles=[]; for(let x=64;x<=328;x+=24) if(x<176||x>210) turnstiles.push({x,y:188,r:22,c:CY,i:.42});
NR.STATION={
  id:'station', name:'Last Train', tag:'Last Train · 2084',
  blurb:'Platform 3, after midnight. Every train that pulls in is full of syndicate. One cut kills them. One hit kills you.',
  base:'maps/station.webp', glow:'maps/station-glow.png',
  poly:[[48,80],[352,80],[356,122],[330,128],[328,182],[22,182],[30,150],[40,112]],
  start:[190,132],
  spawns:[{x:192,y:226,ex:192,ey:172,w:3},{track:true,w:2}],
  lights:[
    {x:44,y:92,r:44,c:CY,i:.7},{x:30,y:132,r:44,c:[90,255,210],i:.6},{x:40,y:76,r:46,c:CY,i:.45},
    {x:70,y:96,r:52,c:STRIP,i:.3},{x:130,y:96,r:52,c:STRIP,i:.3},{x:190,y:96,r:52,c:STRIP,i:.3},{x:250,y:96,r:52,c:STRIP,i:.3},{x:310,y:96,r:52,c:STRIP,i:.3},
    {x:100,y:74,r:34,c:CY,i:.4},{x:145,y:74,r:34,c:[190,110,255],i:.4},{x:195,y:74,r:34,c:CY,i:.4},{x:232,y:74,r:34,c:PINK,i:.4},{x:290,y:74,r:34,c:CY,i:.35},
    {x:340,y:150,r:52,c:WARM,i:.85},{x:192,y:196,r:30,c:CY,i:.4}
  ].concat(turnstiles),
  train:{img:'maps/train.png',open:'maps/train-open.png',glow:'maps/train-glow.png',openGlow:'maps/train-open-glow.png',w:259,h:58,y:63,stopX:66,doors:[.1036,.3713,.5444,.7885]},
  petals:false
};

const rail=[38,82,122,172,222,272,310].map(x=>({x,y:186,r:22,c:[255,40,60],i:.55}));
NR.ROOF={
  id:'roof', name:'Storm Roof', tag:'Storm Roof · 2084',
  blurb:'Forty floors up in a thunderstorm. Their gunship drops fresh blades onto the helipad and more climb the ladder. One cut kills them. One hit kills you.',
  base:'maps/roof.webp', glow:'maps/roof-glow.png',
  poly:[[76,80],[300,80],[310,90],[310,150],[330,156],[330,178],[70,178],[70,150],[76,142]],
  start:[192,134],
  spawns:[{x:57,y:138,ex:86,ey:142,w:3,door:true},{x:316,y:226,ex:318,ey:170,w:3}],
  doorFx:{x:57,y:120,c:[190,120,255]},
  lights:[
    {x:190,y:42,r:96,c:[255,110,200],i:.5},{x:190,y:64,r:60,c:[80,220,255],i:.3},
    {x:57,y:108,r:40,c:[190,120,255],i:.7},{x:68,y:142,r:36,c:[190,120,255],i:.4},
    {x:352,y:106,r:50,c:CY,i:.75},{x:318,y:20,r:24,c:[255,40,60],i:.6}
  ].concat(rail),
  ship:{img:'maps/gunship.png',glow:'maps/gunship-glow.png',w:136,h:77.5,door:[.6076,.705],lens:[.9508,.8669],gy:110,alt:46},
  rain:true, lightning:true
};

const SOD=[255,168,80], LANT=[255,150,70], CRANE=[255,50,50];
NR.HARBOR={
  id:'harbor', name:'Harbor Night', tag:'Harbor Night · 2084',
  blurb:'The fish market docks at 3 a.m. Watch the ground: the crane drops containers full of syndicate, and anyone underneath gets flattened. One cut kills them. One hit kills you.',
  base:'maps/harbor.webp', glow:'maps/harbor-glow.png',
  poly:[[92,78],[300,78],[304,128],[300,150],[296,172],[64,172],[76,118]],
  start:[118,150],
  spawns:[{x:189,y:224,ex:189,ey:166,w:3},{water:true,w:3}],
  lights:[
    {x:60,y:58,r:50,c:[255,70,110],i:.55},
    {x:65,y:82,r:30,c:LANT,i:.6},{x:59,y:99,r:30,c:LANT,i:.6},{x:55,y:119,r:30,c:LANT,i:.6},{x:16,y:126,r:30,c:LANT,i:.55},
    {x:46,y:138,r:48,c:CY,i:.7},{x:72,y:98,r:30,c:CY,i:.35},
    {x:100,y:74,r:62,c:SOD,i:.75},{x:302,y:74,r:62,c:SOD,i:.75},
    {x:262,y:66,r:50,c:PINK,i:.45},{x:275,y:56,r:30,c:CY,i:.5},{x:135,y:54,r:30,c:LANT,i:.45},
    {x:325,y:16,r:24,c:CRANE,i:.6},{x:346,y:36,r:24,c:CRANE,i:.6},{x:350,y:120,r:24,c:CRANE,i:.6},{x:189,y:178,r:28,c:[120,160,220],i:.3}
  ],
  crate:{img:'maps/container.png',open:'maps/container-open.png',glow:'maps/container-glow.png',openGlow:'maps/container-open-glow.png',w:100,h:52.5,cx:192,cy:124,
    foot:[[.007,.7798],[.8098,.9807],[.9532,.7455],[.145,.5714]],attach:[[.0304,.186],[.18,.0134],[.7919,.4003],[.9221,.186]],slope:[.656,.786,-.47,-.84],door:[.8909,.8839]}
};

const PAPERDOOR=[255,170,90];
NR.SHRINE={
  id:'shrine', name:'Frozen Shrine', tag:'Frozen Shrine · 2084',
  blurb:'A mountain temple in a snowstorm. The pond is solid ice and nobody keeps their footing. Cut the old bell when it glows to shake the whole courtyard. One cut kills them. One hit kills you.',
  base:'maps/shrine.webp', glow:'maps/shrine-glow.png',
  poly:[[88,84],[288,84],[296,100],[308,112],[310,140],[326,158],[326,172],[88,172]],
  start:[128,158],
  spawns:[{x:190,y:226,ex:190,ey:168,w:3},{x:192,y:80,ex:192,ey:98,w:2,hall:true},{x:398,y:150,ex:314,ey:160,w:2,bamboo:true},{x:398,y:118,ex:300,ey:122,w:1,bamboo:true}],
  hallFx:{x:192,y:78},
  ice:{cx:192,cy:128,rx:57,ry:25},
  bell:{img:'maps/bell.png',glow:'maps/bell-glow.png',w:20,h:36,px:.506,x:52,y:95,hit:[62,142],cool:24},
  lights:[
    {x:192,y:92,r:72,c:PAPERDOOR,i:.8},{x:150,y:84,r:40,c:PAPERDOOR,i:.45},{x:236,y:84,r:40,c:PAPERDOOR,i:.45},
    {x:112,y:62,r:34,c:CY,i:.5},{x:140,y:62,r:34,c:CY,i:.5},{x:240,y:60,r:34,c:[255,60,80],i:.5},{x:272,y:58,r:30,c:[255,60,80],i:.45},
    {x:297,y:94,r:44,c:CY,i:.75},{x:318,y:152,r:44,c:CY,i:.75},
    {x:192,y:128,r:62,c:[100,220,255],i:.3},{x:366,y:80,r:50,c:[170,230,255],i:.4}
  ],
  snow:true
};

const VIO=[180,110,255];
NR.CROSSING={
  id:'crossing', name:'Scramble Crossing', tag:'Scramble Crossing · 2084',
  blurb:'Four roads, two lanes of hovercar traffic, and the syndicate pouring in from every side. When the lane lights flash, get off the road. One cut kills them. One hit kills you.',
  base:'maps/crossing.webp', glow:'maps/crossing-glow.png',
  poly:[[80,100],[110,99],[124,86],[124,64],[140,50],[170,46],[212,46],[238,52],[258,66],[258,86],[268,99],[312,100],[312,128],[272,130],[270,168],[250,180],[224,190],[165,192],[140,184],[118,170],[118,140],[110,130],[78,128]],
  start:[192,150],
  spawns:[
    {x:116,y:-14,ex:148,ey:66,w:2},{x:248,y:-14,ex:232,ey:66,w:2},
    {x:128,y:228,ex:146,ey:182,w:2},{x:300,y:228,ex:252,ey:178,w:2},{x:192,y:228,ex:192,ey:186,w:2},
    {x:62,y:114,ex:88,ey:114,w:2,alley:true},{x:322,y:114,ex:300,ey:114,w:2,alley:true}
  ],
  traffic:{lanes:[
    {a:[110,-20],b:[292,236],img:'maps/car-a.png',glow:'maps/car-a-glow.png',w:61.5,h:66},
    {a:[258,-20],b:[122,236],img:'maps/car-b.png',glow:'maps/car-b-glow.png',w:56.5,h:68.5}
  ]},
  lights:[
    {x:100,y:72,r:58,c:CY,i:.55},{x:100,y:56,r:44,c:PINK,i:.4},{x:90,y:120,r:52,c:PINK,i:.55},{x:62,y:150,r:44,c:CY,i:.4},{x:68,y:138,r:34,c:PINK,i:.45},
    {x:192,y:40,r:62,c:PINK,i:.7},{x:290,y:70,r:50,c:CY,i:.5},{x:290,y:92,r:50,c:VIO,i:.55},
    {x:310,y:140,r:52,c:CY,i:.55},{x:330,y:175,r:48,c:PINK,i:.5},{x:278,y:190,r:44,c:CY,i:.55}
  ]
};

const MAG=[255,50,200], OREDC=[255,40,50];
NR.CLUB={
  id:'club', name:'Club Oni', tag:'Club Oni · 2084',
  blurb:'Underground, after hours. The floor pulses on the beat until someone kills the power. In the dark you only see their eyes. One cut kills them. One hit kills you.',
  base:'maps/club.webp', glow:'maps/club-glow.png',
  poly:[[98,68],[140,66],[140,92],[250,92],[252,74],[288,72],[294,104],[300,140],[330,150],[334,172],[290,176],[214,176],[214,184],[172,184],[172,176],[150,176],[150,166],[104,166],[100,174],[66,174],[66,160],[78,134],[90,110],[98,90]],
  start:[192,150],
  spawns:[
    {x:192,y:226,ex:192,ey:172,w:3},
    {x:101,y:64,ex:112,ey:82,w:2,backstage:true},
    {x:80,y:116,w:2,vault:true},{x:68,y:140,w:1,vault:true},
    {x:343,y:146,ex:322,ey:166,w:2}
  ],
  lights:[
    {x:195,y:66,r:96,c:OREDC,i:.7},{x:150,y:80,r:44,c:OREDC,i:.35},{x:245,y:80,r:44,c:OREDC,i:.35},
    {x:60,y:80,r:50,c:MAG,i:.55},{x:46,y:60,r:40,c:CY,i:.45},{x:72,y:112,r:44,c:MAG,i:.45},{x:62,y:138,r:40,c:CY,i:.35},{x:84,y:132,r:34,c:OREDC,i:.3},
    {x:300,y:92,r:44,c:MAG,i:.55},{x:304,y:132,r:44,c:MAG,i:.55},{x:350,y:70,r:44,c:OREDC,i:.4},
    {x:101,y:56,r:30,c:[170,120,255],i:.4},{x:128,y:182,r:30,c:[255,180,110],i:.4}
  ],
  club:{floor:{tl:[124,97],tr:[264,97],bl:[97,172],br:[288,172],cols:10,rows:7},
    ball:{img:'maps/mirrorball.png',glow:'maps/mirrorball-glow.png',w:24,h:30.5,cx:.499,cy:.607,x:194,y:74}}
};

const WARM2=[255,190,110];
NR.CASTLE={
  id:'castle', name:'Neo Edo Castle', tag:'Neo Edo Castle · 2084',
  blurb:'The shogun\'s old courtyard, wired like a vault. When the frame turns red, watch the floor: the laser grid cuts through anyone it touches. One cut kills them. One hit kills you.',
  base:'maps/castle.webp', glow:'maps/castle-glow.png',
  crest:'maps/castle-crest.png',
  fg:[{img:'maps/castle-fg.png',x:146,y:154,w:94,h:25}],
  poly:[[118,106],[166,104],[170,84],[218,84],[224,104],[290,106],[298,140],[302,178],[84,178],[72,170],[96,138]],
  start:[192,140],
  spawns:[
    {x:192,y:226,ex:192,ey:150,w:3},
    {x:194,y:70,ex:194,ey:100,w:2},
    {x:124,y:112,w:1,drop:22},{x:108,y:130,w:1,drop:22},
    {x:336,y:122,ex:292,ey:128,w:2}
  ],
  lasers:{tl:[118,115],tr:[258,115],br:[292,177],bl:[80,177]},
  koi:{x:330,y:116,rx:26,ry:11},
  led:[346,152],
  lanterns:[[10,89],[36,83],[58,76],[74,71],[88,67],[99,63],[171,59],[182,59],[193,59],[204,59],[215,59],[226,59]],
  lights:[
    {x:56,y:150,r:38,c:[255,50,70],i:.55},{x:72,y:138,r:34,c:CY,i:.5},{x:88,y:128,r:32,c:CY,i:.5},{x:104,y:118,r:30,c:[255,50,70],i:.45},
    {x:30,y:128,r:34,c:CY,i:.35},{x:60,y:112,r:30,c:CY,i:.3},
    {x:184,y:92,r:30,c:CY,i:.5},{x:212,y:90,r:30,c:CY,i:.5},{x:272,y:106,r:30,c:CY,i:.45},
    {x:76,y:170,r:30,c:WARM2,i:.5},{x:304,y:168,r:30,c:WARM2,i:.5},
    {x:166,y:196,r:36,c:[255,40,60],i:.5},{x:220,y:196,r:36,c:[255,40,60],i:.5},
    {x:350,y:156,r:26,c:CY,i:.45}
  ]
};

const MPINK=[255,150,225], MCY=[150,225,255];
NR.MIRRORS={
  id:'mirrors', name:'Kagami Hall', tag:'Kagami Hall · 2084',
  blurb:'A gallery made of glass. When the mirrors flicker, copies step out of them. Copies have no shadow and no reflection. One cut kills them. One hit kills you.',
  base:'maps/mirrors.webp', glow:'maps/mirrors-glow.png',
  poly:[[104,88],[318,88],[318,128],[328,174],[40,174],[58,150],[74,124],[92,110],[96,96]],
  start:[200,132],
  spawns:[{x:233,y:226,ex:233,ey:168,w:3},{x:66,y:108,ex:88,ey:122,w:2,doorway:true},{x:354,y:110,ex:312,ey:140,w:2}],
  panels:[[105,124],[131,150],[156.5,175.5],[182,201],[207,226],[232,251],[257,276],[281.5,301],[307,326]].map(p=>({x0:p[0]+1.5,x1:p[1]-1.5,y0:40.5,y1:77})),
  smirror:{img:'maps/smirror.png',broken:'maps/smirror-broken.png',glow:'maps/smirror-glow.png',brokenGlow:'maps/smirror-broken-glow.png',w:16,h:38,
    spots:[[140,114],[256,112],[150,158],[284,154]]},
  lights:[
    {x:114,y:88,r:34,c:MPINK,i:.4},{x:140,y:88,r:34,c:MCY,i:.4},{x:166,y:88,r:34,c:MPINK,i:.4},{x:192,y:88,r:34,c:MCY,i:.4},{x:216,y:88,r:34,c:MPINK,i:.4},
    {x:242,y:88,r:34,c:MCY,i:.4},{x:266,y:88,r:34,c:MPINK,i:.4},{x:291,y:88,r:34,c:MCY,i:.4},{x:316,y:88,r:34,c:MPINK,i:.4},
    {x:96,y:78,r:30,c:CY,i:.55},{x:82,y:108,r:30,c:PINK,i:.5},{x:330,y:90,r:30,c:CY,i:.5},{x:342,y:102,r:28,c:PINK,i:.45},
    {x:58,y:110,r:44,c:MPINK,i:.4},{x:28,y:140,r:44,c:MPINK,i:.35},{x:345,y:140,r:50,c:CY,i:.45},
    {x:100,y:182,r:44,c:PINK,i:.3},{x:300,y:182,r:44,c:PINK,i:.3},{x:278,y:194,r:36,c:CY,i:.55},{x:352,y:46,r:40,c:[180,110,255],i:.3}
  ]
};

const SHOJI=[150,200,255];
NR.TEAHOUSE={
  id:'teahouse', name:'Blue Lantern', tag:'Blue Lantern · 2084',
  blurb:'A two-floor teahouse with a glass dance floor. When the paper screens flare blue, everyone turns to shadow and a squad drops from the balcony. One cut kills them. One hit kills you.',
  base:'maps/teahouse.webp', glow:'maps/teahouse-glow.png',
  poly:[[86,121],[292,121],[300,128],[322,134],[328,150],[332,165],[54,165],[62,148],[86,146]],
  start:[192,146],
  spawns:[{x:195,y:226,ex:195,ey:160,w:3},{x:40,y:158,ex:68,ey:158,w:2,stairs:true},{x:306,y:130,ex:290,ey:136,w:2,booth:true},{balcony:true,w:1}],
  tea:{
    screens:[[82,35,302,66],[117,86,159,98],[221,86,274,98],[317,93,340,138]],
    floor:{tl:[122,128.5],tr:[262,128.5],bl:[98,165],br:[286,165],cols:10,rows:5},
    tank:[346,50,383,80],
    guitar:[216,58],
    lanterns:[[8,75],[10,115],[28,62],[45,49],[79,37],[154,37],[230,37],[305,37],[87,92],[100,90],[134,89],[161,90],[223,90],[250,89],[284,90],[312,92],[244,18]]
  },
  lights:[
    {x:192,y:70,r:110,c:SHOJI,i:.35},{x:120,y:72,r:60,c:SHOJI,i:.35},{x:264,y:72,r:60,c:SHOJI,i:.35},
    {x:138,y:104,r:40,c:SHOJI,i:.35},{x:248,y:104,r:40,c:SHOJI,i:.35},{x:328,y:128,r:40,c:[255,200,170],i:.45},
    {x:192,y:148,r:96,c:[120,190,255],i:.35},{x:364,y:72,r:44,c:[90,200,255],i:.5},
    {x:76,y:140,r:26,c:[255,80,120],i:.5},{x:194,y:172,r:30,c:[255,60,90],i:.45},{x:278,y:196,r:36,c:CY,i:.55},
    {x:362,y:130,r:44,c:[255,190,120],i:.35}
  ]
};

/* The Dojo borrows the teahouse hall until it gets its own map. No stage mechanics, just the room. */
NR.DOJO={
  id:'dojo', name:'Dojo', tag:'Dojo · 2084', blurb:'Training hall.',
  base:'maps/teahouse.webp', glow:'maps/teahouse-glow.png',
  poly:NR.TEAHOUSE.poly, start:[192,148],
  spawns:[{x:195,y:226,ex:195,ey:160,w:3},{x:40,y:158,ex:68,ey:158,w:2,stairs:true},{x:306,y:130,ex:290,ey:136,w:2,booth:true}],
  lights:NR.TEAHOUSE.lights
};

const WIN=[255,185,110];
NR.VILLAGE={
  id:'village', name:'Rain Village', tag:'Rain Village · 2084',
  blurb:'A rice village in a storm. The mud slows everyone down, and when the watchtower siren sounds, raiders on hoverbikes charge down the road. One cut kills them. One hit kills you.',
  base:'maps/village.webp', glow:'maps/village-glow.png',
  poly:[[96,86],[300,86],[322,100],[380,104],[380,128],[328,128],[326,166],[272,168],[232,182],[164,182],[132,168],[60,168],[56,128],[4,128],[4,104],[92,104]],
  start:[190,150],
  spawns:[{x:-12,y:116,ex:22,ey:116,w:2},{x:396,y:116,ex:362,ey:116,w:2},{x:198,y:226,ex:198,ey:176,w:3},
    {x:128,y:80,ex:128,ey:94,w:1,house:true},{x:181,y:78,ex:181,ey:94,w:1,house:true},{x:256,y:80,ex:256,ey:94,w:1,house:true}],
  mud:[[129,148,38,10],[259,144,20,8],[242,100,25,6],[116,98,9,4]],
  raid:{y:116,half:8,speed:250,img:'maps/bike.png',glow:'maps/bike-glow.png',w:48,h:36,head:[.911,.536]},
  tower:[295,24], visor:[80,67],
  lanterns:[[62,173],[160,177],[240,177],[325,173],[312,77]],
  lights:[
    {x:102,y:62,r:34,c:WIN,i:.5},{x:140,y:66,r:30,c:WIN,i:.45},{x:169,y:70,r:30,c:WIN,i:.45},{x:198,y:70,r:30,c:WIN,i:.45},{x:242,y:70,r:30,c:WIN,i:.45},{x:270,y:70,r:30,c:WIN,i:.45},
    {x:80,y:76,r:34,c:CY,i:.5},{x:192,y:10,r:90,c:[120,140,255],i:.25},{x:340,y:60,r:60,c:[90,170,255],i:.3},{x:40,y:60,r:60,c:[90,170,255],i:.25}
  ],
  rain:true, lightning:true
};

const FIRE=[255,190,110], MOSS=[120,255,170];
NR.BAMBOO={
  id:'bamboo', name:'Bamboo Sky', tag:'Bamboo Sky · 2084',
  blurb:'A clearing in a bamboo forest above the city. Cut a stalk and it comes down on whoever stands in its way. Watch the leaves: they drop from the canopy. One cut kills them. One hit kills you.',
  base:'maps/bamboo.webp', glow:'maps/bamboo-glow.png',
  poly:[[90,88],[178,84],[214,84],[290,90],[306,104],[310,122],[304,140],[290,160],[250,170],[150,170],[100,164],[80,150],[86,128],[86,100]],
  start:[196,134],
  spawns:[{x:195,y:66,ex:195,ey:92,w:2},{x:200,y:226,ex:200,ey:166,w:2},{x:372,y:118,ex:300,ey:122,w:2,bridge:true},{canopy:true,w:3}],
  stalks:{img:'maps/stalk.png',glow:'maps/stalk-glow.png',w:39,h:72,bx:.487,lantern:[.703,.526],spots:[[112,106],[276,108],[124,160],[264,160],[232,96]]},
  bambooFx:{stream:[322,120,378,170],spout:[52,126],flies:[300,40,384,170]},
  lights:[
    {x:114,y:46,r:40,c:FIRE,i:.55},{x:177,y:40,r:40,c:FIRE,i:.55},{x:212,y:40,r:40,c:FIRE,i:.55},{x:274,y:62,r:40,c:FIRE,i:.55},
    {x:160,y:180,r:44,c:FIRE,i:.65},{x:241,y:180,r:44,c:FIRE,i:.65},{x:107,y:92,r:24,c:FIRE,i:.35},{x:281,y:96,r:24,c:FIRE,i:.35},{x:34,y:146,r:22,c:FIRE,i:.3},
    {x:92,y:106,r:22,c:[90,255,220],i:.4},{x:70,y:30,r:50,c:[80,255,210],i:.25},{x:196,y:20,r:70,c:[150,200,255],i:.3},{x:345,y:140,r:50,c:[90,170,255],i:.3}
  ]
};
const TUBE=[220,240,255];
NR.CORRIDOR={
  id:'corridor', name:'The Corridor', tag:'The Corridor · 2084',
  blurb:'A long, narrow apartment hallway with nowhere to circle. They come from both ends and out of the doors, and the lights are dying. One cut kills them. One hit kills you.',
  base:'maps/corridor.webp', glow:'maps/corridor-glow.png',
  poly:[[14,109],[370,109],[370,137],[14,137]],
  start:[192,124],
  spawns:[{x:-10,y:124,ex:24,ey:124,w:3},{x:394,y:124,ex:360,ey:124,w:3},
    {x:57,y:108,ex:57,ey:120,w:1,apt:0},{x:154,y:108,ex:154,ey:120,w:1,apt:1},{x:193,y:108,ex:193,ey:120,w:1,apt:2},{x:254,y:108,ex:254,ey:120,w:1,apt:3},{x:326,y:108,ex:326,ey:120,w:1,apt:4}],
  hall:{doors:[57,154,193,254,326],doorTop:79.6,doorBot:108.3,doorHalf:8.7,tubes:[[64,98],[175,209],[286,319]],tubeY:64},
  solids:[{x:208,y:104,w:21,h:10}],
  amb:'rgb(100,104,128)',
  lights:[{x:100,y:30,r:70,c:[200,120,255],i:.25},{x:300,y:30,r:70,c:[90,170,255],i:.25},{x:200,y:200,r:80,c:[90,170,255],i:.25},
    {x:73,y:86,r:16,c:[255,80,220],i:.4},{x:170,y:86,r:16,c:[255,80,220],i:.4},{x:254,y:86,r:16,c:[255,80,220],i:.4},{x:326,y:86,r:16,c:[60,230,255],i:.4},{x:132,y:156,r:16,c:[255,60,60],i:.35}]
};

/* ---------- movie maps: their mechanics live in movies.js (mod), driven by the data here ---------- */
const MX=[80,255,150], ICE=[150,200,255];
NR.LOBBY={
  id:'lobby', name:'The Lobby', tag:'The Lobby · 2084',
  blurb:'A glass-and-marble tower lobby with green code on every screen. Cut the stone pillars or shoot them to bits and they come down on whoever stands next to them. They always rebuild. One cut kills them. One hit kills you.',
  base:'maps/lobby.webp', glow:'maps/lobby-glow.png', mod:'lobby',
  poly:[[62,72],[322,72],[296,100],[340,150],[372,160],[372,182],[262,182],[252,154],[132,154],[124,182],[12,182],[12,160],[44,150],[88,100]],
  start:[192,120],
  spawns:[{x:192,y:178,ex:192,ey:140,w:3,rev:true},{x:83,y:214,ex:83,ey:168,w:2,gate:true},{x:320,y:214,ex:320,ey:170,w:2,gate:true},
    {x:192,y:178,ex:192,ey:140,w:1,elev:0},{x:192,y:178,ex:192,ey:140,w:1,elev:1}],
  sprites:{p0:'maps/pillar0.png',p1:'maps/pillar1.png',p2:'maps/pillar2.png',g0:'maps/pillar0-glow.png',g1:'maps/pillar1-glow.png',g2:'maps/pillar2-glow.png'},
  data:{pillars:[[104,100],[280,100],[140,147],[244,147]],
    elev:[{r:[18,15,45,50],x:31.5,path:[[62,57],[84,84]]},{r:[339,15,366,50],x:352.5,path:[[322,57],[300,84]]}],
    screens:[[131,1,16,30],[161,1,42,26]], door:{x:192,y0:158,y1:204,r:22}},
  lights:[
    {x:138,y:18,r:44,c:MX,i:.5},{x:182,y:14,r:60,c:MX,i:.5},{x:214,y:18,r:34,c:CY,i:.45},{x:245,y:16,r:40,c:CY,i:.5},
    {x:192,y:58,r:64,c:[90,220,255],i:.3},{x:192,y:115,r:120,c:[60,140,200],i:.22},
    {x:30,y:120,r:44,c:CY,i:.6},{x:46,y:100,r:38,c:CY,i:.55},{x:64,y:84,r:32,c:CY,i:.5},{x:20,y:104,r:26,c:MX,i:.35},
    {x:354,y:120,r:44,c:CY,i:.6},{x:338,y:100,r:38,c:CY,i:.55},{x:320,y:84,r:32,c:CY,i:.5},{x:364,y:104,r:26,c:MX,i:.35},
    {x:192,y:178,r:64,c:[150,200,255],i:.35},{x:54,y:32,r:20,c:CY,i:.35},{x:330,y:32,r:20,c:CY,i:.35},
    {x:105,y:22,r:40,c:[120,160,255],i:.3},{x:280,y:22,r:40,c:[120,160,255],i:.3},{x:96,y:166,r:20,c:MX,i:.35},{x:60,y:166,r:20,c:MX,i:.3}
  ]
};
NR.HOTEL={
  id:'hotel', name:'Hotel 237', tag:'Hotel 237 · 2084',
  blurb:'A snowed-in mountain hotel, closed for the winter. The elevators bring more of them down. Every few rides the lights flicker red and the doors open on a flood. Stay out of its way. One cut kills them. One hit kills you.',
  base:'maps/hotel.webp', glow:'maps/hotel-glow.png', mod:'hotel',
  poly:[[100,58],[316,58],[318,98],[308,126],[314,150],[314,170],[226,170],[226,176],[158,176],[158,170],[78,170],[78,140],[86,104],[94,74]],
  start:[192,120],
  spawns:[{x:192,y:214,ex:192,ey:162,w:3,glass:true},{x:192,y:214,ex:192,ey:162,w:2,elev:true},
    {x:30,y:180,ex:84,ey:160,w:1,room:0},{x:356,y:184,ex:306,ey:160,w:1,room:1}],
  sprites:{dial:'maps/elev-dial.png'},
  data:{elev:[{r:[171,14,198,52],x:184.5},{r:[213,14,240,52],x:226.5}],
    windows:[[[47,66],[62,50],[62,104],[47,118]],[[80,26],[95,8],[95,70],[80,86]]],
    fire:[[328,99,.75],[331,96,.9],[334,94,.7]], chand:[[133,24],[284,24]], sconce:[[153,18],[257,18]], rooms:[[30,165,[255,50,70]],[356,160,CY]]},
  lights:[
    {x:133,y:26,r:74,c:WARM,i:.7},{x:284,y:26,r:74,c:WARM,i:.7},{x:153,y:20,r:30,c:WARM,i:.55},{x:257,y:20,r:30,c:WARM,i:.55},
    {x:200,y:118,r:120,c:[255,150,90],i:.22},{x:60,y:90,r:50,c:ICE,i:.35},{x:88,y:45,r:50,c:ICE,i:.35},
    {x:40,y:140,r:40,c:[255,50,70],i:.5},{x:322,y:155,r:30,c:[255,50,70],i:.4},{x:356,y:135,r:40,c:CY,i:.5},
    {x:184,y:7,r:16,c:[120,255,200],i:.4},{x:226,y:7,r:16,c:[120,255,200],i:.4},{x:192,y:192,r:50,c:[140,170,255],i:.3},
    {x:70,y:185,r:40,c:[255,80,90],i:.3},{x:330,y:190,r:40,c:[255,80,90],i:.3}
  ]
};
const TB=[80,200,255], TP=[255,90,220];
NR.VAULT={
  id:'vault', name:'The Idol Vault', tag:'The Idol Vault · 2084',
  blurb:'A sealed temple vault under the city. Step on the plate in front of the idol, or wait long enough, and a boulder rolls out of the wall. The walls shoot darts. One cut kills them. One hit kills you.',
  base:'maps/vault.webp', glow:'maps/vault-glow.png', mod:'vault',
  poly:[[90,58],[334,58],[334,172],[222,172],[222,214],[152,214],[152,172],[50,172],[50,122],[2,122],[2,102],[50,102]],
  start:[192,128],
  solids:[{x:165,y:58,w:57,h:16}],
  spawns:[{x:187,y:220,ex:187,ey:160,w:3},{x:-10,y:112,ex:60,ey:112,w:2},{x:352,y:120,ex:322,ey:120,w:1,pit:true}],
  sprites:{ball:'maps/vault-ball.png',ballG:'maps/vault-ball-glow.png'},
  data:{tunnel:[121,58], plate:[184,80,202,94], rows:[82,92,101,110,119,129,138,148,157,167], dartX:[96,296],
    torches:[[90,40,0],[304,39,0],[55,151,0],[74,53,1],[320,51,1],[329,153,1]], shaft:[172,212,2,74], idol:[190,40], pit:[344,86,382,142]},
  lights:[
    {x:90,y:40,r:50,c:TB,i:.7},{x:304,y:39,r:50,c:TB,i:.7},{x:55,y:150,r:50,c:TB,i:.7},
    {x:74,y:53,r:46,c:TP,i:.65},{x:320,y:51,r:46,c:TP,i:.65},{x:329,y:152,r:46,c:TP,i:.65},
    {x:192,y:64,r:74,c:[255,220,140],i:.55},{x:190,y:42,r:40,c:[255,200,90],i:.55},{x:193,y:88,r:30,c:CY,i:.45},
    {x:270,y:30,r:50,c:TP,i:.35},{x:30,y:95,r:40,c:TP,i:.35},{x:362,y:112,r:50,c:[90,220,140],i:.3},{x:187,y:200,r:50,c:[90,120,220],i:.25}
  ]
};
const BLANT=[255,170,90];
NR.BATHHOUSE={
  id:'bathhouse', name:'Spirit Bathhouse', tag:'Spirit Bathhouse · 2084',
  blurb:'An old bathhouse by the river, open all night. The hot baths slow everyone down. When the boiler roars, steam blasts out of three of the baths and grates. One cut kills them. One hit kills you.',
  base:'maps/bathhouse.webp', glow:'maps/bathhouse-glow.png', mod:'bath',
  poly:[[62,106],[322,106],[330,114],[330,166],[232,166],[230,214],[156,214],[154,166],[58,166],[54,140]],
  start:[192,152],
  mud:[[112,136,20,10],[193,136,20,10],[276,136,20,10]], mudColor:[200,225,240],
  spawns:[{x:192,y:100,ex:192,ey:124,w:3,doors:true},{x:-10,y:142,ex:66,ey:142,w:2},{x:192,y:222,ex:192,ey:160,w:3},
    {x:68,y:108,ex:82,ey:120,w:1},{x:318,y:108,ex:306,ey:120,w:1}],
  data:{grates:[[150,139],[236,139]], boiler:{fire:[333,143],chimney:[347,38],screen:[349,124]},
    lanterns:[[62,18],[79,18],[96,18],[114,18],[131,18],[148,18],[236,18],[253,18],[271,18],[288,18],[305,18],[322,18],
      [61,72],[79,72],[96,72],[114,72],[131,72],[150,76],[235,76],[253,72],[271,72],[288,72],[305,72],[322,72]],
    stones:[[152,158],[229,158]], river:[0,180,384,216], bridge:[150,234]},
  lights:[
    {x:100,y:30,r:70,c:BLANT,i:.45},{x:285,y:30,r:70,c:BLANT,i:.45},{x:100,y:82,r:70,c:BLANT,i:.5},{x:285,y:82,r:70,c:BLANT,i:.5},
    {x:192,y:22,r:56,c:[255,200,120],i:.55},{x:192,y:30,r:76,c:[80,220,255],i:.22},{x:192,y:88,r:50,c:BLANT,i:.65},
    {x:112,y:136,r:34,c:[150,230,255],i:.45},{x:193,y:136,r:34,c:[150,230,255],i:.45},{x:276,y:136,r:34,c:[150,230,255],i:.45},
    {x:152,y:158,r:26,c:CY,i:.5},{x:229,y:158,r:26,c:CY,i:.5},{x:349,y:124,r:30,c:CY,i:.45},
    {x:192,y:200,r:90,c:[80,120,220],i:.28},{x:25,y:70,r:40,c:BLANT,i:.4},{x:42,y:46,r:24,c:CY,i:.4},{x:24,y:92,r:24,c:PINK,i:.4}
  ]
};
const FIRE2=[255,140,50];
NR.KAIJU={
  id:'kaiju', name:'Kaiju Night', tag:'Kaiju Night · 2084',
  blurb:'A district the army gave up on. Something enormous is walking through it. Watch for its shadow before it steps down, and get off the line when its breath lights up. One cut kills them. One hit kills you.',
  base:'maps/kaiju.webp', glow:'maps/kaiju-glow.png', mod:'kaiju',
  poly:[[128,76],[246,76],[300,86],[332,100],[384,100],[384,130],[330,130],[318,152],[260,160],[120,160],[66,152],[52,130],[0,130],[0,100],[56,100],[128,96]],
  start:[192,124],
  spawns:[{x:196,y:40,ex:196,ey:84,w:2},{x:-12,y:115,ex:40,ey:115,w:2},{x:396,y:115,ex:344,ey:115,w:2},{x:240,y:226,ex:240,ey:156,w:3}],
  sprites:{foot:'maps/kaiju-foot.png',footG:'maps/kaiju-foot-glow.png'},
  data:{fires:[[52,30,1.6],[128,36,1.9],[258,26,2.2],[340,24,1.6],[362,42,1.3]], search:[[98,168],[300,176]], signs:[[162,52],[292,47]]},
  lights:[
    {x:52,y:26,r:70,c:FIRE2,i:.75},{x:128,y:32,r:70,c:FIRE2,i:.75},{x:258,y:22,r:80,c:FIRE2,i:.8},{x:340,y:20,r:60,c:FIRE2,i:.7},{x:362,y:40,r:50,c:FIRE2,i:.6},
    {x:162,y:50,r:40,c:PINK,i:.5},{x:292,y:45,r:40,c:PINK,i:.5},{x:52,y:40,r:30,c:PINK,i:.45},{x:20,y:58,r:40,c:PINK,i:.4},
    {x:328,y:36,r:30,c:CY,i:.5},{x:372,y:56,r:40,c:CY,i:.5},{x:380,y:74,r:30,c:CY,i:.45},
    {x:120,y:150,r:52,c:CY,i:.5},{x:150,y:160,r:40,c:CY,i:.4},{x:270,y:150,r:52,c:[255,170,90],i:.5},{x:300,y:165,r:40,c:[255,170,90],i:.4},
    {x:60,y:152,r:20,c:FIRE2,i:.5},{x:170,y:174,r:20,c:FIRE2,i:.5},{x:225,y:172,r:20,c:FIRE2,i:.5},{x:316,y:152,r:20,c:FIRE2,i:.5},
    {x:192,y:120,r:130,c:[90,110,200],i:.22}
  ]
};

const FIRE3=[255,140,50];
NR.HIGHWAY={
  id:'highway', name:'Rust Highway', tag:'Rust Highway · 2084',
  blurb:'A broken desert highway outside the city. A war rig thunders along the road and drops raiders into the sand, and when its horn blows it ploughs straight through the middle. One cut kills them. One hit kills you.',
  base:'maps/highway.webp', glow:'maps/highway-glow.png', mod:'highway',
  poly:[[160,64],[286,64],[292,98],[340,100],[384,100],[384,136],[340,138],[326,158],[296,170],[232,174],[212,188],[136,188],[124,180],[80,178],[60,160],[56,140],[0,136],[0,100],[58,100],[66,100],[100,98],[160,96]],
  start:[192,146],
  fg:[{img:'maps/highway-fg.png',x:70,y:18,w:90,h:47}],
  spawns:[{x:-12,y:118,ex:30,ey:118,w:2},{x:396,y:118,ex:352,ey:118,w:2},{x:180,y:228,ex:180,ey:184,w:3},{x:232,y:40,ex:232,ey:72,w:1,road:true}],
  sprites:{tanker:'maps/tanker.png'},
  data:{lanes:{top:58,mid:118}, billboard:[[80,64],[81,57],[105,46],[136,32],[136,26],[148,21],[153,25],[157,58],[158,64]], fires:[[52,88,1.2],[64,166,1.2],[330,168,1.2]], sign:[136,22,157,62], city:[125,4,262,17], truck:{w:170,h:59.5,stacks:[.72,.79]}},
  lights:[
    {x:52,y:86,r:56,c:FIRE3,i:.55},{x:64,y:164,r:56,c:FIRE3,i:.55},{x:330,y:166,r:56,c:FIRE3,i:.55},
    {x:110,y:62,r:50,c:PINK,i:.55},{x:146,y:42,r:40,c:CY,i:.5},{x:120,y:75,r:36,c:CY,i:.35},
    {x:192,y:10,r:90,c:[120,140,255],i:.25},{x:192,y:140,r:160,c:[120,130,200],i:.18}
  ]
};
NR.HILLHOUSE={
  id:'hillhouse', name:'Hill House', tag:'Hill House · 2084',
  blurb:'A rich family\'s glass house on a rainy night. The stair lamp blinks in code, the lights die, and the bookshelf swings open on a basement nobody knew about. One cut kills them. One hit kills you.',
  base:'maps/hillhouse.webp', glow:'maps/hillhouse-glow.png', mod:'hillhouse',
  poly:[[138,54],[298,54],[338,57],[352,82],[366,121],[96,124],[90,100],[96,82],[136,82]],
  start:[220,96],
  spawns:[{x:44,y:152,ex:70,ey:124,w:3,stairs:true},{x:180,y:123,w:1,vault:true},{x:290,y:123,w:1,vault:true},{x:342,y:123,w:1,vault:true}],
  sprites:{shelf:'maps/shelf.png',shelfO:'maps/shelf-open.png'},
  data:{shelf:{x:300,y:55,w:26,wo:41,h:51.5}, lamp:[25,120], windows:[90,3,296,48], outside:[0,162,384,216], pool:[8,188,160,214], strips:[[180,135,238,143],[352,135,384,143]]},
  lights:[
    {x:25,y:120,r:50,c:[255,190,110],i:.7},{x:68,y:62,r:50,c:[255,170,110],i:.35},
    {x:118,y:12,r:50,c:PINK,i:.45},{x:140,y:15,r:30,c:[190,110,255],i:.4},{x:220,y:20,r:40,c:CY,i:.35},{x:190,y:60,r:110,c:[110,150,230],i:.3},
    {x:352,y:62,r:30,c:CY,i:.5},{x:168,y:139,r:40,c:CY,i:.5},{x:370,y:139,r:30,c:CY,i:.45},
    {x:140,y:150,r:40,c:WARM,i:.35},{x:295,y:150,r:45,c:WARM,i:.4},{x:230,y:95,r:120,c:[255,160,110],i:.18},{x:78,y:22,r:24,c:CY,i:.3},{x:40,y:70,r:24,c:CY,i:.3}
  ],
  lightning:true
};
NR.WAVEPLANET={
  id:'waveplanet', name:'Wave Planet', tag:'Wave Planet · 2084',
  blurb:'A shallow sea under a black hole. The mountains on the horizon are not mountains. When the wave comes, get onto a rock or under the lander. One cut kills them. One hit kills you.',
  base:'maps/waveplanet.webp', glow:'maps/waveplanet-glow.png', mod:'waveplanet',
  poly:[[8,60],[376,60],[378,108],[352,112],[352,166],[378,170],[378,205],[110,205],[100,190],[54,186],[50,162],[16,160],[16,140],[4,138],[4,100]],
  start:[200,140],
  solids:[{x:326,y:184,w:30,h:16}],
  spawns:[{x:100,y:88,ex:112,ey:102,w:2,lander:true},{x:-10,y:150,ex:24,ey:150,w:2},{x:394,y:190,ex:364,ey:190,w:2},{x:220,y:228,ex:220,ey:196,w:3},{x:262,y:54,ex:262,ey:74,w:2,far:true}],
  sprites:{wave:'maps/wave.png',waveG:'maps/wave-glow.png'},
  data:{horizon:53, shelters:[[[54,64],[112,62],[118,94],[86,96],[58,84]],[[300,88],[318,78],[350,72],[378,72],[378,97],[340,98],[304,94]],[[4,106],[30,104],[58,113],[56,122],[22,126],[4,122]]],
    hole:{x:182,y:26,rx:68,ry:9,rot:-.22}, lander:{cyan:[[60,48],[68,59],[84,64],[105,57]],orange:[[77,46],[85,78],[104,66]]}, beacon:[339,171], wave:{w:300,h:117.5}},
  amb:'rgb(130,150,190)',
  lights:[
    {x:182,y:25,r:110,c:[255,190,230],i:.28},{x:182,y:40,r:80,c:[150,230,255],i:.22},{x:200,y:70,r:60,c:[190,230,255],i:.3},
    {x:61,y:48,r:24,c:CY,i:.5},{x:104,y:58,r:24,c:[255,150,60],i:.5},{x:339,y:170,r:30,c:[255,140,50],i:.5},{x:192,y:140,r:170,c:[70,160,200],i:.25}
  ]
};

/* ---------- the second batch of movie maps (mechanics in movies2.js) ---------- */
const ONE=' One cut kills them. One hit kills you.', WRM=[255,180,100], RED2=[255,50,60], BLU2=[80,140,255];
const POLY2={
 freeport:[[100,103],[250,103],[252,121],[294,121],[318,145],[306,150],[318,184],[268,190],[262,208],[86,208],[84,184],[74,150],[60,140]],
 noir:[[118,84],[292,84],[300,96],[316,150],[328,210],[66,210],[72,160],[100,152],[114,148],[120,130],[119,98]],
 garden:[[124,100],[160,100],[162,90],[222,90],[224,100],[262,100],[264,119],[362,119],[378,111],[384,111],[384,141],[362,141],[268,141],[266,190],[214,190],[212,214],[172,214],[170,190],[124,190],[122,141],[86,141],[84,119],[122,119]],
 tunnel:[[110,92],[160,92],[168,88],[212,86],[256,92],[262,108],[300,112],[330,118],[368,126],[372,152],[300,160],[260,164],[246,176],[246,210],[166,210],[160,186],[118,172],[98,160],[96,130],[104,108]],
 ward:[[96,72],[282,72],[300,100],[322,140],[344,180],[358,208],[8,208],[8,160],[30,140],[52,112],[56,104],[92,102],[94,90]],
 garage:[[50,72],[262,72],[300,78],[340,88],[384,96],[384,130],[330,130],[302,104],[302,214],[38,214],[38,110],[48,100]],
 temple:[[150,108],[186,100],[200,104],[240,98],[262,95],[288,104],[308,118],[312,140],[300,160],[270,180],[244,196],[216,200],[180,196],[150,186],[128,170],[116,150],[118,132],[140,118]],
 motel:[[80,84],[290,84],[300,90],[310,110],[302,152],[330,158],[370,165],[384,170],[384,212],[0,212],[0,170],[24,168],[40,145],[30,135],[52,112]],
 prison:[[50,98],[300,98],[318,112],[340,150],[352,186],[300,190],[240,192],[238,214],[8,214],[8,160],[28,128]],
 camper:[[40,96],[136,96],[142,84],[226,80],[234,100],[234,110],[315,110],[345,108],[362,130],[370,180],[350,205],[300,196],[270,190],[262,208],[140,210],[110,196],[60,196],[20,176],[16,130],[30,104]],
 trading:[[110,104],[150,100],[166,96],[172,90],[212,90],[218,98],[244,104],[270,112],[272,174],[226,174],[224,214],[160,214],[158,174],[108,174],[104,140]],
 frontier:[[56,152],[90,148],[112,140],[136,134],[150,118],[195,108],[208,94],[262,92],[275,84],[300,74],[384,74],[384,122],[350,124],[332,148],[316,158],[300,172],[272,172],[244,172],[200,184],[188,198],[150,202],[100,210],[0,212],[0,196],[30,190],[44,166]],
 diner:[[100,58],[130,58],[132,84],[256,84],[262,76],[288,76],[298,98],[310,104],[306,186],[226,190],[224,214],[160,214],[158,190],[90,190],[94,150],[88,104],[100,94]]};
const mv=(id,name,mod,blurb,o)=>Object.assign({id,name,tag:name+' · 2084',blurb:blurb+ONE,base:'maps/'+id+'.webp',glow:'maps/'+id+'-glow.png',mod,poly:POLY2[id]},o);
NR.FREEPORT=mv('freeport','Freeport Vault','freeport','An underground vault where the turnstile runs time backward. Cut it when it glows and for six seconds bullets fly back into their guns and everyone walks away from you.',{
  start:[192,160],
  spawns:[{x:172,y:98,ex:172,ey:118,w:2,turn:'red'},{x:212,y:98,ex:212,ey:118,w:2,turn:'blue'},{x:56,y:140,ex:90,ey:150,w:1},{x:326,y:140,ex:300,ey:150,w:1},{x:175,y:226,ex:175,ey:196,w:2}],
  data:{turn:{x:192,y:104}, cage:[153,46,231,102], frame:[141,33,244,103], rooms:[[2,40,36,90],[42,30,74,72],[312,30,346,72],[350,40,384,90]], cams:[[48,30],[104,38],[276,38],[333,30]]},
  lights:[{x:30,y:66,r:70,c:RED2,i:.55},{x:58,y:52,r:40,c:RED2,i:.5},{x:330,y:52,r:40,c:BLU2,i:.5},{x:360,y:66,r:70,c:BLU2,i:.55},
    {x:172,y:84,r:56,c:RED2,i:.5},{x:214,y:84,r:56,c:BLU2,i:.5},{x:120,y:150,r:90,c:[255,90,110],i:.25},{x:270,y:150,r:90,c:[90,130,255],i:.25},{x:192,y:150,r:110,c:[170,170,220],i:.2}]});
NR.NOIR=mv('noir','Noir Alley','noir','A rainy alley where everything is black and white except blood. Lightning freezes them in place, and the one marked in red is worth more.',{
  start:[200,150], rain:true, amb:'rgb(150,150,160)',
  spawns:[{x:135,y:80,ex:135,ey:100,w:2,door:true},{x:190,y:228,ex:190,ey:198,w:2},{x:304,y:82,ex:294,ey:100,w:1},{x:66,y:228,ex:86,ey:198,w:1}],
  data:{grates:[[135,96],[120,182]], lamp:[292,12], lampR:[280,2,304,22], sign:[121,26,148,38]},
  lights:[{x:135,y:72,r:56,c:RED2,i:.6},{x:120,y:110,r:46,c:RED2,i:.35},{x:292,y:46,r:70,c:[240,240,240],i:.55},{x:290,y:110,r:56,c:[230,230,230],i:.35},{x:192,y:150,r:140,c:[190,190,200],i:.18}]});
NR.GARDEN=mv('garden','Papal Garden','garden','The gardens of a palace chapel at night. A kangaroo bounds through and flattens whatever it lands on, then white smoke rises from the chimney and hides you from them.',{
  start:[192,150],
  spawns:[{x:192,y:86,ex:192,ey:106,w:2,chapel:true},{x:58,y:80,w:1,gate:true},{x:396,y:128,ex:356,ey:130,w:2},{x:192,y:228,ex:192,ey:196,w:2}],
  sprites:{r0:'maps/roo0.png',r1:'maps/roo1.png',r2:'maps/roo2.png'},
  data:{chimney:[237,16], fountain:[61,124], lanes:[124,130,152,168,180],
    lanterns:[[40,184],[50,186],[60,186],[70,185],[80,184],[302,185],[312,186],[322,186],[332,185],[342,184]]},
  lights:[{x:116,y:104,r:40,c:WRM,i:.55},{x:116,y:136,r:40,c:WRM,i:.55},{x:164,y:172,r:40,c:WRM,i:.55},{x:222,y:172,r:40,c:WRM,i:.55},{x:270,y:104,r:40,c:WRM,i:.55},{x:270,y:136,r:40,c:WRM,i:.55},
    {x:338,y:104,r:36,c:WRM,i:.5},{x:338,y:136,r:36,c:WRM,i:.5},{x:120,y:62,r:50,c:WRM,i:.35},{x:262,y:62,r:50,c:WRM,i:.35},{x:192,y:94,r:50,c:[255,120,220],i:.4},{x:61,y:126,r:44,c:CY,i:.45},{x:60,y:80,r:30,c:PINK,i:.4},{x:322,y:80,r:30,c:PINK,i:.4}]});
NR.TUNNEL=mv('tunnel','Border Tunnel','tunnel','A smuggling tunnel under the border. When the work lights die you switch to night vision: they can\'t see you, and you see them white-hot.',{
  start:[200,140],
  solids:[{x:296,y:136,w:34,h:10}],
  spawns:[{x:137,y:88,w:2,ladder:true},{x:396,y:140,ex:360,ey:140,w:2},{x:30,y:132,ex:100,ey:134,w:2},{x:205,y:228,ex:205,ey:200,w:2}],
  data:{ladder:[137,90], bulbs:[[176,35],[195,40],[214,44],[233,46],[252,46],[271,44],[290,41],[309,37]], shaft:[118,0,156,90], screens:[[274,72],[305,70],[64,118],[104,172]]},
  lights:[{x:60,y:132,r:60,c:WRM,i:.45},{x:137,y:80,r:40,c:[170,190,255],i:.4},{x:240,y:70,r:110,c:WRM,i:.3},{x:274,y:74,r:20,c:PINK,i:.4},{x:305,y:72,r:20,c:CY,i:.4},{x:200,y:150,r:120,c:[200,160,120],i:.15}]});
NR.WARD=mv('ward','Ward C','ward','An island asylum in a hurricane. When the storm cuts the power, every cell opens at once. Only the lighthouse beam lights the ward, and it blinds whoever it crosses.',{
  start:[180,150],
  spawns:[{x:20,y:150,ex:44,ey:160,w:1},{x:-10,y:190,ex:24,ey:190,w:2},{x:192,y:228,ex:192,ey:198,w:2},{x:330,y:228,ex:320,ey:200,w:1}],
  data:{doors:[[93,24,122,70],[171,24,200,70],[232,24,262,70]], fuse:[58,30,82,48], lamp:[81,60], lighthouse:[367,21], sea:[305,40,384,92], beam:[356,120],
    rain:[[286,0],[384,0],[384,216],[360,216],[292,60]], leds:[]},
  lights:[{x:330,y:120,r:110,c:[120,220,255],i:.4},{x:360,y:60,r:60,c:[120,200,255],i:.3},{x:192,y:120,r:150,c:[110,150,210],i:.22},{x:20,y:40,r:20,c:CY,i:.4},{x:70,y:38,r:20,c:[120,255,180],i:.4},{x:270,y:40,r:16,c:PINK,i:.4}]});
NR.GARAGE=mv('garage','Night Garage','garage','An underground garage in Los Angeles. A getaway car drifts a lap through it, blinding whoever its headlights hit and running down whoever is in its path.',{
  start:[180,140],
  solids:[{x:186,y:166,w:12,h:50}],
  spawns:[{x:88,y:70,w:2,elev:true},{x:396,y:112,ex:360,ey:114,w:2},{x:120,y:228,ex:120,ey:200,w:2},{x:260,y:228,ex:260,ey:200,w:1}],
  sprites:{car:'maps/getaway.png'},
  data:{route:[[440,110],[330,108],[190,110],[100,114],[66,130],[84,148],[150,152],[262,150],[300,132],[340,114],[440,108]],
    elev:{x:88,y:70,r:[79,41,97,69]}, tubes:[[60,17,86,20],[137,17,163,20],[205,17,231,20],[284,17,310,20]],
    city:[[350,62],[356,55],[362,70],[368,48],[372,66],[358,76],[365,58],[376,52]]},
  lights:[{x:44,y:50,r:40,c:[255,160,70],i:.5},{x:110,y:34,r:40,c:[255,160,70],i:.5},{x:259,y:34,r:40,c:[255,160,70],i:.5},{x:55,y:130,r:46,c:[255,160,70],i:.5},{x:305,y:130,r:46,c:[255,160,70],i:.5},
    {x:20,y:48,r:30,c:PINK,i:.5},{x:52,y:48,r:24,c:CY,i:.45},{x:330,y:60,r:30,c:CY,i:.45},{x:88,y:40,r:20,c:[255,120,80],i:.4},{x:180,y:140,r:150,c:[110,130,200],i:.2}]});
NR.TEMPLE=mv('temple','Temple Steps','temple','The plaza under a jungle pyramid. An eclipse swallows the light, and carved stone balls roll down the stairs and across the plaza.',{
  start:[220,150],
  solids:[{x:174,y:168,w:8,h:4},{x:212,y:184,w:8,h:4}],
  spawns:[{x:282,y:72,ex:282,ey:108,w:2},{x:118,y:-8,w:2,stairs:true},{x:122,y:205,ex:140,ey:180,w:1},{x:396,y:150,ex:304,ey:140,w:1},{x:240,y:226,ex:236,ey:196,w:1}],
  sprites:{ball:'maps/stone.png',ballG:'maps/stone-glow.png'},
  data:{stairTop:[118,-8], stairFoot:[160,106], lane:[205,330], sun:[198,15,9.5],
    flames:[[195,86],[130,113],[126,141],[178,169],[216,184],[245,82],[293,112],[303,145]],
    pillars:[[99,92,114,136],[211,46,225,92],[313,126,327,160],[239,161,251,198]],
    falls:[[30,98],[58,102],[62,160],[40,162],[34,130]], foam:[40,160,70,166], pool:[50,168,140,205]},
  lights:[{x:195,y:90,r:44,c:FIRE3,i:.5},{x:130,y:117,r:44,c:FIRE3,i:.5},{x:126,y:145,r:44,c:FIRE3,i:.5},{x:178,y:173,r:44,c:FIRE3,i:.5},{x:216,y:188,r:44,c:FIRE3,i:.5},
    {x:245,y:86,r:40,c:FIRE3,i:.45},{x:293,y:116,r:40,c:FIRE3,i:.45},{x:303,y:149,r:40,c:FIRE3,i:.45},{x:46,y:140,r:50,c:CY,i:.35},{x:90,y:186,r:60,c:[90,170,255],i:.3},{x:198,y:15,r:30,c:[255,250,230],i:.3}]});
NR.MOTEL=mv('motel','Desert Motel','motel','A lonely motel in the desert. A coin flips over the lot. Heads, they slow down. Tails, a stranger walks in, and nothing touches him for five seconds.',{
  start:[192,150],
  solids:[{x:16,y:144,w:66,h:18}],
  spawns:[{x:107,y:72,ex:107,ey:92,w:1,room:0},{x:165,y:72,ex:165,ey:92,w:1,room:1},{x:36,y:108,ex:60,ey:118,w:1},{x:-12,y:196,ex:24,ey:196,w:2},{x:396,y:196,ex:360,ey:196,w:2},{x:340,y:150,ex:320,ey:162,w:1}],
  data:{coin:[192,140], road:[192,228], doors:[[101,52,112,72],[159,52,170,72]], signs:[[26,22,62,62],[85,18,143,33]], lamps:[[106,49],[165,49],[240,62]]},
  lights:[{x:106,y:60,r:46,c:WRM,i:.6},{x:165,y:60,r:46,c:WRM,i:.6},{x:245,y:78,r:66,c:CY,i:.6},{x:50,y:110,r:40,c:WRM,i:.45},{x:114,y:30,r:50,c:PINK,i:.45},{x:45,y:45,r:50,c:[255,170,70],i:.45},{x:362,y:118,r:46,c:WRM,i:.5},{x:192,y:150,r:150,c:[120,120,190],i:.18}]});
NR.PRISON=mv('prison','Prison Yard','prison','A maximum security yard at night. Two tower searchlights sweep the yard. Whoever a beam rests on gets a red lock-on, then gunfire.',{
  start:[192,160],
  spawns:[{x:60,y:96,ex:72,ey:112,w:2,door:true},{x:110,y:228,ex:110,ey:204,w:2},{x:-10,y:185,ex:20,ey:185,w:1},{x:396,y:150,ex:336,ey:150,w:1}],
  data:{towers:[{l:[53,22],c:[118,152],a:[72,42],w:[.33,.51],ph:0},{l:[334,22],c:[266,152],a:[72,42],w:[.29,.43],ph:2}],
    windows:[[114,10,124,17],[135,10,145,17],[156,10,166,17],[177,10,187,17],[198,10,208,17],[219,10,229,17],[240,10,250,17],[261,10,271,17]],
    alarms:[[8,128],[8,155],[105,13],[278,13],[350,82]]},
  lights:[{x:132,y:56,r:60,c:[255,160,70],i:.55},{x:262,y:56,r:60,c:[255,160,70],i:.55},{x:130,y:180,r:60,c:[255,160,70],i:.55},{x:274,y:180,r:60,c:[255,160,70],i:.55},
    {x:25,y:104,r:40,c:[255,160,70],i:.5},{x:337,y:78,r:40,c:[255,160,70],i:.5},{x:362,y:120,r:40,c:[255,160,70],i:.5},{x:60,y:80,r:20,c:[120,255,220],i:.4}]});
NR.CAMPER=mv('camper','Desert Camper','camper','A beat-up camper in the desert at night. Cut or shoot the blue barrels and they burst into a yellow cloud that kills anyone who stays in it.',{
  start:[192,150],
  spawns:[{x:196,y:74,ex:196,ey:94,w:2,camper:true},{x:-12,y:140,ex:24,ey:140,w:2},{x:396,y:150,ex:362,ey:150,w:2},{x:200,y:228,ex:200,ey:204,w:2}],
  sprites:{barrel:'maps/barrel.png',barrelB:'maps/barrel-burst.png'},
  data:{barrels:[[70,130],[180,118],[296,140],[118,172],[246,168]], vent:[190,14], door:[196,72], lab:[258,92],
    flasks:[[242,80],[247,79],[252,81],[257,80],[262,81],[268,80]], eyes:[[22,64],[364,62],[30,160],[354,150]]},
  lights:[{x:196,y:82,r:56,c:WRM,i:.6},{x:150,y:42,r:30,c:WRM,i:.4},{x:228,y:42,r:30,c:WRM,i:.4},{x:258,y:92,r:60,c:[210,255,80],i:.45},{x:110,y:70,r:20,c:PINK,i:.4},{x:64,y:118,r:24,c:PINK,i:.4},{x:192,y:150,r:150,c:[150,120,140],i:.18}]});
NR.TRADING=mv('trading','Trading Floor','trading','A trading floor high in a glass tower. When the board spikes green, cash rains from the ceiling and they stop to grab it. When it crashes red, they come at you twice as fast.',{
  start:[192,140],
  spawns:[{x:192,y:66,ex:192,ey:96,w:2},{x:192,y:228,ex:192,ey:196,w:2},{x:-12,y:140,ex:108,ey:140,w:1},{x:396,y:140,ex:268,ey:140,w:1}],
  data:{ticker:[56,4,328,28], rows:[[57,5,327,11],[57,13,327,19],[57,21,327,27]], screens:[[101,35,157,49],[176,33,209,47],[228,36,257,50]],
    monitors:[[122,80],[132,74],[186,72],[200,72],[236,78],[250,74],[118,130],[94,142],[296,130],[280,124],[66,190],[90,188],[136,190],[150,188],[240,188],[262,188],[302,188],[320,190]],
    phones:[[132,100],[230,100],[100,170],[285,168]]},
  lights:[{x:192,y:16,r:100,c:[120,255,150],i:.3},{x:130,y:84,r:50,c:CY,i:.45},{x:250,y:84,r:50,c:CY,i:.45},{x:100,y:140,r:50,c:CY,i:.45},{x:290,y:132,r:50,c:CY,i:.45},
    {x:110,y:190,r:50,c:CY,i:.4},{x:270,y:190,r:50,c:CY,i:.4},{x:40,y:60,r:40,c:PINK,i:.4},{x:345,y:52,r:40,c:PINK,i:.4},{x:192,y:140,r:140,c:[100,140,220],i:.2}]});
NR.FRONTIER=mv('frontier','Frontier Town','frontier','A snowed-in frontier street. When the church bell strikes, everyone freezes, then for a moment every shot kills. Stay off the street when the dentist\'s wagon rolls through.',{
  start:[200,150], snow:true, amb:'rgb(150,160,210)',
  spawns:[{x:88,y:122,ex:98,ey:152,w:2,saloon:true},{x:172,y:104,ex:172,ey:120,w:1},{x:340,y:70,ex:330,ey:92,w:1},{x:396,y:96,ex:362,ey:100,w:2},{x:-12,y:204,ex:22,ey:200,w:2}],
  sprites:{wagon:'maps/wagon.png',wagonG:'maps/wagon-glow.png'},
  data:{bell:[323,20], bellR:[317,14,330,28], saloon:[78,108,95,123], lanterns:[[152,104],[165,102]],
    windows:[[30,76,35,85],[82,70,87,81],[106,62,112,72],[63,112,68,120],[104,102,110,112],[128,128,132,134]],
    signs:[[123,58,128,72],[48,113,54,124],[123,95,130,100]], wagon:{a:[430,86],b:[-70,212]}},
  lights:[{x:70,y:118,r:46,c:WRM,i:.55},{x:100,y:108,r:40,c:WRM,i:.5},{x:158,y:108,r:40,c:WRM,i:.5},{x:330,y:55,r:30,c:WRM,i:.4},{x:125,y:66,r:24,c:PINK,i:.45},{x:51,y:118,r:24,c:PINK,i:.45},{x:126,y:98,r:20,c:CY,i:.45},{x:192,y:150,r:160,c:[130,150,230],i:.2}]});
NR.DINER=mv('diner','Twist Diner','diner','A 1950s diner with a briefcase glowing on the counter. Cut it open and gold light freezes everyone it touches.',{
  start:[192,150],
  spawns:[{x:116,y:52,ex:116,ey:74,w:2,door:true},{x:192,y:228,ex:192,ey:198,w:2},{x:396,y:110,ex:300,ey:110,w:1},{x:-12,y:190,ex:92,ey:186,w:1}],
  sprites:{caseC:'maps/case.png',caseO:'maps/case-open.png',caseG:'maps/case-open-glow.png'},
  data:{case:[192,62], cone:{o:[192,64],len:170,half:.8}, floor:{tl:[124,98],tr:[270,98],br:[292,187],bl:[96,187],n:12,m:9},
    door:[104,10,129,52], juke:[272,46], jukeR:[262,30,284,72], sign:[82,12,96,34], trim:[[0,84],[66,4],[322,4],[384,80]],
    tails:[[8,164],[52,164],[332,168],[372,168]], steam:[158,24]},
  lights:[{x:192,y:56,r:70,c:WRM,i:.55},{x:272,y:62,r:46,c:[255,80,200],i:.45},{x:88,y:24,r:30,c:CY,i:.5},{x:40,y:50,r:40,c:PINK,i:.4},{x:345,y:50,r:40,c:PINK,i:.4},
    {x:30,y:164,r:30,c:RED2,i:.4},{x:352,y:168,r:30,c:RED2,i:.4},{x:192,y:140,r:150,c:[170,130,210],i:.2}]});

/* ---------- props on the walkable floor: what blocks feet (holes) and what fighters can stand behind (occ) ---------- */
const R4=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
Object.assign(NR.HOTEL,{
  holes:[R4(101,74,123,84),R4(275,68,297,79),R4(86,96,108,109),R4(295,116,317,127)],
  occ:[{p:[[101,56],[120,55],[123,62],[124,70],[124,84],[100,84],[99,70],[100,62]],sy:82},
       {p:[[276,54],[293,53],[297,60],[299,68],[298,80],[274,80],[273,66],[274,58]],sy:78},
       {p:[[86,80],[96,81],[108,88],[108,110],[86,110]],sy:108},
       {p:[[296,106],[312,104],[318,110],[318,128],[294,128],[293,114]],sy:126}]});
Object.assign(NR.GARDEN,{
  holes:[R4(124,163,131,174),R4(134,183,153,189),R4(236,183,254,189),R4(161,186,166,191),R4(219,186,224,191)],
  occ:[{p:[[160,166],[167,166],[167,178],[165,179],[165,191],[162,191],[162,179],[160,178]],sy:190},
       {p:[[219,166],[226,166],[226,178],[224,179],[224,191],[221,191],[221,179],[219,178]],sy:190},
       {p:R4(124,155,131,174),sy:172},{p:R4(268,156,274,174),sy:172},
       {p:R4(134,180,153,189),sy:187},{p:R4(236,180,254,189),sy:187}]});
Object.assign(NR.PRISON,{
  holes:[R4(314,147,339,155),R4(320,161,345,170),[[307,127],[330,124],[331,136],[308,137]],[[305,104],[325,103],[326,114],[306,114]],R4(45,209,50,215),R4(128,209,133,215)],
  occ:[{p:[[40,169],[61,169],[61,186],[49,186],[49,216],[46,216],[46,186],[40,186]],sy:214},
       {p:[[121,180],[140,180],[140,190],[132,190],[132,216],[129,216],[129,190],[121,190]],sy:214},
       {p:[[264,180],[283,180],[283,190],[275,190],[275,216],[272,216],[272,190],[264,190]],sy:214},
       {p:[[314,141],[322,141],[322,145],[339,145],[340,156],[314,156]],sy:154},
       {p:[[320,154],[328,154],[328,158],[345,158],[346,171],[320,171]],sy:169},
       {p:[[306,121],[330,118],[332,138],[306,138]],sy:135}]});
NR.PRISON.spawns[3]={x:302,y:80,ex:292,ey:108,w:1,leap:18};
Object.assign(NR.VILLAGE,{
  occ:[{p:[[150,163],[163,163],[163,191],[160,191],[160,185],[155,185],[154,170],[150,168]],sy:188},
       {p:[[238,163],[251,163],[251,191],[248,191],[248,185],[238,185],[237,170]],sy:188}]});
Object.assign(NR.BAMBOO,{
  occ:[{p:[[149,165],[162,165],[164,171],[164,185],[156,185],[154,186],[154,201],[149,201]],sy:195},
       {p:[[236,165],[252,165],[252,201],[247,201],[247,186],[244,185],[236,185],[236,171]],sy:195}]});
Object.assign(NR.TEMPLE,{solids:[],
  holes:[R4(175,178,183,185),R4(214,192,222,199),[[237,198],[252,196],[253,205],[237,206]]],
  occ:[{p:[[172,166],[186,166],[186,176],[183,177],[183,185],[175,185],[175,177],[172,176]],sy:184},
       {p:[[210,181],[225,181],[225,191],[222,192],[222,200],[214,200],[214,192],[210,191]],sy:199},
       {p:[[238,147],[244,140],[252,147],[253,206],[237,206]],sy:203}]});
NR.TEMPLE.spawns[3]={x:396,y:176,ex:282,ey:164,w:1};
Object.assign(NR.BATHHOUSE,{
  holes:[R4(150,166,158,178),R4(225,166,233,178)],
  occ:[{p:R4(150,150,158,178),sy:176},{p:R4(225,150,233,178),sy:176}]});
Object.assign(NR.SHRINE,{
  holes:[[[311,158],[330,158],[331,167],[310,167]]],
  occ:[{p:[[313,128],[328,128],[331,140],[328,150],[330,158],[332,167],[309,167],[311,158],[313,150],[310,140]],sy:165}]});
Object.assign(NR.MOTEL,{
  occ:[{p:[[22,133],[35,128],[47,129],[52,133],[78,135],[84,141],[85,160],[78,163],[60,165],[16,163],[10,155],[12,141]],sy:160}]});
NR.TRADING.spawns.splice(2,2,{x:110,y:132,w:1,vault:true},{x:110,y:160,w:1,vault:true},{x:270,y:132,w:1,vault:true},{x:270,y:160,w:1,vault:true});
NR.DINER.spawns[2]={x:330,y:76,ex:300,ey:100,w:1,stage:true};
NR.DINER.spawns[3]={x:-12,y:202,ex:92,ey:188,w:1};
NR.TEMPLE.spawns[2]={x:122,y:205,ex:146,ey:178,w:1};
NR.TEMPLE.spawns[4]={x:229,y:226,ex:229,ey:192,w:1};
NR.SHRINE.spawns[2]=Object.assign({},NR.SHRINE.spawns[2],{y:146,ex:300,ey:148});
NR.KAIJU.spawns[3]={x:240,y:224,ex:240,ey:154,w:3,leap:22};
Object.assign(NR.LOBBY,{occ:[{p:[[28,157],[60,157],[60,205],[54,205],[54,166],[34,166],[34,205],[28,205]],sy:200},
  {p:[[66,157],[99,157],[99,205],[93,205],[93,166],[72,166],[72,205],[66,205]],sy:200}]});
NR.HILLHOUSE.spawns[0]=Object.assign({},NR.HILLHOUSE.spawns[0],{ex:100,ey:116});

/* your Nano Banana characters, packed as sheets at 2x detail: idle frame first, then the run cycle */
NR.CHAR_META={hero:{n:5,fw:50,fh:54},grunt0:{n:5,fw:36,fh:54},grunt1:{n:5,fw:36,fh:54},grunt2:{n:5,fw:36,fh:54},tank:{n:5,fw:58,fh:68},shooter:{n:5,fw:39,fh:54},
  shield:{n:5,fw:42,fh:56},overload:{n:5,fw:36,fh:54},shinobi:{n:5,fw:47,fh:52},lancer:{n:1,fw:89,fh:56},hacker:{n:5,fw:49,fh:54},drone:{n:3,fw:45,fh:26}};
NR.loadChars=async function(){
  const slice=(sheet,m)=>{ const out=[]; for(let i=0;i<m.n;i++){ const c=cv(m.fw,m.fh); c.getContext('2d').drawImage(sheet,i*m.fw,0,m.fw,m.fh,0,0,m.fw,m.fh); out.push(c); } return out; };
  const pack=async name=>{ const m=NR.CHAR_META[name], [s,g]=await Promise.all([img('chars/'+name+'.png'),img('chars/'+name+'-glow.png')]);
    const frames=slice(s,m), glow=slice(g,m); return {frames,flipped:frames.map(NR.flip),glow,glowF:glow.map(NR.flip),res:RS}; };
  const [hero,g0,g1,g2,tank,shooter]=await Promise.all(['hero','grunt0','grunt1','grunt2','tank','shooter'].map(pack));
  NR.charArt={hero,grunt:[g0,g1,g2],tank,shooter,jin:jinPlaceholder(shooter)};
  /* stand-ins for the newer enemies until their own art arrives: recoloured thugs and gunmen */
  Object.assign(NR.charArt,{
    shield:recolor(g0,215,[34,46,84],1.1), overload:recolor(g0,26,[74,44,28],1.25), shinobi:recolor(g0,278,[16,14,24],.75),
    lancer:recolor(g0,350,[66,20,30],1.05), hacker:recolor(shooter,160,[28,62,48],1.05)});
  /* their own art, when it loads */
  const extra=['shield','overload','shinobi','lancer','hacker','drone'], got=await Promise.all(extra.map(n=>pack(n).catch(()=>null)));
  extra.forEach((n,i)=>{ if(got[i]) NR.charArt[n]=got[i]; });
};
/* recolour a sheet: bright saturated parts (hair, jacket, visor) take the new hue, dark cloth takes the new cloth colour; skin is left alone */
function recolor(src,hue,cloth,gain){
  const h2=hue/60, cl=Math.max(...cloth)||1;
  const rc=f=>{ const c=cv(f.width,f.height), x=c.getContext('2d'); x.drawImage(f,0,0);
    const im=x.getImageData(0,0,c.width,c.height), d=im.data;
    for(let i=0;i<d.length;i+=4){ if(!d[i+3]) continue;
      const r=d[i]/255, g=d[i+1]/255, b=d[i+2]/255, mx=Math.max(r,g,b), mn=Math.min(r,g,b), s=mx?(mx-mn)/mx:0;
      let h=0; if(mx>mn){ h=mx===r?((g-b)/(mx-mn))%6:mx===g?(b-r)/(mx-mn)+2:(r-g)/(mx-mn)+4; if(h<0) h+=6; }
      const skin=h>=.15&&h<=.8&&mx>.3;
      if(s>.38&&!skin){ const v=Math.min(1,mx*gain), C=v*s, X=C*(1-Math.abs(h2%2-1)), m=v-C, k=Math.floor(h2)%6;
        const [R1,G1,B1]=[[C,X,0],[X,C,0],[0,C,X],[0,X,C],[X,0,C],[C,0,X]][k]; d[i]=(R1+m)*255; d[i+1]=(G1+m)*255; d[i+2]=(B1+m)*255; }
      else if(s<.38&&mx<.55&&!skin){ const v=mx/.55; d[i]=cloth[0]*v*1.4; d[i+1]=cloth[1]*v*1.4; d[i+2]=cloth[2]*v*1.4; }
    }
    x.putImageData(im,0,0); return c; };
  const frames=src.frames.map(rc), glow=src.glow.map(rc);
  return {frames,flipped:frames.map(NR.flip),glow,glowF:glow.map(NR.flip),res:src.res,placeholder:true};
}
/* Jin stand-in until his own sprites arrive: the gunman recoloured to a teal coat with amber visor and trim */
function jinPlaceholder(src){
  const rc=f=>{ const c=cv(f.width,f.height), x=c.getContext('2d'); x.drawImage(f,0,0);
    const im=x.getImageData(0,0,c.width,c.height), d=im.data;
    for(let i=0;i<d.length;i+=4){ if(!d[i+3]) continue;
      const r=d[i], g=d[i+1], b=d[i+2], mx=Math.max(r,g,b), mn=Math.min(r,g,b), s=mx?(mx-mn)/mx:0;
      if(r>g*1.6&&r>b*1.4&&s>.45){ const v=mx/255; d[i]=255*v; d[i+1]=190*v; d[i+2]=60*v; }
      else if(s<.3&&mx<110){ const v=mx/110; d[i]=24+36*v; d[i+1]=70+70*v; d[i+2]=84+66*v; }
    }
    x.putImageData(im,0,0); return c; };
  const frames=src.frames.map(rc), glow=src.glow.map(rc);
  return {frames,flipped:frames.map(NR.flip),glow,glowF:glow.map(NR.flip),res:src.res,placeholder:true};
}

function img(src){ return new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=()=>rej(new Error('image failed: '+src)); i.src=src; }); }
function toCanvas(im,w,h){ const c=cv(w,h), x=c.getContext('2d'); x.imageSmoothingEnabled=true; x.imageSmoothingQuality='high'; x.drawImage(im,0,0,w,h); return c; }
NR.loadImageMap=async function(cfg){
  const [b,g]=await Promise.all([img(cfg.base),img(cfg.glow)]);
  /* art already at full size is drawn straight from the image, so 30-odd maps don't each hold two canvases in memory */
  const fit=im=>im.width===W*RS&&im.height===H*RS?im:toCanvas(im,W*RS,H*RS);
  const m={id:cfg.id,name:cfg.name,tag:cfg.tag,blurb:cfg.blurb,base:fit(b),signs:[{x:0,y:0,c:fit(g),w:W,h:H,flick:0,ph:0}],
    lights:cfg.lights,solids:[],props:[],poly:cfg.poly,start:cfg.start,spawns:cfg.spawns,gate:cfg.gate,pond:cfg.pond,petals:!!cfg.petals,crowd:false,user:false};
  if(cfg.train){
    const T=cfg.train, ims=await Promise.all([img(T.img),img(T.open),img(T.glow),img(T.openGlow)]);
    m.train=Object.assign({},T,{c:ims[0],o:ims[1],cg:ims[2],og:ims[3]});
  }
  if(cfg.ship){ const S=cfg.ship, ims=await Promise.all([img(S.img),img(S.glow)]); m.ship=Object.assign({},S,{c:ims[0],g:ims[1]}); }
  if(cfg.crate){
    const K=cfg.crate, ims=await Promise.all([img(K.img),img(K.open),img(K.glow),img(K.openGlow)]);
    let fx=0, fy=0; for(const p of K.foot){ fx+=p[0]; fy+=p[1]; } fx/=K.foot.length; fy/=K.foot.length;
    const sx=K.cx-fx*K.w, sy=K.cy-fy*K.h;
    m.crate=Object.assign({},K,{c:ims[0],o:ims[1],cg:ims[2],og:ims[3],sx,sy,
      footW:K.foot.map(p=>[sx+p[0]*K.w,sy+p[1]*K.h]), doorW:[sx+K.door[0]*K.w,sy+K.door[1]*K.h]});
  }
  if(cfg.traffic){
    const lanes=await Promise.all(cfg.traffic.lanes.map(async L=>{ const [c,g]=await Promise.all([img(L.img),img(L.glow)]);
      const dx=L.b[0]-L.a[0], dy=L.b[1]-L.a[1], len=Math.hypot(dx,dy); return Object.assign({},L,{c,g,len,ux:dx/len,uy:dy/len}); }));
    m.traffic={lanes};
  }
  if(cfg.club){ const K=cfg.club, ims=await Promise.all([img(K.ball.img),img(K.ball.glow)]); m.club=Object.assign({},K,{ball:Object.assign({},K.ball,{c:ims[0],g:ims[1]})}); }
  if(cfg.crest){ const cr=await img(cfg.crest); m.signs.push({x:0,y:0,c:toCanvas(cr,W*RS,H*RS),w:W,h:H,flick:0,ph:0,pulse:true}); }
  if(cfg.fg){ m.fg=await Promise.all(cfg.fg.map(async f=>Object.assign({},f,{c:await img(f.img)}))); }
  if(cfg.lasers){ m.lasers=cfg.lasers; m.koi=cfg.koi; m.led=cfg.led; m.lanterns=cfg.lanterns; }
  if(cfg.smirror){ const M=cfg.smirror, ims=await Promise.all([img(M.img),img(M.broken),img(M.glow),img(M.brokenGlow)]);
    m.smirror=Object.assign({},M,{c:ims[0],b:ims[1],g:ims[2],bg:ims[3]}); m.panels=cfg.panels; }
  if(cfg.tea) m.tea=cfg.tea;
  if(cfg.bell){ const B=cfg.bell, ims=await Promise.all([img(B.img),img(B.glow)]); m.bell=Object.assign({},B,{c:ims[0],g:ims[1]}); }
  m.ice=cfg.ice||null; m.snow=!!cfg.snow; m.hallFx=cfg.hallFx;
  if(cfg.raid){ const RD=cfg.raid, ims=await Promise.all([img(RD.img),img(RD.glow)]); m.raid=Object.assign({},RD,{c:ims[0],g:ims[1],cf:NR.flip(ims[0]),gf:NR.flip(ims[1])}); m.mud=cfg.mud; m.tower=cfg.tower; m.visor=cfg.visor; m.lanternsV=cfg.lanterns; }
  if(cfg.stalks){ const S=cfg.stalks, ims=await Promise.all([img(S.img),img(S.glow)]); m.stalks=Object.assign({},S,{c:ims[0],g:ims[1]}); m.bambooFx=cfg.bambooFx; }
  if(cfg.hall){ m.hall=cfg.hall; }
  if(cfg.mod){ m.mod=cfg.mod; m.D=cfg.data||{}; m.spr={};
    if(cfg.sprites) await Promise.all(Object.entries(cfg.sprites).map(async([k,src])=>{ m.spr[k]=await img(src); })); }
  if(cfg.mud&&!m.mud) m.mud=cfg.mud;
  if(cfg.mudColor) m.mudColor=cfg.mudColor;
  if(cfg.solids) m.solids=cfg.solids;
  /* props standing on the floor: holes block walking (low ones let bullets fly over), occ are cut out of the art so fighters behind them are hidden */
  if(cfg.holes) m.holes=cfg.holes.map(h=>{ const P=h.p||h; let cx=0, cy=0; for(const q of P){ cx+=q[0]; cy+=q[1]; } cx/=P.length; cy/=P.length;
    let r=0; for(const q of P) r=Math.max(r,Math.hypot(q[0]-cx,q[1]-cy)); return {p:P,low:!!h.low,cx,cy,r}; });
  if(cfg.occ) m.occ=cfg.occ.map(o=>{ const P=o.p; let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const q of P){ x0=Math.min(x0,q[0]); y0=Math.min(y0,q[1]); x1=Math.max(x1,q[0]); y1=Math.max(y1,q[1]); }
    x0=Math.floor(x0); y0=Math.floor(y0); x1=Math.ceil(x1); y1=Math.ceil(y1); const w=x1-x0, h=y1-y0;
    const cut=src=>{ const c=cv(w*RS,h*RS), x=c.getContext('2d'); x.drawImage(src,x0*RS,y0*RS,w*RS,h*RS,0,0,w*RS,h*RS);
      x.globalCompositeOperation='destination-in'; x.beginPath(); P.forEach((q,i)=>{ const px=(q[0]-x0)*RS, py=(q[1]-y0)*RS; i?x.lineTo(px,py):x.moveTo(px,py); }); x.closePath(); x.fill(); return c; };
    return {x0,y0,x1,y1,w,h,sy:o.sy,c:cut(m.base),g:cut(m.signs[0].c)}; });
  if(cfg.amb) m.amb=cfg.amb;
  m.rain=!!cfg.rain; m.lightning=!!cfg.lightning; m.doorFx=cfg.doorFx;
  return m;
};
})();
