/* はこにわクラフト（craft/）：NVIDIA SimReady の本物の形の家具（つぼ・とっくり・ガラスびん・ろうそく・料理の本）が読みこまれ、置け、さわるとゆれる。 */
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.bin':'application/octet-stream','.webp':'image/webp','.jpg':'image/jpeg'};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:800,height:600}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.route('http://hk.test/**',r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
  await p.goto('http://hk.test/craft/index.html?nostory');await p.waitForFunction(()=>window.CRAFT,null,{timeout:180000});await p.click('#start');
  const r=await p.evaluate(()=>{const C=CRAFT,F=C.furn,out={};C.learnAll();C.setDay(100);
    const Y=F.yard();const top=(x,z)=>{let y=63;while(y>0&&!C.get(x,y,z))y--;return y+1};
    const ids=['tsubo','tokkuri','bin','rosoku','ryouribon'];out.ids={};const os=[];
    ids.forEach((id,i)=>{let o=null;for(let t=0;t<80&&!o;t++){const x=Y.x-6+(t%12)+0,z=Y.z+2+Math.floor(t/12)*2;const y=top(x,z);if(F.canPut(id,x,y,z,0)){o=F.add(id,x,y,z,0)}}
      out.ids[id]={h:+F.height(id).toFixed(2),placed:!!o,icon:!!F.iconOf(F.itemModel(id))};os.push(o)});
    out.light=!!os[3].light;out.known=ids.every(id=>C.known(id));
    C.setAim({furn:os[0],x:os[0].x,y:os[0].y,z:os[0].z,n:[0,1,0]});C.inv.fill(null);C.place();
    out.wob=+os[0].g.scale.y.toFixed(2);
    window.__os=os;return out});
  await p.waitForTimeout(6000);r.wobAfter=await p.evaluate(()=>__os[0].g.scale.y);
  console.log(JSON.stringify(r));
  for(const id in r.ids){assert.ok(r.ids[id].placed,id+'を置けた');assert.ok(r.ids[id].h>0.1&&r.ids[id].h<1.2,id+'の高さが、ほどよい');}
  assert.ok(r.light,'ろうそくは光る');assert.ok(r.known,'はじめから作れる・おぼえられる');assert.ok(r.wob<0.95,'さわるとつぶれる');assert.ok(Math.abs(r.wobAfter-1)<0.05,'もどる（げんざい '+r.wobAfter+'）');
  assert.deepEqual(errs,[]);
  if(process.env.SHOT){const q=await p.evaluate(()=>{const o=__os,C=CRAFT;const a=o[0],e=o[4];const cx=(a.x+e.x)/2+0.5,cz=(a.z+e.z)/2+0.5;C.pl.x=cx;C.pl.z=cz+3;C.pl.y=a.y+1;C.setView(0,-0.25);return 1});await p.waitForTimeout(3000);await p.screenshot({path:process.env.SHOT})}
  await b.close();console.log('hkcraft sr: NVIDIA SimReady furniture loads, places, wobbles');
})().catch(e=>{console.error(e);process.exit(1)});
