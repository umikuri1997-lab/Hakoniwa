/* はこにわクラフト（craft/）のお話：はじまり（カミサマ→ゆめ→着いた場面）・目標10この条件・もらう物・おわりの文・セーブ */
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg'};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:390,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.route('http://hk.test/**',r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
  const open=async()=>{await p.goto('http://hk.test/craft/index.html');await p.waitForFunction(()=>window.CRAFT,null,{timeout:180000});await p.click('#start')};
  await open();
  const o={};
  // はじまり：カミサマ → ゆめ（幕） → 着いた場面
  o.pro=await p.evaluate(()=>[CRAFT.story.on,CRAFT.story.line[0],document.getElementById('goal').style.display]);
  await p.evaluate(()=>CRAFT.story.skip());await p.waitForFunction(()=>CRAFT.story.on&&CRAFT.story.line[0]==='？');
  o.dream=await p.evaluate(()=>[document.getElementById('dream').classList.contains('on'),CRAFT.story.line[1].includes('フタバ、こっち')]);
  await p.evaluate(()=>CRAFT.story.skip());await p.waitForFunction(()=>CRAFT.story.on&&CRAFT.story.line[0]==='カミサマ'&&/ほい到着/.test(CRAFT.story.line[1]));
  o.dreamOff=await p.evaluate(()=>!document.getElementById('dream').classList.contains('on'));
  await p.evaluate(()=>CRAFT.story.skip());
  const r=await p.evaluate(()=>{const C=CRAFT,S=C.story,F=C.furn,out={ids:[]};
    const adv=()=>{for(let i=0;i<8;i++){if(S.on)S.skip();else C.run(3)}};
    const goal=()=>S.goal();
    C.run(3);out.g0=[S.st.ph,goal(),document.getElementById('goal').style.display];
    const cnt=id=>C.inv.reduce((n,s)=>n+(s&&s.id===id?s.n:0),0);
    // 1 神殿：おたきあげ
    C.addItem(9,3);C.offer('wood',3);C.run(1);out.s1=[S.on,S.st.tot];adv();out.g1=goal();
    // 2 木箱：もらう → 置く
    out.crate=cnt(C.FURNID.crate);const ox=C.pl.x|0,oz=C.pl.z|0,ty=Math.floor(C.pl.y);
    const spot=(k)=>[ox+3+k*2,ty,oz+3];
    F.add('crate',...spot(0),0);C.run(1);adv();out.g2=goal();out.wood=cnt(9)>=10;
    // 5 壁：12こ
    out.hwall=cnt(20);for(let k=0;k<12;k++)C.setBlock(ox-8+k,ty,oz-8,20);C.run(1);adv();out.g3=goal();
    // 6 作業台
    out.wb=cnt(C.FURNID.wbench);F.add('wbench',...spot(1),0);C.run(1);adv();out.g4=goal();
    // 7 ベッド：屋根のない所では たっせいしない
    out.loom=cnt(C.FURNID.loom);F.add('bed',...spot(2),0);C.run(1);out.bedOpen=[S.on,goal()];
    C.setBlock(spot(2)[0],ty+3,spot(2)[2],8);C.run(1);adv();out.g5=goal();
    // 8 道
    out.path=cnt(6);for(let k=0;k<5;k++)C.setBlock(ox-8+k,ty,oz-6,6);C.run(1);adv();out.g6=goal();
    // 9 パワー10
    C.addItem(9,40);C.offer('wood',30);C.run(1);adv();out.g7=goal();out.tot=S.st.tot;
    // 10 柵
    out.fence=cnt(24);for(let k=0;k<4;k++)C.setBlock(ox-8+k,ty,oz-4,24);C.run(1);adv();out.g8=goal();
    // 12 ききょう
    out.seed=cnt(C.MATID.seed_bellf);C.planted.set(ox+10+176*oz,'bellf');C.run(1);out.k1=S.on;C.planted.set(ox+12+176*oz,'bellf');C.run(1);adv();out.g9=goal();
    // 13 土のせいれい
    C.pw.pt+=100;C.welcome();C.run(1);adv();out.g10=goal();out.end=[S.st.i,S.st.ph,S.GOALS.length];
    C.save();return out});
  console.log(JSON.stringify({...o,...r}));
  assert.deepEqual(o.pro,[true,'？？？','']);assert.deepEqual(o.dream,[true,true]);assert.equal(o.dreamOff,true);
  assert.deepEqual(r.g0,['go','神殿を直そう','block']);assert.deepEqual(r.s1,[true,1]);assert.equal(r.g1,'木箱を置こう');
  assert.equal(r.crate,1);assert.equal(r.g2,'家の壁を作ろう');assert.equal(r.wood,true);assert.equal(r.hwall,12);assert.equal(r.g3,'作業台を置こう');
  assert.equal(r.wb,1);assert.equal(r.g4,'家にベッドを置こう');assert.equal(r.loom,1);assert.deepEqual(r.bedOpen,[false,'家にベッドを置こう']);assert.equal(r.g5,'道をつくろう');
  assert.equal(r.path,5);assert.equal(r.g6,'パワーを10ためよう');assert.equal(r.g7,'柵を4つ置こう');assert.ok(r.tot>=10);assert.equal(r.fence,10);
  assert.equal(r.g8,'ききょうを植えて、土の力をためよう');assert.equal(r.seed,5);assert.equal(r.k1,false);assert.equal(r.g9,'神殿で、土のせいれいをむかえよう');
  assert.equal(r.g10,'じゆうにあそぼう');assert.deepEqual(r.end,[10,'rest',10]);
  // セーブ：もう一度ひらいても、はじまりを やりなおさない
  await open();const a=await p.evaluate(()=>[CRAFT.story.on,CRAFT.story.st.i,CRAFT.story.goal()]);assert.deepEqual(a,[false,10,'じゆうにあそぼう']);
  assert.deepEqual(errs,[]);await b.close();console.log('hkcraft story: prologue, dream, intro, 10 goals, gives, save');
})().catch(e=>{console.error(e);process.exit(1)});
