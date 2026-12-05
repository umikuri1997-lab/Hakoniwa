/* はこにわクラフト（craft/）の形のブロック：柵・柵のドア・ドア・窓・はしご・階段・坂・橋・花壇のふち。置ける・ぶつかる・ドアがひらく・階段をのぼれる・はしごをのぼれる・せいれいがドアを通る・セーブにのこる */
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg'};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:390,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.route('http://hk.test/**',r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
  await p.goto('http://hk.test/craft/index.html?nostory');await p.waitForFunction(()=>window.CRAFT,null,{timeout:180000});await p.click('#start');
  const r=await p.evaluate(async()=>{const C=CRAFT,out={};
    const ID={fence:24,gate:25,door:26,ydoor:27,pane:28,ladder:29,stairs:30,slope:31,bridge:32,bedge:33};
    // 平らな場所をつくる：x0..x0+14, z0..z0+14 を高さ y0 まで石で、上は空気
    const pl=C.pl;const x0=Math.floor(pl.x)-7,z0=Math.floor(pl.z)-12;let y0=1;for(let x=x0;x<x0+14;x++)for(let z=z0;z<z0+14;z++){let y=63;while(y>0&&!C.get(x,y,z))y--;y0=Math.max(y0,y+1)}
    for(let x=x0;x<x0+14;x++)for(let z=z0;z<z0+14;z++){for(let y=1;y<y0;y++)if(!C.get(x,y,z)||C.get(x,y,z)===15)C.setBlock(x,y,z,3);for(let y=y0;y<y0+6;y++)if(C.get(x,y,z))C.setBlock(x,y,z,0)}
    out.y0=y0;
    // すべての形：ならべて、アイコンが描ける
    out.icons=Object.values(ID).every(i=>C.icon(i).width===72);
    for(const [k,i] of Object.entries(ID))C.setBlock(x0+1+((i-24)%5)*2,y0,z0+1+Math.floor((i-24)/5)*2,i,0);
    // 柵：向こうへ歩けない（とびこえられない）
    const fx=x0+3,fz=z0+8;C.setBlock(fx,y0,fz,ID.fence);
    const walk=(x,z,tx,tz,sec)=>{pl.x=x;pl.z=z;pl.y=y0+0.001;pl.vx=pl.vy=pl.vz=0;C.walkTo(tx,tz,sec);return [pl.x,pl.z]};
    out.fenceBlock=walk(fx+0.5,fz+3.5,fx+0.5,fz-2.5,3)[1]>fz;       // まだ手前
    // 階段：のぼって上に立てる
    const sx=x0+7,sz=z0+8;C.setBlock(sx,y0,sz,ID.stairs,0);C.setBlock(sx,y0+1,sz-1,3);C.setBlock(sx,y0,sz-1,3);   // 階段の向こうに高い台（2ブロック）
    out.stairTop=(()=>{walk(sx+0.5,sz+2.5,sx+0.5,sz-0.4,3);return pl.y})();
    // ドア：2マス・ひらく・とおれる
    const dx=x0+10,dz=z0+8;for(const X of [dx-1,dx+1])for(const Y of [y0,y0+1])C.setBlock(X,Y,dz,3);
    C.putShape(ID.door,dx,y0,dz,{n:1});
    out.door2=[C.get(dx,y0,dz),C.get(dx,y0+1,dz)];
    out.doorShut=walk(dx+0.5,dz+3.5,dx+0.5,dz-2.5,3)[1]>dz+0.5;
    C.toggleShape(dx,y0,dz);
    out.doorOpen=walk(dx+0.5,dz+3.5,dx+0.5,dz-2.5,3)[1]<dz;
    // せいれいは、しまったドアも通れる
    C.toggleShape(dx,y0,dz);
    out.spDoor=!C.hitsSp(dx+0.5,y0,dz+0.5);
    // ドアをこわすと、上も下も
    C.setBlock(dx,y0,dz,0);out.doorGone=[C.get(dx,y0,dz),C.get(dx,y0+1,dz)];
    // はしご：かべにはる・のぼれる
    const lx=x0+2,lz=z0+11;for(let y=y0;y<y0+4;y++)C.setBlock(lx,y,lz-1,3);for(let y=y0;y<y0+3;y++)C.setBlock(lx,y,lz,ID.ladder,0);
    pl.x=lx+0.5;pl.z=lz+0.5;pl.y=y0;pl.vx=pl.vy=pl.vz=0;C.setView(0,0.2);C.holdFwd(2.5);out.ladderY=pl.y-y0;
    // セーブ：向き・ひらきがのこる
    C.toggleShape(x0+3,y0,z0+1);C.save();out.sm=Object.keys(JSON.parse(localStorage.getItem('hkcraft2')).sm).length;
    return out});
  console.log(JSON.stringify(r));
  assert.equal(r.icons,true);assert.equal(r.fenceBlock,true,'柵のむこうへ行けない');assert.ok(r.stairTop>r.y0+0.9,'階段をのぼれる '+r.stairTop);
  assert.deepEqual(r.door2,[26,26]);assert.equal(r.doorShut,true,'しまったドアは通れない');assert.equal(r.doorOpen,true,'ひらいたドアは通れる');assert.equal(r.spDoor,true);assert.deepEqual(r.doorGone,[0,0]);
  assert.ok(r.ladderY>2,'はしごをのぼれる '+r.ladderY);assert.ok(r.sm>0);
  assert.deepEqual(errs,[]);await b.close();console.log('hkcraft shape: placing, collision, doors, stairs, ladder');
})().catch(e=>{console.error(e);process.exit(1)});
