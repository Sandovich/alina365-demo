/* Only resources under this review's scope; capability fragments never enter requests. */
const CACHE = 'alina72-review-1';
const base = new URL(self.registration.scope);
self.addEventListener('install', event => {
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.add(new Request(base.href,{cache:'reload'}));
  const payload=new URL('screen.bin',base);
  const response=await fetch(payload).catch(()=>null);
  if(response?.ok)await cache.put(payload,response);
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(req.mode==='navigate'||u.pathname.endsWith('/screen.bin')){
   const entry=req.mode==='navigate'?base.href:req;
   try{const response=await fetch(req);if(response.ok)await cache.put(entry,response.clone());return response}
   catch{const stored=await cache.match(entry);return stored||Response.error()}
  }
  const old=await cache.match(req);if(old)return old;
  const response=await fetch(req);
  if(response.ok&&response.status===200)await cache.put(req,response.clone());
  return response
 })())
});
