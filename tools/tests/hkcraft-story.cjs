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
    const adv=()=>{for(let i=0;i<30;i++){if(S.on)S.skip();else{C.run(3);if(!S.on&&!C.callWait&&S.st.ph!=='talk')break}}};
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
    // 11 見張り台ととげの罠
    out.w0=cnt(C.FURNID.watch)+':'+cnt(C.FURNID.spike);F.add('watch',ox+6,ty,oz+6,0);F.add('spike',ox+9,ty,oz+6,0);C.run(1);out.w1=[S.on,goal()];F.add('spike',ox+10,ty,oz+6,0);C.run(1);adv();out.gw=goal();
    // 12 ききょう
    out.seed=cnt(C.MATID.seed_bellf);C.planted.set(ox+10+176*oz,'bellf');C.run(1);out.k1=S.on;C.planted.set(ox+12+176*oz,'bellf');C.run(1);adv();out.g9=goal();
    // 13 土のせいれい
    C.pw.pt+=1000;C.welcome();C.run(1);adv();out.g10=goal();
    // 4b：切り株の調べ・火水風のせいれい・たこ・御神木
    const sp=S.stump;out.stump=[!!sp,sp.stage];
    const near=(id,dx)=>{F.add(id,Math.floor(sp.x)+dx,Math.floor(sp.y),Math.floor(sp.z)+2,0)};
    const go=()=>{C.pl.x=sp.x+2;C.pl.z=sp.z+2.6;C.pl.y=sp.y;C.run(1);out.scene=(out.scene||0)+(S.on?1:0);adv();C.run(2);adv();C.run(2);adv();};
    for(const o of [...F.list])if(['crate','wbench','bed','loom'].includes(o.id))F.remove(o);
    out.h0=S.fieldHint(S.GOALS[S.st.i]);go();out.still=goal();   // 家具がないと、場面にならない
    near('crate',-2);go();out.a1=[goal(),sp.stage];
    C.welcome();C.run(1);adv();out.a2=goal();
    near('campfire',2);go();out.a3=[goal(),sp.stage];
    C.welcome();C.run(1);adv();out.a4=goal();
    near('jar',3);go();out.a5=[goal(),sp.stage];
    // 5b：大きなかげのあと・オオカゲ・こもれびのまもり
    out.k0=goal();adv();C.run(1);adv();out.kg1=[S.st.kg&&S.st.kg.mark,goal()];
    C.setDay(Math.floor(C.daySec/1200+1)*1200+60);C.run(2);out.k2=S.st.kg.mark&&S.st.kg.mark.length;
    C.pl.x=S.st.kg.mark[0]+0.5;C.pl.z=S.st.kg.mark[2]+0.5;C.pl.y=S.st.kg.mark[1];C.run(1);out.k3=S.st.kg.look;
    C.setDay(Math.floor(C.daySec/1200)*1200+620);C.run(2);adv();C.run(2);adv();C.run(2);adv();out.k4=goal();   // 18時すぎ → フタバの話 → 目標
    adv();out.oo=[goal(),S.st.bossWarn!=null];
    S.st.tot=Math.max(S.st.tot,40);S.st.kills=(S.st.kills||0)+10;S.st.bossKills=1;C.run(1);adv();C.run(2);adv();C.run(2);adv();out.gl=goal();
    adv();S.st.guardUsed=true;C.run(1);adv();C.run(2);adv();C.run(2);adv();out.gl2=goal();out.guardOn=S.st.guard;
    C.welcome();C.run(1);adv();out.a6=goal();
    near('swing',-3);go();out.a7=[goal(),sp.stage];
    out.kite0=[S.GOALS[S.st.i].id,document.getElementById('goalH').textContent];for(let i=0;i<C.inv.length;i++){const q=C.inv[i];if(q&&(q.id===C.MATID.shina||q.id===C.MATID.eda))C.inv[i]=null}F.stTake(C.MATID.shina,999);F.stTake(C.MATID.eda,999);C.addItem(C.MATID.eda,3);C.addItem(C.MATID.shina,3);C.run(1);adv();out.kite1=goal();C.addItem(C.MATID.shina,1);C.run(1);adv();out.a8=goal();out.eda=cnt(C.MATID.eda);
    near('bench',4);go();out.a9=[goal(),sp.stage];
    // 5c：ヌシのかけら（あしあと3つ・おしゃべり12）→ 霧 → 花畑 → 最後の夜 → ヌシ様
    const st5=S.st;adv();out.f0=goal();
    for(const q of st5.fp||[]){C.pl.x=q[0]+0.5;C.pl.z=q[2]+0.5;C.pl.y=q[1];C.run(1)}
    C.run(2);adv();C.run(2);adv();out.f1=[goal(),st5.shards];
    st5.talks=(st5.talks||0)+12;C.run(2);adv();C.run(2);adv();out.f2=[goal(),st5.shards];
    adv();out.f3=goal();C.setDay(Math.floor(C.daySec/1200)*1200+30);C.run(1);
    C.setDay((st5.stormDay+1)*1200+200);C.run(2);adv();C.run(2);adv();C.run(2);adv();out.f4=[goal(),st5.kiriSeen,(st5.dry||[]).length>0];
    adv();out.f5=goal();
    {const fl='bellf';st5.ch.nushiFlower=fl;adv();for(let i=0;i<5;i++){C.pl.x=st5.sd[i][0]+0.5;C.pl.z=st5.sd[i][2]+0.5;C.pl.y=st5.sd[i][1];C.run(0.6);C.run(0.6)}
     out.f6=[st5.sdGot.length];for(let i=0;i<5;i++)C.planted.set(Math.floor(sp.x)+i+176*(Math.floor(sp.z)+3),fl);C.run(1);adv();C.run(2);adv();out.f7=goal();}
    adv();out.f8=[S.st.finalDay!=null,S.st.stump!=null];
    // 最後の夜：勝つ → かけら → 御神木 → 朝にヌシ様
    st5.finalDay=Math.floor(C.daySec/1200);st5.finalWon=true;st5.shardAt=[Math.floor(sp.x)+2,Math.floor(sp.y),Math.floor(sp.z)];st5.shardTaken=false;st5.shards=2;C.run(1);adv();C.run(1);
    C.pl.x=st5.shardAt[0]+0.5;C.pl.z=st5.shardAt[2]+0.5;C.pl.y=st5.shardAt[1];C.run(1);C.run(1);adv();out.f9=[st5.shards,st5.e09];
    C.pl.x=sp.x;C.pl.z=sp.z+2;C.pl.y=sp.y;C.run(1);out.f10=[st5.setSh];
    C.setDay((Math.floor(C.daySec/1200)+1)*1200+300);C.run(3);adv();C.run(3);adv();C.run(3);adv();C.run(3);adv();out.f11=[st5.cleared,goal()];
    out.end=[S.st.i,S.st.ph,S.GOALS.length];
    C.save();return out});
  console.log(JSON.stringify({...o,...r}));
  assert.deepEqual(o.pro,[true,'？？？','']);assert.deepEqual(o.dream,[true,true]);assert.equal(o.dreamOff,true);
  assert.deepEqual(r.g0,['go','神殿を直そう','block']);assert.deepEqual(r.s1,[true,1]);assert.equal(r.g1,'木箱を置こう');
  assert.equal(r.crate,1);assert.equal(r.g2,'家の壁を作ろう');assert.equal(r.wood,true);assert.equal(r.hwall,12);assert.equal(r.g3,'作業台を置こう');
  assert.equal(r.wb,1);assert.equal(r.g4,'家にベッドを置こう');assert.equal(r.loom,1);assert.deepEqual(r.bedOpen,[false,'家にベッドを置こう']);assert.equal(r.g5,'道をつくろう');
  assert.equal(r.path,5);assert.equal(r.g6,'パワーを10ためよう');assert.equal(r.g7,'柵を4つ置こう');assert.ok(r.tot>=10);assert.equal(r.fence,10);
  assert.equal(r.g8,'見張り台ととげの罠を置こう');assert.equal(r.w0,'1:10');assert.deepEqual(r.w1,[false,'見張り台ととげの罠を置こう']);assert.equal(r.gw,'ききょうを植えて、土の力をためよう');assert.equal(r.seed,5);assert.equal(r.k1,false);assert.equal(r.g9,'神殿で、土のせいれいをむかえよう');
  assert.equal(r.g10,'切り株の下で');assert.deepEqual(r.stump,[true,0]);assert.match(r.h0,/木箱/);assert.equal(r.still,'切り株の下で');
  assert.deepEqual(r.a1,['火のせいれいをむかえよう',0]);assert.equal(r.a2,'燃やさない火');assert.deepEqual(r.a3,['水のせいれいをむかえよう',1]);assert.equal(r.a4,'根まで届く水');
  assert.deepEqual(r.a5,['大きなかげのあとを調べよう',2]);assert.equal(r.kg1[0],null);assert.equal(r.k2,3);assert.equal(r.k3,true);assert.equal(r.k4,'オオカゲから村を守ろう');assert.deepEqual(r.oo,['オオカゲから村を守ろう',true]);assert.equal(r.gl,'こもれびのまもり');assert.equal(r.gl2,'風のせいれいをむかえよう');assert.equal(r.guardOn,true);assert.equal(r.a6,'葉ずれの向こう');assert.deepEqual(r.a7,['空からのながめ',3]);
  assert.equal(r.kite0[0],'kite');assert.equal(r.kite1,'空からのながめ');assert.equal(r.a8,'この木を、御神木に育てよう');assert.equal(r.eda,0);
  assert.deepEqual(r.a9,['ヌシのかけらをさがそう',4]);assert.equal(r.f0,'ヌシのかけらをさがそう');assert.deepEqual(r.f1,['なかよしの想い',1]);assert.deepEqual(r.f2,['霧のむこうの影',2]);assert.equal(r.f3,'霧のむこうの影');assert.deepEqual(r.f4,['きょうだいの花畑',true,true]);assert.equal(r.f6[0],5);assert.equal(r.f7,'ヌシ様を迎えよう');assert.deepEqual(r.f8,[true,true]);assert.deepEqual(r.f9,[3,1]);assert.deepEqual(r.f10,[3]);assert.deepEqual(r.f11,[true,'ステージクリア！']);assert.deepEqual(r.end,[28,'rest',28]);assert.ok(r.scene>=5);
  // セーブ：もう一度ひらいても、はじまりを やりなおさない
  await open();const a=await p.evaluate(()=>[CRAFT.story.on,CRAFT.story.st.i,CRAFT.story.goal()]);assert.deepEqual(a,[false,28,'ステージクリア！']);
  assert.deepEqual(errs,[]);await b.close();console.log('hkcraft story: prologue, dream, intro, 28 goals, gives, save');
})().catch(e=>{console.error(e);process.exit(1)});
