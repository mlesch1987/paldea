const core = 'paldea-chronistin-app-3.0.1';
const media = 'paldea-chronistin-bilder-3';
const shell = ['./','./index.html','./stil.css','./app.js','./logik.js','./geschichte.js','./daten.json',
  './zonen.json','./legacy.json','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const resources = new Set(shell.slice(1).map(path=>new URL(path,self.registration.scope).href));

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(core)
    .then(cache=>cache.addAll(shell.map(path=>new Request(path,{cache:'reload'}))))
    .then(()=>self.skipWaiting()));
});

self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys
    .filter(name=>(name.startsWith('paldea-chronistin-app-') && name!==core) || name==='paldea-chronistin-pwa-v2')
    .map(name=>caches.delete(name)))).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',event=>{
  const request = event.request;
  if(request.method!=='GET')return;
  const url = new URL(request.url);
  if(url.origin===self.location.origin && request.mode==='navigate' && url.href.startsWith(self.registration.scope)) {
    event.respondWith(caches.open(core).then(cache=>cache.match('./index.html')).then(cached=>cached||fetch(request)));
    return;
  }
  if(resources.has(request.url)) {
    event.respondWith(caches.open(core).then(cache=>cache.match(request)).then(cached=>cached||fetch(request)));
    return;
  }
  if(request.destination==='image' && url.origin==='https://raw.githubusercontent.com'
    && /^\/PokeAPI\/sprites\/master\/sprites\/pokemon\/(?:shiny\/)?\d+\.png$/.test(url.pathname)) {
    event.respondWith(caches.open(media).then(async cache=>{
      const hit=await cache.match(request);
      if(hit)return hit;
      const response=await fetch(request);
      if(response.ok||response.type==='opaque') {
        try {await cache.put(request,response.clone());} catch {}
      }
      return response;
    }));
  }
});
