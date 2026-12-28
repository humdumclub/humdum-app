/* Compliments: plant one in the pot, watch it grow and bloom.
   Plant one, open one: your partner's compliments wait as buds until you plant one of your own. At 12 the pot is in full bloom, every bud opens, you keep one, and a new pot starts.
   Positions are in the picture's own pixels (960 x 2200), the same frame as the Thank-you Jar. Pictures: pot/ (sheet = blooms, buds, seeds; one column per kind). */
(function(){
"use strict";
var R0=HumRoom.data,FULL=12,W=960,H=2200,CX=480,SOIL=1000,BASE=1391;
/* id, what the seed says, how it is summed up when the pot is full, bloom size */
var KINDS=[["rose","You look good","looking good",214],["sun","Proud of you","making each other proud",222],["hib","Love your laugh","that laugh",214],["mari","You're so clever","being clever",196],["blue","You calm me down","being the calm one",206],["aster","You're so kind","being kind",212],["champa","Something else","things in your own words",218]];
var COL={},SIZE={};KINDS.forEach(function(k,i){COL[k[0]]=i;SIZE[k[0]]=k[3]});
var TINT={rose:"#FFD3D8",sun:"#FFEDB3",hib:"#FFD6E6",mari:"#FFDFBF",blue:"#D5E1FF",aster:"#E4D8FF",champa:"#FBF4E2"};
/* where each flower's head sits, in the order the pot fills up; lean and foot follow from it */
var SPOT=[[470,700],[335,650],[612,640],[402,520],[548,505],[232,560],[728,560],[300,790],[655,790],[300,412],[655,402],[478,372]];
function esc(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]})}
/* ---------- the room's side ----------
   Each pot is a numbered record. A full one stays until both have opened it, so the first one this
   person hasn't finished with is the one on screen. A flower's place is its turn. */
var MEM={},D={id:null,f:[],full:0,kept:0};
function pull(id){
  var me=R0.me(),L=R0.list("pot").sort(function(a,b){return a.id-b.id}),r=id?R0.get("pot",String(id)):L.filter(function(x){return x.data.full&&!x.data.ack[me]})[0]||L.filter(function(x){return !x.data.full})[0];
  D=r?{id:r.id,full:r.data.full,kept:!!r.data.kept[me],f:r.data.h.map(function(x){
    var f=MEM[x.id]||(MEM[x.id]={id:x.id,r:Math.round(((parseInt(x.id.slice(0,6),16)||0)%31)-15)});
    f.c=COL.hasOwnProperty(x.c)?x.c:"champa";f.t=x.t||"";f.by=x.by===me?"me":"pt";f.open=f.by==="me"||x.open?1:0;return f})}:{id:null,f:[],full:0,kept:0};
  return D}
/* foot, length and lean of the flower in slot n */
function geo(n){var p=SPOT[n%FULL],dx=p[0]-CX,back=p[1]<560,bx=CX+dx*.52,by=SOIL+(back?-12:p[1]>760?14:2);return {bx:bx,by:by,len:Math.hypot(p[0]-bx,p[1]-by),a:Math.atan2(p[0]-bx,by-p[1]),z:back?1:p[1]<600?2:p[1]<760?3:4,v:n%3,flip:n%4>1}}
var GCOLS=7;
/* paints the same plants into the pot that stands on Our Balcony */
function paint(g,x0,y0,k,sheet,stems){pull();var c=sheet.naturalWidth/GCOLS,sw=stems.naturalWidth/3,sh=stems.naturalHeight;
  D.f.map(function(f,n){return {f:f,g:geo(n)}}).sort(function(a,b){return a.g.z-b.g.z}).forEach(function(o){var q=o.g,f=o.f,h=q.len*1.05*k,w=h*sw/sh,s=(f.open?SIZE[f.c]:168)*k;
    g.save();g.translate(x0+(q.bx-CX)*k,y0+(q.by-SOIL)*k*2);g.rotate(q.a);g.save();if(q.flip)g.scale(-1,1);g.drawImage(stems,q.v*sw,0,sw,sh,-w/2,-h*.988,w,h);g.restore();
    g.translate(0,-q.len*k);g.rotate(f.open?-q.a+f.r*Math.PI/180:0);g.drawImage(sheet,COL[f.c]*c,f.open?0:c,c,c,-s/2,f.open?-s/2:-s*.86,s,s);g.restore()})}

function mount(el,A){
  pull();
  var hr=new Date().getHours(),N=(hr>=19||hr<6)?"night":"day",calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  var og=el.closest(".og");og.classList.add("jr","pt",N);
  function spr(c,row){return "background-image:url(pot/sheet_"+N+".webp);background-position:"+(COL[c]/6*100)+"% "+(row*50)+"%"}
  el.innerHTML='<div class="jbk" style="background-image:url(pot/scene_'+N+'.webp)"></div><div class="jsc psc"><img class="jbg" src="pot/scene_'+N+'.webp" alt=""><i class="pglow"></i><div class="pbed"></div></div>'+
    '<div class="jttl" aria-live="polite"></div><div class="jtray">'+KINDS.map(function(k){return '<button class="jh" data-c="'+k[0]+'" aria-label="Plant for '+esc(A.pt())+': '+k[1]+'"><i style="'+spr(k[0],2)+'"></i><b>'+k[1]+'</b></button>'}).join("")+'</div><div class="jfly"></div>';
  var sc=el.querySelector(".jsc"),bed=el.querySelector(".pbed"),fly=el.querySelector(".jfly"),tray=el.querySelector(".jtray"),ttl=el.querySelector(".jttl");
  var P=[],s=1,fs=1,ox=0,oy=0,dead=false,busy=false,card=null,timers=[],drag=null,news=false;
  function seen(v){try{if(v)localStorage.setItem("humdum-pot-seen","1");return localStorage.getItem("humdum-pot-seen")}catch(e){return 1}}
  function later(f,ms){timers.push(setTimeout(function(){if(!dead)f()},ms))}
  function fit(){var vw=el.clientWidth,vh=el.clientHeight,bar=78,col=Math.min(vw,480);if(!vw)return;
    s=Math.max(col/W,vh/H);if(vw>560)s=Math.max(480/W,Math.min(s,.62));
    tray.style.width=col+"px";
    var th=tray.offsetHeight||200,base=vh-bar-th-10;oy=Math.min(0,base-BASE*s);if(H*s+oy<vh)oy=vh-H*s;ox=(vw-W*s)/2;
    sc.style.cssText="width:"+W*s+"px;height:"+H*s+"px;left:"+ox+"px;top:"+oy+"px;--u:"+s+"px";
    var gap=Math.max(6,(vh-bar-(oy+BASE*s)-th)/2);tray.style.top=Math.min(vh-bar-th,oy+BASE*s+gap)+"px";el.style.setProperty("--hs",158*s+"px");
    /* a short screen gets shorter plants, so the tallest ones stay below the title */
    fs=Math.max(.5,Math.min(1,(SOIL*s+oy-84)/(730*s)));bed.style.transform=fs<1?"scale("+fs+")":""}
  function scr(x,y){return [ox+x*s,oy+y*s]}

  /* ---------- a flower in the pot ---------- */
  function who(f){return f.by==="pt"?A.pt():A.me()}
  function tag(p){p.b.setAttribute("aria-label",p.f.open?p.f.t+", "+who(p.f):"A bud from "+A.pt()+". Plant one to open it")}
  function add(f,n,grow){var q=geo(n),d=document.createElement("div"),z=SIZE[f.c];d.className="pf"+(f.open?" open":"")+(f.by==="pt"?" theirs":"")+(grow?" grow":"");
    d.style.cssText="--x:"+q.bx+";--y:"+q.by+";--l:"+q.len+";--a:"+q.a+"rad;--r:"+(f.r*Math.PI/180-q.a)+"rad;--z:"+z+";z-index:"+q.z+";--d:"+(-(n*1.37)%5)+"s;--t:"+(4.4+(n*7%5)*.45)+"s";
    d.innerHTML='<div class="psw"><i class="pst" style="background-image:url(pot/stems_'+N+'.webp);background-position:'+q.v*50+'% 0'+(q.flip?";scale:-1 1":"")+'"></i><button class="phd"><i class="pbu" style="'+spr(f.c,1)+'"></i><i class="pbl" style="'+spr(f.c,0)+'"></i></button></div>';
    bed.appendChild(d);var p={f:f,n:n,q:q,d:d,b:d.querySelector(".phd")};P.push(p);tag(p);
    p.b.addEventListener("click",function(){if(busy||card||HumNote.justShut(f))return;if(!f.open){nudge(p);A.toast("Plant one to open it.");return}read(p,el.classList.contains("full")&&!D.kept?function(){R0.ask("pot",D.id,"keep",{id:f.id}).then(function(){D.kept=1;A.pin(f.t,f.by==="pt"?A.pt():"");A.toast("Pinned to Us.");d.classList.add("kept")},A.why)}:null)});
    return p}
  function nudge(p){p.d.classList.remove("wig");void p.d.offsetWidth;p.d.classList.add("wig")}
  function bloom(p){p.f.open=1;p.d.classList.add("pop","open");tag(p)}
  function puff(x,y){if(calm)return;for(var i=0;i<9;i++){var c=document.createElement("i"),a=-Math.PI*(.12+.76*i/8);c.className="pcr";c.style.cssText="--x:"+x+";--y:"+y+";--dx:"+Math.cos(a)*(46+i%3*26)+";--dy:"+Math.sin(a)*(38+i%4*17);bed.appendChild(c);(function(c){setTimeout(function(){c.remove()},700)})(c)}}

  function ghost(c){var i=document.createElement("i");i.className="jghost";i.style.cssText=spr(c,2);fly.appendChild(i);return i}
  function put(i,x,y,z,r){i.style.transform="translate("+x+"px,"+y+"px) translate(-50%,-50%) rotate("+(r||0)+"rad) scale("+(z||1)+")"}
  function arc(i,a,b,ms,lift,z0,z1,done,r1){if(calm)ms=1;var t0=performance.now();(function f(){if(dead)return;var p=Math.min(1,(performance.now()-t0)/ms),e=p*p*(3-2*p);put(i,a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e-lift*4*e*(1-e),z0+(z1-z0)*e,(r1||0)*e);if(p<1)requestAnimationFrame(f);else done&&done()})()}
  /* the seed goes into the soil, then the plant comes up */
  function sow(i,from,f,then){var n=D.f.indexOf(f),q=geo(n),b=scr(CX+(q.bx-CX)*fs,SOIL+(q.by-SOIL)*fs);
    arc(i,from,b,Math.max(260,Math.min(620,Math.hypot(from[0]-b[0],from[1]-b[1])*1.5)),from[1]>b[1]?110:20,1,.42,function(){i.remove();puff(q.bx,q.by);try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}
      var open=f.open;f.open=0;var p=add(f,n,true);f.open=open;if(open)later(function(){bloom(p)},calm?50:950);later(function(){p.d.classList.remove("grow");then()},calm?100:open?1750:1150)},2.6)}

  /* ---------- giving ---------- */
  /* the room answers first: it decides which slot the flower gets and which bud opens */
  function give(c,t,i,from,back){busy=true;
    R0.ask("pot","","give",{id:R0.id(),c:c,t:t}).then(function(v){if(dead)return;pull(v.n);var had={};P.forEach(function(p){had[p.f.id]=1});
      var fresh=D.f.filter(function(f){return !had[f.id]}),bud=D.f.filter(function(f){return f.id===v.opened})[0];if(bud)bud.open=0;/* it blooms in a moment */
      (function next(k,g,at){var f=fresh[k];if(!f){i.remove();openOne(v.opened);return}sow(g,at,f,function(){if(k+1<fresh.length)next(k+1,ghost(fresh[k+1].c),[el.clientWidth/2,-60]);else openOne(v.opened)})})(0,i,from)},
    function(e){if(dead)return;A.why(e);back(from)})}
  function openOne(id){var p=P.filter(function(x){return x.f.id===id})[0];if(!p){after();return}
    nudge(p);later(function(){bloom(p);later(function(){var full=D.full;read(p,null,full?HumNote.ms(p.f.t)*.7:HumNote.ms(p.f.t)+4000,full?after:null);if(!full)after()},calm?100:800)},calm?50:520)}
  function after(){if(D.full){finale();return}busy=false;arrive()}
  /* the partner planted something while this pot is open */
  function arrive(){
    if(!news||dead||el.classList.contains("full"))return;if(busy||card||drag||HumNote.on()){later(arrive,900);return}news=false;pull();
    var had={};P.forEach(function(p){had[p.f.id]=1});var fresh=D.f.filter(function(f){return !had[f.id]});if(!fresh.length){if(D.full)finale();return}
    busy=true;A.toast(A.pt()+(fresh.length>1?" planted "+fresh.length+".":" planted one."));
    (function next(k){if(k===fresh.length){after();return}sow(ghost(fresh[k].c),[el.clientWidth/2,-60],fresh[k],function(){next(k+1)})})(0)}
  A.onClose(R0.on("pot",function(r,old,mine){if(mine)return;news=true;arrive()}));

  /* ---------- cards (same look as the jar) ---------- */
  function shut(){if(!card)return false;var c=card;card=null;c.el.remove();c.done&&c.done();return true}
  function sheetCard(html,done,tint){var d=document.createElement("div");d.className="jcw";d.innerHTML='<div class="jcard" role="dialog" aria-modal="true" style="--t:'+tint+'">'+html+'</div>';el.appendChild(d);card={el:d,done:done};d.addEventListener("click",function(e){if(e.target===d)shut()});return d}
  /* the note floats beside its flower; the page stays open to touch */
  function read(p,act,ms,done){var f=p.f;p.d.classList.add("sel");HumNote.open(el,{text:f.t,who:who(f),tint:TINT[f.c],key:f,act:act,ms:ms,done:function(){p.d.classList.remove("sel");if(!dead&&done)done()},
    at:function(){var q=p.b.getBoundingClientRect(),o=el.getBoundingClientRect();return [q.left+q.width/2-o.left,q.top+q.height/2-o.top,q.width*.52]}})}
  function ask(cb,no){var ok=false,d=sheetCard('<form><i class="jci" style="'+spr("champa",0)+'"></i><input class="input" maxlength="80" placeholder="Say it your way" aria-label="Your own compliment" autocomplete="off"><button class="btn">Plant it</button></form>',function(){if(!ok)no()},TINT.champa),f=d.querySelector("form"),i=d.querySelector("input");i.focus();
    f.addEventListener("submit",function(e){e.preventDefault();var t=i.value.trim();if(!t){i.focus();return}ok=true;shut();cb(t)})}

  /* ---------- dragging a seed ---------- */
  function centre(b){var r=b.querySelector("i").getBoundingClientRect(),o=el.getBoundingClientRect();return [r.left+r.width/2-o.left,r.top+r.height/2-o.top]}
  function inPot(x,y){var a=scr(170,430),b=scr(790,1400);return x>a[0]&&x<b[0]&&y>a[1]&&y<b[1]}
  function release(b,from,i){var c=b.getAttribute("data-c"),home=centre(b);function back(){arc(i,from,home,280,0,1,1,function(){i.remove();b.classList.remove("out");busy=false})}
    function undo(m){from=m;back()}
    busy=true;seen(1);tray.classList.remove("hint");
    if(c==="champa"){var m=scr(CX,SOIL-150);arc(i,from,m,260,0,1,1,function(){from=m;ask(function(t){b.classList.remove("out");give(c,t,i,m,undo)},back)});return}
    later(function(){b.classList.remove("out")},380);give(c,b.querySelector("b").textContent,i,from,undo)}
  tray.addEventListener("pointerdown",function(e){var b=e.target.closest(".jh");if(!b||busy||drag||card||e.button>0)return;var c=centre(b);drag={b:b,id:e.pointerId,x0:e.clientX,y0:e.clientY,c:c,p:c,i:null,moved:false};try{b.setPointerCapture(e.pointerId)}catch(x){}});
  tray.addEventListener("pointermove",function(e){if(!drag||e.pointerId!==drag.id)return;var dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;if(!drag.moved&&Math.hypot(dx,dy)<7)return;
    if(!drag.moved){drag.moved=true;drag.i=ghost(drag.b.getAttribute("data-c"));drag.i.classList.add("held");drag.b.classList.add("out")}
    drag.p=[drag.c[0]+dx,drag.c[1]+dy-(e.pointerType==="touch"?24:0)];put(drag.i,drag.p[0],drag.p[1],1.12,Math.max(-.35,Math.min(.35,dx*.003)));sc.classList.toggle("near",inPot(drag.p[0],drag.p[1]))});
  function up(e){if(!drag||e.pointerId!==drag.id)return;var d=drag;drag=null;sc.classList.remove("near");if(!d.moved)return;d.i.classList.remove("held");d.b.__m=Date.now();
    if(e.type==="pointerup"&&inPot(d.p[0],d.p[1]))release(d.b,d.p,d.i);else arc(d.i,d.p,d.c,280,0,1.12,1,function(){d.i.remove();d.b.classList.remove("out")})}
  tray.addEventListener("pointerup",up);tray.addEventListener("pointercancel",up);
  /* a tap or Enter also plants it, for anyone who can't drag */
  tray.addEventListener("click",function(e){var b=e.target.closest(".jh");if(!b||busy||card||drag||Date.now()-(b.__m||0)<400)return;var i=ghost(b.getAttribute("data-c")),c=centre(b);put(i,c[0],c[1],1);b.classList.add("out");release(b,c,i)});

  /* ---------- full bloom ---------- */
  function finale(){busy=true;el.classList.add("full");
    var shutBuds=P.filter(function(p){return !p.f.open}),cnt={};shutBuds.forEach(function(p,n){later(function(){bloom(p)},500+n*260)});
    D.f.forEach(function(f){cnt[f.c]=(cnt[f.c]||0)+1});var best=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]})[0];
    later(function(){ttl.textContent="Mostly for "+KINDS[COL[best]][2];busy=false;if(!calm)for(var i=0;i<3;i++)butterfly(i);
      var nb=document.createElement("button");nb.className="btn jnew";nb.textContent="Start a new pot";el.appendChild(nb);nb.addEventListener("click",function(){if(card||nb.disabled)return;nb.disabled=true;HumNote.hush();R0.ask("pot",D.id,"next").then(function(){nb.remove();fresh()},function(e){nb.disabled=false;A.why(e)})})},900+shutBuds.length*260)}
  function butterfly(i){var b=document.createElement("div"),q=SPOT[[3,6,11][i]];b.className="pby";b.style.cssText="--x:"+q[0]+";--y:"+(q[1]-52)+";--fx:"+[-420,420,-160][i]+";--fy:"+[-160,-300,-420][i]+";--b:"+i*33.333+"%;animation-delay:"+i*.7+"s";b.innerHTML="<i></i><i></i>";bed.appendChild(b)}
  function fresh(){busy=true;ttl.textContent="";[].forEach.call(bed.querySelectorAll(".pby"),function(b){b.remove()});
    P.forEach(function(p,n){p.d.style.setProperty("--g",((n%5)-2)*50);p.d.style.animationDelay=n*45+"ms";p.d.classList.add("gone")});
    news=false;later(function(){P=[];bed.innerHTML="";el.classList.remove("full");fit();pull();D.f.forEach(function(f,n){add(f,n,false)});if(D.full)finale();else busy=false},1700)}

  fit();D.f.forEach(function(f,n){add(f,n,false)});if(!seen())tray.classList.add("hint");if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(!dead)fit()});
  if(D.full)finale();
  addEventListener("resize",fit);
  mount.back=function(){return shut()};
  A.onClose(function(){dead=true;HumNote.hush();timers.forEach(clearTimeout);removeEventListener("resize",fit);mount.back=null});
}
window.HumPot={mount:mount,paint:paint,back:function(){return mount.back?mount.back():false}};
window.Humdum.registerGame({title:"Compliments",app:"pot",cat:"spark",tint:"tp",back:function(){return HumPot.back()},mount:mount,get icon(){
  pull();var n=D.f.filter(function(f){return f.by==="pt"&&!f.open}).length;return D.full?'<span class="gbs"><i class="t">In bloom</i></span>':n?'<span class="gbs"><i class="t">'+n+(n>1?' buds':' bud')+'</i></span>':""}});
})();
