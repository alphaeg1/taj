// يخلي التطبيق يفتح من غير نت: الملفات من النسخة المحفوظة مع تحديثها، والصور من الذاكرة
const V='taj-v41',PIC='taj-pic';
const FILES=['./','index.html','app.css','icons/desk-wood.webp','icons/frame-gold.webp','icons/box.webp','icons/leaf.webp','icons/taj-gold.webp','icons/taj-word.webp','box.js','core.js','label.js','site.js','fx.js','shopui.js','site.css','app.webmanifest','icons/site-192.png','config.js','fonts/alex-ar.woff2','fonts/alex-la.woff2','fonts/ruqaa.woff2','stock/','stock/stock.js','admin/','admin/admin.js','owner/'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('taj-')&&x!==V&&x!==PIC).map(x=>caches.delete(x)))).then(()=>clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 if(/^\/i\/.*\.s$/.test(u.pathname)){e.respondWith(caches.open(PIC).then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone()).catch(()=>{});return r}));return}
 if(u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/i/')||u.pathname.endsWith('/app.json'))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(V).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
