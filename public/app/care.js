/* Looking after people: notifications on this phone, saving your own things, unlinking,
   deleting an account and reporting. Used by the app and by the front page. */
(function(){
"use strict";
function post(path,body){return fetch(path,{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify(body)}).then(function(r){return r.json().catch(function(){return {}}).then(function(j){j.okHttp=r.ok;return j})})}

/* ---------- notifications on this phone ---------- */
var FLAG="humdum-push";
var iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
var can="serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
function flag(v){try{if(v===undefined)return localStorage.getItem(FLAG);if(v)localStorage.setItem(FLAG,v);else localStorage.removeItem(FLAG)}catch(e){return null}}
function bytes(s){var b=atob(s.replace(/-/g,"+").replace(/_/g,"/")),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
function b64(buf){return btoa(String.fromCharCode.apply(null,new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function reg(){return navigator.serviceWorker.register("/sw.js").then(function(){return navigator.serviceWorker.ready})}
function subscribe(hello){
  return Promise.all([reg(),fetch("/api/push/key",{credentials:"same-origin"}).then(function(r){return r.json()})]).then(function(a){
    var pm=a[0].pushManager,key=a[1].key;
    return pm.getSubscription().then(function(s){
      /* made for another server key: start again */
      if(s&&s.options.applicationServerKey&&b64(s.options.applicationServerKey)!==key)return s.unsubscribe().then(function(){return null});
      return s}).then(function(s){return s||pm.subscribe({userVisibleOnly:true,applicationServerKey:bytes(key)})})
  }).then(function(s){var j=s.toJSON();return post("/api/push/on",{endpoint:j.endpoint,keys:{p256dh:j.keys.p256dh,auth:j.keys.auth},hello:!!hello})})
  .then(function(r){if(!r.okHttp){var e=new Error("server");e.say=r.message;e.code=r.error;throw e}flag("1");return r})}
window.HumPush={
  /* on | off | blocked | home (iPhone: only from the Home Screen) | none */
  state:function(){if(!can)return iOS&&!navigator.standalone?"home":"none";if(Notification.permission==="denied")return "blocked";return Notification.permission==="granted"&&flag()?"on":"off"},
  on:function(){return Notification.requestPermission().then(function(p){if(p!=="granted")throw new Error("blocked");return subscribe(true)})},
  off:function(){flag("");if(!can)return Promise.resolve();return navigator.serviceWorker.getRegistration().then(function(r){return r&&r.pushManager.getSubscription()}).then(function(s){if(!s)return;return post("/api/push/off",{endpoint:s.endpoint}).then(function(){return s.unsubscribe()})})},
  /* browsers change their address now and then, so tell the server again when the app opens */
  refresh:function(){if(this.state()==="on")subscribe(false).catch(function(e){if(e&&e.code==="bad_browser")flag("")})}
};

/* ---------- a zip file, made on the phone ---------- */
var CRC=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;CRC[n]=c>>>0}
function crc(a){var c=~0;for(var i=0;i<a.length;i++)c=CRC[(c^a[i])&255]^(c>>>8);return ~c>>>0}
function zip(files){
  var parts=[],dir=[],at=0,d=new Date(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
  files.forEach(function(f){
    var nm=new TextEncoder().encode(f.name),sum=crc(f.data),n=f.data.length;
    function head(sig,extra){var b=new Uint8Array(extra?46:30),v=new DataView(b.buffer),o=0;function w2(x){v.setUint16(o,x,true);o+=2}function w4(x){v.setUint32(o,x,true);o+=4}
      w4(sig);if(extra)w2(20);w2(20);w2(0x800);w2(0);w2(tm);w2(dt);w4(sum);w4(n);w4(n);w2(nm.length);w2(0);if(extra){w2(0);w2(0);w2(0);w4(0);w4(at)}return b}
    dir.push(head(0x02014b50,true),nm);parts.push(head(0x04034b50,false),nm,f.data);at+=30+nm.length+n});
  var size=dir.reduce(function(s,x){return s+x.length},0),e=new Uint8Array(22),v=new DataView(e.buffer);
  v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,size,true);v.setUint32(16,at,true);
  return new Blob(parts.concat(dir,[e]),{type:"application/zip"})}

/* ---------- your own things, as a page you can open anywhere ---------- */
function esc(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]})}
function when(ms){return new Date(ms).toLocaleString("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"})}
var NAMES={task:"Calendar",date:"Date plans",trip:"Travel plans",md:"Micro-dates",letter:"Letters",round:"Do you know me? answers",jar:"Thank-you notes",pot:"Compliments",jig:"Puzzles"};
function sheetOf(d,has){
  function pic(id){var f=id&&has[id];return !f?"":/\.mp4$/.test(f)?'<video controls src="'+f+'"></video>':'<img src="'+f+'" alt="">'}
  function sec(t,rows){return rows.length?"<h2>"+esc(t)+" ("+rows.length+")</h2>"+rows.join(""):""}
  function card(at,body){return '<div class="c"><small>'+esc(when(at))+"</small>"+body+"</div>"}
  function p(t){return t?"<p>"+esc(t).replace(/\n/g,"<br>")+"</p>":""}
  var h=sec("Canvas",d.canvas.map(function(i){return card(i.at,pic(i.media)+p(i.text||i.cap||(i.spec&&i.spec.text)||(i.art?"Sticker: "+i.art:""))+p(i.date?i.date+(i.time?" "+i.time:""):""))}));
  Object.keys(NAMES).forEach(function(a){h+=sec(NAMES[a],d.records.filter(function(r){return r.app===a}).map(function(r){
    var t=r.app==="letter"?["Open when "+r.when,r.text,r.link]:r.app==="round"?r.answers.map(function(x){return A(x)}):r.app==="date"?[r.name,[r.d,r.tm].filter(Boolean).join(" "),r.link]:r.app==="trip"?[r.name,r.y!=null?(r.m+1)+"/"+r.y:""]:r.app==="task"?[r.t,[r.date,r.time].filter(Boolean).join(" ")]:r.app==="md"?[r.t,r.day]:[r.text||r.note];
    return card(r.at,pic(r.media)+t.map(p).join(""))}))});
  function A(x){var q=window.HumQuestion&&HumQuestion(x.q,x.a);return (q||("Question "+x.q+": answer "+(x.a+1)))+(x.said?" \u2014 "+x.said:"")}
  h+=sec("Messages",d.messages.map(function(m){return card(m.at,p(m.kind==="sticker"?"Sticker: "+m.body:m.body))}));
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>My things from Humdum</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:640px;margin:0 auto;padding:24px 18px 60px;color:#232650;background:#fafaff}h1{font-size:26px}h2{font-size:19px;margin:34px 0 10px}.c{background:#fff;border:1px solid #e4e2f2;border-radius:8px;padding:12px 14px;margin:0 0 10px}small{color:#6b6e92}p{margin:4px 0 0;overflow-wrap:anywhere}img,video{display:block;max-width:100%;max-height:480px;border-radius:5px;margin:8px 0 0}</style><h1>My things from Humdum</h1><p>'+esc(d.name)+", saved "+esc(when(d.savedAt))+(d.since?". Together since "+esc(d.since):"")+"</p>"+(h||"<p>Nothing here yet.</p>")+"</html>"}
window.HumKeep={
  zip:zip,
  /* download one zip: a page to read, the same as data, and the photos and videos. step(done,of) reports progress. */
  save:function(couple,step){
    var base="/api/mine/"+encodeURIComponent(couple);
    return fetch(base,{credentials:"same-origin"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
      var files=[],has={},i=0;
      function next(){if(step)step(i,d.media.length);var m=d.media[i];if(!m)return;
        return fetch(base+"/"+m.id,{credentials:"same-origin"}).then(function(r){
          i++;if(r.status===404)return; /* it expired while we were busy */
          if(!r.ok)throw 0;return r.arrayBuffer().then(function(b){var f="photos/"+m.kind+"-"+(files.length+1)+(m.mime==="video/mp4"?".mp4":m.mime==="image/webp"?".webp":".jpg");has[m.id]=f;files.push({name:f,data:new Uint8Array(b)})})}).then(next)}
      return Promise.resolve(next()).then(function(){
        var T=new TextEncoder();d.files=has;
        files.unshift({name:"my-things.html",data:T.encode(sheetOf(d,has))},{name:"my-things.json",data:T.encode(JSON.stringify(d,null,1))});
        var u=URL.createObjectURL(zip(files)),a=document.createElement("a");a.href=u;a.download="humdum-my-things.zip";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},6e4);
        return files.length})})}
};

/* leave nothing personal on this phone */
window.HumWipe=function(){try{Object.keys(localStorage).forEach(function(k){if(/^(humdum|nightschool|adjust)/.test(k))localStorage.removeItem(k)})}catch(e){}};
window.HumDelete=function(){return HumPush.off().catch(function(){}).then(function(){return post("/api/me/delete",{confirm:"DELETE"})}).then(function(r){if(!r.okHttp)throw new Error(r.message||"");HumWipe()})};
})();
