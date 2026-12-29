/* چِ کنم؟ — offline cache. Keep navigation fallback separate from asset requests. */
var CACHE="chi-konam-v3";
var NAV_TIMEOUT=3000;
var FILES=["./","./index.html","./samples.html","./manifest.webmanifest","./assets/icon-180.png","./assets/icon-512.png"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES)}).then(function(){return self.skipWaiting()}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k.indexOf("chi-konam-")===0&&k!==CACHE}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});
function fromCache(req){
  return caches.match(req).then(function(cached){
    if(cached)return cached;
    if(req.mode==="navigate")return caches.match("./index.html");
    return new Response("",{status:504,statusText:"Offline"});
  });
}
function saveCopy(req,r){
  if(r&&r.ok){var copy=r.clone();caches.open(CACHE).then(function(c){c.put(req,copy)});}
}
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  if(e.request.mode==="navigate"){
    /* network first, but never hang on a flaky connection: fall back to cache after NAV_TIMEOUT */
    e.respondWith(new Promise(function(resolve){
      var done=false;
      function finish(r){if(done)return;done=true;clearTimeout(t);resolve(r)}
      var t=setTimeout(function(){fromCache(e.request).then(function(c){if(c&&c.status===200)finish(c)})},NAV_TIMEOUT);
      fetch(e.request).then(function(r){
        saveCopy(e.request,r);
        finish(r);
      }).catch(function(){
        fromCache(e.request).then(function(c){finish(c)});
      });
    }));
    return;
  }
  e.respondWith(fetch(e.request).then(function(r){
    saveCopy(e.request,r);
    return r;
  }).catch(function(){return fromCache(e.request)}));
});
