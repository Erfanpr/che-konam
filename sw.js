/* چِ کنم؟ — offline cache. Keep navigation fallback separate from asset requests. */
var CACHE="chi-konam-v2";
var FILES=["./","./index.html","./manifest.webmanifest","./assets/icon-180.png","./assets/icon-512.png"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES)}).then(function(){return self.skipWaiting()}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k.indexOf("chi-konam-")===0&&k!==CACHE}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(function(r){
    if(r&&r.ok){var copy=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,copy)});}
    return r;
  }).catch(function(){
    return caches.match(e.request).then(function(cached){
      if(cached)return cached;
      if(e.request.mode==="navigate")return caches.match("./index.html");
      return new Response("",{status:504,statusText:"Offline"});
    });
  }));
});
