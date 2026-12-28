// Run with Playwright and CHROMIUM_PATH pointing to a browser executable.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'file://'+process.cwd()+'/index.html';
const B=(l,x,y,extra={})=>({l,x,y,vx:0,vy:0,age:3,out:0,...extra});
const seed={v:1,B:[B(0,180,250)],score:230,next:0,after:2,fusions:11,shots:12,maxL:3};
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox'],...(process.env.USE_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{})});
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ja-JP'});
const errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(String(e)));
p.on('response',r=>{if(r.url().startsWith('https'))console.log(r.status(),r.url())});
await p.goto(url,{timeout:45000});await p.waitForSelector('#start',{timeout:6000});
const click=id=>p.locator('#'+id).click();
const seedGame=async data=>{
 if(await p.locator('#intro').isHidden()){await click('r');await click('yes')}
 await p.evaluate(d=>{localStorage.pfl='8750';localStorage.pfl_found=JSON.stringify([true,true,true,true,false,true]);localStorage.pfl_save=JSON.stringify(d)},data);
 await p.reload({timeout:45000});await p.waitForSelector('#start');
};
const save=()=>p.evaluate(()=>JSON.parse(localStorage.pfl_save));
await seedGame(seed);assert.equal(await p.locator('#start').textContent(),'つづきから');
await click('fresh');await click('back');assert.equal((await save()).score,230);
await click('start');await click('dex');assert((await p.locator('#content').textContent()).includes('発見 5 / 10'));await click('close');
assert.equal(await p.locator('#best').textContent(),'8,750');
let rect=await p.locator('canvas').boundingBox(),k=Math.min(rect.width/360,rect.height/440);
const xy=(x,y)=>[rect.x+rect.width/2+(x-180)*k,rect.y+rect.height/2+(y-250)*k];
await p.touchscreen.tap(...xy(180,398));assert.equal((await save()).shots,12);
await p.touchscreen.tap(...xy(180,214));
await p.waitForFunction(()=>JSON.parse(localStorage.pfl_save).score===240);
let s=await save();assert.equal(s.next,2);assert.equal(s.B[0].l,1);assert.equal(s.fusions,12);
await p.reload({timeout:45000});await click('start');
await click('menu');await click('styles');await click('skin1');await click('close');
await click('r');await click('back');assert.equal((await save()).score,240);
await click('help');await click('ok');
console.log('PASS legacy save, discovery, touch cancel, launch, merge, reload, skins, help');
await seedGame({...seed,B:[B(0,165,250),B(0,195,250),B(1,180,288)]});
await click('start');await p.waitForFunction(()=>JSON.parse(localStorage.pfl_save).chain>=2);
assert.equal((await save()).score,270);console.log('PASS 2-chain x1.5');
await seedGame({...seed,B:[B(9,122,250),B(9,238,250)]});
await click('start');await p.waitForFunction(()=>JSON.parse(localStorage.pfl_save).score===10350);
assert.equal((await save()).B.length,0);
console.log('PASS double Ne bonus and clear');
await seedGame({...seed,B:[B(2,180,62,{out:2.97})]});await click('start');
await p.waitForSelector('#retry');assert.equal(await p.evaluate(()=>localStorage.getItem('pfl_save')),null);
await click('toRank');for(const id of ['tabweekly','tabchain','tabne','tabhistory','world','offline','return','retry'])await click(id);
await p.touchscreen.tap(...xy(205,205));await p.waitForFunction(()=>JSON.parse(localStorage.pfl_save)?.shots===1);
await click('r');await click('yes');assert.equal(await p.evaluate(()=>localStorage.getItem('pfl_save')),null);
assert.deepEqual(errors,[]);console.log('PASS spill, end, history tabs, retry, reset, no runtime errors');
await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
