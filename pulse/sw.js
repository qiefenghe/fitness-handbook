'use strict';
const base=new URL('./',self.registration.scope);
const book='pulse-rose:'+base.pathname+':';
const version=book+'v1798272490159';
const files=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const full=path=>new URL(path,base).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version);
 await cache.addAll(files.map(f=>new Request(full(f),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(book)&&key!==version)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
 const item=u.pathname.slice(base.pathname.length)||'index.html';
 if(!files.includes(item))return;
 e.respondWith((async()=>{
   const saved=await (await caches.open(version)).match(full(item));
   if(item!=='index.html'&&saved)return saved;
   try{
     const r=await fetch(e.request,{cache:'no-cache',signal:AbortSignal.timeout(4000)});
     if(r.ok&&!r.redirected&&(item!=='index.html'||(await r.clone().text()).includes('pulse-rose-v1')))return r;
     return saved||r;
   }catch{return saved||Response.error()}
 })());
});
