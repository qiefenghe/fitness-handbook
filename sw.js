'use strict';
// Cache only the public handbook HTML. Training data and synchronization requests
// never go through this cache. Other projects on the same host are out of scope.
const home=new URL('./',self.registration.scope);
const cacheName='fitness-handbook-page-v1:'+home.pathname;
const readPage=async()=>{try{return await (await caches.open(cacheName)).match(home.href);}catch{return null;}};

async function refreshPage(){
  const response=await fetch(home.href,{cache:'no-cache',credentials:'omit',redirect:'error'});
  if(!response.ok||!/^text\/html\b/i.test(response.headers.get('Content-Type')||''))throw Error('Page unavailable');
  // Never persist a captive portal or an error document in place of the handbook.
  const body=await response.clone().text();
  if(!body.includes('gym-tracker-v2')||!body.includes('FitnessLinkSync')||!body.includes('</html>'))throw Error('Unexpected page');
  try{await (await caches.open(cacheName)).put(home.href,response.clone());}catch{}
  return response;
}
self.addEventListener('install',event=>{
  event.waitUntil(refreshPage().then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.mode!=='navigate')return;
  const url=new URL(req.url);
  if(url.origin!==home.origin||![home.pathname,home.pathname+'index.html'].includes(url.pathname))return;
  const live=refreshPage();
  // A slow connection must not keep a saved page from opening at the gym.
  event.waitUntil(live.catch(()=>{}));
  event.respondWith((async()=>{
    let timer;
    const saved=readPage();
    try{
      const slow=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),4500);});
      const page=await Promise.race([live,slow]).catch(()=>null);
      return page||await saved||await live;
    }finally{clearTimeout(timer);}
  })());
});
