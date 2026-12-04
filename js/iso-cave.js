'use strict';
/* ---------- 洞窟の3D（村と同じ3Dの描き方。draw-3d.js・js/3d） ----------
   - 地形：洞窟の地図から3Dの地形を作る（draw-3d.js の g3CaveWorld）。床は、その段の高さ（C.lv）。岩は、床より CVQL 高いブロック。大穴は CVQAB 低い穴で、下へ行くほど暗い。
     色とでこぼこは、村の地形と同じ作りで、その階のテーマの色（床・こけ・岩の上・かべ）。見ていないマスは、まっくら。
   - 物・かざり・コワイノ・バケモノは、いままでの絵を足もとで立てた板。パーティは3Dのせいれい。地面にはりつく物（小石・橋・水の模様・大穴の底の絵など）は、地面にはる絵。
   - 暗さは、村の夜と同じ「あかりの地図」（光のとどく所だけ明るい。g3CaveNight）。大穴の底のあかり・えらんだ岩の矢印などは、暗さのあとに足す、光る地面の絵。
   - 2Dの描き方（ひし形のタイル）は、やめた。大穴・水・橋・滝・岩の正面のかざりは iso-cave2.js。 */
const CVQL=1,CVQAB=3;/* 岩のかべの高さ・大穴の深さ（段） */
const cvqIn=(x,y)=>x>=0&&y>=0&&x<CVW&&y<CVH;
/* マスの床の段（その階のいちばん低い床が0） */
function cvqLv(j){const C=CV;if(!C||j<0||j>=CVW*CVH)return 0;if(C.lv0==null){let m=99;for(let i=0;i<CVW*CVH;i++)if(C.g[i]||C.ab[i])m=Math.min(m,C.lv[i]);C.lv0=m<99?m:0}if(C.lift&&C.lift.set.has(j))return C.lift.h-C.lv0;/* まきあげの足場（うごいているあいだは、とちゅうの高さ） */return C.lv[j]-C.lv0}
const cvqRock=j=>{const C=CV;return !C.g[j]&&!C.ab[j]&&!C.ob.has(j)};
/* マスの上の面の高さ（段）：岩は床より CVQL 高い・大穴は CVQAB 低い。洞窟の外は、かべを出さない高さ */
function cvqH(x,y){if(!cvqIn(x,y))return 99;const C=CV,j=cvJ(x,y);if(C.lift&&C.lift.set.has(j)){cvqLv(0);return C.lift.b-C.lv0-CVQAB}/* 足場の下は、たて穴 */const l=cvqLv(j);return C.ab[j]?l-CVQAB:cvqRock(j)?l+CVQL:l}
/* せかいの点 (wx,wy)（y は CVOY をふくむ）の床の段 */
function cvqLvAt(wx,wy){const x=Math.floor(wx/TS),y=Math.floor(wy/TS)-CVOY;return cvqIn(x,y)?Math.max(0,cvqLv(cvJ(x,y))):0}
/* 足もと：点（せいれい・コワイノ・粒）と、物（マス x,y から w×h） */
function cvqPt(wx,wy,lv){if(lv==null)lv=cvqLvAt(wx,wy);return{fx:wx,fy:wy,px:isoX(wx,wy),py:isoY(wx,wy)-lv*IQL}}
function cvqObj(x,y,w,h){const lv=cvqIn(x,y)?Math.max(0,cvqLv(cvJ(x,y))):0,t=.1375*(w+h)*TS,cx=(x+w/2)*TS,cy=(y+CVOY+h/2)*TS;return{fx:cx,fy:(y+CVOY+h)*TS,px:isoX(cx+t,cy+t),py:isoY(cx+t,cy+t)+IQSY*TS*.12-lv*IQL}}
function cvqAt(c,A,f){c.save();standTf(c,dpr*cam.z,A.fx,A.fy,A.px,A.py);try{f()}finally{c.restore()}}
function cvqGr(c,lv,f){c.save();groundTf(c,dpr*cam.z);if(lv)c.translate(-lv*IQD,-lv*IQD);try{f()}finally{c.restore()}}
function cvqScr(c,f){const k=dpr*cam.z,O=isoOff(k);c.save();c.setTransform(k,0,0,k,O[0],O[1]);try{f()}finally{c.restore()}}
/* 坂（^）：うしろの1だん高い床へのぼる、岩の段（村の階段と同じ形 icStairPolys。色は、その階の岩） */
function cvqSteps(c,x,y){const C=CV,l=cvqH(x,y);let d=-1;for(const q of[0,1,3,2]){const bx=x-SDIR[q][0],by=y-SDIR[q][1];if(cvqIn(bx,by)&&C.g[cvJ(bx,by)]&&cvqH(bx,by)===l+1){d=q;break}}if(d<0)return;
  const TH=cvTheme(),R=TH.rock,id='cv_'+C.F.theme;if(!STPAL[id])STPAL[id]=[R[4],R[2],R[1]];const sh=icShape('s'+id+d+1,icStairPolys(id,d,1)),P=icP(x*TS,(y+CVOY)*TS,l);c.drawImage(sh,P[0]+sh.ox,P[1]+sh.oy)}
/* タップした画面の点の、せかいの点 {x,y,lv}（3Dの地形にあたる所） */
function cvqTapW(sx,sy){return s2w(sx,sy)}
/* せいれい・コワイノの、画面の点（CSS の px）：足もとから h マス上 */
function cvqScrPt(wx,wy,h){if(G3.on){const P=g3AncS(cvqPt(wx,wy));return{x:P.x,y:P.y-(h||0)*TS*IQSY*P.s}}const A=cvqPt(wx,wy),cx=camCX(),cy=camCY();return{x:VW/2+(A.px-isoX(cx,cy))*cam.z,y:VH/2+(A.py-(h||0)*TS*IQSY-isoY(cx,cy))*cam.z}}
/* カメラ：パーティのまん中を、画面のまん中へ（3Dのカメラは高さ0の地面を見るので、段の高さのぶん、見る向きの奥へずらす） */
function cvqCamTo(k){const C=CV;if(!C||!C.party.length)return;let x=0,y=0;for(const a of C.party){x+=a.x;y+=a.y}x=x/C.party.length*TS;y=y/C.party.length*TS;const l=cvqLvAt(x,y)*(G3.on?R3D.HSTEP*R3D.camBack():IQD/TS)*TS+.3*TS,tx=x-l-VW/cam.z/2,ty=y-l-VH/cam.z/2;cam.x+=(tx-cam.x)*k;cam.y+=(ty-cam.y)*k}
function cvqClamp(){const vw=VW/cam.z,vh=VH/cam.z,cx=clamp(camCX(),0,CVW*TS),cy=clamp(camCY(),CVOY*TS,(CVOY+CVH)*TS);cam.x=cx-vw/2;cam.y=cy-vh/2}
/* えらんだ岩をおせる向き・風車のえらんだマス・風・タップの印（光る地面の絵：暗くならない） */
function cvqSelDraw(now){const C=CV;let any=false;
  if(C.sel&&C.sel.k==='b'){any=true;const sj=C.sel.j,p=Math.sin(now/180)*2;cvqGr(ctx,Math.max(0,cvqLv(sj)),()=>{for(const d of cvPushDirs(sj)){const dx=cvX(d.t)-cvX(sj),dy=cvY(d.t)-cvY(sj),cx=cvX(d.t)*TS+16+dx*p,cy=(cvY(d.t)+CVOY)*TS+16+dy*p;for(let i=0;i<5;i++){const w=(4-i)*2+2;if(dx)P4(i%2?'#ffe08a':'#fff3c4',cx-dx*6+dx*i*3-1,cy-w/2,3,w);else P4(i%2?'#ffe08a':'#fff3c4',cx-w/2,cy-dy*6+dy*i*3-1,w,3)}}
    const bx=cvX(sj)*TS,by=(cvY(sj)+CVOY)*TS;for(let i=0;i<4;i++){P4('#fff3c4',bx+i*10,by,5,1);P4('#fff3c4',bx+i*10,by+31,5,1);P4('#fff3c4',bx,by+i*10,1,5);P4('#fff3c4',bx+31,by+i*10,1,5)}})}
  if(C.sel&&C.sel.k==='m'){any=true;const sj=C.sel.j,bx=cvX(sj)*TS,by=(cvY(sj)+CVOY)*TS;cvqGr(ctx,Math.max(0,cvqLv(sj)),()=>{for(let i=0;i<4;i++){P4('#e6f4ec',bx+i*10,by,5,1);P4('#e6f4ec',bx+i*10,by+31,5,1);P4('#e6f4ec',bx,by+i*10,1,5);P4('#e6f4ec',bx+31,by+i*10,1,5)}})}
  if(C.gust){any=true;const G=C.gust,d=Math.min(G.n,(now-G.t0)/1000*CVGUST);cvqGr(ctx,cvqLvAt(G.x*TS,(G.y+CVOY)*TS),()=>{for(let i=0;i<6;i++){const q=d-i*.35;if(q<0)continue;const wob=Math.sin(now/60+i*2)*4;P4(i%2?'#e6f4ec':'#a9c8b6',(G.x+G.dx*q)*TS+(G.dy?wob:0)-2,(G.y+CVOY+G.dy*q)*TS+(G.dx?wob:0)-2,G.dx?7:2,G.dx?2:7)}})}
  if(C.mark){const t=(now-C.mark.t0)/450;if(t>=1)C.mark=null;else{any=true;const m=C.mark;cvqGr(ctx,cvqLvAt(m.x*TS,(m.y+CVOY)*TS),()=>{ctx.globalAlpha=1-t;const cx=m.x*TS,cy=(m.y+CVOY)*TS,r=6+t*8,col=m.foe?'#ff9aa8':'#fff3c4';for(let i=0;i<8;i++){const an=i/8*6.283;P4(col,cx+Math.cos(an)*r-1,cy+Math.sin(an)*r-1,2,2)}ctx.globalAlpha=1})}}
  return any}
/* 光の地図（暗さをけずる所）：パーティのまわり・ともした物・光るきのこ・地底の水・水晶・天井のすきま・鉱石・まもりの光。cut(x,y,R)：せかいのマス (x,y) のまわり R マス */
function cvqLights(cut,g,now){const C=CV,LR=cvLR()*(1+.03*Math.sin(now/900)+.015*Math.sin(now/370));/* 光は、ゆっくりゆらぐ */
  for(const a of C.party){cut(a.x,a.y-.2,LR);cut(a.x,a.y-.2,LR*.6)}
  for(const[j,o]of C.ob){if(!C.seen[j])continue;if(o.k==='S'||o.k==='R')cut(cvX(j)+.5,cvY(j)+CVOY+.5,2.2);else if(o.k==='t'&&o.until>C.t)cut(cvX(j)+.5,cvY(j)+CVOY+.5,3+.12*Math.sin(now/130+j))
    else if(o.k==='g'){g.globalAlpha=.75+.2*Math.sin(now/700+j);cut(cvX(j)+.5,cvY(j)+CVOY+.5,CVGLOW);g.globalAlpha=1}}
  for(let j=0;j<CVW*CVH;j++)if(C.wt[j]&&C.seen[j]&&(cvX(j)+cvY(j))%2===0){g.globalAlpha=.5+.08*Math.sin(now/1300+j);cut(cvX(j)+.5,cvY(j)+CVOY+.5,1.9);g.globalAlpha=1}/* 地底の水は、まわりを照らす */
  for(const d of C.deco||[])if(C.seen[d.j]&&(d.k==='crys'||d.k==='shroom')){g.globalAlpha=.7+.15*Math.sin(now/900+d.j);cut(cvX(d.j)+.5,cvY(d.j)+CVOY+.5,d.k==='crys'?2.2:1.8);g.globalAlpha=1}
  for(const j of cvShafts())if(C.seen[j]){g.globalAlpha=.25;cut(cvX(j)+.5,cvY(j)+CVOY+.5,1.2);g.globalAlpha=1}
  for(const j of C.ore)if(C.seen[j]){g.globalAlpha=.6+.15*Math.sin(now/900+j);cut(cvX(j)+.5,cvY(j)+CVOY+.9,CVOREGLOW);g.globalAlpha=1}
  if(C.flash){const t=(now-C.flash.t0)/900;if(t>=1)C.flash=null;else{g.globalAlpha=1-t;cut(C.flash.x,C.flash.y+CVOY,5);g.globalAlpha=1}}
  /* まだ見ていない所でも、近くの光るきのこ・鉱石は、ぼんやり見える */
  g.globalAlpha=.7;for(const[j,o]of C.ob)if(o.k==='g'&&!C.seen[j]&&cvLureOn(j))cut(cvX(j)+.5,cvY(j)+CVOY+.5,.8);g.globalAlpha=1}
/* 1コマ（3D）：光る地面の絵 → 地面にはる絵 → 立てる物・パーティ（g3Items）→ 暗さ（g3CaveNight）→ 暗さの上の物 → 3Dを描く（g3End） */
function caveRender(now){const C=CV;if(!C)return;if(!(C.lookU>now))cvCamTo(.12);cvTexData();
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  if(!g3Begin()){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1a1511';ctx.fillRect(0,0,cv.width,cv.height);ctx.imageSmoothingEnabled=sm;return}/* 3Dの読みこみ中 */
  const IV=isoView(),M=3,x0=Math.max(0,Math.floor(IV.x0)-M),x1=Math.min(CVW-1,Math.ceil(IV.x1)+M),y0=Math.max(0,Math.floor(IV.y0)-CVOY-M),y1=Math.min(CVH-1,Math.ceil(IV.y1)-CVOY+M);
  const inV=(x,y)=>x>=0&&x<=x1&&y>=y0&&y<=y1&&x>=x0,V={x0,x1,y0,y1};
  /* 光る地面の絵（暗さのあとに足す）：大穴の底のあかり・えらんだ所の印。さきに描いて、うつしておく */
  const ec=(cvqAbyssLights(V,now)|cvqSelDraw(now))?g3Emit():null;
  /* 地面にはる絵：大穴の底・床の小石・水の模様・橋・水のうつりこみ・地面にはりつく物・しずくの輪・霧 */
  cvqAbyssDraw(V,now);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const j=cvJ(x,y);if(!C.seen[j])continue;if(C.g[j])cvqGr(ctx,Math.max(0,cvqLv(j)),()=>cvqPebble(x,y));
    if(C.wt[j])cvqWaterCell(x,y,now,'g');if(C.br[j])cvqBridge(ctx,x,y,now);if(C.sb&&C.sb[j])cvqGr(ctx,Math.max(0,cvqLv(j)),()=>C.kui?cvKuiBridgeDraw(x,y):C.hone?cvHoneBridgeDraw(x,y):cvSkBackDraw(x,y))}/* たおれた石像のせなか（cave-shinden.js）・根の橋（cave-shisetsu.js） */
  G3X.gph=false;try{cvqReflect(V,now)}finally{G3X.gph=true}/* うつりこみの絵は、地面にじかに（立てる板にしない） */
  /* 立てる物（板）とパーティ（3D） */
  const D=[],st=(A,f,pull)=>D.push({t:1,own:-1,A,draw:f,pull}),FL='SRkh12q!^LVHz';
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const j=cvJ(x,y);if(!C.seen[j])continue;
    if(C.wt[j]&&(cvqIn(x,y+1)&&C.ab[j+CVW]||cvqIn(x+1,y)&&C.ab[j+1]))st(cvqObj(x,y,1,1),()=>cvqScr(ctx,()=>cvqFalls(ctx,x,y,now)));/* 大穴へおちる滝 */
    if(cvqRock(j)&&cvqIn(x,y+1)&&C.g[j+CVW])st(cvqObj(x,y,1,1),()=>cvqRockDeco(x,y),CVQPULL)}/* 岩の正面のかざり：岩の中にうまらないよう、見る向きに手前へ */
  for(const[j,o]of C.ob){if(!C.seen[j]&&!(o.k==='g'&&cvLureOn(j)))continue;if(o.k==='N'&&!o.top||o.sub)continue;const x=cvX(j),y=cvY(j);if(!inV(x,y))continue;
    if(o.k==='^'){st(cvqObj(x,y,1,1),()=>cvqScr(ctx,()=>cvqSteps(ctx,x,y)));continue}
    if(o.k==='P'){if(o.top)st(cvqObj(x,y,1,1),()=>cvqScr(ctx,()=>cvLiftDraw(ctx,now)));continue}/* まきあげの足場（cave-mine.js） */
    if(FL.includes(o.k)&&!(o.k==='!'&&o.fall))cvqGr(ctx,Math.max(0,cvqLv(j)),()=>cvDrawObj(j,o,now));/* 地面にはりつく物 */
    else{const w=o.k==='N'||o.k==='G'?o.w:1,h=o.k==='N'||o.k==='G'?o.h:1;st(cvqObj(x,y,w,h),()=>cvDrawObj(j,o,now))}}
  for(const d of C.deco||[]){const x=cvX(d.j),y=cvY(d.j);if(C.seen[d.j]&&inV(x,y))st(cvqObj(x,y,1,1),()=>cvDrawDeco(d,now))}
  for(const a of(typeof cvActorsL==='function'?cvActorsL(C):C.party))if(a.r)D.push({sp:g3CvSp(a)});else st(cvqPt(a.x*TS,a.y*TS),()=>cvDrawActor(a,now));
  cvBakeL((x,y,flat,f)=>{if(!inV(x,y))return;const j=cvJ(x,y);if(flat)cvqGr(ctx,Math.max(0,cvqLv(j)),f);else st(cvqObj(x,y,1,1),f)},now);
  for(const e of C.en){if(e.dead||!C.seen[cvCell(e)])continue;st(cvqPt(e.x*TS,e.y*TS),()=>{if(EN[e.type].bk){cvBkDraw(e,now);return}if(e.asleep){const s=e.stun;e.stun=1;drawEnemy(e,now);e.stun=s;const z=EN[e.type].size,t=(now/900)%1;ctx.globalAlpha=1-t;P4('#e8e0f4',e.x*TS+8,e.y*TS-30*z-t*8,4,1);P4('#e8e0f4',e.x*TS+10,e.y*TS-29*z-t*8,2,1);P4('#e8e0f4',e.x*TS+8,e.y*TS-28*z-t*8,4,1);ctx.globalAlpha=1}else drawEnemy(e,now)})}
  EVAP=EVAP.filter(it=>now-it.t0<(it.dur||1800)+600+(it.die?KO_HOLD:0));for(const it of EVAP)st(cvqPt(it.e.x*TS,it.e.y*TS),()=>drawEvap(it,now));
  cvqDrips(now,'g');cvMistDraw(now);
  g3Items(D,now,ec);
  /* 暗さの下の、上にかさねる物：水からのぼる光のつぶ・落ちるしずく */
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const j=cvJ(x,y);if(C.seen[j]&&C.wt[j])cvqWaterCell(x,y,now,'s')}cvqDrips(now,'s');
  /* 暗さ：光のとどく所だけ明るい（村の夜と同じ、あかりの地図） */
  g3CaveNight(CVDARK,(cvTheme().dark||'4,7,16').split(',').map(Number),(cut,g,glow)=>{cvqLights(cut,g,now);cvGlowLights(glow,now)});
  /* 暗さの上：光の粒（ひらいた・あけたとき）・バケモノの目・洞窟の空気・エフェクト・光の柱 */
  C.sparks=C.sparks.filter(s=>now-s.t0<700);for(const s of C.sparks){const t=(now-s.t0)/1000;cvqAt(ctx,cvqPt(s.x*TS,(s.y+CVOY)*TS),()=>{ctx.globalAlpha=1-t/.7;P4(s.col,(s.x+s.vx*t)*TS-1,(s.y+CVOY+s.vy*t+2.2*t*t)*TS-1,2,2)})}ctx.globalAlpha=1;
  cvBakeGlow(now);cvAirDraw(now);drawTopFx();drawBattleFx(now);cvPillDraw(now);
  ctx.imageSmoothingEnabled=sm;if(typeof juiceDraw==='function'){ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);juiceDraw(now);ctx.restore()}/* 紙ふぶき（画面の点で） */
  g3End(now)}
const CVQPULL=1.2;/* 岩の正面のかざりの板を、見る向きに手前へ出す長さ（マス） */
