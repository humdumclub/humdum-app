/* Meet Halfway, a maze walked from opposite corners, and Piece of Us, a photo made into a puzzle.
   The room keeps both positions and checks every step; this file draws and animates. */
(function(){
"use strict";
var HD=window.Humdum,A=HD.api,D=HumRoom.data,esc=A.esc,RU=window.HumRules;
function pad(n){return (n<10?"0":"")+n}
function first(w){return w===D.me()?A.me():A.pt()}

/* ======================= Meet Halfway ======================= */
var STEPS=RU.STEPS,DX=[0,1,0,-1],DY=[-1,0,1,0],BIT=[1,2,4,8];
/* steps refill at midnight in India, like everything else that counts days */
function istDay(){return new Date(D.now()+198e5).toISOString().slice(0,10)}
function openCount(c,i){var n=0;for(var d=0;d<4;d++)if(c[i]&BIT[d])n++;return n}
/* walk from i in direction d, following corridors round corners, stopping at junctions and dead ends */
function corridor(c,w,i,d,limit){
  var path=[];if(!(c[i]&BIT[d]))return path;
  var cur=i,dir=d;
  while(path.length<limit){
    var nx=cur%w+DX[dir],ny=((cur/w)|0)+DY[dir],nxt=ny*w+nx;path.push(nxt);cur=nxt;
    if(openCount(c,cur)!==2)break;
    var back=(dir+2)%4,nd=-1;for(var k=0;k<4;k++)if(k!==back&&(c[cur]&BIT[k]))nd=k;dir=nd;
  }
  return path;
}

HD.registerGame({title:"Meet Halfway",app:"maze",cat:"play",tint:"tv",mount:function(el,A){
  var dead=false,G=null; /* G: the maze on screen */
  /* the oldest maze this person hasn't finished with */
  function current(){return D.list("maze").filter(function(r){return !(r.data.met&&r.data.ack[D.me()])}).sort(function(a,b){return a.id-b.id})[0]}
  A.onClose(function(){dead=true;if(G)G.stop();A.clearSheets()});
  A.onClose(D.on("maze",function(r){if(dead)return;var c=current();if(!c)return;if(!G||G.id!==c.id)open(c);else if(!r||r.id===c.id)G.update(c)}));
  function open(r){if(G)G.stop();G=play(r)}
  var c=current();if(c)open(c);else{el.innerHTML='<div class="mz"></div>';D.ask("maze","0","walk",{start:1}).catch(function(e){A.why(e);if(!dead)A.close()})}

  function play(rec){
  var M=rec.data,W=M.w,H=M.h,C=RU.genMaze(W,H,M.seed),anim=null,raf=0,cam=null,off=false,mine=D.me(),pt=D.pt(),sets={},won=false,wait=false;
  function take(m){M=m;sets={me:RU.unpackCells(M.pl[mine].seen),pt:RU.unpackCells(M.pl[pt].seen)}}take(M);
  el.innerHTML='<div class="mz"><div class="mz-bar"><span class="mz-oil"><i id="mzoil"></i></span><span id="mzst"></span></div>'+
    '<div class="mz-view" id="mzv"><canvas id="mzc"></canvas><div class="mz-cmp" id="mzcmp" aria-hidden="true"></div></div>'+
    '<div class="mz-ctl"><button class="btn sm ghost" data-mz="map" id="mzmap">Map</button>'+
    '<div class="mz-pad"><button data-mz="0" aria-label="Up">&#9650;</button><button data-mz="3" aria-label="Left">&#9664;</button><button data-mz="2" aria-label="Down">&#9660;</button><button data-mz="1" aria-label="Right">&#9654;</button></div><span class="mz-sp"></span></div></div>';
  var cv=el.querySelector("#mzc"),ctx=cv.getContext("2d"),view=el.querySelector("#mzv");
  function me(){return M.pl[mine]}function them(){return M.pl[pt]}
  function left(){var p=me();return Math.max(0,STEPS-(p.day===istDay()?p.used:0))}
  function revealed(){var s=new Set();sets.me.forEach(function(i){var x=i%W,y=(i/W)|0;for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){var nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<W&&ny<H)s.add(ny*W+nx)}});return s}
  function status(){var l=left();el.querySelector("#mzoil").style.width=(l/STEPS*100)+"%";el.querySelector("#mzst").textContent=M.met?"You met":l?l+" steps of light left today":"Lantern\u2019s out until tomorrow"}
  function size(){var r=view.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);cv.style.width=r.width+"px";cv.style.height=r.height+"px";draw()}
  function col(){var dark=document.documentElement.getAttribute("data-mode")==="dusk";
    return dark?{fog:"#262C52",floor:"#3A4378",wall:"#C9D1FF",me:"#7DCBF2",pt:"#F2A9C8",ink:"#232C58"}:{fog:"#DCE0F2",floor:"#F8F9FE",wall:"#4B568F",me:"#3FA3DB",pt:"#DB6E9C",ink:"#fff"}}
  function draw(){
    if(off)return;var dpr=cv.width/(parseFloat(cv.style.width)||1),Wp=cv.width,Hp=cv.height,k=col(),mapMode=el.querySelector(".mz").classList.contains("map");
    var cs=mapMode?Math.min(Wp/(W+1),Hp/(H+1)):30*dpr;
    var pos=anim?anim.at:{x:me().pos%W,y:(me().pos/W)|0};
    if(!cam||mapMode)cam={x:pos.x,y:pos.y};else{cam.x+=(pos.x-cam.x)*.18;cam.y+=(pos.y-cam.y)*.18}
    var ox=mapMode?(Wp-W*cs)/2:Wp/2-(cam.x+.5)*cs,oy=mapMode?(Hp-H*cs)/2:Hp/2-(cam.y+.5)*cs;
    ctx.fillStyle=k.fog;ctx.fillRect(0,0,Wp,Hp);
    var rv=revealed(),x0=Math.max(0,Math.floor(-ox/cs)-1),x1=Math.min(W-1,Math.ceil((Wp-ox)/cs)),y0=Math.max(0,Math.floor(-oy/cs)-1),y1=Math.min(H-1,Math.ceil((Hp-oy)/cs));
    ctx.fillStyle=k.floor;
    for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){var i=y*W+x;if(rv.has(i))ctx.fillRect(ox+x*cs-.5,oy+y*cs-.5,cs+1,cs+1)}
    /* trails: dots joined where both cells were walked */
    ["pt","me"].forEach(function(who){var s=sets[who],clr=k[who];ctx.strokeStyle=clr;ctx.fillStyle=clr;ctx.lineWidth=Math.max(1.5,cs*.14);ctx.lineCap="round";ctx.globalAlpha=.55;
      for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){var i=y*W+x;if(!s.has(i)||!rv.has(i))continue;var cx=ox+(x+.5)*cs,cy=oy+(y+.5)*cs;
        if((C[i]&2)&&s.has(i+1)&&rv.has(i+1)){ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+cs,cy);ctx.stroke()}
        if((C[i]&4)&&s.has(i+W)&&rv.has(i+W)){ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx,cy+cs);ctx.stroke()}
        ctx.beginPath();ctx.arc(cx,cy,Math.max(1,cs*.09),0,7);ctx.fill()}
      ctx.globalAlpha=1});
    ctx.strokeStyle=k.wall;ctx.lineWidth=Math.max(1,cs*.11);ctx.lineCap="square";ctx.beginPath();
    for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){var i=y*W+x;if(!rv.has(i))continue;var px=ox+x*cs,py=oy+y*cs;
      if(!(C[i]&1)){ctx.moveTo(px,py);ctx.lineTo(px+cs,py)}if(!(C[i]&8)){ctx.moveTo(px,py);ctx.lineTo(px,py+cs)}
      if(!(C[i]&2)){ctx.moveTo(px+cs,py);ctx.lineTo(px+cs,py+cs)}if(!(C[i]&4)){ctx.moveTo(px,py+cs);ctx.lineTo(px+cs,py+cs)}}
    ctx.stroke();
    /* pawns */
    function pawn(who,p,label){var cx=ox+(p.x+.5)*cs,cy=oy+(p.y+.5)*cs,r=Math.max(3,cs*.36);ctx.fillStyle=k[who];ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill();ctx.lineWidth=Math.max(1,cs*.08);ctx.strokeStyle="#fff";ctx.stroke();
      if(cs>16){ctx.fillStyle="#fff";ctx.font="700 "+Math.round(r*1.05)+"px Hanken Grotesk,sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(label,cx,cy+.5)}}
    var tp=them().pos;if(rv.has(tp)||M.met)pawn("pt",{x:tp%W,y:(tp/W)|0},A.pt().charAt(0));
    pawn("me",pos,A.me().charAt(0));
    /* compass toward the partner */
    var cmp=el.querySelector("#mzcmp"),dx=(tp%W)-pos.x,dy=((tp/W)|0)-pos.y;
    if(mapMode||M.met||rv.has(tp))cmp.style.opacity=0;else{cmp.style.opacity=1;cmp.style.transform="rotate("+(Math.atan2(dy,dx)*180/Math.PI+90)+"deg)";cmp.title=A.pt()+" is this way"}
  }

  function loop(){draw();if(!off&&(anim||(cam&&(Math.abs(cam.x-(me().pos%W))>.01||Math.abs(cam.y-((me().pos/W)|0))>.01))))raf=requestAnimationFrame(loop);else raf=0}
  function kick(){if(!raf)raf=requestAnimationFrame(loop)}
  function move(d){
    if(anim||wait||M.met)return;var p=me(),l=left();
    if(l<=0){A.toast("Your lantern is out until tomorrow.");return}
    var path=corridor(C,W,p.pos,d,l);if(!path.length){view.classList.remove("bump");void view.offsetWidth;view.classList.add("bump");return}
    var cut=path.findIndex(function(i){return sets.pt.has(i)});if(cut>-1)path=path.slice(0,cut+1);
    /* walk while the room checks; it has the last word */
    var from={x:p.pos%W,y:(p.pos/W)|0},pts=[from].concat(path.map(function(i){return {x:i%W,y:(i/W)|0}})),t0=performance.now(),speed=Math.max(6,path.length/2.2),walked=false,said=false;
    wait=true;anim={at:from};
    D.ask("maze",rec.id,"walk",{path:path}).then(function(){said=true;end()},function(e){said=true;if(e.message==="dark")A.toast("Your lantern is out until tomorrow.");else if(e.message!=="met")A.why(e);end()});
    function end(){if(!said||!walked||off)return;wait=false;anim=null;var r=D.get("maze",rec.id);if(r)take(r.data);status();draw();kick();if(M.met)celebrate()}
    (function step(now){if(off)return;var f=Math.max(0,(now-t0)/1000*speed),seg=Math.min(pts.length-1,Math.floor(f)),fr=Math.min(1,f-seg);
      if(seg>=pts.length-1){anim={at:pts[pts.length-1]};walked=true;end();return}
      var a=pts[seg],b=pts[seg+1];anim.at={x:a.x+(b.x-a.x)*fr,y:a.y+(b.y-a.y)*fr};if(seg>0)sets.me.add(path[seg-1]);
      requestAnimationFrame(step)})(t0);
    kick()}
  function celebrate(){
    if(won)return;won=true;
    var sh=A.sheet('<div class="mz-win"><div class="mz-burst" aria-hidden="true"></div><b>You met halfway</b><p>'+esc(A.me())+' walked '+me().walked+' steps. '+esc(A.pt())+' walked '+them().walked+'.</p><button class="btn" data-x="next">Next maze, a little longer</button></div>');
    sh.addEventListener("click",function(e){if(!e.target.closest('[data-x="next"]'))return;D.ask("maze",rec.id,"ack").then(function(){sh.remove();var c=current();if(c&&!dead)open(c)},A.why)})}
  el.onclick=function(e){
    var b=e.target.closest("[data-mz]");if(!b)return;var v=b.getAttribute("data-mz");
    if(v==="map"){var m=el.querySelector(".mz");m.classList.toggle("map");b.textContent=m.classList.contains("map")?"Close map":"Map";cam=null;draw();return}
    if(M.met){won=false;celebrate();return}
    move(+v)};
  var sw=null;
  view.addEventListener("pointerdown",function(e){sw={x:e.clientX,y:e.clientY}});
  view.addEventListener("pointerup",function(e){if(!sw)return;var dx=e.clientX-sw.x,dy=e.clientY-sw.y;sw=null;if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;move(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0))});
  view.style.touchAction="none";
  function key(e){var m={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3}[e.key];if(m!=null){e.preventDefault();move(m)}}
  document.addEventListener("keydown",key);
  var ro=new ResizeObserver(size);ro.observe(view);
  status();size();if(M.met)celebrate();
  return {id:rec.id,
    update:function(r){rec=r;if(anim||wait)return;take(r.data);status();draw();if(M.met)celebrate()},
    stop:function(){off=true;cancelAnimationFrame(raf);document.removeEventListener("keydown",key);ro.disconnect();el.onclick=null}};
  }
}});

/* ======================= Piece of Us ======================= */
/* how far along a puzzle is stays on this phone */
var JK="humdum-jig-";
function prog(id){try{return JSON.parse(localStorage.getItem(JK+id))}catch(e){return null}}
function setProg(id,v){try{v?localStorage.setItem(JK+id,JSON.stringify(v)):localStorage.removeItem(JK+id)}catch(e){}}
function shuffled(n){var a=[],i;for(i=0;i<n;i++)a.push(i);do{for(i=n-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}}while(a.some(function(v,k){return v===k}));return a}
function fmtT(s){s=Math.round(s);return Math.floor(s/60)+":"+pad(s%60)}
function pic(r){return "/api/media/"+r.media}
HD.registerGame({title:"Piece of Us",app:"jig",cat:"play",tint:"tl",
 get icon(){var n=D.list("jig").filter(function(r){return r.by!==D.me()&&!r.data.solved}).length;return n?'<span class="gbs"><i class="t">'+n+" to solve</i></span>":""},
 back:function(){return this.up?this.up():false},
 mount:function(el,A){
  var timer=0,self=this,at="home",stopPlay=null;
  A.onClose(function(){clearInterval(timer);if(stopPlay)stopPlay();self.up=null;A.clearSheets()});
  A.onClose(D.on("jig",function(){if(at==="home")home()}));
  self.up=function(){if(at==="home")return false;home();return true};
  function leave(){clearInterval(timer);if(stopPlay){stopPlay();stopPlay=null}}
  function home(){
    leave();at="home";
    var all=D.list("jig"),forMe=all.filter(function(r){return r.by!==D.me()}).sort(function(a,b){return !!a.data.solved-!!b.data.solved||b.at-a.at}),mine=all.filter(function(r){return r.by===D.me()}).reverse();
    function row(r,inn){var p=r.data,n=p.cols*p.rows,st=p.solved?"Solved in "+fmtT(p.solved.t)+" \u00b7 "+p.solved.moves+" swaps":inn?(prog(r.id)?"In progress":""):"Waiting for "+esc(A.pt()),hide=inn&&!p.solved;
      return '<button class="jg-row" data-jg="'+(hide?"play":"peek")+'" data-v="'+r.id+'"><span class="jg-th'+(hide?" hid":"")+'" style="background-image:url('+pic(r)+')"></span><span class="jg-tx"><b>'+n+' pieces</b>'+(st?'<span>'+st+'</span>':'')+'</span>'+(hide?'<span class="btn sm">'+(prog(r.id)?"Continue":"Play")+'</span>':'')+'</button>'}
    el.innerHTML='<div class="jg"><button class="btn jg-make" data-jg="make">+ Make a puzzle for '+esc(A.pt())+'</button>'+
      (forMe.length?'<div class="jg-h">For you</div>'+forMe.map(function(r){return row(r,true)}).join(""):'')+
      (mine.length?'<div class="jg-h">You sent</div>'+mine.map(function(r){return row(r,false)}).join(""):'')+'</div>'}
  function make(){
    leave();at="make";var src=null,n=9,busy=false;
    el.innerHTML='<div class="jg"><label class="jg-pick"><span id="jgv">+ Choose a photo</span><input type="file" accept="image/*" id="jgf" hidden></label>'+
      '<div class="jg-h">Pieces</div><div class="chipsel" id="jgn">'+[9,16,25].map(function(k){return '<button data-jgn="'+k+'" aria-pressed="'+(k===9)+'">'+k+'</button>'}).join("")+'</div>'+
      '<input class="input" id="jgnote" maxlength="80" placeholder="A line they read when it\u2019s done" aria-label="A line for the end">'+
      '<div class="axact"><button class="btn" data-jg="send" disabled id="jgsend">Send to '+esc(A.pt())+'</button></div></div>';
    function grid(){if(!src)return;var g=Math.sqrt(n);el.querySelector("#jgv").innerHTML='<span class="jg-prev" style="aspect-ratio:1;grid-template-columns:repeat('+g+',1fr);background-image:url('+src.url+')">'+new Array(n+1).join("<i></i>")+'</span>'}
    el.querySelector("#jgf").addEventListener("change",function(e){var f=e.target.files[0];e.target.value="";if(!f)return;HumPhoto.shrink(f,1080,1).then(function(s){src={blob:s.blob,url:URL.createObjectURL(s.blob)};el.querySelector("#jgsend").disabled=false;grid()},function(){A.toast("That photo couldn\u2019t be read. Try a JPG or PNG.")})});
    el.querySelector("#jgn").addEventListener("click",function(e){var b=e.target.closest("[data-jgn]");if(!b)return;n=+b.getAttribute("data-jgn");el.querySelectorAll("[data-jgn]").forEach(function(x){x.setAttribute("aria-pressed",x===b)});grid()});
    make.send=function(){if(!src||busy)return;busy=true;var b=el.querySelector("#jgsend"),g=Math.sqrt(n),note=el.querySelector("#jgnote").value.trim();b.textContent="Sending\u2026";
      HumPhoto.send(src.blob).then(function(id){D.put("jig",D.id(),{cols:g,rows:g,note:note},id);A.toast("Sent to "+A.pt()+".");if(at==="make")home()},function(e){busy=false;b.textContent="Send to "+A.pt();A.toast(e.message)})}}
  function play(r){
    leave();at="play";
    var d=r.data,n=d.cols*d.rows,p=prog(r.id)||{order:shuffled(n),moves:0,el:0};p.cols=d.cols;p.rows=d.rows;
    function keep(){setProg(r.id,{order:p.order,moves:p.moves,el:p.el})}keep();
    var sel=-1,t0=Date.now()-p.el*1000;stopPlay=function(){tick();keep()};
    el.innerHTML='<div class="jg play"><div class="jg-stat"><span id="jgt">0:00</span><span id="jgm"></span></div>'+
      '<div class="jg-boardw"><div class="jg-board" id="jgb" style="aspect-ratio:'+p.cols+'/'+p.rows+';grid-template-columns:repeat('+p.cols+',1fr)"></div><div class="jg-peek" id="jgpk" style="background-image:url('+pic(r)+')"></div></div>'+
      '<div class="jg-foot"><button class="btn sm ghost" id="jgpeek">Hold to peek</button></div></div>';
    var bd=el.querySelector("#jgb"),bw=el.querySelector(".jg-boardw");
    function fit(){var b=el.getBoundingClientRect(),maxH=Math.max(220,innerHeight-260),w=Math.min(b.width,maxH*p.cols/p.rows);bw.style.width=w+"px"}
    fit();
    function paint(){bd.innerHTML=p.order.map(function(pc,slot){var c=pc%p.cols,rw=Math.floor(pc/p.cols);
      return '<button class="jg-pc'+(pc===slot?" ok":"")+(slot===sel?" sel":"")+'" data-s="'+slot+'" '+(pc===slot?'aria-disabled="true" ':'')+'aria-label="Piece in slot '+(slot+1)+(pc===slot?', locked in place':'')+'" style="background-image:url('+pic(r)+');background-size:'+(p.cols*100)+'% '+(p.rows*100)+'%;background-position:'+(p.cols>1?c/(p.cols-1)*100:0)+'% '+(p.rows>1?rw/(p.rows-1)*100:0)+'%"></button>'}).join("");
      el.querySelector("#jgm").textContent=p.moves+" swaps · "+p.order.filter(function(v,k){return v===k}).length+"/"+n+" in place"}
    function tick(){p.el=(Date.now()-t0)/1000;el.querySelector("#jgt").textContent=fmtT(p.el)}
    paint();tick();clearInterval(timer);timer=setInterval(tick,1000);
    function locked(i){return p.order[i]===i}
    function nudge(i){var el=bd.querySelector('[data-s="'+i+'"]');if(!el)return;el.classList.remove("nope");void el.offsetWidth;el.classList.add("nope")}
    function swap(a,b){var t=p.order[a];p.order[a]=p.order[b];p.order[b]=t;p.moves++;sel=-1;paint();keep();
      if(p.order.every(function(v,k){return v===k}))done()}
    var down=null;
    bd.addEventListener("pointerdown",function(e){var b=e.target.closest(".jg-pc");if(!b)return;down=+b.getAttribute("data-s");try{bd.setPointerCapture(e.pointerId)}catch(_){} });
    bd.addEventListener("pointerup",function(e){if(down==null)return;var t=document.elementFromPoint(e.clientX,e.clientY),b=t&&t.closest&&t.closest(".jg-pc"),s=b?+b.getAttribute("data-s"):-1,d=down;down=null;
      if(locked(d)||(s>-1&&locked(s))){nudge(locked(d)?d:s);return}
      if(s>-1&&s!==d){swap(d,s);return}
      if(s===d){if(sel===-1){sel=d;paint()}else if(sel===d){sel=-1;paint()}else swap(sel,d)}});
    bd.style.touchAction="none";
    var pk=el.querySelector("#jgpk"),pb=el.querySelector("#jgpeek");
    function on(){pk.classList.add("on")}function off(){pk.classList.remove("on")}
    pb.addEventListener("pointerdown",on);pb.addEventListener("pointerup",off);pb.addEventListener("pointerleave",off);
    if(p.order.every(function(v,k){return v===k}))done();
    function done(){
      tick();clearInterval(timer);stopPlay=null;keep();pk.classList.add("on","won");var t=Math.max(1,p.el),first=!d.solved;
      (first?D.ask("jig",r.id,"solve",{t:t,moves:p.moves}):Promise.resolve()).then(function(){setProg(r.id,null);end()},function(e){A.why(e);home()}); /* solved but not told: opening it again sends the result */
      function end(){if(at!=="play")return;var note=(D.get("jig",r.id)||r).data.note;
        var sh=A.sheet('<div class="jg-win"><b>All in one piece</b>'+(note?'<p class="jg-note">'+esc(note)+'</p>':'')+'<p class="jg-res">'+fmtT(t)+' \u00b7 '+p.moves+' swaps</p><div class="axact"><button class="btn sm ghost" data-x="home">Back</button><button class="btn" data-x="back">Send one back</button></div></div>');
        sh.addEventListener("click",function(e){var b=e.target.closest("[data-x]");if(!b)return;sh.remove();if(b.getAttribute("data-x")==="back")make();else home()})}
    }
  }

  function peek(r){var p=r.data,mine=r.by===D.me(),sh=A.sheet('<div class="axs-hd"><b>'+(mine?"For "+esc(A.pt()):"From "+esc(A.pt()))+'</b></div><img class="jg-full" src="'+pic(r)+'" alt="">'+(p.note?'<p class="jg-note">'+esc(p.note)+'</p>':'')+(p.solved?'<p class="jg-res">Solved in '+fmtT(p.solved.t)+' \u00b7 '+p.solved.moves+' swaps</p>':'')+'<div class="axact">'+(mine?'<button class="btn sm ghost axdel" data-x="del">'+(p.solved?"Delete":"Take it back")+'</button>':'<button class="btn sm ghost" data-x="again">Play again</button>')+'</div>');
    sh.addEventListener("click",function(e){var b=e.target.closest("[data-x]");if(!b)return;sh.remove();if(b.getAttribute("data-x")==="del")D.del("jig",r.id);else play(r)})}
  el.addEventListener("click",function(e){
    var b=e.target.closest("[data-jg]");if(!b)return;var a=b.getAttribute("data-jg"),r=D.get("jig",b.getAttribute("data-v"));
    if(a==="make")make();else if(a==="home")home();else if(a==="send")make.send();else if(r)(a==="play"?play:peek)(r)});
  home();
}});
})();
