'use strict';
const Jelly=(()=>{
 const P=LabPhysics,{N,cos,sin,cx,cy,muzzle,ring}=P;
 const cv=document.querySelector('#c'),g=cv.getContext('2d'),tau=2*Math.PI;
 const palettes=[
  'ff87ae ffd763 a5f266 51efca 5edcff 8d9fff c197ff ff92ef ff985d e2fbff',
  '74edff 88a7ff bbb2ff f88ddb b4f2ff 91f5c3 f9e8ff 72b0ff 66e5ed eefcff',
  'ffb8c9 ffe0a4 cbefa3 a2eedb aaddfa bfc6ff e2bcff ffbfe3 ffc4a8 fff9dc',
  'ff498f ffe13a 86ff49 00ffba 27dbff 6592ff b66eff ff62ec ff8034 deffff',
  '70ffe1 84c9ff b9a1ff e382ff 68ffae c6f7ff 7eb4ff 72f6ed f7acea e8ffb9',
  '58d6ec 75f4c0 95afff e19dff 55c8ff 63e2da 8295fc d898ed 3fe4ff d8ffff',
  'ffd1a9 ffe792 b0afff 8fdffb f5a1d4 92a5ff 9fefed b293f7 ff907e ffffff',
  'f9fafc bfc9d8 e4e9ee 9cacc9 f2f2f2 b4bed4 d7dbe8 f1faff a4b0cd ffffff',
  'f6a7bf ffd58f b5d68e 9cd9ae 9dd9e1 c6b3fc ec99b2 f3a8db ecb088 fff1d1'
 ].map(p=>p.split(' ').map(c=>'#'+c));
 let colors=palettes[0], t=0;
 const star=(x,y,r,col)=>{g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x,y,x+r*.72,y);g.quadraticCurveTo(x,y,x,y+r);g.quadraticCurveTo(x,y,x-r*.72,y);g.quadraticCurveTo(x,y,x,y-r);g.fillStyle=col;g.fill()};
 const circle=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill()};
 function arc(x,y,r,c,w=1,start=0,span=tau){
   g.beginPath();g.arc(x,y,r,start,start+span);g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 function gradient(x,y,r,stops){
   let gr=g.createRadialGradient(x,y,0,x,y,r);
   for(const [p,c] of stops)gr.addColorStop(p,c);return gr;
 }
 function print(s,x,y,size,col){
   g.textAlign='center';g.textBaseline='middle';g.font='800 '+size+'px system-ui,sans-serif';
   g.fillStyle=col;g.fillText(s,x,y)
 }
 function blob(b,E,scale=1,stretch=null){
   const {x,y,r,l,rad}=b,c=colors[l];
   g.save();g.translate(x,y);g.scale(scale,scale);
   if(stretch){g.rotate(stretch.a);g.scale(stretch.k,1/stretch.k);g.rotate(-stretch.a)}
   let halo=r*1.48;
   circle(0,0,halo,gradient(0,0,halo,[[.5,c+'54'],[1,c+'00']]));
   g.beginPath();
   if(!rad)g.arc(0,0,r,0,tau);
   else{
     let px=cos[N-1]*rad[N-1],py=sin[N-1]*rad[N-1];
     g.moveTo((px+rad[0])/2,py/2);
     for(let i=0;i<N;i++){
       const j=(i+1)%N,X=cos[i]*rad[i],Y=sin[i]*rad[i];
       g.quadraticCurveTo(X,Y,(X+cos[j]*rad[j])/2,(Y+sin[j]*rad[j])/2);
     }
     g.closePath();
   }
   g.fillStyle=gradient(-.07*r,-.16*r,r*1.24,[[0,'#ffffff'],[.18,c],[.5,c+'ee'],[.75,c+'a6'],[1,c+'ec']]);g.fill();
   g.strokeStyle='#f5ffffb8';g.lineWidth=1.1;g.stroke();
   g.save();g.clip();
   let film=g.createLinearGradient(0,-r,0,r);
   [[0,'#ffffffac'],[.39,'#ffffff0d'],[.65,'#10155022'],[.81,'#19113a47'],[1,'#ffffff79']].forEach(([k,v])=>film.addColorStop(k,v));
   g.fillStyle=film;g.fillRect(-r*1.6,-r*1.6,r*3.2,r*3.2);
   if(rad){
     const k=rad[16]/r;
     g.save();g.scale(k,k);g.translate(-.38*r,-.61*r);g.rotate(-.45);
     g.beginPath();g.ellipse(0,0,.27*r,.096*r,0,0,tau);g.fillStyle='#ffffffce';g.fill();g.restore()
   }else circle(-r*.41,-r*.53,r*.13,'#ffffffda');
   for(let j=0;j<3+l;j++){
     let a=t*(j%2?.48:-.34)+j*4.3+l*.8,R=r*(.55+.24*Math.sin(7*j+2));
     circle(Math.cos(a)*R,Math.sin(a)*R,.65+r*.012,'#ffffff98')
   }
   arc(0,0,r*.83,'#ffffff85',r*.047,.53,.8);
   if(l>=5)star(r*.48,-r*.46,r*.14,'#ffffffeb');
   g.restore();g.restore();
   print(E[l],x,y,Math.max(9,r*.81*scale*(1-(b.squeeze||0)*.44)),'#0b1536')
 }
 function backdrop(intro){
   const base=gradient(cx,cy,ring,[[0,'#1b3354'],[.6,'#101c3b'],[1,'#101833']]);
   circle(cx,cy,ring,base);
   for(let j=0;j<113;j++){
     const x=(j*137.9+13)%360,y=(j*j*7.7+59)%434+64;
     g.globalAlpha=.37+.22*Math.sin(j+t*1.2);
     if(j%15===0)star(x,y,3,'#b6fcff');else circle(x,y,.4+j%4*.16,'#b5d2ff');
   }
   g.globalAlpha=1;
   for(let i=0;i<3;i++)arc(cx,cy,48+i*40,'#9de8ff0c',.8);
   arc(cx,cy,ring,'#71d7ff11',10);arc(cx,cy,ring,'#71d7ff35',4);
   arc(cx,cy,ring,'#70dfe9',1.4);
   for(let i=0;i<72;i++)arc(cx,cy,ring+5,i%6?'#85defb55':'#d8faffd0',i%6?2:4,tau*i/72,.006);
   for(let i=0;i<3;i++)arc(cx,cy,ring,'#dcffff',2,t*.18+tau*i/3,.24);
   if(!intro){star(cx,cy,6,'#9fefffbd');arc(cx,cy,10,'#81f3ff33');return}
   g.save();g.translate(cx,cy);g.rotate(-.42);g.scale(1,.7);arc(0,0,150,'#79dfff2e');g.restore();
 }
 function draw(s,time){
   t=time;const {E,B,aim,next,fx,started,cool}=s;
   g.setTransform(2,0,0,2,0,-60);g.clearRect(0,30,360,440);
   backdrop(!started);
   if(!started){
     for(let i=0;i<6;i++){
       let a=[-.90,.16,1.08,2.43,3.23,4.23][i]+.032*Math.sin(t+i);
       blob({l:[1,2,4,6,0,3][i],x:cx+145*Math.cos(a),y:cy+144*Math.sin(a),r:[23,14,22,16,25,13][i]},E);
     }
     return;
   }
   for(const b of B){
     if(b.link&&b.link.a===b){
       const f=b.link;
       g.beginPath();g.moveTo(b.x,b.y);g.lineTo(f.b.x,f.b.y);
       g.strokeStyle=colors[b.l];g.lineWidth=b.r*(.6+f.t*8);g.stroke()
     }
     const k=b.link?1-b.link.t*3.4:b.born!==undefined?1-.44*Math.exp(-b.born*9)*Math.cos(24*b.born):1;
     blob(b,E,k);
   }
   for(const b of B)if(b.out>0&&!b.link){
     const a=Math.atan2(b.y-cy,b.x-cx),u=b.out/3;
     arc(cx,cy,ring,'#ff6588',5,a-.32,.64);
     const x=cx+Math.cos(a)*Math.min(143,Math.hypot(b.x-cx,b.y-cy)),y=cy+Math.sin(a)*Math.min(143,Math.hypot(b.x-cx,b.y-cy));
     circle(x,y,14,'#481633ed');arc(x,y,13,'#ff839b',3,-Math.PI/2,tau*(1-u));
     print(Math.max(1,Math.ceil(3-b.out)),x,y,15,'#fff')
   }
   const v=aim&&P.shot(aim.x,aim.y);
   if(v){
     let i=0;
     for(const [x,y] of P.guide(v,P.radii[next],B)){
       g.globalAlpha=1-i/24;circle(x,y,2.5-i++*.06,v.power>.78?'#ffd39e':'#edffff')
     }
   }
   g.globalAlpha=cool>0?.38:1;
   arc(cx,muzzle,P.radii[next]+6,'#ceffff80',1);
   if(v)arc(cx,muzzle,P.radii[next]+7,'#a5ffeb',2.5,-Math.PI/2,v.power*tau);
   blob({l:next,x:cx,y:muzzle,r:P.radii[next]},E,1,v?{k:1+.24*v.power,a:Math.atan2(v.vy,v.vx)}:null);
   g.globalAlpha=1;
   for(const f of fx){
     const q=f.t/f.life,c=colors[Math.min(9,f.l)],r=f.r*(.7+1.8*Math.sqrt(q));
     g.globalAlpha=1-q;
     circle(f.x,f.y,r,gradient(f.x,f.y,r,[[0,'#ffffff80'],[.5,c+'22'],[1,c+'00']]));
     arc(f.x,f.y,r,c,2.6*(1-q));
     for(let i=0;i<5+f.l*2;i++){
       let a=i*2.4,d=r*(.68+(i%5)*.13);
       star(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d,(i%3+1)*(1+f.l*.17),'#faffff')
     }
     print('+'+f.points,f.x,Math.max(60,f.y-f.r-18-q*24),15,'#fff');
   }
   g.globalAlpha=1;
 }
 return {draw,select(i){colors=palettes[i]},color(i){return colors[i]}};
})();
