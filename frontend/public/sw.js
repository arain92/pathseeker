const CACHE='pathseeker-shell-v5';
const ASSETS=['/','/index.html','/manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.pathname.startsWith('/api/')){event.respondWith(fetch(event.request));return;}
  if(event.request.mode==='navigate'){
    // Network-first for HTML so deploys show up, cache fallback offline.
    event.respondWith(fetch(event.request).then(response=>{if(response.ok){const clone=response.clone();caches.open(CACHE).then(cache=>cache.put('/index.html',clone));}return response;}).catch(()=>caches.match('/index.html')));
    return;
  }
  // Hashed JS/CSS and static assets: cache-first, refresh in background.
  // This avoids re-downloading the app shell on every navigation (blank flash).
  event.respondWith(caches.match(event.request).then(cached=>{
    const network=fetch(event.request).then(response=>{if(response.ok&&url.origin===self.location.origin){const clone=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,clone));}return response;}).catch(()=>cached);
    return cached||network;
  }));
});
