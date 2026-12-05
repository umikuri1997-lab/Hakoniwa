/* はこにわクラフト（craft/）の夜：来る数・歩く・壁をこわす・せいれいをおそう・にげる・たたかう・見張り台・とげの罠・まもりの光・朝 */
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg'};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:390,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.route('http://hk.test/**',r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
  await p.goto('http://hk.test/craft/index.html?nostory');await p.waitForFunction(()=>window.CRAFT,null,{timeout:180000});await p.click('#start');
  const r=await p.evaluate(()=>{const C=CRAFT,N=C.night,F=C.furn,out={};
    C.learnAll();C.welcomeAll();C.story.st.enemy=true;C.lightBtnShow();
    out.btn=document.getElementById('lightBtn').style.display;
    const flat0=R=>{const cx0=Math.floor(C.pl.x),cz0=Math.floor(C.pl.z);for(let r=3;r<36;r++)for(let k=0;k<16;k++){const x=Math.floor(cx0+Math.cos(k/16*6.283)*r),z=Math.floor(cz0+Math.sin(k/16*6.283)*r);let y0=null,ok=true;for(let X=x-R;X<=x+R&&ok;X++)for(let Z=z-R;Z<=z+R&&ok;Z++){let y=63;while(y>0&&!C.get(X,y,Z))y--;if(C.get(X,y,Z)!==1||(y0!==null&&y0!==y))ok=false;y0=y;for(let Y=y+1;Y<y+4;Y++)if(C.get(X,Y,Z))ok=false}if(ok)return [x,y0+1,z]}return null};
    const hy=()=>C.sps.map(s=>s.hun.toFixed(0)).join();
    // 夜になる：20時に、その夜の数がきまる（はじめの夜は1ひき）
    C.setDay(700);C.run(2);out.plan=[N.plan&&N.plan.list.length,N.plan&&N.plan.list[0].type,C.story.st.nights];
    // 22時半をすぎると来る
    C.setDay(830);C.run(2);out.came=N.enemies.length;
    const e=N.enemies[0];out.type=e&&e.type;
    const d0=Math.min(...C.sps.map(s=>Math.hypot(s.x-e.x,s.z-e.z)));C.run(15);
    const d1=Math.min(...C.sps.map(s=>Math.hypot(s.x-e.x,s.z-e.z)));out.walk=[Math.round(d0),d1<d0];
    // 平らな広場（テストの場所）：まわりを たいらにして、せいれい・自分をあつめる
    const cx=Math.floor(C.pl.x)+16,cz=Math.floor(C.pl.z)-16;let gy=63;while(gy>0&&!C.get(cx,gy,cz))gy--;gy+=1;
    for(let X=cx-9;X<=cx+9;X++)for(let Z=cz-9;Z<=cz+9;Z++){for(let Y=gy-3;Y<gy;Y++)C.setBlock(X,Y,Z,2);C.setBlock(X,gy-1,Z,1);for(let Y=gy;Y<gy+6;Y++)C.setBlock(X,Y,Z,0)}
    const put=(s,x,z)=>{C.life.stop(s);s.react=null;s.cd.faint=0;s.x=cx+x+0.5;s.z=cz+z+0.5;s.y=gy;s.vy=0;s.perch=null;s.cd.think=9};
    const sp=C.sps.find(s=>s.el==='earth'),fi=C.sps.find(s=>s.el==='fire'),t=C.sps.find(s=>s.el==='water'),wi=C.sps.find(s=>s.el==='wind'),wo=C.sps.find(s=>s.el==='wood');
    for(const q of N.enemies.slice())N.hit(q,9999,0);
    C.pl.x=cx+0.5;C.pl.z=cz+0.5;C.pl.y=gy;put(sp,3,3);put(fi,-3,3);put(t,3,-3);put(wi,-5,-5);put(wo,5,5);
    const kill=()=>{for(const q of N.enemies.slice())N.hit(q,9999,0)};
    // 近づくと、せいれいは にげる・火のせいれいは たたかう
    N.add('basic',cx+0.5+8,gy,cz+0.5+3);C.run(1.2);out.act=[sp.act&&sp.act.k,fi.act&&fi.act.k];kill();
    // 火のせいれいが、なぐる
    put(fi,-3,3);const e2=N.add('basic',cx+0.5-3+1.2,gy,cz+0.5+3);const hp0=e2.hp;C.run(8);out.fight=[hp0,e2.hp<hp0||!N.enemies.includes(e2)];kill();
    // まもりの光：パワー1・つぎまで10秒・いりょく10＋止める
    C.pw.pt=5;const e3=N.add('basic',C.pl.x+3,gy,C.pl.z);C.setView(Math.atan2(-(e3.x-C.pl.x),-(e3.z-C.pl.z)),0);C.setLightCd(0);
    C.castLight();out.light=[C.pw.pt,e3.hp,e3.stun>2,Math.round(C.lightCd)];out.dmg=document.querySelectorAll('#floats .dmg').length;out.flash=e3.flash>0;
    C.castLight();out.cd=[C.pw.pt];kill();
    // とげの罠：上のコワイノに5
    F.add('spike',cx+2,gy,cz-2,0);const e4=N.add('basic',cx+2.5,gy,cz-1.5);e4.stun=99;C.run(0.2);out.trap=e4.hp;kill();
    // 見張り台：せいれいが上に立って、うつ
    const tw=F.add('watch',cx-6,gy,cz-1,0);
    put(fi,-3,-3);put(wo,-4,2);const e5=N.add('basic',tw.x+5,gy,tw.z);e5.stun=99;e5.hp=300;
    for(const q of C.sps){if(q.el!=='fire'){C.life.stop(q);q.cd.think=0}}
    let gmax=0;for(let i=0;i<45;i++){C.run(1);gmax=Math.max(gmax,C.sps.filter(s=>s.act&&s.act.k==="guard").length)}
    out.guard=[gmax,e5.hp<300||!N.enemies.includes(e5)];kill();
    // おそわれる：おなかがへる・たおれる
    put(t,0,5);const h0=t.hun;t.hun=14;const e6=N.add('basic',t.x+0.5,gy,t.z);e6.tgt=t;e6.hitCd=0;C.run(0.3);out.hit=[h0>t.hun,t.hun<=10,t.cd.faint>0];kill();
    // 壁：かこまれたせいれいへ、壁をこわして来る（こわす数が、へる）
    {for(const o of [...F.list])if(['watch','spike'].includes(o.id))F.remove(o);const w=wi;for(const q of C.sps)if(q!==w){put(q,9,9);q.cd.faint=999}
     for(let X=cx-2;X<=cx+2;X++)for(let Z=cz-2;Z<=cz+2;Z++)if(Math.abs(X-cx)===2||Math.abs(Z-cz)===2)for(const Y of [gy,gy+1])C.setBlock(X,Y,Z,20);
     put(w,0,0);const ring=()=>{let n=0;for(let X=cx-2;X<=cx+2;X++)for(let Z=cz-2;Z<=cz+2;Z++)for(const Y of [gy,gy+1])if(C.get(X,Y,Z)===20)n++;return n};
     out.ring0=ring();const ew=N.add('basic',cx+0.5-6,gy,cz+0.5);ew.tgt=w;C.run(80);out.ring1=ring();out.nearW=Math.hypot(ew.x-w.x,ew.z-w.z)<2.2;kill();}
    // オオカゲ：4人・火のせいれいがいる夜に、3日めに来る。半分でほえる（コカゲ2ひき）。追いはらうと bossKills
    {const st=C.story.st;st.bossWarn=C.hourAt?0:0;const d=Math.floor(C.daySec/1200);st.bossWarn=d-3;N.makePlan(d);out.boss=[N.plan.list.some(q=>q.type==='boss'),N.plan.list.find(q=>q.type==='boss').at];
     const bo=N.add('boss',C.pl.x+6,gy,C.pl.z);bo.stun=99;const n0=N.enemies.length;N.hit(bo,300,0);out.rage=[bo.raged,N.enemies.length-n0,bo.T.hp];
     kill();out.bk=[st.bossKills,st.ookDay!=null];}
    // 最後の夜：2日前・1日前に強い影の群れ・その日にヨルノオオカゲ。御神木にとどくと負け（3日あと）・たおすとかけら
    {const st=C.story.st;const d=Math.floor(C.daySec/1200);st.finalDay=d+2;N.makePlan(d);const r1=N.plan.list.map(q=>q.type).join();
     st.finalDay=d+1;N.makePlan(d);const r2=N.plan.list.length;st.finalDay=d;N.makePlan(d);const r3=N.plan.list.map(q=>q.type);
     out.final=[r1.split(',').sort().join(),r2,r3.includes('boss2'),r3.includes('boss'),r3.includes('breaker')];
     const b2=N.add('boss2',C.story.stump.x+2.5,gy,C.story.stump.z);b2.hitCd=0;b2.stun=0;
     // 木をねらう：ちかづくと、負け
     const tx=C.story.stump;N.enemies.forEach(q=>{if(q!==b2)N.hit(q,9999,0)});b2.x=tx.x+1.5;b2.z=tx.z;b2.y=tx.y;C.run(1);
     out.lose=[N.enemies.length,st.finalDay-d,st.finalLose];
     st.finalDay=d;const b3=N.add('boss2',cx+0.5,gy,cz-5);b3.stun=99;N.hit(b3,600,0);out.b2rage=[b3.raged,N.enemies.length];kill();
     const b4=N.add('boss2',cx+0.5,gy,cz-5);b4.stun=99;N.hit(b4,99999,0);out.win=[st.finalWon,!!st.shardAt,st.shardTaken];st.finalWon=false;st.finalDay=null;st.shardAt=null;}
    // こもれびのまもり：フタバが、ねらわれている火のせいれいを守る（おなかのへり 0.5倍）
    {const st=C.story.st;st.guard=true;put(fi,-3,3);put(wo,-4,3);const eg=N.add('basic',fi.x+0.5+1,gy,fi.z);eg.stun=99;C.run(1.2);out.guard2=[fi.guardT>0,st.guardUsed];
     fi.hun=80;eg.stun=0;eg.hitCd=0;eg.tgt=fi;C.run(0.2);out.gd=[80-fi.hun<=4.2];kill();}
    // 朝：消える・ごほうび
    const pt0=C.pw.pt;N.add('basic',C.pl.x+9,C.pl.y,C.pl.z);C.setDay(1220);C.run(2);out.morning=[N.enemies.length,C.sps.every(s=>!(s.cd.faint>0))];
    C.save();out.saved=JSON.parse(localStorage.getItem('hkcraft2')).story.nights;
    return out});
  console.log(JSON.stringify(r));
  assert.equal(r.btn,'block');assert.deepEqual(r.plan,[1,'basic',1]);assert.equal(r.came,1);assert.equal(r.type,'basic');assert.deepEqual(r.walk,[r.walk[0],true]);
  assert.equal(r.act[0],'flee');assert.equal(r.act[1],'fight');assert.equal(r.fight[1],true);
  assert.deepEqual(r.light.slice(0,1),[4]);assert.ok(r.light[1]<=90);assert.equal(r.light[2],true);assert.equal(r.light[3],10);assert.deepEqual(r.cd,[4]);assert.ok(r.dmg>=1);assert.equal(r.flash,true);
  assert.equal(r.trap,95);assert.equal(r.guard[0],1);assert.equal(r.guard[1],true);assert.deepEqual(r.hit,[true,true,true]);assert.equal(r.final[0],'boss,breaker,brute,brute,fast,fast');assert.equal(r.final[1],9);assert.deepEqual(r.final.slice(2),[true,true,true]);assert.deepEqual(r.lose,[0,3,1]);assert.deepEqual(r.b2rage,[true,4]);assert.deepEqual(r.win,[true,true,false]);assert.deepEqual(r.boss,[true,5]);assert.deepEqual(r.rage,[true,2,600]);assert.deepEqual(r.bk,[1,true]);assert.deepEqual(r.guard2,[true,true]);assert.deepEqual(r.gd,[true]);assert.ok(r.ring1<r.ring0);assert.equal(r.nearW,true);assert.deepEqual(r.morning,[0,true]);assert.equal(r.saved,5);
  assert.deepEqual(errs,[]);await b.close();console.log('hkcraft night: waves, walking, fleeing, fighting, light, trap, watch, morning');
})().catch(e=>{console.error(e);process.exit(1)});
