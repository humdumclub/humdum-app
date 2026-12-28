/* Humdum: Open When. One seals a letter (line, note, link, photo, all optional) that the other can open from a chosen time.
   The room holds the words until then: this phone gets only the envelope, and the room's clock decides. */
(function(){
"use strict";
var HD=window.Humdum,A=HD&&HD.api;if(!A)return;
var R0=HumRoom.data,D=864e5;
var COL={sky:"#A9CFF2",peri:"#B4BEF2",lilac:"#CDB8F2",rose:"#F2AFCB",aqua:"#A6DDEB",butter:"#F4D795"};
/* Rendered art lives in openwhen/. Each envelope colour is four layers (back, front, flap, flapin) plus two small list pictures. */
var ART="openwhen/";
function env(c){return COL[c]?c:"peri"}
function bg(n){return "background-image:url("+ART+n+".webp)"}
var IDEAS=["you miss me","you need a laugh","you can't sleep","you've had a rough day","we've had a fight","it rains for the first time","it's our anniversary","you're proud of yourself"];
var SV={
 env:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
 lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
 tick:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
 x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 heart:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
 pic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="2"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-9 8"/></svg>',
 link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>'
};


function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function nm(k){return k==="pt"?A.pt():A.me()}
function now(){return R0.now()}
function fmt(t){return new Date(t).toLocaleString("en-IN",{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}
function left(ms,long){if(ms<=0)return "now";var s=Math.floor(ms/1e3),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),x=s%60;
 if(long)return (d?d+"d ":"")+(d||h?h+"h ":"")+m+"m "+String(x).padStart(2,"0")+"s";return d?d+"d "+h+"h":h?h+"h "+m+"m":m+"m "+String(x).padStart(2,"0")+"s"}
function fd(t){return new Date(t).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}
function status(l){return l.openedAt?"opened":now()>=l.unlockAt?"ready":"locked"}
function safeUrl(u){try{var x=new URL(u);return /^https?:$/.test(x.protocol)?x:null}catch(e){return null}}

/* a letter as this screen draws it: from/to are "me" or "pt" */
function shape(r){var d=r.data,mine=r.by===R0.me();return {id:r.id,from:mine?"me":"pt",to:mine?"pt":"me",when:d.when,text:d.text||"",link:d.link||"",img:r.media?"/api/media/"+r.media:"",color:d.color,created:r.at,unlockAt:d.unlockAt,openedAt:d.openedAt||0}}
function letters(){return R0.list("letter").map(shape)}

/* ---------- pieces ---------- */
function bigEnv(l,cls){var c=env(l.color);return '<div class="owenv '+(cls||"")+'"><div class="bk" style="'+bg(c+"-back")+'"></div><div class="lt"><span>Open when</span><span>'+esc(l.when||"you like")+'</span></div><div class="fl"><b style="'+bg(c+"-flap")+'"></b><u style="'+bg(c+"-flapin")+'"></u></div><div class="fr" style="'+bg(c+"-front")+'"><i>for '+esc(nm(l.to))+'</i><em><small style="font:inherit;opacity:.66">open when </small>'+esc(l.when||"you like")+'</em></div><button class="owseal" tabindex="-1" aria-label="Break the seal"><span></span><span></span></button></div>'}
function mini(l,s){var o=s==="opened";return '<span class="mini'+(o?" op":"")+(s==="ready"?" rd":"")+'"><img src="'+ART+env(l.color)+(o?"-mini-open":"-mini")+'.webp" alt="" loading="lazy"></span>'}
function desk(k){return '<div class="owdk '+k+'" aria-hidden="true">'+(k==="st"?["flowers","chai","stamp","wax"]:["flowers","pen","twine"]).map(function(n){return '<img class="p-'+n+'" src="'+ART+n+'.webp" alt="" loading="lazy">'}).join("")+'</div>'}

function tileStatus(){var r=0,s=0,mine=0;letters().forEach(function(l){var st=status(l);if(l.to==="me"){if(st==="ready")r++;else if(st==="locked")s++}else if(st!=="opened")mine++});
 var b=r?'<i class="t">'+r+" ready</i>":s?"<i>"+s+" sealed</i>":mine?"<i>"+mine+" with "+esc(A.pt())+"</i>":"";
 return b?'<span class="gbs">'+b+"</span>":""}

/* ---------- the app ---------- */
function mount(root,api){
 var L=letters(),as="me",tab="in",view="list",d=null,busy=false,cur=null,sig="",tick=null;
 root.innerHTML='<div class="ow" id="owr"></div>';
 var R=root.querySelector("#owr");
 var host=document.createElement("div");
 host.innerHTML='<div class="owov" id="owst" role="dialog" aria-modal="true" aria-label="Letter">'+desk("st")+'<button class="iconb" data-k="stx" aria-label="Close">'+SV.x+'</button><div class="wrap2" id="owse"></div><div class="owcap" id="owsc" aria-live="polite"></div><div class="owacts" id="owsa"></div></div>'+
  '<div class="owov owpv" id="owpv" role="dialog" aria-modal="true" aria-label="Letter">'+desk("pv")+'<button class="iconb" data-k="pvx" aria-label="Close">'+SV.x+'</button><div id="owpb" style="display:contents"></div></div>'+
'';
 document.body.appendChild(host);
 function $(id){return document.getElementById(id)}
 api.onClose(function(){clearInterval(tick);host.remove();BACK=null});
 api.onClose(R0.on("letter",function(){L=letters();if(view==="list")list()}));
 /* the phone's back: letter, then the writing page, then out */
 BACK=function(){if(busy)return true;var o=host.querySelector(".owov.on");if(o){o.classList.remove("on");cur=null;return true}if(view==="compose"){view="list";render();return true}return false};

 /* list */
 var rank={ready:0,locked:1,opened:2};
 function row(l){var s=status(l),inn=l.to===as,sub,pill;
  if(inn){sub="From "+esc(nm(l.from));
   if(s==="ready"){pill='<span class="ow-pill go">Open</span>';sub+=" · ready now"}
   else if(s==="locked"){pill='<span class="ow-pill">'+SV.lock+'<span data-t="'+l.unlockAt+'">'+left(l.unlockAt-now())+'</span></span>';sub+=" · opens "+esc(fd(l.unlockAt))}
   else{pill='<span class="ow-pill">'+SV.tick+'Read</span>';sub+=" · read "+esc(fd(l.openedAt))}}
  else{sub="To "+esc(nm(l.to));
   if(s==="locked"){pill='<span class="ow-pill">'+SV.lock+'<span data-t="'+l.unlockAt+'">'+left(l.unlockAt-now())+'</span></span>';sub+=" · opens "+esc(fd(l.unlockAt))}
   else if(s==="ready"){pill='<span class="ow-pill">Unopened</span>';sub+=" · unsealed"}
   else{pill='<span class="ow-pill">'+SV.tick+'Read</span>';sub+=" · read "+esc(fd(l.openedAt))}}
  return '<button class="ow-row" data-k="row" data-id="'+esc(l.id)+'">'+mini(l,s)+'<span class="tx"><b>'+esc(l.when||"you like")+'</b></span>'+pill+'</button>'}
 function list(){
  var inn=L.filter(function(l){return l.to===as}),out=L.filter(function(l){return l.from===as}),body="";
  if(tab==="in"){var g={ready:[],locked:[],opened:[]};inn.forEach(function(l){g[status(l)].push(l)});
   g.ready.sort(function(a,b){return a.unlockAt-b.unlockAt});g.locked.sort(function(a,b){return a.unlockAt-b.unlockAt});g.opened.sort(function(a,b){return b.openedAt-a.openedAt});
   [["ready","Ready to open"],["locked","Still sealed"],["opened","Read"]].forEach(function(k){if(g[k[0]].length)body+='<p class="ow-h">'+k[1]+'</p><div class="ow-list">'+g[k[0]].map(row).join("")+"</div>"});
   if(!inn.length)body='<div class="ow-empty"><b>No letters yet</b></div>'}
  else{out.sort(function(a,b){return b.created-a.created});body=out.length?'<div class="ow-list">'+out.map(row).join("")+"</div>":'<div class="ow-empty"><b>Nothing sent yet</b></div>'}
  R.innerHTML='<div class="ow-bar"><div class="ow-tabs" role="tablist"><button role="tab" data-k="tab" data-v="in" aria-selected="'+(tab==="in")+'">For you<i>'+inn.length+'</i></button><button role="tab" data-k="tab" data-v="out" aria-selected="'+(tab==="out")+'">Sent<i>'+out.length+'</i></button></div>'+
   '</div>'+
   body+'<div class="ow-foot"><button class="btn" data-k="write">'+SV.env.replace("<svg",'<svg width="20" height="20"')+'Write to '+esc(A.pt())+'</button></div>';
  sig=L.map(status).join()}
 function render(){if(view==="list")list();else compose()}

 /* compose */
 var p2=function(n){return String(n).padStart(2,"0")};
 function toIn(t){var x=new Date(t);return x.getFullYear()+"-"+p2(x.getMonth()+1)+"-"+p2(x.getDate())+"T"+p2(x.getHours())+":"+p2(x.getMinutes())}
 function at(days,h){var x=new Date();x.setDate(x.getDate()+days);x.setHours(h,0,0,0);return +x}
 var WH=[["Right away",function(){return Date.now()}],["Tonight, 9 pm",function(){var t=at(0,21);return t>Date.now()?t:at(1,21)}],["Tomorrow morning",function(){return at(1,9)}],["This weekend",function(){var g=(6-new Date().getDay()+7)%7||7;return at(g,10)}],["In a month",function(){return at(30,9)}],["In a year",function(){return at(365,9)}]];
 function newDraft(){d={when:"",text:"",link:"",img:"",color:"peri",unlockAt:at(1,9),pick:2}}
 function soon(){return d.unlockAt<=now()+6e4}
 function sumAt(){return soon()?"Opens the moment it arrives":"Opens "+fmt(d.unlockAt)+" · in "+left(d.unlockAt-now())}
 function compose(){var to=A.pt();pvk="";
  R.innerHTML='<div class="owc"><div class="prev" id="owprev"></div>'+
  '<div class="owf"><label for="owW">On the envelope</label><div class="owwhen input"><span>Open when</span><input id="owW" maxlength="60" placeholder="you miss me" autocomplete="off" value="'+esc(d.when)+'"></div><div class="owchips">'+IDEAS.map(function(i){return '<button type="button" data-k="idea">'+esc(i)+"</button>"}).join("")+"</div></div>"+
  '<div class="owf"><label for="owT">Note <span class="opt">optional</span></label><textarea class="input" id="owT" maxlength="1500" placeholder="Write what you\'d say if you were there…">'+esc(d.text)+"</textarea></div>"+
  '<div class="owf"><label for="owL">Link <span class="opt">optional · a song, a video, a place</span></label><input class="input" id="owL" type="url" inputmode="url" placeholder="https://" value="'+esc(d.link)+'"></div>'+
  '<div class="owf"><span class="lb">Photo <span class="opt">optional</span></span><div class="owpic"><label>'+SV.pic+'<span id="owPT">'+(d.img?"Change photo":"Add a photo")+'</span><input id="owI" type="file" accept="image/*"></label><span id="owth"></span></div></div>'+
  '<div class="owf"><label for="owA">Opens</label><div class="owchips" id="owwh"></div><input class="input" id="owA" type="datetime-local"><span class="owsum" id="owsum"></span></div>'+
  '<div class="owf"><span class="lb">Envelope</span><div class="owsw">'+Object.keys(COL).map(function(k){return '<button type="button" data-k="col" data-v="'+k+'" style="background:'+COL[k]+'" aria-label="'+k+' envelope" aria-pressed="'+(k===d.color)+'"></button>'}).join("")+"</div></div>"+
  '<div class="owsend"><button class="btn" id="owgo" data-k="send">Seal &amp; send to '+esc(to)+'</button></div></div>';
  wh();th();upd();
  $("owW").oninput=function(e){d.when=e.target.value;upd()};
  $("owT").oninput=function(e){d.text=e.target.value;upd()};
  $("owL").oninput=function(e){d.link=e.target.value;upd()};
  $("owA").onchange=function(e){var t=new Date(e.target.value);if(!isNaN(t)){d.unlockAt=+t;d.pick=-1;wh();upd()}};
  $("owI").onchange=function(e){var f=e.target.files[0];e.target.value="";if(!f)return;HumPhoto.shrink(f,1200).then(function(s){d.blob=s.blob;d.img=URL.createObjectURL(s.blob);th();upd()},function(){A.toast("That photo couldn\u2019t be read. Try a JPG or PNG.")})}}
 function wh(){$("owwh").innerHTML=WH.map(function(w,i){return '<button type="button" data-k="wh" data-v="'+i+'" aria-pressed="'+(d.pick===i)+'">'+w[0]+"</button>"}).join("");$("owA").value=toIn(d.unlockAt);$("owsum").textContent=sumAt()}
 function th(){$("owth").innerHTML=d.img?'<span class="owth"><img src="'+esc(d.img)+'" alt="Chosen photo"><button type="button" data-k="rmimg" aria-label="Remove photo">×</button></span>':"";$("owPT").textContent=d.img?"Change photo":"Add a photo"}
 function upd(){var ok=!!(d.when.trim()||d.text.trim()||d.link.trim()||d.img);$("owgo").disabled=!ok;
  var pk=d.color+"|"+as+"|"+d.when;if(pk!==pvk){pvk=pk;$("owprev").innerHTML=bigEnv({to:"pt",when:d.when.trim()||"you like",color:d.color})}}
 var pvk="";

 function send(){if(busy||$("owgo").disabled)return;
  var link=d.link.trim();if(link&&!/^https?:\/\//i.test(link))link="https://"+link;if(link&&!safeUrl(link)){A.toast("That link doesn't look right");return}
  var l={from:"me",to:"pt",when:d.when.trim()||"you like",color:d.color,unlockAt:Math.max(d.unlockAt,now())},body={when:l.when,text:d.text.trim(),color:l.color,unlockAt:l.unlockAt};if(link)body.link=safeUrl(link).href;
  busy=true;$("owgo").disabled=true;
  /* the photo first, then the envelope closes */
  (d.blob?HumPhoto.send(d.blob):Promise.resolve(null)).then(function(mid){R0.put("letter",R0.id(),body,mid);seal(l)},function(er){busy=false;upd();A.toast(er.message)})}
 function seal(l){
  $("owse").innerHTML=bigEnv(l,"open out noseal");var e=$("owse").firstChild;
  $("owsc").innerHTML="<h3>Folding…</h3>";$("owsa").innerHTML="";$("owst").classList.add("on");
  setTimeout(function(){e.classList.remove("out")},600);
  setTimeout(function(){e.classList.remove("open")},1300);
  setTimeout(function(){e.classList.remove("noseal");$("owsc").innerHTML="<h3>Sealed.</h3>"},2000);
  setTimeout(function(){$("owsc").innerHTML="<h3>On its way to "+esc(nm(l.to))+"</h3><p>"+(l.unlockAt<=now()+6e4?"Ready to open the moment it lands":"Stays sealed until "+esc(fmt(l.unlockAt)))+"</p>"},2700);
  setTimeout(function(){e.classList.add("fly")},3300);
  setTimeout(function(){busy=false;var o=$("owst");if(!o)return;o.classList.remove("on");view="list";tab="out";L=letters();render()},4200)}

 /* stage: locked countdown or breaking the seal */
 var Q=["Sealed tight. That's the whole point.","Shaking it won't help. Mostly.","Patience is romantic. Allegedly.","Nope. Still sealed.","Worth the wait. Probably."];
 function stage(l){cur=l;var s=status(l);$("owse").innerHTML=bigEnv(l);var e=$("owse").firstChild;
  if(s==="locked"){
   $("owsc").innerHTML="<p>From "+esc(nm(l.from))+" · opens "+esc(fmt(l.unlockAt))+'</p><div class="owbig" id="owcd">'+left(l.unlockAt-now(),1)+'</div><p class="owq" id="owq"></p>';
   $("owsa").innerHTML="";
   var q=0;e.onclick=function(){e.classList.remove("shake");void e.offsetWidth;e.classList.add("shake");$("owq").textContent=Q[q++%Q.length];try{navigator.vibrate&&navigator.vibrate(60)}catch(_){}}}
  else{
   $("owsc").innerHTML="<h3>Open when "+esc(l.when)+"</h3><p>From "+esc(nm(l.from))+" · sealed "+esc(fmt(l.created))+'</p><p class="owq">Tap the seal to break it.</p>';$("owsa").innerHTML="";
   var seal=e.querySelector(".owseal");seal.tabIndex=0;
   seal.onclick=function(ev){ev.stopPropagation();if(busy)return;busy=true;seal.classList.add("crack");
    /* the words arrive from the room only now */
    var t0=Date.now();R0.ask("letter",l.id,"open").then(function(){
     var w=Math.max(0,550-(Date.now()-t0));setTimeout(function(){e.classList.add("open")},w);setTimeout(function(){e.classList.add("out")},w+600);
     setTimeout(function(){busy=false;var o=$("owst"),r=R0.get("letter",l.id);if(!o)return;o.classList.remove("on");cur=null;render();if(r)paper(shape(r))},w+1550)},
     function(er){busy=false;seal.classList.remove("crack");if(er.message==="sealed"){A.toast("Not yet. A moment more.")}else A.why(er)})};
   setTimeout(function(){seal.focus()},60)}
  $("owst").classList.add("on")}

 /* the letter */
 function paper(l){var mine=l.from===as,s=status(l),u=l.link&&safeUrl(l.link),st="";
  if(mine)st='<p class="owstat">'+(s==="locked"?"Sealed until "+esc(fmt(l.unlockAt)):s==="ready"?"Unsealed. "+esc(nm(l.to))+" hasn't opened it yet.":esc(nm(l.to))+" opened it "+esc(fmt(l.openedAt)))+"</p>";
  $("owpb").innerHTML=st+'<article class="owpaper"><p class="k">Open when</p><h2>'+esc(l.when||"you like")+"</h2>"+(l.text?'<p class="bd">'+esc(l.text)+"</p>":"")+
   (l.img?'<figure><img src="'+esc(l.img)+'" alt="Photo from '+esc(nm(l.from))+'"></figure>':"")+
   (u?'<a class="lk" href="'+esc(u.href)+'" target="_blank" rel="noopener">'+SV.link+"<span><b>"+esc(u.hostname.replace(/^www\./,""))+"</b><small>"+esc(u.href)+"</small></span></a>":"")+
   '<p class="sg">— '+esc(nm(l.from))+'</p><p class="dt">Written '+esc(fmt(l.created))+"</p></article>"+
   '<div class="owpa">'+(mine?(s!=="opened"?'<button class="btn ghost" data-k="unsend" data-id="'+esc(l.id)+'">Take it back</button>':""):'<button class="btn" data-k="reply">Write back</button><button class="btn ghost" data-k="report" data-id="'+esc(l.id)+'">Report</button>')+'</div>';
  $("owpv").classList.add("on");$("owpv").scrollTop=0}


 /* events */
 function act(e){var b=e.target.closest("[data-k]");if(!b)return;var k=b.getAttribute("data-k"),v=b.getAttribute("data-v");
  if(k==="tab"){tab=v;render()}
  else if(k==="row"){var l=L.filter(function(x){return x.id===b.getAttribute("data-id")})[0];if(!l)return;if(l.from===as||status(l)==="opened")paper(l);else stage(l)}
  else if(k==="write"){newDraft();view="compose";render();root.scrollTop=0;var og=root.closest(".og");if(og)og.scrollTop=0}
  else if(k==="idea"){d.when=b.textContent;$("owW").value=d.when;upd()}
  else if(k==="wh"){d.pick=+v;d.unlockAt=WH[d.pick][1]();wh();upd()}
  else if(k==="col"){d.color=v;R.querySelectorAll('[data-k="col"]').forEach(function(x){x.setAttribute("aria-pressed",x===b)});upd()}
  else if(k==="rmimg"){d.img="";d.blob=null;th();upd()}
  else if(k==="send")send();
  else if(k==="stx"){if(!busy){$("owst").classList.remove("on");cur=null}}
  else if(k==="pvx")$("owpv").classList.remove("on");
  else if(k==="report")Humdum.api.report("letter",b.getAttribute("data-id"));
  else if(k==="reply"){$("owpv").classList.remove("on");newDraft();view="compose";render()}
  else if(k==="unsend"){R0.del("letter",b.getAttribute("data-id"));$("owpv").classList.remove("on");A.toast("Taken back.")}}
 R.addEventListener("click",act);host.addEventListener("click",act);
 host.addEventListener("keydown",function(e){if(e.key==="Escape"&&!busy){$("owst").classList.remove("on");$("owpv").classList.remove("on");cur=null}});

 tick=setInterval(function(){var t=now();
  R.querySelectorAll("[data-t]").forEach(function(s){s.textContent=left(+s.getAttribute("data-t")-t)});
  if(cur&&$("owcd")){$("owcd").textContent=left(cur.unlockAt-t,1);if(cur.unlockAt<=t)stage(cur)}
  if(view==="compose"&&d&&$("owsum"))$("owsum").textContent=sumAt();
  if(view==="list"&&L.map(status).join()!==sig)list();
 },1000);
 render();
}

var BACK=null;
HD.registerGame({title:"Open When",app:"letter",cat:"letters",tint:"tv",wide:true,mount:mount,back:function(){return !!(BACK&&BACK())},get icon(){return tileStatus()}});
})();
