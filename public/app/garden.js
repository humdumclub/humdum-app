(function(){
"use strict";
/* ===== Cozy: Our Balcony. One 3D balcony garden for the two of them. =====
   The room keeps the balcony and is asked for every change. Between changes this phone works out the growth
   itself with the same rules (rules.js), so nothing has to be sent just because time passed. */
var HD=window.Humdum;if(!HD)return;
var A=HD.api,R0=HumRoom.data,RU=window.HumRules,HR=36e5,DAY=864e5,T=null;
var esc=function(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]})};
function mb(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hs(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function cl(x,a,b){return x<a?a:x>b?b:x}
function lerp(a,b,t){return a+(b-a)*t}
function ease(t){t=cl(t,0,1);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function pop(t){t=cl(t,0,1);var c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)}

/* ---------- catalogue ---------- */
var PL=RU.PLANTS;
var KINDS=Object.keys(PL);
var PACKS={monsoon:{n:"Monsoon Bloom pack",p:49,d:"Lavender and bougainvillea"},sea:{n:"Sea-facing balcony",p:99,d:"Glass railing, marble floor, the sea"},hill:{n:"Hill cottage",p:99,d:"Wooden railing, stone wall, pine hills"},goa:{n:"Goa terrace",p:99,d:"Balusters, palms and tiled roofs"},jhoola:{n:"Jhoola swing",p:39,d:"A wooden swing for two"}};
var SKINS=[
 {id:"blr",n:"Bangalore balcony",d:"Grill railing, red oxide floor, rain trees",wall:"#F4EADB",ceil:"#F8F2E8",floor:"oxide",rail:"grill",railCol:"#6F7E8E",bd:"city",pot:"terra",frame:"#A08672"},
 {id:"sea",n:"Sea-facing high-rise",d:"Glass railing, marble floor, the sea",wall:"#F3F1EC",ceil:"#F8F7F3",floor:"marble",rail:"glass",railCol:"#BFC8CF",bd:"sea",pot:"blue",frame:"#B4BCC2",pack:"sea"},
 {id:"hill",n:"Hill cottage",d:"Wooden railing, stone wall, pine hills",wall:"#B9AE9F",ceil:"#A88466",floor:"wood",rail:"wood",railCol:"#9A7356",bd:"hills",pot:"terra",frame:"#8A6A50",pack:"hill",stone:1},
 {id:"goa",n:"Goa terrace",d:"White balusters, ochre walls, palms",wall:"#F0C9A0",ceil:"#F6EAD6",floor:"oxide2",rail:"baluster",railCol:"#F7F4EE",bd:"goa",pot:"terra",frame:"#6E9DB5",pack:"goa"}
];
var PROPS=[
 {id:"fairy",n:"Fairy lights",d:"Warm bulbs along the top"},
 {id:"lantern",n:"Brass lantern",d:"Hangs in the middle, glows at night"},
 {id:"chairs",n:"Cane chairs",d:"Two chairs and a chai table"},
 {id:"feeder",n:"Bird feeder",d:"Sparrows and bulbuls drop by"},
 {id:"rug",n:"Dhurrie rug",d:"Striped cotton rug"},
 {id:"chime",n:"Wind chime",d:"Sways in the breeze"},
 {id:"swing",n:"Jhoola swing",d:"A wooden swing for two",pack:"jhoola"}
];
var SL=[
 {id:"L1",v:"L",sz:"L",p:[-1.96,0,1.6]},{id:"L2",v:"L",sz:"M",p:[-1.98,0,1.0]},
 {id:"L3",v:"L",sz:"S",p:[-2.12,1.12,1.3]},{id:"L4",v:"L",sz:"S",p:[-2.12,1.12,.72]},
 {id:"C1",v:"C",sz:"M",p:[-.78,0,1.72]},{id:"C2",v:"C",sz:"L",p:[0,0,1.74]},{id:"C3",v:"C",sz:"M",p:[.78,0,1.72]},
 {id:"R1",v:"R",sz:"L",p:[1.96,0,1.6]},{id:"R2",v:"R",sz:"M",p:[1.98,0,.98]},
 {id:"R3",v:"R",sz:"b",p:[2.2,1.06,1.05]},{id:"R4",v:"R",sz:"h",p:[1.86,1.58,1.25]}
];
var SLM={};SL.forEach(function(s){SLM[s.id]=s});
/* internal L looks toward -x, which is on your right when you face out; labels follow what you see */
var VNAME={L:"Right",C:"Centre",R:"Left"},VORD=["R","C","L"];
function cname(p){var c=PL[p.k];return c.cn?c.cn[p.col%c.cn.length]:""}

/* ---------- simulation (works without 3D) ---------- */
function stage(p){return p.g<.12?0:p.g<.4?1:p.g<.7?2:p.g<.92?3:4}
var STN=["Seed","Sprout","Growing","Budding","In bloom"];
function stName(p){var s=stage(p);return s===4&&!PL[p.k].cols?"Full grown":STN[s]}
function NOW(){return R0.now()}
function dry(p,t){return Math.max(0,(t||NOW())-p.lw)}
function droop(p,t){var s=dry(p,t);return s<2*DAY?0:cl((s-2*DAY)/(4*DAY),0,1)}
/* G: the shared balcony as it stands now, grown on this phone from the room's last word */
var G=null;
function pull(){var r=R0.get("garden","g");G=r?JSON.parse(JSON.stringify(r.data)):null;if(G)RU.grow(G,NOW());return G}
/* what this phone last showed, so the next visit can point out what changed */
var SKEY="humdum-garden-seen",SEEN={t:0,ver:{}};try{SEEN=JSON.parse(localStorage.getItem(SKEY))||SEEN}catch(e){}
function save(){try{localStorage.setItem(SKEY,JSON.stringify(SEEN))}catch(e){}}
function lcn(k){return PL[k].n.toLowerCase()}
function fits(k,sz){return PL[k].fit.indexOf(sz==="b"?"b":sz==="h"?"h":sz)>-1}
function owned(pack){return !pack||!!(G.owned||{})[pack]}
function dayNo(){return Math.floor((NOW()-G.created)/DAY)+1}
function thirsty(){return !G?0:SL.filter(function(s){var p=G.pots[s.id];return p&&dry(p)>=30*HR}).length}
function ago(ms){var m=Math.round(ms/6e4);if(m<2)return "just now";if(m<60)return m+" min ago";var h=Math.round(m/60);if(h<24)return h+"h ago";var d=Math.round(h/24);return d+(d===1?" day ago":" days ago")}
function dur(ms){var h=Math.max(1,Math.round(ms/HR));return h<24?h+"h":Math.round(h/24*10)/10+" days"}
function isPt(id){return id!=="sys"&&id!==R0.me()}
function who(e){return isPt(e.who)?A.pt():"You"}
function line(e){return e.who==="sys"?e.txt:who(e)+" "+e.txt}

/* ---------- tile ---------- */
function tileStatus(){
 if(!pull())return "";
 var th=thirsty(),last=G.log.filter(function(e){return isPt(e.who)}).pop();
 return '<span class="gbs">'+(th?'<i class="t">'+th+' thirsty</i>':last&&last.t>SEEN.t?'<i class="t">New</i>':'<i>Day '+dayNo()+'</i>')+'</span>'}
window.HumGardenThirsty=function(){pull();return thirsty()};
var GAME={title:"Our Balcony",app:"garden",cat:"cozy",tint:"tp",wide:true,mount:mount,get icon(){return tileStatus()}};
HD.registerGame(GAME);

/* ---------- loader ---------- */
var THREE_URL="/app/three-0.149.0.min.js",thrQ=null;
function loadThree(cb){
 if(window.THREE){cb(true);return}
 if(thrQ){thrQ.push(cb);return}thrQ=[cb];
 var s=document.createElement("script");s.src=THREE_URL;s.async=true;
 s.onload=function(){var q=thrQ;thrQ=null;q.forEach(function(f){f(!!window.THREE)})};
 s.onerror=function(){var q=thrQ;thrQ=null;s.remove();q.forEach(function(f){f(false)})};
 document.head.appendChild(s);
}

/* ---------- icons ---------- */
var IC={
 x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13"/></svg>',
 bag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>',
 drop:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3c3.5 4.6 6 8 6 11a6 6 0 0 1-12 0c0-3 2.5-6.4 6-11z"/></svg>',
 lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
 fwd:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/></svg>'
};

/* ---------- graphics level + crash breadcrumbs ----------
 If a phone browser kills the tab mid-load, the next open steps down a level by itself. */
var QKEY="humdum-garden-q",BKEY="humdum-garden-boot",Q="smooth",QN={smooth:"Smooth",light:"Light",basic:"Basic"},STG={three:"loading 3D",art:"loading the pictures",renderer:"starting graphics",world:"building the balcony",frame:"drawing the first frame",run:"in its first minute"};
var QP={smooth:{dpr:2,aa:true,crit:1,tx:2048},light:{dpr:1.75,aa:false,crit:1,tx:1536},basic:{dpr:1,aa:false,crit:.5,tx:1024}};
function lsGet(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var BOOT=null;function crumb(st){if(!BOOT)BOOT={t0:Date.now(),q:Q};BOOT.s=st;BOOT.t=Date.now();lsSet(BKEY,BOOT)}
function pickQ(){var q=lsGet(QKEY),b=lsGet(BKEY),coarse=window.matchMedia&&matchMedia("(pointer:coarse)").matches;Q=QP[q]?q:coarse?"light":"smooth";var rec=null;
 if(b&&b.s&&b.s!=="ok"&&Date.now()-b.t<30*60e3&&(b.s!=="run"||b.t-b.t0<60e3)){var down=b.q==="smooth"?"light":"basic";if(QP[down]&&(Q===b.q||Q==="smooth")){Q=down;lsSet(QKEY,Q)}rec=b.s}
 try{localStorage.removeItem(BKEY)}catch(e){}BOOT=null;var P=QP[Q];P.dprNow=Math.min(window.devicePixelRatio||1,coarse?P.dpr:Math.max(P.dpr,1.75));return rec}
/* ================= 3D ================= */
var V3,UP,_o,_m4;
var R={};/* runtime: renderer, scene, camera, etc. */
function V(x,y,z){return new T.Vector3(x,y,z)}
function cvs(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
function ctex(c,rx,ry){var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=4;return t}
function std(c,rough,o){var m=new T.MeshStandardMaterial({color:c,roughness:rough==null?.8:rough,metalness:0});if(o)Object.keys(o).forEach(function(k){if(k==="color")m.color.set(o[k]);else m[k]=o[k]});return m}
/* shared geometries */
var GEO={};
function initGeo(){
 GEO.sph=new T.SphereGeometry(1,20,14);GEO.sphL=new T.SphereGeometry(1,10,8);
 GEO.cyl=new T.CylinderGeometry(1,1,1,10,1);GEO.cyl.translate(0,.5,0);GEO.cone=new T.ConeGeometry(1,1,10,1);GEO.cone.translate(0,.5,0);GEO.box=new T.BoxGeometry(1,1,1);
 Object.keys(GEO).forEach(function(k){GEO[k].userData.shared=true});
}

/* ---------- rendered art ----------
 Everything you see is pre-rendered or pre-lit (files in garden/): plants are sprites, the room, pots and decor carry baked day and night light.
 The phone only blends pictures, so there are no live shadows and very little geometry. */
var ART="garden/",PM={"sprout":[0.1589,0.1215,-0.0251,[]],"aloe_1":[0.1579,0.1122,-0.0176,[]],"marker":[0.106,0.1195,-0.0283,[]],"marigold_4_0":[0.5865,0.4457,-0.0584,[[-0.0109,0.3308],[-0.2103,0.276],[0.1518,0.1579],[0.0783,0.3265],[-0.0732,0.186],[0.0305,0.3449],[-0.1847,0.2348],[0.003,0.2883]]],"marigold_3_0":[0.5138,0.4105,-0.0733,[]],"marigold_2":[0.3373,0.2693,-0.0485,[]],"marigold_4_1":[0.5865,0.4457,-0.0584,[[-0.0109,0.3308],[-0.2103,0.276],[0.1518,0.1579],[0.0783,0.3265],[-0.0732,0.186],[0.0305,0.3449],[-0.1847,0.2348],[0.003,0.2883]]],"marigold_3_1":[0.5138,0.4105,-0.0733,[]],"marigold_4_2":[0.5865,0.4457,-0.0584,[[-0.0109,0.3308],[-0.2103,0.276],[0.1518,0.1579],[0.0783,0.3265],[-0.0732,0.186],[0.0305,0.3449],[-0.1847,0.2348],[0.003,0.2883]]],"marigold_3_2":[0.5138,0.4105,-0.0733,[]],"marigold_w":[0.5228,0.3742,-0.1266,[]],"petunia_4_0":[0.7311,0.3167,-0.0868,[[0.0081,0.1711],[0.1177,0.1335],[-0.3222,0.0832],[0.0618,0.1276],[0.3216,0.0375],[-0.1848,0.1499],[0.141,-0.0237],[-0.1548,0.115]]],"petunia_3_0":[0.5392,0.2895,-0.0817,[]],"petunia_2":[0.3742,0.1888,-0.06,[]],"petunia_4_1":[0.7311,0.3167,-0.0868,[[0.0081,0.1711],[0.1177,0.1335],[-0.3222,0.0832],[0.0618,0.1276],[0.3216,0.0375],[-0.1848,0.1499],[0.141,-0.0237],[-0.1548,0.115]]],"petunia_3_1":[0.5392,0.2895,-0.0817,[]],"petunia_4_2":[0.7311,0.3167,-0.0868,[[0.0081,0.1711],[0.1177,0.1335],[-0.3222,0.0832],[0.0618,0.1276],[0.3216,0.0375],[-0.1848,0.1499],[0.141,-0.0237],[-0.1548,0.115]]],"petunia_3_2":[0.5392,0.2895,-0.0817,[]],"petunia_w":[0.4404,0.2575,-0.1588,[]],"tulsi_2":[0.2235,0.2379,-0.0184,[]],"tulsi_4":[0.4079,0.4537,-0.0207,[[-0.0043,0.3312],[0.0083,0.3825],[0.0894,0.3464],[-0.1628,0.2396],[0.1181,0.3028],[0.073,0.3979],[0.0237,0.2789],[0.0256,0.3854]]],"tulsi_3":[0.3479,0.3832,-0.0211,[]],"tulsi_w":[0.548,0.4331,-0.0565,[[0.0015,0.1549],[0.0248,0.2622],[0.1758,0.1972],[-0.253,0.0281],[0.2412,0.1421],[0.1904,0.2827],[0.0344,0.0853],[0.0281,0.336]]],"money_2":[0.3582,0.3299,-0.2199,[]],"money_4":[0.5165,0.5359,-0.3571,[]],"money_h_2":[0.3913,0.4713,-0.3613,[]],"money_h_4":[0.517,0.8057,-0.6268,[]],"money_w":[0.4717,0.4972,-0.3738,[]],"aloe_2":[0.349,0.1995,-0.022,[]],"aloe_4":[0.4844,0.2874,-0.025,[]],"aloe_w":[0.5707,0.2657,-0.025,[]],"jasmine_4_0":[0.5454,0.4692,-0.0614,[[-0.0258,0.3361],[0.0654,0.3652],[-0.1121,0.1921],[0.1085,0.2147],[0.126,0.1471],[0.129,0.1075],[0.1171,0.2397],[-0.1645,0.2072]]],"jasmine_3_0":[0.5357,0.4,-0.0303,[]],"jasmine_2":[0.2948,0.2502,-0.0371,[]],"jasmine_w":[0.5682,0.3591,-0.0595,[]],"sunflower_4_0":[0.5545,1.0007,-0.0162,[[0.0117,0.8363]]],"sunflower_3_0":[0.4818,0.7971,-0.0157,[]],"sunflower_2":[0.3302,0.5326,-0.015,[]],"sunflower_4_1":[0.5545,1.0007,-0.0162,[[0.0117,0.8363]]],"sunflower_3_1":[0.4818,0.7971,-0.0157,[]],"sunflower_4_2":[0.5545,1.0007,-0.0162,[[0.0117,0.8363]]],"sunflower_3_2":[0.4818,0.7971,-0.0157,[]],"sunflower_w":[0.2327,0.9303,-0.1493,[]],"hibiscus_4_0":[0.7378,0.6949,-0.036,[[-0.0372,0.5242],[-0.1008,0.5998],[0.1063,0.5345],[-0.0815,0.2806],[0.0709,0.5616],[0.1993,0.3637],[-0.2723,0.4805],[0.1181,0.4998]]],"hibiscus_3_0":[0.477,0.632,-0.0568,[]],"hibiscus_2":[0.4313,0.3735,-0.0207,[]],"hibiscus_4_1":[0.7378,0.6949,-0.036,[[-0.0372,0.5242],[-0.1008,0.5998],[0.1063,0.5345],[-0.0815,0.2806],[0.0709,0.5616],[0.1993,0.3637],[-0.2723,0.4805],[0.1181,0.4998]]],"hibiscus_3_1":[0.477,0.632,-0.0568,[]],"hibiscus_4_2":[0.7378,0.6949,-0.036,[[-0.0372,0.5242],[-0.1008,0.5998],[0.1063,0.5345],[-0.0815,0.2806],[0.0709,0.5616],[0.1993,0.3637],[-0.2723,0.4805],[0.1181,0.4998]]],"hibiscus_3_2":[0.477,0.632,-0.0568,[]],"hibiscus_w":[0.6632,0.6129,-0.1083,[]],"rose_4_0":[0.5317,0.6377,-0.0533,[[-0.0014,0.521],[0.1583,0.3674],[-0.0551,0.3885],[0.1734,0.4652],[0.0974,0.4603],[-0.1568,0.4313],[0.0786,0.3823]]],"rose_3_0":[0.4555,0.518,-0.0222,[]],"rose_2":[0.356,0.3079,-0.0232,[]],"rose_4_1":[0.5317,0.6377,-0.0533,[[-0.0014,0.521],[0.1583,0.3674],[-0.0551,0.3885],[0.1734,0.4652],[0.0974,0.4603],[-0.1568,0.4313],[0.0786,0.3823]]],"rose_3_1":[0.4555,0.518,-0.0222,[]],"rose_4_2":[0.5317,0.6377,-0.0533,[[-0.0014,0.521],[0.1583,0.3674],[-0.0551,0.3885],[0.1734,0.4652],[0.0974,0.4603],[-0.1568,0.4313],[0.0786,0.3823]]],"rose_3_2":[0.4555,0.518,-0.0222,[]],"rose_4_3":[0.5317,0.6377,-0.0533,[[-0.0014,0.521],[0.1583,0.3674],[-0.0551,0.3885],[0.1734,0.4652],[0.0974,0.4603],[-0.1568,0.4313],[0.0786,0.3823]]],"rose_3_3":[0.4555,0.518,-0.0222,[]],"rose_w":[0.5332,0.5612,-0.108,[]],"lavender_4_0":[0.4608,0.4608,-0.0345,[[0.0146,0.2961],[0.08,0.24],[0.0423,0.3148],[-0.0926,0.3473],[-0.0124,0.2923],[-0.1329,0.3086],[-0.0589,0.2376],[0.1155,0.3309]]],"lavender_3_0":[0.3928,0.3778,-0.0325,[]],"lavender_2":[0.2321,0.1624,-0.0263,[]],"lavender_4_1":[0.4608,0.4608,-0.0345,[[0.0146,0.2961],[0.08,0.24],[0.0423,0.3148],[-0.0926,0.3473],[-0.0124,0.2923],[-0.1329,0.3086],[-0.0589,0.2376],[0.1155,0.3309]]],"lavender_3_1":[0.3928,0.3778,-0.0325,[]],"lavender_w":[0.5307,0.3397,-0.1498,[]],"bougain_4_0":[0.8323,0.6114,-0.0316,[[0.0247,0.2234],[0.1282,0.22],[-0.0948,0.1526],[0.1682,0.1955],[0.0504,0.291],[-0.0239,0.1714],[0.1123,0.2914],[-0.1556,0.2079]]],"bougain_3_0":[0.684,0.5441,-0.0487,[]],"bougain_2":[0.3984,0.3699,-0.0226,[]],"bougain_4_1":[0.8323,0.6114,-0.0316,[[0.0247,0.2234],[0.1282,0.22],[-0.0948,0.1526],[0.1682,0.1955],[0.0504,0.291],[-0.0239,0.1714],[0.1123,0.2914],[-0.1556,0.2079]]],"bougain_3_1":[0.684,0.5441,-0.0487,[]],"bougain_4_2":[0.8323,0.6114,-0.0316,[[0.0247,0.2234],[0.1282,0.22],[-0.0948,0.1526],[0.1682,0.1955],[0.0504,0.291],[-0.0239,0.1714],[0.1123,0.2914],[-0.1556,0.2079]]],"bougain_3_2":[0.684,0.5441,-0.0487,[]],"bougain_w":[0.7633,0.5463,-0.1446,[]]},TX={},JX={};
function tex(n){if(TX[n])return TX[n];var t=new T.Texture();TX[n]=t;t.userData.keep=true;t.anisotropy=4;t.p=new Promise(function(ok,no){var im=new Image();im.onload=function(){t.image=fitTex(im,n);t.needsUpdate=true;ok()};im.onerror=function(){no(new Error(n))};im.src=ART+n+".webp"});t.p.catch(function(){});return t}
/* keep graphics memory in budget: each level caps how wide a picture may be */
function fitTex(im,n){var cap=QP[Q].tx,big=Math.max(im.width,im.height);if(/^(blr|sea|hill|goa)_[dn]$/.test(n)||/^(pots|props)/.test(n))cap/=2;if(big<=cap)return im;var k=cap/big,c=cvs(Math.round(im.width*k),Math.round(im.height*k)),x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(im,0,0,c.width,c.height);return c}
function getJ(n){return JX[n]||(JX[n]=fetch(ART+n+".json").then(function(r){if(!r.ok)throw new Error(n);return r.json()}))}
var JD={};
function skinArt(S){return {t:[S.id+"_c",S.id+"_d",S.id+"_n","pots_"+S.pot+"_d","pots_"+S.pot+"_n",ALBD[S.bd],ALBD[S.bd]+"_lit"],j:[S.id,"pots_"+S.pot]}}
var ALBD={city:"city",sea:"sea",hills:"hills",goa:"goa"};
/* load what a balcony needs; step(done,total) reports progress */
function loadArt(S,all,step){
 var a=skinArt(S),t=a.t.slice(),j=a.j.slice();if(all){t.push("props_d","props_n","rug","soil","wings","clouds");j.push("props");SL.forEach(function(s){var p=G.pots[s.id];if(p){var k=spr(s,p).k;if(t.indexOf(k)<0)t.push(k)}})}
 var n=0,N=t.length+j.length,tick=function(){n++;if(step)step(n,N)};
 return Promise.all(t.map(function(k){return tex(k).p.then(tick)}).concat(j.map(function(k){return getJ(k).then(function(d){JD[k]=d;tick()})})));
}
function b64(s,C){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)}
function geom(d){var g=new T.BufferGeometry(),q=b64(d.p,Int16Array),p=new Float32Array(q.length);for(var i=0;i<q.length;i++)p[i]=q[i]/4000;g.setAttribute("position",new T.BufferAttribute(p,3));if(d.u)g.setAttribute("uv",new T.BufferAttribute(b64(d.u,Uint16Array),2,true));["c","d","n"].forEach(function(k){if(typeof d[k]==="string")g.setAttribute("v"+k,new T.BufferAttribute(b64(d[k],Uint8Array),3,true))});g.setIndex(new T.BufferAttribute(b64(d.i,d.big?Uint32Array:Uint16Array),1));return g}
/* light shared by every material: nt 0 day..1 night */
var LU=null;
var GTM="uniform float nt,ex;uniform vec3 tD,tN;vec3 lin(vec3 c){return pow(c,vec3(2.2));}vec3 tm(vec3 c){c*=ex;return pow(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),vec3(1./2.2));}\n";
function lmat(vs,fs,un,o){var u=Object.assign({},LU,un||{});return new T.ShaderMaterial(Object.assign({uniforms:u,vertexShader:vs,fragmentShader:GTM+fs,toneMapped:false,fog:false},o||{}))}
var VS_UV="varying vec2 u;varying vec3 w;void main(){u=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}";
var VS_VC="attribute vec3 vc,vd,vn;varying vec3 a,d,n;varying vec2 u;void main(){a=vc;d=vd;n=vn;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
function matShell(S){return lmat(VS_UV,"uniform sampler2D c,d,n;uniform vec3 sk;uniform float gl;varying vec2 u;varying vec3 w;void main(){vec3 L=3.*(lin(texture2D(d,u).rgb)*tD*(1.-nt)+lin(texture2D(n,u).rgb)*tN*nt);vec3 k=lin(texture2D(c,u).rgb)*L;if(w.y<.01&&w.z>-.09){float f=pow(1.-clamp(normalize(cameraPosition-w).y,0.,1.),4.);k+=sk*f*gl*min(L.g,1.);}gl_FragColor=vec4(tm(k),1.);}",{c:{value:tex(S.id+"_c")},d:{value:tex(S.id+"_d")},n:{value:tex(S.id+"_n")},gl:{value:{blr:.5,sea:.75,hill:.18,goa:.3}[S.id]}},{side:T.DoubleSide})}
function matBaked(d,n){return lmat(VS_UV,"uniform sampler2D d,n;varying vec2 u;void main(){vec3 k=lin(texture2D(d,u).rgb)*2.2*tD*(1.-nt)+lin(texture2D(n,u).rgb)*tN*nt;gl_FragColor=vec4(tm(k),1.);}",{d:{value:tex(d)},n:{value:tex(n)}},{side:T.DoubleSide})}
function matVC(map){return lmat(VS_VC,(map?"uniform sampler2D m;":"")+"varying vec3 a,d,n;varying vec2 u;void main(){"+(map?"vec4 t=texture2D(m,u);if(t.a<.4)discard;vec3 b=lin(t.rgb);":"vec3 b=lin(a);")+"vec3 L=3.*(lin(d)*tD*(1.-nt)+lin(n)*tN*nt);gl_FragColor=vec4(tm(b*L),1.);}",map?{m:{value:tex(map)}}:null,{side:T.DoubleSide})}

/* ---------- plants: one sprite each, turned to face the camera ---------- */
var PSZ={S:.66,M:.92,L:1.1,b:.62,h:.95},CE=Math.cos(18*Math.PI/180);
function sizeOf(g){return g<.12?0:cl(.1+.9*Math.pow((g-.1)/.82,.8),.1,1)}
/* which picture, and how big, for a plant in its present state */
function spr(slot,p){
 var c=PL[p.k],st=stage(p),dr=droop(p),k=p.k,col=c.cols?p.col%c.cols.length:0,sc=1,h=k==="money"&&(slot.sz==="h")?"_h":"";
 if(st===0)return p.g>.05?{k:k==="aloe"?"aloe_1":"sprout",sc:.35+p.g*3}:{k:"marker",sc:1};
 if(st===1)return {k:k==="aloe"?"aloe_1":"sprout",sc:lerp(.75,1.35,cl((p.g-.12)/.28,0,1))};
 if(dr>.5)return {k:k+"_w",sc:st===2?.7:st===3?.92:1};
 if(st===2)return {k:k+h+"_2",sc:lerp(.72,1.25,cl((p.g-.4)/.3,0,1))};
 if(st===3)sc=lerp(.92,1,cl((p.g-.7)/.22,0,1));
 if(k==="tulsi")return {k:"tulsi_"+st,sc:sc};
 if(k==="money"||k==="aloe")return {k:k+h+"_4",sc:sc*(st===3?.92:1)};
 return {k:k+"_"+st+"_"+col,sc:sc};
}
var PG=null;
function plantMat(k,dr,ph,flip){var m=PM[k];return lmat("uniform vec3 sz;uniform float tt,ph,dr,fl;varying vec2 u;void main(){u=vec2(fl>.5?1.-uv.x:uv.x,uv.y);float y=sz.z+uv.y*sz.y,h=max(0.,y);y=y>0.?y*(1.-.2*dr):y;float x=position.x*sz.x*(1.+.08*dr)+(sin(tt*1.15+ph+y*3.)+.4*sin(tt*2.7+ph*2.+y*7.))*.012*h*h/(sz.y*sz.y+.05)*sz.y*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,0.,1.);}",
 "uniform sampler2D m;uniform vec3 pt;uniform float dr;varying vec2 u;void main(){vec4 t=texture2D(m,u);if(t.a<.02)discard;vec3 c=lin(t.rgb);float l=dot(c,vec3(.3,.6,.1));c=mix(c,l*vec3(1.35,1.05,.42),dr*.8);c*=pt;gl_FragColor=vec4(pow(c,vec3(1./2.2)),t.a);}",
 {m:{value:tex(k)},sz:{value:new T.Vector3(m[0],m[1]/CE,m[2]/CE)},ph:{value:ph},dr:{value:dr},fl:{value:flip?1:0}},{transparent:true,depthWrite:false,side:T.DoubleSide})}
function buildPlant(slot,p,cam){
 PLG();
 var r=mb(hs(slot.id+p.at)),s=spr(slot,p),dr=s.k.slice(-2)==="_w"?0:droop(p),ps=stage(p)<2?(slot.sz==="S"||slot.sz==="b"?.9:1.15):PSZ[slot.sz]*s.sc;if(stage(p)<2)ps*=s.sc;
 var grp=new T.Group(),body=new T.Group(),bills=[],pts=[],m=PM[s.k];grp.add(body);
 var two=slot.sz==="b"&&s.k!=="marker"?[[-.14,1,0],[.13,.92,1]]:[[0,1,r()<.5?1:0]];if(p.k==="money"&&slot.sz==="b")two=[[0,1.05,0]];
 two.forEach(function(q){var b=new T.Group();b.position.z=q[0];var me=new T.Mesh(PG,plantMat(s.k,dr,r()*6,q[2]));me.frustumCulled=false;if(!tex(s.k).image){me.visible=false;tex(s.k).p.then(function(){me.visible=true})}b.add(me);body.add(b);bills.push({g:b,m:me,s:ps*q[1]});
  if(stage(p)===4&&dr<.6){var yaw=Math.atan2(cam.x,cam.z);m[3].forEach(function(t){var x=t[0]*(q[2]?-1:1)*ps*q[1];pts.push(V(Math.cos(yaw)*x+Math.sin(yaw)*.05,t[1]/CE*ps*q[1],q[0]-Math.sin(yaw)*x+Math.cos(yaw)*.05))})}});
 grp.userData={body:body,fl:new T.Group(),pts:pts,bills:bills,off:slot.sz==="b"?.13:slot.sz==="h"?.2:POTD[slot.sz].r*1.12};
 return grp;
}
/* face the camera, and step in front of the pot rim without moving on screen */
var _p=null,_d=null;
function faceCam(cam){if(!_p){_p=V(0,0,0);_d=V(0,0,0)}SL.forEach(function(s){var pl=R.plants[s.id];if(!pl)return;var ud=pl.userData;ud.bills.forEach(function(b){b.g.getWorldPosition(_p);_d.copy(cam.position).sub(_p);var L=_d.length(),k=Math.min(.5,ud.off/L);b.m.position.copy(_d).multiplyScalar(k);b.m.scale.setScalar(b.s*(1-k));b.m.rotation.y=Math.atan2(_d.x,_d.z);b.m.renderOrder=10-Math.round(L*2)/10})})}
function draw(cam){faceCam(cam);(R.keeps||[]).forEach(function(k){var p=k.g.position,dx=cam.position.x-p.x,dz=cam.position.z-p.z;k.m.rotation.y=Math.atan2(dx,dz);k.m.renderOrder=10-Math.round(Math.hypot(dx,cam.position.y-p.y,dz)*2)/10});R.rd.render(R.sc,cam)}

function glowTex(col){var c=cvs(64,64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.2,col);g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,64,64);var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.userData.keep=true;return t}

/* ---------- time of day ---------- */
var TK=[
 [0,{top:"#1C2552",bot:"#3B4680",glow:"#000000",hs:"#6A78B8",hg:"#2A2438",hi:.6,sc:"#B8C8FF",si:.35,sp:[-4,6,5],tint:"#66709F",win:1,nt:1}],
 [5,"N"],
 [6.2,{top:"#9DB4DE",bot:"#F7CDB0",glow:"#FFC69A",hs:"#D4DCF2",hg:"#8A7464",hi:.8,sc:"#FFD0A8",si:1,sp:[5,1.8,6],tint:"#F5E0D2",win:.3,nt:.15}],
 [7.6,"D"],[16.4,"D"],
 [18,{top:"#7684BE",bot:"#F6B79A",glow:"#FFAE84",hs:"#C8BCE0",hg:"#7A6058",hi:.75,sc:"#FFB894",si:1.05,sp:[6,1.2,5],tint:"#EFCDC2",win:.6,nt:.45}],
 [19.3,"N"],[24,"N"]];
var DAYK={top:"#6FA6E2",bot:"#D9E8F6",glow:"#FFF1DC",hs:"#E2EDFF",hg:"#9C8A7A",hi:1.05,sc:"#FFEBD4",si:1.75,sp:[-3,6,5],tint:"#FFFFFF",win:0,nt:0};
function tod(t){var d=new Date(t),h=d.getHours()+d.getMinutes()/60;var ks=TK.map(function(k){return [k[0],k[1]==="N"?TK[0][1]:k[1]==="D"?DAYK:k[1]]});
 for(var i=0;i<ks.length-1;i++)if(h>=ks[i][0]&&h<=ks[i+1][0]){var a=ks[i][1],b=ks[i+1][1],f=(h-ks[i][0])/(ks[i+1][0]-ks[i][0]||1),o={};
  Object.keys(a).forEach(function(k){var va=a[k],vb=b[k];if(typeof va==="number")o[k]=lerp(va,vb,f);else if(Array.isArray(va))o[k]=va.map(function(v,j){return lerp(v,vb[j],f)});else o[k]=new T.Color(va).lerp(new T.Color(vb),f)});
  if(h>9&&h<16)o.sp=[lerp(-4,4,(h-9)/7),6,5];return o}
 return null}

/* ---------- scene ---------- */
function start(root){
 T=window.THREE;T.ColorManagement.legacyMode=false;V3=T.Vector3;UP=new T.Vector3(0,1,0);_o=new T.Object3D();_m4=new T.Matrix4();if(!GEO.sph)initGeo();
 var cv=document.createElement("canvas");root.insertBefore(cv,root.firstChild);
 var P=QP[Q];crumb("renderer");var rd;try{rd=new T.WebGLRenderer({canvas:cv,antialias:P.aa,preserveDrawingBuffer:false,powerPreference:"default"})}catch(e){root.querySelector(".cg-load").innerHTML="<p>Your browser couldn't open 3D. Try another browser.</p>";return false}
 cv.addEventListener("webglcontextlost",function(e){e.preventDefault();alive=false;cancelAnimationFrame(RAF);if(UI.root&&!UI.root.querySelector(".cg-load"))UI.root.insertAdjacentHTML("beforeend",'<div class="cg-load"><span>The balcony needed a breather.</span><button class="btn sm" data-g="close">Close and reopen</button></div>')},false);
 rd.setPixelRatio(P.dprNow);rd.outputEncoding=T.sRGBEncoding;rd.toneMapping=T.NoToneMapping;
 var sc=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.03,200);
 R={rd:rd,sc:sc,cam:cam,root:root,cv:cv,pots:{},plants:{},anim:[],crit:[],view:"C",tw:null,t0:performance.now(),lastSim:0,sel:null,hl:{}};
 LU={nt:{value:0},ex:{value:.95},tD:{value:new T.Color(1,1,1)},tN:{value:new T.Color(1,1,1)},sk:{value:new T.Color(1,1,1)},pt:{value:new T.Color(1,1,1)},tt:{value:0}};R.tint=new T.Color(1,1,1);
 /* sky */
 var skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new T.Color()},bot:{value:new T.Color()},glow:{value:new T.Color()},sd:{value:V(0,1,0)},cl:{value:tex("clouds")},cc:{value:new T.Color(1,1,1)},tt:LU.tt},
  vertexShader:"varying vec3 vp;void main(){vp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"uniform vec3 top,bot,glow,sd,cc;uniform sampler2D cl;uniform float tt;varying vec3 vp;void main(){vec3 d=normalize(vp);float h=clamp(d.y*1.4+.12,0.,1.);vec3 c=mix(bot,top,pow(h,.75));c+=glow*pow(max(dot(d,normalize(sd)),0.),18.)*.22;c+=glow*pow(max(dot(d,normalize(sd)),0.),400.)*.8;float az=atan(vp.x,vp.z)/6.2832,el=asin(clamp(d.y,-1.,1.))/1.1;float q=texture2D(cl,vec2(az*2.+tt*.0006,el*1.15+.02)).r*smoothstep(.02,.16,el);c=mix(c,cc,q*.85);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}"});tex("clouds").wrapS=T.RepeatWrapping;
 R.sky=new T.Mesh(new T.SphereGeometry(90,24,16),skyM);sc.add(R.sky);
 var sp=[];var rr=mb(5);for(var i=0;i<500;i++){var a=rr()*Math.PI*2,e=.08+rr()*1.4;sp.push(Math.cos(a)*Math.cos(e)*80,Math.sin(e)*80,Math.sin(a)*Math.cos(e)*80)}
 var sg=new T.BufferGeometry();sg.setAttribute("position",new T.Float32BufferAttribute(sp,3));R.stars=new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:.35,transparent:true,opacity:0,fog:false,depthWrite:false}));sc.add(R.stars);
 R.moon=new T.Sprite(new T.SpriteMaterial({map:glowTex("rgba(255,248,225,.9)"),transparent:true,fog:false,depthWrite:false}));R.moon.position.set(-25,32,60);R.moon.scale.set(9,9,1);sc.add(R.moon);
 R.hemi=new T.HemisphereLight(0xffffff,0x444444,.8);sc.add(R.hemi);
 R.sun=new T.DirectionalLight(0xffffff,2);sc.add(R.sun);sc.add(R.sun.target);R.sun.target.position.set(0,.5,1);
 R.amb=new T.AmbientLight(0xffffff,.22);sc.add(R.amb);
 R.bulbT=(function(){var c=cvs(32,32),x=c.getContext("2d"),g=x.createRadialGradient(13,12,1,16,16,15);g.addColorStop(0,"#fff");g.addColorStop(.75,"#fff");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,32,32);var t=new T.CanvasTexture(c);t.userData.keep=true;return t})();
 R.glowT=glowTex("rgba(255,196,110,.9)");R.ffT=glowTex("rgba(230,255,170,.9)");
 R.dropT=(function(){var c=cvs(64,64),x=c.getContext("2d");x.fillStyle="rgba(255,255,255,.92)";x.beginPath();x.arc(32,32,26,0,Math.PI*2);x.fill();x.fillStyle="#3F8FD8";x.beginPath();x.moveTo(32,12);x.bezierCurveTo(44,28,46,34,46,38);x.arc(32,38,14,0,Math.PI);x.bezierCurveTo(18,34,20,28,32,12);x.fill();var t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t})();
 R.nt=0;buildCritterKit();crumb("world");buildWorld();
 return true;
}
function disposeTree(o){o.traverse(function(n){if(n.geometry&&!n.geometry.userData.shared)n.geometry.dispose();if(n.material){(Array.isArray(n.material)?n.material:[n.material]).forEach(function(m){if(m.map&&!m.map.userData.keep)m.map.dispose();m.dispose()})}})}
function skin(){return SKINS.filter(function(s){return s.id===G.skin})[0]||SKINS[0]}
function addM(par,geo,mat,x,y,z,sx,sy,sz,rx,ry,rz){var m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);if(rx||ry||rz)m.rotation.set(rx||0,ry||0,rz||0);par.add(m);return m}
function buildWorld(){
 var sc=R.sc;if(R.world){sc.remove(R.world);disposeTree(R.world)}if(R.bd){sc.remove(R.bd);disposeTree(R.bd)}
 var S=skin(),W=new T.Group(),d=JD[S.id];R.world=W;sc.add(W);
 W.add(new T.Mesh(geom(d.shell),matShell(S)));W.add(new T.Mesh(geom(d.trim),matVC()));
 W.add(new T.Mesh(geom(JD["pots_"+S.pot]),matBaked("pots_"+S.pot+"_d","pots_"+S.pot+"_n")));
 /* the room behind the curtains */
 R.inM=new T.MeshBasicMaterial({color:0x9a8468,side:T.BackSide,toneMapped:false,fog:false});var ig=new T.BoxGeometry(5.2,2.8,3.6),ii=Array.prototype.slice.call(ig.index.array);ii.splice(24,6);ig.setIndex(ii);ig.clearGroups();addM(W,ig,R.inM,0,1.38,-1.95,1,1,1);
 if(S.id==="sea"){var gm=new T.MeshBasicMaterial({color:0xdff2f6,transparent:true,opacity:.10,depthWrite:false,toneMapped:false,side:T.DoubleSide});R.glM=gm;addM(W,new T.PlaneGeometry(4.7,.95),gm,.06,.56,2.02,1,1,1).renderOrder=11;addM(W,new T.PlaneGeometry(2.02,.95),gm,2.36,.56,1,1,1,1,0,Math.PI/2,0).renderOrder=11}else R.glM=null;
 buildBackdrop(S);buildPots(W);buildKeeps();buildProps();refreshAll(false);
}
/* the view outside: a rendered panorama wrapped round the balcony, lit windows added at night */
function buildBackdrop(S){
 var g=new T.Group();R.bd=g;var nu=48,nv=10,p=[],uv=[],ix=[],Rr=70,k=ALBD[S.bd];
 for(var j=0;j<=nv;j++)for(var i=0;i<=nu;i++){var a=(i/nu-.5)*224*Math.PI/180,b=(-36+64*j/nv)*Math.PI/180;p.push(-Math.sin(a)*Math.cos(b)*Rr,Math.sin(b)*Rr,Math.cos(a)*Math.cos(b)*Rr);uv.push(i/nu,j/nv)}
 for(j=0;j<nv;j++)for(i=0;i<nu;i++){var q=j*(nu+1)+i;ix.push(q,q+1,q+nu+2,q,q+nu+2,q+nu+1)}
 var ge=new T.BufferGeometry();ge.setAttribute("position",new T.Float32BufferAttribute(p,3));ge.setAttribute("uv",new T.Float32BufferAttribute(uv,2));ge.setIndex(ix);
 R.bdM=lmat(VS_UV,"uniform sampler2D m,l;uniform vec3 bt;uniform float wn;varying vec2 u;void main(){vec4 t=texture2D(m,u);vec3 c=lin(t.rgb)*bt+lin(texture2D(l,u).rgb)*wn;float a=max(t.a,min(1.,wn*1.5*texture2D(l,u).r));gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),a);}",{m:{value:tex(k)},l:{value:tex(k+"_lit")},bt:{value:new T.Color(1,1,1)},wn:{value:0}},{side:T.DoubleSide,transparent:true,depthWrite:false});
 var m=new T.Mesh(ge,R.bdM);m.position.set(0,1.45,.6);m.renderOrder=-2;g.add(m);R.sc.add(g);
}
var POTD={S:{r:.12,h:.17},M:{r:.165,h:.24},L:{r:.21,h:.33}};
function blob(par,x,z,rx,rz,a){if(!R.blobT)R.blobT=(function(){var c=cvs(64,64),X=c.getContext("2d"),g=X.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,"rgba(20,8,4,.9)");g.addColorStop(.45,"rgba(20,8,4,.55)");g.addColorStop(1,"rgba(20,8,4,0)");X.fillStyle=g;X.fillRect(0,0,64,64);var t=new T.CanvasTexture(c);t.userData.keep=true;return t})();
 var m=addM(par,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:R.blobT,transparent:true,opacity:a,depthWrite:false,toneMapped:false,fog:false}),x,.013,z,rx*2,rz*2,1,-Math.PI/2,0,0);m.renderOrder=1;return m}
function buildPots(W){
 var st=tex("soil");st.wrapS=st.wrapT=T.RepeatWrapping;st.encoding=T.sRGBEncoding;
 SL.forEach(function(s){
  var g=new T.Group();g.position.set(s.p[0],s.p[1],s.p[2]);W.add(g);var soilY,ring=.24,hit,soil=new T.MeshBasicMaterial({map:st,toneMapped:false,fog:false});
  if(s.sz==="b"){soilY=.172;addM(g,new T.PlaneGeometry(.145,.53),soil,0,.1712,0,1,1,1,-Math.PI/2,0,0);hit=[.3,.4,.62]}
  else if(s.sz==="h"){soilY=.005;addM(g,new T.CircleGeometry(.163,20),soil,0,.002,0,1,1,1,-Math.PI/2,0,0);ring=.2;hit=[.4,.7,.4]}
  else{var d=POTD[s.sz];soilY=d.h*.88;addM(g,new T.CircleGeometry(d.r*.92,28),soil,0,d.h*.87,0,1,1,1,-Math.PI/2,0,0);if(s.sz==="S")soilY=d.h*.96;ring=d.r*1.25;hit=[d.r*2.6,d.h+.5,d.r*2.6]}
  var hm=new T.Mesh(GEO.box,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hm.scale.set(hit[0],hit[1],hit[2]);hm.position.y=s.sz==="h"?-.15:hit[1]/2;hm.userData.slot=s.id;g.add(hm);
  var rg=new T.Mesh(new T.TorusGeometry(ring,.008,8,48),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false}));rg.rotation.x=Math.PI/2;rg.position.y=s.sz==="h"?.02:s.sz==="b"?.18:.02;if(s.sz==="b")rg.scale.set(.6,1.4,1);g.add(rg);
  var dp=new T.Sprite(new T.SpriteMaterial({map:R.dropT,transparent:true,depthWrite:false,depthTest:false,fog:false,toneMapped:false}));dp.scale.set(.085,.085,1);dp.visible=false;dp.renderOrder=20;g.add(dp);
  R.pots[s.id]={g:g,soil:soil,soilY:soilY,hit:hm,ring:rg,drop:dp,wet:0};
 });
}
function soilCol(P){P.soil.color.copy(R.tint||new T.Color(1,1,1)).multiplyScalar(lerp(.62,1.35,P.wet))}
function camDirFor(s){var v=VIEWS[s.v],c=V(v.p[0],v.p[1],v.p[2]);return c.sub(V(s.p[0],s.p[1],s.p[2]))}
function refreshPot(id,anim){
 var s=SLM[id],P=R.pots[id],p=G.pots[id];if(!P)return;
 if(R.plants[id]){P.g.remove(R.plants[id]);disposeTree(R.plants[id]);R.plants[id]=null}
 P.wet=p?cl(dry(p)/(2*DAY),0,1):1;soilCol(P);P.drop.visible=!!(p&&dry(p)>=30*HR);
 if(!p){return}
 var q=spr(s,p),m=PM[q.k];P.drop.position.y=P.soilY+(s.sz==="h"?.3:Math.min(.95,(m[1]+m[2])*q.sc*(stage(p)<2?1:PSZ[s.sz])+.07));
 var pl=buildPlant(s,p,camDirFor(s));pl.position.y=P.soilY;P.g.add(pl);R.plants[id]=pl;
 if(anim)R.anim.push({id:id,t0:performance.now(),k:anim,from:anim.from==null?0:anim.from});
}
function refreshAll(animate){SL.forEach(function(s){refreshPot(s.id,null)});spawnCritters()}

/* ---------- the Thank-you Jar and the Compliments pot, each on its own stool ----------
 One upright picture each, painted from what is really in the jar and the pot right now. Tap one to open it; back returns to the balcony. */
var KEEPS=[{id:"jar",app:"Thank-you Jar",p:[-.42,0,1.42]},{id:"pot",app:"Compliments",p:[.42,0,1.42]}],KW=.62,KH=.62*640/384/Math.cos(28*Math.PI/180),KB=.1/Math.cos(28*Math.PI/180);
function pic(u){return new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i)};i.onerror=no;i.src=u})}
function buildKeeps(){
 R.keeps=[];if(!window.HumJar||!window.HumPot)return;var W=R.world,rr=R;
 KEEPS.forEach(function(k){
  var g=new T.Group();g.position.set(k.p[0],k.p[1],k.p[2]);W.add(g);blob(W,k.p[0]+.03,k.p[2]-.02,.27,.25,.55);
  var hm=new T.Mesh(GEO.box,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})),ht=k.id==="pot"?.82:.56;hm.scale.set(.38,ht,.34);hm.position.y=ht/2;hm.userData.keep=k.app;g.add(hm);
  var c=cvs(384,640),t=new T.CanvasTexture(c),x=c.getContext("2d");t.anisotropy=4;if(TX["keep:"+k.id])TX["keep:"+k.id].dispose();TX["keep:"+k.id]=t;
  var me=new T.Mesh(PLG(),lmat("varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*"+KW.toFixed(4)+",position.y*"+KH.toFixed(4)+"-"+KB.toFixed(4)+",0.,1.);}","uniform sampler2D m;uniform vec3 pt;varying vec2 u;void main(){vec4 t=texture2D(m,u);if(t.a<.02)discard;vec3 c=lin(t.rgb)*pt;gl_FragColor=vec4(pow(c,vec3(1./2.2)),t.a);}",{m:{value:t}},{transparent:true,depthWrite:false,depthTest:false}));
  me.frustumCulled=false;me.visible=false;g.add(me);R.keeps.push({g:g,m:me,hit:hm});
  var need=k.id==="jar"?[ART+"keep_stool.webp",ART+"keep_jar.webp","jar/hearts_day.webp"]:[ART+"keep_pot.webp","pot/sheet_day.webp","pot/stems_day.webp"];
  Promise.all(need.map(pic)).then(function(i){if(R!==rr||!alive)return;x.drawImage(i[0],0,0);
   if(k.id==="jar"){HumJar.paint(x,192,441,.373,i[2]);x.drawImage(i[1],0,0)}else HumPot.paint(x,192,335,.369,i[1],i[2]);
   t.needsUpdate=true;me.visible=true},function(){});
 });
}
function PLG(){if(!PG){PG=new T.PlaneGeometry(1,1,1,8);PG.translate(0,.5,0);PG.userData.shared=true}return PG}

/* ---------- props ---------- */
function buildProps(){
 if(R.propG){R.world.remove(R.propG);disposeTree(R.propG)}
 var g=new T.Group(),D=JD.props;R.propG=g;R.world.add(g);R.fairyB=[];R.chime=R.lanternG=R.feeder=R.swing=R.fairyM=R.lanternGlass=R.lanternGlow=null;if(!D)return;
 if(!R.propM||R.propM.gone){R.propM=1}
 var pm=matBaked("props_d","props_n");
 /* hung things pivot at their hook */
 function hung(k,x,y,z){var ge=geom(D[k]);ge.translate(-x,-y,-z);var h=new T.Group();h.position.set(x,y,z);h.add(new T.Mesh(ge,pm));g.add(h);return h}
 if(G.props.rug){var ru=new T.Mesh(geom(D.rug),matVC("rug"));g.add(ru)}
 if(G.props.chairs){g.add(new T.Mesh(geom(D.chairs),pm));blob(g,-2.0,.49,.36,.36,.5);blob(g,-1.05,.44,.36,.36,.5);blob(g,-1.52,.52,.27,.27,.42)}
 if(G.props.lantern){var L=hung("lantern",0,2.75,1.82);R.lanternG=L;
  var gm=new T.MeshBasicMaterial({color:0xffe0b0,transparent:true,opacity:.35,side:T.DoubleSide,toneMapped:false,depthWrite:false});addM(L,new T.CylinderGeometry(.078,.074,.185,20,1,true),gm,0,-.655,0,1,1,1);R.lanternGlass=gm;
  var gs=new T.Sprite(new T.SpriteMaterial({map:R.glowT,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,toneMapped:false}));gs.position.set(0,-.655,0);gs.scale.set(.95,.95,1);gs.renderOrder=12;L.add(gs);R.lanternGlow=gs}
 if(G.props.feeder)R.feeder=hung("feeder",1.22,2.75,1.88);
 if(G.props.chime)R.chime=hung("chime",-1.3,2.75,1.86);
 if(G.props.swing&&owned("jhoola")){R.swing=hung("swing",1.25,2.75,.42);blob(g,1.25,.42,.36,.6,.42)}
 if(G.props.fairy){g.add(new T.Mesh(geom(D.fairy),matVC()));
  var cur=new T.CatmullRomCurve3([V(-2.3,2.62,2.0),V(-1.55,2.34,2.0),V(-.78,2.62,2.0),V(0,2.34,2.0),V(.78,2.62,2.0),V(1.55,2.34,2.0),V(2.3,2.62,2.0),V(2.3,2.36,1.0),V(2.3,2.62,0.05)]),ps=[];for(var i=0;i<=60;i++){var p=cur.getPoint(i/60);ps.push(p.x,p.y-.022,p.z)}
  var pg=new T.BufferGeometry();pg.setAttribute("position",new T.Float32BufferAttribute(ps,3));
  R.fairyM=new T.PointsMaterial({size:.034,map:R.bulbT,color:0xffe2b0,transparent:true,depthWrite:false,toneMapped:false,fog:false});R.fairyB=new T.PointsMaterial({size:.19,map:R.glowT,color:0xffb860,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,toneMapped:false,fog:false});
  var a=new T.Points(pg,R.fairyM),b=new T.Points(pg,R.fairyB);a.renderOrder=12;b.renderOrder=13;g.add(a);g.add(b)}
}

/* ---------- critters ---------- */
var CK={};
function buildCritterKit(){
 var wg=new T.PlaneGeometry(1,1);wg.translate(.5,0,0);wg.userData.shared=true;CK.wing=wg;
 var wt=tex("wings");wt.encoding=T.sRGBEncoding;CK.wt=new T.MeshStandardMaterial({map:wt,transparent:true,alphaTest:.4,side:T.DoubleSide,roughness:.6,emissive:0xffffff,emissiveMap:wt,emissiveIntensity:.22});CK.bf={};
 ["tiger","lemon","blue","moth"].forEach(function(k,i){var g=wg.clone(),u=g.attributes.uv;for(var n=0;n<u.count;n++)u.setXY(n,(i+u.getX(n))/4,1-u.getY(n));g.userData.shared=true;CK.bf[k]=g});
 CK.fea=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});CK.shy=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35});
 CK.body=std("#1E1A16",.6);CK.bee=std("#E2B12A",.6);CK.red=std("#C5181C",.35);CK.black=std("#151515",.4);CK.green=std("#6FA33A",.6);CK.spar=std("#8A6A48",.8);CK.spar2=std("#D9C7A8",.85);CK.beak=std("#3A3026",.5);CK.sun=std("#2C3E7A",.3,{metalness:.5});CK.sunY=std("#E8B83A",.5);
 CK.ffMat=new T.PointsMaterial({size:.07,map:R.ffT,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,fog:false});
}
function flowersWorld(kinds){var out=[];SL.forEach(function(s){var p=G.pots[s.id],pl=R.plants[s.id];if(!p||!pl||stage(p)<4||droop(p)>.6)return;if(kinds&&PL[p.k].att.filter(function(a){return kinds.indexOf(a)>-1}).length===0)return;pl.updateWorldMatrix(true,false);pl.userData.pts.forEach(function(pt){out.push({p:pt.clone().applyMatrix4(pl.matrixWorld),s:s.id})})});return out}
function mkButterfly(kind){var g=new T.Group(),b=new T.Mesh(GEO.sphL,CK.body);b.scale.set(.004,.004,.022);g.add(b);var L=new T.Mesh(CK.bf[kind],CK.wt),Rw=new T.Mesh(CK.bf[kind],CK.wt);var sc=kind==="moth"?.036:.062;L.scale.set(sc,sc,1);Rw.scale.set(-sc,sc,1);L.rotation.x=Rw.rotation.x=-Math.PI/2;var lp=new T.Group(),rp=new T.Group();lp.add(L);rp.add(Rw);g.add(lp);g.add(rp);g.userData={L:lp,R:rp};return g}
function mkBee(){var g=new T.Group(),b=new T.Mesh(GEO.sphL,CK.bee);b.scale.set(.007,.007,.011);g.add(b);var s=new T.Mesh(GEO.sphL,CK.black);s.scale.set(.0072,.0072,.004);s.position.z=-.002;g.add(s);var wm=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,side:T.DoubleSide});var L=new T.Mesh(CK.wing,wm),Rw=new T.Mesh(CK.wing,wm);L.scale.set(.012,.008,1);Rw.scale.set(-.012,.008,1);L.rotation.x=Rw.rotation.x=-Math.PI/2;var lp=new T.Group(),rp=new T.Group();lp.position.y=rp.position.y=.006;lp.add(L);rp.add(Rw);g.add(lp);g.add(rp);g.userData={L:lp,R:rp};return g}
function mkLady(){var g=new T.Group(),b=new T.Mesh(new T.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2),CK.red);b.scale.set(.006,.005,.008);g.add(b);var h=new T.Mesh(GEO.sphL,CK.black);h.scale.set(.0035,.003,.003);h.position.z=.008;g.add(h);for(var i=0;i<5;i++){var d=new T.Mesh(GEO.sphL,CK.black);d.scale.set(.0012,.0006,.0012);var a=i*1.3;d.position.set(Math.cos(a)*.0035,.0045,Math.sin(a)*.004);g.add(d)}return g}
function mkHopper(){var g=new T.Group(),b=new T.Mesh(GEO.sphL,CK.green);b.scale.set(.004,.005,.022);g.add(b);var h=new T.Mesh(GEO.sphL,CK.green);h.scale.set(.004,.005,.005);h.position.set(0,.002,.02);g.add(h);[-1,1].forEach(function(s){var l=new T.Mesh(GEO.cyl,CK.green);l.scale.set(.0012,.024,.0012);l.position.set(s*.004,0,-.004);l.rotation.set(-2.3,0,s*.3);g.add(l)});return g}
/* a body lofted along rings [z,y,half-width,half-height], coloured feather by feather */
function loft(rg,col){var N=18,p=[],c=[],ix=[],q=new T.Color();rg.forEach(function(r,i){for(var j=0;j<=N;j++){var a=j/N*Math.PI*2,x=Math.sin(a),y=Math.cos(a);p.push(x*r[2],r[1]+y*r[3],r[0]);q.set(col(y,Math.abs(x),i/(rg.length-1),j,i));c.push(q.r,q.g,q.b)}});for(var i=0;i<rg.length-1;i++)for(var j=0;j<N;j++){var k=i*(N+1)+j;ix.push(k,k+1,k+N+2,k,k+N+2,k+N+1)}var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("color",new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g}
function mkBird(sun){var g=new T.Group(),bm=sun?CK.shy:CK.fea;bm.side=T.DoubleSide;
 var body=new T.Mesh(loft([[-.047,.043,.001,.001],[-.040,.042,.011,.009],[-.026,.038,.020,.018],[-.010,.035,.0265,.0245],[.006,.035,.0275,.0265],[.020,.041,.0245,.0265],[.031,.051,.0185,.0215],[.038,.060,.014,.015]],function(y,x,t,j,i){if(sun)return y>-.1?(t>.6?"#3A2C8C":"#27367E"):t>.75?"#5A2A7A":"#EFC23C";if(t>.72&&y<-.35)return "#26201C";return y>.15?((j+i)%2?"#8A5A34":"#5A3820"):y>-.25?"#B79C7C":"#DDD2BF"}),bm);g.add(body);
 var tl=new T.Mesh(GEO.box,sun?CK.sun:CK.spar);tl.scale.set(.017,.0035,.045);tl.position.set(0,.044,-.063);tl.rotation.x=-.25;g.add(tl);
 var hd=new T.Group();hd.position.set(0,.065,.03);g.add(hd);
 hd.add(new T.Mesh(loft([[-.017,0,.001,.001],[-.013,.001,.0115,.0115],[-.004,.002,.0178,.0172],[.006,.002,.0170,.0165],[.014,.0005,.0115,.0112],[.019,-.001,.005,.005],[.021,-.001,.001,.001]],function(y,x,t){if(sun)return y>-.2?"#2B3A96":"#4A2A80";if(y>.62)return "#7F7B76";if(y<-.45&&t>.4)return "#1F1A17";if(x>.6&&y<.35)return t<.4?"#8A4E2A":"#E6E0D4";return "#7A4A2A"}),bm));
 var bk=new T.Mesh(GEO.cone,CK.beak);bk.scale.set(.0048,sun?.034:.0135,.0048);bk.rotation.x=Math.PI/2+(sun?.3:.1);bk.position.set(0,-.001,.0175);hd.add(bk);
 [-1,1].forEach(function(s){var e=new T.Mesh(GEO.sphL,CK.black);e.scale.set(.0026,.0030,.0030);e.position.set(s*.0145,.0045,.0085);hd.add(e)});
 var wl=new T.Group(),wr=new T.Group();[wl,wr].forEach(function(w,i){var m=new T.Mesh(loft([[-.045,-.004,.0008,.002],[-.030,-.003,.0022,.008],[-.012,0,.0034,.0145],[.006,.003,.0036,.0145],[.018,.004,.0020,.008],[.022,.004,.0005,.001]],function(y,x,t,j,k){if(sun)return "#1F2A66";if(k===4)return "#EDE4D2";return y<-.3?"#4A3020":(j%2?"#8E5C36":"#6A4226")}),bm);w.add(m);w.position.set(i?-.0265:.0265,.041,0);m.rotation.y=i?.12:-.12;g.add(w)});
 [-1,1].forEach(function(s){var l=new T.Mesh(GEO.cyl,CK.beak);l.scale.set(.0014,.014,.0014);l.position.set(s*.008,0,0);g.add(l)});
 g.userData={hd:hd,wl:wl,wr:wr};return g}
function clearCritters(){R.crit.forEach(function(c){R.sc.remove(c.o)});R.crit=[];if(R.ff){R.sc.remove(R.ff);R.ff.geometry.dispose();R.ff=null}}
function spawnCritters(){
 if(!R.sc)return;clearCritters();var o=tod(NOW()),night=o.nt>.5,r=mb(hs(NOW()/HR|0));
 var alive=SL.filter(function(s){return G.pots[s.id]}).length;
 var CQ=QP[Q].crit;if(!CQ&&!night)return;
 if(!night){
  var bf=flowersWorld(["butterfly"]);var nb=Math.round(Math.min(3,Math.ceil(bf.length/2))*CQ);for(var i=0;i<nb;i++){var k=["tiger","lemon","blue"][i%3],m=mkButterfly(k);R.sc.add(m);var t0=bf[(r()*bf.length)|0].p;m.position.copy(t0).add(V(r()-.5,.6+r()*.4,r()-.5));R.crit.push({k:"bf",o:m,tg:t0,ph:r()*9,rest:0})}
  var be=flowersWorld(["bee"]);for(i=0;i<Math.min(2,be.length);i++){var bb=mkBee();R.sc.add(bb);bb.position.copy(be[i].p);R.crit.push({k:"bee",o:bb,tg:be[i].p,ph:r()*9,pool:be})}
  var lb=flowersWorld(["ladybird"]);if(lb.length){var l=mkLady();R.sc.add(l);var base=lb[0].p.clone().add(V(.02,-.08,.02));l.position.copy(base);R.crit.push({k:"lady",o:l,base:base,ph:0})}
  var gh=SL.filter(function(s){var p=G.pots[s.id];return p&&stage(p)>=2&&PL[p.k].att.indexOf("grasshopper")>-1&&s.sz!=="h"});if(gh.length){var s0=gh[0],P=R.pots[s0.id],hp=mkHopper();R.sc.add(hp);var rad=s0.sz==="b"?.1:POTD[s0.sz].r*1.05;R.crit.push({k:"hop",o:hp,c:V(s0.p[0],s0.p[1]+P.soilY+.012,s0.p[2]),rad:rad,a:0,ph:0,jt:3})}
  if(G.props.feeder&&R.feeder){var n=1+(flowersWorld(["bird"]).length?1:0);for(i=0;i<n;i++){var bd=mkBird(false);R.sc.add(bd);R.crit.push({k:"bird",o:bd,spot:i,ph:r()*9,st:"perch",tt:3+r()*4})}}
  var sb=flowersWorld(["sunbird"]);if(sb.length){var sbd=mkBird(true);sbd.scale.setScalar(.7);R.sc.add(sbd);R.crit.push({k:"sunbird",o:sbd,pool:sb,i:0,ph:0,tt:0})}
 }else if(alive){
  var N=Math.round((12+alive*2)*(CQ?Math.max(.5,CQ):.4)),pos=new Float32Array(N*3),seeds=[];for(i=0;i<N;i++){seeds.push([r()*4.2-2.1,.2+r()*1.8,r()*2.6+.2,r()*9,r()*9]);}
  var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));R.ff=new T.Points(g,CK.ffMat);R.ff.userData.seeds=seeds;R.ff.frustumCulled=false;R.sc.add(R.ff);
  if(G.props.lantern||flowersWorld(["moth"]).length){for(i=0;i<2;i++){var mt=mkButterfly("moth");R.sc.add(mt);R.crit.push({k:"moth",o:mt,ph:r()*9})}}
 }
}
var _v=null;
function updCritters(t,dt){
 if(!_v)_v=new T.Vector3();
 R.crit.forEach(function(c){var o=c.o,ud=o.userData;
  if(c.k==="bf"||c.k==="moth"){
   var tg=c.k==="moth"?V(Math.sin(t*1.3+c.ph)*.25,1.85+Math.sin(t*2.1+c.ph)*.15,1.7+Math.cos(t*1.7+c.ph)*.25):c.tg;
   if(c.k==="bf"&&c.rest>0){c.rest-=dt;var f=Math.sin(t*3)*.5+.6;ud.L.rotation.z=f;ud.R.rotation.z=-f;if(c.rest<=0){var pool=flowersWorld(["butterfly"]);if(pool.length)c.tg=pool[(Math.random()*pool.length)|0].p;c.wan=1.5+Math.random()*2}return}
   var wob=V(Math.sin(t*2.3+c.ph)*.18,Math.sin(t*3.1+c.ph)*.12+(c.wan>0?.5:0),Math.cos(t*1.9+c.ph)*.18);if(c.wan>0)c.wan-=dt;
   _v.copy(tg).add(c.k==="bf"&&c.wan<=0?V(0,.03,0):wob).sub(o.position);var dist=_v.length();_v.normalize().multiplyScalar(Math.min(dist,(c.k==="moth"?.9:.55)*dt*2));o.position.add(_v);
   if(_v.lengthSq()>1e-8){var hd=Math.atan2(_v.x,_v.z);o.rotation.y=lerp(o.rotation.y,hd,.1)}
   var fl=Math.sin(t*(c.k==="moth"?30:17)+c.ph)*1.1+.2;ud.L.rotation.z=fl;ud.R.rotation.z=-fl;
   if(c.k==="bf"&&dist<.04&&!(c.wan>0))c.rest=2+Math.random()*4;
  }else if(c.k==="bee"){c.ph+=dt;var p=c.tg;o.position.set(p.x+Math.sin(c.ph*2.7)*.06,p.y+.04+Math.sin(c.ph*4.1)*.03,p.z+Math.cos(c.ph*2.2)*.06);o.rotation.y=c.ph*2.7;var w=Math.sin(t*90)*.8;ud.L.rotation.z=w;ud.R.rotation.z=-w;if(Math.random()<dt*.08&&c.pool.length)c.tg=c.pool[(Math.random()*c.pool.length)|0].p}
  else if(c.k==="lady"){c.ph+=dt*.3;o.position.set(c.base.x+Math.sin(c.ph)*.02,c.base.y+Math.sin(c.ph*.7)*.01,c.base.z+Math.cos(c.ph)*.02);o.rotation.y=c.ph+Math.PI/2}
  else if(c.k==="hop"){c.jt-=dt;if(c.jt<=0&&!c.j){c.j=1;c.ja=c.a;c.jb=c.a+(Math.random()<.5?-1:1)*(1+Math.random()*1.4);c.jp=0}
   if(c.j){c.jp+=dt*2.2;var tt=Math.min(c.jp,1);c.a=lerp(c.ja,c.jb,tt);o.position.set(c.c.x+Math.cos(c.a)*c.rad,c.c.y+Math.sin(tt*Math.PI)*.12,c.c.z+Math.sin(c.a)*c.rad);if(tt>=1){c.j=0;c.jt=2+Math.random()*5}}
   else o.position.set(c.c.x+Math.cos(c.a)*c.rad,c.c.y,c.c.z+Math.sin(c.a)*c.rad);o.rotation.y=-c.a+(c.jb>c.ja?0:Math.PI)}
  else if(c.k==="bird"&&R.feeder){var F=R.feeder.position,spots=[V(F.x+.11,F.y-1.365,F.z),V(F.x-.15,F.y-1.355,F.z),V(1.6,1.07,2.02)],sp=spots[c.spot%3];c.tt-=dt;
   if(c.st==="perch"){o.position.copy(sp);o.rotation.y=c.spot%2?-1.2:1.2;ud.hd.rotation.x=Math.max(0,Math.sin(t*6+c.ph))*.9*(Math.sin(t*.7+c.ph)>.2?1:0);ud.wl.rotation.z=ud.wr.rotation.z=0;if(c.tt<0){c.st="fly";c.tt=1.4;c.from=sp.clone();c.spot=(c.spot+1)%3}}
   else{var to=spots[c.spot%3],k=1-c.tt/1.4;o.position.copy(c.from).lerp(to,ease(k));o.position.y+=Math.sin(k*Math.PI)*.25;o.rotation.y=Math.atan2(to.x-c.from.x,to.z-c.from.z);var fw=Math.sin(t*40)*.9;ud.wl.rotation.z=fw;ud.wr.rotation.z=-fw;if(c.tt<=0){c.st="perch";c.tt=3+Math.random()*6}}}
  else if(c.k==="sunbird"){c.tt-=dt;if(c.tt<=0){c.i=(c.i+1)%c.pool.length;c.tt=2.5+Math.random()*2;c.from=o.position.clone()}var fp=c.pool[c.i].p,tgt=fp.clone().add(V(.06,.02,.06));if(c.from&&c.tt>2){var kk=1-(c.tt-2)/(c.tt>4?2.5:1);o.position.copy(c.from).lerp(tgt,ease(cl(kk,0,1)))}else o.position.lerp(tgt,.08);o.position.y+=Math.sin(t*8)*.003;o.lookAt(fp);var fw2=Math.sin(t*70)*.9;ud.wl.rotation.z=fw2;ud.wr.rotation.z=-fw2}
 });
 if(R.ff){var pa=R.ff.geometry.attributes.position,sd=R.ff.userData.seeds;for(var i=0;i<sd.length;i++){var s=sd[i];pa.setXYZ(i,s[0]+Math.sin(t*.3+s[3])*.4,s[1]+Math.sin(t*.5+s[4])*.25,s[2]+Math.cos(t*.27+s[3])*.4)}pa.needsUpdate=true;CK.ffMat.opacity=R.nt*(.55+.45*Math.sin(t*2.2))}
}

/* ---------- lighting by time ---------- */
function applyTime(){
 var o=tod(NOW());if(!o)return;R.nt=o.nt;var U=R.sky.material.uniforms,n=o.nt,lamp=(G.props.lantern?.62:0)+(G.props.fairy?.28:0)+.22;
 U.top.value.copy(o.top);U.bot.value.copy(o.bot);U.glow.value.copy(o.glow);U.sd.value.set(o.sp[0],o.sp[1],o.sp[2]+8);U.cc.value.copy(o.bot).lerp(new T.Color(n>.6?"#4A5588":"#FFFFFF"),n>.6?.6:.7);
 /* daylight colour relative to noon, and how strong the lamps are */
 var d0=new T.Color("#FFEBD4"),d=LU.tD.value.copy(o.sc);d.r/=d0.r;d.g/=d0.g;d.b/=d0.b;var k=Math.pow(Math.min(1,o.si/1.75),.45);d.multiplyScalar(k);if(o.nt<=0&&d.r>1)d.r=1;
 LU.nt.value=n;LU.tN.value.set("#FFFFFF").multiplyScalar(1.25*lamp);LU.sk.value.copy(o.bot).lerp(o.top,.35).multiplyScalar(1-n*.55);LU.ex.value=.95+n*.25;
 var pt=LU.pt.value;pt.setRGB(d.r*(1-n)+n*(.20+.36*lamp),d.g*(1-n)+n*(.21+.25*lamp),d.b*(1-n)+n*(.30+.10*lamp));R.tint.copy(pt);
 R.bdM.uniforms.bt.value.copy(o.tint).multiplyScalar(n>.5?lerp(1,.42,(n-.5)*2):1);R.bdM.uniforms.wn.value=o.win*1.9;R.stars.material.opacity=n*.9;R.moon.material.opacity=n;
 R.inM.color.setRGB(d.r*.30*(1-n)+n*.42,d.g*.24*(1-n)+n*.24,d.b*.17*(1-n)+n*.09);if(R.glM)R.glM.color.copy(o.bot);
 R.hemi.color.copy(o.hs);R.hemi.groundColor.copy(o.hg);R.hemi.intensity=o.hi*1.3;R.sun.color.copy(o.sc);R.sun.intensity=o.si;R.sun.position.set(o.sp[0],o.sp[1],o.sp[2]).add(V(0,0,1));
 if(R.lanternGlass){R.lanternGlass.opacity=.28+n*.6;R.lanternGlass.color.set(n>.3?"#FFCF87":"#F4E9D2");R.lanternGlow.material.opacity=n*.95}
 if(R.fairyM){R.fairyM.color.set(n>.3?"#FFE9BE":"#F3E3BE");R.fairyM.opacity=.75+n*.25;R.fairyB.opacity=.06+n*.6}
 SL.forEach(function(s){var P=R.pots[s.id];if(P)soilCol(P)});
}

/* ---------- camera ---------- */
var VIEWS={C:{p:[0,1.52,-.42],l:[0,.74,1.9],hf:68},L:{p:[.85,1.5,.66],l:[-2.3,.68,1.12],hf:64},R:{p:[-.85,1.5,.66],l:[2.3,.66,1.22],hf:64}};
function fovFor(v,asp){return cl(2*Math.atan(Math.tan(VIEWS[v].hf*Math.PI/360)/asp)*180/Math.PI,42,80)}
function setCam(cam,v,asp){var V0=VIEWS[v];cam.position.set(V0.p[0],V0.p[1],V0.p[2]);cam.fov=fovFor(v,asp);cam.aspect=asp;cam.updateProjectionMatrix();cam.lookAt(V0.l[0],V0.l[1],V0.l[2])}
function goView(v){if(v===R.view&&!R.tw)return;var a=R.cam,from={p:a.position.clone(),l:R.look?R.look.clone():V(0,0,0),f:a.fov};R.view=v;R.tw={t0:performance.now(),from:from};uiSeg();hideSheet()}
function updCam(now){var a=R.cam,asp=R.w/R.h,V0=VIEWS[R.view],tp=V(V0.p[0],V0.p[1],V0.p[2]),tl=V(V0.l[0],V0.l[1],V0.l[2]),tf=fovFor(R.view,asp);
 if(R.tw){var k=ease((now-R.tw.t0)/850);a.position.copy(R.tw.from.p).lerp(tp,k);R.look=R.tw.from.l.clone().lerp(tl,k);a.fov=lerp(R.tw.from.f,tf,k);if(k>=1)R.tw=null}else{a.position.copy(tp);R.look=tl;a.fov=tf}
 var sw=Math.sin(now/2600)*.006;a.position.x+=sw;a.aspect=asp;a.updateProjectionMatrix();a.lookAt(R.look)}

/* ---------- loop ---------- */
var RAF=0,alive=false;
function loop(){if(!alive)return;RAF=requestAnimationFrame(loop);if(document.hidden)return;var now=performance.now(),t=now/1000,dt=Math.min(.05,(now-(R.last||now))/1000);R.last=now;
 if(R.rec)return;resize();updCam(now);LU.tt.value=t%3600;
 SL.forEach(function(s){var P=R.pots[s.id];if(P.drop.visible)P.drop.position.y+=Math.sin(t*3)*.0008;
  var hl=R.hl[s.id];P.ring.material.opacity=s.id===R.sel?.85:hl?.35+.35*Math.sin(t*4):0;P.ring.material.color.set(hl&&s.id!==R.sel?"#F2A9C8":"#ffffff")});
 R.anim=R.anim.filter(function(a){var pl=R.plants[a.id];if(!pl)return false;var k=(now-a.t0)/1000,ud=pl.userData;
  if(a.k.type==="grow"){var s0=a.k.from,kb=cl(k/1.5,0,1),sc=lerp(s0,1,pop(kb));ud.body.scale.set(sc,sc,sc);var kf=cl((k-.9)/1.1,0,1);var fs=a.k.newFl?pop(kf):1;ud.fl.scale.set(fs*sc,fs*sc,fs*sc);return k<2.1}
  if(a.k.type==="flower"){var f=.9+.1*pop(cl(k/1.2,0,1));ud.body.scale.set(f,f,f);return k<1.2}
  if(a.k.type==="perk"){var kp=cl(k/1,0,1);pl.scale.set(1,lerp(.9,1,pop(kp)),1);return k<1}
  return false});
 if(R.water){var w=R.water,k=(now-w.t0)/1000;w.can.position.copy(w.at).add(V(-.18,.42,-.1));w.can.rotation.z=-Math.min(k*2,1)*.75*(k<1.6?1:Math.max(0,(2-k)/.4));w.drops.forEach(function(d,i){var dk=((k*1.6+i*.13)%.6)/.6;d.position.copy(w.at).add(V(-.04+(i%3)*.02,.36-dk*.36,(i%2)*.02));d.visible=k<1.6});if(k>2){R.sc.remove(w.g);disposeTree(w.g);R.water=null}}
 if(R.chime)R.chime.rotation.z=Math.sin(t*1.3)*.04;if(R.lanternG)R.lanternG.rotation.z=Math.sin(t*.9)*.015;if(R.feeder)R.feeder.rotation.z=Math.sin(t*.7+1)*.02;
 updCritters(t,dt);
 if(now-R.lastSim>30000){R.lastSim=now;liveTick()}
 if(R.swing)R.swing.rotation.x=Math.sin(t*.8)*.012;draw(R.cam);
}
function resize(){var w=R.root.clientWidth,h=R.root.clientHeight;if(w!==R.w||h!==R.h){R.w=w;R.h=h;R.rd.setSize(w,h,false)}}
/* time passed: grow, and redraw any pot that looks different */
function looks(){var o={};SL.forEach(function(s){var p=G.pots[s.id];o[s.id]=p?p.k+p.at+"|"+stage(p)+"|"+p.col+"|"+(droop(p)>.5)+"|"+(dry(p)>=30*HR)+"|"+Math.round(p.g*25):""});return o}
var LOOK={};
function liveTick(){pull();if(!G)return;applyTime();changed()}
function changed(quiet){var n=looks(),any=false;SL.forEach(function(s){if(n[s.id]===LOOK[s.id])return;any=true;var was=LOOK[s.id],p=G.pots[s.id],same=p&&was&&was.split("|")[0]===p.k+p.at;
  refreshPot(s.id,!p||quiet?null:same?{type:"grow",from:.9,newFl:true}:{type:"grow",from:0,newFl:true})});LOOK=n;if(any)spawnCritters();uiTop();return any}
/* the room sent a new version, from either phone */
function fromRoom(rec,old,mine){
 if(!alive||!R0.get("garden","g"))return;var skin0=G.skin,props0=JSON.stringify(G.props),t0=G.log.length?G.log[G.log.length-1].t:0,open=UI.pot&&UI.sheet==="pot";pull();
 if(!mine){var l=G.log.filter(function(e){return isPt(e.who)&&e.t>t0});l.forEach(function(e){if(e.s&&e.txt.indexOf("watered")===0)waterFx(e.s)});if(l.length)A.toast(line(l[l.length-1])+".")}
 if(G.skin!==skin0)useSkin(G.skin);else{if(JSON.stringify(G.props)!==props0){buildProps();applyTime();spawnCritters()}changed()}
 if(open)potSheet(UI.pot);else if(UI.sheet==="shop")shopSheet(UI.tab)}
/* ask for a change; resolves once this phone shows it */
var asking=false;
function tend(d,then){if(asking)return;asking=true;R0.ask("garden","g","tend",d).then(function(){asking=false;if(alive&&then)then()},function(e){asking=false;if(!alive)return;if(e.message==="taken"||e.message==="gone"){A.toast(A.pt()+" got there first.");hideSheet()}else A.why(e)})}

/* ---------- UI ---------- */
var UI={};
function mount(el){
 var og=el.closest(".og");if(og)og.classList.add("cgx");
 el.innerHTML='<div class="cg" id="cg"><div class="cg-load"><i></i><span>Opening the balcony door</span></div></div>';
 var root=el.querySelector("#cg"),closed=false;UI.root=root;
 A.onClose(function(){closed=true;stop()});
 A.onClose(R0.on("garden",function(r,o,m){if(alive)fromRoom(r,o,m)}));
 if(!pull()){R0.ask("garden","g","tend",{do:"start"}).then(function(){if(!closed)mount(el)},function(e){A.why(e);if(!closed)A.close()});return}
 var rec=pickQ();crumb("three");
 loadThree(function(ok){if(closed)return;if(!ok){root.querySelector(".cg-load").innerHTML='<span>Couldn\'t load the 3D garden. Check your connection and open it again.</span>';return}
  crumb("art");T=window.THREE;pull();loadArt(skin(),true,function(n,N){var e=root.querySelector(".cg-load span");if(e)e.textContent="Opening the balcony door · "+Math.round(n/N*100)+"%"}).then(function(){if(closed)return;try{if(!start(root))return}catch(e){crumb("ok");root.querySelector(".cg-load").innerHTML='<span>The 3D garden couldn\'t start on this device.</span><button class="btn sm" data-g="close">Close</button>';return}
  root.querySelector(".cg-load").remove();
  root.insertAdjacentHTML("beforeend",'<div class="cg-top"><button class="cg-b" data-g="close" aria-label="Close the balcony">'+IC.x+'</button><div class="cg-tt" id="cgtt"></div><div class="cg-tr"><button class="cg-b" data-g="shop" aria-label="Seeds, decor and balconies">'+IC.bag+'</button><button class="cg-b" data-g="share" aria-label="Share your balcony">'+IC.share+'</button></div></div>'+
   '<div class="cg-bot"><div class="cg-row" id="cgrow"></div><div class="cg-seg" role="group" aria-label="Side of the balcony">'+VORD.map(function(v){return '<button data-g="view" data-v="'+v+'" aria-pressed="'+(v==="C")+'">'+VNAME[v]+'</button>'}).join("")+'</div></div><div id="cgpop"></div>');
  root.addEventListener("click",onClick);root.addEventListener("input",onInput);
  R.cv.addEventListener("pointerdown",pDown);R.cv.addEventListener("pointerup",pUp);
  applyTime();
  var opened=diffSeen();LOOK=looks();
  alive=true;R.last=performance.now();R.lastSim=performance.now();crumb("frame");loop();requestAnimationFrame(function(){requestAnimationFrame(function(){if(alive)crumb("run")})});
  R.okT=setTimeout(function(){if(alive)crumb("ok")},60000);
  if(rec)setTimeout(function(){A.toast("Last time the garden stopped while "+(STG[rec]||"opening")+". Opened in "+QN[Q]+" graphics.")},900);
  uiTop();setTimeout(function(){if(alive){playDiff(opened);showAway(opened)}},500);
  },function(){if(closed)return;crumb("ok");TX={};JX={};root.querySelector(".cg-load").innerHTML='<span>Couldn\'t load the garden pictures. Check your connection and open it again.</span>'});
 });
}
function stop(){alive=false;cancelAnimationFrame(RAF);if(R&&R.okT)clearTimeout(R.okT);crumb("ok");if(G&&R&&R.rd)markSeen();if(R&&R.rd){try{clearCritters();disposeTree(R.sc);Object.keys(TX).forEach(function(k){TX[k].dispose()});if(PG)PG.dispose();R.rd.dispose();R.rd.forceContextLoss&&R.rd.forceContextLoss()}catch(e){}}R={};UI={};TX={};JD={};PG=null;GEO={};CK={};_v=null}
function verOf(p){return p?{k:p.k,g:p.g,col:p.col}:null}
function markSeen(){SEEN={t:NOW(),ver:{}};SL.forEach(function(s){SEEN.ver[s.id]=verOf(G.pots[s.id])});save()}
function diffSeen(){var ch={};if(!SEEN.t)return ch;SL.forEach(function(s){var a=SEEN.ver[s.id],b=G.pots[s.id];if(!a&&!b)return;if(!a||!b||a.k!==b.k){ch[s.id]={from:0,newFl:true};return}var sa=stage(a),sb=stage(b);if(sizeOf(a.g)<sizeOf(b.g)-.01||sa!==sb||a.col!==b.col)ch[s.id]={from:sizeOf(a.g)/Math.max(.1,sizeOf(b.g)),newFl:(sb>=3&&sa<sb)||a.col!==b.col,col:a.col!==b.col}});return ch}
function playDiff(ch){var rm=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;Object.keys(ch).forEach(function(id){R.hl[id]=1;if(!rm)R.anim.push({id:id,t0:performance.now()+Math.random()*400,k:{type:"grow",from:ch[id].from,newFl:ch[id].newFl}})})}
function uiTop(){if(!UI.root)return;var tt=UI.root.querySelector("#cgtt"),d=new Date(NOW()),hm=d.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}).toLowerCase();
 tt.innerHTML='<b>Our balcony</b><span>Day '+dayNo()+' · '+esc(hm)+'</span>';
 var th=thirsty();UI.root.querySelector("#cgrow").innerHTML=(th?'<button class="cg-chip hot" data-g="waterall">'+IC.drop+'Water '+th+' thirsty</button>':'<span></span>')}
function uiSeg(){if(!UI.root)return;UI.root.querySelectorAll(".cg-seg button").forEach(function(b){b.setAttribute("aria-pressed",String(b.getAttribute("data-v")===R.view))})}
function pop$(){return UI.root.querySelector("#cgpop")}
function hideSheet(){if(!UI.root)return;R.sel=null;UI.sheet=null;pop$().innerHTML=""}
function showAway(ch){
 var evs=SEEN.t?G.log.filter(function(e){return e.t>SEEN.t&&e.who!==R0.me()}).slice(-8):[];if(!evs.length)return;
 var gone=ago(NOW()-SEEN.t).replace(" ago","");
 pop$().innerHTML='<div class="cg-away" role="dialog" aria-label="While you were away"><b>While you were away · '+esc(gone)+'</b><ul>'+evs.map(function(e){return '<li><i class="'+(e.who==="sys"?"s":"")+'">'+(e.who!=="sys"?esc(A.pt().charAt(0)):"✿")+'</i><span>'+esc(line(e))+'</span><small>'+esc(ago(NOW()-e.t))+'</small></li>'}).join("")+'</ul><div><button class="btn sm" data-g="away-ok">Got it</button></div></div>';
 UI.sheet="away";
}
function sheet(html){pop$().innerHTML='<div class="cg-sh" role="dialog" aria-modal="false">'+html+'</div>'}
function head(t,s){return '<div class="cg-shh"><div><b>'+t+'</b>'+(s?'<span>'+s+'</span>':'')+'</div><button class="iconb" data-g="sh-close" aria-label="Close">'+IC.x+'</button></div>'}
function lockTag(pack){return pack?(owned(pack)?'<span class="lk own">Opened</span>':'<span class="lk">'+IC.lock+' ₹'+PACKS[pack].p+'</span>'):""}
function potSheet(id,confirmRm,packAsk){
 R.sel=id;UI.sheet="pot";UI.pot=id;var s=SLM[id],p=G.pots[id],where=VNAME[s.v]+(s.sz==="h"?" · hanging basket":s.sz==="b"?" · railing planter":s.sz==="S"?" · small pot":s.sz==="M"?" · medium pot":" · big pot");
 if(!p){var cards=KINDS.map(function(k){var c=PL[k],f=fits(k,s.sz);return '<button class="cg-card" data-g="plant" data-v="'+k+'"'+(f?"":" disabled")+'>'+lockTag(c.pack)+'<img class="cg-ph" src="'+ART+(c.cols?k+'_4_0':k+'_4')+'.webp" alt="" loading="lazy"><span class="dots">'+(c.cols||["#5FAE6B"]).map(function(x){return '<i style="background:'+x+'"></i>'}).join("")+'</span><b>'+c.n+'</b><small>'+(f?(c.cols?"Blooms":"Grows")+" in "+c.d+(c.d===1?" day":" days"):"Needs a bigger pot")+'</small></button>'}).join("");
  sheet(head("Empty pot",where)+(packAsk?packBox(packAsk,"plant",packAsk.k):'')+'<div class="cg-grid">'+cards+'</div>');return}
 var c=PL[p.k],st=stage(p),d0=dry(p),dr=droop(p),toB=st<4?Math.max(0,(.92-p.g)*c.d*DAY):0,wl=cl(1-d0/(6*DAY),0,1);
 var thirst=d0<HR?"Just watered":d0<24*HR?"Watered "+ago(d0):d0<2*DAY?"Thirsty soon":dr<.5?"Drooping. Water it today":"Wilting. Dries out in "+dur(p.lw+6*DAY-NOW());
 var lastBy=null;for(var i=G.log.length-1;i>=0;i--){var e=G.log[i];if(e.s===id&&e.txt.indexOf("watered")===0){lastBy=e;break}}
 var html=head(c.n+(c.cols&&c.cols.length>1?" · "+cname(p):""),where+" · planted by "+(isPt(p.by)?esc(A.pt()):"you")+" "+ago(NOW()-p.at));
 html+='<div class="cg-meter"><div><span>'+stName(p)+'</span><b>'+(st<4?(d0>=2*DAY?"Paused until watered":(c.cols?"Blooms":"Full grown")+" in ~"+dur(toB)):"")+'</b></div><div class="cg-bar"><i style="width:'+Math.round(cl(p.g/.92,0,1)*100)+'%"></i></div></div>';
 html+='<div class="cg-meter"><div><span>Water</span><b>'+esc(thirst)+(lastBy&&d0<2*DAY&&isPt(lastBy.who)?" by "+esc(A.pt()):"")+'</b></div><div class="cg-bar w'+(d0>=2*DAY?" bad":"")+'"><i style="width:'+Math.round(wl*100)+'%"></i></div></div>';
 if(c.cols&&c.cols.length>1)html+='<div class="sec" style="display:grid;gap:8px"><span class="cg-k">Colour'+(st<3?" (shows when it blooms)":"")+'</span><div class="cg-sw" role="group" aria-label="Flower colour">'+c.cols.map(function(x,i){return '<button data-g="col" data-v="'+i+'" style="background:'+x+'" aria-label="'+c.cn[i]+'" aria-pressed="'+(p.col===i)+'"></button>'}).join("")+'</div></div>';
 html+=confirmRm?'<div class="cg-pack"><p>Pull out the '+lcn(p.k)+'? The pot goes empty, and anything new starts again from seed.</p><div class="cg-acts"><button class="btn sm" data-g="rm-yes">Pull it out</button><button class="btn sm ghost" data-g="rm-no">Keep it</button></div></div>':
  '<div class="cg-acts"><button class="btn" data-g="water">'+IC.drop.replace("<svg",'<svg width="18" height="18"')+'Water</button><button class="btn ghost" data-g="rm">Remove</button></div>';
 if(c.att.length)html+='<p class="cg-note">'+(st===4?"Brings ":"Will bring ")+c.att.map(function(a){return {butterfly:"butterflies",bee:"bees",ladybird:"ladybirds",grasshopper:"grasshoppers",bird:"birds",sunbird:"sunbirds",moth:"moths at night"}[a]}).join(", ")+'.</p>';
 sheet(html);
}
function packBox(pk,act,v){var P=PACKS[pk.pack];return '<div class="cg-pack"><p><b>'+P.n+' · ₹'+P.p+'</b><br>'+P.d+'. Free during the test.</p><div class="cg-acts"><button class="btn sm" data-g="unlock" data-v="'+pk.pack+'" data-a="'+act+'" data-x="'+esc(v)+'">Get it</button><button class="btn sm ghost" data-g="pack-no">Not now</button></div></div>'}
function shopSheet(tab,ask){
 UI.sheet="shop";UI.tab=tab=tab||"decor";var h=head("Make it yours");
 h+='<div class="cg-tabs" role="group">'+[["decor","Decor"],["skin","Balcony"],["diary","Diary"]].map(function(t){return '<button data-g="tab" data-v="'+t[0]+'" aria-pressed="'+(tab===t[0])+'">'+t[1]+'</button>'}).join("")+'</div>';
 if(ask)h+=packBox(ask,ask.act,ask.v);
 if(tab==="decor")h+='<span class="cg-k">Graphics on this phone</span><div class="cg-tabs" role="group" aria-label="Graphics">'+["smooth","light","basic"].map(function(q){return '<button data-g="gfx" data-v="'+q+'" aria-pressed="'+(Q===q)+'">'+QN[q]+'</button>'}).join("")+'</div><div class="cg-grid">'+PROPS.map(function(p){return '<button class="cg-card" data-g="prop" data-v="'+p.id+'" aria-pressed="'+!!(G.props[p.id]&&owned(p.pack))+'">'+lockTag(p.pack)+'<b>'+p.n+'</b><small>'+p.d+'</small></button>'}).join("")+'</div>';
 else if(tab==="skin")h+='<div class="cg-grid">'+SKINS.map(function(s){return '<button class="cg-card" data-g="skin" data-v="'+s.id+'" aria-pressed="'+(G.skin===s.id)+'">'+lockTag(s.pack)+'<img class="cg-ph sk" src="'+ART+'skin_'+s.id+'.webp" alt="" loading="lazy"><b>'+s.n+'</b><small>'+s.d+'</small></button>'}).join("")+'</div>';
 else h+='<ul class="cg-diary">'+G.log.slice().reverse().slice(0,30).map(function(e){return '<li><span>'+esc(line(e))+'</span><small>'+esc(ago(NOW()-e.t))+'</small></li>'}).join("")+'</ul>';
 sheet(h);
}
var down=null;
function pDown(e){down={x:e.clientX,y:e.clientY,t:performance.now()}}
function pUp(e){if(!down)return;var dx=e.clientX-down.x,dy=e.clientY-down.y;var d=down;down=null;
 if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3){var o=VORD,i=o.indexOf(R.view);i=cl(i+(dx<0?1:-1),0,2);goView(o[i]);return}
 if(Math.abs(dx)<10&&Math.abs(dy)<10&&performance.now()-d.t<600)pick(e)}
function pick(e){var rect=R.cv.getBoundingClientRect(),m=new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),rc=new T.Raycaster();rc.setFromCamera(m,R.cam);
 var hits=rc.intersectObjects(SL.map(function(s){return R.pots[s.id].hit}).concat((R.keeps||[]).map(function(k){return k.hit})),false);
 if(hits.length&&hits[0].object.userData.keep){var kp=hits[0].object.userData.keep;hideSheet();/* wait for the tap to end, or it lands on the app that opens */setTimeout(function(){if(alive)A.open(kp,GAME.title)},80);return}
 if(hits.length){var id=hits[0].object.userData.slot;if(SLM[id].v!==R.view&&R.view!=="C"){}delete R.hl[id];potSheet(id)}else hideSheet()}
function waterFx(id){var s=SLM[id],P=R.pots[id],g=new T.Group(),can=new T.Group();g.add(can);
 var cm=std("#C07A45",.35,{metalness:.35});addM(can,new T.CylinderGeometry(.07,.08,.13,16),cm,0,0,0,1,1,1);var sp=addM(can,GEO.cyl,cm,.06,0,0,.008,.2,.008,0,0,-1.1);addM(can,new T.TorusGeometry(.05,.008,6,12,Math.PI),cm,-.01,.07,0,1,1,1);
 var dm=new T.MeshBasicMaterial({color:0x9fd4ff,transparent:true,opacity:.8}),drops=[];for(var i=0;i<9;i++){var d=new T.Mesh(GEO.sphL,dm);d.scale.set(.006,.012,.006);g.add(d);drops.push(d)}
 var at=V(s.p[0],s.p[1]+P.soilY,s.p[2]);R.sc.add(g);if(R.water){R.sc.remove(R.water.g)}R.water={g:g,can:can,drops:drops,at:at,t0:performance.now()}}
function pour(ids){tend({do:"water",slots:ids},function(){ids.forEach(function(id,i){setTimeout(function(){if(alive){waterFx(id);setTimeout(function(){if(alive&&G.pots[id])refreshPot(id,{type:"perk"})},900)}},i*350)});uiTop()})}
function onClick(e){
 var b=e.target.closest("[data-g]");if(!b||!UI.root)return;var a=b.getAttribute("data-g"),v=b.getAttribute("data-v");
 switch(a){
  case "close":A.close();return;
  case "view":goView(v);return;
  case "sh-close":case "away-ok":hideSheet();if(a==="away-ok"){markSeen();R.hl={}}return;
  case "shop":R.sel=null;shopSheet("decor");return;
  case "tab":shopSheet(v);return;
  case "share":R.sel=null;shareSheet();return;
  case "waterall":var dryOnes=SL.filter(function(s){var p=G.pots[s.id];return p&&dry(p)>=30*HR}).map(function(s){return s.id});if(dryOnes.length)pour(dryOnes);return;
  case "water":pour([UI.pot]);return;
  case "col":tend({do:"colour",slot:UI.pot,col:+v});return;
  case "rm":potSheet(UI.pot,true);return;
  case "rm-no":potSheet(UI.pot);return;
  case "rm-yes":tend({do:"remove",slot:UI.pot});return;
  case "plant":var k=v,c=PL[k];if(c.pack&&!owned(c.pack)){potSheet(UI.pot,false,{pack:c.pack,k:k});return}
   var at=UI.pot;tend({do:"plant",slot:at,k:k,col:c.cols?Math.floor(Math.random()*c.cols.length):0},function(){waterFx(at)});return;
  case "unlock":var act=b.getAttribute("data-a"),x=b.getAttribute("data-x"),slot0=UI.pot;tend({do:"unlock",k:v},function(){A.toast(PACKS[v].n+" added. Free during the test.");
   if(act==="plant")potSheet(slot0);else tend(act==="skin"?{do:"skin",k:x}:{do:"prop",k:x,on:true})});return;
  case "pack-no":if(UI.sheet==="pot")potSheet(UI.pot);else shopSheet(UI.tab);return;
  case "prop":var P0=PROPS.filter(function(q){return q.id===v})[0];if(P0.pack&&!owned(P0.pack)){shopSheet("decor",{pack:P0.pack,act:"prop",v:v});return}tend({do:"prop",k:v,on:!G.props[v]});return;
  case "skin":var S0=SKINS.filter(function(q){return q.id===v})[0];if(S0.pack&&!owned(S0.pack)){shopSheet("skin",{pack:S0.pack,act:"skin",v:v});return}if(G.skin!==v)tend({do:"skin",k:v});return;
  case "gfx":lsSet(QKEY,v);Q=v;A.toast(QN[v]+" graphics. Close and reopen the balcony to apply.");shopSheet("decor");return;
  case "fmt":makeShare(v);return;
  case "save":saveShare();return;
  case "copycap":var ta=UI.root.querySelector(".cg-cap");try{navigator.clipboard.writeText(ta.value).then(function(){A.toast("Caption copied")},function(){ta.select();A.toast("Select and copy the caption")})}catch(er){ta.select()}return;
 }
}
function useSkin(id){var S=SKINS.filter(function(q){return q.id===id})[0];A.toast("Setting up the "+S.n.toLowerCase());loadArt(S,false).then(function(){if(!alive||G.skin!==id)return;buildWorld();applyTime();spawnCritters();if(UI.sheet==="shop")shopSheet("skin")},function(){A.toast("That balcony didn't load. Check your connection.")})}
function onInput(){}

/* ---------- share ---------- */
function shareSheet(){UI.sheet="share";UI.shareURL&&URL.revokeObjectURL(UI.shareURL);UI.shareURL=null;UI.shareBlob=null;
 sheet(head("Share your balcony")+'<div class="cg-grid">'+[["video","Looping video","Glides left to right and back. For Reels and Stories."],["collage","3-panel collage","Left, centre and right in one 9:16 frame."],["pano","Panorama","One wide sweep. Good for carousels."]].map(function(f){return '<button class="cg-card" data-g="fmt" data-v="'+f[0]+'"><b>'+f[1]+'</b><small>'+f[2]+'</small></button>'}).join("")+'</div><div id="cgsv"></div>')}
function brand(x,W,Hh,y0,dark){
 x.save();var bw=Math.min(W,1080),pad=bw*.05,fs=Math.round(bw*.065);x.font="700 "+fs+"px Rubik, 'Hanken Grotesk', sans-serif";x.textBaseline="alphabetic";
 var hw=x.measureText("HUM").width,dw=x.measureText("DUM").width,yy=y0+fs;
 var g1=x.createLinearGradient(pad,0,pad+hw,0);g1.addColorStop(0,dark?"#8B5CF6":"#4C1D95");g1.addColorStop(1,dark?"#C4A0FF":"#9333EA");x.fillStyle=g1;x.fillText("HUM",pad,yy);
 var g2=x.createLinearGradient(pad+hw,0,pad+hw+dw,0);g2.addColorStop(0,dark?"#F04E98":"#C0267E");g2.addColorStop(1,dark?"#FF9CCB":"#FB6FB0");x.fillStyle=g2;x.fillText("DUM",pad+hw,yy);
 x.font="500 "+Math.round(fs*.42)+"px 'Hanken Grotesk', sans-serif";x.fillStyle=dark?"#E9E6F5":"#3A3355";x.textAlign="right";x.fillText(A.me()+" & "+A.pt()+"'s balcony",W-pad,yy-fs*.48);
 x.fillStyle=dark?"#B9B3D3":"#6F6888";x.fillText("Day "+dayNo()+" · grown together",W-pad,yy);x.restore()}
function shot(v,w,h,yaw){var rd=R.rd,pr=rd.getPixelRatio(),cam=R.cam.clone();rd.setPixelRatio(1);rd.setSize(w,h,false);setCam(cam,v,w/h);if(yaw!=null){cam.position.set(0,1.45,.25);cam.fov=60;cam.aspect=w/h;cam.updateProjectionMatrix();cam.rotation.set(0,0,0);cam.rotation.order="YXZ";cam.rotation.y=yaw+Math.PI;cam.rotation.x=-.22}
 var sel=R.sel;R.sel=null;SL.forEach(function(s){R.pots[s.id].ring.visible=false;R.pots[s.id].drop.visible=false});draw(cam);
 var c=cvs(w,h);c.getContext("2d").drawImage(rd.domElement,0,0,w,h);SL.forEach(function(s){R.pots[s.id].ring.visible=true});R.sel=sel;SL.forEach(function(s){var p=G.pots[s.id];R.pots[s.id].drop.visible=!!(p&&dry(p)>=30*HR)});rd.setPixelRatio(pr);R.w=0;return c}
function busy(t){UI.root.querySelector("#cgsv").innerHTML='<div class="cg-busy"><i></i><span>'+esc(t)+'</span></div>'}
function makeShare(f){
 UI.root.querySelectorAll('[data-g="fmt"]').forEach(function(b){b.setAttribute("aria-pressed",String(b.getAttribute("data-v")===f))});
 busy(f==="video"?"Recording a 6-second loop":"Framing the shot");
 setTimeout(function(){if(!alive)return;try{if(f==="video")recVideo();else{var c=f==="pano"?pano():collage();c.toBlob(function(bl){showResult(bl,"image",f)},"image/jpeg",.9)}}catch(e){UI.root.querySelector("#cgsv").innerHTML='<p class="cg-note">That didn\'t work on this device. Try another format.</p>'}},60);
}
function collage(){var W=1080,Hh=1920,c=cvs(W,Hh),x=c.getContext("2d"),dk=R.nt>.5;x.fillStyle=dk?"#262C55":"#F7F2EE";x.fillRect(0,0,W,Hh);
 var pad=36,ph=(Hh-220-pad*4)/3;VORD.forEach(function(v,i){var s=shot(v,W-pad*2,Math.round(ph));var y=pad+i*(ph+pad);x.save();x.beginPath();x.roundRect?x.roundRect(pad,y,W-pad*2,ph,28):x.rect(pad,y,W-pad*2,ph);x.clip();x.drawImage(s,pad,y);x.restore();
  x.font="600 30px 'Hanken Grotesk', sans-serif";x.fillStyle="rgba(255,255,255,.92)";var lb=VNAME[v];var tw=x.measureText(lb).width;x.fillStyle="rgba(20,24,50,.55)";x.beginPath();x.roundRect?x.roundRect(pad+20,y+20,tw+36,50,25):x.rect(pad+20,y+20,tw+36,50);x.fill();x.fillStyle="#fff";x.fillText(lb,pad+38,y+56)});
 brand(x,W,Hh,Hh-200,dk);return c}
function pano(){var Hh=900,sw=48,vf=60,hf=2*Math.atan(Math.tan(vf*Math.PI/360)*sw/Hh),span=Math.PI*.95,n=Math.ceil(span/hf),W=n*sw,c=cvs(W,Hh+190),x=c.getContext("2d"),dk=R.nt>.5;
 x.fillStyle=dk?"#262C55":"#F7F2EE";x.fillRect(0,0,W,Hh+190);for(var i=0;i<n;i++){var yaw=span/2-(i+.5)*hf;var s=shot("C",sw,Hh,yaw);x.drawImage(s,i*sw,0)}brand(x,W,Hh+190,Hh+40,dk);return c}
function recVideo(){
 var W=720,Hh=1280,c=cvs(W,Hh),x=c.getContext("2d"),dk=R.nt>.5;
 if(!c.captureStream||!window.MediaRecorder){UI.root.querySelector("#cgsv").innerHTML='<p class="cg-note">This browser can\'t record video. Try the collage or panorama.</p>';return}
 var types=["video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"],mt=types.filter(function(t){return MediaRecorder.isTypeSupported(t)})[0];
 var st=c.captureStream(30),rec=new MediaRecorder(st,mt?{mimeType:mt,videoBitsPerSecond:5e6}:undefined),chunks=[];
 rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data)};
 rec.onstop=function(){R.rec=null;R.w=0;var bl=new Blob(chunks,{type:(mt||"video/webm").split(";")[0]});showResult(bl,"video","video")};
 var rd=R.rd,pr=rd.getPixelRatio(),cam=R.cam.clone(),vh=Hh-170;rd.setPixelRatio(1);rd.setSize(W,vh,false);
 var path=["R","C","L","C","R"],D=6400,t0=performance.now();R.rec=true;rec.start(200);
 SL.forEach(function(s){R.pots[s.id].ring.visible=false;R.pots[s.id].drop.visible=false});
 (function frame(){if(!alive){try{rec.stop()}catch(e){}return}var k=(performance.now()-t0)/D;if(k>=1){rec.stop();rd.setPixelRatio(pr);SL.forEach(function(s){R.pots[s.id].ring.visible=true});return}
  var seg=k*4,i=Math.min(3,Math.floor(seg)),f=ease(seg-i),a=VIEWS[path[i]],b=VIEWS[path[i+1]],asp=W/vh;
  cam.position.set(lerp(a.p[0],b.p[0],f),lerp(a.p[1],b.p[1],f),lerp(a.p[2],b.p[2],f));cam.fov=lerp(fovFor(path[i],asp),fovFor(path[i+1],asp),f);cam.aspect=asp;cam.updateProjectionMatrix();cam.lookAt(lerp(a.l[0],b.l[0],f),lerp(a.l[1],b.l[1],f),lerp(a.l[2],b.l[2],f));
  var t=performance.now()/1000;updCritters(t,1/30);LU.tt.value=t%3600;draw(cam);x.fillStyle=dk?"#262C55":"#F7F2EE";x.fillRect(0,0,W,Hh);x.drawImage(rd.domElement,0,0,W,vh);brand(x,W,Hh,vh+18,dk);
  requestAnimationFrame(frame)})();
}
function showResult(bl,kind,f){if(!UI.root||!bl)return;UI.shareBlob=bl;UI.shareKind=kind;if(UI.shareURL)URL.revokeObjectURL(UI.shareURL);var u=URL.createObjectURL(bl);UI.shareURL=u;
 var ext=bl.type.indexOf("mp4")>-1?"mp4":bl.type.indexOf("webm")>-1?"webm":"jpg";UI.shareName="our-balcony-day-"+dayNo()+"-"+f+"."+ext;
 var cap="Our little balcony, day "+dayNo()+". Grown together on Humdum.";
 UI.root.querySelector("#cgsv").innerHTML='<div class="cg-pv">'+(kind==="video"?'<video src="'+u+'" autoplay loop muted playsinline></video>':'<img src="'+u+'" alt="Your balcony, all three sides">')+'</div>'+
  '<div class="cg-acts"><button class="btn" data-g="save">Save '+(kind==="video"?"video":"image")+'</button><button class="btn ghost" data-g="copycap">Copy caption</button></div><textarea class="cg-cap" aria-label="Caption" rows="2">'+esc(cap)+'</textarea>'}
function saveShare(){
 var bl=UI.shareBlob;if(!bl)return;
 /* the share sheet where the phone has one, a plain download otherwise */
 var f=new File([bl],UI.shareName,{type:bl.type});
 function dl(){var a=document.createElement("a");a.href=UI.shareURL;a.download=UI.shareName;document.body.appendChild(a);a.click();a.remove()}
 if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f]}).catch(function(e){if(e.name!=="AbortError")dl()});else dl();
}
})();
