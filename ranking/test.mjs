import worker from './worker.mjs';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
const db=new DatabaseSync(':memory:');
const DB={
 prepare(sql){const stmt=db.prepare(sql);let values=[];
  return {bind(...args){values=args;return this},run(){return stmt.run(...values)},all(){return {results:stmt.all(...values)}}}},
 batch(stmts){for(const q of stmts)q.run()}
};
const request=(board,record)=>worker.fetch(new Request('https://example.org/api/rank?board='+board,record?{method:'POST',headers:{Origin:'https://tenkai-t.github.io','Content-Type':'application/json'},body:JSON.stringify(record)}:{}),{DB});
const data={id:crypto.randomUUID(),score:4500,ne:1,chain:4,shots:180,ts:Date.now()};
assert.equal((await request('score',data)).status,200);
await request('score',{...data,score:3950,chain:6});
await request('score',{...data,id:crypto.randomUUID(),score:6750,ts:Date.now()-8*86400000});
for(const [board,expected] of Object.entries({score:[6750,4500],weekly:[4500],ne:[1,1],chain:[6,4]})){
 const {rows}=await (await request(board)).json();
 assert.deepEqual(rows.map(x=>x.value),expected);assert(!JSON.stringify(rows).includes(data.id))
}
assert.equal((await request('bad')).status,400);
assert.equal((await request('score',{...data,score:2e8})).status,400);
console.log('OK: four boards, weekly cutoff, per-player best, alias and validation');
