// 화면은 인터넷에서 먼저 받고, 안 되거나 느리면 저장해 둔 것을 쓴다. 그래서 옛 버전에 갇히지 않는다.
const V='sr-app-__VERSION__',FONT='sr-font',FILES=[/*FILES*/],FONTS=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const fresh=u=>new Request(u,{cache:'reload'});
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(fresh))).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k.startsWith('sr-app-')&&k!==V).map(k=>caches.delete(k)))).then(()=>clients.claim())));
const good=r=>r.ok&&!r.redirected;   // 로그인 페이지로 넘어간 응답은 저장하지 않는다
const page=async e=>{const c=await caches.open(V),old=await c.match('index.html');
 const net=fetch(fresh('./')).then(async r=>{if(good(r)){await c.put('index.html',r.clone())}return r});e.waitUntil(net.catch(()=>{}));
 if(!old)return net;
 return Promise.race([net.then(r=>r.status>=400?old:r).catch(()=>old),new Promise(r=>setTimeout(r,3000,old))])};
const font=async req=>{const c=await caches.open(FONT),old=await c.match(req.url);if(old)return old;
 const r=await fetch(req.url,{mode:'cors',credentials:'omit'});if(r.ok)await c.put(req.url,r.clone());return r};
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
 if(q.mode==='navigate')return e.respondWith(page(e));
 if(FONTS.test(q.url))return e.respondWith(font(q).catch(()=>Response.error()));
 if(u.origin===location.origin)e.respondWith(caches.open(V).then(async c=>await c.match(q,{ignoreSearch:true})||fetch(q)))});
