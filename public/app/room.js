/* The live link to the couple's room: chat, reactions, typing, presence, read position.
   The couple's shared records live under HumRoom.data.
   Keeps one WebSocket open while the app is on screen, resends anything that didn't
   arrive, and catches up after a gap. The screen code only calls the functions at the
   bottom and listens through the handlers it passes to start(). */
(function(){
"use strict";
var me,pt,H={},MSGS=[],BY={};          // messages, oldest first; BY: id -> message
var cursor=0,rev=0,seen=0,seenSent=0,older=true,loadingOlder=false;
var ws=null,tries=0,timer=null,beat=null,lastHeard=0,wantOpen=false,hideTimer=null;
var online=[],pulse={stickers:0,partnerFav:null,streak:0};
/* the shared canvas: live items, what was removed in the last day, and changes not yet confirmed */
var CV={items:{},removed:{},since:null},OPS=[],OPK="";
var OUT=[],OUTK="",REACT={};            // unsent messages (survive a reload), unsent reactions

function saveOut(){try{localStorage.setItem(OUTK,JSON.stringify(OUT))}catch(e){}}
function call(n){if(H[n])H[n].apply(null,[].slice.call(arguments,1))}
function send(o){if(ws&&ws.readyState===1){ws.send(JSON.stringify(o));return true}return false}
function sort(){MSGS.sort(function(a,b){return (a.seq||Infinity)-(b.seq||Infinity)||a.at-b.at})}

/* ---------- canvas ---------- */
function saveOps(){try{localStorage.setItem(OPK,JSON.stringify(OPS))}catch(e){}}
function cvPending(id){return OPS.some(function(o){return (o.item?o.item.id:o.id)===id})}
/* do a change here at once, and keep sending it until the room confirms */
function cvOp(o){
  o.op=crypto.randomUUID();
  /* a newer place or wording replaces one still waiting to go */
  var w=OPS.filter(function(x){return !x.sent&&x.t===o.t&&x.id===o.id&&(o.t==="cv.move"||o.t==="cv.edit")})[0];if(w)OPS.splice(OPS.indexOf(w),1);
  OPS.push(o);saveOps();cvFlush();
}
function cvFlush(){OPS.forEach(function(o){if(!o.sent){var x=Object.assign({},o);delete x.sent;if(send(x))o.sent=true}})}
function cvAll(d){
  CV.items={};CV.removed={};d.items.forEach(function(i){CV.items[i.id]=i});d.removed.forEach(function(i){CV.removed[i.id]=i});
  /* anything still on its way stays as this phone shows it */
  OPS.forEach(function(o){
    if(o.t==="cv.add"){if(!CV.items[o.item.id]&&!CV.removed[o.item.id])CV.items[o.item.id]=cvLocal(o.item)}
    else{var i=CV.items[o.id];if(!i)return;if(o.t==="cv.move")["x","y","w","rot","z"].forEach(function(k){i[k]=o[k]});if(o.t==="cv.edit")i.data=o.data;if(o.t==="cv.del"){delete CV.items[o.id];CV.removed[o.id]=i}}});
  if(d.since!==undefined)CV.since=d.since;
  call("canvas","all")}
function cvLocal(i){return Object.assign({by:me,at:Date.now(),expiresAt:i.media?Date.now()+60*864e5:null,removedAt:null,media:null},i)}
function cvTell(d,mine){
  var id=d.item?d.item.id:d.id;
  if(!mine&&cvPending(id)&&d.t!=="cv.erased")return; /* this phone has a later say on its way */
  if(d.t==="cv.item"){
    if(d.item.removedAt){delete CV.items[id];CV.removed[id]=d.item;call("canvas","gone",id,mine)}
    else{delete CV.removed[id];CV.items[id]=d.item;call("canvas",d.fresh?"new":"item",id,mine)}}
  else if(d.t==="cv.move"){var i=CV.items[id];if(i){["x","y","w","rot","z"].forEach(function(k){i[k]=d[k]});if(!mine)call("canvas","move",id)}}
  else if(d.t==="cv.erased"){delete CV.items[id];delete CV.removed[id];call("canvas","gone",id,mine)}
}

/* ---------- shared records: calendar, plans, letters, games ----------
   A record is {app,id,by,at,data,media}. put/del/undo show at once and are resent until the room
   confirms; ask() is for anything whose answer matters now (opening, guessing, walking). */
var RC={},ROPS=[],RPK="",WAITS={},SUBS={},skew=0;
function saveRops(){try{localStorage.setItem(RPK,JSON.stringify(ROPS))}catch(e){}}
function rcPending(app,id){return ROPS.some(function(o){return o.app===app&&o.id===id})}
function rcSet(r){var b=RC[r.app]=RC[r.app]||{},old=b[r.id]||null;if(r.gone)delete b[r.id];else b[r.id]=r;return old}
function rcSay(r,old,mine){(SUBS[r.app]||[]).slice().forEach(function(f){try{f(r,old,mine)}catch(e){}});call("rec",r,old,mine)}
function rcTake(recs,mine){recs.forEach(function(r){if(rcPending(r.app,r.id))return;var old=rcSet(r);rcSay(r,old,mine)})}
function rcLocal(o){var had=(RC[o.app]||{})[o.id];return {app:o.app,id:o.id,by:had?had.by:me,at:had?had.at:Date.now()+skew,data:o.data,media:o.media||null}}
function rcOp(o){
  o.op=crypto.randomUUID();
  if(o.act==="put")ROPS=ROPS.filter(function(x){return x.sent||x.act!=="put"||x.app!==o.app||x.id!==o.id});
  ROPS.push(o);saveRops();rcFlush();
}
function rcFlush(){ROPS.forEach(function(o){if(o.sent)return;var x=Object.assign({t:"rec.do"},o);delete x.sent;delete x.was;if(send(x))o.sent=true})}
function rcAll(d){
  RC={};skew=d.now-Date.now();d.recs.forEach(rcSet);
  ROPS.forEach(function(o){if(o.act==="put")rcSet(rcLocal(o));else if(o.act==="del")rcSet({app:o.app,id:o.id,gone:true})});
  Object.keys(SUBS).forEach(function(a){SUBS[a].slice().forEach(function(f){try{f(null)}catch(e){}})});
  call("recs")}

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
    case "hello":
      /* the room was put back to an earlier moment: start again from what it has */
      if(d.lastSeq<cursor){location.reload();return}
      if(document.hidden)send({t:"away",on:true}); /* falls through */
    case "presence":online=d.online||[];call("presence",online.indexOf(pt)>-1);return;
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
    case "cv.all":cvAll(d);return;
    case "cv.item":case "cv.move":case "cv.erased":cvTell(d,false);return;
    case "cv.ok":{
      var had=OPS.filter(function(o){return o.op===d.op})[0];if(!had)return;
      OPS.splice(OPS.indexOf(had),1);saveOps();
      var oid=had.item?had.item.id:had.id;
      if(d.error){if(d.error!=="gone")call("canvasError",d.error);if(!cvPending(oid))send({t:"cv.all"});return}
      if(d.tell&&!cvPending(oid))cvTell(d.tell,true);
      return}
    case "rec":rcTake(d.recs,false);return;
    case "rec.all":rcAll(d);return;
    case "rec.ok":{
      skew=d.now-Date.now();
      var w=WAITS[d.op];if(w){delete WAITS[d.op];clearTimeout(w.t);rcTake(d.recs,true);if(d.error)w.no(new Error(d.error));else w.ok(d.value);return}
      var rp=ROPS.filter(function(o){return o.op===d.op})[0];if(!rp)return;
      ROPS.splice(ROPS.indexOf(rp),1);saveRops();
      if(d.error){if(d.error!=="gone")call("recError",d.error,rp.app);send({t:"rec.all"});return}
      rcTake(d.recs,true);return}
    case "since":CV.since=d.date;call("since");return;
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
    OPS.forEach(function(o){o.sent=false});cvFlush();send({t:"cv.all"});
    ROPS.forEach(function(o){o.sent=false});rcFlush();send({t:"rec.all"});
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
  if(document.hidden){send({t:"away",on:true});hideTimer=setTimeout(function(){if(document.hidden&&wantOpen){wantOpen=false;clearTimeout(timer);clearInterval(beat);var s=ws;ws=null;if(s){s.onclose=null;s.close(1000,"away")}}},20e3);return}
  wantOpen=true;if(ws&&ws.readyState===1&&Date.now()-lastHeard>30e3)drop();else if(!send({t:"away",on:false}))connect();
  call("awake");
});
addEventListener("online",function(){if(me&&wantOpen){tries=0;if(!ws)connect()}});

window.HumRoom={
  /* opts: {me,partner,couple} ids. Resolves once the latest messages are in. */
  start:function(opts,handlers){
    me=opts.me;pt=opts.partner;H=handlers;OUTK="humdum-out-"+opts.couple+"-"+me;OPK="humdum-cvout-"+opts.couple+"-"+me;
    try{OPS=JSON.parse(localStorage.getItem(OPK))||[]}catch(e){OPS=[]}
    OPS.forEach(function(o){o.sent=false});
    RPK="humdum-rec-"+opts.couple+"-"+me;try{ROPS=JSON.parse(localStorage.getItem(RPK))||[]}catch(e){ROPS=[]}
    ROPS.forEach(function(o){o.sent=false});
    try{OUT=JSON.parse(localStorage.getItem(OUTK))||[]}catch(e){OUT=[]}
    return fetch("/api/room/open",{credentials:"same-origin"}).then(function(r){if(!r.ok)throw new Error("open "+r.status);return r.json()}).then(function(d){
      d.messages.slice().reverse().forEach(take);
      d.canvas.since=d.since;cvAll(d.canvas);rcAll(d.shared);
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
  canvas:{
    me:function(){return me},
    items:function(){return Object.keys(CV.items).map(function(k){return CV.items[k]})},
    removed:function(){return Object.keys(CV.removed).map(function(k){return CV.removed[k]}).filter(function(i){return Date.now()-i.removedAt<864e5}).sort(function(a,b){return b.removedAt-a.removedAt})},
    get:function(id){return CV.items[id]},
    add:function(i){var o=JSON.parse(JSON.stringify(i));CV.items[i.id]=cvLocal(o);cvOp({t:"cv.add",item:o});return CV.items[i.id]},
    edit:function(id,data){var i=CV.items[id];if(!i)return;i.data=data;cvOp({t:"cv.edit",id:id,data:data})},
    move:function(id,p){var i=CV.items[id];if(!i)return;Object.assign(i,p);cvOp(Object.assign({t:"cv.move",id:id},p))},
    del:function(id){var i=CV.items[id];if(!i)return;delete CV.items[id];i.removedAt=Date.now();CV.removed[id]=i;cvOp({t:"cv.del",id:id})},
    undo:function(id){var i=CV.removed[id];if(!i)return;delete CV.removed[id];i.removedAt=null;CV.items[id]=i;cvOp({t:"cv.undo",id:id})},
    erase:function(id){delete CV.removed[id];cvOp({t:"cv.del",id:id,forGood:true})},
    since:function(){return CV.since},
    setSince:function(d){CV.since=d;send({t:"since",date:d})}
  },
  data:{
    me:function(){return me},pt:function(){return pt},
    now:function(){return Date.now()+skew},
    id:function(){return crypto.randomUUID()},
    list:function(app){var b=RC[app]||{};return Object.keys(b).map(function(k){return b[k]}).sort(function(a,b){return a.at-b.at})},
    get:function(app,id){return (RC[app]||{})[id]||null},
    put:function(app,id,data,media){var o={app:app,id:id,act:"put",data:JSON.parse(JSON.stringify(data))};if(media)o.media=media;
      var r=rcLocal(o),old=rcSet(r);rcOp(o);rcSay(r,old,true);return r},
    del:function(app,id){var old=(RC[app]||{})[id];if(!old)return;var r={app:app,id:id,gone:true};rcSet(r);rcOp({app:app,id:id,act:"del"});rcSay(r,old,true)},
    /* bring back something deleted in the last day; `old` is the record as it was */
    undo:function(old){rcSet(old);rcOp({app:old.app,id:old.id,act:"undo"});rcSay(old,null,true)},
    ask:function(app,id,act,data){return new Promise(function(ok,no){
      var op=crypto.randomUUID();
      if(!send({t:"rec.do",op:op,app:app,id:id,act:act,data:data})){connect();no(new Error("offline"));return}
      WAITS[op]={ok:ok,no:no,t:setTimeout(function(){delete WAITS[op];no(new Error("offline"))},12e3)}})},
    /* f(record, before, mine) for each change in an app; f(null) after a full refresh. Returns a way to stop. */
    on:function(app,f){(SUBS[app]=SUBS[app]||[]).push(f);return function(){SUBS[app]=SUBS[app].filter(function(x){return x!==f})}}
  },
  track:function(type){send({t:"track",type:type})},
  stop:function(){wantOpen=false;clearTimeout(timer);clearInterval(beat);if(ws){ws.onclose=null;ws.close(1000);ws=null}}
};
})();
