/* はこにわクラフト（craft/）の家具：作業台で自分で作る・せいれいにたのむ → せいれいが作って箱・材料置き場にしまう。せいれいがかった草・ほった石も、しまう。はたおり機で布 */
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.bin':'application/octet-stream','.webp':'image/webp','.jpg':'image/jpeg'};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:800,height:600}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.route('http://hk.test/**',r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
  await p.goto('http://hk.test/craft/index.html?nostory');await p.waitForFunction(()=>window.CRAFT,null,{timeout:180000});await p.click('#start');
  const r=await p.evaluate(()=>{const C=CRAFT,F=C.furn,M=C.MATID,FI=C.FURNID,out={};C.learnAll();C.welcomeAll();C.setDay(100);
    const Y=F.yard();out.yard=!!Y;const top=(x,z)=>{let y=63;while(y>0&&!C.get(x,y,z))y--;return y+1};
    const fp=id=>{for(let t=0;t<60;t++){const x=Y.x-6+(t%12),z=Y.z+2+Math.floor(t/12);const y=top(x,z);if(F.canPut(id,x,y,z,0))return F.add(id,x,y,z,0)}};
    C.addItem(9,40);C.addItem(3,10);C.addItem(M.eda,4);C.addItem(M.kasa,6);
    out.wb=C.craft(C.RECIPES.find(q=>q.out[0]===FI.wbench));const wb=fp('wbench'),box=fp('crate'),loom=fp('loom');
    out.self=C.makeSelf('chair');out.chairInv=C.inv.some(t=>t&&t.id===FI.chair);
    out.o1=C.order('table',wb);out.o2=C.order('stool',wb);out.o3=C.order('bench',wb);out.o4=C.order('chair',wb);
    out.n1=C.order('nuno',loom);out.n2=C.order('nuno',loom);
    C.run(400);
    out.left=F.orders.length;out.stored=FI.table in Object.assign({},Y.box,box.box)||(box.box[FI.table]||Y.box[FI.table])>0;
    out.nuno=F.stTotal(M.nuno);out.got=Object.keys(Object.assign({},Y.box,box.box)).length;
    // とりけすと素材がもどる
    const before=C.inv.reduce((a,t)=>a+(t&&t.id===9?t.n:0),0);C.order('crate',wb);const od=F.orders.find(o=>o.k==='crate');F.cancel(od);
    out.back=C.inv.reduce((a,t)=>a+(t&&t.id===9?t.n:0),0)-before;
    return out});
  console.log(JSON.stringify(r));
  assert.equal(r.yard,true,'材料置き場がある');assert.equal(r.wb,'ok');assert.equal(r.self,true);assert.equal(r.chairInv,true);
  assert.deepEqual([r.o1,r.o2,r.o3,r.o4],[true,true,true,false],'作業台には3つまで');assert.deepEqual([r.n1,r.n2],[true,true]);
  assert.equal(r.left,0,'たのんだ物は、ぜんぶできた');assert.ok(r.stored,'できた物はしまってある');assert.equal(r.nuno,2,'布2こ');assert.equal(r.back,0,'とりけすと丸太がもどる');
  assert.deepEqual(errs,[]);await b.close();console.log('hkcraft furn: workbench self-craft and spirit orders, storage, loom');
})().catch(e=>{console.error(e);process.exit(1)});
