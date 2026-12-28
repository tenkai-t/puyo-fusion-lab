'use strict';
// Set after provisioning the account-specific Cloudflare Worker.
const rankingEndpoint='https://puyo-fusion-ranking.t-t14.workers.dev/api/rank';
const Online=(()=>{
 const enabled=!!rankingEndpoint;
 async function request(kind,record){
   if(!enabled)throw Error('unconfigured');
   const r=await fetch(rankingEndpoint+'?board='+kind,{
     credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',
     signal:AbortSignal.timeout(8500),
     ...(record?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record)}:{})
   });
   if(!r.ok)throw Error(String(r.status));
   return r.json()
 }
 return {enabled,request};
})();
