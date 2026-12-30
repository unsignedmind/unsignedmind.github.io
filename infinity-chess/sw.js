// Offline und Updates: Die App läuft immer aus dem Speicher. Eine neue Version wird im Hintergrund geladen
// und wartet, bis jemand „Aktualisieren“ drückt. Jede Veröffentlichung braucht ein neues V.
const V='ic-30.12.2026, 20:33';
const DATEIEN=['manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','fonts/lilita-one.woff2','fonts/nunito-500.woff2','fonts/nunito-700.woff2','fonts/nunito-800.woff2'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(V), seite=await fetch('./?v='+encodeURIComponent(V),{cache:'reload'});
  if(!seite.ok) throw new Error('Seite nicht geladen');
  if(!(await seite.clone().text()).includes('Version 30.12.2026, 20:33<')) throw new Error('Server liefert noch die alte Seite'); // nächster Versuch später
  await c.put('./',seite);
  await c.addAll(DATEIEN.map(u=>new Request(u,{cache:'reload'})));
  if((await caches.keys()).some(k=>k.startsWith('infinity-chess-'))) self.skipWaiting(); // Umstieg von der ersten Fassung ohne Knopf
})()));
self.addEventListener('message',e=>{if(e.data==='aktivieren') self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>(x.startsWith('ic-')||x.startsWith('infinity-chess-'))&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin) return;
  e.respondWith(caches.open(V).then(c=>c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true})).then(a=>a||fetch(r)));
});
