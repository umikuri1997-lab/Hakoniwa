const assert=require('node:assert/strict');
/* 洞窟の3Dの地形（draw-3d.js の g3CaveWorld）：岩は床より CVQL 高く・かべはその階の岩の色・見ていないマスは見ていないしるし。水晶・つらら石・下へおりる穴は、iso の絵で、こさの番号の色をぬったチップ（cvToneChip）になる。つらら石は、岩のマスの左の面（手前の面）の上のほうに */
(async()=>{const {browser,page,run,errors}=await require('../sim/boot.cjs')({world:0});
await run(`(()=>{document.querySelector('#dialog').hidden=true;S.introSeen=true;for(const el of ['earth','fire','water'])S.res.push(mkRes(S,'t'+el,el,CX+.5+S.res.length,CY+2.5));S.t=Math.floor(S.t/1440)*1440+9*60;window.__by=el=>S.res.find(q=>q.elem===el)})()`);
for(const fl of [0,1]){
 for(let i=0;i<30;i++){const r=await run(`(()=>{if(!CV){caveEnter([__by('earth'),__by('fire'),__by('water')],{},${fl});CV.en=[];CV.sc=[]}caveRender(performance.now());return !!(G3.on&&G3X.W&&G3X.W.key==='cv'+CV.F.theme)&&['cave:crys#1','cave:stalac#0','cave:down'].every(id=>chipImgs(CHIPS[id],id)[0].ok)})()`);if(r)break;await page.waitForTimeout(300)}
 const o=await run(`(()=>{const C=CV,Wm=G3X.W,R={};let rock=0,bad=0,uns=0;for(let y=0;y<CVH;y++)for(let x=0;x<CVW;x++){const j=cvJ(x,y),i=y*CVW+x;if(cvqRock(j)){rock++;if(Wm.hi[i]!==cvqLv(j)+CVQL||Wm.kind[i]!==R3D.K.ROCK)bad++}if(!C.seen[j]&&Wm.seen[i])uns++}
   R.side0=[bad,rock];R.side1=[uns,0];R.cliff=Wm.col.cliff===cvTheme().rock[2];
   /* 面のさかい：となりのタイルどうしの、さかいの列の色の差 */
   const cv=document.createElement('canvas');cv.width=400;cv.height=400;const g=cv.getContext('2d');
   const put=(id,ch)=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,400,400);const im=chipImgs(ch.src||ch,id)[0];if(!im.ok)return'notloaded';g.drawImage(im,200+ch.ax/2,200+ch.ay/2,ch.w/2,ch.h/2);const d=g.getImageData(0,0,400,400).data;let x0=999,y0=999,x1=-1,y1=-1;for(let p=0;p<160000;p++)if(d[p*4+3]){const x=p%400,y=(p/400)|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return[x0-200,y0-200,x1-200,y1-200]};
   for(const id of ['cave:crys#1','cave:stalac#0','cave:down'])R[id]=put(id,CHIPS[id]);
   const tc=cvToneChip('cave:crys#1',cvTheme().crys?cvTheme().crys[0]:cvTheme().rock,'zz');R.tone=tc?[tc.iso,tc._im[0].ok,tc.w]:null;
   caveAbort();return JSON.stringify(R)})()`);const R=JSON.parse(o);assert.ok(R.side0[1]>0);assert.equal(R.side0[0],0,'rock is CVQL above its floor');assert.equal(R.side1[0],0,'unseen cells stay unseen');assert.equal(R.cliff,true,'walls use the floor theme rock color');
 assert.ok(R['cave:stalac#0'][2]<=0&&R['cave:stalac#0'][0]>=-32&&R['cave:stalac#0'][1]>-40,'stalactite hangs on the left (front) face '+R['cave:stalac#0']);assert.deepEqual(R.tone,[1,1,134],'toned crystal chip is an iso chip');console.log('cave iso art floor',fl,o)}
assert.deepEqual(errors,[]);await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
