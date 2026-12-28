/* Thank-you Jar: drag a heart into the jar, watch it fill.
   Drop one, open one: your partner's hearts stay sealed until you put one in. A full jar pops, every heart opens, you each keep one, and a new jar starts.
   All positions below are in the picture's own pixels (960 x 2200). Pictures: jar/, rendered by jar3d.py + final.py. */
(function(){
"use strict";
/* A note floats in a bubble beside its own heart or flower. Nothing is covered or blocked: the next touch anywhere closes it and still does its job.
   o: text, who, tint, at() -> [x, y, r] in el's pixels, act (optional Keep button), ms (optional, closes by itself), done, key (what it belongs to) */
var bub=null,gone={};
function note(el,o){hush();var d=document.createElement("div"),t=0;d.className="jnote";d.setAttribute("role","status");d.style.setProperty("--t",o.tint);
  d.innerHTML='<div><p>'+esc(o.text)+'</p><span>'+esc(o.who)+'</span>'+(o.act?'<button class="btn sm">Keep this one</button>':'')+'</div>';el.appendChild(d);
  /* hug the text when it wraps */
  var pe=d.querySelector("p"),rg=document.createRange();rg.selectNodeContents(pe);var pr=pe.getBoundingClientRect().width;if(pr){var tw=Math.ceil(rg.getBoundingClientRect().width/pr*pe.offsetWidth)+34;d.style.width=Math.max(tw,o.act?176:96)+"px"}
  var b=bub={key:o.key,place:place,close:close},w=d.offsetWidth,h=d.offsetHeight;
  function place(){var a=o.at(),vw=el.clientWidth,x=Math.max(10,Math.min(vw-w-10,a[0]-w/2)),up=a[1]-a[2]-h-14>=8,y=up?a[1]-a[2]-h-14:a[1]+a[2]+14;d.classList.toggle("dn",!up);d.style.left=x+"px";d.style.top=y+"px";d.style.setProperty("--tx",Math.max(22,Math.min(w-22,a[0]-x))+"px")}
  function close(){if(bub!==b)return;bub=null;gone={key:o.key,at:Date.now()};clearTimeout(t);el.removeEventListener("pointerdown",off,true);d.classList.add("bye");setTimeout(function(){d.remove()},180);o.done&&o.done()}
  function off(e){if(!(o.act&&e.target.closest&&e.target.closest(".jnote .btn")))close()}
  el.addEventListener("pointerdown",off,true);if(o.act)d.querySelector(".btn").addEventListener("click",function(){o.act();close()});
  if(o.ms)t=setTimeout(close,o.ms);place();return b}
function hush(){if(bub)bub.close()}
/* true when this very tap has just closed the note of the same thing, so it doesn't pop straight back */
function justShut(k){return gone.key===k&&Date.now()-gone.at<450}
function noteMs(t){return 5000+t.length*70}
var R0=HumRoom.data,PKEY="humdum-jar-pos",FULL=20,W=960,H=2200,CX=480,R=51,HW=132,MOUTH=773,FLOOR=1342,BASE=1391;
var KINDS=[["amber","The chai","the chai"],["teal","Listening","listening"],["violet","Handling the chores","handling the chores"],["pink","Making me laugh","making me laugh"],["red","Being patient","being patient"],["orange","Dinner","dinner"],["white","Something else","things in your own words"]];
var COL={amber:0,teal:1,violet:2,pink:3,orange:4,white:5,red:6};
var TINT={amber:"#FFE7B3",teal:"#C9EFE9",violet:"#DDD6FF",pink:"#FFD3E3",orange:"#FFD9C6",white:"#E9EDF4",red:"#FFD0D5"};
function esc(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]})}
/* every heart reads as a whole sentence; the ready-made ones start with a capital on the table, so lower it here */
var OURS={};KINDS.forEach(function(k){OURS[k[1]]=1});
function say(t){return /^thank/i.test(t)?t:"Thank you for "+(OURS[t]?t.charAt(0).toLowerCase()+t.slice(1):t)}
/* ---------- the room's side ----------
   Each jar is a numbered record. A full one stays until both have opened it, so the first one this
   person hasn't finished with is the one on screen. Where things sit in it is kept on this phone. */
var MEM={},POS={};try{POS=JSON.parse(localStorage.getItem(PKEY))||{}}catch(e){}
var D={id:null,h:[],full:0,kept:0};
function pull(id){
  var me=R0.me(),L=R0.list("jar").sort(function(a,b){return a.id-b.id}),r=id?R0.get("jar",String(id)):L.filter(function(x){return x.data.full&&!x.data.ack[me]})[0]||L.filter(function(x){return !x.data.full})[0];
  D=r?{id:r.id,full:r.data.full,kept:!!r.data.kept[me],h:r.data.h.map(function(x){
    var h=MEM[x.id]||(MEM[x.id]=Object.assign({id:x.id,k:Math.floor(Math.random()*3),a:Math.random()*6.28,z:Math.random()},POS[x.id]));
    h.c=COL.hasOwnProperty(x.c)?x.c:"white";h.t=x.t||"";h.by=x.by===me?"me":"pt";h.open=h.by==="me"||x.open?1:0;return h})}:{id:null,h:[],full:0,kept:0};
  return D}
function save(){POS={};D.h.forEach(function(h){if(h.x!=null)POS[h.id]={x:h.x,y:h.y,a:h.a,k:h.k,z:h.z}});try{localStorage.setItem(PKEY,JSON.stringify(POS))}catch(e){}}

/* ---------- pile: round bodies in a jar-shaped box ---------- */
function half(y){return y>903?220:y<836?168:168+(y-836)/67*52}
function step(B){
  for(var i=0;i<B.length;i++){var b=B[i],vx=(b.x-b.px)*.985,vy=(b.y-b.py)*.99;b.px=b.x;b.py=b.y;b.x+=vx;b.y+=Math.min(vy+.62,24);b.a+=b.w;b.w*=.94}
  for(var it=0;it<7;it++){
    for(i=0;i<B.length;i++)for(var j=i+1;j<B.length;j++){var p=B[i],q=B[j],dx=q.x-p.x,dy=q.y-p.y,d=dx*dx+dy*dy;
      if(d<4*R*R){d=Math.sqrt(d)||1;var m=(2*R-d)*.5*.8;dx/=d;dy/=d;p.x-=dx*m;p.y-=dy*m;q.x+=dx*m;q.y+=dy*m;
        var t=((q.x-q.px)-(p.x-p.px))*-dy+((q.y-q.py)-(p.y-p.py))*dx;p.px+=dy*t*.03;p.py-=dx*t*.03;q.px-=dy*t*.03;q.py+=dx*t*.03;if(it===0&&Math.abs(t)>.5){p.w+=t*.0007;q.w+=t*.0007}}}
    for(i=0;i<B.length;i++){var b2=B[i],h=half(b2.y)-R,ox=b2.x-CX,fl=FLOOR-R-Math.max(0,Math.abs(ox)-110)*.32;
      if(b2.y>MOUTH-40){if(ox>h)b2.x=CX+h;else if(ox<-h)b2.x=CX-h}
      if(b2.y>fl){b2.y=fl;b2.px+=(b2.x-b2.px)*.12}}
  }}
function energy(B){var m=0;B.forEach(function(b){m=Math.max(m,Math.abs(b.x-b.px)+Math.abs(b.y-b.py)+Math.abs(b.w)*60)});return m}
function body(h,x,y){h.x=x;h.y=y;return {h:h,x:x,y:y,px:x,py:y,a:h.a||0,w:0}}

function mount(el,A){
  pull();
  var hr=new Date().getHours(),N=(hr>=19||hr<6)?"night":"day",calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  var og=el.closest(".og");og.classList.add("jr",N);
  el.innerHTML='<div class="jbk" style="background-image:url(jar/scene_'+N+'.webp)"></div><div class="jsc"><img class="jbg" src="jar/scene_'+N+'.webp" alt=""><canvas></canvas><img class="jfr" src="jar/front_'+N+'.webp" alt=""><button class="jtap"></button><img class="jlid" src="jar/lid_'+N+'.webp" alt=""><img class="jlidj" src="jar/lidj_'+N+'.webp" alt=""></div>'+
    '<div class="jttl" aria-live="polite"></div><div class="jtray">'+KINDS.map(function(k){return '<button class="jh" data-c="'+k[0]+'" aria-label="Thank '+esc(A.pt())+' for: '+k[1]+'"><i style="'+spr(k[0],0)+'"></i><b>'+k[1]+'</b></button>'}).join("")+'</div><div class="jfly"></div>';
  var sc=el.querySelector(".jsc"),cv=el.querySelector("canvas"),g=cv.getContext("2d"),fly=el.querySelector(".jfly"),tray=el.querySelector(".jtray"),ttl=el.querySelector(".jttl"),tap=el.querySelector(".jtap");
  var B=[],s=1,ox=0,oy=0,raf=0,dead=false,busy=false,card=null,spill=null,timers=[],news=false,acc=0,last=0,still=0,dpr=1;
  var sheet=new Image();sheet.src="jar/hearts_"+N+".webp";sheet.onload=function(){draw()};
  function spr(c,k){return "background-image:url(jar/hearts_"+N+".webp);background-position:"+(COL[c]/6*100)+"% "+(k*50)+"%"}
  function later(f,ms){timers.push(setTimeout(function(){if(!dead)f()},ms))}
  /* canvas window onto the picture: x 180-780, y 300-1400 */
  var VX=180,VY=300,VW=600,VH=1100;
  function fit(){var vw=el.clientWidth,vh=el.clientHeight,bar=78,col=Math.min(vw,480);if(!vw)return;
    s=Math.max(col/W,vh/H);if(vw>560)s=Math.max(480/W,Math.min(s,.62));
    tray.style.width=Math.min(vw,480)+"px";
    var th=tray.offsetHeight||200,base=vh-bar-th-10;oy=Math.min(0,base-BASE*s);if(H*s+oy<vh)oy=vh-H*s;ox=(vw-W*s)/2;
    sc.style.cssText="width:"+W*s+"px;height:"+H*s+"px;left:"+ox+"px;top:"+oy+"px";
    var gap=Math.max(6,(vh-bar-(oy+BASE*s)-th)/2);tray.style.top=Math.min(vh-bar-th,oy+BASE*s+gap)+"px";
    dpr=Math.min(3,window.devicePixelRatio||1);cv.width=Math.round(VW*s*dpr);cv.height=Math.round(VH*s*dpr);el.style.setProperty("--hs",HW*1.17*s+"px");draw()}
  function scr(x,y){return [ox+x*s,oy+y*s]}
  function draw(){if(!sheet.complete||!sheet.naturalWidth)return;var k=s*dpr,c=sheet.naturalWidth/7;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);
    B.slice().sort(function(a,b){return (bub&&a.h===bub.key?1:0)-(bub&&b.h===bub.key?1:0)||b.h.z-a.h.z}).forEach(function(b){var h=b.h,z=h.z,sel=bub&&bub.key===h,sz=HW*1.17*(sel?1.16:1.05-z*.12),x=(b.x-VX)*k,y=(b.y-z*26-VY)*k,w=sz*k;
      g.setTransform(Math.cos(b.a),Math.sin(b.a),-Math.sin(b.a),Math.cos(b.a),x,y);
      if(sel||h.by==="pt"&&!h.open){g.shadowColor="#FFF6C4";g.shadowOffsetY=0;for(var q=0;q<3;q++){g.shadowBlur=(q?5:16)*k;g.drawImage(sheet,COL[h.c]*c,h.k*c,c,c,-w/2,-w/2,w,w)}g.shadowColor="transparent";g.drawImage(sheet,COL[h.c]*c,h.k*c,c,c,-w/2,-w/2,w,w);return}
      g.shadowColor=N==="night"?"rgba(20,6,30,.6)":"rgba(70,25,10,.42)";g.shadowBlur=11*k;g.shadowOffsetY=6*k;
      g.drawImage(sheet,COL[h.c]*c,h.k*c,c,c,-w/2,-w/2,w,w);g.shadowColor="transparent"});if(bub)bub.place()}
  function loop(t){raf=0;if(dead)return;var dt=Math.min(50,t-(last||t));last=t;acc+=dt;var n=0;while(acc>=8.33&&n<6){step(B);acc-=8.33;n++}if(n===6)acc=0;
    draw();still=energy(B)<.9?still+1:0;if(still<25)raf=requestAnimationFrame(loop);else keep()}
  function wake(){still=0;if(!raf&&!dead){last=0;raf=requestAnimationFrame(loop)}}
  function keep(){B.forEach(function(b){b.h.x=Math.round(b.x);b.h.y=Math.round(b.y);b.h.a=+(b.a%6.283).toFixed(2)});save()}
  function fill(){B=[];D.h.forEach(function(h,i){if(h.x==null){B.push(body(h,CX+((i*97)%7-3)*40,MOUTH-40-i*8));for(var n=0;n<90;n++)step(B)}else B.push(body(h,h.x,h.y))});for(var n=0;n<60;n++)step(B);keep()}
  function label(){tap.setAttribute("aria-label","The jar. "+D.h.length+" of "+FULL+" hearts")}

  /* a heart that flies outside the glass */
  function ghost(c,k){var i=document.createElement("i");i.className="jghost";i.style.cssText=spr(c,k||0);fly.appendChild(i);return i}
  function put(i,x,y,z,r){i.style.transform="translate("+x+"px,"+y+"px) translate(-50%,-50%) rotate("+(r||0)+"rad) scale("+(z||1)+")"}
  function arc(i,a,b,ms,lift,z0,z1,done,r0,r1){if(calm)ms=1;var t0=performance.now();(function f(){if(dead)return;var p=Math.min(1,(performance.now()-t0)/ms),e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;put(i,a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e-lift*4*e*(1-e),z0+(z1-z0)*e,(r0||0)+((r1||0)-(r0||0))*e);if(p<1)requestAnimationFrame(f);else done&&done()})()}
  function mouth(){return scr(CX,MOUTH-75)}
  function enter(h,then){var b=body(h,CX+(Math.random()-.5)*60,MOUTH-75);b.py=b.y-6;b.w=(Math.random()-.5)*.05;B.push(b);h.x=b.x;h.y=b.y;save();label();wake();later(function(){try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}},420);if(then)later(then,900)}

  /* ---------- giving ---------- */
  function give(c,t,g0,from,back){busy=true;var m=mouth(),said=R0.ask("jar","","give",{id:R0.id(),c:c,t:t});said.catch(function(){});
    arc(g0,from,m,Math.max(160,Math.min(480,Math.hypot(from[0]-m[0],from[1]-m[1])*1.3)),from[1]>m[1]+60?40:0,1,1,function(){
      said.then(function(v){if(dead)return;pull(v.n);g0.remove();var had={};B.forEach(function(b){had[b.h.id]=1});var fresh=D.h.filter(function(h){return !had[h.id]});
        fresh.forEach(function(h,i){later(function(){enter(h)},i*160)});later(function(){openOne(v.opened)},900+(fresh.length-1)*160)},
      function(e){if(dead)return;A.why(e);back(m)})})}
  function openOne(id){var w=B.filter(function(b){return b.h.id===id})[0];
    if(!w){after();return}
    B.splice(B.indexOf(w),1);wake();var i=ghost(w.h.c,w.h.k),a=scr(w.x,w.y-w.h.z*26),m=mouth();
    var full=D.full,z=1.25,hang=[m[0],m[1]-R*s*2.1];
    /* it hovers over the jar with its note while play goes on, and drops back when the note closes */
    i.classList.add("lit");arc(i,a,m,480,0,1,1,function(){arc(i,m,hang,420,0,1,z,function(){i.classList.add("hang");
      note(el,{text:say(w.h.t),who:A.pt(),tint:TINT[w.h.c],key:w.h,at:function(){return [hang[0],hang[1],R*s*z]},ms:full?noteMs(w.h.t)*.7:noteMs(w.h.t)+4000,done:function(){if(dead)return;i.classList.remove("hang");arc(i,hang,mouth(),320,14,z,1,function(){i.remove();enter(w.h,full?after:null)})}});
      if(!full)after()})},w.a%6.283,0)}
  function after(){if(D.full){finale();return}busy=false;arrive()}
  /* the partner put something in while this jar is open */
  function arrive(){
    if(!news||dead||spill)return;if(busy||card||drag||bub){later(arrive,900);return}news=false;pull();
    var had={};B.forEach(function(b){had[b.h.id]=1});var fresh=D.h.filter(function(h){return !had[h.id]});if(!fresh.length){if(D.full)finale();else draw();return}
    busy=true;A.toast(A.pt()+(fresh.length>1?" dropped "+fresh.length+" in.":" dropped one in."));
    fresh.forEach(function(h,n){later(function(){var i=ghost(h.c,h.k),m=mouth();if(!h.open)i.classList.add("lit");arc(i,[m[0],-60],m,900,0,1,1,function(){i.remove();enter(h,n===fresh.length-1?after:null)},-1,.4)},n*260)})}
  A.onClose(R0.on("jar",function(r,old,mine){if(mine)return;news=true;arrive()}));

  /* ---------- cards ---------- */
  function shut(){if(!card)return false;var c=card;card=null;c.el.remove();c.done&&c.done();return true}
  function sheetCard(html,done,tint){var d=document.createElement("div");d.className="jcw";d.innerHTML='<div class="jcard" role="dialog" aria-modal="true" style="--t:'+tint+'">'+html+'</div>';el.appendChild(d);card={el:d,done:done};d.addEventListener("click",function(e){if(e.target===d)shut()});return d}
  function read(h,at,act){note(el,{text:say(h.t),who:h.by==="pt"?A.pt():A.me(),tint:TINT[h.c],key:h,at:at,act:act,done:function(){draw()}});draw()}
  function ask(cb,no){var ok=false,d=sheetCard('<form><i class="jci" style="'+spr("white",0)+'"></i><input class="input" maxlength="80" placeholder="Thank you for\u2026" aria-label="Thank you for" autocomplete="off"><button class="btn">Drop it in</button></form>',function(){if(!ok)no()},TINT.white),f=d.querySelector("form"),i=d.querySelector("input");i.focus();
    f.addEventListener("submit",function(e){e.preventDefault();var t=i.value.trim();if(!t){i.focus();return}ok=true;shut();cb(t)})}

  /* ---------- dragging ---------- */
  var drag=null;
  function seen(v){try{if(v)localStorage.setItem("humdum-jar-seen","1");return localStorage.getItem("humdum-jar-seen")}catch(e){return 1}}
  function centre(b){var r=b.querySelector("i").getBoundingClientRect(),o=el.getBoundingClientRect();return [r.left+r.width/2-o.left,r.top+r.height/2-o.top]}
  function inJar(x,y){var a=scr(190,600),b=scr(770,1390);return x>a[0]&&x<b[0]&&y>a[1]&&y<b[1]}
  function release(b,from,i){var c=b.getAttribute("data-c"),home=centre(b);function back(){arc(i,[from[0],from[1]],home,280,0,1,1,function(){i.remove();b.classList.remove("out");busy=false})}
    function undo(m){from=m;back()}
    busy=true;seen(1);tray.classList.remove("hint");
    if(c==="white"){var m=mouth();arc(i,from,m,260,0,1,1,function(){from=m;ask(function(t){b.classList.remove("out");give(c,t,i,m,undo)},back)});return}
    later(function(){b.classList.remove("out")},380);give(c,b.querySelector("b").textContent,i,from,undo)}
  tray.addEventListener("pointerdown",function(e){var b=e.target.closest(".jh");if(!b||busy||drag||card||e.button>0)return;var o=el.getBoundingClientRect(),c=centre(b);drag={b:b,id:e.pointerId,x0:e.clientX,y0:e.clientY,ox:o.left,oy:o.top,c:c,p:c,i:null,moved:false};try{b.setPointerCapture(e.pointerId)}catch(x){}});
  tray.addEventListener("pointermove",function(e){if(!drag||e.pointerId!==drag.id)return;var dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;if(!drag.moved&&Math.hypot(dx,dy)<7)return;
    if(!drag.moved){drag.moved=true;drag.i=ghost(drag.b.getAttribute("data-c"));drag.i.classList.add("held");drag.b.classList.add("out")}
    drag.p=[drag.c[0]+dx,drag.c[1]+dy-(e.pointerType==="touch"?24:0)];put(drag.i,drag.p[0],drag.p[1],1.12,Math.max(-.35,Math.min(.35,dx*.003)));sc.classList.toggle("near",inJar(drag.p[0],drag.p[1]))});
  function up(e){if(!drag||e.pointerId!==drag.id)return;var d=drag;drag=null;sc.classList.remove("near");if(!d.moved)return;d.i.classList.remove("held");d.b.__m=Date.now();
    if(e.type==="pointerup"&&inJar(d.p[0],d.p[1]))release(d.b,d.p,d.i);else arc(d.i,d.p,d.c,280,0,1.12,1,function(){d.i.remove();d.b.classList.remove("out")})}
  tray.addEventListener("pointerup",up);tray.addEventListener("pointercancel",up);
  /* a tap or Enter also sends the heart in, for anyone who can't drag */
  tray.addEventListener("click",function(e){var b=e.target.closest(".jh");if(!b||busy||card||drag||Date.now()-(b.__m||0)<400)return;var i=ghost(b.getAttribute("data-c")),c=centre(b);put(i,c[0],c[1],1);b.classList.add("out");release(b,c,i)});
  /* tap a heart in the jar to read it again; a sealed one only wriggles */
  tap.addEventListener("click",function(e){if(busy||card||spill)return;var o=el.getBoundingClientRect(),x=(e.clientX-o.left-ox)/s,y=(e.clientY-o.top-oy)/s,hit=B.slice().sort(function(a,b){return a.h.z-b.h.z}).filter(function(b){return Math.hypot(b.x-x,b.y-b.h.z*26-y)<R*1.1})[0];
    var sealed=hit&&hit.h.by==="pt"&&!hit.h.open;
    if(hit&&!sealed&&e.detail){if(!justShut(hit.h))read(hit.h,function(){var q=scr(hit.x,hit.y-hit.h.z*26);return [q[0],q[1],R*s*1.1]});return}
    B.forEach(function(b){b.py+=2+Math.random()*4;b.px+=(Math.random()-.5)*5});wake();
    if(sealed&&e.detail){hit.w+=.12;hit.py+=9;A.toast("Drop one in to open it.")}});

  /* ---------- a full jar ---------- */
  function finale(){busy=true;el.classList.add("full");
    later(function(){el.classList.add("lidon")},500);later(function(){sc.classList.add("shake");B.forEach(function(b){b.py+=8});wake()},1500);later(pop,calm?1600:2500)}
  function pop(){sc.classList.remove("shake");el.classList.remove("lidon");el.classList.add("popped");var vw=el.clientWidth,vh=el.clientHeight,cw=Math.min(vw,480),x0=(vw-cw)/2,top=scr(0,MOUTH)[1]+20,bot=vh-150,list=B.map(function(b){return b.h}),m=mouth(),cnt={};B=[];draw();spill=[];
    list.forEach(function(h){cnt[h.c]=(cnt[h.c]||0)+1});save();
    var best=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]})[0];ttl.textContent="Mostly for "+KINDS.filter(function(k){return k[0]===best})[0][2];
    var rows=Math.ceil(list.length/4),rh=(bot-top)/rows;
    list.forEach(function(h,n){var r=Math.floor(n/4),c=n%4,b=document.createElement("button");b.className="jghost jout";b.style.cssText=spr(h.c,h.k===2?0:h.k);b.setAttribute("aria-label",say(h.t)+", "+(h.by==="pt"?A.pt():A.me()));fly.appendChild(b);put(b,m[0],m[1],.6);
      var t=[x0+cw*(.14+.24*c)+(r%2?6:-6),top+rh*(r+.5)+((n*37)%11-5)];spill.push(b);later(function(){arc(b,m,t,720,90,.6,1.1,null,0,((n*53)%9-4)*.09)},n*45);
      b.addEventListener("click",function(){if(justShut(h))return;read(h,function(){var q=b.getBoundingClientRect(),o=el.getBoundingClientRect();return [q.left+q.width/2-o.left,q.top+q.height/2-o.top,q.width*.42]},D.kept?null:function(){R0.ask("jar",D.id,"keep",{id:h.id}).then(function(){D.kept=1;A.pin(say(h.t),h.by==="pt"?A.pt():"");A.toast("Pinned to Us.");b.classList.add("kept")},A.why)})})});
    var nb=document.createElement("button");nb.className="btn jnew";nb.textContent="Start a new jar";el.appendChild(nb);nb.addEventListener("click",function(){if(nb.disabled)return;nb.disabled=true;R0.ask("jar",D.id,"next").then(function(){nb.remove();fresh()},function(e){nb.disabled=false;A.why(e)})})}
  function fresh(){shut();hush();ttl.textContent="";spill.forEach(function(b,n){var r=b.getBoundingClientRect(),o=el.getBoundingClientRect(),p=[r.left+r.width/2-o.left,r.top+r.height/2-o.top];later(function(){arc(b,p,[p[0]+((n%5)-2)*20,-80],760,0,1.1,.9,function(){b.remove()})},n*25)});
    spill=null;news=false;pull();save();later(function(){el.classList.remove("full","popped");fit();fill();label();draw();if(D.full)finale();else busy=false},1100)}

  fit();fill();label();draw();if(!seen())tray.classList.add("hint");if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(!dead)fit()});
  if(D.full)finale();
  addEventListener("resize",fit);
  mount.back=function(){return shut()};
  A.onClose(function(){dead=true;hush();cancelAnimationFrame(raf);timers.forEach(clearTimeout);removeEventListener("resize",fit);if(B.length)keep();mount.back=null});
}
/* paints the same hearts into the jar that stands on Our Balcony: (x0,y0) is the middle of the jar's floor */
function paint(g,x0,y0,k,sheet){pull();var c=sheet.naturalWidth/7,w=HW*1.17*k;
  D.h.map(function(h,i){return {h:h,x:h.x==null?CX+((i*97)%7-3)*50:h.x,y:h.y==null?FLOOR-R-Math.floor(i/4)*80:h.y}}).sort(function(a,b){return b.h.z-a.h.z}).forEach(function(o){var h=o.h;
    g.save();g.translate(x0+(o.x-CX)*k,y0-(FLOOR-o.y)*k*.88+(.5-h.z)*70*k);g.rotate(h.a||0);if(h.by==="pt"&&!h.open){g.shadowColor="#FFF6C4";g.shadowBlur=5}else{g.shadowColor="rgba(60,20,20,.4)";g.shadowBlur=4;g.shadowOffsetY=2}
    g.drawImage(sheet,COL[h.c]*c,h.k*c,c,c,-w/2,-w/2,w,w);g.restore()})}
window.HumNote={open:note,hush:hush,justShut:justShut,ms:noteMs,on:function(k){return !!bub&&(k==null||bub.key===k)}};
window.HumJar={mount:mount,paint:paint,back:function(){return mount.back?mount.back():false}};
window.Humdum.registerGame({title:"Thank-you Jar",app:"jar",cat:"spark",tint:"tl",back:function(){return HumJar.back()},mount:mount,get icon(){
  pull();var n=D.h.filter(function(h){return h.by==="pt"&&!h.open}).length;return D.full?'<span class="gbs"><i class="t">Full</i></span>':n?'<span class="gbs"><i class="t">'+n+' sealed</i></span>':""}});
})();
