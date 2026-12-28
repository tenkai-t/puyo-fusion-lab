'use strict';
const Lab=(()=>{
 const P=LabPhysics,$=id=>document.getElementById(id),canvas=$('c'),panel=$('panel');
 const E=['H','He','Li','Be','B','C','N','O','F','Ne'];
 const names=['水素','ヘリウム','リチウム','ベリリウム','ホウ素','炭素','窒素','酸素','フッ素','ネオン'];
 const num=n=>Number.isFinite(n)&&n>=0?n:0,level=n=>Number.isInteger(n)&&n>=0&&n<10;
 const rnd=()=>{let n=Math.random();return n<.55?0:n<.85?1:2};
 function get(key,fallback){try{return JSON.parse(localStorage.getItem('pfl'+key))??fallback}catch{return fallback}}
 function put(key,value){try{localStorage.setItem('pfl'+key,JSON.stringify(value))}catch{$('status').textContent='保存できません'}}
 let best=num(get('',0)),found=E.map((_,i)=>!!get('_found',[])[i]);
 const stats={total:0,maxChain:0,ne:0,double:0,clear:0,skin:0,sound:true,vibrate:true,history:[],...get('_stats',{})};
 const saveStats=()=>put('_stats',stats);
 function initial(){
   return {E,B:[],score:0,next:rnd(),after:rnd(),shots:0,fusions:0,maxL:-1,chain:0,ne:0,aim:null,fx:[],cool:0,slow:0,started:false,over:false,prevBest:best,alert:0};
 }
 let s=initial(),pointer=null,lastSave=0,dirty=false,comboTimer=0,warning=0;
 function restore(){
   const d=get('_save',null);
   if(!d||d.v!==1||!Array.isArray(d.B)||d.B.length>200||!level(d.next)||!level(d.after)||!Number.isFinite(d.score))return false;
   if(!d.B.every(b=>b&&level(b.l)&&[b.x,b.y,b.vx,b.vy].every(Number.isFinite)))return false;
   for(const k of ['score','next','after','shots','fusions','chain','ne'])s[k]=num(d[k]);
   s.maxL=level(d.maxL)?d.maxL:-1;
   s.B=d.B.map(q=>{
     const b=P.body(q.l,q.x,q.y,q.vx,q.vy,num(q.age),num(q.out));
     if(Array.isArray(q.rad)&&q.rad.length===P.N&&q.rad.every(n=>n>=b.r*.44&&n<=b.r*1.55))b.rad.set(q.rad);
     if(Array.isArray(q.u)&&q.u.length===P.N&&q.u.every(Number.isFinite))b.u.set(q.u);
     b.extent=Math.max(...b.rad);
     for(let k of ['source','depth','active'])b[k]=num(q[k]);
     s.maxL=Math.max(s.maxL,q.l);found[q.l]=true;return b
   });
   stats.total=Math.max(num(stats.total),s.fusions);stats.maxChain=Math.max(num(stats.maxChain),s.chain);
   return true
 }
 const resumed=restore();
 function save(){
   if(!s.started||s.over||!s.shots)return;
   const B=s.B.map(({x,y,l,vx,vy,age,out,rad,u,source,depth,active})=>({x,y,l,vx,vy,age,out,rad:Array.from(rad),u:Array.from(u),source,depth,active}));
   const {score,next,after,fusions,shots,maxL,chain,ne}=s;
   // Maintain v1 keys and coordinates; old clients can ignore membrane data.
   put('_save',{v:1,B,score,next,after,fusions,shots,maxL,chain,ne});
   dirty=false;lastSave=0
 }
 function clear(){try{localStorage.removeItem('pfl_save')}catch{}}
 function begin(reset){
   unlock();if(reset){s=initial();clear()}
   s.started=true;comboTimer=warning=0;$('combo').textContent='';$('intro').hidden=true;
   if(panel.open)panel.close();hud();readout()
 }
 function add(l,x,y,vx,vy,age){
   const b=P.body(l,x,y,vx,vy,age);
   s.B.push(b);s.maxL=Math.max(s.maxL,l);
   if(!found[l]){found[l]=true;put('_found',found);hud()}
   return b
 }
 function atom(i){return '<span class="atom" style="--col:'+Jelly.color(i)+'">'+E[i]+'</span>'}
 function hud(){
   $('score').textContent=s.score.toLocaleString();$('best').textContent=best.toLocaleString();
   $('path').innerHTML=E.map((e,i)=>'<div class="'+(found[i]?'':'unknown')+'">'+atom(i)+names[i]+'</div>').join('');
   $('nextBall').innerHTML=atom(s.after);
   $('next').style.visibility=s.started?'visible':'hidden'
 }
 function readout(){
   const v=s.aim&&P.shot(s.aim.x,s.aim.y);
   $('bar').style.width=(v?v.power*100:0)+'%';
   $('hint').textContent=!s.started?'近くで弱く、遠くで強く発射':!s.aim?'ねらって離す ・ 発射台で取消':!v?'ここで離すと取り消し':['極弱','弱','中','強','最大'][Math.min(4,Math.floor(v.power*4.1))]+'　'+Math.round(v.power*100)+'%';
   $('status').textContent=s.alert?'外にはみ出しています！':'円の外に3秒で終了'
 }
 function position(e){
   const box=canvas.getBoundingClientRect(),k=Math.min(box.width/360,box.height/440);
   return {x:(e.clientX-box.left-box.width/2)/k+180,y:(e.clientY-box.top-box.height/2)/k+250}
 }
 function cancel(){s.aim=null;pointer=null;readout()}
 canvas.onpointerdown=e=>{
   if(!s.started||panel.open||s.over||pointer!==null||e.button!==0)return;
   unlock();pointer=e.pointerId;canvas.setPointerCapture(pointer);s.aim=position(e);readout();audio('ready')
 };
 canvas.onpointermove=e=>{if(pointer===e.pointerId){s.aim=position(e);readout()}};
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointer===e.pointerId)cancel()};
 canvas.onpointerup=e=>{
   if(pointer!==e.pointerId)return;
   const p=position(e),v=P.shot(p.x,p.y);cancel();
   if(!v||s.cool>0||panel.open||s.over||!s.started)return;
   const b=add(s.next,P.cx,P.muzzle,v.vx,v.vy,0);
   b.source=++s.shots;b.active=2;
   for(let i=0;i<P.N;i++){
     const a=Math.atan2(v.vy,v.vx)-i*Math.PI*2/P.N;
     b.rad[i]*=1+.18*v.power*Math.cos(2*a)
   }
   b.extent=Math.max(...b.rad);audio('shot',v.power);s.next=s.after;s.after=rnd();s.cool=.39;hud();save()
 };
 function fuse(f){
   const {a,b,x,y}=f,l=a.l+1;
   s.B=s.B.filter(o=>o!==a&&o!==b);
   const seed=[a,b].filter(q=>q.active>0).sort((q,w)=>w.depth-q.depth||w.source-q.source)[0];
   const depth=(seed?.depth||0)+1,source=seed?.source||s.shots;
   const mult=[0,1,1.5,2,3,5,8][Math.min(depth,6)],points=(2**l*5+(l===10?5000:0))*mult;
   s.chain=Math.max(s.chain,depth);s.score+=points;s.fusions++;dirty=true;
   const before=earned();
   stats.total++;stats.maxChain=Math.max(stats.maxChain,depth);
   if(l===9){s.ne++;stats.ne++}
   if(l===10){stats.double++;if(!s.B.length)stats.clear++}
   const r=P.radii[Math.min(l,9)];
   if(l<10){
     let q=add(l,x,y,(a.vx+b.vx)/2,(a.vy+b.vy)/2,Math.min(a.age,b.age));
     Object.assign(q,{active:1.65,source,depth,born:0});
     for(let i=0;i<P.N;i++)q.u[i]=Math.cos(i*Math.PI*4/P.N)*r*4
   }
   for(const o of s.B){
     let dx=o.x-x,dy=o.y-y,d=Math.hypot(dx,dy);
     if(!d||d>r*2.6+o.r||o.link)continue;
     let force=(1-d/(r*2.6+o.r))*(52+9*l);
     o.vx+=force*dx/d;o.vy+=force*dy/d;
     if(force>15&&(!o.active||o.source<=source)){o.depth=o.active&&o.source===source?Math.max(depth,o.depth):depth;o.active=1.1;o.source=source}
   }
   s.fx.push({x,y,r,l,points,t:0,life:.42+l*.038});
   if(depth>=4||l>=9)s.slow=.23;
   if(s.score>best){best=s.score;put('',best)}
   $('combo').textContent=l===10?'星の誕生！':l===9?'Ne 誕生！':depth>=2?depth+'連鎖 ×'+mult:'+'+points;
   comboTimer=1.5;audio('merge',l,depth);buzz(12+4*l);
   saveStats();hud();const prizes=earned().filter((v,i)=>v&&!before[i]);
   if(prizes.length)notify('実績達成　'+prizes.join('・'))
 }
 function step(){
   const events=[];P.step(s.B,events);
   for(const ev of events){
     if(ev.type==='fusion')fuse(ev);
     else if(ev.type==='hit'){audio('hit',ev.l,ev.speed);if(ev.speed>650)buzz(10)}
     else if(ev.type==='press'||ev.type==='pop')audio(ev.type,ev.l)
   }
   let alert=0;
   for(const b of s.B){
     if(b.born!==undefined)b.born+=P.h;
     const spill=!b.link&&b.age>2?P.spill(b):0;
     b.out=spill>(b.out>0?.085:.115)?b.out+P.h:0;
     alert=Math.max(alert,b.out)
   }
   const change=!!alert!==!!s.alert;s.alert=alert;
   if(change)readout();
   if(alert>=3)end()
 }
 function end(){
   s.over=true;cancel();clear();
   stats.history.unshift({ts:Date.now(),score:s.score,chain:s.chain,ne:s.ne,shots:s.shots});
   stats.history=stats.history.slice(0,200);
   for(const k of ['score','weekly','ne','chain']){
     const key=k==='weekly'?'score':k;
     stats[k+'Top']=[stats.history[0],...(stats[k+'Top']||[])].filter(r=>k!=='weekly'||r.ts>=week()).sort((a,b)=>b[key]-a[key]||b.score-a.score||a.ts-b.ts).slice(0,50)
   }saveStats();
   audio('end');result()
 }
 let ac,lastSound={},lastBuzz=0;
 function unlock(){if(!stats.sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}}
 function buzz(ms){if(stats.vibrate&&performance.now()-lastBuzz>100&&navigator.vibrate){navigator.vibrate(ms);lastBuzz=performance.now()}}
 function sound(from,to,duration,vol,delay=0,type='sine'){
   const n=ac.currentTime+delay,o=ac.createOscillator(),v=ac.createGain();
   o.type=type;o.frequency.setValueAtTime(from,n);o.frequency.exponentialRampToValueAtTime(to,n+duration*.78);
   v.gain.setValueAtTime(.0001,n);v.gain.exponentialRampToValueAtTime(vol,n+.009);v.gain.exponentialRampToValueAtTime(.0001,n+duration);
   o.connect(v).connect(ac.destination);o.start(n);o.stop(n+duration+.01)
 }
 function audio(kind,l=0,k=0){
   if(!ac||!stats.sound)return;
   const n=ac.currentTime;
   if(kind!=='merge'&&n-(lastSound[kind]??-1)<.095)return;
   lastSound[kind]=n;
   const f=310-l*19;
   switch(kind){
     case 'ready':sound(145,248,.17,.065);break;
     case 'shot':sound(225,520+740*l,.17+.08*l,.09+.04*l,0,'triangle');break;
     case 'hit':sound(f,f*.41,.15,Math.min(.16,k/4400));break;
     case 'press':sound(f*.9,f*.33,.17,.07);break;
     case 'pop':sound(f*.55,f*1.3,.15,.055);break;
     case 'merge':{
       const note=(475-24*l)*2**(Math.min(k-1,9)/9);
       sound(note*.68,note*1.82,.29,.19);sound(note*1.97,note*1.55,.33,.09,.075);
       if(l>=5)sound(note*.45,note*.75,.48,.17);
       if(l>=9)sound(980,1970,.8,.08,.17);break
     }
     case 'warning':sound(460+80*l,380+80*l,.14,.08);break;
     case 'end':sound(310,78,.55,.15);break
   }
 }
 let toastTimer;
 function notify(msg){$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',2400)}
 function frame(now){
   let dt=Math.min(.065,(now-last)/1000);last=now;
   if(s.started&&!s.over&&!panel.open&&!document.hidden){
     s.cool=Math.max(0,s.cool-dt);s.slow=Math.max(0,s.slow-dt);
     accumulator+=dt*(s.slow>0?.49:1);
     while(accumulator>=P.h&&!s.over){step();accumulator-=P.h}
     if(s.alert){warning-=dt;if(warning<=0){audio('warning',s.alert);warning=.72-s.alert*.16}}else warning=0;
     if(comboTimer>0&&(comboTimer-=dt)<=0)$('combo').textContent='';
     s.fx=s.fx.filter(f=>(f.t+=dt)<f.life);
     lastSave+=dt;if(dirty||lastSave>1)save()
   }
   if(!panel.open)Jelly.draw(s,now/1000);
   requestAnimationFrame(frame)
 }
 addEventListener('pagehide',save);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();save()}last=performance.now()});
 const skins=['星雲ジェリー','クリスタル','パステル','ネオン','オーロラ','深海','星空','モノクロ','和菓子'];
 const achievements=['初めての核融合','炭素の誕生','ネオンの誕生','ネオン同士の融合','5連鎖達成','10連鎖達成','累計1,000回融合','全消し'];
 function earned(){return [stats.total>0||found.slice(3).some(Boolean),found[5],found[9],stats.double>0,stats.maxChain>=5,stats.maxChain>=10,stats.total>=1000,stats.clear>0].map((ok,i)=>ok?achievements[i]:'')}
 function button(id,txt,cls=''){return '<button id="'+id+'" class="'+cls+'">'+txt+'</button>'}
 function bind(id,fn){$(id).onclick=fn}
 function show(title,html,locked=false){
   cancel();save();$('heading').textContent=title;$('content').innerHTML=html;$('close').hidden=locked;
   panel.oncancel=e=>{if(locked)e.preventDefault()};
   if(!panel.open)panel.showModal();panel.scrollTop=0
 }
 function close(){panel.close()}
 bind('close',close);
 function ask(){
   if(!s.shots)return begin(true);
   show('やり直しますか？','<p>今の実験の途中データが消えます。自己ベスト・図鑑・実績は残ります。</p><div class="tabs">'+button('back','つづける','active')+button('yes','やり直す')+'</div>');
   bind('yes',()=>begin(true));bind('back',close)
 }
 bind('r',ask);bind('fresh',ask);bind('start',()=>begin(false));
 function result(){
   show('実験終了','<center>'+(s.score>s.prevBest?'<b>★ 自己ベスト更新 ★</b>':'')+'<strong class="big">'+s.score.toLocaleString()+' 点</strong>自己ベスト　'+best.toLocaleString()+' 点</center><div class="row">最大元素 <b>'+(s.maxL>=0?E[s.maxL]+'　'+names[s.maxL]:'—')+'</b></div><div class="row">融合 '+s.fusions+' 回　/　最大 '+s.chain+' 連鎖</div><div class="row">発射 '+s.shots+' 回　/　Ne '+s.ne+' 個</div>'+button('retry','もう一度','primary')+button('toRank','記録を見る','full'),true);
   bind('retry',()=>begin(true));bind('toRank',()=>records('score'))
 }
 function menu(){
   show('実験メニュー',button('styles','実績と着せ替え','full')+button('hist','ランキングと履歴','full')+
     ['sound','vibrate'].map((k,i)=>'<div class="row">'+['効果音','振動（対応端末のみ）'][i]+button(k,stats[k]?'オン':'オフ',stats[k]?'active':'')+'</div>').join('')+
     button('rules','遊び方','full')+button('cont',s.started?'実験に戻る':'とじる','primary'));
   for(let k of ['sound','vibrate'])bind(k,()=>{stats[k]=!stats[k];saveStats();menu();if(k==='sound'){unlock();audio('ready')}else buzz(25)});
   bind('styles',styles);bind('hist',()=>records('score'));bind('rules',help);bind('cont',close)
 }
 function styles(){
   const done=earned();
   show('実績と着せ替え','<p>達成 '+done.filter(Boolean).length+' / 8　・　累計融合 '+stats.total.toLocaleString()+' 回</p>'+skins.map((name,i)=>{
     const ok=!i||done[i-1];
     return '<div class="row"><div>'+name+'<br><small>'+(i?achievements[i-1]:'初期デザイン')+'</small></div><button id="skin'+i+'" '+(ok?'':'disabled')+' class="'+(stats.skin===i?'active':'')+'">'+(stats.skin===i?'使用中':ok?'選ぶ':'未達成')+'</button></div>'
   }).join('')+button('back','メニューへ','full'));
   skins.forEach((_,i)=>bind('skin'+i,()=>{if(i&&!done[i-1])return;stats.skin=i;saveStats();Jelly.select(i);hud();styles()}));
   bind('back',menu)
 }
 function week(){
   const now=new Date(Date.now()+32400000);
   return Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()-(now.getUTCDay()+6)%7)-32400000
 }
 const categories={score:'歴代',weekly:'週間',chain:'最大連鎖',ne:'Ne生成数',history:'履歴'};
 function online(kind='score'){
   const opts=Object.entries(categories).filter(([k])=>k!=='history').map(([k,v])=>button('net'+k,v,k===kind?'active':'')).join('');
   const last=stats.history[0],id=get('_player','');
   const msg=Online.enabled?'上位50人　・　各自の最高記録':'オンライン集計の準備中です。記録はこの端末に残ります。';
   let html='<p>'+msg+'</p>';
   if(Online.enabled){
     html+='<div class="tabs">'+opts+'</div><div id="scores">読み込み中…</div>';
     if(id)html+='<p id="yourId"></p>';
     if(last?.score>0&&last.chain>0){
       html+='<h3>直近の結果　'+last.score.toLocaleString()+' 点</h3><p>登録は任意です。匿名IDと成績（得点・連鎖・Ne数・発射数・終了時刻）をCloudflareに送り、IDの先頭8文字と記録が公開されます。盤面や図鑑は送りません。</p>'+button('sendScore','この結果を登録','primary')+'<p id="message" role="status"></p>'
     }
   }
   html+=button('offline','端末の記録に戻る','full');
   show('オンラインランキング',html,s.over);
   bind('offline',()=>records(kind));if(!Online.enabled)return;
   if(id)$('yourId').textContent='あなたのID　'+id.slice(0,8).toUpperCase();
   const target=$('scores');
   for(const k of Object.keys(categories))if(k!=='history')bind('net'+k,()=>online(k));
   Online.request(kind).then(({rows})=>{
     if(!rows.length){target.textContent='まだ登録がありません。';return}
     target.textContent='';
     rows.forEach(({alias,value},i)=>{
       const line=document.createElement('div');line.className='row';
       line.textContent=(i+1)+'位　'+alias+'　'+value.toLocaleString()+(kind==='ne'?' 個':kind==='chain'?' 連鎖':' 点');
       if(alias===id.slice(0,8).toUpperCase())line.style.color='var(--a)';
       target.append(line)
     })
   }).catch(()=>{target.textContent='読み込めませんでした。もう一度種目を選んでください。'});
   if($('sendScore'))bind('sendScore',async()=>{
     const btn=$('sendScore'),msg=$('message');btn.disabled=true;msg.textContent='登録中…';
     try{
       const player=id||crypto.randomUUID();
       if(!id)localStorage.setItem('pfl_player',JSON.stringify(player));
       const {score,chain,ne,shots,ts}=last;
       await Online.request(kind,{id:player,score,chain,ne,shots,ts});
       if(target.isConnected){online(kind);$('message').textContent='登録しました。最高記録が残ります。'}
     }catch{btn.disabled=false;msg.textContent='登録できませんでした。端末の記録は残っています。'}
   })
 }
 function records(kind='score'){
   const list=(stats[kind+'Top']||stats.history).filter(row=>kind!=='weekly'||row.ts>=week());
   const key=['ne','chain'].includes(kind)?kind:'score';
   if(kind!=='history')list.sort((a,b)=>b[key]-a[key]||b.score-a.score||a.ts-b.ts);
   const tab=Object.entries(categories).map(([k,v])=>button('tab'+k,v,k===kind?'active':'')).join('');
   let html='<p>自己ベスト '+best.toLocaleString()+' 点　・　最大 '+stats.maxChain+' 連鎖</p><div class="tabs">'+tab+'</div><p>この端末の記録'+(kind==='history'?'（最新200回）':'（上位50件）')+(kind==='weekly'?'　月曜 0時更新・日本時間':'')+'</p>';
   let high=0;const highs=new Set();
   for(const row of [...stats.history].reverse())if(row.score>high){high=row.score;highs.add(row)}
   html+=list.map((row,i)=>'<div class="row"><small>'+(kind==='history'?(highs.has(row)?'★':'・'):(i+1)+'位')+'</small><div>'+new Date(row.ts).toLocaleDateString('ja-JP')+'<br><small>'+row.chain+' 連鎖　Ne '+row.ne+' 個</small></div><b>'+row.score.toLocaleString()+' 点</b></div>').join('')||'<p>実験を終えると、ここに記録が残ります。</p>';
   if(kind==='history')html+='<p>★ は表示期間内の最高点更新です。</p>';
   html=button('world','オンラインランキング','full')+html;html+=button('return',s.over?'結果に戻る':'とじる','full');
   show('実験記録',html,s.over);bind('world',()=>online(kind==='history'?'score':kind));
   for(const k of Object.keys(categories))bind('tab'+k,()=>records(k));bind('return',s.over?result:close)
 }
 function help(){
   show('遊び方','<h3>01　ねらって、離す</h3><p>下の発射台から狙う方向へ指を動かします。近くならそっと置けて、遠くならすき間に強く押し込めます。発射台に戻して離すと取り消せます。点線は最初にぶつかるまでの目安です。</p><h3>02　ネオンを目指そう</h3><p>元素は中心に引かれます。同じ記号が触れると、下の表で右隣の元素に変わります。Ne 同士を融合させると消えてボーナス！</p><h3>03　連鎖で得点アップ</h3><p>融合から次の融合が起きると、2連鎖から順に 1.5倍、2倍、3倍、5倍、6連鎖以上で8倍です。</p><h3>04　危険なときは</h3><p>元素の一部が大きく円の外に出たまま3秒経つと終了。赤いゲージがなくなる前に押し戻すか、融合させましょう。生まれたばかりの球には猶予があります。</p><h3>途中でやめても大丈夫</h3><p>このブラウザに自動保存します。図鑑やメニューを開いている間は一時停止します。</p>'+button('ok','わかった','primary'));
   bind('ok',close)
 }
 const facts=[
  '宇宙にいちばん多い元素。水にも含まれています。',
  '空気より軽く、浮かぶ風船に使われます。',
  'スマートフォンの充電池で活躍します。',
  '軽くて硬く、宇宙望遠鏡の鏡にも使われます。',
  'ホウ素を含むガラスには熱の変化に強いものがあります。',
  '鉛筆の芯の黒鉛もダイヤモンドも炭素からできています。',
  '乾いた空気の体積のおよそ78％は窒素です。',
  '私たちが呼吸で体に取り入れる気体です。',
  'フッ素を含む化合物の一部は歯磨き粉に使われます。',
  'ネオンサインの中で赤みのあるオレンジ色に光ります。'
 ];
 function dex(){
   show('元素図鑑','<p>発見 '+found.filter(Boolean).length+' / 10　・　電子は内側の殻から順に表示</p><h3>ゲームと本当の核融合</h3><p>同じ元素が右隣の元素になるのはゲームのルールです。実際の核融合では、軽い原子核が結びつきます。できる原子核は反応の種類で変わります。</p>'+E.map((v,i)=>'<div class="row">'+atom(i)+'<div><b>'+ (i+1)+'　'+names[i]+'</b>　<small>'+(found[i]?'発見済み':'未発見')+'</small><p>電子配置　'+(i<2?i+1:'2 ・ '+(i-1))+'<br>'+facts[i]+'</p></div></div>').join('')+button('done','とじる','full'));
   bind('done',close)
 }
 bind('menu',menu);bind('dex',dex);bind('help',help);bind('records',()=>records('score'));
 Jelly.select(stats.skin);hud();readout();$('intro').hidden=false;
 if(resumed){$('start').textContent='つづきから';$('fresh').hidden=false}
 let accumulator=0,last=performance.now();requestAnimationFrame(frame)
})();
