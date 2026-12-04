'use strict';
/* ---------- 3Dの描き方とのつなぎ（js/3d の R3D をよぶ） ----------
   地形・せいれいは3D。ほかの物は、いまの描き方（drawObj など）で描いたものを、3Dの中に立てた板（ビルボード）にする。
   - 立てる物：描くあいだ、ctx の drawImage をうけとめ、チップの1コマの絵（atlasFrame）ならその絵と場所だけをおぼえる（3Dのがわで絵のページにつめる）。
     コードで描く所（色の四角・線・文字など）がある物は、その物ぜんぶを、毎コマ描く絵のページ（RASTER）に描く。
   - 地面にはる物（畑・ラグ・置ける所の色・わく・落ち影など）：地面の描き方のまま、地面の絵（クォータービューの地面の点のキャンバス）に描いて、3Dの地形にはる。
   - ふきだし・エフェクトなど、上にかさねる物は、いまのキャンバス（#cv）に、3Dのカメラで写した場所へ描く。
   - 時間の色と夜（g3Night・g3End）：日なた・かげ・空の色と日の高さは DAYC。夜の暗さは、上から見た「あかりの地図」を作って3Dの色に入れ、#cv の上の物にも同じ暗さを写す。
   G3（iso.js）：on＝3Dで描く・O＝描き方の点のおき場所（板・地面の絵を描くあいだ）。 */
const G3K=1,G3RK=2,G3DMAX=2;/* 板の点の細かさ（ゲームの1点＝1）・コードで描く物を描く細かさ（ゲームの1点＝2ドット）・地面の絵の細かさの上限 */
const G3DEF=[-56,-104,56,28];/* 大きさのわからない物の、描くわく（足もとからのゲームの点） */
const G3PATH=new Set(['path','gravel','woodpath','stone','brick']);/* 道（ふちがやわらかい）。ほかの床は、マスのとおりの床 */
const G3FCOL={path:[217,185,138],gravel:[184,173,156],woodpath:[181,138,92],stone:[189,182,170],brick:[194,122,92],floor:[199,154,102],brickfloor:[184,112,90],stonefloor:[170,164,154],herrfloor:[110,64,48],carpet:[200,106,106]};/* 道・床の色（床の絵がまだないマス・絵のページがいっぱいのときだけ） */
/* 道・床の絵：2Dの描き方（drawFloor・wallMarg。上から見たマスの絵）で1マスずつ描き、同じ絵は1つにまとめて、床の絵のページ（G3FA）につめる。
   3Dの地面は、マスごとの絵の番号（fslot）で、このページを読む（terrain.js）。 */
const G3FT=64,G3FN=32;/* 1マスの絵の大きさ（ドット。ゲームの1点＝2ドット）・ページの1行のマスの数（ページは G3FT*G3FN 四方） */
const G3FA={c:null,g:null,tc:null,tg:null,map:new Map(),n:0,pend:new Set()};
function g3FloorNeed(j){return S.ground[j]!==1&&(S.floor[j]&&!((HOME_WALLS.has(S.obj[j])||HOME_DOORS.has(S.obj[j]))&&!ROADF.has(S.floor[j]))||HOME_DOORS.has(S.obj[j])||HOME_WALLS.has(S.obj[j]))}
function g3FloorInit(){const F=G3FA;if(!F.c){F.c=document.createElement('canvas');F.c.width=F.c.height=G3FT*G3FN;F.g=F.c.getContext('2d');F.tc=document.createElement('canvas');F.tc.width=F.tc.height=G3FT;F.tg=F.tc.getContext('2d',{willReadFrequently:true})}}
function g3FloorCell(j){const F=G3FA;g3FloorInit();
  const x=j%W,y=(j/W)|0,g=F.tg,k=G3FT/TS,n0=CHPN;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,G3FT,G3FT);g.save();g.beginPath();g.rect(0,0,G3FT,G3FT);g.clip();g.setTransform(k,0,0,k,-x*TS*k,-y*TS*k);g.imageSmoothingEnabled=false;
  try{if(S.floor[j]&&!((HOME_WALLS.has(S.obj[j])||HOME_DOORS.has(S.obj[j]))&&!ROADF.has(S.floor[j])))drawFloor(g,S.floor[j],x*TS,y*TS,j);if(HOME_DOORS.has(S.obj[j])||HOME_WALLS.has(S.obj[j]))wallMarg(g,j,x*TS,y*TS)}catch(e){}g.restore();
  if(CHPN!==n0)F.pend.add(j);else F.pend.delete(j);/* 絵のページを読みこみ中：とどいたら描きなおす */
  const d=new Uint32Array(g.getImageData(0,0,G3FT,G3FT).data.buffer);let h=2166136261,any=0;for(let i=0;i<d.length;i++){const v=d[i];if(v>>>24)any=1;h=Math.imul(h^v,16777619)}if(!any)return -1;
  const key=h>>>0;let s=F.map.get(key);if(s!=null)return s;if(F.n>=G3FN*G3FN)return -1;s=F.n++;F.map.set(key,s);
  F.g.clearRect((s%G3FN)*G3FT,((s/G3FN)|0)*G3FT,G3FT,G3FT);F.g.drawImage(F.tc,(s%G3FN)*G3FT,((s/G3FN)|0)*G3FT);F.dirty=true;return s}
const G3X={q:[],ras:null,rx:0,ry:0,rh:0,used:false,cur:null,dc:null,dr:null,sync:0,S:null,W:null,sp:[],spv:new WeakMap(),z0:null,dpr0:null};
const C0={};
function g3Ready(){return !!(window.R3D&&R3D.ok)}
/* 3Dのカメラを、いまの cam にあわせる（G3.O のあいだは、本当の拡大で） */
function g3View(){if(!g3Ready())return;const z=G3X.z0!=null?G3X.z0:cam.z,cx=G3X.z0!=null?G3X.cx:camCX(),cy=G3X.z0!=null?G3X.cy:camCY();const key=cx+','+cy+','+z+','+VW+','+VH;if(key===G3X.vk)return;G3X.vk=key;R3D.view(cx/TS,cy/TS,z,VW,VH)}/* かわったときだけ */
/* 足もと A（objFoot・ptFoot）の3Dの点（マス） */
function g3Anc(A,lv){let X,Z,L;if(A.lv!=null){L=A.lv;const w=isoInv(A.px,A.py+L*IQL);X=w.x/TS;Z=w.y/TS}else{X=A.fx/TS;Z=A.fy/TS;L=lv!=null?lv:g3Cave()?g3Lv(Math.floor(X),Math.floor(Z))||0:Math.max(0,hiAt(clamp(Math.floor(Z),0,H-1)*W+clamp(Math.floor(X),0,W-1)))}
  let h=L*R3D.HSTEP;if(g3Lv(Math.floor(X),Math.floor(Z))===L)h=R3D.groundH(X,Z);return[X,h,Z]}
/* 洞窟にいるか（洞窟も3D。iso-cave.js の caveRender） */
function g3Cave(){return typeof caveOn==='function'&&caveOn()&&typeof CV!=='undefined'&&!!CV}
/* せかいのマス (x,z) の段の高さ（地図の外は null）：村は hiAt（0より下はない）、洞窟は cvqH（岩は高く・大穴は低い） */
function g3Lv(x,z){if(g3Cave()){const y=z-CVOY;return cvqIn(x,y)?cvqH(x,y):null}return x>=0&&z>=0&&x<W&&z<H?Math.max(0,hiAt(z*W+x)):null}
/* 段の高さの、いちばん低い所と高い所 */
function g3LvR(){if(g3Cave()){cvqLv(0);return[-CVQAB,(CV.top-(CV.lv0||0))+CVQL]}return[0,HMAX]}
function g3AncS(A,lv){g3View();const a=g3Anc(A,lv);return R3D.project(a[0],a[1],a[2])}
/* クォータービューのゲームの点 (px,py) に見えていた地面の点を、3Dで写した所（上にかさねる物） */
function g3IsoS(px,py){g3View();let w=isoInv(px,py),L=0;const R=g3LvR();for(let lv=R[1];lv>=R[0];lv--){if(!lv&&!g3Cave())break;const q=isoInv(px,py+lv*IQL);if(g3Lv(Math.floor(q.x/TS),Math.floor(q.y/TS))===lv){w=q;L=lv;break}}/* 高い段から（洞窟は、大穴の底まで） */
  return R3D.project(w.x/TS,L*R3D.HSTEP,w.y/TS)}
/* ctx の描く所をうけとめる（はじめに1回） */
function g3Hook(){if(C0.drawImage)return;for(const n of['drawImage','fill','fillRect','stroke','strokeRect','fillText','strokeText','putImageData','clip'])C0[n]=ctx[n];
  ctx.drawImage=function(im){if(!G3X.rec)return C0.drawImage.apply(this,arguments);g3RecImg(this,arguments)};
  for(const n of['fill','fillRect','stroke','strokeRect','fillText','strokeText','putImageData','clip'])ctx[n]=function(){if(!G3X.rec)return C0[n].apply(this,arguments);G3X.ras=1}}
function g3RecImg(c,a){const im=a[0];if(G3X.ras)return;
  const ok=im&&(im._chip===1&&im.ok===1||im instanceof HTMLImageElement&&im.complete&&im.naturalWidth>0&&im.width<=1024&&im.height<=1024||im instanceof HTMLCanvasElement&&im.ok===1&&im.width>0&&im.width<=1024&&im.height<=1024);/* ok=1 のキャンバス：アトラスから切り出した、かわらない絵（アイコンなど）。板にする（毎コマ描く絵にすると、実ったベリーの茂みがぜんぶ毎コマ描きなおしになって重い） */
  if(!ok||c.globalCompositeOperation!=='source-over'||c.filter&&c.filter!=='none'){G3X.ras=1;return}
  let sx=0,sy=0,sw=im.width,sh=im.height,dx,dy,dw,dh;if(a.length>=9){sx=a[1];sy=a[2];sw=a[3];sh=a[4];dx=a[5];dy=a[6];dw=a[7];dh=a[8]}else if(a.length>=5){dx=a[1];dy=a[2];dw=a[3];dh=a[4]}else{dx=a[1];dy=a[2];dw=sw;dh=sh}
  if(!(sw>0&&sh>0))return;const M=c.getTransform(),P=(x,y)=>[M.a*x+M.c*y+M.e,M.b*x+M.d*y+M.f];
  G3X.cq.push({src:im,sx,sy,sw,sh,c:[...P(dx,dy),...P(dx+dw,dy),...P(dx+dw,dy+dh),...P(dx,dy+dh)],al:c.globalAlpha})}
/* 描き方をかえる：k の細かさで、ゲームの点 (ax,ay) を、キャンバスの (ox,oy) に */
function g3Mode(k,ax,ay,ox,oy){if(G3X.z0==null){G3X.z0=cam.z;G3X.dpr0=dpr;G3X.cx=camCX();G3X.cy=camCY()}dpr=1;cam.z=k;G3.O={ax,ay,ox,oy}}
function g3Normal(){if(G3X.z0!=null){cam.z=G3X.z0;dpr=G3X.dpr0;G3X.z0=null}G3.O=null}
/* ---- 1コマのはじめ：カメラ・地形・地面の絵をはじめる ---- */
function g3Begin(){G3.on=g3Ready();if(window.R3D&&R3D.ok)R3D.show(G3.on);if(!G3.on)return false;g3Hook();g3View();g3World();
  G3X.q=[];G3X.cs=cam.x+','+cam.y+','+cam.z;G3X.sp=[];G3X.gq=[];G3X.rq=[];G3X.gph=true;/* gph：地面の絵を描いているあいだ。gq：そのあいだに立てて描こうとした絵（isoStand・atPt）。g3Items で板にする */G3X.used=false;G3X.rx=G3X.ry=G3X.rh=0;if(!G3X.ras_pg)G3X.ras_pg=R3D.raster();
  /* 地面の絵：画面に見える地面の、クォータービューの点の四角 */
  const P=[[0,0],[VW,0],[0,VH],[VW,VH]].map(([a,b])=>R3D.plane(a,b)),I=[];for(const p of P)for(const lv of g3LvR()){const wx=p.x*TS,wy=p.z*TS;I.push([isoX(wx,wy),isoY(wx,wy)-lv*IQL])}
  const xs=I.map(q=>q[0]),ys=I.map(q=>q[1]),x0=Math.min(...xs)-16,x1=Math.max(...xs)+16,y0=Math.min(...ys)-16,y1=Math.max(...ys)+16,cw=ctx.canvas.width,ch=ctx.canvas.height;
  const kd=Math.min(G3DMAX,cw/(x1-x0),ch/(y1-y0));G3X.dr=[x0,y0,cw/kd,ch/kd];
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cw,ch);g3Mode(kd,x0,y0,0,0);return true}
/* ---- 奥行きの順の物を描く（render の D）。地面にはる物は地面の絵に、立てる物は板に、せいれいは3Dに ---- */
function g3Items(D,now,ec){const kd=cam.z;G3X.gph=false;if(G3X.gq.length)D=D.concat(G3X.gq);/* ec：地面にはる、光る絵（洞窟の大穴の底のあかりなど。同じわくで描いたキャンバス） */
  for(const it of D){if(it.t===-1){if(it.crack)it.draw();/* こわすときのひびは、地面にはる絵に（上の面だけ） */continue}/* 高い段のマス（地形は3D） */
    if(it.sp){g3Spirit(it.sp,now);continue}
    if(!it.A&&it.t>0&&it.own>=0)it.A=objFoot(it.own%W,(it.own/W)|0,1,1,it.own);/* 壁・ドア・柵など（自分で描き方をきめる立つ物）は、そのマスに立てる */
    if(!it.A){groundTf(ctx,kd);it.draw();continue}/* 地面にはる物 */
    g3Cap(it,now)}
  g3RasFlush();
  /* 地面の絵をうつして、上にかさねるキャンバスにもどす */
  const c=ctx.canvas;if(!G3X.dc){G3X.dc=document.createElement('canvas')}const dc=G3X.dc;if(dc.width!==c.width||dc.height!==c.height){dc.width=c.width;dc.height=c.height}
  const g=dc.getContext('2d');g.clearRect(0,0,dc.width,dc.height);g.drawImage(c,0,0);g3Normal();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height);R3D.drape(dc,G3X.dr,ec||null);
  /* せいれいの、ふきだし・持ち物・ゲージなど（体は3D） */
  for(const r of G3X.sp)g3SpiritOver(r,now)}
/* 板の足もとの3Dの点（高さ G3X.lz をたす）。it.pull：見る向きに、その長さ（マス）だけ手前へ（画面の同じ所のまま。洞窟の岩の正面のかざりが、岩の中にうまらないように） */
function g3AncIt(it,A){const a=g3Anc(A);if(G3X.lz)a[1]+=G3X.lz/LIFT*R3D.HSTEP;if(it.pull){const D=R3D.ray(a[0],a[1],a[2]);a[0]-=D.x*it.pull;a[1]-=D.y*it.pull;a[2]-=D.z*it.pull}return a}
/* 光る地面の絵：いま地面の絵のキャンバス（ctx）に描いた物を、べつのキャンバスにうつして、ctx を空ける（g3Items の ec にわたす） */
function g3Emit(){const c=ctx.canvas;if(!G3X.ec)G3X.ec=document.createElement('canvas');const e=G3X.ec;if(e.width!==c.width||e.height!==c.height){e.width=c.width;e.height=c.height}
  const g=e.getContext('2d');g.clearRect(0,0,e.width,e.height);g.drawImage(c,0,0);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height);ctx.restore();return e}
/* 立てる物を板にする */
function g3Cap(it,now){const A=it.A;
  /* 1回め：チップの絵だけか、しらべながらおぼえる（ここでは描かない） */
  G3X.cq=[];G3X.ras=0;G3X.lz=0;G3X.nolift=true;g3Mode(G3K,A.px,A.py,0,0);G3X.rec=true;
  try{standTf(ctx,G3K,A.fx,A.fy,A.px,A.py);it.draw()}catch(e){G3X.ras=1}finally{G3X.rec=false}
  const anc=g3AncIt(it,A);
  if(!G3X.ras){const F=g3Faces(it,A,G3X.cq)||(it.box&&it.box.faces&&it.box.faces.length?it.box.faces:null);/* 屋根の列：面は、わく（box.faces）から */const FQ=it.box&&it.box.fq;G3X.cq.forEach((q,i)=>{q.a=anc;q.own=it.own;q.ly=Math.min(i,2);if(FQ)q.faces=FQ[Math.min(i,FQ.length-1)];else if(F)q.faces=F;G3X.q.push(q)});G3X.nolift=false;g3Back();return}
  /* 2回め：コードで描く所がある物は、その物ぜんぶを、毎コマ描く絵のページへ。ここでは場所だけとっておき、描くのは g3RasFlush（ぜんぶの大きさがわかってから、つめる） */
  const R=g3Box(it,A);if(R[2]>R[0]&&R[3]>R[1]){const q={raster:{x:0,y:0},sx:0,sy:0,sw:0,sh:0,c:[R[0],R[1],R[2],R[1],R[2],R[3],R[0],R[3]],a:anc,al:1,own:it.own,faces:it.box&&it.box.faces&&it.box.faces.length?it.box.faces:null};G3X.q.push(q);G3X.rq.push({it,A,R,q})}
  G3X.nolift=false;g3Back()}
/* ---- しらべるのタップ：指の下にある物の板のうち、いちばん手前の物のマス（なければ -1）。板の絵のすきとおった所は、あたらない。つながる物（壁など faces）は、地面のマスでえらぶ ---- */
function g3PickObj(sx,sy){if(!G3.on||!G3X.q||G3X.cs!==cam.x+','+cam.y+','+cam.z)return -1;/* 板の一覧は、さいごに描いたコマの物。カメラがそのあと動いていたら、使わない */let best=-1,bz=Infinity;const k=G3X.pk||(G3X.pk=document.createElement('canvas'));if(k.width!==1){k.width=k.height=1}const g=k.getContext('2d',{willReadFrequently:true});
  for(const q of G3X.q){if(!(q.own>=0)||q.faces||!q.a)continue;const P=R3D.project(q.a[0],q.a[1],q.a[2]);if(!(P.s>0)||P.z>=bz)continue;const C=q.c,x0=P.x+C[0]*P.s,y0=P.y+C[1]*P.s,x1=P.x+C[4]*P.s,y1=P.y+C[5]*P.s;
    if(!(x1>x0&&y1>y0)||sx<x0||sx>=x1||sy<y0||sy>=y1)continue;const src=q.raster?G3X.ras_pg.c:q.src,ox=q.raster?q.raster.x:0,oy=q.raster?q.raster.y:0;if(!src)continue;
    try{g.clearRect(0,0,1,1);g.drawImage(src,ox+q.sx+Math.floor((sx-x0)/(x1-x0)*q.sw),oy+q.sy+Math.floor((sy-y0)/(y1-y0)*q.sh),1,1,0,0,1,1);if(g.getImageData(0,0,1,1).data[3]<40)continue}catch(e){continue}
    best=q.own;bz=P.z}
  return best}
/* 毎コマ描く絵のページに、ためた物（G3X.rq）を描く。ページは小さく、入らない物は出なくなるので：高さの順にならべてつめる（たなのむだをへらす）。
   ぜんぶの広さがページの7わりをこえるときは、そのコマだけ、ぜんぶを同じ割合であらく描く（消える物を出さない）。描くのは、地面の絵を描いているキャンバスのすみをかりる */
function g3RasFlush(){const L=G3X.rq;if(!L.length)return;const RS=G3X.ras_pg,RW=RS.c.width,RH=RS.c.height,c=ctx.canvas,rg=RS.g;let sum=0;for(const e of L)sum+=(e.R[2]-e.R[0])*(e.R[3]-e.R[1]);
  if(G3X.used){G3X.rx=0;G3X.ry+=G3X.rh+1;G3X.rh=0}/* 同じコマの2回め（夜の窓の光）：前につめた物をのこして、その下からつめる */let kr=G3RK;const cap=RW*Math.max(0,RH-G3X.ry)*.7;if(sum*kr*kr>cap)kr=Math.sqrt(cap/sum);
  for(const e of L){e.w=Math.max(1,Math.ceil((e.R[2]-e.R[0])*kr));e.h=Math.max(1,Math.ceil((e.R[3]-e.R[1])*kr))}L.sort((p,q)=>q.h-p.h);
  if(!G3X.used)rg.clearRect(0,0,RW,RH);G3X.used=true;if(!G3X.kc)G3X.kc=document.createElement('canvas');const kc=G3X.kc;let drop=false;
  for(const e of L){const{it,A,R,q,w,h}=e;if(w>c.width||h>c.height||w>RW){q.drop=drop=true;continue}if(G3X.rx+w>RW){G3X.rx=0;G3X.ry+=G3X.rh+1;G3X.rh=0}if(G3X.ry+h>RH){q.drop=drop=true;continue}
    if(kc.width<w||kc.height<h){kc.width=Math.max(kc.width,w);kc.height=Math.max(kc.height,h)}
    const kg=kc.getContext('2d');kg.clearRect(0,0,w,h);kg.drawImage(c,0,0,w,h,0,0,w,h);/* 地面の絵の、かりる所をとっておく */
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.beginPath();ctx.rect(0,0,w,h);C0.clip.call(ctx);
    G3X.nolift=true;g3Mode(kr,A.px+R[0],A.py+R[1],0,0);G3X.lz=0;try{standTf(ctx,kr,A.fx,A.fy,A.px,A.py);it.draw()}catch(er){if(typeof lgErr==='function')lgErr('g3ras',er)}
    ctx.restore();ctx.save();ctx.setTransform(1,0,0,1,0,0);rg.drawImage(c,0,0,w,h,G3X.rx,G3X.ry,w,h);ctx.clearRect(0,0,w,h);C0.drawImage.call(ctx,kc,0,0,w,h,0,0,w,h);ctx.restore();
    q.a=g3AncIt(it,A);q.raster.x=G3X.rx;q.raster.y=G3X.ry;q.sw=w;q.sh=h;G3X.rx+=w+1;G3X.rh=Math.max(G3X.rh,h)}
  G3X.nolift=false;g3Back();if(drop)G3X.q=G3X.q.filter(q=>!q.drop);G3X.rq=[]}
/* 家の壁・ドア・塀・柵・生垣（つながる物）：カメラを向いた板でなく、ほんとうの壁の形（マスのまん中を通る、あつさ G3WT の「うで」。iso_conn.py の WT・WH・LH と同じ）の、上・南・東の面に、
   クォータービューの絵をはる（面の点→絵の点は、絵を写したときと同じ式）。板のままだと、3Dのカメラとクォータービューでマスのならび方がちがい、マスごとの壁がつながらない。
   かえす物：面のならび。面は4つの点 [x,y,z（3D・マス）, 絵の点x,y（足もと A.px・A.py から）] */
const G3WT=.3,G3WH=2,G3LH=.2,G3TG={w:.42,f:.2,g:.86},G3TC={},G3HR={},G3OVW=.05,G3OVH=.035;/* G3OVW：塀・柵・生垣の、となりへつづくはし（東・南）を、となりのマスへのばす長さ。絵は面より1ドットほど東・南にはみ出して描いてあり、その分、西・北のはしがすけるので、となりの絵でかぶせる。G3OVH：家の壁は、ぎゃく（絵の東・南のはしの1ドットが明るいふちの線。2Dでは、あとに描く東・南のマスの絵がその上にかさなって消える）なので、南北にのびる壁だけ、南のはしをその分ちぢめて、南のマスの面を北へのばす（東西にのびる壁は、のばさなくても筋が出ない。のばすと出る） *//* G3HR：物ごとの、まっすぐな所の高さ（見つけたらおぼえる） */
/* 塀・柵・生垣のあつさ（マス）：よこにつながった絵のはば（(1+あつさ)×32点）から。少し太めにとる（細いと、絵のはしが面から出て切れる） */
function g3Thick(o,g,door,wide){const k=o+(door?'h':'3');if(G3TC[k]!=null)return G3TC[k];const ch=window.CHIPS&&CHIPS['iso:'+o+':'+(door?'h':'3')];return G3TC[k]=ch?clamp(ch.w/(ch.g===64?2:1)/32-(wide?2:1),.1,.9)+.03:G3TG[g]}
function g3Faces(it,A,Q){const i=it.own;if(!(i>=0)||typeof iqGrp!=='function')return null;const o=typeAt(i),g=iqGrp(o);if(!g||!Q.length)return null;
  const x=i%W,z=(i/W)|0,lv=Math.max(0,hiAt(i)),door=HOME_DOORS.has(o)||GATE_IDS.has(o),wide=door&&S.obj[i+1]==='part'&&S.ref[i+1]===i,m=door?(iqDoorHz(i,o,g)?3:12):iqMask(i,g),y0=lv*R3D.HSTEP,R=[];let t,hl,hp;
  if(door&&g!=='h'){/* 塀・柵の門ととびら：柱・アーチ・開いたとびらなど形がいろいろで、箱に合わない（絵が切れて、ばらばらになる）。柵の線の手前の面（南か東）にそって立てた1まいの面に、絵をまるごとはる */
    t=g3Thick(o,g,door,wide);const h=t/2,hz=m===3,P=hz?z+.5+h:x+.5+h,ux=isoX(TS,0);let L=1e9,T=1e9,Rr=-1e9,B=-1e9;for(const q of Q){L=Math.min(L,q.c[0]);T=Math.min(T,q.c[1]);Rr=Math.max(Rr,q.c[4]);B=Math.max(B,q.c[5])}
    const C=(ox,oy)=>{const X=hz?P+(ox+A.px)/ux:P,Z=hz?P:P-(ox+A.px)/ux;return[X,(isoY(X*TS,Z*TS)-A.py-oy)/IQL*R3D.HSTEP,Z,ox,oy]};
    return[[C(L,T),C(Rr,T),C(Rr,B),C(L,B)]]}
  if(g==='h'){t=G3WT;hp=hl=iqFront(i)?G3LH:G3WH}
  else{t=g3Thick(o,g,door,wide);let top=1e9;for(const q of Q)top=Math.min(top,q.c[1]);
    /* 高さ：絵のいちばん上から。絵でいちばん上に見えるのは、上の面の北西のかど（マスの中の x+z がいちばん小さい所）。まっすぐな所（うでだけ）は、うでのはしのかど。はし・かど・とびらは、まん中の柱が高いので、柱のかど */
    const hOf=s=>Math.max(.1,(isoY(x*TS,z*TS)+s*IQH/2-lv*IQL-(A.py+top))/IQL),st=!door&&(m===3||m===12);
    hp=hOf(st?.5-t/2:1-t);if(st)G3HR[o]=hp;else{const n=door?typeAt(i+(m===3?-1:-W)):o;hl=Math.min(hp,G3HR[n]||G3HR[door?typeAt(i+(m===3?1:W)):o]||hp)}}
  if(hl==null)hl=hp;const G3OV=g==='h'?-G3OVH:G3OVW,G3OH=g==='h'?G3OVH:0,G3OX=g==='h'?0:G3OVW,h=t/2,y1=y0+hl*R3D.HSTEP,y2=y0+hp*R3D.HSTEP;
  if(m&3||!(m&12))R.push([m&1?0:.5-h,.5-h,wide?2+G3OX:m&2?1+G3OX:.5+h,.5+h,1,!(m&2),y1]);if(m&12)R.push([.5-h,m&4?-G3OH:.5-h,.5+h,m&8?1+G3OV:.5+h,!(m&8),1,y1]);/* 5・6つめ：南・東の面を作るか（となりへつづくはしの面は、壁の中なので作らない。作ると、ふちが筋になって見える） */
  if(hp>hl+.01)R.push(wide?[1-h,.5-h,1+h,.5+h,1,1,y2]:[.5-h,.5-h,.5+h,.5+h,1,1,y2]);/* まん中の高い柱（はし・かど・とびら） */
  const V=(X,Y,Z)=>[X,Y,Z,isoX(X*TS,Z*TS)-A.px,isoY(X*TS,Z*TS)-Y/R3D.HSTEP*IQL-A.py],F=[];
  for(const r of R){const a=x+r[0],b=z+r[1],c=x+r[2],d=z+r[3],y=r[6];
    F.push([V(a,y,b),V(c,y,b),V(c,y,d),V(a,y,d)]);if(r[4])F.push([V(a,y,d),V(c,y,d),V(c,y0,d),V(a,y0,d)]);if(r[5])F.push([V(c,y,d),V(c,y,b),V(c,y0,b),V(c,y0,d)])}
  return F}
function g3Back(){const r=G3X.dr;g3Mode(Math.min(G3DMAX,ctx.canvas.width/r[2]),r[0],r[1],0,0)}
/* 物の描くわく（足もとからのゲームの点） */
function g3Box(it,A){let b=it.box;if(b&&b.iso)return b;/* 足もとからのクォータービューの点で、じかにきめたわく（屋根の列） */if(!b&&it.own>=0){const o=S.obj[anc(it.own)];if(o&&BL[o])try{b=objBox(o,anc(it.own))}catch(e){b=null}}
  if(!b)return G3DEF;const m=8;return[(b[0]-A.fx)*IQSX-m,(b[1]-A.fy)*IQSY-m-24,(b[2]-A.fx)*IQSX+m,(b[3]-A.fy)*IQSY+m]}
/* ---- せいれい（3D） ---- */
const G3ELS=new Set(['earth','water','fire','wind','wood']);
function g3Spirit(r,now){if(r.hidden&&!(typeof peekH==='function'&&peekH(r)))return;const v=G3X.spv.get(r)||{x:r.x,y:r.y,yaw:Math.PI/4,ph:0,d:0};G3X.spv.set(r,v);
  const dx=r.x-v.x,dy=r.y-v.y,dd=Math.hypot(dx,dy),walking=dd>.002;if(walking)v.yaw=Math.atan2(dx,dy);else{const fc=v.fc,sv=SPV.get(r),back=fc?fc.back:sv&&sv.back,turn=fc?fc.turn:(sv&&sv.turn)||0,sg=fc?fc.f:r.face,face=fc&&fc.bedR!=null?fc.bedR*Math.PI/2/* ベッド：あおむけ。頭はまくらのほう＝顔の向きの反対（頭 北・西・南・東 → 顔 南・東・北・西） */:back?Math.PI*1.25:Math.PI/4+(sg<0?.5:-.5)*turn;let da=face-v.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));v.yaw+=da*.15}/* 止まっているときの向き：前のコマに drawSpirit がわたした向き（g3Pose） */
  v.x=r.x;v.y=r.y;const z=r.cvA?0:uLift(r),gy=R3D.groundH(r.x,r.y),y=z>0?Math.max(gy,z/LIFT*R3D.HSTEP):gy;
  const e={el:G3ELS.has(r.elem)?r.elem:'earth',x:r.x,y,z:r.y,gy,yaw:v.yaw,mo:'stand',ph:(now/2000)%1,v,r};/* 動き（mo・ph）は g3SpiritOver の drawSpirit が g3Pose で書く。よばれないときは立ち姿 */
  G3X.sp.push(r);Object.defineProperty(r,'_g3',{value:{x:r.x,y,z:r.y,gy,e},enumerable:false,writable:true,configurable:true});/* セーブに入れない（e.r が自分をさすので、入るとセーブが作れない） */G3X.spl=G3X.spl||[];G3X.spl.push(e)}
/* drawSpirit（G3.sp のとき）から：2Dと同じ動きの名前（spMotion）と動きの中の場所（spmPh）、向きを、3Dの姿勢にわたす。首だけ先に向ける歩き（walk_h…）は、3Dでは体をまわすので、ふつうの動き */
function g3Pose(el,f,o,x,y){const e=G3X.cur;if(!e)return;const nm=spMotion(o,o.anim||'').replace(/_h[pn]\d+$/,''),m=typeof SPM!=='undefined'&&SPM[nm];e.mo=nm;e.ph=m?spmPh(m,nm,o,o.t||0):0;g3Face(e,o);g3Fx(e,nm,o);e.ox=x==null?0:x-e.x*TS;e.oy=x==null?0:y-9-e.z*TS;/* 2Dの置き場所（ベッド・いす・ベンチ・遊具・作業台などで、足もとの点からずれる分。ゲームの点） */e.v.fc={back:!!o.back,turn:o.turn||0,f,bedR:o.bed?o.bedR:null};e.bed=!!o.bed}
/* 道具の先の水・水浴びのしぶき・つりの糸とうきと波（js/3d/fx.js）：どの動きで、どこへ出すか（2Dの spmDraw と同じ。つりの水は、見る水のマス） */
function g3Fx(e,nm,o){e.an=/^(water|tend|bathe|fish)/.test(nm);e.fx=null;
  if(nm==='water'||nm==='tend')e.fx={k:'water',t:o.t||0};else if(nm==='bathe')e.fx={k:'bathe',ph:e.ph};
  else if(e.an&&o.fishTo&&e.r&&e.r.act){const w=fishW(e.r.act.stand);if(w>=0){const tx=w%W+.5,tz=((w/W)|0)+.55;e.fx={k:'fish',t:o.t||0,B:o.fishB,tx,tz,ty:-.16/* 水面（js/3d/terrain.js の水の面の高さ） */}}}}
/* 表情（目の層）：2Dの drawSpirit（spmDraw）と同じ式。眠る・まばたき・気持ち → 目の絵の名前。まつげ・ほっぺは、せいれいごとの印（vr） */
function g3Face(e,o){const md=o.sleep||o.floorSleep?'':o.mood==='cry'?'teary':o.mood||'',vr=o.vr;
  e.fm=o.sleep||o.floorSleep||o.blink&&!md?'shut':md==='smile'||md==='joy'||md==='eat'?'hap':['teary','tear','shock','strain','sad','brave','tired','hungry'].includes(md)?md:'n';
  e.lash=!!(vr&&vr.lash&&e.fm!=='strain');e.cheek=!!(vr&&vr.cheek)}
function g3SpiritOver(r,now){const p=r._g3;if(!p)return;const P=R3D.project(p.x,p.y,p.z),kk=dpr*P.s,fx=r.x*TS,fy=r.y*TS;
  ctx.setTransform(kk*IQSX,0,0,kk*IQSY,dpr*P.x-kk*IQSX*fx,dpr*P.y-kk*IQSY*fy);G3X.nolift=true;G3.sp=true;G3X.cur=p.e;try{if(r.cvA)cvDrawActor(r.cvA,now);else drawRes(r,now)}/* cvA：洞窟のパーティ（g3CvSp） */catch(e){frameErr&&frameErr('g3sp',e)}finally{G3.sp=false;G3X.nolift=false;G3X.cur=null}}
/* ---- 夜（render の夜の暗さの所でよぶ）：上から見た「あかりの地図」 ----
   G3LM.c：のこる暗さ（a。はじめ1、2Dの DMK と同じ描き方で、あかりの所をけずる）・G3LM.wc：火のあたたかい光（lighter）。せかいの点で描くので、groundTf は G3.LM の上から見た形になる（iso.js）。
   3Dの地面・物の板・せいれい・水は、この地図を自分の場所で読む（js/3d/mats.js の tnDark）。#cv の上の物には、地図を画面へ写して同じ暗さ（ふきだしの前なので、2Dと同じ物が暗くなる）。 */
const G3LMN=512,G3LMM=6,G3LMG=6;/* 地図の大きさ（ドット）・画面のまわりに足すマス・#cv へ写すときの分け方（たて・よこ） */
const G3LM={c:null,g:null,wc:null,wg:null,tc:null,tg:null,r:null};
function g3Night(dk,dkc,now,x0,y0,x1,y1){const L=G3LM,N=G3LMN;if(!L.c){for(const k of['c','wc','tc']){L[k]=document.createElement('canvas');L[k].width=L[k].height=N}L.g=L.c.getContext('2d');L.wg=L.wc.getContext('2d');L.tg=L.tc.getContext('2d')}
  const V=isoView(),X0=Math.floor(V.x0)-G3LMM,Z0=Math.floor(V.y0)-G3LMM,SZ=Math.max(V.x1-V.x0,V.y1-V.y0)+G3LMM*2,s=N/(SZ*TS);L.r=[X0,Z0,SZ,SZ];
  G3.LM={cs:[L.g,L.wg],s,ox:-X0*TS*s,oy:-Z0*TS*s};const k=dpr*cam.z;
  try{const g=L.g;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,N,N);g.fillStyle='#fff';g.fillRect(0,0,N,N);
    const litH=nightCut(g,k,x0,y0,x1,y1,now,false);/* 月明かりの帯（画面の絵）は、まだ3Dにしていない */
    const w=L.wg;w.setTransform(1,0,0,1,0,0);w.globalAlpha=1;w.globalCompositeOperation='source-over';w.clearRect(0,0,N,N);w.globalCompositeOperation='lighter';w.globalAlpha=.18;nightWarm(w,k,x0,y0,x1,y1,now);w.globalAlpha=1;w.globalCompositeOperation='source-over';
    G3.LM=null;g3WinLit(litH)}finally{G3.LM=null}
  G3X.night={dk,dkc,lmr:L.r};g3NightOver(dk,dkc)}
/* #cv の上の物にも同じ暗さ：暗さの色の地図を作り、地面（高さ0）の上の点で画面へ写す（遠近があるので、G3LMG×G3LMG に分けて、ひとつずつ3つの点からの形で） */
function g3NightOver(dk,dkc){const L=G3LM,N=G3LMN,[X0,Z0,SZ]=L.r;
  const t=L.tg;t.setTransform(1,0,0,1,0,0);t.globalCompositeOperation='copy';t.drawImage(L.c,0,0);t.globalCompositeOperation='source-in';t.fillStyle='rgb('+dkc.join(',')+')';t.fillRect(0,0,N,N);t.globalCompositeOperation='source-over';
  const c=ctx,n=G3LMG,d=N/n,P=(i,j)=>R3D.project(X0+SZ*i/n,0,Z0+SZ*j/n);c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=dk;c.imageSmoothingEnabled=true;
  const Q=[];for(let j=0;j<=n;j++){Q.push([]);for(let i=0;i<=n;i++)Q[j].push(P(i,j))}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=Q[j][i],b=Q[j][i+1],e=Q[j+1][i];c.setTransform((b.x-a.x)/d*dpr,(b.y-a.y)/d*dpr,(e.x-a.x)/d*dpr,(e.y-a.y)/d*dpr,(a.x-i*(b.x-a.x)-j*(e.x-a.x))*dpr,(a.y-i*(b.y-a.y)-j*(e.y-a.y))*dpr);c.drawImage(L.tc,i*d,j*d,d+.5,d+.5,i*d,j*d,d+.5,d+.5)}
  c.restore()}
/* 夜の窓のあかり：光った窓の絵を、その壁のマスに立てた板にして、暗さをうけない（iso-conn.js の iqWinList） */
function g3WinLit(litH){const L=iqWinList(litH,false);if(!L.length)return;const n0=G3X.q.length;
  for(const w of L){const it={t:1,own:w.q,A:objFoot(w.q%W,(w.q/W)|0,1,1,w.q),draw:()=>{ctx.globalAlpha=w.a;try{iqChip(ctx,w.key,w.q,w.lv)}finally{ctx.globalAlpha=1}}};g3Cap(it,0)}
  g3RasFlush();g3Normal();for(let i=n0;i<G3X.q.length;i++){G3X.q[i].lit=1;G3X.q[i].ly=3}}/* 窓の絵より手前 */
/* ---- 1コマのおわり：3Dを描く ---- */
function g3Big(now){return now<HDBIG?Math.min(1,(HDBIG-now)/600):0}/* 見せ場のにじみ（hd2d.js の hdPost と同じ） */
function g3Wx(){/* 天気（HD-2D のとき）：2Dと同じ色（hd2d.js の hdWx）を、こさぶん白からまぜて、3Dの光にかける */if(!HD2D)return null;const w=hdWx();if(!w)return null;
  const k=typeof stormNow==='function'&&stormNow()?'storm':typeof snowNow==='function'&&snowNow()?'snow':'rain';return {k,mul:w[0].split(',').map(c=>255-(255-c)*w[1])}}
/* 2Dの置き場所のずれ（e.ox・e.oy：ゲームの点。右・下が＋）を、3Dの場所にする：画面で、足もとからそれだけずれた点（見る向きに立てた面の上）。よこは カメラのよこ、たては 上。 */
function g3Off(e){if(e.ox||e.oy){const P0=R3D.project(e.x,e.y,e.z),Rv=R3D.camRight(),P1=R3D.project(e.x+Rv.x,e.y,e.z+Rv.z),P2=R3D.project(e.x,e.y+1,e.z),dx=P1.x-P0.x,dy=P2.y-P0.y,sx=e.ox*IQSX*P0.s,sy=e.oy*IQSY*P0.s;
    if(Math.abs(dx)>1e-3){const k=sx/dx;e.x+=Rv.x*k;e.z+=Rv.z*k}if(Math.abs(dy)>1e-3)e.y+=sy/dy}
  if(e.bed){const D=R3D.ray(e.x,e.y,e.z),a=R3D.project(e.x,e.y,e.z);e.x-=D.x*1.5;e.y-=D.y*1.5;e.z-=D.z*1.5;e.k=a.s/R3D.project(e.x,e.y,e.z).s}/* ベッド：ベッドの絵（立てた板）より手前へ、画面の同じ点のまま（見る向きにそって）出し、遠近で大きくならないよう、同じ大きさに見えるまでちぢめる */}
/* オーロラの夜（3Dだけ。持ち主がえらんだ「めずらしい夜」）：冬の、雨・雪でない夜のうち、G3AURDAY のわりあいの日。夜は夕方20時から朝6時までで、その夜の日できめる（月と同じ） */
function g3Aur(){if(!S||S.rain)return 0;const h=hour(),d=h>=20?dayNo():h<6?dayNo()-1:0;if(d<1||seasonOf(d)!==3)return 0;return ((Math.imul(d,2654435761)>>>0)%1000)/1000<G3AURDAY?1:0}
const G3AURDAY=.25;
function g3Rain(){return S&&S.rain&&!snowNow()?(typeof stormNow==='function'&&stormNow()?'storm':'rain'):null}/* 雨の輪（雪の日はなし） */
function g3End(now){if(!G3.on)return;g3Normal();if(g3Cave()){const n=G3X.night,T=cvTheme(),vd=cvRGB(T.void);R3D.light({cave:true,hd:HD2D,glow:HDGLOW,big:0,wx:null,sun:G3CVL.sun,amb:G3CVL.amb,sky:vd.concat(vd),el:G3CVL.el,dk:n?n.dk:0,dkc:n?n.dkc:[0,0,0],lm:n?G3LM.c:null,lw:n?G3LM.wc:null,lmr:n?n.lmr:null});G3X.night=null}/* 洞窟：日の光でなく、洞窟の光（G3CVL）。空は、その階のやみの色 */
  else{const v=dcNow(),n=G3X.night;R3D.light({aur:n?g3Aur():0,rain:g3Rain(),hd:HD2D,glow:HDGLOW,big:g3Big(now),wx:g3Wx(),sun:v.sun,amb:v.amb,sky:v.sky,el:v.el,dk:n?n.dk:0,dkc:n?n.dkc:[0,0,0],lm:n?G3LM.c:null,lw:n?G3LM.wc:null,lmr:n?n.lmr:null});G3X.night=null}/* 時間の色と夜（js/3d/r3d.js の light） */G3X.spl&&G3X.spl.forEach(g3Off);R3D.spirits(G3X.spl||[]);G3X.spl=[];R3D.sprites(G3X.q,G3X.used);if(navigator.webdriver&&!window.G3DRAW)return;/* 自動のテスト（GPUなしで1まい約1.2秒）では、3Dの絵は描かない。写真をとるときは window.G3DRAW=true */R3D.render(now)}
/* ---- 地形のもと（マップがかわったら、かわった所だけ3Dで作りなおす） ---- */
function g3World(){if(g3Cave()){g3CaveWorld();return}const first=G3X.S!==S;if(!first&&++G3X.sync%15)return;
  const n=W*H,hi=new Int8Array(n),kind=new Uint8Array(n),flat=new Uint8Array(n),fcol=new Uint8Array(n*3),fsig=new Int32Array(n),K=R3D.K,RM=typeof riftM==='function'?riftM():null,SM=typeof skyM==='function'?skyM():null,sky=new Uint8Array(n);/* sky：雲の海のマス（風）。3Dの水は、ここだけ雲の色（池・川は、ほかのステージと同じ水） */
  for(let j=0;j<n;j++){hi[j]=S.hi?S.hi[j]|0:0;const g=S.ground[j],f=S.floor&&S.floor[j];
    kind[j]=g===1&&!(RM&&RM[j]===1)?K.WATER:g===2?K.FORD:f&&G3PATH.has(f)?K.PATH:f&&BL[f]&&BL[f].floor?K.FLOOR:REV.has(j)?K.GRASS:K.BARE;
    if(SM&&SM[j]===1)sky[j]=1;if(f&&G3FCOL[f]){const c=G3FCOL[f];fcol[j*3]=c[0];fcol[j*3+1]=c[1];fcol[j*3+2]=c[2]}
    flat[j]=S.obj[j]?1:0;if(g3FloorNeed(j))fsig[j]=(G3FS[f]||1)*64+(HOME_DOORS.has(S.obj[j])?2:HOME_WALLS.has(S.obj[j])?1:0)+(hi[j]+8)*4096+S.ground[j]*262144}/* 床の絵がかわるもと（となりがかわると、このマスの道のつなぎもかわる） */
  if(first||!G3X.W){G3X.S=S;g3FloorInit();G3FA.map.clear();G3FA.n=0;G3FA.pend.clear();const fslot=new Int16Array(n).fill(-1);for(let j=0;j<n;j++)if(fsig[j])fslot[j]=g3FloorCell(j);
    G3X.W={W,H,hi,kind,sky,flat,fcol,fsig,fslot,fart:G3FA.c,stage:WD};G3FA.dirty=false;R3D.setWorld(G3X.W);return}
  const o=G3X.W;let x0=W,y0=H,x1=-1,y1=-1;const box=j=>{const x=j%W,y=(j/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y};
  const fs=[];for(let j=0;j<n;j++){if(o.fsig[j]!==fsig[j])fs.push(j);if(o.hi[j]!==hi[j]||o.kind[j]!==kind[j]||o.sky[j]!==sky[j]||o.flat[j]!==flat[j]||o.fcol[j*3]!==fcol[j*3]||o.fsig[j]!==fsig[j])box(j)}
  if(fs.length||G3FA.pend.size&&!(G3X.sync%60)){const R=new Set(G3FA.pend);for(const j of fs){const x=j%W,y=(j/W)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const q=j+dy*W+dx;if(x+dx>=0&&x+dx<W&&y+dy>=0&&y+dy<H)R.add(q)}}/* となりの道のつなぎも */
    o.fsig.set(fsig);for(const j of R){const s=fsig[j]?g3FloorCell(j):-1;if(s!==o.fslot[j]){o.fslot[j]=s;box(j)}}}
  if(x1<0)return;o.hi.set(hi);o.kind.set(kind);o.sky.set(sky);o.flat.set(flat);o.fcol.set(fcol);R3D.dirty(x0,y0,x1,y1,G3FA.dirty);G3FA.dirty=false}
const G3FS={};BLOCKS.forEach((b,i)=>{G3FS[b]=i+1});/* 床のしゅるいの番号 */
/* ---- 洞窟（iso-cave.js の caveRender）：洞窟の地図から3Dの地形を作る ----
   地図は 56 四方（CVW。44行（CVH）より南は、いちばん南の行と同じ高さ）で、地図の0行めは、せかいの z＝CVOY（R3D の地形の oz）。
   高さは cvqH（岩は床より CVQL 高い・大穴は CVQAB 低い）。地面の色は、その階のテーマ：床＝あれ地（floor）・こけの床＝草（mossc）・岩の上（ROCK）・かべ＝がけ（rock）。水は道（くぼむ）で、水の色。
   見ていないマスは、まっくら（seen）。大穴は、下へ行くほど暗い（deep）。 */
const G3CVL={sun:[255,246,232],amb:[176,184,208],el:62},G3CVGLOW=.45;/* 洞窟の光：日なた・かげの色（0〜255）・光の高さ（度）。G3CVGLOW：光る物の色の光のこさ（2Dの光の絵のこさに、かける。3Dでは、地面も物もうけて、明るくなりすぎる） */
function g3CaveCol(T){const R=T.rock,F=T.floor,M=T.mossc||R;return{grassA:M[4],grassB:M[3],grassC:M[5],dry:F[3],path:F[4],pathB:F[2],cliff:R[2],water:T.water[2],foam:T.water[0]}}
function g3CaveWorld(){const C=CV,first=G3X.cvC!==C;if(!first&&++G3X.sync%15)return;
  const N=CVW,n=N*N,K=R3D.K,T=cvTheme(),hi=new Int8Array(n),kind=new Uint8Array(n),flat=new Uint8Array(n),fcol=new Uint8Array(n*3),seen=new Uint8Array(n),fsig=new Int32Array(n),
    rk=cvRGB(T.rock[3]),hw=T.hwall?cvRGB(T.hwall[3]):rk,wc=cvRGB(T.water[3]),col=(i,c)=>{fcol[i*3]=c[0];fcol[i*3+1]=c[1];fcol[i*3+2]=c[2]};
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){const i=z*N+x,y=Math.min(z,CVH-1),j=cvJ(x,y);hi[i]=Math.max(-8,Math.min(30,cvqH(x,y)));if(z>=CVH){kind[i]=K.ROCK;col(i,rk);continue}
    seen[i]=C.seen[j]?1:0;flat[i]=C.ob.has(j)||C.br[j]||C.sb&&C.sb[j]?1:0;
    if(cvqRock(j)){kind[i]=K.ROCK;col(i,C.hw[j]?hw:rk)}else if(C.wt[j]){kind[i]=K.PATH;col(i,wc)}else kind[i]=!C.ab[j]&&!C.br[j]&&cvMossAt(x,y)?K.GRASS:K.BARE}
  const key='cv'+C.F.theme;
  if(first||!G3X.W||G3X.W.key!==key){G3X.cvC=C;G3X.S=null;/* 村へもどったら、村の地形を作りなおす */G3X.W={W:N,H:N,hi,kind,sky:new Uint8Array(n),flat,fcol,fsig,fslot:new Int16Array(n).fill(-1),stage:'cave',key,oz:CVOY,col:g3CaveCol(T),outH:1,seen,deep:1,noWater:1};R3D.setWorld(G3X.W);return}
  const o=G3X.W;let x0=N,y0=N,x1=-1,y1=-1;for(let i=0;i<n;i++)if(o.hi[i]!==hi[i]||o.kind[i]!==kind[i]||o.flat[i]!==flat[i]||o.seen[i]!==seen[i]||o.fcol[i*3]!==fcol[i*3]){const x=i%N,y=(i/N)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return;o.hi.set(hi);o.kind.set(kind);o.flat.set(flat);o.seen.set(seen);o.fcol.set(fcol);R3D.dirty(x0,y0,x1,y1,false)}
/* 洞窟のパーティ（cave.js の C.party の a）を、3Dのせいれいにする：a ごとに、かわらない「代わり」（g3Spirit が向き・歩きをおぼえる）。体の動きは cvDrawActor の drawSpirit（g3Pose） */
const G3CVSP=new WeakMap();
function g3CvSp(a){let r=G3CVSP.get(a);if(!r){r={cvA:a};G3CVSP.set(a,r)}r.x=a.x;r.y=a.y;r.elem=a.r.elem;r.face=a.face<0?-1:1;return r}
/* 洞窟の暗さ（村の夜の g3Night と同じ「あかりの地図」）。cut(x,y,R)：せかいのマス (x,y) のまわり R マスを明るく（2Dの caveRender の cut と同じ形）。glow(x,y,R,色,こさ)：色のついた光を足す（光る水晶・きのこ）。L(cut, g, glow)：明かりを描く */
function g3CaveNight(dk,dkc,L){const M=G3LM,N=G3LMN;if(!M.c){for(const k of['c','wc','tc']){M[k]=document.createElement('canvas');M[k].width=M[k].height=N}M.g=M.c.getContext('2d');M.wg=M.wc.getContext('2d');M.tg=M.tc.getContext('2d')}
  const V=isoView(),X0=Math.floor(V.x0)-G3LMM,Z0=Math.floor(V.y0)-G3LMM,SZ=Math.max(V.x1-V.x0,V.y1-V.y0)+G3LMM*2,s=N/(SZ*TS);M.r=[X0,Z0,SZ,SZ];
  const g=M.g;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,N,N);g.fillStyle='#fff';g.fillRect(0,0,N,N);
  const w=M.wg;w.setTransform(1,0,0,1,0,0);w.globalCompositeOperation='source-over';w.globalAlpha=1;w.clearRect(0,0,N,N);
  g.setTransform(s,0,0,s,-X0*TS*s,-Z0*TS*s);g.globalCompositeOperation='destination-out';const LS=lightSpr(150);
  w.setTransform(s,0,0,s,-X0*TS*s,-Z0*TS*s);w.globalCompositeOperation='lighter';w.imageSmoothingEnabled=true;
  try{L((x,y,R)=>g.drawImage(LS,(x-R)*TS,(y-R)*TS,R*2*TS,R*2*TS),g,(x,y,R,col,a)=>{w.globalAlpha=a*G3CVGLOW;w.drawImage(cvGlowSpr(col),(x-R)*TS,(y-R)*TS,R*2*TS,R*2*TS)})}finally{g.globalCompositeOperation='source-over';g.globalAlpha=1;g.setTransform(1,0,0,1,0,0);w.globalCompositeOperation='source-over';w.globalAlpha=1;w.setTransform(1,0,0,1,0,0)}
  G3X.night={dk,dkc,lmr:M.r};g3NightOver(dk,dkc)}
