/* 3Dで描いているあいだも、セーブが作れる（せいれいにつける3Dのメモ _g3 が、セーブに入らない。入ると、自分をさす輪になってセーブが作れない） */
const assert=require('node:assert/strict');
(async()=>{const {browser,page,run,errors}=await require('../sim/boot.cjs')({world:0});
  await page.waitForTimeout(1200);
  const r=JSON.parse(await run(`(()=>{S.introSeen=1;const has=S.res.some(r=>!!r._g3);const ok=save();const d=ok?JSON.parse(KV.getItem(SAVE_KEYS[0])):null;
    return JSON.stringify({g3:G3.on,has,ok,n:d?d.res.length:0,in:d?d.res.some(r=>'_g3' in r):null})})()`));
  console.log(JSON.stringify(r));
  assert.equal(r.g3,true,'3Dで描いている');assert.equal(r.has,true,'せいれいに3Dのメモがついている');
  assert.equal(r.ok,true,'セーブが作れる');assert.ok(r.n>0);assert.equal(r.in,false,'3Dのメモはセーブに入らない');
  assert.deepEqual(errors,[]);await browser.close();console.log('ok save-3d')})().catch(e=>{console.error(e);process.exit(1)});
