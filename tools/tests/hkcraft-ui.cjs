/* はこにわクラフト（craft/）の画面は スクロールしない：もちもの・作業台・神殿・箱・材料置き場・メニューが、どの画面の大きさでも はみ出さない */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const assert=require('node:assert/strict');const ROOT=path.join(__dirname,'..','..');const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg'};
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const [w,h] of [[390,780],[360,640],[768,1024],[844,390]]){
    const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true});await p.addInitScript(()=>localStorage.setItem('hkcraft-q','lo'));p.on('pageerror',e=>console.log('E:',e));
    await p.route('http://hk.test/**',r=>{const f=path.join(ROOT,decodeURIComponent(new URL(r.request().url()).pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})});
    await p.goto('http://hk.test/craft/index.html?nostory');await p.waitForFunction(()=>window.CRAFT,null,{timeout:180000});
    const r=await p.evaluate(()=>{const C=CRAFT,out=[];const chk=n=>{const b=document.querySelector('.sheet[style*="flex"]>div');out.push([n,b?[b.scrollHeight,b.clientHeight]:null])};
      chk('help');document.getElementById('start').click();C.learnAll();C.welcomeAll();for(const id of [9,3,2,6,8,20,24,C.FURNID.crate,C.MATID.eda,C.MATID.shina,C.MATID.fukuro,C.MATID.nuno,C.MATID.kasa,C.MATID.funba])C.addItem(id,20);C.pw.pt=300;C.run(1);
      document.getElementById('bagBtn').click();chk('bag');document.getElementById('bagClose').click();
      const bench=C.furn.list.find(o=>o.id==='wbench')||C.furn.add('wbench',Math.floor(C.pl.x)+2,Math.floor(C.pl.y),Math.floor(C.pl.z)+2,0);C.openFurn(bench);chk('bench');document.getElementById('fClose').click();
      const tp=C.furn.list.find(o=>o.id==='temple');for(let t=0;t<4;t++){C.openFurn(tp);const bs=document.querySelectorAll('#fBody .tabs button');bs[t].click();chk('temple'+t);document.getElementById('fClose').click()}
      const cr=C.furn.list.find(o=>o.id==='crate')||C.furn.add('crate',Math.floor(C.pl.x)+4,Math.floor(C.pl.y),Math.floor(C.pl.z)+2,0);C.openFurn(cr);chk('crate');document.getElementById('fClose').click();
      const ym=C.furn.yard();C.openFurn(ym);chk('yard');document.getElementById('fClose').click();return out});
    for(const [n,v] of r){assert.ok(v,n+' が ひらかない');assert.ok(v[0]<=v[1]+1,w+'x'+h+' '+n+' が はみ出す '+v)}
    await p.close();
  }
  await b.close();console.log('hkcraft ui: no scrolling in sheets at 4 sizes');
})().catch(e=>{console.error(e);process.exit(1)});
