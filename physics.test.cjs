const assert=require('node:assert/strict'),P=require('./physics.js');
function gap(speed){
 const a=P.body(4,136,250),b=P.body(5,224,250),c=P.body(0,180,398,0,-speed),B=[a,b,c];
 let minY=400,squeeze=0,area=1;
 for(let j=0;j<450;j++){
   P.step(B,[]);minY=Math.min(minY,c.y);squeeze=Math.max(squeeze,c.squeeze);
   area=Math.min(area,...B.map(q=>P.area(q)/q.r**2))
 }
 assert.ok(c.squeeze<.1);assert.ok(area>.97);
 return {speed,minY,squeeze,area}
}
const gentle=gap(145),hard=gap(1400);
console.log(gentle,hard);
assert.ok(gentle.minY>250&&hard.minY<200&&hard.squeeze>gentle.squeeze);
assert.equal(P.shot(180,398),null);
assert.ok(P.shot(180,310).power<P.shot(180,170).power);
assert.equal(P.spill(P.body(1,180,250)),0);
assert.ok(P.spill(P.body(1,180,420))>.45);
assert.ok(P.spill(P.body(1,180,400))<.04);
let seed=7;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
let B=[],merges=0,peak=0,maxLevel=0;
for(let i=0;i<500;i++){
 const v=P.shot(rand()*320+20,rand()*245+75);
 B.push(P.body(Math.floor(rand()*3),180,398,v.vx,v.vy));
 for(let j=0;j<84;j++){
   const events=[];P.step(B,events);
   for(const e of events)if(e.type==='fusion'){
     const {a,b,x,y}=e,l=a.l+1;
     B=B.filter(q=>q!==a&&q!==b);
     if(l<10)B.push(P.body(l,x,y,(a.vx+b.vx)/2,(a.vy+b.vy)/2));
     maxLevel=Math.max(maxLevel,l);merges++;
   }
   for(const q of B)assert.ok(Number.isFinite(q.x+q.y+q.vx+q.vy+P.area(q)));
   peak=Math.max(peak,B.length)
 }
}
assert.ok(merges>300);console.log({merges,peak,maxLevel});
