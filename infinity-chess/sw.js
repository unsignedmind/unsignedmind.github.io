// Offline-Funktion: Die Seite kommt aus dem Netz, damit Updates sofort da sind, und ohne Netz aus dem Speicher.
const V='infinity-chess-202612301757';
const DATEIEN=['./','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','fonts/lilita-one.woff2','fonts/nunito-500.woff2','fonts/nunito-700.woff2','fonts/nunito-800.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(DATEIEN.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('infinity-chess-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin) return;
  if(r.mode==='navigate'){
    const netz=fetch(r).then(a=>{if(a.ok){const k=a.clone();caches.open(V).then(c=>c.put('./',k));}return a;});
    const zeit=new Promise(f=>setTimeout(f,3000)).then(()=>caches.match('./')).then(a=>a||netz);
    e.respondWith(Promise.race([netz,zeit]).catch(()=>caches.match('./')));
  } else e.respondWith(caches.match(r,{ignoreSearch:true}).then(a=>a||fetch(r)));
});
