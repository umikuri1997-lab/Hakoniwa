/* はこにわクラフト（craft/）のラグ・カーテン・額（ぶつからない・かべにかける）と、花（つむとたね・たねをうえると花・セーブにのこる） */
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg'};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:390,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.route('http://hk.test/**',r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
  await p.goto('http://hk.test/craft/index.html?nostory');await p.waitForFunction(()=>window.CRAFT,null,{timeout:180000});await p.click('#start');
  const r=await p.evaluate(async()=>{const C=CRAFT,F=C.furn,FI=C.FURNID,M=C.MATID,out={};const pl=C.pl;
    const x0=Math.floor(pl.x)-6,z0=Math.floor(pl.z)-10;let y0=1;for(let x=x0;x<x0+12;x++)for(let z=z0;z<z0+12;z++){let y=63;while(y>0&&!C.get(x,y,z))y--;y0=Math.max(y0,y+1)}
    for(let x=x0;x<x0+12;x++)for(let z=z0;z<z0+12;z++){for(let y=1;y<y0;y++)if(!C.get(x,y,z)||C.get(x,y,z)===15)C.setBlock(x,y,z,1);for(let y=y0;y<y0+5;y++)if(C.get(x,y,z))C.setBlock(x,y,z,0)}
    // ラグ：2×2・のっても高さがかわらない
    out.rug=F.canPut('rug1',x0+2,y0,z0+2,0);F.add('rug1',x0+2,y0,z0+2,0);F.add('hoshirug',x0+5,y0,z0+2,0);
    pl.x=x0+2.5;pl.z=z0+5.5;pl.y=y0+0.001;pl.vx=pl.vy=pl.vz=0;C.walkTo(x0+2.5,z0+1.5,0.8);out.rugWalk=[Math.round(pl.y*100)/100-y0,pl.z<z0+4.5];
    // かべ：かける
    for(let y=y0;y<y0+3;y++)C.setBlock(x0+8,y,z0+8,3);
    C.addItem(FI.curtain1,1);C.addItem(FI.paint2,1);
    out.slotC=C.inv.findIndex(t=>t&&t.id===FI.curtain1);C.setSel(out.slotC);C.setAim({x:x0+8,y:y0,z:z0+8,n:[0,0,1]});C.putFurn('curtain1',x0+8,y0,z0+9,C.inv[out.slotC]);
    out.curtain=!!F.furnAt(x0+8,y0,z0+9);
    C.setSel(C.inv.findIndex(t=>t&&t.id===FI.paint2));C.setAim({x:x0+8,y:y0+1,z:z0+8,n:[0,0,1]});C.putFurn('paint2',x0+8,y0+1,z0+9,C.inv[C.inv.findIndex(t=>t&&t.id===FI.paint2)]);
    out.paint=!!F.furnAt(x0+8,y0+1,z0+9);
    out.wallFloor=F.canPut('curtain1',x0+10,y0,z0+10,0);   // うしろがブロックでなければ かけられない
    out.icons=['rug1','hoshirug','curtain1','paint2'].every(k=>C.icon(FI[k]).width===72);
    // 花：たねをうえる → 花がたつ → つむと たね
    const sid=M.seed_clover;C.addItem(sid,2);const si=C.inv.findIndex(t=>t&&t.id===sid);C.setSel(si);
    const px=x0+6,pz=z0+8;C.setAim({x:px,y:y0-1,z:pz,n:[0,1,0]});C.plantSeed(sid,px,y0,pz,C.inv[si]);
    out.planted=C.planted.size;const d=C.weedAt(px,y0,pz);out.flower=d&&d.k;
    C.setAim({x:px,y:y0,z:pz,n:[0,1,0],weed:d});C.dig(true);for(let i=0;i<6;i++)C.digStep(0.2);C.dig(false);
    out.after=[C.planted.size,!!C.weedAt(px,y0,pz)];
    C.save();out.pf=JSON.parse(localStorage.getItem('hkcraft2')).pf;
    return out});
  console.log(JSON.stringify(r));
  assert.equal(r.rug,true);assert.deepEqual(r.rugWalk,[0,true],'ラグの上をあるける');assert.ok(r.curtain&&r.paint,'かべにかかる');assert.equal(r.wallFloor,false);assert.equal(r.icons,true);
  assert.equal(r.planted,1);assert.equal(r.flower,'clover');assert.deepEqual(r.after,[0,false],'つむと花がきえる');
  assert.deepEqual(errs,[]);await b.close();console.log('hkcraft deco: rug, curtain, painting, flower seeds');
})().catch(e=>{console.error(e);process.exit(1)});
