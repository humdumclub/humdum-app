/* Humdum app shell: the three tabs, chat, sticker drawer, theme store and settings.
   Started from the prototype's index.html. Nothing on screen is sample data: names and
   settings come from /api/me, messages and reactions from the couple's room (room.js). */
(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s)};
var esc=function(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]})};
/* ---------- state ---------- */
var KEY="humdum-app-1",ME=null;
/* SYNCED settings follow the person to any phone; the rest stays on this one */
var SYNCED=["theme","skin","hand","owned","favs","quiet"];
var S={page:"us",me:"",pt:"",meFull:"",theme:"auto",skin:"none",hand:"r",owned:null,favs:null,quiet:null,music:false,sheet:false,game:null,chatOpen:false};
try{var o=JSON.parse(localStorage.getItem(KEY)||"{}");SYNCED.concat("music").forEach(function(k){if(k in o)S[k]=o[k]})}catch(e){}
var synced="",syncT=null;
function pickSynced(){var o={};SYNCED.forEach(function(k){if(S[k]!=null)o[k]=S[k]});return JSON.stringify(o)}
function save(){
  var o=JSON.parse(pickSynced());o.music=S.music;try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}
  if(ME&&pickSynced()!==synced){clearTimeout(syncT);syncT=setTimeout(pushSettings,700)}}
function pushSettings(){var body=pickSynced();if(!ME||body===synced)return;synced=body;
  fetch("/api/settings",{method:"POST",keepalive:true,credentials:"same-origin",headers:{"content-type":"application/json"},body:body}).then(function(r){if(!r.ok)synced=""},function(){synced=""})}
addEventListener("pagehide",pushSettings);
function post(path,body){return fetch(path,{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify(body)}).then(function(r){return r.json().catch(function(){return {}}).then(function(j){j.okHttp=r.ok;return j})})}
function applyTheme(){var h=new Date().getHours(),dusk=S.theme==="dusk"||(S.theme==="auto"&&(h>=19||h<6)),d=document.documentElement;
  d.setAttribute("data-mode",dusk?"dusk":"dawn");d.toggleAttribute("data-deep",dusk);if(dusk)d.setAttribute("data-deep","1");
  if(S.skin&&S.skin!=="none")d.setAttribute("data-skin",S.skin);else d.removeAttribute("data-skin");
  var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=getComputedStyle(d).getPropertyValue("--bg").trim()}
var tt;
/* a line at the bottom; with `undo`, a button to take it back */
function toast(m,undo,ms){var t=$("#toast");t.innerHTML='<div'+(undo?' class="tundo"':'')+'>'+esc(m)+(undo?'<button type="button">Undo</button>':'')+'</div>';if(undo)t.querySelector("button").onclick=function(){t.innerHTML="";undo()};
  clearTimeout(tt);tt=setTimeout(function(){t.innerHTML=""},ms||(undo?5000:2400))}

/* ---------- icons ---------- */
var IC={
 chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 10.5h8M8 13.5h5"/></svg>',
 settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2.1 1.2M17.7 15.3l2.1 1.2M4.2 16.5l2.1-1.2M17.7 8.7l2.1-1.2"/><circle cx="12" cy="12" r="7"/></svg>',
 send:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/></svg>',
 noteOff:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/><path d="M3.5 3.5l17 17" stroke-width="2.1"/></svg>',
 shop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/><path d="M12 12v5M9.5 14.5h5"/></svg>',
 up:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
 star:'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/></svg>',
 note:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>',
 play:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M10 8.6v6.8l5.6-3.4z" fill="currentColor"/></svg>',
 us:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 20C6.5 16.3 3.8 13.3 3.8 9.8 3.8 7.4 5.7 5.6 8 5.6c1.7 0 3.1.9 4 2.4.9-1.5 2.3-2.4 4-2.4 2.3 0 4.2 1.8 4.2 4.2 0 3.5-2.7 6.5-8.2 10.2z"/></svg>',
 tasks:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke-linecap="round"/><rect x="7.5" y="13" width="4" height="3.5" fill="currentColor" stroke="none"/></svg>',
 user:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4" stroke-linecap="round"/></svg>',
 close:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 jar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3.5h8M7.5 6.5h9M7 6.5c-1.4 1.6-2 3.4-2 5.5v6.2a2.3 2.3 0 0 0 2.3 2.3h9.4a2.3 2.3 0 0 0 2.3-2.3V12c0-2.1-.6-3.9-2-5.5"/><path d="M12 17.2c-2-1.3-3-2.4-3-3.7 0-.9.7-1.6 1.6-1.6.6 0 1.1.3 1.4.8.3-.5.8-.8 1.4-.8.9 0 1.6.7 1.6 1.6 0 1.3-1 2.4-3 3.7z"/></svg>',
 heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M12 20C6.5 16.3 3.8 13.3 3.8 9.8 3.8 7.4 5.7 5.6 8 5.6c1.7 0 3.1.9 4 2.4.9-1.5 2.3-2.4 4-2.4 2.3 0 4.2 1.8 4.2 4.2 0 3.5-2.7 6.5-8.2 10.2z"/></svg>',
 cup:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9h11v5.5A4.5 4.5 0 0 1 11.5 19h-2A4.5 4.5 0 0 1 5 14.5z"/><path d="M16 10.5h1.2a2.3 2.3 0 0 1 0 4.6H15.5M8.5 3.5c-.8 1 .8 1.8 0 2.8M12 3.5c-.8 1 .8 1.8 0 2.8"/></svg>',
 lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
 edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
 flag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 21V4M6 4.5c4-2 7 2 12 0v9c-5 2-8-2-12 0"/></svg>',
 check:'<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="#2B3560" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
var ART=[
 '<rect x="6" y="14" width="40" height="28" rx="8" fill="currentColor"/><path d="M6 25h40" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>',
 '<circle cx="26" cy="26" r="20" fill="currentColor" opacity=".45"/><circle cx="26" cy="26" r="12" fill="currentColor" opacity=".7"/><circle cx="26" cy="26" r="5" fill="currentColor"/>',
 '<rect x="5" y="20" width="42" height="17" rx="6" fill="currentColor"/><path d="M12 20l5-9h18l5 9z" fill="currentColor" opacity=".7"/><circle cx="15" cy="39" r="5" fill="#fff" fill-opacity=".7"/><circle cx="37" cy="39" r="5" fill="#fff" fill-opacity=".7"/>',
 '<ellipse cx="26" cy="33" rx="13" ry="11" fill="currentColor"/><circle cx="11" cy="21" r="5.5" fill="currentColor"/><circle cx="21" cy="12" r="5.5" fill="currentColor"/><circle cx="32" cy="12" r="5.5" fill="currentColor"/><circle cx="42" cy="21" r="5.5" fill="currentColor"/>',
 '<path d="M26 6a20 20 0 0 0 0 40z" fill="currentColor"/><path d="M26 6a20 20 0 0 1 0 40z" fill="currentColor" opacity=".3"/>',
 '<rect x="6" y="6" width="19" height="19" rx="4" fill="currentColor"/><rect x="28" y="6" width="19" height="19" rx="4" fill="currentColor" opacity=".55"/><rect x="6" y="28" width="19" height="19" rx="4" fill="currentColor" opacity=".55"/><rect x="28" y="28" width="19" height="19" rx="4" fill="currentColor"/>',
 '<rect x="6" y="6" width="40" height="40" rx="9" fill="currentColor"/><g fill="#fff" fill-opacity=".8"><circle cx="17" cy="17" r="3.4"/><circle cx="35" cy="17" r="3.4"/><circle cx="26" cy="26" r="3.4"/><circle cx="17" cy="35" r="3.4"/><circle cx="35" cy="35" r="3.4"/></g>'
];
/* ---------- Us ---------- */
/* ---------- nudges: real counts from the room, and small ideas ---------- */
var IDEAS=["Tell them one thing you noticed today","Make chai for two, no phones","Leave a note somewhere they'll find it","Ask: what was the best part of your day?","Hold hands on your next walk","Share a song that sounds like them","Take one photo together today","Plan Sunday breakfast together","Say one specific thank-you out loud","Six-second hug when you meet tonight","Show them a photo from your first year","Cook their comfort food this week","Ten minutes on the balcony together","Text them a memory of the day you met","Ask what's on their mind this week","Dance to one song in the kitchen"];
/* what tapping an idea does: open an activity, or put it on today's Calendar */
var IGO={0:"chat",2:"Open When",5:"chat",6:"us",10:"us",8:"Thank-you Jar",12:"Our Balcony",13:"chat"};
/* things from the activities that wait for this person; also what the nav dot counts */
function waiting(){
  var D=HumRoom.data,me=D.me(),out=[],now=D.now(),pt=S.pt;
  function add(t,go){out.push({k:"g",t:t,go:go})}
  var L=D.list("letter").filter(function(r){return r.by!==me&&!r.data.openedAt&&r.data.unlockAt<=now});
  if(L.length)add(L.length===1?"A letter is ready: open when "+L[0].data.when:L.length+" letters from "+pt+" are ready to open","Open When");
  if(D.list("round").some(function(r){return r.by!==me&&!r.data.done}))add("Guess "+pt+"\u2019s 5 answers","Do you know me?");
  if(D.list("jig").some(function(r){return r.by!==me&&!r.data.solved}))add("A puzzle from "+pt+" is waiting","Piece of Us");
  [["jar","Thank-you Jar","thank-you","drop one in to open it"],["pot","Compliments","compliment","plant one to open it"]].forEach(function(v){
    var n=0,full=false;D.list(v[0]).forEach(function(r){if(r.data.full){if(!r.data.ack[me])full=true}else n+=r.data.h.filter(function(h){return h.by!==me&&!h.open}).length});
    if(full)add(v[0]==="jar"?"Your jar is full. Come open it":"Your pot is in full bloom",v[1]);else if(n)add(n===1?"A "+v[2]+" from "+pt+": "+v[3]:n+" "+v[2]+"s from "+pt+": "+v[3],v[1])});
  if(D.list("maze").some(function(r){return r.data.met&&!r.data.ack[me]}))add("You two met in the maze","Meet Halfway");
  var th=window.HumGardenThirsty?HumGardenThirsty():0;if(th)add(th===1?"One plant is thirsty":th+" plants are thirsty","Our Balcony");
  return out}
function nudges(){
  var ask=HumPush.state()==="off"&&!localStorage.getItem("humdum-push-asked"),out=[],p=HumRoom.pulse(),seed=Math.floor((Date.now()+198e5)/864e5),fav=p.partnerFav?pingLabel(p.partnerFav):"",C=HumCal,t=C.today(),hm=new Date(),nw=(hm.getHours()<10?"0":"")+hm.getHours()+":"+(hm.getMinutes()<10?"0":"")+hm.getMinutes();
  waiting().forEach(function(n){out.push(n)});
  if(ask)out.push({k:"p",t:"Turn on notifications from "+S.pt});
  C.items(t).filter(function(x){return !x.done&&(x.who==="us"||x.who==="any"||x.who===HumRoom.data.me())}).slice(0,5).forEach(function(x){out.push({k:"t",x:x,t:x.t+(x.time?" \u00b7 "+C.clk(x.time)+(x.time<nw?", still open":""):"")})});
  /* what's coming: dates and pinned reminders */
  for(var d=1,n=0;d<=30&&n<3;d++)C.items(C.plus(t,d)).forEach(function(x){if(n<3&&!x.done&&(x.pin||x.src==="Date Plans")){n++;out.push({k:"t",x:x,t:x.t+" \u00b7 "+(d===1?"tomorrow"+(x.time?", "+C.clk(x.time):""):"in "+d+" days")})}});
  if(p.streak>=3)out.push({k:"a",t:p.streak+" days in a row you\u2019ve both shown up for each other."});
  if(p.stickers>=3)out.push({k:"a",t:p.stickers+" stickers between you this week."+(fav?" "+S.pt+"\u2019s favourite: \u201c"+fav+"\u201d.":"")});
  [0,1].forEach(function(i){out.splice(Math.min(out.length,i?5:2),0,{k:"i",j:(seed*7+i*5)%IDEAS.length})});
  return out}
function nudgeGo(){
  var n=NUD[nIdx];if(!n||n.k==="a")return;
  if(n.k==="g"){API.go(n.go);return}
  if(n.k==="p"){try{localStorage.setItem("humdum-push-asked","1")}catch(e){}pushOn();return}
  if(n.k==="t"){if(n.x.src)API.go(n.x.src);else if(n.x.pin)$("#pg").scrollTop=0;else HumCal.show(n.x.k);return}
  var g=IGO[n.j];if(!g)HumCal.addToday(IDEAS[n.j]);else if(g==="chat")openChat();else if(g==="us")$("#pg").scrollTop=0;else API.go(g)}
var NUD=[],nIdx=0;
function nMsg(n){
  var txt=n.t||IDEAS[n.j],L=txt.length,fs=L<=32?15:L<=60?14:13;
  return '<div class="nmsg"><i class="ndt" style="background:'+(n.k==="a"?"#9FE0C0":n.k==="t"?HumCal.CAT[n.x.cat]:n.k==="g"||n.k==="p"?"#E46A9E":"#B3A0F2")+'"></i><p class="nt" style="font-size:'+fs+'px">'+esc(txt)+'</p></div>';
}
function nudgeHtml(){
  NUD=nudges();if(nIdx>=NUD.length)nIdx=0;
  return '<section class="nbox" role="button" tabindex="0" data-act="nudge" aria-label="Nudges. Tap to open"><div class="nin" id="nin" aria-live="polite">'+nMsg(NUD[nIdx])+'</div></section>';
}
/* ---------- Chat ---------- */
function chatLoad(){return HumRoom.list()}
function hhmm(t){var d=new Date(t),h=d.getHours(),m=d.getMinutes();return ((h+11)%12+1)+":"+(m<10?"0":"")+m+" "+(h<12?"am":"pm")}
function dayLbl(t){var d=new Date(t),a=new Date();a.setHours(0,0,0,0);var diff=Math.round((a-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);return diff===0?"Today":diff===1?"Yesterday":d.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})}
function msgHtml(m,noTime){var me=m.who==="me",t=noTime?'':'<time>'+hhmm(m.at)+'</time>';
  if(m.k)return '<div class="cm st '+(me?"me":"pt")+(m.pend?" pend":"")+'"><span class="cst" role="img" aria-label="'+esc(pingLabel(m.k))+'" data-mid="'+m.id+'">'+stk(m.k)+'</span>'+crsHtml([m])+t+'</div>';
  return '<div class="cm '+(me?"me":"pt")+(noTime?" cont":"")+(m.pend?" pend":"")+'" data-mid="'+m.id+'"><p>'+esc(m.t)+'</p>'+crsHtml([m])+t+'</div>'}
var GAP=10*60e3;
function crsHtml(ms){var out=[];ms.forEach(function(m){if(!m.re)return;["pt","me"].forEach(function(w){if(m.re[w])out.push([w,m.re[w],m.id])})});if(!out.length)return "";
  return '<span class="crs">'+out.map(function(r){var mine=r[0]==="me";return mine?'<button class="crr me" data-act="unreact" data-v="'+r[2]+'" aria-label="Your reaction: '+esc(pingLabel(r[1]))+'. Tap to remove">'+stk(r[1])+'</button>':'<span class="crr pt" title="'+esc(S.pt)+': '+esc(pingLabel(r[1]))+'">'+stk(r[1])+'</span>'}).join("")+'</span>'}
function stackHtml(g){var me=g[0].who==="me",n=g.length,show=g.slice(-4),more=n-show.length,last=g[n-1],open=S.stkOpenStacks&&S.stkOpenStacks[g[0].id];
  return '<div class="cm st stack '+(me?"me":"pt")+(open?" open":"")+'"><button class="cstack" data-act="stkstack" data-v="'+g[0].id+'" aria-expanded="'+!!open+'" aria-label="'+n+' stickers. Tap to '+(open?"stack":"spread")+'">'+
   (more&&!open?'<span class="csmore">+'+more+'</span>':'')+
   (open?g:show).map(function(m,i){return '<span class="cst" data-mid="'+m.id+'" style="--i:'+i+'">'+stk(m.k)+'</span>'}).join("")+'</button>'+
   crsHtml(g)+'<time>'+hhmm(last.at)+(n>1?' · '+n+' stickers':'')+'</time></div>'}
function msgsHtml(){var L=chatLoad(),h="",lastDay="",i=0;
  while(i<L.length){var m=L[i],d=dayLbl(m.at);if(d!==lastDay){h+='<div class="cday"><span>'+esc(d)+'</span></div>';lastDay=d}
    if(m.k){var g=[m],j=i+1;while(j<L.length&&L[j].k&&L[j].who===m.who&&L[j].at-L[j-1].at<GAP&&dayLbl(L[j].at)===d){g.push(L[j]);j++}
      h+=g.length>1?stackHtml(g):msgHtml(m);i=j;continue}
    var nx=L[i+1],cont=nx&&!nx.k&&nx.who===m.who&&nx.at-m.at<GAP&&dayLbl(nx.at)===d;
    h+=msgHtml(m,cont);i++}
  return h}
function chatHtml(){
  var h=msgsHtml();
  return '<section class="uschat" id="uschat" aria-label="Chat with '+esc(S.pt)+'"><div class="chd"><span class="cvav'+(HumRoom.partnerHere()?" here":"")+'" aria-hidden="true"><i class="b">'+esc(S.pt.charAt(0))+'</i></span><span class="chn"><b>'+esc(S.pt)+'</b><small id="ctyping">'+chatStatus()+'</small></span></div>'+
   '<div class="cmsgs" id="cmsgs" aria-live="polite">'+h+'</div>'+
   (S.quick?trayHtml()+(S.stkOpen?drawerHtml():''):'')+
   '<form class="ccomp" id="ccomp" autocomplete="off"><button class="cquick'+(S.quick?" on":"")+'" type="button" data-act="quick" aria-expanded="'+!!S.quick+'" aria-label="Quick actions: stickers"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><input class="input" id="cin" maxlength="2000" enterkeyhint="send" placeholder="Message '+esc(S.pt)+'" aria-label="Message '+esc(S.pt)+'"><button class="csend" type="submit" aria-label="Send">'+IC.send+'</button></form></section>';
}
function owned(){S.owned=S.owned||{packs:["classic"],themes:["none"]};HD_STORE.PACKS.forEach(function(p){if(!p.price&&S.owned.packs.indexOf(p.id)<0)S.owned.packs.push(p.id)});return S.owned}
function favs(){S.favs=(S.favs||["love","brk","miss","hug","kiss"]).filter(function(k){return owned().packs.indexOf(HD_STORE.packOf(k))>-1});return S.favs}
function trayHtml(){var f=favs().slice(0,5),lefty=S.hand==="l";
  var items=f.map(function(k){return '<button class="ctk" data-act="ping" data-v="'+esc(k)+'" aria-label="Send '+esc(S.pt)+': '+esc(pingLabel(k))+'">'+stk(k)+'</button>'}).join("");
  var up='<button class="ctup'+(S.stkOpen?" on":"")+'" data-act="stkdrawer" aria-expanded="'+!!S.stkOpen+'" aria-label="'+(S.stkOpen?"Close":"Open")+' all your stickers">'+IC.up+'</button>';
  return '<div class="ctray'+(lefty?" lefty":"")+'" role="group" aria-label="Favourite stickers">'+(lefty?up+items:items+up)+'</div>'}
function stkCats(){var o=owned(),c=[["fav","Favourites",IC.star],["mine","Your packs",IC.shop]];HD_STORE.PACKS.forEach(function(p){c.push([p.id,p.name.replace(/^Humdum /,""),stk(p.cover),p])});return c}
function drawerHtml(){var o=owned(),fv=favs(),cats=stkCats(),cur=S.stkCat||"classic";if(!cats.some(function(c){return c[0]===cur}))cur="classic";
  var list,hd,lockedPack=null;
  if(cur==="fav"){list=fv.map(function(k){return [k,pingLabel(k)]});hd="Favourites"}
  else if(cur==="mine"){list=[];HD_STORE.PACKS.forEach(function(p){if(p.price&&o.packs.indexOf(p.id)>-1)list=list.concat(p.stickers)});hd="Your packs"}
  else{var p=HD_STORE.pack(cur);list=p.stickers;hd=p.name+(p.adult?' <em class="cd18">18+</em>':'');if(o.packs.indexOf(p.id)<0)lockedPack=p}
  var grid=list.length?'<div class="cdgrid">'+list.map(function(st){var on=fv.indexOf(st[0])>-1,lk=!!lockedPack;
     return '<div class="cdit'+(lk?" lk":"")+'"><button class="cdsend" data-act="'+(lk?"stklock":"ping")+'" data-v="'+esc(st[0])+'" aria-label="'+(lk?"Locked: ":"Send ")+esc(st[1])+'">'+stk(st[0])+'</button>'+
     (lk?'<span class="cdlk" aria-hidden="true"></span>':'<button class="cdfav'+(on?" on":"")+'" data-act="fav" data-v="'+esc(st[0])+'" aria-pressed="'+on+'" aria-label="'+(on?"Remove from":"Add to")+' favourites">'+IC.star+'</button>')+'</div>'}).join("")+'</div>'
    :'<p class="cdempty">'+(cur==="fav"?"Star stickers to keep them here.":"No packs added yet.")+'</p>';
  return '<div class="cdrawer'+(S.hand==="l"?" lefty":"")+'"><div class="cdhd"><span><b>'+hd+'</b></span>'+
   (lockedPack?'<button class="btn sm cdbuy" data-act="buypk" data-v="'+lockedPack.id+'">Get '+price(lockedPack.price)+'</button>':'')+'</div>'+grid+
   '<div class="cdcats" role="tablist" aria-label="Sticker categories">'+cats.map(function(c){var own=!c[3]||o.packs.indexOf(c[0])>-1;
     return '<button role="tab" aria-selected="'+(c[0]===cur)+'" data-act="stkcat" data-v="'+c[0]+'" aria-label="'+esc(c[1])+(own?'':', locked, '+price(c[3].price))+'" title="'+esc(c[1])+'"><span class="cdci">'+c[2]+(own?'':'<span class="cdlk" aria-hidden="true"></span>')+'</span></button>'}).join("")+'</div></div>'}
function chatStatus(){return typingOn?"typing\u2026":linkSlow?"connecting\u2026":""}
var typingOn=false,typingT=null,linkSlow=false,linkT=null;
function paintStatus(){var e=$("#ctyping");if(e)e.textContent=chatStatus();var a=$("#uschat .cvav");if(a)a.classList.toggle("here",HumRoom.partnerHere())}
function chatVisible(){return S.page==="us"&&S.chatOpen&&S.game==null&&!S.sheet&&!document.hidden}
/* redraw only the thread; keeps the place unless `end`, or already at the bottom */
function paintMsgs(end,pop){var b=$("#cmsgs");if(!b)return;
  var low=b.scrollHeight-b.scrollTop-b.clientHeight<60,top=b.scrollTop;b.innerHTML=msgsHtml();b.scrollTop=end||low?b.scrollHeight:top;
  if(pop){var el=b.querySelector('[data-mid="'+pop+'"]');if(el){var cm=el.closest(".cm");(cm&&cm.querySelectorAll(".cst").length>1?el:cm||el).classList.add("in")}}}
function paintUnread(){var c=$(".nchat");if(!c)return;var n=HumRoom.unread(),d=c.querySelector(".ndot");if(d)d.remove();if(n)c.insertAdjacentHTML("beforeend",dotHtml(n))}
function dotHtml(n){return n?'<i class="ndot" aria-label="'+n+' new">'+(n>9?"9+":n)+'</i>':""}
function openChat(then){S.page="us";S.chatOpen=true;HumRoom.markSeen();render();
  var b=$("#cmsgs");if(b)b.scrollTop=b.scrollHeight;
  setTimeout(function(){var c=$("#uschat");if(c)c.scrollIntoView({behavior:"smooth",block:"start"});if(then)setTimeout(then,450)},40)}
function chatAfter(){
  var b=$("#cmsgs"),f=$("#ccomp"),i=$("#cin");
  if(b)b.addEventListener("scroll",function(){if(b.scrollTop<80)HumRoom.older().then(function(n){if(!n||!b.isConnected)return;var h=b.scrollHeight,t=b.scrollTop;b.innerHTML=msgsHtml();b.scrollTop=t+b.scrollHeight-h})});
  if(i)i.addEventListener("input",function(){if(i.value.trim())HumRoom.typing()});
  if(f)f.onsubmit=function(e){e.preventDefault();var t=i.value.trim();if(!t)return;i.value="";chatPush({t:t})}}
function chatPush(m){m=HumRoom.post(m);paintMsgs(true,m.id);return m}
function react(mid,who,k){
  if(!HumRoom.react(mid,k))return;paintMsgs();popReact(mid,"me",k)}
function popReact(mid,who,k){if(!k)return;var b=$("#cmsgs"),c=b&&b.querySelector('[data-mid="'+mid+'"]');c=c&&c.closest(".cm");c=c&&c.querySelector(".crr."+who);if(c)c.classList.add("pop")}
/* long-press a message to react with a sticker */
(function(){var t=null,sx=0,sy=0,tgt=null,bar=null;
  function shut(){if(bar){bar.remove();bar=null}}
  function show(mid,anchor){shut();var f=favs().slice(0,5),r=anchor.getBoundingClientRect(),cur=(chatLoad().filter(function(x){return x.id===mid})[0]||{}).re;cur=cur&&cur.me;
    bar=document.createElement("div");bar.className="crx";bar.setAttribute("role","menu");bar.setAttribute("aria-label","React with a sticker");
    bar.innerHTML=f.map(function(k){return '<button role="menuitem" data-rk="'+esc(k)+'" aria-label="React '+esc(pingLabel(k))+'"'+(cur===k?' aria-pressed="true"':'')+'>'+stk(k)+'</button>'}).join("");
    var its=chatLoad().filter(function(x){return x.id===mid})[0];if(its&&its.who==="pt")bar.innerHTML+='<button class="crflag" role="menuitem" data-rp="1" aria-label="Report this message">'+IC.flag+'</button>';
    document.body.appendChild(bar);var w=bar.offsetWidth,h=bar.offsetHeight,x=Math.min(innerWidth-w-8,Math.max(8,r.left+r.width/2-w/2)),y=r.top-h-8;if(y<64)y=r.bottom+8;
    bar.style.left=x+"px";bar.style.top=y+"px";
    bar.addEventListener("click",function(e){if(e.target.closest("[data-rp]")){shut();reportSheet("message",mid);return}var b=e.target.closest("[data-rk]");if(!b)return;var k=b.getAttribute("data-rk");react(mid,"me",cur===k?null:k);shut()});
    if(navigator.vibrate)try{navigator.vibrate(12)}catch(e){}}
  document.addEventListener("pointerdown",function(e){if(bar&&!bar.contains(e.target)){shut()}
    var c=e.target.closest&&e.target.closest("#cmsgs .cm");if(!c||e.target.closest(".crr"))return;
    var m=e.target.closest("[data-mid]")||c.querySelector("[data-mid]:last-of-type")||c;var mid=m.getAttribute("data-mid");if(!mid){var all=c.querySelectorAll("[data-mid]");if(all.length)mid=all[all.length-1].getAttribute("data-mid")}if(!mid)return;
    sx=e.clientX;sy=e.clientY;tgt=c;clearTimeout(t);t=setTimeout(function(){t=null;c.classList.add("held");setTimeout(function(){c.classList.remove("held")},250);show(mid,c.querySelector("p,.cstack,.cst")||c);c.dataset.lp="1"},450)},true);
  document.addEventListener("pointermove",function(e){if(t&&(Math.abs(e.clientX-sx)>8||Math.abs(e.clientY-sy)>8)){clearTimeout(t);t=null}},true);
  ["pointerup","pointercancel"].forEach(function(n){document.addEventListener(n,function(){clearTimeout(t);t=null},true)});
  document.addEventListener("click",function(e){var c=e.target.closest&&e.target.closest("#cmsgs .cm");if(c&&c.dataset.lp){delete c.dataset.lp;e.stopPropagation();e.preventDefault()}},true);
  document.addEventListener("contextmenu",function(e){if(e.target.closest&&e.target.closest("#cmsgs .cm"))e.preventDefault()});
  document.addEventListener("scroll",function(){shut()},true);
  document.addEventListener("keydown",function(e){if(e.key==="Escape")shut()});
})();
/* ---------- stickers ---------- */
var PINGS=[["love","I love you"],["brk","Break?"],["miss","Miss you"],["hug","Hug?"],["kiss","Kiss"],["call","Call me?"],["upset","I'm upset"]];
function stk(k){return HD_STORE.img(k,"sk im sk-"+(k.split(":").pop()))}
function pingLabel(k){for(var i=0;i<PINGS.length;i++)if(PINGS[i][0]===k)return PINGS[i][1];return HD_STORE.label(k)||"Sticker"}
function ago(t){var m=Math.round((Date.now()-t)/6e4);return m<1?"now":m<60?m+" min ago":m<1440?Math.round(m/60)+" h ago":dayLbl(t)}
/* a small banner when something arrives and the chat isn't on screen */
function banner(m){
  var old=document.getElementById("pban");if(old)old.remove();
  var d=document.createElement("button");d.id="pban";d.className="pban"+(m.k?"":" txt");d.setAttribute("data-act","pban");d.setAttribute("data-v",m.id);
  d.innerHTML=(m.k?'<span class="pbi">'+stk(m.k)+'</span>':'')+'<span class="pbt"><em>'+(m.k?'Humdum':esc(S.pt))+' \u00b7 '+esc(ago(m.at))+'</em><b>'+(m.k?esc(S.pt)+' sent you a sticker':esc(m.t))+'</b></span>';
  document.body.appendChild(d);requestAnimationFrame(function(){d.classList.add("on")});
  clearTimeout(banner.t);banner.t=setTimeout(function(){d.classList.remove("on");setTimeout(function(){d.remove()},300)},m.k?3000:4000);
}
function pingGlow(mid,k){
  openChat(function(){var b=mid?document.querySelector('[data-mid="'+mid+'"]'):null;if(!b){var all=document.querySelectorAll('.cm.st');for(var i=all.length-1;i>=0;i--){if(all[i].innerHTML.indexOf("sk-"+k+'"')>-1){b=all[i];break}}}
    if(!b)return;var st=b.closest&&b.closest(".stack");if(st&&b.classList.contains("cst")&&!st.classList.contains("open")){b=st}var box=$("#cmsgs");if(box)box.scrollTop+=b.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientHeight/2;b.classList.remove("glow");void b.offsetWidth;b.classList.add("glow");setTimeout(function(){b.classList.remove("glow")},6000)});
}
function vUs(){
  return topBar()+'<div class="pg scroll" id="pg"><div class="usfold solo">'+
   '<div class="cvwrap"><section id="sbslot" aria-label="Our shared canvas"></section><span class="cvlive"><i></i>Shared</span></div>'+
   '<div class="nwrap">'+nudgeHtml()+'<button class="nchat'+(S.chatOpen?" on":"")+'" data-act="chat" aria-expanded="'+!!S.chatOpen+'" aria-controls="uschat" aria-label="Chat with '+esc(S.pt)+'">'+IC.chat+dotHtml(HumRoom.unread())+'</button></div>'+
   (S.chatOpen?chatHtml():'')+'</div></div>';
}
function vTasks(){return topBar()+HumCal.view()}

/* ---------- Activities ---------- */
var GAMES=[],CLEAN=[];
var SECS=[["spark","Spark","Small sweet things, sent in a tap."],["plans","Plans","Trips and dates, sorted by when."],["cozy","Cozy","Slow, warm, yours."],["play","Play","Games for two, in your own time."],["intimacy","Intimacy","Just for the two of you."],["cool","Cool Down","For when it's heated."]],CATMAP={letters:"cozy",guess:"play",arcade:"play",lifestyle:"plans"};
/* App tiles: tiles/<name>_day.webp and _night.webp follow the clock, like Our Balcony. The three evening ones look the same all day. Status badges are kept. */
var TILES={"Micro-dates":"microdate","Compliments":"compliments","Thank-you Jar":"jar","Travel Plans":"travel","Date Plans":"dates","Open When":"openwhen","Adjust Maadi":"adjust","Do you know me?":"qcards","Meet Halfway":"maze","Piece of Us":"jigsaw","Night School":"nightschool!","Desire Deck":"desire!","Boundary Builder":"boundary","Mood Nudge":"mood!","Anger Translator":"anger","Our Balcony":"balcony"};
function tileIcon(g){var n=TILES[g.title],ic=g.icon||"";if(!n)return ic;var h=new Date().getHours(),k=n.slice(-1)==="!"?n.slice(0,-1)+"_night":n+(h>=19||h<6?"_night":"_day"),st=ic.indexOf('<span class="gbs">');return '<img class="axtile" src="tiles/'+k+'.webp" alt="" draggable="false">'+(st>-1?ic.slice(st):"")}
function gameTile(g,i,extra){var lock=false;
  return '<button class="gi sq '+(extra?extra+" ":"")+(g.soon?"soon ":"")+(g.tint||"tb")+(lock?" lk":"")+'" data-act="game" data-v="'+i+'" aria-label="'+esc(g.title)+(lock?", locked, 18 plus":"")+'"><span class="gic">'+(lock?IC.lock:(tileIcon(g)||'<svg viewBox="0 0 52 52" aria-hidden="true">'+ART[i%ART.length]+'</svg>'))+'</span><b>'+esc(g.title)+'</b></button>'}
/* the two you open most on this phone, and one you haven't tried */
var OPENS={};try{OPENS=JSON.parse(localStorage.getItem("humdum-opens"))||{}}catch(e){}
function suggested(){
  var ok=GAMES.map(function(g,i){return {g:g,i:i}}).filter(function(o){return !o.g.soon&&!o.g.priv&&o.g.cat!=="store"});
  var top=ok.filter(function(o){return OPENS[o.g.title]}).sort(function(a,b){return OPENS[b.g.title]-OPENS[a.g.title]}).slice(0,2);
  ["Micro-dates","Do you know me?","Open When"].forEach(function(t){if(top.length<2){var o=ok.filter(function(x){return x.g.title===t&&top.indexOf(x)<0})[0];if(o)top.push(o)}});
  var fresh=ok.filter(function(o){return !OPENS[o.g.title]&&top.indexOf(o)<0});
  return {top:top,fresh:fresh.length?fresh[new Date().getDate()%fresh.length]:null}}
function vPlay(){
  var sg=suggested(),body='<section class="hs sugg"><div class="hh"><span>Suggested</span></div><div class="ggrid">'+sg.top.map(function(o){return gameTile(o.g,o.i)}).join("")+(sg.fresh?gameTile(sg.fresh.g,sg.fresh.i,"try"):"")+'</div></section>';
  SECS.forEach(function(sc){
    var list=GAMES.map(function(g,i){return {g:g,i:i}}).filter(function(o){return (CATMAP[o.g.cat]||o.g.cat)===sc[0]}).sort(function(a,b){return ((a.g.soon?100:0)+(a.g.ord||0))-((b.g.soon?100:0)+(b.g.ord||0))||a.i-b.i}).map(function(o){return gameTile(o.g,o.i)}).join("");
    if(list)body+='<section class="hs"><div class="hh"><span>'+sc[1]+'</span></div><div class="ggrid">'+list+'</div></section>';
  });
  return topBar()+'<div class="pg scroll" id="pg" style="padding-top:0">'+body+'</div>';
}
/* a bare count per couple, nothing about who; Night School is never counted */
var TRACK={"Adjust Maadi":"open_adjust","Mood Nudge":"open_mood","Anger Translator":"open_translator"};
function openGame(i){
  var g=GAMES[i];if(!g)return;
  if(g.soon){toast(g.title+" is coming soon.");return}
  CLEAN=[];S.game=i;if(!g.priv&&g.cat!=="store"){OPENS[g.title]=(OPENS[g.title]||0)+1;try{localStorage.setItem("humdum-opens",JSON.stringify(OPENS))}catch(e){}}
  if(TRACK[g.title])HumRoom.track(TRACK[g.title]);
  $("#gameroot").innerHTML='<div class="og" role="dialog" aria-modal="true" aria-label="'+esc(g.title)+'"><div class="oghd"><div><b>'+esc(g.title)+'</b></div></div><div class="ogst" id="gstage"></div></div>';
  try{g.mount($("#gstage"),API)}catch(e){$("#gstage").textContent="This game could not start."}
  updClosers();
}
/* RET: an activity opened from inside another (the jar and the pot stand on the balcony); back returns there */
var RET=null;
function closeGame(){var ret=RET;RET=null;S.game=null;var c=CLEAN;CLEAN=[];c.forEach(function(f){try{f()}catch(e){}});$("#gameroot").innerHTML="";render();if(ret)openGame(gameByTitle(ret))}
function clearSheets(){document.querySelectorAll(".axs").forEach(function(x){x.remove()})}
/* what an activity may use. say() sends a real chat message. */
var API={onClose:function(f){CLEAN.push(f)},toast:toast,close:closeGame,$:$,esc:esc,IC:IC,refresh:render,
 go:function(t){var i=gameByTitle(t);if(i<0)return;RET=null;clearSheets();if(S.game!=null)closeGame();S.sheet=false;if(S.page!=="play"){S.page="play";render()}openGame(i)},
 page:function(p){RET=null;clearSheets();if(S.game!=null)closeGame();S.sheet=false;S.page=p;render()},
 open:function(t,from){var i=gameByTitle(t);if(i<0)return;closeGame();openGame(i);RET=from},
 /* a card over everything; the back pill, the system back and a tap outside close it */
 sheet:function(html){var d=document.createElement("div");d.className="axs";d.innerHTML='<div class="axs-card" role="dialog" aria-modal="true">'+html+'</div>';document.body.appendChild(d);d.addEventListener("click",function(e){if(e.target===d)d.remove()});return d},
 clearSheets:clearSheets,
 pin:function(t,by){HumScrap.note(t,by)},
 /* the plain words for why the room said no */
 why:function(e){var c=e&&e.message;toast(c==="offline"?"You\u2019re offline. Try again in a moment.":c==="too_many"?"There\u2019s no room for more here.":"That didn\u2019t work. Try again.")},
 say:function(t){HumRoom.post({t:t})},
 report:function(kind,id){reportSheet(kind,id)},
 info:function(){return {me:S.me,pt:S.pt}},me:function(){return S.me},pt:function(){return S.pt},adult:function(){return true},
 ownsPack:function(id){return owned().packs.indexOf(id)>-1},buyPack:function(id){var o=owned();if(o.packs.indexOf(id)<0){o.packs.push(id);save();HumRoom.track("add_pack")}}};
GAMES.push({ord:5,title:"Adjust Maadi",sub:"Fit everything in. Five minutes, a cup of chai, no losing.",cat:"cozy",tint:"tb",
 icon:'<img class="axtile" src="adjust/backdrops/kitchen.webp" alt=""><img class="amtile" src="adjust/sprites/kitchen_atta-tin_2x2.webp" alt="">',
 mount:function(el,A){el.classList.add("frame");el.innerHTML='<iframe class="amframe" src="adjust/index.html" title="Adjust Maadi"></iframe>';var f=el.querySelector("iframe");
  f.addEventListener("load",function(){try{var mode=document.documentElement.getAttribute("data-mode");f.contentDocument.documentElement.setAttribute("data-theme",mode==="dusk"?"dark":"light")}catch(e){}});
  A.onClose(function(){el.classList.remove("frame")})}});
/* ---------- Store: Themes and Stickers ---------- */
function openStore(){var gi=gameByTitle("Theme store");if(gi>-1)openGame(gi)}
function price(n){return n?"\u20b9"+n:"Free"}
GAMES.push({title:"Theme store",sub:"",cat:"store",tint:"tb",mount:function(el,A){
  var preview=null;
  A.onClose(function(){applyTheme()});
  function swatch(t){return '<span class="tsprev" style="--a:'+t.sw[0]+';--b:'+t.sw[1]+';--c:'+t.sw[2]+'"><i></i><i></i><i></i></span>'}
  function paint(){var o=owned(),cur=preview||S.skin||"none";
   el.innerHTML='<div class="store"><div class="stgrid">'+HD_STORE.THEMES.map(function(t){var own=o.themes.indexOf(t.id)>-1,on=(S.skin||"none")===t.id;
     return '<div class="stc'+(cur===t.id?" pv":"")+'"><button class="stprev" data-st="try" data-v="'+t.id+'" aria-label="Preview '+esc(t.name)+'">'+swatch(t)+'</button><b>'+esc(t.name)+'</b>'+
     (on?'<span class="stown">In use</span>':own?'<button class="btn sm" data-st="apply" data-v="'+t.id+'">Use</button>':'<button class="btn sm" data-st="buyt" data-v="'+t.id+'">Get '+price(t.price)+'</button>')+'</div>'}).join("")+
    '</div><p class="hint stnote">Test version: no payment is taken.</p></div>';
  }
  paint();
  el.addEventListener("click",function(e){var b=e.target.closest("[data-st]");if(!b)return;var a=b.getAttribute("data-st"),v=b.getAttribute("data-v"),o=owned();
   if(a==="try"){preview=v;if(v==="none")document.documentElement.removeAttribute("data-skin");else document.documentElement.setAttribute("data-skin",v);paint();return}
   if(a==="buyt"){if(o.themes.indexOf(v)<0)o.themes.push(v);S.skin=v;preview=null;save();applyTheme();HumRoom.track("add_theme");A.toast("Theme added and switched on.");paint();return}
   if(a==="apply"){S.skin=v;preview=null;save();applyTheme();paint();return}
  });
}});
window.Humdum={registerGame:function(g){GAMES.push(g);if(S.page==="play")render()},api:API};

/* ---------- shell ---------- */
function topBar(){return '<header class="top"><button class="brand" data-act="page" data-v="us" aria-label="Humdum, go to Us"><i>HUM</i><i>DUM</i></button><span class="tsep" aria-hidden="true"></span><span class="twho">'+esc(S.me)+' &amp; '+esc(S.pt)+'</span><button class="iconb" data-act="profile" aria-label="Settings">'+IC.user+'</button></header>'}
var NAV=[["play","Activities"],["us","Us"],["tasks","Calendar"]];
function navHtml(){return NAV.map(function(n){return '<button data-act="page" data-v="'+n[0]+'" aria-label="'+n[1]+'"'+(S.page===n[0]?' aria-current="page"':"")+'>'+IC[n[0]]+'</button>'}).join("")}
function sheetHtml(){
  if(!S.sheet)return "";
  return '<div class="scrim" data-act="sheet-close"><div class="sheet" role="dialog" aria-modal="true" aria-label="Profile and settings" data-stop="1"><div class="shtop"><h2>Settings</h2></div>'+
   '<div class="sec"><span class="k">Your name</span><input class="input" id="nameMe" maxlength="40" autocomplete="given-name" value="'+esc(S.meFull)+'" aria-label="Your name"></div>'+
   '<div class="sec"><span class="k">Together since</span><input class="input" id="since" type="date" value="'+esc(HumRoom.canvas.since()||"")+'" aria-label="Together since"></div>'+
   '<div class="sec"><span class="k">Look and sound</span><div class="lookrow"><div class="tog" role="group" aria-label="Theme">'+[["auto","Auto"],["dawn","Light"],["dusk","Dark"],["custom","Custom"]].map(function(t){return t[0]==="custom"?'<button data-act="themestore" aria-haspopup="dialog">Custom</button>':'<button data-act="theme" data-v="'+t[0]+'" aria-pressed="'+(S.theme===t[0])+'">'+t[1]+'</button>'}).join("")+'</div>'+
   '<button class="musicb'+(S.music?" on":"")+'" data-act="music" role="switch" aria-checked="'+!!S.music+'" aria-label="Background music" title="'+(S.music?"Music is on":"Music is off")+'">'+(S.music?IC.note:IC.noteOff)+'<i class="eq" aria-hidden="true"><b></b><b></b><b></b><b></b></i></button></div></div>'+
   '<div class="sec"><span class="k">Handedness</span><div class="tog" role="group" aria-label="Handedness">'+[["l","Left"],["r","Right"]].map(function(h){return '<button data-act="hand" data-v="'+h[0]+'" aria-pressed="'+((S.hand||"r")===h[0])+'">'+h[1]+'</button>'}).join("")+'</div></div>'+
   '<div class="sec"><span class="k">Notifications</span><div class="tog" role="group" aria-label="Notifications on this phone">'+[["on","On"],["off","Off"]].map(function(t){return '<button data-act="push" data-v="'+t[0]+'" aria-pressed="'+((HumPush.state()==="on"?"on":"off")===t[0])+'">'+t[1]+'</button>'}).join("")+(HumPush.state()==="on"?'<button data-act="pushtest">Test</button>':'')+'</div></div>'+
   '<div class="sec"><span class="k">Quiet hours</span><div class="qrow"><div class="tog" role="group" aria-label="Quiet hours">'+[["on","On"],["off","Off"]].map(function(t){return '<button data-act="quiet" data-v="'+t[0]+'" aria-pressed="'+(quiet().on===(t[0]==="on"))+'">'+t[1]+'</button>'}).join("")+'</div>'+
    (quiet().on?'<span class="qt"><input class="input" type="time" id="qfrom" value="'+quiet().from+'" aria-label="Quiet from"><i>to</i><input class="input" type="time" id="qto" value="'+quiet().to+'" aria-label="Quiet until"></span>':'')+'</div></div>'+
   '<div class="sec"><span class="k">Your data</span><div class="drow"><button class="btn sm ghost" data-act="keep">Save my things</button><button class="btn sm ghost" data-act="report">Report a problem</button><button class="btn sm ghost" data-act="unlink">Unlink</button><button class="btn sm ghost" data-act="delme">Delete my account</button></div></div>'+
   '<div class="sec setend"><button class="btn sm ghost" data-act="signout">Sign out</button>'+(ME.isAdmin?'<a class="btn sm ghost" href="/admin">Admin</a>':'')+'<span class="legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a></span></div>'+
   '</div></div>';
}
var scrollKeep={};
function closersOn(){return !!(S.sheet||S.game!=null||(S.page==="us"&&S.chatOpen)||document.querySelector(".axs"))}
function updClosers(){var c=$("#closers");if(!c){c=document.createElement("div");c.id="closers";c.innerHTML='<button class="backb" data-act="closeall">back</button>';document.body.appendChild(c)}
  c.classList.toggle("lefty",S.hand==="l");paintClosers();hSoon()}
function paintClosers(){var c=$("#closers");if(c)c.classList.toggle("on",closersOn());document.body.classList.toggle("ovl",S.game!=null||!!S.sheet||!!document.querySelector(".axs"))}
/* system back: every open layer gets a history entry, so Android back / iOS edge-swipe close the top layer */
var hDepth=0,hSkip=0,hQ=false,IS_ANDROID=/Android/i.test(navigator.userAgent);
function layerDepth(){return document.querySelectorAll(".axs").length+HumScrap.depth()+(S.sheet?1:0)+(S.game!=null?1:0)+(S.page==="us"&&S.chatOpen?1:0)}
function hSync(){hQ=false;paintClosers();var d=layerDepth();
  while(hDepth<d){try{history.pushState({hd:hDepth+1},"")}catch(e){}hDepth++}
  if(hDepth>d){var n=hDepth-d;hDepth=d;hSkip++;try{history.go(-n)}catch(e){hSkip--}}}
function hSoon(){if(!hQ){hQ=true;Promise.resolve().then(hSync)}}
window.addEventListener("popstate",function(){if(hSkip>0){hSkip--;return}if(hDepth>0){hDepth--;closeTop();hSoon()}});
new MutationObserver(function(m){for(var i=0;i<m.length;i++){var l=[].concat([].slice.call(m[i].addedNodes),[].slice.call(m[i].removedNodes));for(var j=0;j<l.length;j++){var x=l[j];if(x.nodeType===1&&(/\b(axs|sbscrim|sc|te)\b/.test(x.className)||x.querySelector&&x.querySelector(".axs"))){hSoon();return}}}}).observe(document.body,{childList:true,subtree:true});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&layerDepth()){closeTop()}});
if(IS_ANDROID)document.documentElement.classList.add("andr");window.__hd={d:layerDepth,h:function(){return hDepth},close:function(){closeTop()}};
function closeTop(){if(HumScrap.back())return;var sub=document.querySelectorAll(".axs");if(sub.length){sub[sub.length-1].remove();return}
  if(S.sheet){S.sheet=false;render();return}if(S.game!=null){var tg=GAMES[S.game];if(tg&&tg.back&&tg.back())return;closeGame();return}if(S.chatOpen){S.chatOpen=false;render();return}}
function render(){
  var old=$("#pg"),pos=old?old.scrollTop:0,keep=scrollKeep.page,ci=$("#cin"),draft=ci?ci.value:"",box=$("#cmsgs"),low=!box||box.scrollHeight-box.scrollTop-box.clientHeight<60,btop=box?box.scrollTop:0;
  var cal=S.page==="tasks"&&keep==="tasks"?HumCal.keep():null;
  $("#view").innerHTML=S.page==="us"?vUs():S.page==="play"?vPlay():vTasks();$("#nav").innerHTML=navHtml();$("#sheetroot").innerHTML=sheetHtml();
  var pg=$("#pg");if(pg&&keep===S.page)pg.scrollTop=pos;
  scrollKeep.page=S.page;save();if(S.page==="tasks")HumCal.after(cal);
  /* a half-typed message and the place in the thread survive a redraw */
  ci=$("#cin");if(ci){ci.value=draft;box=$("#cmsgs");box.scrollTop=low?box.scrollHeight:btop;chatAfter()}
  HumScrap[S.page==="us"?"attach":"detach"]($("#sbslot"));
  updClosers();
}

/* ---------- events ---------- */
function gameByTitle(t){for(var i=0;i<GAMES.length;i++)if(GAMES[i].title===t)return i;return -1}
document.addEventListener("click",function(e){
  var el=e.target.closest("[data-act]");if(!el)return;
  var a=el.getAttribute("data-act"),v=el.getAttribute("data-v");
  if(a==="sheet-close"&&el.classList.contains("scrim")&&e.target!==el)return;
  switch(a){
   case "page":if(v==="tasks"&&S.page==="tasks"&&S.game==null)HumCal.home(),scrollKeep.page=null;API.page(v);navShow();return;
   case "nudge":nudgeGo();return;
   case "cal-day":case "cal-cat":case "cal-tick":case "cal-own":case "cal-open":HumCal.act(a,v);return;
   case "navpeek":navShow();return;
   case "ping":(function(){if(!(S.page==="us"&&S.chatOpen))openChat();var m=chatPush({k:v}),b=document.querySelector('[data-mid="'+m.id+'"]');if(b)b.classList.add("sent")})();return;
   case "pban":(function(){var bn=document.getElementById("pban"),m=HumRoom.get(v);if(bn)bn.remove();API.page("us");if(m&&m.k)pingGlow(v,m.k);else openChat()})();return;
   case "profile":S.sheet=true;render();return;
   case "sheet-close":S.sheet=false;render();return;
   case "theme":S.theme=v;applyTheme();render();return;
   case "chat":if(S.chatOpen){S.chatOpen=false;render()}else openChat();return;
   case "hand":S.hand=v;render();return;
   case "themestore":S.sheet=false;render();openStore();return;
   case "quick":S.quick=!S.quick;if(!S.quick)S.stkOpen=false;render();return;
   case "signout":signOut();return;
   case "pushtest":pushOn();return;
   case "push":if(v==="on")pushOn();else HumPush.off().then(render,function(){toast("That didn\u2019t work. Try again.")});return;
   case "quiet":S.quiet=Object.assign({},quiet(),{on:v==="on"});render();return;
   case "keep":keepSheet();return;
   case "report":reportSheet("app");return;
   case "unlink":unlinkSheet();return;
   case "delme":deleteSheet();return;
   case "stkdrawer":S.stkOpen=!S.stkOpen;render();(function(){var c=$("#uschat");if(c)c.scrollIntoView({block:"end",behavior:"smooth"})})();return;
   case "unreact":react(v,"me",null);return;
   case "stkstack":(function(){S.stkOpenStacks=S.stkOpenStacks||{};if(S.stkOpenStacks[v])delete S.stkOpenStacks[v];else S.stkOpenStacks[v]=1;var b=$("#cmsgs"),k=b?b.scrollTop:0;if(b){b.innerHTML=msgsHtml();b.scrollTop=k}})();return;
   case "stkcat":S.stkCat=v;render();(function(){var c=document.querySelector('.cdcats [aria-selected="true"]');if(c)c.scrollIntoView({inline:"center",block:"nearest"});var u=$("#uschat");if(u)u.scrollIntoView({block:"end"})})();return;
   case "stklock":(function(){var pk=HD_STORE.pack(HD_STORE.packOf(v));toast("Get "+pk.name+" ("+price(pk.price)+") to send this one.")})();return;
   case "buypk":(function(){var o=owned(),pk=HD_STORE.pack(v);if(o.packs.indexOf(v)<0)o.packs.push(v);S.stkCat=v;HumRoom.track("add_pack");toast(pk.name+" added. Free during the test.");render()})();return;
   case "fav":(function(){var f=favs(),i=f.indexOf(v);if(i>-1){if(f.length<=1){toast("Keep at least one favourite.");return}f.splice(i,1)}else{f.unshift(v);toast("Starred. It's on your bar now.")}S.favs=f;render()})();return;
   case "music":S.music=!S.music;if(window.HumMusic)HumMusic.set(S.music);render();return;
   case "game":openGame(+v);return;
   case "closeall":closeTop();return;
  }
});
document.addEventListener("change",function(e){
  if(e.target.id==="since"){if(e.target.value)HumRoom.canvas.setSince(e.target.value);return}
  if(e.target.id==="qfrom"||e.target.id==="qto"){if(/^\d\d:\d\d$/.test(e.target.value)){var qh=Object.assign({},quiet());qh[e.target.id==="qfrom"?"from":"to"]=e.target.value;S.quiet=qh;save()}return}
  if(e.target.id!=="nameMe")return;var v=e.target.value.trim();if(!v||v===S.meFull){e.target.value=S.meFull;return}
  post("/api/profile/name",{name:v}).then(function(r){if(!r.okHttp){toast(r.message||"Couldn't save your name.");return}S.meFull=v;S.me=first(v);render()},function(){toast("You're offline. Try again in a moment.")});
});
document.addEventListener("keydown",function(e){if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("nbox")){e.preventDefault();nudgeGo()}});
/* nav shows on scroll, then tucks itself away */
var navT;function navShow(){var n=$("#nav");if(!n)return;n.classList.remove("hid");document.body.classList.add("navon");$("#navpeek").classList.remove("on");clearTimeout(navT);navT=setTimeout(navHide,2600)}
function navHide(){return;var n=$("#nav");if(n.matches(":focus-within")||n.matches(":hover")){navT=setTimeout(navHide,1500);return}n.classList.add("hid");document.body.classList.remove("navon");$("#navpeek").classList.add("on")}
document.addEventListener("scroll",navShow,true);addEventListener("wheel",navShow,{passive:true});
/* nudges: the current one slides up and out, the next rises in from below */
var RM=matchMedia("(prefers-reduced-motion: reduce)");
setInterval(function(){var box=document.getElementById("nin");if(!box||document.hidden||NUD.length<2)return;
  nIdx=(nIdx+1)%NUD.length;var old=box.querySelector(".nmsg:not(.out)");box.insertAdjacentHTML("beforeend",nMsg(NUD[nIdx]));var nw=box.lastElementChild;
  if(RM.matches){if(old)old.remove();return}
  nw.classList.add("in");void nw.offsetWidth;requestAnimationFrame(function(){nw.classList.remove("in");if(old){old.classList.add("out");setTimeout(function(){old.remove()},600)}});
},6500);
/* swipe left or right anywhere on a page to move to the next tab */
var sw=null;
function swBlocked(t){
  if(S.sheet||S.game!=null||document.querySelector(".sc,.te,.sbscrim"))return true;
  if(t.closest(".sbit,.sbbar,.sbboard.sel,input,textarea,select,[contenteditable]"))return true;
  for(var el=t;el&&el.id!=="view";el=el.parentElement){var cs=getComputedStyle(el);if(el.scrollWidth>el.clientWidth+2&&/(auto|scroll)/.test(cs.overflowX))return true}
  return false;
}
var VW=document.getElementById("view");
VW.addEventListener("touchstart",function(e){if(e.touches.length!==1||swBlocked(e.target)){sw=null;return}var t=e.touches[0];sw={x:t.clientX,y:t.clientY,t:Date.now()}},{passive:true});
VW.addEventListener("touchend",function(e){if(!sw)return;var t=e.changedTouches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y,dt=Date.now()-sw.t;sw=null;
  if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.6||dt>700)return;
  var i=NAV.map(function(n){return n[0]}).indexOf(S.page),j=i+(dx<0?1:-1);if(j<0||j>=NAV.length)return;
  S.page=NAV[j][0];render();navShow();VW.classList.remove("swl","swr");void VW.offsetWidth;VW.classList.add(dx<0?"swl":"swr");
},{passive:true});
VW.addEventListener("animationend",function(){VW.classList.remove("swl","swr")});

/* ---------- start ---------- */
function first(n){return (n||"").trim().split(/\s+/)[0]||""}
function leave(){HumRoom.stop();location.replace("/")}
function signOut(){
  pushSettings();
  /* this phone must not go on hearing about someone who has left it */
  HumPush.off().catch(function(){}).then(function(){return post("/api/auth/sign-out",{})}).then(function(r){
    if(!r.okHttp){toast("Couldn't sign out. Try again.");return}
    /* leave nothing personal on a shared phone */
    ME=null;HumWipe();
    leave();
  },function(){toast("You're offline. Try again in a moment.")});
}
/* ---------- notifications, your data, unlinking, reporting ---------- */
function quiet(){return S.quiet||{on:true,from:"23:00",to:"07:00"}}
function pushOn(){
  var s=HumPush.state();
  if(s==="home"){toast("Add Humdum to your Home Screen, then turn this on there.");return}
  if(s==="none"){toast("This browser can\u2019t show notifications.");return}
  if(s==="blocked"){toast("Notifications are blocked for Humdum in your browser\u2019s settings.");return}
  HumPush.on().then(function(r){render();
    toast(!r.sent?"The test didn\u2019t go through ("+((r.why||[])[0]||"no answer")+"). Try Off, then On.":r.quiet?"Test sent. The rest waits until quiet hours end at "+HumCal.clk(r.quiet)+".":"Test sent. If nothing shows, allow notifications for this browser in your phone\u2019s settings.",null,6000)},function(e){render();toast(e&&e.message==="blocked"?"Notifications stayed off.":(e&&e.say)||"That didn\u2019t work. Try again.")})}
function ask(title,body){return API.sheet('<div class="axs-hd"><b>'+title+'</b></div>'+body)}
function keepSheet(){
  var m=ask("Save my things",'<p class="cpar">A zip file with everything you added: messages, photos, plans, letters and notes.</p><button class="btn" id="kpgo">Save to this phone</button>'),b=$("#kpgo",m);
  b.onclick=function(){b.disabled=true;b.textContent="Getting your things\u2026";
    HumKeep.save(ME.couple.id,function(i,n){if(n)b.textContent="Photos and videos: "+i+" of "+n}).then(function(){m.remove();toast("Saved to your downloads.")},function(){b.disabled=false;b.textContent="Save to this phone";toast("That didn\u2019t work. Try again.")})}}
function unlinkSheet(){
  var m=ask("Unlink from "+esc(S.pt)+"?",'<p class="cpar">Your shared space closes for both of you, now. It can\u2019t be reopened. You can each save your own things for 30 days, then it is erased.</p><button class="btn" id="ulgo">Unlink</button><button class="btn ghost" id="ulkeep">Save my things first</button>'),b=$("#ulgo",m);
  $("#ulkeep",m).onclick=function(){m.remove();keepSheet()};
  b.onclick=function(){if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Yes, unlink us";return}
    b.disabled=true;post("/api/couple/unlink",{confirm:"UNLINK"}).then(function(r){if(!r.okHttp)throw 0;leave()}).catch(function(){b.disabled=false;toast("That didn\u2019t work. Try again.")})}}
function deleteSheet(){
  var m=ask("Delete my account",'<p class="cpar">This erases your account and everything you added, and unlinks you from '+esc(S.pt)+'. It can\u2019t be undone. '+esc(S.pt)+' has 30 days to save their own things.</p><input class="input" id="dlin" autocapitalize="characters" autocomplete="off" placeholder="Type DELETE" aria-label="Type DELETE to confirm"><button class="btn" id="dlgo" disabled>Delete everything</button><button class="btn ghost" id="dlkeep">Save my things first</button>'),b=$("#dlgo",m),i=$("#dlin",m);
  $("#dlkeep",m).onclick=function(){m.remove();keepSheet()};
  i.oninput=function(){b.disabled=i.value.trim().toUpperCase()!=="DELETE"};
  b.onclick=function(){b.disabled=true;b.textContent="Deleting\u2026";HumRoom.stop();HumDelete().then(function(){ME=null;location.replace("/?deleted=1")},function(){b.disabled=false;b.textContent="Delete everything";toast("That didn\u2019t work. Try again.")})}}
var WHYS=[["unsafe","I feel unsafe"],["harass","Threats or harassment"],["intimate","Intimate image I didn\u2019t agree to"],["other","Something else"]];
function reportSheet(kind,id){
  var app=kind==="app",R=app?[["bug","Something is broken"]].concat(WHYS):WHYS,pick=app?"bug":null;
  var m=ask(app?"Report a problem":"Report this",'<div class="chipsel" role="group" aria-label="What is wrong">'+R.map(function(w){return '<button data-w="'+w[0]+'" aria-pressed="'+(pick===w[0])+'">'+w[1]+'</button>'}).join("")+'</div>'+
    '<p class="cpar rphelp" hidden>In danger now? Call <a href="tel:112">112</a>. Women\u2019s helpline: <a href="tel:181">181</a>.</p>'+
    '<textarea class="input" id="rpnote" maxlength="1000" rows="3" placeholder="What happened?" aria-label="What happened?"></textarea>'+
    '<p class="cpar">'+(app?'':'A copy goes to the Humdum team. ')+esc(S.pt)+' isn\u2019t told.</p><button class="btn" id="rpgo">Send report</button>'),b=$("#rpgo",m);
  function can(){b.disabled=!pick||(app&&!$("#rpnote",m).value.trim())}can();
  $("#rpnote",m).oninput=can;
  m.addEventListener("click",function(e){var w=e.target.closest("[data-w]");if(!w)return;pick=w.getAttribute("data-w");m.querySelectorAll("[data-w]").forEach(function(x){x.setAttribute("aria-pressed",String(x===w))});$(".rphelp",m).hidden=pick!=="unsafe"&&pick!=="harass";can()});
  b.onclick=function(){b.disabled=true;var o={kind:kind,reason:pick,note:$("#rpnote",m).value.trim()};if(id)o.id=id;
    post("/api/report",o).then(function(r){if(r.okHttp){m.remove();toast("Report sent. Thank you.")}else{can();toast(r.message||"That didn\u2019t send. Try again.")}},function(){can();toast("You\u2019re offline. Try again in a moment.")})}}
/* a tapped notification says where to go */
function goTo(g){if(!ME||!g)return;clearSheets();S.sheet=false;if(g==="chat"){if(S.game!=null)closeGame();openChat()}else if(g==="us"||g==="tasks")API.page(g);else if(gameByTitle(g)>-1)API.go(g)}
if("serviceWorker" in navigator)navigator.serviceWorker.addEventListener("message",function(e){if(e.data&&e.data.go)goTo(e.data.go)});

/* what the room tells us */
var ON={
  message:function(m){typingOn=false;paintStatus();
    if(chatVisible()){HumRoom.markSeen();paintMsgs(m.who==="me",m.id);return}
    paintMsgs(false);if(m.who==="pt"){paintUnread();if(!document.hidden)banner(m)}},
  sent:function(){paintMsgs()},
  failed:function(code){paintMsgs();toast(code==="too_long"?"That message is too long.":"That didn't send. Try again.")},
  synced:function(fresh){paintMsgs();if(chatVisible())HumRoom.markSeen();else if(fresh.length)paintUnread()},
  react:function(m,who,k){paintMsgs();if(who==="pt"&&k){popReact(m.id,"pt",k);if(!chatVisible()&&!document.hidden)toast(S.pt+" reacted: "+pingLabel(k))}},
  typing:function(){typingOn=true;paintStatus();clearTimeout(typingT);typingT=setTimeout(function(){typingOn=false;paintStatus()},4000)},
  presence:paintStatus,
  seen:paintUnread,
  name:function(who,n){if(who==="me"){S.meFull=n;S.me=first(n)}else S.pt=first(n);if(!S.sheet)render()},
  link:function(up){clearTimeout(linkT);if(up){linkSlow=false;paintStatus()}else linkT=setTimeout(function(){linkSlow=true;paintStatus()},2500)},
  awake:function(){applyTheme();HumCal.wake();soonDraw();if(chatVisible()){HumRoom.markSeen();paintUnread()}},
  canvas:function(what,id,mine){
    if(!ME)return;
    HumScrap.change(what,id);
    if(what==="new"&&!mine){var i=HumRoom.canvas.get(id);if(i&&i.by!==ME.user.id&&!document.hidden&&(S.page!=="us"||S.game!=null||chatVisible()))toast(S.pt+" pinned "+PINNED[i.type]+".");markCanvas()}
    paintNudge()},
  canvasError:function(code){toast(code==="canvas_full"?"The canvas is full. Remove something first.":"That didn't save. Try again.")},
  /* a shared record changed: say what the partner did, and redraw what shows it */
  rec:function(r,old,mine){
    if(!ME)return;
    if(!mine&&!document.hidden){var g=S.game!=null?GAMES[S.game]:null,t=!(g&&g.app===r.app)&&news(r,old);if(t)toast(t)}
    soonDraw()},
  recs:function(){if(ME)soonDraw()},
  recError:function(code,app){if(app!=="tick")toast(code==="too_many"?"There\u2019s no room for more here.":code==="bad_media"?"That photo didn\u2019t save. Add it again.":"That didn\u2019t save. Try again.")},
  since:function(){var e=$("#since");if(e)e.value=HumRoom.canvas.since()||""},
  gone:leave,
  doubt:function(){fetch("/api/me",{credentials:"same-origin"}).then(function(r){return r.json()}).then(function(m){if(m.signedIn===false||(m.signedIn&&!(m.couple&&m.couple.paired)))leave()}).catch(function(){})}
};
/* several changes in a row need one redraw */
var drawT=null;
function soonDraw(){clearTimeout(drawT);drawT=setTimeout(function(){if(!ME||S.game!=null)return;if(S.page==="us")paintNudge();else render()},30)}
function news(r,old){
  var pt=S.pt,d=r.data,me=HumRoom.data.me(),his=r.by!==me;
  if(r.gone)return "";
  function more(k){return d[k].filter(function(x){return x.by!==me}).length-(old&&old.data[k]?old.data[k].filter(function(x){return x.by!==me}).length:0)}
  switch(r.app){
    case "task":return old||!his?"":pt+" added: "+d.t;
    case "tick":{var i=HumCal.items(r.id.slice(-10)).filter(function(x){return x.k===r.id})[0];return i&&his?pt+" did it: "+i.t:""}
    case "md":return "Today\u2019s micro-date: "+d.t;
    case "trip":case "date":return old||!his?"":pt+" added "+(d.name||"a photo")+" to "+(r.app==="trip"?"Travel Plans":"Date Plans")+".";
    case "letter":return !old&&his?pt+" sealed a letter for you.":!his&&d.openedAt&&!(old&&old.data.openedAt)?pt+" opened your letter.":"";
    case "round":return !old&&his?pt+" answered 5 for you to guess.":!his&&d.done&&!(old&&old.data.done)?pt+" finished guessing you.":"";
    case "jar":return more("h")>0?pt+" dropped a thank-you in the jar.":"";
    case "pot":return more("h")>0?pt+" planted a compliment.":"";
    case "garden":{var l=d.log.filter(function(x){return x.who!==me&&x.who!=="sys"}).pop(),o=old?old.data.log.filter(function(x){return x.who!==me&&x.who!=="sys"}).pop():null;return l&&(!o||l.t>o.t)?pt+" "+l.txt+".":""}
    case "maze":return d.met&&!(old&&old.data.met)?"You two met in the maze!":"";
    case "jig":return !old&&his?pt+" made you a puzzle.":!his&&d.solved&&!(old&&old.data.solved)?pt+" solved your puzzle.":"";
  }
  return ""}
var PINNED={photo:"a photo",video:"a video",note:"a memory",reminder:"a reminder",sticker:"a sticker"};
/* what the partner pinned since this phone last looked */
function markCanvas(){try{localStorage.setItem("humdum-cv-seen",String(Date.now()))}catch(e){}}
function newPins(){var t=+(localStorage.getItem("humdum-cv-seen")||0),n=t?HumRoom.canvas.items().filter(function(i){return i.by!==ME.user.id&&i.at>t}):[];markCanvas();return n}
function nKey(){return NUD.map(function(n){return n.k+(n.t||n.j)}).join("|")}
function paintNudge(){var o=nKey();NUD=nudges();if(nKey()!==o){nIdx=0;var b=$("#nin");if(b)b.innerHTML=nMsg(NUD[0])}}
function boot(){
  $("#view").innerHTML='<div class="bootp" aria-label="Opening Humdum"><span class="brand"><i>HUM</i><i>DUM</i></span></div>';
  fetch("/api/me",{credentials:"same-origin"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(me){
    /* sign-in, name, age and pairing all live on the front page */
    if(!me.signedIn||!me.adult||!first(me.user.name)||!me.couple||!me.couple.paired){location.replace("/");return}
    Object.keys(me.settings||{}).forEach(function(k){if(SYNCED.indexOf(k)>-1)S[k]=me.settings[k]});
    S.meFull=me.user.name.trim();S.me=first(me.user.name);S.pt=first(me.partner.name)||"Partner";applyTheme();
    return HumRoom.start({me:me.user.id,partner:me.partner.id,couple:me.couple.id},ON).then(function(){
      ME=me;owned();favs();synced=me.settings&&Object.keys(me.settings).length?pickSynced():"";
      render();navShow();HumPush.refresh();
      var to=new URLSearchParams(location.search).get("go");if(to){history.replaceState(history.state,"","/app");goTo(to)}
      var pins=newPins();if(pins.length)setTimeout(function(){toast(S.pt+" pinned "+(pins.length===1?PINNED[pins[0].type]:pins.length+" new things")+".")},900);
      var w=HumRoom.waiting();if(w)setTimeout(function(){if(!chatVisible())banner(w)},1200);
    });
  }).catch(function(){
    $("#view").innerHTML='<div class="bootp"><span class="brand"><i>HUM</i><i>DUM</i></span><p>Can\u2019t connect right now.</p><button class="btn" id="again">Try again</button></div>';
    $("#again").onclick=boot;
  });
}
applyTheme();setInterval(applyTheme,600000);
addEventListener("DOMContentLoaded",boot);
})();
