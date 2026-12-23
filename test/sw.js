const PREFIX='nini-test-v',CACHE=PREFIX+'991'
const core=['./index.html']
self.addEventListener('install',e=>e.waitUntil((async()=>{let c=await caches.open(CACHE);for(let u of core){let r=await caches.match(u);if(!r||u==='./index.html')r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Error(u);await c.put(u,r)}})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(let k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()))
self.addEventListener('message',e=>{if(e.data==='ACTIVATE_UPDATE')self.skipWaiting()})
self.addEventListener('fetch',e=>{
let req=e.request,u=new URL(req.url)
if(req.method!=='GET'||!u.href.startsWith(self.registration.scope)||req.headers.has('range')||/nini-album-.*json$/.test(u.pathname))return
e.respondWith((async()=>{let c=await caches.open(CACHE),nav=req.mode==='navigate',hit=await c.match(nav?'./index.html':req)
if(hit&&!nav)return hit;if(hit&&nav){let controller=new AbortController(),timer=setTimeout(()=>controller.abort(),2200);try{let r=await fetch(req,{signal:controller.signal});return r.ok?r:hit}catch{return hit}finally{clearTimeout(timer)}}
try{let res=await fetch(req);if(res.ok&&!nav)c.put(req,res.clone()).catch(()=>{});return res}catch(err){return hit||Response.error()}})())
})
