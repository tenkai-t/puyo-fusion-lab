// Radial soft bodies. Lengths are in board pixels, time in seconds.
'use strict';
const LabPhysics=(()=>{
  const N=24, TAU=2*Math.PI, h=1/180, cx=180, cy=250, ring=170, muzzle=398;
  const radii=[17,22,27,32,37,43,49,56,63,71];
  const arr=()=>new Float64Array(N), cos=arr(),sin=arr();
  const clamp=(a,l,u)=>Math.min(u,Math.max(l,a));
  for(let i=0;i<N;i++){cos[i]=Math.cos(TAU*i/N);sin[i]=Math.sin(TAU*i/N)}
  function body(l,x,y,vx=0,vy=0,age=0,out=0){
    const r=radii[l];
    return {l,x,y,vx,vy,r,age,out,rad:arr().fill(r),u:arr(),before:arr(),extent:r,
      squeeze:0,pressed:false,link:null,source:0,depth:0,active:0};
  }
  function drive(b,dt){
    const dx=cx-b.x,dy=cy-b.y,d=Math.max(23,Math.hypot(dx,dy));
    const a=420*dt/d,k=Math.exp(-2.2*dt);
    b.vx=(b.vx+dx*a)*k;b.vy=(b.vy+dy*a)*k;
    b.x+=b.vx*dt;b.y+=b.vy*dt;
  }
  function advance(b){
    b.age+=h;b.active=Math.max(0,b.active-h);
    drive(b,h);
    b.px=b.x;b.py=b.y;
    const {r,rad,u,before}=b;
    before.set(rad);
    // Damped circular membrane with local curvature and rest length springs.
    for(let i=0;i<N;i++){
      let bend=before[(i+1)%N]+before[(i+N-1)%N]-2*before[i];
      u[i]=(u[i]+h*(200*(r-before[i])+1260*bend))*.944;
      rad[i]+=u[i]*h;
    }
    b.extent=Math.min(1.6*r,b.extent+2);
  }
  function area(b){
    let a=0;
    for(let i=0;i<N;i++)a+=b.rad[i]*b.rad[(i+1)%N];
    return a/N;
  }
  function inflate(b){
    const {r,rad}=b;
    let gain=clamp(Math.sqrt(r*r/area(b)),.89,1.14);
    for(let i=0;i<N;i++)rad[i]=clamp(rad[i]*gain,r*.45,r*1.54);
  }
  // Project vertices against the opposite membrane. The reaction moves both
  // centers and locally compresses both surfaces. Never use render-only squash.
  function probe(a,b,dx,dy,d){
    let deepest=0, count=0;
    const limit=b.extent*b.extent, m=a.r*a.r/(a.r*a.r+b.r*b.r);
    for(let i=0;i<N;i++){
      const dot=(cos[i]*dx+sin[i]*dy)/d;
      if(dot<.08)continue;
      const x=cos[i]*a.rad[i]-dx,y=sin[i]*a.rad[i]-dy,sq=x*x+y*y;
      if(sq>limit)continue;
      let k=Math.atan2(y,x)*N/TAU;if(k<0)k+=N;
      const j=Math.floor(k)%N,next=(j+1)%N,f=k-Math.floor(k);
      const pen=b.rad[j]*(1-f)+b.rad[next]*f-Math.sqrt(sq);
      if(pen<=0)continue;
      deepest=Math.max(deepest,pen);count++;
      if(a.l===b.l)break;
      const z=Math.min(pen,6)*.55;
      a.rad[i]-=z*(1-m)*dot;
      b.rad[j]-=z*m*(1-f);b.rad[next]-=z*m*f;
    }
    return count?deepest:0;
  }
  function contact(a,b,events){
    if(a.link||b.link)return;
    let dx=b.x-a.x,dy=b.y-a.y;
    if(dx*dx+dy*dy>(a.extent+b.extent)**2)return;
    if(!dx&&!dy)dy=-.001;
    const d=Math.hypot(dx,dy),nx=dx/d,ny=dy/d;
    let pen=Math.max(probe(a,b,dx,dy,d),probe(b,a,-dx,-dy,d),(a.r+b.r)*.54-d);
    if(pen<=0)return;
    if(a.l===b.l){
      a.link=b.link={a,b,t:0,x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      events.push({type:'join',a,b});return;
    }
    let speed=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
    if(speed>115)events.push({type:'hit',speed,x:a.x+nx*a.r,y:a.y+ny*a.r,l:a.l});
    if(speed>35&&a.source!==b.source){
      const from=a.source>b.source?a:b,to=from===a?b:a;
      if(from.active>0){to.source=from.source;to.active=Math.max(.1,from.active-.08);to.depth=from.depth}
    }
    const m=b.r*b.r/(a.r*a.r+b.r*b.r);
    let correction=Math.max(pen*.19,((a.r+b.r)*.58-d)*.65);
    a.x-=nx*correction*m;a.y-=ny*correction*m;
    b.x+=nx*correction*(1-m);b.y+=ny*correction*(1-m);
  }
  function finish(b,events){
    const {r,rad,u,before}=b;
    const d=Math.hypot(b.x-cx,b.y-cy);
    if(d>ring+40){b.x=cx+(b.x-cx)*(ring+40)/d;b.y=cy+(b.y-cy)*(ring+40)/d}
    b.vx=clamp(b.vx+.83*(b.x-b.px)/h,-1550,1550);
    b.vy=clamp(b.vy+.83*(b.y-b.py)/h,-1550,1550);
    let min=r;b.extent=r;
    for(let i=0;i<N;i++){
      u[i]=clamp((rad[i]-before[i])/h,-360,360);
      b.extent=Math.max(b.extent,rad[i]);min=Math.min(min,rad[i]);
    }
    b.squeeze=1-min/r;
    if(b.squeeze>.18&&!b.pressed){b.pressed=true;events.push({type:'press',l:b.l})}
    if(b.squeeze<.06&&b.pressed){b.pressed=false;events.push({type:'pop',l:b.l})}
  }
  // Polygon fan quadrature. Each triangle has equal angular width, but its
  // true area changes when the membrane is compressed.
  function spill(b){
    const dx=b.x-cx,dy=b.y-cy;
    if(dx*dx+dy*dy<(ring-b.extent)**2)return 0;
    let total=0,outer=0;
    for(let i=0;i<N;i++){
      const j=(i+1)%N,a=b.rad[i]*b.rad[j];
      const x=(cos[i]*b.rad[i]+cos[j]*b.rad[j])*.5,y=(sin[i]*b.rad[i]+sin[j]*b.rad[j])*.5;
      total+=a;
      const A=x*x+y*y,B=dx*x+dy*y,D=B*B-A*(dx*dx+dy*dy-ring*ring);
      if(D<=0){outer+=a;continue}
      const v=Math.sqrt(D);
      outer+=a*(1-clamp((v-B)/A,0,1)**2+clamp((-v-B)/A,0,1)**2);
    }
    return outer/total;
  }
  function step(list,events){
    for(const b of list)if(!b.link)advance(b);
    for(let pass=0;pass<3;pass++){
      for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)contact(list[i],list[j],events);
      for(const b of list)if(!b.link){inflate(b);if(pass===2)inflate(b)}
    }
    for(const b of list){
      if(!b.link){finish(b,events);continue}
      const f=b.link;
      if(f.a!==b)continue;
      f.t+=h;
      for(const q of [f.a,f.b]){q.x+=(f.x-q.x)*.07;q.y+=(f.y-q.y)*.07}
      if(f.t>=.125)events.push({type:'fusion',...f});
    }
  }
  function shot(x,y){
    const dx=x-cx,dy=y-muzzle,d=Math.hypot(dx,dy);
    if(d<21)return null;
    const power=clamp((d-21)/247,0,1),v=140+1260*power**1.27;
    return {vx:v*dx/d,vy:v*dy/d,power};
  }
  function guide(v,r,list){
    let p={x:cx,y:muzzle,...v},dots=[];
    for(let i=1;i<=90;i++){
      drive(p,h);
      for(const b of list){
        if(b.link)continue;
        let k=Math.round(Math.atan2(p.y-b.y,p.x-b.x)*N/TAU+N)%N;
        if((p.x-b.x)**2+(p.y-b.y)**2<(r+b.rad[k])**2)return dots;
      }
      if(Math.hypot(p.x-cx,p.y-cy)>ring+5)break;
      if(i%5===0)dots.push([p.x,p.y]);
    }
    return dots;
  }
  return {N,cos,sin,h,cx,cy,muzzle,ring,radii,body,step,shot,guide,spill,area,clamp};
})();
if(typeof module!=='undefined')module.exports=LabPhysics;
