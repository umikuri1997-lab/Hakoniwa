/* はこにわクラフト（craft/）の冒険の見つけ物・お話のときの せいれい：宝のしるし・ふしぎなふくろ・話す子が来て こちらを向く・顔の絵・目標の矢 */
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg'};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:390,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.route('http://hk.test/**',r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
  await p.goto('http://hk.test/craft/index.html?nostory');await p.waitForFunction(()=>window.CRAFT,null,{timeout:180000});await p.click('#start');
  const r=await p.evaluate(()=>{const C=CRAFT,S=C.story,st=S.st,out={};
    out.ports=Object.keys(C.portraits).length;out.tr=st.tr.length;
    const cnt=id=>C.inv.reduce((n,s)=>n+(s&&s.id===id?s.n:0),0);
    // 宝：しるしの地面をほる
    const t=st.tr[0];C.pl.x=t[0]+0.5;C.pl.z=t[2]+2.5;C.pl.y=t[1]+1;C.digAt(t[0],t[1],t[2]);C.run(1);
    out.digFind=[cnt(C.MATID.fukuro)>=1,st.tr.length];
    // ふくろをあける
    const before=C.inv.reduce((n,s)=>n+(s?s.n:0),0);const fi=C.inv.findIndex(s=>s&&s.id===C.MATID.fukuro);C.setSel(fi>=0&&fi<9?fi:0);
    out.open=fi>=0;
    // 話す：遠くのフタバが来て、こちらを向く
    C.learnAll();const f=C.sps.find(s=>s.el==='wood');f.x=C.pl.x+14;f.z=C.pl.z;f.y=C.pl.y;C.life.stop(f);
    C.talk([['フタバ','#joy|やっほー！'],['カミサマ','ほっほ。']],()=>{out.done=1},false,{call:true});
    out.waiting=[C.callWait,C.story.on];
    for(let i=0;i<8&&!C.story.on;i++)C.run(3);
    out.came=[C.story.on,Math.hypot(f.x-C.pl.x,f.z-C.pl.z)<4.2];
    C.run(0.5);const yaw=Math.atan2(C.pl.x-f.x,C.pl.z-f.z);let d=Math.atan2(Math.sin(f.yaw-yaw),Math.cos(f.yaw-yaw));out.face=Math.abs(d)<0.3;out.mo=f.mo;
    C.story.skip();out.after=[C.story.on,out.done,!f.hold];
    return out});
  console.log(JSON.stringify(r));
  assert.equal(r.ports,5);assert.equal(r.tr,10);assert.deepEqual(r.digFind,[true,9]);assert.deepEqual(r.waiting,[true,false]);assert.deepEqual(r.came,[true,true]);assert.equal(r.face,true);assert.match(r.mo,/talk/);assert.deepEqual(r.after,[false,1,true]);
  assert.deepEqual(errs.filter(e=>!/GPU stall|GL Driver/.test(e)),[]);await b.close();console.log('hkcraft find: treasure marks, mystery bag, speaker comes and faces, portraits');
})().catch(e=>{console.error(e);process.exit(1)});
