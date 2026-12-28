// Named leaderboard. Previous named_bests are archived and never queried or cleared.
// Empty is an explicit anonymous entry. Invalid input must never fall back to anonymous.
function nickname(raw){
  if(raw==='')return '';
  if(typeof raw!=='string'||raw.length>48||/[\p{C}\p{Zl}\p{Zp}]/u.test(raw))return null;
  const name=raw.normalize('NFKC').trim();
  if(!/^[ぁ-ゖァ-ヺ一-鿿々ーA-Za-z0-9・_-]{1,12}$/u.test(name)||
     !/[ぁ-ゖァ-ヺ一-鿿A-Za-z]/u.test(name)||name.replace(/\D/g,'').length>=7)return null;
  const plain=name.toLowerCase().replace(/[ー・_-]/g,'')
    .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
    .replace(/[ぁぃぅぇぉゃゅょゎ]/g,c=>String.fromCharCode(c.charCodeAt(0)+1));
  const blocked=/死[ねぬんな]|氏ね|市ね|たひね|しね|しんでしま|しんでく|殺害|爆破予告|殺人|56す|消えろ|きえろ|殺[すせし]|ころ[すせし]|自殺|じさつ|馬鹿|ばか|あほ|阿呆|くそ|糞|ばかやろ|くたばれ|消え失せろ|きもす|うざい|うざっ|しにたい|死にたい|首つれ|ちんち|ちんげ|ちん凸|おめこ|痴漢行為|痴漢|淫乱|淫夢|裸画像|援交|売春|せふれ|勃起|ぱいぱい|おなに|うんち|ちんこ|ちんぽ|まんげ|せくろす|ふぁっく|ふあっく|ふぁく|ふあく|ざこ|雑魚|かす野郎|ぶす|きもい|きもすぎ|ごみくず|くず野郎|まんこ|おっぱい|おちん|うんこ|せっくす|せつくす|せくす|えっち|hentai|おちんちん|ちんちん|えろ|すけべ|変態|へんたい|性器|性交|陰茎|強姦|れいぷ|ぽるの|きちがい|がいじ|障害者差別|差別|運営|管理者|管理人|公式|かんりにん|こうしき|うんえい|かんりしや|すたっふ|すたつふ|運営者|admin|moderator|official|staff|support|https?|www|lineid|discord|tiktok|instagram|fuck|fukku|shit|bitch|bastard|asshole|dick|pussy|cunt|cock|porn|sex|nigg[ae]|niger|b1tch|5hit|fck|fuq|k1ll|s1ne|4ね|死n|しn[eぇ]|きえうせろ|killall|しこしこ|ちんk|まんk|faggot|rapist|kill(?:you|urself|yourself)|kys|shineyo|shinde|korosu|baka|chinko|manko|chinpo|unko|sekkusu/;
  const tests=[plain,plain.replace(/\d/g,''),plain.replace(/[0134578]/g,d=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b'})[d])];
  for(const s of tests){
    const folded=s.replace(/(.)\1+/gu,'$1');
    if(blocked.test(s)||blocked.test(folded)||blocked.test(folded.replace(/っ/g,''))||/^(かす|ごみ|くず|ちかん|あふお|しぬ|しな|しにたい|しんで|しねえ|ぼけ|あほう|たひね|shine|aho|kasu|kuso|zako|sine|sineyo|sin[eぇ]よ|ass|gm|rape)$/.test(folded))return null;
  }
  return name
}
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
const sql=`CREATE TABLE IF NOT EXISTS named_bests (
  board TEXT NOT NULL, player TEXT NOT NULL, alias TEXT NOT NULL, name TEXT NOT NULL,
  period INTEGER NOT NULL, value INTEGER NOT NULL, achieved INTEGER NOT NULL,
  PRIMARY KEY(board,player))`;
const upsert=`INSERT INTO named_bests (board,player,alias,name,period,value,achieved)
  VALUES (?,?,?,?,?,?,?)
  ON CONFLICT (board,player) DO UPDATE SET
  period=excluded.period,value=excluded.value,achieved=excluded.achieved
  WHERE excluded.period>named_bests.period OR
  (excluded.period=named_bests.period AND excluded.value>named_bests.value)`;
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
       const {id,score,chain,ne,shots,ts,season,name:raw}=JSON.parse(body);
       if(season!=='named-1')return reply({error:'season'},409);
       const name=nickname(raw);
       if(name===null)return reply({error:'name'},422);
       if(typeof id!=='string'||!/^([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/.test(id)
         ||![score,chain,ne,shots,ts].every(Number.isSafeInteger)||shots<1||shots>1e6
         ||score<10||score%5||score>shots*5000||chain<1||chain>shots||chain>1000
         ||ne<0||ne>Math.floor(shots/128)||ne*2560>score||ts>now+300000||ts<0)throw Error();
       record={id,name,score,weekly:score,chain,ne,ts};
     }catch{return reply({error:'record'},400)}
   }
   try{
     const db=env.DB;
     if(database!==db){
       await db.prepare(sql).run();
       await db.prepare('CREATE INDEX IF NOT EXISTS named_by_value ON named_bests(board,period,value DESC,achieved ASC)').run();
       database=db;
     }
     if(record){
       const {id,ts,name}=record;
       const alias=id.slice(0,8).toUpperCase();
       const rows=['score','chain','ne','weekly'].filter(b=>record[b]>0&&(b!=='weekly'||week(ts)===week(now)));
       const writes=rows.map(b=>db.prepare(upsert).bind(b,id,alias,name,b==='weekly'?week(now):0,record[b],now));
       // Keep the player's display name consistent even if scores did not improve.
       writes.push(db.prepare('UPDATE named_bests SET name=? WHERE player=? AND name<>?').bind(name,id,name));
       await db.batch(writes);
       return reply({ok:true,alias,name})
     }
     const data=await db.prepare('SELECT alias,name,value FROM named_bests WHERE board=? AND period=? ORDER BY value DESC, achieved ASC,alias ASC LIMIT 50').bind(board,board==='weekly'?week(now):0).all();
     return reply({board,season:'named-1',rows:data.results.map(r=>({...r,name:nickname(r.name)||''}))});
   }catch{return reply({error:'unavailable'},503)}
 }
};
