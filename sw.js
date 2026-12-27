/* the whole siddur is kept on the phone. raise the number with every change */
const C='siddur-v5',F=['./','index.html','style.css','app.js','siddur.json','logo.webp','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png','fonts/frank.woff','fonts/frank-b.woff','fonts/noto.woff','fonts/noto-b.woff','fonts/david.woff','fonts/david-b.woff'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('siddur-')&&n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(h=>h||fetch(e.request)))});
