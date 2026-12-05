/* はこにわクラフト（craft/）の暮らしの家具36しゅるい（ぜんぶ置ける・アイコンが描ける）と、木の道・壁のブロック（作れる） */
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg'};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:390,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.route('http://hk.test/**',r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
  await p.goto('http://hk.test/craft/index.html?nostory');await p.waitForFunction(()=>window.CRAFT,null,{timeout:180000});await p.click('#start');
  const r=await p.evaluate(()=>{const C=CRAFT,F=C.furn,out={};C.learnAll();
    out.n=Object.keys(C.FURN).length;
    const Y=F.yard();const top=(x,z)=>{let y=63;while(y>0&&!C.get(x,y,z))y--;return y+1};let bad=[];let k=0;
    for(const id in C.FURN){if(C.FURN[id].fixed)continue;let ok=false;for(let t=0;t<200&&!ok;t++){const x=Y.x-10+(t%20),z=Y.z+3+Math.floor(t/20)*3;const y=top(x,z);if(F.canPut(id,x,y,z,0)){const o=F.add(id,x,y,z,0);ok=true;F.remove(o)}}if(!ok)bad.push(id);
      const ic=F.iconOf(F.itemModel(id));if(!ic||ic.width!==72)bad.push('icon:'+id)}
    out.bad=bad;
    C.addItem(9,40);C.addItem(3,10);
    out.crafted=C.RECIPES.filter(r=>r.out[0]>=19&&r.out[0]<=23).map(r=>C.craft(r));
    out.cnt=C.inv.filter(t=>t&&t.id>=19&&t.id<=23).map(t=>t.id+':'+t.n);
    return out});
  console.log(JSON.stringify(r));assert.deepEqual(r.bad,[]);assert.deepEqual(r.crafted,['ok','ok','ok','ok','locked'],'よぞらの壁は、コワイノのレシピ（夜のPRまで作れない）');assert.deepEqual(errs,[]);await b.close();console.log('hkcraft furn2: all furniture placeable, wall and path blocks craftable');
})().catch(e=>{console.error(e);process.exit(1)});
