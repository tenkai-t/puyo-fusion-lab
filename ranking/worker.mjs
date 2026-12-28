// Cloudflare Worker for the public, opt-in scoreboard. No names or saved boards.
const origin='https://tenkai-t.github.io';
const headers={
  'Access-Control-Allow-Origin':origin,
  'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers':'Content-Type',
  'Cache-Control':'no-store',
  'Content-Type':'application/json; charset=utf-8',
  'X-Content-Type-Options':'nosniff'
};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
function week(ms){
  const d=new Date(ms+32400000);
  return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-(d.getUTCDay()+6)%7)-32400000
}
const sql=`CREATE TABLE IF NOT EXISTS bests (
  board TEXT NOT NULL, player TEXT NOT NULL, alias TEXT NOT NULL,
  period INTEGER NOT NULL, value INTEGER NOT NULL, achieved INTEGER NOT NULL,
  PRIMARY KEY(board,player))`;
const upsert=`INSERT INTO bests (board,player,alias,period,value,achieved)
  VALUES (?,?,?,?,?,?)
  ON CONFLICT (board,player) DO UPDATE SET
  period=excluded.period,value=excluded.value,achieved=excluded.achieved
  WHERE excluded.period>bests.period OR
  (excluded.period=bests.period AND excluded.value>bests.value)`;
let database;
export default {
 async fetch(req,env){
   const url=new URL(req.url),method=req.method;
   if(method==='OPTIONS')return new Response(null,{status:204,headers});
   if(url.pathname==='/')return reply({game:'ぷよ核融合ラボ',scores:'/api/rank',play:origin+'/puyo-fusion-lab/'});
   if(url.pathname!=='/api/rank')return reply({error:'not_found'},404);
   const board=url.searchParams.get('board')||'score',now=Date.now();
   if(!['score','weekly','chain','ne'].includes(board))return reply({error:'board'},400);
   if(method!=='POST'&&method!=='GET')return reply({error:'method'},405);
   let record;
   if(method==='POST'){
     if(req.headers.get('origin')!==origin)return reply({error:'origin'},403);
     if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>512)return reply({error:'format'},400);
     try{
       const body=await req.text();
       if(body.length>512)throw Error();
       const {id,score,chain,ne,shots,ts}=JSON.parse(body);
       if(typeof id!=='string'||!/^([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/.test(id)
         ||![score,chain,ne,shots,ts].every(Number.isSafeInteger)||shots<1||shots>1e6
         ||score<10||score%5||score>shots*5000||chain<1||chain>shots||chain>1000
         ||ne<0||ne>Math.floor(shots/128)||ne*2560>score||ts>now+300000||ts<0)throw Error();
       record={id,score,weekly:score,chain,ne,ts};
     }catch{return reply({error:'record'},400)}
   }
   try{
     const db=env.DB;
     if(database!==db){
       await db.prepare(sql).run();
       await db.prepare('CREATE INDEX IF NOT EXISTS by_value ON bests(board,period,value DESC,achieved ASC)').run();
       database=db;
     }
     if(record){
       const {id,ts}=record;
       const alias=id.slice(0,8).toUpperCase();
       const rows=['score','chain','ne','weekly'].filter(b=>record[b]>0&&(b!=='weekly'||week(ts)===week(now)));
       await db.batch(rows.map(b=>db.prepare(upsert).bind(b,id,alias,b==='weekly'?week(now):0,record[b],now)));
       return reply({ok:true,alias})
     }
     const data=await db.prepare('SELECT alias,value FROM bests WHERE board=? AND period=? ORDER BY value DESC, achieved ASC LIMIT 50').bind(board,board==='weekly'?week(now):0).all();
     return reply({board,rows:data.results});
   }catch{return reply({error:'unavailable'},503)}
 }
};
