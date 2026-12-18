const CACHE = "japlan-static-c3fd90188b00eb99";
const ROUTE = '/japlan/';
const FILES = ["/japlan/index.html","/japlan/manifest.webmanifest","/japlan/build/q-BCNH7TG5.js","/japlan/build/q-BCtLHxbm.js","/japlan/build/q-BCzbk_uR.js","/japlan/build/q-BNtjTHgs.js","/japlan/build/q-BVZKrg_s.js","/japlan/build/q-BbAwReFA.js","/japlan/build/q-BcR-bRep.js","/japlan/build/q-Bd_1gUKK.js","/japlan/build/q-Bm_QbQ_J.js","/japlan/build/q-BsXD3EaA.js","/japlan/build/q-C4vSTMVB.js","/japlan/build/q-C5I1x9Mk.js","/japlan/build/q-COMve_jl.js","/japlan/build/q-Ca7x2sQz.js","/japlan/build/q-Cd7TRKxw.js","/japlan/build/q-CfBcGRqb.js","/japlan/build/q-CmVaj8Ux.js","/japlan/build/q-Cmr4o236.js","/japlan/build/q-CsEJwQHR.js","/japlan/build/q-D-icZ-iC.js","/japlan/build/q-D1VegXnW.js","/japlan/build/q-D90gldh5.js","/japlan/build/q-DAbNfXty.js","/japlan/build/q-DCLJlG8k.js","/japlan/build/q-DVYDSGns.js","/japlan/build/q-DWgnXLM4.js","/japlan/build/q-DcVrQfJp.js","/japlan/build/q-DfGuQ7fw.js","/japlan/build/q-DwkkdQ3j.js","/japlan/build/q-ONpAY9DN.js","/japlan/build/q-UvGSwJk0.js","/japlan/build/q-WPJdKjC8.js","/japlan/build/q-XM0LMvs4.js","/japlan/build/q-naDMFAHy.js","/japlan/build/q-z2t32bkY.js","/japlan/assets/Mes32D-2-style.css","/japlan/assets/qh7LdzYP-bundle-graph.json","/japlan/images/aero-fuji.svg","/japlan/images/banner-fuji-d9b614300aa8.webp","/japlan/images/banner-kyoto-612001ae5dab.webp","/japlan/images/banner-osaka-f9b1786713ab.webp","/japlan/images/banner-tokyo-60020ce39c57.webp","/japlan/images/favicon.svg","/japlan/images/icon-192.png","/japlan/images/icon-512.png","/japlan/images/spot-1031a5e62662ac.webp","/japlan/images/spot-2084ed8c292dc7.webp","/japlan/images/spot-2fdf34f545bd20.webp","/japlan/images/spot-33fb1282a00a94.webp","/japlan/images/spot-4041b7d81b6539.webp","/japlan/images/spot-42d04f4858ecc8.webp","/japlan/images/spot-679d333e2da25f.webp","/japlan/images/spot-7d5b13ac621fe8.webp","/japlan/images/spot-8ab4c54b29f3cc.webp","/japlan/images/spot-8bcacb36a4b780.webp","/japlan/images/spot-8f58bb9da5cc64.webp","/japlan/images/spot-909970ea25d0ba.webp","/japlan/images/spot-a67fe299705e02.webp","/japlan/images/spot-aa3cabaafa3881.webp","/japlan/images/spot-ba600dcd33e823.webp","/japlan/images/spot-c27cd224b09753.webp","/japlan/images/spot-c469c05a01d649.webp","/japlan/images/spot-c6f211a6bdc919.webp","/japlan/images/spot-c9a0c41be2196f.webp","/japlan/images/spot-ca2cff6ceb1097.webp","/japlan/images/spot-cd8352331b8180.webp","/japlan/images/spot-e92cb66b8c101d.webp","/japlan/images/spot-e9760eda493914.webp","/japlan/images/spot-f61c38cda9d5b1.webp","/japlan/images/spot-f8e073e79f2703.webp","/japlan/images/spot-fefe31314cdcb7.webp","/japlan/images/winter.svg"];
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
