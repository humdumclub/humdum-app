/* Notifications only. This worker never touches the network or keeps pages, so it can't serve an old app. */
self.addEventListener("install",function(){self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(self.clients.claim())});
self.addEventListener("push",function(e){
  var d={};try{d=e.data.json()}catch(x){}
  e.waitUntil(self.registration.showNotification(d.title||"Humdum",{tag:d.tag||"humdum",renotify:true,icon:"/icons/icon-192.png",badge:"/icons/badge.png",data:{go:d.go||"us"}}));
});
self.addEventListener("notificationclick",function(e){
  e.notification.close();var go=(e.notification.data||{}).go||"us";
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(L){
    for(var i=0;i<L.length;i++)if(new URL(L[i].url).pathname==="/app"){L[i].postMessage({go:go});return L[i].focus()}
    return self.clients.openWindow("/app?go="+encodeURIComponent(go))}));
});
