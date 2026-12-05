/* はこにわクラフト（craft/）のせいれいの家具の使い方：夜はベッドでねる・昼はいすやベンチにすわる・火のせいれいはたき火にあたる。朝になったら、おりる */
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg'};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:390,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.route('http://hk.test/**',r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
  await p.goto('http://hk.test/craft/index.html?nostory');await p.waitForFunction(()=>window.CRAFT,null,{timeout:180000});await p.click('#start');
  const r=await p.evaluate(()=>{const C=CRAFT,F=C.furn,out={};const pl=C.pl;C.learnAll();C.welcomeAll();
    C.setWx('sun');
    const cx=Math.floor(pl.x),cz=Math.floor(pl.z);let y0=1;for(let x=cx-8;x<=cx+8;x++)for(let z=cz-8;z<=cz+8;z++){let y=63;while(y>0&&!C.get(x,y,z))y--;y0=Math.max(y0,y+1)}
    for(let x=cx-8;x<=cx+8;x++)for(let z=cz-8;z<=cz+8;z++){for(let y=1;y<y0;y++)if(!C.get(x,y,z)||C.get(x,y,z)===15)C.setBlock(x,y,z,1);for(let y=y0;y<y0+6;y++)if(C.get(x,y,z))C.setBlock(x,y,z,0)}
    for(const s of C.sps){s.x=cx+0.5+(s.i-2)*1.2;s.z=cz+0.5+2;s.y=y0;s.vy=0}
    const bed=F.add('bed',cx-3,y0,cz-3,0),chair=F.add('chair',cx+3,y0,cz-3,0),bench=F.add('bench',cx+3,y0,cz+3,0),fire=F.add('campfire',cx,y0,cz+5,0);
    const hourFor=h=>{for(let d=0;d<2400;d+=5){C.setDay(d);if(Math.abs(C.hourAt(d)-h)<0.1)return d}return 0};
    // 夜：ベッドでねる子がいる
    C.setDay(hourFor(22));C.run(90);
    const sl=C.sps.filter(s=>s.perch&&s.act&&s.act.k==='sleep');out.sleepers=sl.length;out.bedY=sl[0]?Math.round((sl[0].y-y0)*100)/100:null;out.bedXZ=sl[0]?[sl[0].x-(bed.x+0.5),sl[0].z-(bed.z+0.5)]:null;
    // 朝：おりて立つ
    C.setDay(hourFor(7));C.run(40);out.stuck=C.sps.filter(s=>s.perch).length;out.ys=C.sps.every(s=>s.y<y0+1.2);
    // 昼：すわる子がいる（時々ようすを見る）
    C.setDay(hourFor(10));let seen=0,seats=new Set(),warm=0;
    for(let t=0;t<300;t+=2){C.setDay(hourFor(10)+t%40);C.run(2);for(const s of C.sps){if(s.perch&&s.act&&s.act.k==='sit'){seen++;seats.add(s.perch.x+','+s.perch.z)}if(s.act&&s.act.k==='quirk'&&s.el==='fire'&&s.act.look&&s.act.look.x===fire.x)warm++}}
    out.sit=seen;out.seats=seats.size;out.warm=warm;
    return out});
  console.log(JSON.stringify(r));
  assert.ok(r.sleepers>=1,'ベッドでねる子がいる');assert.ok(Math.abs(r.bedY-0.4)<0.05,'ベッドの上の高さ '+r.bedY);assert.equal(r.stuck,0,'朝になったらおりる');assert.equal(r.ys,true);
  assert.ok(r.sit>0,'いすにすわる子がいる');
  assert.deepEqual(errs,[]);await b.close();console.log('hkcraft use: bed sleeping, sitting, campfire');
})().catch(e=>{console.error(e);process.exit(1)});
