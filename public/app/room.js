/* The live link to the couple's room: chat, reactions, typing, presence, read position.
   Keeps one WebSocket open while the app is on screen, resends anything that didn't
   arrive, and catches up after a gap. The screen code only calls the functions at the
   bottom and listens through the handlers it passes to start(). */
(function(){
"use strict";
var me,pt,H={},MSGS=[],BY={};          // messages, oldest first; BY: id -> message
var cursor=0,rev=0,seen=0,seenSent=0,older=true,loadingOlder=false;
var ws=null,tries=0,timer=null,beat=null,lastHeard=0,wantOpen=false,hideTimer=null;
var online=[],pulse={stickers:0,partnerFav:null,streak:0};
var OUT=[],OUTK="",REACT={};            // unsent messages (survive a reload), unsent reactions

function saveOut(){try{localStorage.setItem(OUTK,JSON.stringify(OUT))}catch(e){}}
function call(n){if(H[n])H[n].apply(null,[].slice.call(arguments,1))}
function send(o){if(ws&&ws.readyState===1){ws.send(JSON.stringify(o));return true}return false}
function sort(){MSGS.sort(function(a,b){return (a.seq||Infinity)-(b.seq||Infinity)||a.at-b.at})}

/* server message -> the shape the screen draws: {id,who,t|k,at,re} */
function shape(m){
  var o={id:m.id,cid:m.clientId,seq:m.seq,who:m.sender===me?"me":"pt",at:m.createdAt},re={};
  if(m.kind==="sticker")o.k=m.body;else o.t=m.body;
  if(m.re)Object.keys(m.re).forEach(function(u){re[u===me?"me":"pt"]=m.re[u]});
  if(REACT.hasOwnProperty(m.id)){if(REACT[m.id])re.me=REACT[m.id];else delete re.me}
  if(Object.keys(re).length)o.re=re;
  return o;
}
/* add one message; returns it if new to the screen, null if already there */
function take(m){
  if(m.deletedAt||BY[m.id])return null;
  var o=shape(m);
  if(o.who==="me"){
    var n=OUT.length;OUT=OUT.filter(function(x){return x.cid!==o.cid});if(OUT.length!==n)saveOut();
    var p=BY[o.cid];
    if(p){delete BY[o.cid];p.id=o.id;p.seq=o.seq;p.at=o.at;p.pend=false;BY[p.id]=p;sort();call("sent",p,o.cid);return null}
  }
  BY[o.id]=o;MSGS.push(o);return o;
}
function setReact(id,who,k){var m=BY[id];if(!m)return null;m.re=m.re||{};if(k)m.re[who]=k;else delete m.re[who];return m}

function onData(d){
  lastHeard=Date.now();
  switch(d.t){
    case "hello":case "presence":online=d.online||[];call("presence",online.indexOf(pt)>-1);return;
    case "msg":{var o=take(d.m);if(o){sort();call("message",o)}return}
    case "sync":{
      var fresh=d.messages.map(take).filter(Boolean);if(d.messages.length)cursor=Math.max(cursor,d.messages[d.messages.length-1].seq);
      sort();
      (d.reactions||[]).forEach(function(r){if(r.who===me&&REACT.hasOwnProperty(r.id))return;setReact(r.id,r.who===me?"me":"pt",r.k)});
      rev=Math.max(rev,d.rev||0);call("synced",fresh);
      if(d.more)send({t:"sync",afterSeq:cursor,afterRev:rev});
      return}
    case "react":{
      if(d.who===me){if(REACT.hasOwnProperty(d.id)&&REACT[d.id]!==d.k)return;delete REACT[d.id]}
      var m=setReact(d.id,d.who===me?"me":"pt",d.k);if(m)call("react",m,d.who===me?"me":"pt",d.k);return}
    case "typing":if(d.who!==me)call("typing");return;
    case "seen":seen=Math.max(seen,d.seq);seenSent=Math.max(seenSent,d.seq);call("seen");return;
    case "name":call("name",d.who===me?"me":"pt",d.name);return;
    case "error":{
      OUT=OUT.filter(function(x){return x.cid!==d.clientId});saveOut();
      if(BY[d.clientId]){MSGS.splice(MSGS.indexOf(BY[d.clientId]),1);delete BY[d.clientId];call("failed",d.code)}
      return}
  }
}

function connect(){
  clearTimeout(timer);if(!wantOpen||(ws&&ws.readyState<2))return;
  var s=ws=new WebSocket((location.protocol==="https:"?"wss://":"ws://")+location.host+"/api/room/ws");
  s.onopen=function(){
    tries=0;lastHeard=Date.now();
    /* catch up first, then resend; the server ignores a message it already has */
    send({t:"sync",afterSeq:cursor,afterRev:rev});
    OUT.forEach(function(x){send({t:"msg",clientId:x.cid,kind:x.kind,body:x.body})});
    Object.keys(REACT).forEach(function(id){send({t:"react",id:id,k:REACT[id]})});
    if(seen>seenSent&&send({t:"seen",seq:seen}))seenSent=seen;
    call("link",true);
    clearInterval(beat);beat=setInterval(function(){
      if(Date.now()-lastHeard>45e3){drop();return}
      send({t:"ping"})},20e3);
  };
  s.onmessage=function(e){var d;try{d=JSON.parse(e.data)}catch(x){return}onData(d)};
  s.onclose=function(e){
    if(s!==ws)return;ws=null;clearInterval(beat);
    if(e.code===4001){wantOpen=false;call("gone");return}
    if(!wantOpen)return;
    call("link",false);tries++;
    /* repeated refusals can mean signed out or unlinked: ask */
    if(tries%3===0)call("doubt");
    timer=setTimeout(connect,Math.min(20e3,600*Math.pow(2,Math.min(tries,5)))*(.7+Math.random()*.6));
  };
}
/* a dead connection may take minutes to report itself closed, so let go of it now */
function drop(){var s=ws;ws=null;clearInterval(beat);if(s){s.onclose=s.onmessage=null;try{s.close()}catch(e){}}call("link",false);if(wantOpen)connect()}

document.addEventListener("visibilitychange",function(){
  if(!me)return;clearTimeout(hideTimer);
  if(document.hidden){hideTimer=setTimeout(function(){if(document.hidden&&wantOpen){wantOpen=false;clearTimeout(timer);clearInterval(beat);var s=ws;ws=null;if(s){s.onclose=null;s.close(1000,"away")}}},20e3);return}
  wantOpen=true;if(ws&&ws.readyState===1&&Date.now()-lastHeard>30e3)drop();else connect();
  call("awake");
});
addEventListener("online",function(){if(me&&wantOpen){tries=0;if(!ws)connect()}});

window.HumRoom={
  /* opts: {me,partner,couple} ids. Resolves once the latest messages are in. */
  start:function(opts,handlers){
    me=opts.me;pt=opts.partner;H=handlers;OUTK="humdum-out-"+opts.couple+"-"+me;
    try{OUT=JSON.parse(localStorage.getItem(OUTK))||[]}catch(e){OUT=[]}
    return fetch("/api/room/open",{credentials:"same-origin"}).then(function(r){if(!r.ok)throw new Error("open "+r.status);return r.json()}).then(function(d){
      d.messages.slice().reverse().forEach(take);
      cursor=d.messages.length?d.messages[0].seq:0;rev=d.rev;seen=seenSent=d.seen;pulse=d.pulse;older=d.messages.length===50;
      OUT.forEach(function(x){var m={id:x.cid,cid:x.cid,who:"me",at:x.at,pend:true};m[x.kind==="sticker"?"k":"t"]=x.body;BY[m.id]=m;MSGS.push(m)});
      sort();wantOpen=true;connect();
    });
  },
  list:function(){return MSGS},
  get:function(id){return BY[id]},
  /* m: {t:"text"} or {k:"sticker"}. Shows at once, sends now or when the link is back. */
  post:function(m){
    var cid=crypto.randomUUID(),o={id:cid,cid:cid,who:"me",at:Date.now(),pend:true},kind=m.k?"sticker":"text",body=m.k||m.t;
    if(m.k)o.k=m.k;else o.t=m.t;
    BY[cid]=o;MSGS.push(o);OUT.push({cid:cid,kind:kind,body:body,at:o.at});saveOut();
    if(!send({t:"msg",clientId:cid,kind:kind,body:body}))connect();
    return o;
  },
  react:function(id,k){var m=setReact(id,"me",k);if(!m||m.pend)return null;REACT[id]=k||null;send({t:"react",id:id,k:k||null});return m},
  typing:(function(){var last=0;return function(){if(Date.now()-last>2500&&send({t:"typing"}))last=Date.now()}})(),
  unread:function(){return MSGS.filter(function(m){return m.who==="pt"&&m.seq>seen}).length},
  /* the newest unread sticker from the partner, for the banner when the app opens */
  waiting:function(){for(var i=MSGS.length-1;i>=0;i--){var m=MSGS[i];if(m.who==="pt"&&m.k&&m.seq>seen)return m}return null},
  markSeen:function(){
    var top=0;MSGS.forEach(function(m){if(m.who==="pt"&&m.seq>top)top=m.seq});
    if(top<=seen)return;seen=top;if(send({t:"seen",seq:top}))seenSent=top;
  },
  /* load the page of messages before the oldest one on screen */
  older:function(){
    if(!older||loadingOlder)return Promise.resolve(0);
    var first=MSGS[0];if(!first||!first.seq)return Promise.resolve(0);loadingOlder=true;
    return fetch("/api/room/messages?limit=50&before="+first.seq,{credentials:"same-origin"}).then(function(r){return r.ok?r.json():Promise.reject()}).then(function(d){
      older=d.messages.length===50;var n=d.messages.map(take).filter(Boolean).length;sort();loadingOlder=false;return n},function(){loadingOlder=false;return 0});
  },
  linked:function(){return !!(ws&&ws.readyState===1)},
  partnerHere:function(){return online.indexOf(pt)>-1},
  pulse:function(){return pulse},
  track:function(type){send({t:"track",type:type})},
  stop:function(){wantOpen=false;clearTimeout(timer);clearInterval(beat);if(ws){ws.onclose=null;ws.close(1000);ws=null}}
};
})();
