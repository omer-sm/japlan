const CACHE = CACHE_NAME_PLACEHOLDER;
const ROUTE = '/japlan/';
const FILES = PRECACHE_PATHS_PLACEHOLDER;
const ownFiles = new Set(FILES);
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    try { await cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'}))); }
    catch(error){await caches.delete(CACHE);throw error;}
  })());
});
self.addEventListener('activate', event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) if(key.startsWith('japlan-static-')&&key!==CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event=>{
  const request=event.request, url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin) return;
  if(request.mode==='navigate' && (url.pathname===ROUTE||url.pathname===ROUTE+'index.html')){
    event.respondWith((async()=>{
      // Prefer the current deployment online, including if the redesign is reverted.
      // When offline, the installed app shell and its versioned assets are coherent.
      try {const response=await fetch(request);if(response.ok)return response;} catch {}
      const cache=await caches.open(CACHE);
      return await cache.match(ROUTE+'index.html')||new Response('Offline itinerary unavailable', {status:503});
    })());
  } else if(ownFiles.has(url.pathname)) {
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      return await cache.match(url.pathname)||await fetch(request);
    })());
  } else if(url.pathname===ROUTE+'offline.html'){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const response=await fetch(request); if(response.ok)await cache.put(url.pathname,response.clone());return response;
      }catch{return await cache.match(url.pathname)||new Response('Offline copy was not downloaded. Reconnect once to download the HTML.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
    })());
  }
});
