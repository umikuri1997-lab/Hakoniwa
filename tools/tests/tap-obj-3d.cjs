/* 3Dの「しらべる」のタップ：背の高い物（こわれたメリー・3×3マス）は、絵の上のほうをタップしても、その物がえらばれる（draw-3d.js の g3PickObj。
   地面のマスだけでえらぶと、絵の上のほうは、うしろのマスにあたる）。絵のない所は、えらばれない */
const assert=require('node:assert/strict');
(async()=>{const {browser,page,run,errors}=await require('../sim/boot.cjs')({world:4});
  await run(`document.querySelector('#dialog').hidden=true;S.introSeen=true;S.hold=0;(()=>{const j=S.obj.indexOf('merryb');camAnim=null;centerOn((j%W+1.5)*TS,((j/W|0)+1.5)*TS)})()`);
  await page.waitForFunction(()=>sacredEval(`(()=>{const j=S.obj.indexOf('merryb');return G3.on&&G3X.q.some(q=>q.own===j&&!q.raster&&q.src&&q.src.complete!==false)&&chaReady()})()`),null,{timeout:60000});await page.waitForTimeout(500);
  const r=JSON.parse(await run(`(()=>{const j=S.obj.indexOf('merryb'),x0=j%W,y0=(j/W)|0,out=[];
    for(let up=.5;up<=3;up+=.5){const q=objS(j,(x0+1.5)*TS,(y0+3-up)*TS),c=pickCell(q.x,q.y),p=g3PickObj(q.x,q.y);out.push({up,tile:!!(c&&anc(c.j)===j),pick:p>=0&&anc(p)===j})}
    const far=objS(j,(x0+1.5)*TS,(y0+3-9)*TS);/* 絵よりずっと上 */
    return JSON.stringify({out,far:g3PickObj(far.x,far.y)>=0&&anc(g3PickObj(far.x,far.y))===j})})()`));
  console.log(JSON.stringify(r));
  assert.ok(r.out.some(o=>!o.tile),'地面のマスだけだと、絵の上のほうは、うしろのマスにあたる（このテストの前提）');
  assert.ok(r.out.every(o=>o.pick||o.tile),'絵の上のどこでも、その物がえらばれる（絵のすきまは、地面のマスで）');assert.ok(r.out.filter(o=>!o.tile).every(o=>o.pick),'うしろのマスにあたる高さでも、絵でえらばれる');
  assert.equal(r.far,false,'絵のない所は、えらばれない');
  assert.deepEqual(errors,[]);await browser.close();console.log('tap-obj-3d ok')})().catch(e=>{console.error(e);process.exit(1)});
