/* はこにわクラフト（craft/）のパワー：神殿が世界にある・おたきあげでパワー・おぼえるまで作れない・強化（ほる速さ・もちもの・歩く速さ）・せいれいをむかえる（はじめは1人） */
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg'};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:390,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.route('http://hk.test/**',r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
  await p.goto('http://hk.test/craft/index.html?nostory');await p.waitForFunction(()=>window.CRAFT,null,{timeout:180000});await p.click('#start');
  const r=await p.evaluate(()=>{const C=CRAFT,F=C.furn,M=C.MATID,FI=C.FURNID,out={};
    const T=F.list.find(o=>o.id==='temple');out.temple=!!T;
    out.start=[C.sps.length,C.pw.pt,C.known('chair'),C.known('crate'),C.known('yorubed')];
    // おたきあげ：丸太3こで1・のこりをためる
    C.addItem(9,7);C.offer('wood',7);out.pt1=[C.pw.pt,C.pw.rem.wood];
    // おぼえる前は作れない・おぼえるとパワーがへる
    out.noMake=C.makeSelf('stool');C.addItem(9,10);C.addItem(M.eda,10);
    C.pw.pt=0;C.learn('stool');out.lack=C.known('stool');C.pw.pt=5;C.learn('stool');out.pt2=[C.pw.pt,C.known('stool')];out.make=C.makeSelf('stool');
    // 強化
    C.pw.pt=500;const slots=C.inv.length;C.gearUp('bag');C.gearUp('dig');C.gearUp('walk');out.gear=[C.pw.gear.bag,C.pw.gear.dig,C.pw.gear.walk,C.inv.length-slots];
    // せいれい：むかえる
    const n0=C.sps.length;C.welcome();out.sp=[n0,C.sps.length,C.pw.els.join()];
    const q=C.sps[C.sps.length-1];out.near=Math.hypot(q.x-(T.x+1.5),q.z-(T.z+2.5))<4;
    C.run(10);out.alive=C.sps.every(s=>isFinite(s.x)&&isFinite(s.y));
    // セーブ
    C.save();out.saved=JSON.parse(localStorage.getItem('hkcraft2')).pw.els.length;
    return out});
  console.log(JSON.stringify(r));
  assert.equal(r.temple,true);assert.deepEqual(r.start,[1,0,false,true,false]);assert.deepEqual(r.pt1,[2,1]);assert.equal(r.noMake,false);assert.equal(r.lack,false);assert.deepEqual(r.pt2,[4,true]);assert.equal(r.make,true);
  assert.deepEqual(r.gear,[1,1,1,9]);assert.deepEqual(r.sp,[1,2,'wood,earth']);assert.equal(r.near,true);assert.equal(r.alive,true);assert.equal(r.saved,2);
  assert.deepEqual(errs,[]);await b.close();console.log('hkcraft power: temple, offering, learning, gear, welcoming spirits');
})().catch(e=>{console.error(e);process.exit(1)});
