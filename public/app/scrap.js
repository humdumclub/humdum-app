/* Humdum: the shared Us canvas and the Instagram-style story maker.
   What's pinned lives in the couple's room (HumRoom.canvas); photos and videos in private storage behind /api/media.
   Text stickers are sent as words and style, and drawn on each phone. Only tray favourites, recents and the
   person's own text stickers stay on this phone (humdum-scrap-1). */
(function(){
"use strict";
var H=window.Humdum,api=H&&H.api;if(!api)return;
var KEY="humdum-scrap-1",INK="#232C58";
var CV=HumRoom.canvas,D={items:[],my:[]}; /* D.items: this phone's working copy of the canvas */
try{var raw=localStorage.getItem(KEY);if(raw){var o=JSON.parse(raw);if(o)D=o;D.my=(D.my||[]).filter(function(x){return x.spec});D.items=[]}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify({my:D.my.slice(0,40),fav:D.fav,recent:D.recent,tab:D.tab,sub:D.sub}))}catch(e){}}
function $(s,r){return (r||document).querySelector(s)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function uid(){return crypto.randomUUID()}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function toast(m){api.toast(m)}
function info(){return api.info()}
function who(k){var i=info();return k==="pt"?i.pt:i.me}
function iso(d){d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
var MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],DAY=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
function nice(s){if(!s)return "";var p=s.split("-"),d=new Date(+p[0],+p[1]-1,+p[2]);return DAY[d.getDay()]+", "+d.getDate()+" "+MON[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?" "+d.getFullYear():"")}
function niceT(t){if(!t)return "";var p=t.split(":"),h=+p[0],ap=h>=12?"pm":"am";return (h%12||12)+":"+p[1]+" "+ap}

/* ---------- media ---------- */
var URLS={}; /* files just picked on this phone, and drawn text stickers, by id */
function urlFor(id){return Promise.resolve(URLS[id]||(id?"/api/media/"+id:null))}
function specUrl(sp){var k="sp:"+JSON.stringify(sp);if(!URLS[k])URLS[k]=textSticker(sp).then(function(r){return {url:URL.createObjectURL(r.blob),ar:r.ar}});return URLS[k]}
var IMGS={};
function loadImg(src){return new Promise(function(res,rej){var i=new Image();i.decoding="async";i.onload=function(){res(i)};i.onerror=rej;i.src=src})}
function imgFor(id){if(IMGS[id])return IMGS[id];IMGS[id]=urlFor(id).then(function(u){return u?loadImg(u):null}).catch(function(){return null});return IMGS[id]}

/* ---------- stickers (original art, ink outlines) ---------- */
var O='stroke="#2B3560" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
var ST={
 heart:[1,'<path d="M50 86C22 68 10 52 10 36c0-12 9-22 21-22 8 0 15 4 19 11 4-7 11-11 19-11 12 0 21 10 21 22 0 16-12 32-40 50z" fill="#F7A8CB" '+O+'/><circle cx="38" cy="42" r="3.5" fill="#2B3560"/><circle cx="62" cy="42" r="3.5" fill="#2B3560"/><path d="M42 53q8 7 16 0" fill="none" '+O+'/><ellipse cx="30" cy="51" rx="5" ry="3" fill="#F06FA8" opacity=".5"/><ellipse cx="70" cy="51" rx="5" ry="3" fill="#F06FA8" opacity=".5"/>'],
 sparkle:[1,'<path d="M50 8c4 22 12 30 34 34-22 4-30 12-34 34-4-22-12-30-34-34 22-4 30-12 34-34z" fill="#FFD66B" '+O+'/><path d="M80 66c2 9 5 12 14 14-9 2-12 5-14 14-2-9-5-12-14-14 9-2 12-5 14-14z" fill="#C6CDF4" '+O+'/>'],
 chai:[1,'<path d="M28 34h44l-6 52H34z" fill="#F4E9DA" '+O+'/><path d="M31 50h38l-3.5 34h-31z" fill="#C98A4B"/><path d="M28 34h44l-6 52H34z" fill="none" '+O+'/><path d="M40 26c-4-6 4-8 0-15M52 26c-4-6 4-8 0-15M64 26c-4-6 4-8 0-15" fill="none" stroke="#9AA3C8" stroke-width="3" stroke-linecap="round"/>'],
 marigold:[1,'<g '+O+'><circle cx="50" cy="50" r="34" fill="#F59A23"/><circle cx="50" cy="50" r="25" fill="#FBB33A"/><circle cx="50" cy="50" r="15" fill="#FFCB52"/><circle cx="50" cy="50" r="6" fill="#E07B12"/></g><path d="M30 30l6 6M70 30l-6 6M30 70l6-6M70 70l-6-6M50 18v8M50 82v-8M18 50h8M82 50h-8" stroke="#C9650C" stroke-width="2.5" stroke-linecap="round"/>'],
 moon:[1,'<path d="M62 14a36 36 0 1 0 24 56A30 30 0 1 1 62 14z" fill="#C3B2EF" '+O+'/><circle cx="40" cy="52" r="3" fill="#2B3560"/><path d="M48 62q5 4 10 0" fill="none" '+O+'/><path d="M78 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FFD66B" '+O+'/>'],
 sun:[1,'<g '+O+'><path d="M50 6v14M50 80v14M6 50h14M80 50h14M19 19l10 10M71 71l10 10M81 19L71 29M29 71L19 81" fill="none"/><circle cx="50" cy="50" r="24" fill="#FFD66B"/></g><circle cx="42" cy="47" r="3" fill="#2B3560"/><circle cx="58" cy="47" r="3" fill="#2B3560"/><path d="M43 57q7 6 14 0" fill="none" '+O+'/>'],
 plane:[1,'<path d="M8 48L92 14 70 86 50 62z" fill="#FFFFFF" '+O+'/><path d="M50 62l42-48-60 40 6 26z" fill="#CFE3FA" '+O+'/><path d="M20 80q10-4 14-14" fill="none" stroke="#9AA3C8" stroke-width="3" stroke-dasharray="4 5" stroke-linecap="round"/>'],
 home:[1,'<path d="M16 48L50 18l34 30v38H16z" fill="#FAD0E2" '+O+'/><path d="M10 52L50 14l40 38" fill="none" '+O+'/><rect x="42" y="60" width="16" height="26" rx="3" fill="#7C8CE0" '+O+'/><path d="M50 46c-6-5-10-2-10 2 0 4 10 9 10 9s10-5 10-9c0-4-4-7-10-2z" fill="#F06FA8"/>'],
 ticket:[1,'<path d="M10 30h80v12a8 8 0 0 0 0 16v12H10V58a8 8 0 0 0 0-16z" fill="#FAD0E2" '+O+'/><path d="M66 32v36" stroke="#2B3560" stroke-width="2.5" stroke-dasharray="3 4"/><path d="M26 44h30M26 52h22" stroke="#B0467A" stroke-width="4" stroke-linecap="round"/><path d="M78 47l2 4 4 1-4 1-2 4-2-4-4-1 4-1z" fill="#B0467A"/>'],
 camera:[1,'<path d="M14 32h18l6-10h24l6 10h18v48H14z" fill="#DCEAF9" '+O+'/><circle cx="50" cy="56" r="16" fill="#7C8CE0" '+O+'/><circle cx="50" cy="56" r="7" fill="#2B3560"/><circle cx="46" cy="52" r="2.5" fill="#fff"/><rect x="72" y="38" width="8" height="5" rx="2" fill="#F7A8CB"/>'],
 pin:[1,'<path d="M50 60v32" stroke="#8A93B8" stroke-width="4" stroke-linecap="round"/><path d="M30 18h40l-6 18 12 14H24l12-14z" fill="#F06FA8" '+O+'/><path d="M40 24h8" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>'],
 tapeP:[.34,'<path d="M4 4h112l-4 8 4 8-4 8 4 8H4l4-8-4-8 4-8z" fill="#F7A8CB" fill-opacity=".72"/><path d="M18 4l-8 32M38 4l-8 32M58 4l-8 32M78 4l-8 32M98 4l-8 32" stroke="#fff" stroke-width="5" opacity=".5"/>',120,40],
 tapeB:[.34,'<path d="M4 4h112l-4 8 4 8-4 8 4 8H4l4-8-4-8 4-8z" fill="#A6CCF1" fill-opacity=".75"/><g fill="#fff" opacity=".7"><circle cx="20" cy="14" r="3"/><circle cx="40" cy="26" r="3"/><circle cx="60" cy="14" r="3"/><circle cx="80" cy="26" r="3"/><circle cx="100" cy="14" r="3"/></g>',120,40]
};
var STK=Object.keys(ST);
/* rendered art (stickers/*.webp, listed in packs.js) replaces the drawings above; a drawing only shows if its picture is missing */
function rArt(k){return window.HD_STORE&&HD_STORE.art?HD_STORE.art(k):null}
function stSvg(k){if(rArt(k))return '<img class="stim" src="'+HD_STORE.src(k)+'" alt="" draggable="false">';return stSvg0(k)}
function stSvg0(k){var s=ST[k],w=s[2]||100,h=s[3]||100;return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+s[1]+'</svg>'}
var STIMG={};
function stImg(k){if(!STIMG[k])STIMG[k]=rArt(k)?loadImg(HD_STORE.src(k)).catch(function(){return null}):loadImg("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(stSvg0(k).replace('viewBox','width="'+(ST[k][2]||100)*4+'" height="'+(ST[k][3]||100)*4+'" viewBox'))).catch(function(){return null});return STIMG[k]}
function outlined(img,px){ // white die-cut edge for canvas output
  var c=document.createElement("canvas"),w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;c.width=w+px*2;c.height=h+px*2;var x=c.getContext("2d");
  var s=document.createElement("canvas");s.width=w;s.height=h;var sx=s.getContext("2d");sx.drawImage(img,0,0);sx.globalCompositeOperation="source-in";sx.fillStyle="#fff";sx.fillRect(0,0,w,h);
  for(var a=0;a<16;a++){var t=a/16*Math.PI*2;x.drawImage(s,px+Math.cos(t)*px,px+Math.sin(t)*px)}
  x.drawImage(img,px,px);return c;
}

/* ---------- fonts and text stickers ---------- */
var FONTS=[["classic","Classic","700 {s}px 'Hanken Grotesk'",1],["brand","Bold","700 {s}px Rubik",1],["type","Typewriter","700 {s}px 'Space Mono'",.92],["hand","Hand","700 {s}px Casual",1.25],["serif","Serif","italic 700 {s}px 'Playfair Display'",1],["neon","Neon","700 {s}px 'Hanken Grotesk'",1]];
var COLS=["#FFFFFF","#232C58","#7C3AED","#F04E98","#3B78BE","#F59A23","#2FA37A","#111111"];
function fontOf(k){for(var i=0;i<FONTS.length;i++)if(FONTS[i][0]===k)return FONTS[i];return FONTS[0]}
function lum(h){var r=parseInt(h.substr(1,2),16)/255,g=parseInt(h.substr(3,2),16)/255,b=parseInt(h.substr(5,2),16)/255;return .2126*r+.7152*g+.0722*b}
var fontsReady=null;
function fontsLoad(){if(!fontsReady){var f=["700 20px 'Hanken Grotesk'","700 20px Rubik","700 20px 'Space Mono'","700 20px Casual","italic 700 20px 'Playfair Display'"];fontsReady=Promise.all(f.map(function(x){return document.fonts?document.fonts.load(x).catch(function(){}):0}))}return fontsReady}
function wrapLines(ctx,text,maxW){
  var out=[];String(text).split("\n").forEach(function(par){var words=par.split(/ +/),line="";
    words.forEach(function(w){var t=line?line+" "+w:w;if(ctx.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t});out.push(line)});
  return out;
}
function rrect(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function textCanvas(sp){
  var F=fontOf(sp.font),S=96*F[3],font=F[2].replace("{s}",S),lh=S*1.3,px=S*.34,mg=S*.3;
  var c=document.createElement("canvas"),x=c.getContext("2d");x.font=font;
  var lines=wrapLines(x,sp.text,(sp.wrap||9)*96),ws=lines.map(function(l){return x.measureText(l).width}),mw=Math.max.apply(null,ws.concat([S*.5]));
  c.width=Math.ceil(mw+px*2+mg*2);c.height=Math.ceil(lines.length*lh+mg*2);x=c.getContext("2d");x.font=font;x.textBaseline="middle";
  var col=sp.color,mode=sp.bg,txt=col;
  if(mode==="solid"){txt=lum(col)>.62?INK:"#FFFFFF"}
  if(mode==="soft"&&lum(col)>.85)txt=INK;
  lines.forEach(function(l,i){
    var w=ws[i]+px*2,bx=sp.align==="left"?mg:sp.align==="right"?c.width-mg-w:(c.width-w)/2,by=mg+i*lh;
    if(mode==="solid"||mode==="soft"){x.fillStyle=mode==="solid"?col:"rgba(255,255,255,.88)";rrect(x,bx,by-(i?S*.06:0),w,lh+(i?S*.06:0),S*.24);x.fill()}
    var tx=bx+px,ty=by+lh/2;
    if(mode==="none"&&sp.font!=="neon"){x.lineJoin="round";x.lineWidth=S*.2;x.strokeStyle=lum(col)>.6?INK:"#FFFFFF";x.strokeText(l,tx,ty)}
    if(sp.font==="neon"){x.shadowColor=col;x.shadowBlur=S*.45;x.fillStyle="#FFFFFF";x.fillText(l,tx,ty);x.fillText(l,tx,ty);x.shadowBlur=S*.12;x.fillText(l,tx,ty);x.shadowBlur=0}
    else{x.fillStyle=txt;x.fillText(l,tx,ty)}
  });
  return c;
}
function textSticker(sp){return fontsLoad().then(function(){var c=textCanvas(sp);return new Promise(function(res){c.toBlob(function(b){res({blob:b,ar:c.height/c.width})},"image/png")})})}

/* ---------- a stage: drag, rotate, resize, pinch ---------- */
function Stage(root,o){
  var P={},G=null,me={sel:null};
  function list(){return o.items()}
  function find(id){var a=list();for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i]}
  function node(it){return root.querySelector('.sbit[data-id="'+it.id+'"]')}
  function place(it,n){n=n||node(it);if(!n)return;n.style.left=(it.x*100)+"%";n.style.top=(it.y*100)+"%";n.style.width=(it.w*100)+"%";n.style.aspectRatio=String(1/it.ar);n.style.transform="translate(-50%,-50%) rotate("+it.rot+"deg)";n.style.zIndex=Math.round(it.z-low()+1);o.onPlace&&o.onPlace(it)}
  function low(){return list().reduce(function(m,i){return Math.min(m,i.z||0)},0)}
  me.busy=function(){return G?G.it.id:null};
  function top(){return list().reduce(function(m,i){return Math.max(m,i.z||0)},0)}
  me.place=place;me.top=top;
  me.render=function(){
    o.onClear&&o.onClear();
    [].slice.call(root.querySelectorAll(".sbit")).forEach(function(n){n.remove()});
    list().forEach(function(it){var n=o.build(it);n.classList.add("sbit");n.setAttribute("data-id",it.id);if(o.cls)n.className+=o.cls(it);n.insertAdjacentHTML("beforeend",'<i class="sbh" data-h="rs" aria-hidden="true"></i>');if(me.sel===it.id)n.classList.add("on");place(it,n);root.appendChild(n)});
  };
  me.select=function(id){me.sel=id;[].slice.call(root.querySelectorAll(".sbit")).forEach(function(n){n.classList.toggle("on",n.getAttribute("data-id")===id)});root.classList.toggle("sel",!!id);o.onSelect&&o.onSelect(id?find(id):null)};
  me.front=function(it){var t=top();if(it.z!==t||list().filter(function(i){return i.z===t}).length>1){it.z=t+1;place(it)}};
  me.back=function(it){it.z=low()-1;list().forEach(function(i){place(i)})};
  function pts(){return Object.keys(P).map(function(k){return P[k]})}
  function pinch(it){var p=pts(),r=root.getBoundingClientRect();G={it:it,mode:"pinch",d0:Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y)||1,a0:Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x),mx:(p[0].x+p[1].x)/2,my:(p[0].y+p[1].y)/2,ow:it.w,orot:it.rot,ox:it.x,oy:it.y,r:r,moved:true}}
  function drag(it,e,h,wasSel){var r=root.getBoundingClientRect();G={it:it,mode:h?"rs":"drag",sx:e.clientX,sy:e.clientY,ox:it.x,oy:it.y,ow:it.w,orot:it.rot,r:r,moved:false,wasSel:wasSel};
    if(h){G.cx=r.left+it.x*r.width;G.cy=r.top+it.y*r.height;G.a0=Math.atan2(e.clientY-G.cy,e.clientX-G.cx);G.d0=Math.hypot(e.clientX-G.cx,e.clientY-G.cy)||1}}
  function snap(a){a=((a%360)+540)%360-180;return Math.abs(a)<3?0:a}
  root.addEventListener("pointerdown",function(e){
    var n=e.target.closest(".sbit"),h=e.target.closest("[data-h]");
    if(G&&Object.keys(P).length===1){P[e.pointerId]={x:e.clientX,y:e.clientY};try{root.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();pinch(G.it);return}
    if(!n){if(!Object.keys(P).length&&!e.target.closest("button"))me.select(null);return}
    var it=find(n.getAttribute("data-id"));if(!it)return;
    e.preventDefault();P[e.pointerId]={x:e.clientX,y:e.clientY};try{root.setPointerCapture(e.pointerId)}catch(_){}
    var was=me.sel===it.id;me.select(it.id);me.front(it);drag(it,e,h,was);
  });
  root.addEventListener("pointermove",function(e){
    if(!P[e.pointerId]||!G)return;P[e.pointerId]={x:e.clientX,y:e.clientY};var it=G.it,r=G.r,mw=o.minW||.08,xw=o.maxW||1.3;
    if(G.mode==="pinch"){var p=pts();if(p.length<2)return;var d=Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y),a=Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x);
      it.w=clamp(G.ow*d/G.d0,mw,xw);it.rot=snap(G.orot+(a-G.a0)*180/Math.PI);it.x=clamp(G.ox+((p[0].x+p[1].x)/2-G.mx)/r.width,0,1);it.y=clamp(G.oy+((p[0].y+p[1].y)/2-G.my)/r.height,0,1)}
    else if(G.mode==="rs"){var a2=Math.atan2(e.clientY-G.cy,e.clientX-G.cx),d2=Math.hypot(e.clientX-G.cx,e.clientY-G.cy);it.w=clamp(G.ow*d2/G.d0,mw,xw);it.rot=snap(G.orot+(a2-G.a0)*180/Math.PI);G.moved=true}
    else{var dx=e.clientX-G.sx,dy=e.clientY-G.sy;if(Math.abs(dx)+Math.abs(dy)>4)G.moved=true;if(G.moved){it.x=clamp(G.ox+dx/r.width,0,1);it.y=clamp(G.oy+dy/r.height,0,1)}}
    place(it);
  });
  function up(e){
    if(!P[e.pointerId])return;delete P[e.pointerId];var k=Object.keys(P);
    if(!G)return;
    if(k.length===1){var q=P[k[0]];drag(G.it,{clientX:q.x,clientY:q.y},false,true);G.moved=true;return}
    if(!k.length){var g=G;G=null;if(!g.moved&&g.wasSel&&g.mode==="drag"&&o.onTap)o.onTap(g.it);o.commit&&o.commit()}
  }
  root.addEventListener("pointerup",up);root.addEventListener("pointercancel",up);
  return me;
}

/* ---------- board ---------- */
var KEEP={photo:["iar","cap"],video:["iar","cap"],note:["text","date","color"],reminder:["text","date","time","done"],sticker:["art","spec"]};
function dataOf(it){var d={};KEEP[it.type].forEach(function(k){if(it[k]!==undefined&&it[k]!==null&&it[k]!=="")d[k]=it[k]});if(it.type==="reminder")d.time=it.time||"";return d}
function posOf(it){return {x:it.x,y:it.y,w:it.w,rot:it.rot,z:it.z}}
/* room item -> working copy (kept the same object, so a drag in progress isn't lost) */
function fromRoom(i){
  var it=D.items.filter(function(x){return x.id===i.id})[0]||{id:i.id};
  it.type=i.type;it.by=i.by===CV.me()?"me":"pt";it.media=i.media;it.exp=i.expiresAt;it.at=i.at;
  KEEP[i.type].forEach(function(k){it[k]=i.data[k]});
  if(!(stage&&stage.busy()===it.id))["x","y","w","rot","z"].forEach(function(k){it[k]=i[k]});
  it.ar=arOf(it);it.sent=JSON.stringify(posOf(it));return it}
function arOf(it){
  if(it.type==="photo"||it.type==="video")return .22+.88*it.iar;
  if(it.type==="sticker")return it.art?(ST[it.art]||[1])[0]:it.ar||.4;
  return fitAr(it)}
function pull(){D.items=CV.items().map(fromRoom)}
/* after a drag, tell the room about everything that moved */
function commit(){D.items.forEach(function(it){var p=JSON.stringify(posOf(it));if(p!==it.sent){it.sent=p;CV.move(it.id,posOf(it))}})}
function put(it){CV.edit(it.id,dataOf(it))}
function rdone(it){return !!it.done}

var root=null,board=null,bar=null,stage=null,infoEl=null;
function noteFs(){return 11}
/* notes and reminders grow or shrink to fit their words (units: % of item width) */
var MC=null;function mctx(){if(!MC)MC=document.createElement("canvas").getContext("2d");return MC}
function nLines(text,font,maxW){var x=mctx();x.font=font;return wrapLines(x,text,maxW).length}
function fitAr(it){
  if(it.type==="note")return Math.max(.5,(9+nLines(it.text,"700 11px Casual, cursive",80)*11*1.05+6+5.5*1.2+7+4)/100);
  if(it.type==="reminder"){var sm=nice(it.date)+(it.time?" · "+niceT(it.time):"");
    return Math.max(.5,(5+20+6.2+2+nLines(it.text,"700 10.5px 'Hanken Grotesk', system-ui, sans-serif",78)*10.5*1.12+2+nLines(sm,"600 7px 'Hanken Grotesk', system-ui, sans-serif",78)*7*1.2+8+6)/100)}
  return it.ar||1;
}
function refit(it){var a=arOf(it);if(Math.abs(a-it.ar)>.005){it.ar=a;return true}return false}
/* a photo or video in its last week says so */
function leftHtml(it){if(!it.exp)return "";var d=Math.ceil((it.exp-Date.now())/864e5);return d>7?"":'<b class="left">'+(d<=1?"Last day":d+" days left")+'</b>'}
function buildItem(it){
  var n=document.createElement("div");n.className="sbi-"+it.type;
  if(it.type==="photo"||it.type==="video"){
    n.innerHTML='<div class="pol"><div class="polimg" style="aspect-ratio:'+(1/(it.iar||1))+'">'+(it.type==="video"?'<video muted loop playsinline autoplay preload="metadata"></video><b class="vtag" aria-hidden="true">▶</b>':'<img alt="" draggable="false">')+'</div>'+(it.cap?'<span class="polcap">'+esc(it.cap)+'</span>':'')+'</div>'+leftHtml(it);
    urlFor(it.media).then(function(u){var m=n.querySelector("img,video");if(!m)return;m.addEventListener("error",function(){n.querySelector(".polimg").classList.add("miss")});if(!it.tint){if(m.tagName==="VIDEO")m.addEventListener("loadeddata",function(){learnTint(it,m)},{once:true});else m.addEventListener("load",function(){learnTint(it,m)},{once:true})}
      m.src=u;if(m.tagName==="VIDEO"){m.muted=!it.sound;var p=m.play();p&&p.catch&&p.catch(function(){})}});
  }else if(it.type==="note"){
    n.innerHTML='<div class="note" style="background:'+esc(it.color)+'"><p style="font-size:'+noteFs(it.text)+'cqw">'+esc(it.text)+'</p><small>'+esc(nice(it.date))+' · '+esc(who(it.by))+'</small></div>';
  }else if(it.type==="reminder"){
    it.done=rdone(it);
    n.innerHTML='<div class="rem'+(it.done?" done":"")+'"><span class="remk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>Reminder</span><b>'+esc(it.text)+'</b><small>'+esc(nice(it.date))+(it.time?" · "+esc(niceT(it.time)):"")+'</small>'+(it.done?'<em>Done</em>':'')+'</div>';
  }else if(it.type==="sticker"){
    if(it.art)n.innerHTML=ST[it.art]?stSvg(it.art):"";
    else{n.innerHTML='<img alt="'+esc(it.spec.text)+'" draggable="false">';specUrl(it.spec).then(function(r){n.querySelector("img").src=r.url;if(Math.abs(r.ar-it.ar)>.005){it.ar=r.ar;stage.place(it,n)}})}
  }
  return n;
}
/* glass glow: each item tints the board under it with its own colour */
var STC={heart:"#F7A8CB",sparkle:"#FFD66B",chai:"#C98A4B",marigold:"#F59A23",moon:"#C3B2EF",sun:"#FFD66B",plane:"#A6CCF1",home:"#F7A8CB",ticket:"#F7A8CB",camera:"#7C8CE0",pin:"#F06FA8",tapeP:"#F7A8CB",tapeB:"#A6CCF1"};
/* ---------- paid sticker packs (sample prices) ---------- */
var PACKS=[
 {id:"diwali",name:"Diwali",price:9,group:"Festivals",months:[9,10],blurb:"Diyas, rangoli, kandils and ladoos",items:[
  ["diya","#F59A23",'<path d="M12 56q38 34 76 0z" fill="#D9733A" '+O+'/><path d="M26 66q24 10 48 0" fill="none" stroke="#FFD66B" stroke-width="3" stroke-linecap="round"/><path d="M50 50c-10-11-6-24 0-36 6 12 10 25 0 36z" fill="#FFD66B" '+O+'/><path d="M50 47c-4-5-3-11 0-17 3 6 4 12 0 17z" fill="#F59A23"/>'],
  ["rangoli","#F06FA8",'<g '+O+'><path d="M50 8l10 22 24-4-12 22 12 22-24-4-10 22-10-22-24 4 12-22-12-22 24 4z" fill="#F06FA8"/><circle cx="50" cy="48" r="20" fill="#FFD66B"/><circle cx="50" cy="48" r="11" fill="#3FB6A8"/></g><circle cx="50" cy="48" r="4" fill="#7C3AED"/>'],
  ["kandil","#F2A9C8",'<path d="M50 6v10" '+O+'/><path d="M50 16L76 36 66 70H34L24 36z" fill="#F7A8CB" '+O+'/><path d="M24 36h52M38 70l12-54 12 54" fill="none" '+O+'/><path d="M40 70v18M50 70v22M60 70v18" stroke="#F59A23" stroke-width="3" stroke-linecap="round"/>'],
  ["ladoo","#F59A23",'<g '+O+'><circle cx="32" cy="66" r="18" fill="#F5A623"/><circle cx="68" cy="66" r="18" fill="#F5A623"/><circle cx="50" cy="38" r="18" fill="#FBB33A"/></g><g fill="#C9650C"><circle cx="26" cy="62" r="2"/><circle cx="36" cy="72" r="2"/><circle cx="64" cy="60" r="2"/><circle cx="72" cy="70" r="2"/><circle cx="46" cy="34" r="2"/><circle cx="55" cy="42" r="2"/></g>'],
  ["anar","#FFD66B",'<path d="M34 90h32L58 52H42z" fill="#7C8CE0" '+O+'/><path d="M50 50c-14-16-22-30-14-42M50 50c2-18 8-32 22-40M50 50c-6-14-4-28 2-38" fill="none" stroke="#F59A23" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 6"/><g fill="#FFD66B" '+O+'><path d="M30 18l3 6 6 2-6 2-3 6-3-6-6-2 6-2z"/><path d="M72 14l3 6 6 2-6 2-3 6-3-6-6-2 6-2z"/></g>'],
  ["toran","#F59A23",'<path d="M6 22q44 26 88 0" fill="none" '+O+'/><g '+O+'><circle cx="18" cy="34" r="9" fill="#F59A23"/><circle cx="50" cy="44" r="9" fill="#F59A23"/><circle cx="82" cy="34" r="9" fill="#F59A23"/></g><g fill="#5FAE5A" '+O+'><path d="M34 40q0 18 8 26-14-6-8-26z"/><path d="M66 40q0 18-8 26 14-6 8-26z"/></g><path d="M18 43v14M50 53v20M82 43v14" stroke="#F06FA8" stroke-width="3" stroke-linecap="round"/>']]},
 {id:"xmas",name:"Christmas",price:9,group:"Festivals",isNew:true,months:[11,0],blurb:"Trees, stockings and candy canes",items:[
  ["tree","#5FAE5A",'<path d="M50 10L80 50H64L86 80H14l22-30H20z" fill="#5FAE5A" '+O+'/><rect x="43" y="80" width="14" height="12" fill="#A9703F" '+O+'/><g fill="#F06FA8"><circle cx="44" cy="44" r="4"/><circle cx="60" cy="64" r="4"/></g><circle cx="38" cy="70" r="4" fill="#FFD66B"/><path d="M50 4l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" fill="#FFD66B" '+O+'/>'],
  ["gift","#E46A9E",'<rect x="16" y="40" width="68" height="46" rx="4" fill="#E46A9E" '+O+'/><rect x="12" y="30" width="76" height="14" rx="3" fill="#F7A8CB" '+O+'/><path d="M50 30v56" stroke="#FFD66B" stroke-width="8"/><path d="M50 30c-10-16-28-12-20 0M50 30c10-16 28-12 20 0" fill="none" '+O+'/>'],
  ["cane","#F06FA8",'<path d="M40 92V34a14 14 0 0 1 28 0v6" fill="none" stroke="#2B3560" stroke-width="18" stroke-linecap="round"/><path d="M40 92V34a14 14 0 0 1 28 0v6" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M40 92V34a14 14 0 0 1 28 0v6" fill="none" stroke="#F06FA8" stroke-width="12" stroke-dasharray="7 7"/>'],
  ["snow","#A6CCF1",'<g stroke="#2B3560" stroke-width="7" stroke-linecap="round"><path d="M50 10v80M15 30l70 40M15 70l70-40"/></g><g stroke="#A6CCF1" stroke-width="4" stroke-linecap="round"><path d="M50 10v80M15 30l70 40M15 70l70-40M42 16l8 8 8-8M42 84l8-8 8 8"/></g>'],
  ["stocking","#E46A9E",'<path d="M36 12h30v44l-4 18a16 16 0 0 1-16 14H28a12 12 0 0 1 0-24h10z" fill="#E46A9E" '+O+'/><rect x="32" y="10" width="38" height="14" rx="3" fill="#fff" '+O+'/><path d="M44 40h12M44 50h12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'],
  ["bell","#FFD66B",'<path d="M50 14c-16 0-24 12-24 30v14l-8 12h64l-8-12V44c0-18-8-30-24-30z" fill="#FFD66B" '+O+'/><circle cx="50" cy="78" r="7" fill="#F59A23" '+O+'/><path d="M40 10c6 6 14 6 20 0" fill="none" stroke="#5FAE5A" stroke-width="5" stroke-linecap="round"/>']]},
 {id:"monsoon",name:"Monsoon",price:5,group:"Seasons",months:[5,6,7,8],blurb:"Umbrellas, paper boats and rain",items:[
  ["umbrella","#7C8CE0",'<path d="M10 50a40 34 0 0 1 80 0q-10-8-20 0-10-8-20 0-10-8-20 0-10-8-20 0z" fill="#7C8CE0" '+O+'/><path d="M50 50v30a8 8 0 0 1-16 0" fill="none" '+O+'/><path d="M50 16v-6" '+O+'/>'],
  ["cloud","#A6CCF1",'<path d="M26 64a16 16 0 0 1 2-32 20 20 0 0 1 38-4 16 16 0 0 1 8 36z" fill="#DCEAF9" '+O+'/><path d="M34 74l-4 10M50 74l-4 12M66 74l-4 10" stroke="#5B9BE6" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="48" r="3" fill="#2B3560"/><circle cx="58" cy="48" r="3" fill="#2B3560"/>'],
  ["boat","#FFFFFF",'<path d="M10 56h80L76 76H24z" fill="#fff" '+O+'/><path d="M30 56L50 18l20 38z" fill="#F4F6FF" '+O+'/><path d="M50 18v38" '+O+'/><path d="M8 86q10-6 20 0t20 0 20 0 20 0" fill="none" stroke="#5B9BE6" stroke-width="3.5" stroke-linecap="round"/>'],
  ["rainbow","#F06FA8",'<g fill="none" stroke-linecap="round"><path d="M14 74a36 36 0 0 1 72 0" stroke="#F06FA8" stroke-width="9"/><path d="M24 74a26 26 0 0 1 52 0" stroke="#FFD66B" stroke-width="9"/><path d="M34 74a16 16 0 0 1 32 0" stroke="#7DCBF2" stroke-width="9"/></g><path d="M8 74a42 42 0 0 1 84 0M40 74a10 10 0 0 1 20 0" fill="none" '+O+'/>'],
  ["frog","#5FAE5A",'<ellipse cx="50" cy="60" rx="34" ry="24" fill="#7CC576" '+O+'/><g '+O+'><circle cx="34" cy="34" r="11" fill="#7CC576"/><circle cx="66" cy="34" r="11" fill="#7CC576"/></g><circle cx="34" cy="34" r="4.5" fill="#2B3560"/><circle cx="66" cy="34" r="4.5" fill="#2B3560"/><path d="M36 62q14 10 28 0" fill="none" '+O+'/>'],
  ["drop","#5B9BE6",'<path d="M50 8C38 30 24 46 24 62a26 26 0 0 0 52 0C76 46 62 30 50 8z" fill="#7DCBF2" '+O+'/><circle cx="42" cy="60" r="3" fill="#2B3560"/><circle cx="58" cy="60" r="3" fill="#2B3560"/><path d="M44 70q6 5 12 0" fill="none" '+O+'/><path d="M36 50q2-8 8-14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>']]},
 {id:"kink",name:"Spark",price:10,group:"18+",isNew:true,adult:true,blurb:"Playful, flirty, 18+",items:[
  ["lips","#E0457B",'<path d="M10 48q14-22 30-16 10 4 10 4t10-4q16-6 30 16-14 26-40 26T10 48z" fill="#E0457B" '+O+'/><path d="M10 48q40 8 80 0" fill="none" '+O+'/><path d="M30 42q8-2 14 2" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>'],
  ["cuffs","#F7A8CB",'<g '+O+' fill="none"><circle cx="32" cy="58" r="18" stroke-width="12" stroke="#F7A8CB"/><circle cx="68" cy="58" r="18" stroke-width="12" stroke="#F7A8CB"/></g><g fill="none" stroke="#2B3560" stroke-width="3"><circle cx="32" cy="58" r="24"/><circle cx="32" cy="58" r="12"/><circle cx="68" cy="58" r="24"/><circle cx="68" cy="58" r="12"/><path d="M50 40q0-14 0-20" stroke-dasharray="4 3"/></g>'],
  ["mask","#7C3AED",'<path d="M8 44q42-12 84 0-4 22-20 22-14 0-22-10-8 10-22 10-16 0-20-22z" fill="#7C3AED" '+O+'/><path d="M8 44L2 38M92 44l6-6" '+O+'/><path d="M24 46q8-4 16 2M60 48q8-6 16-2" fill="none" stroke="#C4A0FF" stroke-width="3" stroke-linecap="round"/>'],
  ["feather","#C3B2EF",'<path d="M80 10C46 14 24 40 22 78l10-2c4-26 20-48 48-66z" fill="#E3D9FB" '+O+'/><path d="M80 10L22 88" fill="none" '+O+'/><path d="M36 58l-10-4M44 46l-12-6M54 34l-12-8" stroke="#C3B2EF" stroke-width="3" stroke-linecap="round"/>'],
  ["cherry","#E0457B",'<path d="M34 64C40 40 52 22 70 12M66 64C62 44 66 26 70 12" fill="none" stroke="#5FAE5A" stroke-width="4" stroke-linecap="round"/><g '+O+'><circle cx="32" cy="72" r="16" fill="#E0457B"/><circle cx="66" cy="72" r="16" fill="#E0457B"/></g><path d="M70 12q10 4 14 14-12 0-14-14z" fill="#7CC576" '+O+'/><circle cx="26" cy="66" r="4" fill="#fff" opacity=".6"/>'],
  ["chili","#E5483B",'<path d="M74 22C70 50 50 76 16 84c30-18 40-40 44-62z" fill="#E5483B" '+O+'/><path d="M60 22q8-6 14 0 4-10 12-10" fill="none" stroke="#5FAE5A" stroke-width="5" stroke-linecap="round"/><path d="M56 40q-2 14-12 26" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>']]}
];
var PACK_OF={};
/* pictures that live only in packs.js: [free group or pack, keys] */
[["diwali",["dwish","sparkler","rocket","dphoto"]],["xmas",["xwish","snowman","mug","star","hoho"]],["kink",["flameheart","wink","tonight","comeh","behave"]]].forEach(function(g){PACKS.forEach(function(p){if(p.id===g[0])g[1].forEach(function(k){p.items.push([k,"#C6CDF4",""])})})});
PACKS.unshift({id:"desi",name:"Desi",price:10,group:"Everyday",isNew:true,blurb:"Chai, khaana and other love languages",items:["chaiq","khaana","arre","suno","jaanu","pakka","kyahua","accha"].map(function(k){return [k,"#F6B92B",""]})});
var WORDS_FREE=["gm","gn","omw","reached","thanks","sorry","proud","yes","haha"],PEOPLE_FREE=["love","hug","kiss","brk","call","upset"];
WORDS_FREE.concat(PEOPLE_FREE).forEach(function(k){ST[k]=[1,""]});
PACKS.forEach(function(p){p.items.forEach(function(it){ST[it[0]]=[1,it[2]];STC[it[0]]=it[1];PACK_OF[it[0]]=p})});
Object.keys(ST).forEach(function(k){var a=rArt(k);if(a){ST[k][0]=a[0];STC[k]=a[1]}});
function packVisible(p){return !p.adult||(api.adult&&api.adult())}
/* prices and ownership live in one place (packs.js and the app's wallet), shared with chat */
function cid(p){return p.id==="kink"?"spicy":p.id}
PACKS.forEach(function(p){var c=window.HD_STORE&&HD_STORE.pack(cid(p));if(c){p.price=c.price;p.name=c.name}});
function packOwned(p){return api.ownsPack(cid(p))}
function tintOf(it){
  if(it.type==="note")return it.color;
  if(it.type==="reminder")return it.done?"#9FE0C0":"#B8C2F4";
  if(it.type==="sticker")return it.art?STC[it.art]||"#C6CDF4":(it.spec&&it.spec.color!=="#FFFFFF"&&it.spec.color!=="#111111"?it.spec.color:"#C6CDF4");
  return it.tint||"#C9D3EE";
}
function avgColor(src){try{var c=document.createElement("canvas");c.width=c.height=10;var x=c.getContext("2d");x.drawImage(src,0,0,10,10);var d=x.getImageData(0,0,10,10).data,r=0,g=0,b=0;for(var i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}r/=100;g/=100;b/=100;
  var m=(r+g+b)/3;r=clamp(m+(r-m)*1.6,0,255);g=clamp(m+(g-m)*1.6,0,255);b=clamp(m+(b-m)*1.6,0,255);
  return "#"+[r,g,b].map(function(v){return ("0"+Math.round(v).toString(16)).slice(-2)}).join("")}catch(e){return null}}
function glowEl(){return board&&board.querySelector(".sbglow")}
function glow(it){var g=glowEl();if(!g)return;var e=g.querySelector('[data-g="'+it.id+'"]');if(!e){e=document.createElement("i");e.setAttribute("data-g",it.id);g.appendChild(e)}
  e.style.left=(it.x*100)+"%";e.style.top=(it.y*100)+"%";e.style.width=(it.w*220)+"%";e.style.aspectRatio=String(1/Math.max(.6,Math.min(1.4,it.ar)));e.style.setProperty("--g",tintOf(it))}
function glowClear(){var g=glowEl();if(g)g.innerHTML=""}
function learnTint(it,src){if(it.tint)return;var c=avgColor(src);if(c){it.tint=c;glow(it)}}
function mount(){
  root=document.createElement("div");root.className="sbwrap";
  root.innerHTML='<div class="sbboard" role="application" aria-label="Scrapbook. Drag to move, use the corner handle to turn and resize."><div class="sbglow" aria-hidden="true"></div><div class="sbedge" aria-hidden="true"></div><p class="sbempty">Pin something for the two of you</p><div class="sbinfo" hidden></div></div><div class="sbbar"></div>';
  board=$(".sbboard",root);bar=$(".sbbar",root);infoEl=$(".sbinfo",root);
  stage=Stage(board,{items:function(){return D.items},build:buildItem,commit:commit,cls:function(it){return it.up?" up":""},onSelect:onSel,onPlace:glow,onClear:glowClear,onTap:function(it){edit(it)},minW:.1,maxW:1.2});
  pull();stage.render();drawBar();empty();
  fontsLoad().then(function(){D.items.forEach(function(it){if(refit(it))stage.place(it)})});
  bar.addEventListener("click",function(e){var b=e.target.closest("[data-sb]");if(b)act(b.getAttribute("data-sb"))});
}
function ago(t){var d=new Date(t),n=new Date();return d.toDateString()===n.toDateString()?"today":new Date(n-864e5).toDateString()===d.toDateString()?"yesterday":d.getDate()+" "+MON[d.getMonth()]}
function empty(){$(".sbempty",root).hidden=D.items.length>0}
function selItem(){var id=stage&&stage.sel;return id?D.items.filter(function(i){return i.id===id})[0]:null}
function onSel(it){drawBar();if(it){infoEl.hidden=false;infoEl.textContent=who(it.by)+" · "+ago(it.at)}else infoEl.hidden=true}
var IK={
 photo:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/></svg>',
 video:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/></svg>',
 note:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5M8.5 9h7M8.5 12.5h4"/></svg>',
 remind:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a6 6 0 0 0-6 6v3.8L4 16.5h16l-2-3.2V9.5a6 6 0 0 0-6-6zM10 19.5a2 2 0 0 0 4 0"/></svg>',
 sticker:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6.5z"/><path d="M12.5 20c0-4.1 3.4-7.5 7.5-7.5"/><path d="M9 10.5h.01M15 10.5h.01M9 14q3 2 6 0"/></svg>',
 text:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7V5h16v2M12 5v14M9 19h6"/></svg>',
 front:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M4 15V5a1 1 0 0 1 1-1h10"/></svg>',
 back:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M20 9v10a1 1 0 0 1-1 1H9"/></svg>',
 edit:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
 sound:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
 mute:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M17 10l4 4M21 10l-4 4"/></svg>',
 tick:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
 save:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 20h14"/></svg>',
 undo:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5L4 9l4 4"/><path d="M4 9h9.5a5.5 5.5 0 0 1 0 11H9"/></svg>',
 del:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/></svg>',
 report:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 4.5c4-2 7 2 12 0v9c-5 2-8-2-12 0"/></svg>',
 close:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
function bt(k,label,ic,cls){return '<button class="sbb'+(cls?" "+cls:"")+'" data-sb="'+k+'"><span>'+IK[ic||k]+'</span><small>'+label+'</small></button>'}
function drawBar(){
  var it=selItem();
  if(!it){bar.className="sbbar";var L=[["photo","Add photo"],["video","Add video"],["note","Add memory"],["remind","Add reminder"],["sticker","Add sticker"],["text","Add text sticker"]];
    bar.innerHTML=L.map(function(l){return '<button class="sbi2" data-sb="'+l[0]+'" aria-label="'+l[1]+'">'+IK[l[0]]+'</button>'}).join("")+'<button class="sbi2 brand" data-sb="share" aria-label="Share as a story"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/></svg></button>'+(CV.removed().length?'<button class="sbi2" data-sb="undo" aria-label="Recently removed">'+IK.undo+'</button>':'');return}
  var h=bt("front","Front")+bt("back","Back");
  if(it.type==="note"||it.type==="reminder"||(it.type==="sticker"&&it.spec)||it.type==="photo"||it.type==="video")h+=bt("edit",it.type==="photo"||it.type==="video"?"Caption":"Edit");
  if(it.media&&!it.up)h+=bt("save","Save");
  if(it.type==="video")h+=bt("sound",it.sound?"Mute":"Sound",it.sound?"mute":"sound");
  if(it.type==="reminder")h+=bt("rdone",it.done?"Undo":"Done","tick");
  if(it.by==="pt")h+=bt("report","Report");
  h+=bt("del","Remove")+bt("desel","Close","close","sbok");
  bar.className="sbbar selm";bar.innerHTML=h;
}
function rerenderItem(it){var n=board.querySelector('.sbit[data-id="'+it.id+'"]');if(!n)return;var m=buildItem(it);m.classList.add("sbit");if(stage.sel===it.id)m.classList.add("on");m.setAttribute("data-id",it.id);m.insertAdjacentHTML("beforeend",'<i class="sbh" data-h="rs" aria-hidden="true"></i>');stage.place(it,m);n.replaceWith(m)}
var spot=0;
/* new things land where they cover the least, leaning towards the middle; the toolbar's strip stays clear */
function freeSpot(it){
  var r=board.getBoundingClientRect(),k=r.width/(r.height||1)||.6,h=it.w*it.ar*k,best=1e9;
  for(var i=0;i<=6;i++)for(var j=0;j<=10;j++){
    var x=it.w/2+.03+(1-it.w-.06)*i/6,y=h/2+.03+Math.max(0,.86-h)*j/10,cost=.02*(Math.abs(x-.5)+Math.abs(y-.42));
    D.items.forEach(function(o){var oh=o.w*o.ar*k,ox=Math.min(x+it.w/2,o.x+o.w/2)-Math.max(x-it.w/2,o.x-o.w/2),oy=Math.min(y+h/2,o.y+oh/2)-Math.max(y-h/2,o.y-oh/2);if(ox>0&&oy>0)cost+=ox*oy});
    if(cost<best){best=cost;it.x=x;it.y=y}}
}
function add(it){
  var k=spot++%6;it.id=it.id||uid();it.ar=it.ar||arOf(it);if(it.x==null)freeSpot(it);
  it.rot=it.rot!=null?it.rot:[-4,3,-2,5,-6,2][k];it.z=stage.top()+1; // new things always land on top
  CV.add(Object.assign({id:it.id,type:it.type,data:dataOf(it)},it.media?{media:it.media}:{},posOf(it)));
  D.items.push(it);fromRoom(CV.get(it.id));stage.render();stage.select(it.id);empty();
}
function act(k){
  var it=selItem();
  switch(k){
   case "share":SC.open();return;
   case "photo":pick("image/*",true,addPhotos);return;
   case "video":pick("video/*",false,addVideo);return;
   case "note":noteSheet();return;
   case "remind":remSheet();return;
   case "sticker":stickerSheet(function(s){add(s)});return;
   case "text":TE.open({},"board",function(sp,res){useSticker(keepSticker(sp,res));add({type:"sticker",ar:res.ar,spec:sp,w:.5,rot:0})});return;
   case "front":stage.front(it);commit();return;
   case "back":stage.back(it);commit();return;
   case "undo":removedSheet();return;
   case "save":download("/api/media/"+it.media,"humdum-"+iso(new Date(it.at))+(it.type==="video"?".mp4":".jpg"));return;
   case "edit":edit(it);return;
   case "report":Humdum.api.report("canvas",it.id);return;
   case "sound":it.sound=!it.sound;var v=board.querySelector('.sbit[data-id="'+it.id+'"] video');if(v){v.muted=!it.sound;v.play().catch(function(){})}drawBar();return;
   case "rdone":it.done=!it.done;put(it);rerenderItem(it);drawBar();return;
   case "del":if(it.up)return;CV.del(it.id);D.items=D.items.filter(function(i){return i!==it});stage.select(null);stage.render();empty();drawBar();undoToast(it.id);return;
   case "desel":stage.select(null);return;
  }
}
function edit(it){if(it.type==="note")noteSheet(it);else if(it.type==="reminder")remSheet(it);else if(it.type==="photo"||it.type==="video")capSheet(it);else if(it.type==="sticker"&&it.spec)TE.open(it.spec,"board",function(sp,res){it.ar=res.ar;it.spec=sp;put(it);rerenderItem(it);stage.place(it)})}
function keepSticker(sp,res){var id=uid();D.my.unshift({id:id,ar:res.ar,spec:sp});save();return id}
function download(url,name){var a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()}
function pick(acc,multi,cb){var i=document.createElement("input");i.type="file";i.accept=acc;i.multiple=!!multi;i.style.display="none";document.body.appendChild(i);i.onchange=function(){var f=[].slice.call(i.files||[]);i.remove();if(f.length)cb(f)};i.click()}
function shrink(file,max,aspect){var u=URL.createObjectURL(file);return loadImg(u).then(function(img){var w=img.naturalWidth,h=img.naturalHeight,s=Math.min(1,max/Math.max(w,h)),c=document.createElement("canvas"),sx=0,sy=0;
  /* aspect (width over height) crops around the middle */
  if(aspect){if(w/h>aspect){sx=(w-h*aspect)/2;w=h*aspect}else{sy=(h-w/aspect)/2;h=w/aspect}s=Math.min(1,max/Math.max(w,h))}
  c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext("2d").drawImage(img,sx,sy,w,h,0,0,c.width,c.height);URL.revokeObjectURL(u);return new Promise(function(res){c.toBlob(function(b){res({blob:b,ar:c.height/c.width})},"image/jpeg",.86)})})}
/* photos and videos go up from the phone already small; a picture without its location, too */
function send(blob){return fetch("/api/media",{method:"POST",credentials:"same-origin",headers:{"content-type":blob.type||"application/octet-stream"},body:blob}).then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.message||"That didn't upload. Try again.");return j.id})},function(){throw new Error("You're offline. Try again in a moment.")})}
/* show it at once, faded, and pin it for real when the file has arrived */
function upload(it,url,work){
  it.id=uid();it.up=true;it.by="me";it.at=Date.now();URLS[it.id]=url;it.media=it.id;it.ar=arOf(it);
  var k=spot++%6;freeSpot(it);it.rot=[-4,3,-2,5,-6,2][k];it.z=stage.top()+1;
  UP.push(it);D.items.push(it);stage.render();empty();
  return work().then(send).then(function(mid){
    URLS[mid]=url;UP.splice(UP.indexOf(it),1);D.items=D.items.filter(function(x){return x!==it});
    delete it.up;it.media=mid;delete it.sent;add(it);stage.select(null);
  },function(e){UP.splice(UP.indexOf(it),1);D.items=D.items.filter(function(x){return x!==it});if(stage.sel===it.id)stage.select(null);stage.render();empty();toast(e.message||"That didn't upload. Try again.")});
}
var UP=[]; /* still uploading: only on this phone */
function addPhotos(files){
  files.slice(0,6).reduce(function(p,f){return p.then(function(){return shrink(f,1440).then(function(r){
    return upload({type:"photo",iar:r.ar,w:r.ar>1.2?.34:.42},URL.createObjectURL(r.blob),function(){return Promise.resolve(r.blob)})},function(){toast("That photo couldn't be read. Try a JPG or PNG.")})})},Promise.resolve());
}
var SHRINK=null;
function videoTool(){return SHRINK||(SHRINK=import("/app/video.js").catch(function(e){SHRINK=null;throw e}))}
function addVideo(files){
  var f=files[0],u=URL.createObjectURL(f),v=document.createElement("video");v.preload="metadata";v.muted=true;
  v.onloadedmetadata=function(){var ar=v.videoWidth?v.videoHeight/v.videoWidth:9/16;
    upload({type:"video",iar:ar,w:ar>1.2?.32:.42},u,function(){
      return videoTool().then(function(t){return t.shrinkVideo(f)}).catch(function(){
        /* this phone can't re-pack video: a small clip can still go as it is */
        if(f.size<=12*1048576&&/mp4|quicktime/.test(f.type))return f;throw new Error("This phone can't shrink that video. Try a shorter clip.")})})};
  v.onerror=function(){URL.revokeObjectURL(u);toast("That video won't play here. Try an MP4.")};v.src=u;
}
/* removed things wait a day before they're erased */
function undoToast(id){var t=document.getElementById("toast");t.innerHTML='<div class="tundo">Removed<button type="button">Undo</button></div>';
  var d=t.firstChild;d.querySelector("button").onclick=function(){d.remove();restore(id)};setTimeout(function(){if(d.isConnected)d.remove()},5000)}
function restore(id){CV.undo(id);pull2();}
function pull2(){pull();D.items=D.items.concat(UP);if(!root)return;stage.render();empty();if(!selItem()&&stage.sel)stage.select(null);drawBar()}
function removedSheet(){
  var L=CV.removed();
  var m=sheet("Removed",'<div class="rmgrid">'+L.map(function(i){return '<div class="rmit" data-rm="'+i.id+'"><div class="rmpv"></div><button class="btn sm" data-bk="'+i.id+'">Put back</button>'+(i.by===CV.me()?'<button class="btn sm ghost" data-er="'+i.id+'">Delete</button>':'')+'</div>'}).join("")+'</div>');
  m.classList.add("rmbox");m.style.setProperty("--n",Math.min(3,L.length));
  L.forEach(function(i){var it={id:i.id,type:i.type,media:i.media,by:i.by===CV.me()?"me":"pt"};KEEP[i.type].forEach(function(k){it[k]=i.data[k]});it.ar=arOf(it);
    var n=buildItem(it),b=m.querySelector('[data-rm="'+i.id+'"] .rmpv');n.classList.add("sbit");n.style.aspectRatio=String(1/it.ar);n.style.width=Math.min(100,100/it.ar)+"%";b.appendChild(n)});
  m.addEventListener("click",function(e){var b=e.target.closest("[data-bk]"),x=e.target.closest("[data-er]"),id;
    if(b)restore(id=b.getAttribute("data-bk"));
    else if(x){if(x.dataset.sure){CV.erase(id=x.getAttribute("data-er"));drawBar()}else{x.dataset.sure=1;x.textContent="Delete for good?"}}
    if(id){m.querySelector('[data-rm="'+id+'"]').remove();var left=m.querySelectorAll(".rmit").length;m.style.setProperty("--n",Math.min(3,left));if(!left)close()}});
}

/* ---------- sheets ---------- */
var modal=null;
function sheet(title,body,onOk,okLabel){
  close();modal=document.createElement("div");modal.className="scrim sbscrim";
  modal.innerHTML='<div class="sheet sbsheet" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="shtop"><h2>'+esc(title)+'</h2><button class="iconb" data-m="x" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'+body+(onOk?'<button class="btn" data-m="ok">'+esc(okLabel||"Pin it")+'</button>':'')+'</div>';
  document.body.appendChild(modal);
  modal.addEventListener("click",function(e){if(e.target===modal||e.target.closest('[data-m="x"]'))close();else if(e.target.closest('[data-m="ok"]')&&onOk){if(onOk(modal)!==false)close()}});
  var f=modal.querySelector("textarea,input");if(f)setTimeout(function(){f.focus()},60);
  return modal;
}
function close(){if(modal){modal.remove();modal=null}}
var NCOL=["#FFE9A8","#FAD0E2","#CFE3FA","#D9F2DE","#E3D9FB"];
function swatches(cur){return '<div class="sbsw" role="radiogroup" aria-label="Note colour">'+NCOL.map(function(c){return '<button role="radio" aria-checked="'+(c===cur)+'" data-c="'+c+'" style="background:'+c+'" aria-label="Colour"></button>'}).join("")+'</div>'}
function bindSw(m){m.querySelector(".sbsw").addEventListener("click",function(e){var b=e.target.closest("[data-c]");if(!b)return;[].forEach.call(m.querySelectorAll("[data-c]"),function(x){x.setAttribute("aria-checked",String(x===b))})})}
function noteSheet(it){
  var m=sheet(it?"Edit memory":"Pin a memory",'<textarea class="input sbta" id="sbnt" maxlength="110" rows="3" placeholder="The day we...">'+esc(it?it.text:"")+'</textarea><div class="grid2"><input class="input" type="date" id="sbnd" value="'+esc(it?it.date:iso())+'" aria-label="When"><span></span></div>'+swatches(it?it.color:NCOL[0]),function(m){
    var t=$("#sbnt",m).value.trim();if(!t){toast("Write a line first.");return false}var c=m.querySelector('[aria-checked="true"]').getAttribute("data-c"),d=$("#sbnd",m).value||iso();
    if(it){it.text=t;it.color=c;it.date=d;refit(it);put(it);rerenderItem(it)}else{var nn={type:"note",text:t,date:d,color:c,ar:1,w:.38};refit(nn);add(nn)}
  },it?"Save":"Pin it");bindSw(m);
}
function remSheet(it){
  var d=new Date();d.setDate(d.getDate()+1);
  var m=sheet(it?"Edit reminder":"Pin a reminder",'<input class="input" id="sbrt" maxlength="50" placeholder="Book the table" value="'+esc(it?it.text:"")+'"><div class="grid2"><input class="input" type="date" id="sbrd" value="'+esc(it?it.date:iso(d))+'" aria-label="Date"><input class="input" type="time" id="sbrh" value="'+esc(it?it.time:"19:00")+'" aria-label="Time"></div>',function(m){
    var t=$("#sbrt",m).value.trim();if(!t){toast("Name the reminder first.");return false}var dd=$("#sbrd",m).value||iso(),tt=$("#sbrh",m).value;
    if(it){it.text=t;it.date=dd;it.time=tt;refit(it);put(it);rerenderItem(it);return}
    var n={type:"reminder",text:t,date:dd,time:tt,ar:.72,w:.36};refit(n);add(n);
  },it?"Save":"Pin it");
}
function capSheet(it){sheet("Caption",'<input class="input" id="sbcp" maxlength="28" placeholder="Goa, 2024" value="'+esc(it.cap||"")+'">',function(m){it.cap=$("#sbcp",m).value.trim();refit(it);put(it);rerenderItem(it)},"Save")}
/* sticker tray: My stickers · All · Hot · New · Seasonal */
var FREE_GROUPS=[["Words",WORDS_FREE],["Love",["heart","love","hug","kiss","sparkle","ticket"]],["Everyday",["chai","brk","call","home","camera","plane","pin","upset"]],["Sky",["sun","moon","marigold"]],["Tape",["tapeP","tapeB"]]];
var HOT=["heart","hug","chaiq","diya","gm","lips","chai","tree","sparkle","rainbow","ladoo","cherry","marigold","umbrella","home","gift","mask","rangoli","frog","sun","cane"];
function useSticker(k){D.recent=[k].concat((D.recent||[]).filter(function(x){return x!==k})).slice(0,18);save()}
function isMine(k){return D.my.some(function(x){return x.id===k})}
function usable(k){if(isMine(k))return true;if(!ST[k])return false;var q=PACK_OF[k];return !q||(packVisible(q)&&packOwned(q))}
function visibleArt(k){var q=PACK_OF[k];return !!ST[k]&&(!q||packVisible(q))}
function stickerSheet(cb,ctx){
  D.fav=D.fav||[];D.sub=D.sub||{};
  var SEC=[["mine","My stickers"],["all","All"],["hot","Hot"],["new","New"],["season","Seasonal"]];
  var sec=D.tab;if(!SEC.some(function(x){return x[0]===sec}))sec=(D.fav.length||(D.recent||[]).length)?"mine":"all";
  var pend=null;
  var m=sheet("Stickers",'<div class="stsec" role="tablist"></div><div class="stsub"></div><div class="stbody"></div><div class="stfoot"></div>');
  m.querySelector(".sbsheet").classList.add("stsheet");
  function cats(){return FREE_GROUPS.map(function(g){return [g[0],g[0],g[1][0]]}).concat(PACKS.filter(packVisible).map(function(p){return [p.id,p.name+(packOwned(p)?"":", locked, ₹"+p.price),p.items[0][0],!packOwned(p)]}))}
  function subsFor(){
    if(sec==="mine")return [["fav","Favourites"],["recent","Recent"],["bought","Purchased"]];
    if(sec==="all")return cats();
    return [];
  }
  function tile(k){
    if(isMine(k))return '<button data-my="'+k+'"'+(D.fav.indexOf(k)>-1?' class="fv"':'')+' aria-label="Your text sticker"><img alt=""></button>';
    var lk=!usable(k),cls=(lk?"lk":"")+(D.fav.indexOf(k)>-1?" fv":"");
    return '<button data-st="'+k+'"'+(cls.trim()?' class="'+cls.trim()+'"':'')+' aria-label="'+k+' sticker'+(lk?', locked':'')+'">'+stSvg(k)+'</button>';
  }
  function grid(keys){return '<div class="stgrid">'+keys.map(tile).join("")+'</div>'}
  function group(name,keys,note){return keys.length?'<p class="stgh">'+esc(name)+(note?' <span>'+esc(note)+'</span>':'')+'</p>'+grid(keys):''}
  function packKeys(p){return p.items.map(function(x){return x[0]})}
  function foot(){var f=m.querySelector(".stfoot");if(!pend||packOwned(pend)){f.innerHTML="";return}
    f.innerHTML='<div class="stunl"><span><b>'+esc(pend.name)+'</b> · '+pend.items.length+' stickers</span><button class="stbuy" data-buy="'+pend.id+'">Get ₹'+pend.price+'</button></div>'}
  function draw(){
    var subs=subsFor(),sub=D.sub[sec];if(subs.length&&!subs.some(function(x){return x[0]===sub}))sub=subs[0][0];
    m.querySelector(".stsec").innerHTML=SEC.map(function(x){return '<button role="tab" data-sec="'+x[0]+'" aria-selected="'+(x[0]===sec)+'">'+x[1]+'</button>'}).join("");
    var sb=m.querySelector(".stsub");sb.innerHTML=subs.map(function(x){return '<button data-sub="'+esc(x[0])+'" aria-pressed="'+(x[0]===sub)+'"'+(x[2]?' class="ic'+(x[3]?' lk':'')+'" aria-label="'+esc(x[1])+'" title="'+esc(x[1])+'">'+stSvg(x[2]):'>'+esc(x[1]))+'</button>'}).join("");sb.classList.toggle("slider",sec==="all");sb.hidden=!subs.length;
    var h="";
    if(sec==="mine"){
      if(sub==="bought"){var own=PACKS.filter(function(p){return packVisible(p)&&packOwned(p)});h=own.length?own.map(function(p){return group(p.name,packKeys(p))}).join(""):'<p class="stempty">No packs added yet.</p>'}
      else{var keys=(sub==="fav"?D.fav:(D.recent||[])).filter(usable);h=keys.length?grid(keys):'<p class="stempty">'+(sub==="fav"?"Long-press any sticker to add it to Favourites.":"Stickers you use show up here.")+'</p>'}
    }else if(sec==="all"){
      var g=FREE_GROUPS.filter(function(x){return x[0]===sub})[0],P=PACKS.filter(function(p){return p.id===sub})[0];
      h=grid(g?g[1]:P?packKeys(P):[]);h='<p class="stgh">'+esc(P?P.name:g?g[0]:"")+'</p>'+h;
      pend=P&&!packOwned(P)?P:null;
    }else if(sec==="hot"){h=''+grid(HOT.filter(visibleArt))}
    else if(sec==="new"){h=PACKS.filter(function(p){return p.isNew&&packVisible(p)}).map(function(p){return group(p.name,packKeys(p),packOwned(p)?"":"₹"+p.price)}).join("")}
    else{var mo=new Date().getMonth(),ps=PACKS.filter(function(p){return p.months&&packVisible(p)});
      function until(p){for(var d=0;d<12;d++)if(p.months.indexOf((mo+d)%12)>-1)return d;return 12}
      var now=ps.filter(function(p){return until(p)===0}),next=ps.filter(function(p){return until(p)>0}).sort(function(a,b){return until(a)-until(b)});
      h=(now.length?now.map(function(p){return group("This season · "+p.name,packKeys(p),packOwned(p)?"":"₹"+p.price)}).join(""):"")+next.map(function(p){return group("Coming up · "+p.name,packKeys(p),packOwned(p)?"":"₹"+p.price)}).join("");
    }
    if(sec!=="all"&&pend&&packOwned(pend))pend=null;
    var body=m.querySelector(".stbody");body.innerHTML=h;body.scrollTop=0;
    [].forEach.call(body.querySelectorAll("[data-my] img"),function(im){var s=D.my.filter(function(x){return x.id===im.parentNode.getAttribute("data-my")})[0];if(s)specUrl(s.spec).then(function(r){im.src=r.url})});
    var on=sb.querySelector('[aria-pressed="true"]');if(on)on.scrollIntoView({inline:"center",block:"nearest"});
    foot();
  }
  draw();
  var lp=null,lpDone=false;
  m.addEventListener("pointerdown",function(e){var t=e.target.closest(".stgrid [data-st]:not(.lk),.stgrid [data-my]");lpDone=false;if(!t)return;
    lp=setTimeout(function(){var k=t.getAttribute("data-st")||t.getAttribute("data-my"),i=D.fav.indexOf(k);if(i>-1)D.fav.splice(i,1);else D.fav.unshift(k);save();lpDone=true;t.classList.toggle("fv",i<0);toast(i<0?"Added to Favourites.":"Removed from Favourites.");if(navigator.vibrate)navigator.vibrate(12)},450)});
  ["pointerup","pointercancel","pointerleave"].forEach(function(ev){m.addEventListener(ev,function(){clearTimeout(lp)})});
  m.addEventListener("contextmenu",function(e){if(e.target.closest(".stgrid"))e.preventDefault()});
  m.addEventListener("click",function(e){
    if(lpDone){lpDone=false;return}
    var sc=e.target.closest("[data-sec]"),go=e.target.closest("[data-go]"),sb=e.target.closest("[data-sub]"),a=e.target.closest(".stgrid [data-st]"),b=e.target.closest("[data-my]"),buy=e.target.closest("[data-buy]");
    if(sc||go){sec=(sc||go).getAttribute(sc?"data-sec":"data-go");D.tab=sec;pend=null;save();draw();return}
    if(sb){D.sub[sec]=sb.getAttribute("data-sub");pend=null;save();draw();return}
    if(buy){var P=PACKS.filter(function(p){return p.id===buy.getAttribute("data-buy")})[0];api.buyPack(cid(P));toast(P.name+" added. Free during the test.");pend=null;draw();return}
    if(a){var k=a.getAttribute("data-st");
      if(!usable(k)){pend=PACK_OF[k];foot();var bt=m.querySelector(".stbuy");if(bt){bt.classList.add("nudge");setTimeout(function(){bt.classList.remove("nudge")},400)}return}
      useSticker(k);close();cb({type:"sticker",art:k,ar:ST[k][0],w:ST[k][0]<.6?.36:ST[k][0]<.85?.29:ST[k][0]>1.25?.19:.24});return}
    if(b){var s2=D.my.filter(function(x){return x.id===b.getAttribute("data-my")})[0];if(!s2)return;useSticker(s2.id);close();cb({type:"sticker",ar:s2.ar,spec:s2.spec,w:.48})}});
}
/* ---------- text editor (Instagram-style) ---------- */
var TE=(function(){
  var el=null,sp,cb,ctx;
  function span(){return $(".tespan",el)}
  function style(){var s=span(),F=fontOf(sp.font),c=sp.color,m=sp.bg,txt=c;
    if(m==="solid")txt=lum(c)>.62?INK:"#FFFFFF";if(m==="soft"&&lum(c)>.85)txt=INK;
    s.style.font=F[2].replace("{s}",Math.round(34*F[3]));s.style.lineHeight="1.3";s.style.color=sp.font==="neon"?"#FFFFFF":txt;
    s.style.background=m==="solid"?c:m==="soft"?"rgba(255,255,255,.88)":"transparent";
    s.style.textShadow=sp.font==="neon"?"0 0 10px "+c+",0 0 22px "+c+",0 0 3px "+c:"none";
    s.style.webkitTextStroke=(m==="none"&&sp.font!=="neon")?"6px "+(lum(c)>.6?INK:"#FFFFFF"):"0";
    $(".tefield",el).style.textAlign=sp.align;
    [].forEach.call(el.querySelectorAll("[data-f]"),function(b){b.setAttribute("aria-pressed",String(b.getAttribute("data-f")===sp.font))});
    [].forEach.call(el.querySelectorAll("[data-c]"),function(b){b.setAttribute("aria-pressed",String(b.getAttribute("data-c")===sp.color))});
    $('[data-t="bg"]',el).className="tebtn bg-"+m;$('[data-t="al"]',el).innerHTML=alIc(sp.align);
  }
  function alIc(a){var d=a==="left"?"M4 6h16M4 12h10M4 18h13":a==="right"?"M4 6h16M10 12h10M7 18h13":"M4 6h16M7 12h10M5.5 18h13";return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'}
  function open(init,c,done){
    shut();if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
    ctx=c;cb=done;sp={text:init.text||"",font:init.font||"classic",color:init.color||"#FFFFFF",bg:init.bg||"none",align:init.align||"center"};
    el=document.createElement("div");el.className="te";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-label","Text");
    el.innerHTML='<div class="tetop"><button class="tecx" data-t="x">Cancel</button><div class="tetools"><button class="tebtn" data-t="al" aria-label="Alignment"></button><button class="tebtn" data-t="bg" aria-label="Text background"><b>A</b></button></div>'+
      (ctx==="story"?'<button class="tecx" data-t="stk">Save as sticker</button><button class="btn sm" data-t="ok">Done</button>':'<button class="btn sm" data-t="ok">Pin sticker</button>')+'</div>'+
      '<div class="tefonts">'+FONTS.map(function(f){return '<button data-f="'+f[0]+'" style="font:'+f[2].replace("{s}",Math.round(15*f[3]))+'">'+f[1]+'</button>'}).join("")+'</div>'+
      '<div class="tecols">'+COLS.map(function(c){return '<button data-c="'+c+'" style="background:'+c+'" aria-label="Colour '+c+'"></button>'}).join("")+'</div>'+
      '<div class="tefield"><span class="tespan" contenteditable="true" spellcheck="false" data-ph="Type something" role="textbox" aria-label="Your text">'+esc(sp.text)+'</span></div>';
    document.body.appendChild(el);
    try{span().setAttribute("contenteditable","plaintext-only");if(span().contentEditable!=="plaintext-only")span().setAttribute("contenteditable","true")}catch(e){span().setAttribute("contenteditable","true")}
    style();var fo=function(){var s=span();if(!s)return;s.focus();var r=document.createRange();r.selectNodeContents(s);r.collapse(false);var g=getSelection();g.removeAllRanges();g.addRange(r)};fo();setTimeout(fo,60);
    span().addEventListener("paste",function(e){e.preventDefault();var t=(e.clipboardData||window.clipboardData).getData("text");document.execCommand("insertText",false,t)});
    $(".tefield",el).addEventListener("click",function(e){if(e.target===e.currentTarget)span().focus()});
    el.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;
      if(b.hasAttribute("data-f")){sp.font=b.getAttribute("data-f");style();return}
      if(b.hasAttribute("data-c")){sp.color=b.getAttribute("data-c");style();return}
      var t=b.getAttribute("data-t");
      if(t==="bg"){sp.bg={none:"solid",solid:"soft",soft:"none"}[sp.bg];style()}
      else if(t==="al"){sp.align={center:"left",left:"right",right:"center"}[sp.align];style()}
      else if(t==="x")shut();
      else if(t==="ok"||t==="stk")finish(t==="stk");
    });
  }
  function finish(asSticker){
    sp.text=span().innerText.replace(/ /g," ").replace(/\n{3,}/g,"\n\n").trim();if(!sp.text){shut();return}
    sp.wrap=Math.max(4,($(".tefield",el).clientWidth-24)/34);
    var s=JSON.parse(JSON.stringify(sp)),f=cb;shut();
    textSticker(s).then(function(res){f(s,res,asSticker)});
  }
  function shut(){if(el){el.remove();el=null}}
  return {open:open,shut:shut};
})();

/* ---------- board to canvas (for stories) ---------- */
function wrapDraw(x,t,cx,cy,maxW,lh,maxLines){var ls=wrapLines(x,t,maxW).slice(0,maxLines);ls.forEach(function(l,i){x.fillText(l,cx,cy+i*lh)});return ls.length}
function shadow(x,on){x.shadowColor=on?"rgba(40,50,110,.22)":"transparent";x.shadowBlur=on?18:0;x.shadowOffsetY=on?6:0}
function drawItem(x,it,W){
  var Hh=W*it.ar;
  if(it.type==="photo"||it.type==="video"){
    shadow(x,1);x.fillStyle="#FFFFFF";x.fillRect(-W/2,-Hh/2,W,Hh);shadow(x,0);
    var ix=-W/2+W*.06,iy=-Hh/2+W*.06,iw=W*.88,ih=iw*(it.iar||1);
    var src=it.type==="video"?board.querySelector('.sbit[data-id="'+it.id+'"] video'):null;
    return (it.type==="photo"?imgFor(it.media):Promise.resolve(src)).then(function(img){
      x.fillStyle="#DCE2F2";x.fillRect(ix,iy,iw,ih);
      try{if(img&&(img.tagName!=="VIDEO"||img.readyState>=2))x.drawImage(img,ix,iy,iw,ih)}catch(e){}
      if(it.type==="video"){x.fillStyle="rgba(255,255,255,.85)";x.beginPath();x.arc(ix+iw-W*.1,iy+W*.1,W*.06,0,7);x.fill();x.fillStyle=INK;x.beginPath();var a=ix+iw-W*.1,b=iy+W*.1,r=W*.025;x.moveTo(a-r*.7,b-r);x.lineTo(a+r,b);x.lineTo(a-r*.7,b+r);x.fill()}
      if(it.cap){x.fillStyle=INK;x.font="700 "+(W*.075)+"px Casual";x.textAlign="center";x.textBaseline="middle";x.fillText(it.cap,0,Hh/2-W*.08)}
    });
  }
  if(it.type==="note"){
    shadow(x,1);x.fillStyle=it.color;x.fillRect(-W/2,-Hh/2,W,Hh);shadow(x,0);
    var fs=W*noteFs(it.text)/100;x.fillStyle=INK;x.font="700 "+fs+"px Casual";x.textAlign="left";x.textBaseline="top";
    wrapDraw(x,it.text,-W/2+W*.08,-Hh/2+W*.09,W*.84,fs*1.05,7);
    x.globalAlpha=.6;x.font="600 "+(W*.055)+"px 'Hanken Grotesk'";x.textBaseline="bottom";x.fillText(nice(it.date)+" · "+who(it.by),-W/2+W*.08,Hh/2-W*.07);x.globalAlpha=.95;
    return Promise.resolve();
  }
  if(it.type==="reminder"){
    shadow(x,1);x.fillStyle="#FFFFFF";rrect(x,-W/2,-Hh/2,W,Hh,W*.05);x.fill();shadow(x,0);
    x.fillStyle="#C6CDF4";rrect(x,-W/2,-Hh/2,W,W*.05,W*.05);x.fill();
    x.fillStyle="#E9ECF8";x.beginPath();x.arc(0,-Hh/2+W*.11,W*.035,0,7);x.fill();
    x.textAlign="left";x.textBaseline="top";x.fillStyle="#5160C2";x.font="700 "+(W*.062)+"px 'Hanken Grotesk'";x.fillText("REMINDER",-W/2+W*.08,-Hh/2+W*.2);
    x.fillStyle=INK;var f2=W*.105;x.font="700 "+f2+"px 'Hanken Grotesk'";var n=wrapDraw(x,it.text,-W/2+W*.08,-Hh/2+W*.32,W*.84,f2*1.12,3);
    if(it.done){x.strokeStyle=INK;x.lineWidth=W*.012;for(var i=0;i<n;i++){x.beginPath();x.moveTo(-W/2+W*.08,-Hh/2+W*.32+f2*.55+i*f2*1.12);x.lineTo(W*.38,-Hh/2+W*.32+f2*.55+i*f2*1.12);x.stroke()}}
    x.fillStyle="#7983AA";x.font="600 "+(W*.07)+"px 'Hanken Grotesk'";x.textBaseline="bottom";x.fillText(nice(it.date)+(it.time?" · "+niceT(it.time):""),-W/2+W*.08,Hh/2-W*.08);
    if(it.done){x.save();x.translate(W*.22,Hh*.08);x.rotate(-.2);x.strokeStyle="#2FA37A";x.lineWidth=W*.018;rrect(x,-W*.2,-W*.08,W*.4,W*.16,W*.03);x.stroke();x.fillStyle="#2FA37A";x.font="800 "+(W*.09)+"px 'Hanken Grotesk'";x.textAlign="center";x.textBaseline="middle";x.fillText("DONE",0,0);x.restore()}
    return Promise.resolve();
  }
  if(it.type==="sticker"){
    if(it.art&&rArt(it.art))return stImg(it.art).then(function(img){if(!img)return;var k=Math.min(W/img.naturalWidth,W*it.ar/img.naturalHeight),pw=img.naturalWidth*k,ph=img.naturalHeight*k;shadow(x,1);x.drawImage(img,-pw/2,-ph/2,pw,ph);shadow(x,0)});
    return (it.art?stImg(it.art):specUrl(it.spec).then(function(r){return loadImg(r.url)})).then(function(img){if(!img)return;var o=it.art?outlined(img,10):img,pw=it.art?W*(1+20/img.width):W,ph=pw*(o.height/o.width);shadow(x,1);x.drawImage(o,-pw/2,-ph/2,pw,ph);shadow(x,0)});
  }
  return Promise.resolve();
}
function paper(x,w,h){
  x.fillStyle="#FBF7F0";x.fillRect(0,0,w,h);x.fillStyle="rgba(120,130,190,.16)";var g=w/24;for(var i=g/2;i<w;i+=g)for(var j=g/2;j<h;j+=g){x.beginPath();x.arc(i,j,w*.0022,0,7);x.fill()}
}
function glassBg(x,w,h,items){
  var dusk=document.documentElement.getAttribute("data-mode")==="dusk",g=x.createLinearGradient(0,0,w*.6,h);
  g.addColorStop(0,dusk?"rgba(70,76,118,.88)":"rgba(252,252,255,.95)");g.addColorStop(1,dusk?"rgba(56,60,98,.84)":"rgba(242,240,253,.9)");x.fillStyle=g;x.fillRect(0,0,w,h);
  x.save();if(dusk)x.globalCompositeOperation="screen";
  items.forEach(function(it){var r=it.w*w*1.1,cx=it.x*w,cy=it.y*h,col=tintOf(it),rg=x.createRadialGradient(cx,cy,0,cx,cy,r);
    rg.addColorStop(0,col+"26");rg.addColorStop(1,col+"00");x.fillStyle=rg;x.beginPath();x.ellipse(cx,cy,r,r*Math.max(.6,Math.min(1.4,it.ar)),0,0,7);x.fill()});
  x.restore();
  var sh=x.createLinearGradient(0,0,w*.5,h*.5);sh.addColorStop(0,dusk?"rgba(255,255,255,.10)":"rgba(255,255,255,.45)");sh.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=sh;x.fillRect(0,0,w,h);
  x.fillStyle=dusk?"rgba(255,255,255,.07)":"rgba(81,96,194,.10)";var s=w/24;for(var i=s/2;i<w;i+=s)for(var j=s/2;j<h;j+=s){x.beginPath();x.arc(i,j,w*.0022,0,7);x.fill()}
}
function renderBoard(W){
  var r=board.getBoundingClientRect(),asp=r.height/r.width||1,c=document.createElement("canvas");c.width=W;c.height=Math.round(W*asp);var x=c.getContext("2d");
  var items=D.items.slice().sort(function(a,b){return a.z-b.z});
  glassBg(x,c.width,c.height,items);
  return fontsLoad().then(function(){return items.reduce(function(p,it){return p.then(function(){x.save();x.globalAlpha=.95;x.translate(it.x*c.width,it.y*c.height);x.rotate(it.rot*Math.PI/180);return drawItem(x,it,it.w*c.width).then(function(){x.restore()},function(){x.restore()})})},Promise.resolve())}).then(function(){return c});
}

/* ---------- story composer ---------- */
var BGS=[["dawn","Dawn",["#BFDCF6","#C6CDF4","#D8C9F3"]],["hum","HumDum",["#4C1D95","#9333EA","#FB6FB0"]],["dusk","Dusk",["#1E2350","#3A3F7E","#6B4CA0"]],["paper","Paper",["#FBF7F0","#FBF7F0"]],["photo","Photo",null]];
var SC=(function(){
  var el,st,L=[],bg="hum",photo=null,stage;
  function bgCss(){if(bg==="photo"&&photo)return 'center/cover no-repeat url("'+photo+'")';var b=BGS.filter(function(x){return x[0]===bg})[0]||BGS[1];return b[2].length>1?"linear-gradient(160deg,"+b[2].join(",")+")":b[2][0]}
  function size(){var s=$(".scmid",el),W=s.clientWidth-8,Hh=s.clientHeight-8,h=Math.min(Hh,W*16/9);st.style.height=h+"px";st.style.width=(h*9/16)+"px"}
  function mark(){var i=info(),s=CV.since(),d=s?Math.floor((Date.now()-new Date(s+"T00:00:00"))/864e5)+1:0;return i.me+" & "+i.pt+(d>0?" · Day "+d.toLocaleString("en-IN"):"")}
  function open(){
    L=[];bg="hum";photo=null;
    el=document.createElement("div");el.className="sc";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-label","Make a story");
    var mk=mark();
    el.innerHTML='<div class="sctop"><button class="scic" data-s="x" aria-label="Close">'+IK.close+'</button><div class="scbgs" role="group" aria-label="Background">'+BGS.map(function(b){return '<button data-bg="'+b[0]+'" aria-pressed="'+(b[0]===bg)+'"'+(b[2]?' style="background:linear-gradient(160deg,'+b[2].join(",")+')"':'')+'>'+(b[2]?'':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/></svg>')+'<span>'+b[1]+'</span></button>'}).join("")+'</div><button class="scic tx" data-s="text" aria-label="Add text">Aa</button><button class="scic" data-s="stk" aria-label="Add sticker">'+IK.sticker+'</button></div>'+
      '<div class="scmid"><div class="scst"><div class="scbg"></div><div class="sclay"></div><div class="scmark"><b><i>HUM</i><i>DUM</i></b><span>'+esc(mk)+'</span></div></div></div>'+
      '<div class="scbot"><div class="scsel"></div><div class="scgo"><button class="scsave" data-s="save">Save image</button><button class="btn" data-s="share">Share</button></div></div>';
    document.body.appendChild(el);st=$(".scst",el);
    stage=Stage($(".sclay",el),{items:function(){return L},build:function(it){var n=document.createElement("div");n.className="scl";n.innerHTML='<img alt="" draggable="false" src="'+it.src+'">';return n},onSelect:selBar,onTap:function(it){if(it.spec)editText(it)},minW:.12,maxW:1.6});
    size();addEventListener("resize",size);paint();
    el.addEventListener("click",click);
    renderBoard(1080).then(function(c){c.toBlob(function(b){var u=URL.createObjectURL(b);layer({src:u,ar:c.height/c.width,w:.86,x:.5,y:.44,rot:-2,board:true})},"image/png")});
  }
  function paint(){$(".scbg",el).style.background=bgCss();[].forEach.call(el.querySelectorAll("[data-bg]"),function(b){b.setAttribute("aria-pressed",String(b.getAttribute("data-bg")===bg))});var dark=bg==="hum"||bg==="dusk"||bg==="photo";$(".scmark",el).classList.toggle("lt",dark)}
  function layer(o){o.id=o.id||uid();o.x=o.x!=null?o.x:.5;o.y=o.y!=null?o.y:.5;o.rot=o.rot||0;o.z=stage.top()+1;L.push(o);stage.render();stage.select(o.id)}
  function selBar(it){var b=$(".scsel",el);if(!it){b.innerHTML='';return}
    b.innerHTML='<button data-s="front">'+IK.front+'Front</button>'+(it.spec?'<button data-s="edit">'+IK.edit+'Edit</button><button data-s="keep">'+IK.sticker+'Save sticker</button>':'')+'<button data-s="del">'+IK.del+'Remove</button><button data-s="desel">'+IK.tick+'Done</button>'}
  function sel(){var id=stage.sel;return L.filter(function(l){return l.id===id})[0]}
  function text(){TE.open({},"story",function(sp,res,asSticker){if(asSticker){keepSticker(sp,res);toast("Saved to your stickers.")}layer({src:URL.createObjectURL(res.blob),ar:res.ar,w:Math.min(.8,.3+sp.text.length*.02),spec:sp,blob:res.blob})})}
  function editText(it){TE.open(it.spec,"story",function(sp,res,asSticker){if(asSticker){keepSticker(sp,res);toast("Saved to your stickers.")}it.src=URL.createObjectURL(res.blob);it.ar=res.ar;it.spec=sp;it.blob=res.blob;stage.render();stage.select(it.id)})}
  function click(e){
    var b=e.target.closest("button");if(!b)return;
    if(b.hasAttribute("data-bg")){var k=b.getAttribute("data-bg");if(k==="photo"){pickPhoto();return}bg=k;paint();return}
    var s=b.getAttribute("data-s"),it=sel();
    switch(s){
     case "x":shut();return;
     case "text":text();return;
     case "stk":stickerSheet(function(o){if(o.art){stImg(o.art).then(function(img){if(rArt(o.art)){layer({src:HD_STORE.src(o.art),ar:ST[o.art][0],w:o.w*1.4});return}var c=outlined(img,10);layer({src:c.toDataURL("image/png"),ar:c.height/c.width,w:o.w*1.4})})}else specUrl(o.spec).then(function(r){layer({src:r.url,ar:r.ar,w:.5,spec:o.spec})})},"story");return;
     case "front":stage.front(it);return;
     case "edit":editText(it);return;
     case "keep":keepSticker(it.spec,it);toast("Saved to your stickers.");return;
     case "del":L=L.filter(function(l){return l!==it});stage.select(null);stage.render();return;
     case "desel":stage.select(null);return;
     case "save":out(false);return;
     case "share":out(true);return;
    }
  }
  function pickPhoto(){
    var ph=D.items.filter(function(i){return i.type==="photo"&&!i.up});
    var m=sheet("Story background",(ph.length?'<p class="hint">From your scrapbook</p><div class="sbstk ph">'+ph.map(function(p){return '<button data-ph="'+p.id+'"><img alt=""></button>'}).join("")+'</div>':'')+'<button class="btn" data-m="up" style="background:var(--glass),rgb(255 255 255 / .3)">Upload a photo</button>');
    ph.forEach(function(p){urlFor(p.media).then(function(u){var i=m.querySelector('[data-ph="'+p.id+'"] img');if(i&&u)i.src=u})});
    m.addEventListener("click",function(e){var b=e.target.closest("[data-ph]");if(b){var p=ph.filter(function(x){return x.id===b.getAttribute("data-ph")})[0];urlFor(p.media).then(function(u){photo=u;bg="photo";paint()});close()}
      else if(e.target.closest('[data-m="up"]')){close();pick("image/*",false,function(f){shrink(f[0],1920).then(function(r){photo=URL.createObjectURL(r.blob);bg="photo";paint()})})}});
  }
  function render(){
    var W=1080,Hh=1920,c=document.createElement("canvas");c.width=W;c.height=Hh;var x=c.getContext("2d"),sw=st.clientWidth;
    var p=Promise.resolve();
    if(bg==="photo"&&photo)p=loadImg(photo).then(function(img){var s=Math.max(W/img.naturalWidth,Hh/img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s;x.drawImage(img,(W-w)/2,(Hh-h)/2,w,h);x.fillStyle="rgba(0,0,0,.08)";x.fillRect(0,0,W,Hh)});
    else{var b=BGS.filter(function(q){return q[0]===bg})[0]||BGS[1];var g=x.createLinearGradient(0,0,W*.55,Hh);b[2].forEach(function(cl,i){g.addColorStop(b[2].length>1?i/(b[2].length-1):0,cl)});x.fillStyle=g;x.fillRect(0,0,W,Hh);if(bg==="paper")paper(x,W,Hh)}
    return p.then(fontsLoad).then(function(){
      return L.slice().sort(function(a,b){return a.z-b.z}).reduce(function(q,l){return q.then(function(){return loadImg(l.src).then(function(img){var w=l.w*W,h=w*l.ar;x.save();x.translate(l.x*W,l.y*Hh);x.rotate(l.rot*Math.PI/180);if(l.board){x.shadowColor="rgba(20,20,60,.3)";x.shadowBlur=40;x.shadowOffsetY=14}x.drawImage(img,-w/2,-h/2,w,h);x.restore()})})},Promise.resolve());
    }).then(function(){
      var lt=bg==="hum"||bg==="dusk"||bg==="photo",mk=mark(),y=Hh-120;
      x.textAlign="left";x.textBaseline="alphabetic";x.font="700 64px Rubik";var hw=x.measureText("HUM").width,dw=x.measureText("DUM").width,sx=(W-hw-dw)/2;
      var g1=x.createLinearGradient(sx,0,sx+hw,0);g1.addColorStop(0,lt?"#8B5CF6":"#4C1D95");g1.addColorStop(1,lt?"#C4A0FF":"#9333EA");x.fillStyle=g1;x.fillText("HUM",sx,y);
      var g2=x.createLinearGradient(sx+hw,0,sx+hw+dw,0);g2.addColorStop(0,lt?"#F04E98":"#C0267E");g2.addColorStop(1,lt?"#FF9CCB":"#FB6FB0");x.fillStyle=g2;x.fillText("DUM",sx+hw,y);
      x.textAlign="center";x.font="600 32px 'Hanken Grotesk'";x.fillStyle=lt?"rgba(255,255,255,.85)":"rgba(35,44,88,.7)";x.fillText(mk,W/2,y+52);
      return c;
    });
  }
  function out(share){
    stage.select(null);toast("Making your story...");
    render().then(function(c){c.toBlob(function(b){
      var f=new File([b],"humdum-story.png",{type:"image/png"});
      if(share&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:"Our Humdum story"}).then(function(){toast("Shared.")}).catch(function(e){if(e&&e.name!=="AbortError")preview(b,true)});return}
      preview(b,share);
    },"image/png")});
  }
  function preview(b,wasShare){
    var u=URL.createObjectURL(b);
    var m=sheet(wasShare?"Save, then post":"Your story",'<img class="scprev" src="'+u+'" alt="Story preview"><button class="btn" data-m="dl">Save image</button>');
    m.classList.add("top");
    var dl=m.querySelector('[data-m="dl"]');
    dl.addEventListener("click",function(){download(u,"humdum-story.png");toast("Saved.")});
  }
  function shut(){removeEventListener("resize",size);if(el){el.remove();el=null}}
  return {open:open,text:text,shut:shut};
})();

/* ---------- glue ---------- */
function visible(){return root&&root.isConnected}
/* for other screens: make a photo small (and lose its location), then store it for the two of them */
window.HumPhoto={shrink:shrink,send:send};
window.HumScrap={
  attach:function(slot){if(!root)mount();slot.appendChild(root);if(selItem())drawBar();[].forEach.call(board.querySelectorAll("video"),function(v){var p=v.play();p&&p.catch&&p.catch(function(){})})},
  detach:function(){if(!root)return;[].forEach.call(root.querySelectorAll("video"),function(v){v.pause()})},
  /* something changed in the room */
  change:function(what,id){
    if(!root)return;
    if(what==="all"||what==="gone"||what==="new"){
      if(stage.busy()){clearTimeout(window.HumScrap.t);window.HumScrap.t=setTimeout(function(){window.HumScrap.change("all")},400);return}
      pull2();if(what==="new"){var n=board.querySelector('.sbit[data-id="'+id+'"]');if(n)n.classList.add("fresh")}return}
    var i=CV.get(id);if(!i)return;var it=fromRoom(i);
    if(what==="move"){if(stage.busy()===id)return;var m=board.querySelector('.sbit[data-id="'+id+'"]');if(m){m.classList.add("glide");setTimeout(function(){m.classList.remove("glide")},450)}D.items.forEach(function(x){stage.place(x)});return}
    if(D.items.indexOf(it)<0){pull2();return}rerenderItem(it);if(stage.sel===id)drawBar()},
  story:function(){SC.open()},
  /* a line kept from a full jar or pot becomes a memory; `by` names who wrote it when it wasn't you */
  note:function(t,by){if(!root)mount();var n={type:"note",text:by?t+" \u2014 "+by:t,date:iso(),color:"#FAD0E2",ar:1,w:.38};refit(n);add(n);stage.select(null)},
  /* open layers, for the phone's back button */
  depth:function(){return document.querySelectorAll(".sbscrim,.sc,.te").length},
  back:function(){if(modal){close();return true}if(document.querySelector(".te")){TE.shut();return true}if(document.querySelector(".sc")){SC.shut();return true}return false}
};
fontsLoad();
})();
