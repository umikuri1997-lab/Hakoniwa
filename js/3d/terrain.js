/* 3Dの地形（試作 proto3d/main.js の地面をうつした物）：段差の高さ・草地とあれ地・道・家の床・水を、ゲームのマップから作る。
   マップは区画（CH×CH マス）に分けて作り、かわった区画だけ作りなおす。 */
import * as THREE from 'three';
import {HSTEP,BORDER,PATHDIP,GBUMP,CRACK,WATER,RIPPLE,GLINT,BUMP,GTEX,STAGECOL,RAIN,SWASH,CLOUD,AUR,CAVEDEEP} from './look.js';
import {C3,U,GRAD,NOISE,BUMP_FS,PXSHADE_FS,AIR_FS,NIGHT_U,nightU,projVS,PROJ_VS,SKYFX} from './mats.js';

export const K={BARE:0,GRASS:1,PATH:2,FLOOR:3,WATER:4,FORD:5,ROCK:6};   // マスのしゅるい（ゲームからわたす）。ROCK：洞窟の岩の上（床の色 fcol の岩）
const MASKR=8,SUB=4,CH=16;
const G3FT=64,G3FN=32;   /* 道・床の絵のページ：1マスのドット・1行のマスの数（draw-3d.js と同じ） */
const cpuNoise=(()=>{const N=64,v=new Float32Array(N*N);let sd=91;for(let i=0;i<N*N;i++){sd=(sd*16807)%2147483647;v[i]=sd/2147483647}
  const at=(i,j)=>v[((j%N+N)%N)*N+((i%N+N)%N)];return (x,y)=>{const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
    return (at(i,j)*(1-sx)+at(i+1,j)*sx)*(1-sy)+(at(i,j+1)*(1-sx)+at(i+1,j+1)*sx)*sy}})();

export class Terrain{
  constructor(scene,gtex){this.scene=scene;this.gtex=gtex;this.chunks=new Map();this.M=null}
  /* m：{W,H,hi(段の高さ),kind(K),flat(1：もりあげない),fcol(床の色 RGB),stage}。
     洞窟（draw-3d.js の g3CaveWorld）は、ほかに {key（色・地図がかわったら作りなおす名前）,oz（地図の0行めの、せかいの z。マス）,col（地面の色の組。STAGECOL と同じ形）,outH（地図の外も、はしと同じ高さ）,
     seen（1：見たマス。見ていないマスは、まっくら）,deep（大穴：下へ行くほど暗い）,noWater（水の面を作らない）} */
  set(m){const first=!this.M||this.M.W!==m.W||this.M.stage!==m.stage||this.M.key!==m.key;this.M=m;const MN=m.W+2*BORDER;this.MN=MN;this.oz=m.oz||0;
    if(first){this.dispose();this.vtex=new THREE.DataTexture(new Uint8Array(m.W*m.H*4).fill(255),m.W,m.H);this.vtex.magFilter=this.vtex.minFilter=THREE.LinearFilter;this.mask=new THREE.DataTexture(new Uint8Array(MN*MASKR*MN*MASKR*4),MN*MASKR,MN*MASKR);this.mask.magFilter=this.mask.minFilter=THREE.LinearFilter;
      this.ftex=new THREE.DataTexture(new Uint8Array(m.W*m.H*4),m.W,m.H);this.ftex.magFilter=this.ftex.minFilter=THREE.NearestFilter;
      this.stex=new THREE.DataTexture(new Uint8Array(m.W*m.H*4),m.W,m.H);this.stex.magFilter=this.stex.minFilter=THREE.NearestFilter;
      this.sktex=new THREE.DataTexture(new Uint8Array(MN*MN*4),MN,MN);this.sktex.magFilter=this.sktex.minFilter=THREE.LinearFilter;/* 雲の海のマス（風。マスごと。マップの外も雲の海） */
      this.gmat=this.groundMat(m.stage);if(!m.noWater)this.buildWater(m.stage)}
    if(m.fart){if(!this.atex||this.atex.image!==m.fart){if(this.atex)this.atex.dispose();const t=new THREE.CanvasTexture(m.fart);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.colorSpace=THREE.NoColorSpace;this.atex=t}else this.atex.needsUpdate=true;this.U.uFA.value=this.atex}
    this.update(0,0,m.W-1,m.H-1)}
  artDirty(){if(this.atex)this.atex.needsUpdate=true}
  dispose(){for(const c of this.chunks.values()){this.scene.remove(c);c.geometry.dispose()}this.chunks.clear();if(this.water){this.scene.remove(this.water);this.water.geometry.dispose();this.water=null}}
  inMap(x,z){return x>=0&&z>=0&&x<this.M.W&&z<this.M.H}
  kindAt(x,z){return this.inMap(x,z)?this.M.kind[z*this.M.W+x]:K.BARE}
  hAt(x,z){const M=this.M;if(!this.inMap(x,z)){const cx=Math.max(0,Math.min(M.W-1,x)),cz=Math.max(0,Math.min(M.H-1,z)),h=M.hi[cz*M.W+cx];return M.outH?h:Math.min(0,h)}return M.hi[z*M.W+x]}
  isW(x,z){const k=this.kindAt(x,z);return this.inMap(x,z)&&k===K.WATER}
  yTop(x,z){return this.hAt(x,z)*HSTEP-(this.isW(x,z)?.45:0)}
  flat(x,z){return this.inMap(x,z)&&this.M.flat[z*this.M.W+x]}
  pathTile(x,z){const k=this.kindAt(x,z);return this.inMap(x,z)&&k===K.PATH?1:0}
  waterTile(x,z){return this.isW(x,z)?1:0}
  pmAt(px,pz,water){const u=px-.5,v=pz-.5,i=Math.floor(u),j=Math.floor(v),fx=u-i,fy=v-j,T=water?(a,b)=>this.waterTile(a,b):(a,b)=>this.pathTile(a,b);
    const b=(T(i,j)*(1-fx)+T(i+1,j)*fx)*(1-fy)+(T(i,j+1)*(1-fx)+T(i+1,j+1)*fx)*fy;
    const n=cpuNoise(px*1.7,pz*1.7)*.6+cpuNoise(px*4.1+9,pz*4.1)*.4;const t=Math.min(1,Math.max(0,(b+(n-.5)*.35-.47)/.06));return t*t*(3-2*t)}
  bumpAt(px,pz){const x=Math.floor(px),z=Math.floor(pz);if(!this.inMap(x,z)||this.isW(x,z)||this.flat(x,z)||this.kindAt(x,z)===K.FLOOR)return 0;const y=this.yTop(x,z);let f=1;
    const ex=[px-x,0,x+1-px],ez=[pz-z,0,z+1-pz];
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=x+dx,nz=z+dz;
      if(!this.inMap(nx,nz)||this.yTop(nx,nz)!==y||this.flat(nx,nz)||this.kindAt(nx,nz)===K.FLOOR){const t=Math.min(1,Math.max(dx?ex[dx+1]:0,dz?ez[dz+1]:0)/.35);f*=t*t*(3-2*t)}}
    return GBUMP.amp*(cpuNoise(px*GBUMP.scale+31,pz*GBUMP.scale+17)-.5)*2*f}
  /* 高さ（px・pz はせかいの点。洞窟は、地図の0行めが oz） */
  groundH(px,pz){return this.gH(px,pz-this.oz)}
  gH(px,pz){const x=Math.floor(px),z=Math.floor(pz);return this.yTop(x,z)-(this.inMap(x,z)&&!this.isW(x,z)?PATHDIP*this.pmAt(px,pz):0)+this.bumpAt(px,pz)}
  /* マス (x0,z0)〜(x1,z1) がかわった：マスク・床の色・区画の形を作りなおす */
  update(x0,z0,x1,z1){const M=this.M,MN=this.MN,WM=MN*MASKR,d=this.mask.image.data;
    const mx0=Math.max(0,(x0-2+BORDER)*MASKR),mz0=Math.max(0,(z0-2+BORDER)*MASKR),mx1=Math.min(WM-1,(x1+3+BORDER)*MASKR),mz1=Math.min(WM-1,(z1+3+BORDER)*MASKR);
    for(let j=mz0;j<=mz1;j++)for(let i=mx0;i<=mx1;i++){const px=(i+.5)/MASKR-BORDER,pz=(j+.5)/MASKR-BORDER,x=Math.floor(px),z=Math.floor(pz),k=this.kindAt(x,z),o=(j*WM+i)*4;
      d[o]=Math.round(255*this.pmAt(px,pz));d[o+1]=Math.round(255*this.pmAt(px,pz,1));d[o+2]=!this.inMap(x,z)||k===K.BARE||k===K.FORD||k===K.ROCK?255:0;d[o+3]=k===K.FORD?255:0}
    this.mask.needsUpdate=true;
    if(M.stage===4){const sd=this.sktex.image.data;for(let j=0;j<MN;j++)for(let i=0;i<MN;i++){const x=i-BORDER,z=j-BORDER;sd[(j*MN+i)*4]=!this.inMap(x,z)||(M.sky&&M.sky[z*M.W+x])?255:0}this.sktex.needsUpdate=true}
    const f=this.ftex.image.data;for(let z=Math.max(0,z0-1);z<=Math.min(M.H-1,z1+1);z++)for(let x=Math.max(0,x0-1);x<=Math.min(M.W-1,x1+1);x++){const j=z*M.W+x,k=M.kind[j],o=j*4;
      f[o]=M.fcol[j*3];f[o+1]=M.fcol[j*3+1];f[o+2]=M.fcol[j*3+2];f[o+3]=k===K.FLOOR?255:k===K.PATH?128:k===K.ROCK?64:0;
      const sl=M.fslot?M.fslot[j]:-1,a=this.stex.image.data;a[o]=sl<0?0:sl&255;a[o+1]=sl<0?0:sl>>8;a[o+2]=sl<0?0:255;a[o+3]=255;
      if(M.seen)this.vtex.image.data[o]=M.seen[j]?255:0}
    this.ftex.needsUpdate=true;this.stex.needsUpdate=true;if(M.seen)this.vtex.needsUpdate=true;
    for(let cz=Math.floor((z0-2)/CH);cz<=Math.floor((z1+2)/CH);cz++)for(let cx=Math.floor((x0-2)/CH);cx<=Math.floor((x1+2)/CH);cx++){
      if(cx<-1||cz<-1||cx*CH>=M.W+BORDER||cz*CH>=M.H+BORDER)continue;this.buildChunk(cx,cz)}}
  buildChunk(cx,cz){const key=cx+','+cz,old=this.chunks.get(key);if(old){this.scene.remove(old);old.geometry.dispose()}
    const P=[],N=[],T=[],I=[];const M=this.M;/* 点は地図の場所（洞窟は、区画を oz だけ南へ） */
    const X0=cx===-1?-BORDER:cx*CH,Z0=cz===-1?-BORDER:cz*CH,X1=cx===-1?0:(cx+1)*CH>=M.W?M.W+BORDER:(cx+1)*CH,Z1=cz===-1?0:(cz+1)*CH>=M.H?M.H+BORDER:(cz+1)*CH;/* さいごの区画は、まわりの地面まで */
    const quad=(vs,n,top)=>{const b=P.length/3;for(let i=0;i<4;i++){P.push(...vs[i]);N.push(...n);T.push(top)}I.push(b,b+1,b+2,b,b+2,b+3)};
    for(let z=Z0;z<Z1;z++)for(let x=X0;x<X1;x++){
      const y=this.yTop(x,z);
      if(this.inMap(x,z)&&!this.isW(x,z)){const H=(px,pz)=>this.gH(Math.min(x+.9999,Math.max(x,px)),Math.min(z+.9999,Math.max(z,pz))),e=.05;
        const b=P.length/3;for(let j=0;j<=SUB;j++)for(let i=0;i<=SUB;i++){const a=x+i/SUB,c=z+j/SUB,h=H(a,c),na=H(a-e,c)-H(a+e,c),nb=H(a,c-e)-H(a,c+e),l=Math.hypot(na,2*e,nb);P.push(a,h,c);N.push(na/l,2*e/l,nb/l);T.push(y)}
        for(let j=0;j<SUB;j++)for(let i=0;i<SUB;i++){const q=b+j*(SUB+1)+i;I.push(q+SUB+1,q+SUB+2,q+1,q+SUB+1,q+1,q)}}
      else quad([[x,y,z+1],[x+1,y,z+1],[x+1,y,z],[x,y,z]],[0,1,0],y);
      for(const [dx,dz,A,B,n] of [[0,1,[x,y,z+1],[x+1,y,z+1],[0,0,1]],[0,-1,[x+1,y,z],[x,y,z],[0,0,-1]],[1,0,[x+1,y,z+1],[x+1,y,z],[1,0,0]],[-1,0,[x,y,z],[x,y,z+1],[-1,0,0]]]){
        const ny=this.yTop(x+dx,z+dz);if(ny>=y-1e-4)continue;
        quad([[A[0],ny-PATHDIP,A[2]],[B[0],ny-PATHDIP,B[2]],[B[0],y,B[2]],[A[0],y,A[2]]],n,y)}}
    if(!P.length){this.chunks.delete(key);return}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aTop',new THREE.Float32BufferAttribute(T,1));
    g.setIndex(P.length/3<65536?new THREE.Uint16BufferAttribute(I,1):new THREE.Uint32BufferAttribute(I,1));g.computeBoundingSphere();
    const m=new THREE.Mesh(g,this.gmat);m.position.z=this.oz;m.receiveShadow=true;m.castShadow=true;m.userData.ground=1;this.scene.add(m);this.chunks.set(key,m)}
  meshes(){return [...this.chunks.values()]}
  groundMat(stage){
    const C=this.M.col||STAGECOL[stage]||STAGECOL[0],MN=this.MN,MW=this.M.W,MH=this.M.H,OZ=this.oz.toFixed(1),SEEN=!!this.M.seen,DEEP=!!this.M.deep,KEY=String(this.M.key||stage);
    const m=new THREE.MeshToonMaterial({gradientMap:GRAD}),D=this.drape;
    this.U={uFA:{value:this.atex||null}};
    m.onBeforeCompile=sh=>{projVS(sh);Object.assign(sh.uniforms,nightU({uFS:{value:this.stex},uFA:this.U.uFA,uMask:{value:this.mask},uFloor:{value:this.ftex},uG:{value:this.gtex},uSunV:U.sunV,uDrape:{get value(){return D.tex}},uDrE:{get value(){return D.etex}},uDR:{value:D.r},uDOn:D.on,uDEOn:D.eon,uSeen:{value:this.vtex}}));
      sh.vertexShader='attribute float aTop;varying vec3 vW,vWP;varying float vTop,vNy;\n'+sh.vertexShader.replace('void main() {','void main() {\nvW=(modelMatrix*vec4(position,1.)).xyz;vTop=aTop;vNy=normal.y;').replace(PROJ_VS,PROJ_VS+'\nvWP=cwp0;');
      sh.fragmentShader='uniform sampler2D uFS,uFA,uMask,uFloor,uG[3],uDrape,uDrE,uSeen;uniform vec4 uDR;uniform float uDOn,uDEOn;uniform float uTime;uniform vec3 uSunV;varying vec3 vW,vWP;varying float vTop,vNy;\n'+NOISE+NIGHT_U+sh.fragmentShader.replace('void main() {','#include <shadowmask_pars_fragment>\nvoid main() {').replace('#include <normal_fragment_maps>','vec3 tnGeoN=normal;\n#include <normal_fragment_maps>').replace('#include <opaque_fragment>',BUMP_FS+PXSHADE_FS+AIR_FS+`
  ${DEEP?`outgoingLight*=1.-${CAVEDEEP.k}*clamp(-vW.y/${CAVEDEEP.h},0.,1.);   /* 大穴：下へ行くほど暗い */`:''}
  if(tnDU.x>0.&&uDEOn>.5){vec4 de=texture2D(uDrE,tnDU);outgoingLight+=lin(de.rgb)*de.a;}   /* 地面にはる、光る絵（暗さのあと。洞窟の大穴の底のあかりなど） */
  ${SEEN?`{vec2 sq=vW.xz-vec2(0.,${OZ});float sv=sq.x<0.||sq.y<0.||sq.x>${MW}.||sq.y>${MH}.?0.:smoothstep(.3,.7,texture2D(uSeen,sq/vec2(${MW}.,${MH}.)).r);outgoingLight*=sv;}   /* 見ていないマスは、まっくら */`:''}
#include <opaque_fragment>`).replace('#include <color_fragment>',`#include <color_fragment>
  vec3 tnBump=vec3(0.);vec2 tnG=vec2(0.),tnUV=vW.xz,tnDU=vec2(-1.);
  {vec2 pw=vW.xz,p=pw-vec2(0.,${OZ});   /* p：地図の場所（洞窟は oz 行ずれる）・pw：せかいの場所 */
   if(vNy>.5){float e=.1,h0=fbm(p*${GBUMP.f}),hx=fbm((p+vec2(e,0.))*${GBUMP.f}),hz=fbm((p+vec2(0.,e))*${GBUMP.f});
     vec3 gt0=texture2D(uG[0],p/${GTEX.grass.span}.).rgb,gtx=texture2D(uG[0],(p+vec2(.03,0.))/${GTEX.grass.span}.).rgb,gtz=texture2D(uG[0],(p+vec2(0.,.03))/${GTEX.grass.span}.).rgb;
     float l0=dot(gt0,vec3(.3,.59,.11));tnBump=mat3(viewMatrix)*vec3(-(hx-h0)/e*${GBUMP.k}-(dot(gtx,vec3(.3,.59,.11))-l0)/.03*${GBUMP.t},0.,-(hz-h0)/e*${GBUMP.k}-(dot(gtz,vec3(.3,.59,.11))-l0)/.03*${GBUMP.t});}vec2 muv=(p+${BORDER}.)/${MN}.;
   float n1=fbm(p*.35),n2=fbm(p*1.7+5.),n3=vn(p*6.);
   vec4 mk4=texture2D(uMask,muv+(vec2(fbm(p*1.3),fbm(p*1.3+9.))-.5)*.012);vec3 mk=mk4.rgb;
   vec3 g=mix(${C3(C.grassB)},${C3(C.grassA)},smoothstep(.3,.7,n1));g=mix(g,${C3(C.grassC)},smoothstep(.62,.8,n2)*.6);
   g*=.94+.1*n3;
   {vec3 gt=texture2D(uG[0],p/${GTEX.grass.span}.).rgb;g=lin(g);g*=mix(1.,dot(gt,vec3(.3,.59,.11))/${GTEX.grass.lum},.75);g=pow(g,vec3(1./2.2));}
   float tuft=step(.82,hs(floor(p*5.)))*smoothstep(.35,.0,length(fract(p*5.)-.5));g=mix(g,g*1.12+vec3(.02,.03,0.),tuft);
   vec3 dry=mix(${C3(C.dry)},${C3(C.dry)}*.92,n2);
   {vec3 dt=texture2D(uG[1],p/${GTEX.dirt.span}+.37).rgb;dry=pow(lin(dry)*mix(1.,dot(dt,vec3(.3,.59,.11))/${GTEX.dirt.lum},.7),vec3(1./2.2));}
   dry*=1.-${CRACK.k}*smoothstep(${CRACK.w},0.,vor(p*${CRACK.scale}+vec2(n1,n2)*.6))*smoothstep(.4,.62,fbm(p*.22+3.));
   g=mix(g,dry,smoothstep(.45,.6,mk.b+(n1-.5)*.3));
   vec2 tile=floor(p);vec4 fl=vec4(0.);if(tile.x>=0.&&tile.y>=0.&&tile.x<${MW}.&&tile.y<${MH}.)fl=texture2D(uFloor,(tile+.5)/vec2(${MW}.,${MH}.));
   vec3 pth=mix(${C3(C.pathB)},${C3(C.path)},smoothstep(.2,.8,n2))*(.95+.08*n3);
   if(fl.a>.3&&fl.a<.7)pth=fl.rgb*(.9+.12*smoothstep(.2,.8,n2))*(.95+.08*n3);   /* 道のしゅるいの色（ゲームの道の絵のまんなかの色） */
   {vec3 dt=texture2D(uG[1],p/${GTEX.dirt.span}).rgb;pth=pow(mix(lin(pth)*dot(dt,vec3(.3,.59,.11))/${GTEX.dirt.lum},lin(pth)*1.05,.55),vec3(1./2.2));}
   float pr=texture2D(uMask,muv).r,pm=smoothstep(.42,.58,pr);
   g*=1.-.22*smoothstep(.05,.42,pr)*(1.-pm);
   vec3 c=mix(g,pth,pm);
   if(fl.a>.15&&fl.a<.35){vec3 rc=fl.rgb*(.88+.18*smoothstep(.2,.8,n2))*(.94+.1*n3);vec3 dt=texture2D(uG[2],p/${GTEX.cliff.span}).rgb;c=pow(lin(rc)*mix(1.,dot(dt,vec3(.3,.59,.11))/${GTEX.cliff.lum},.6),vec3(1./2.2));}   /* 洞窟の岩の上 */
   if(fl.a>.7){vec2 q=fract(p);float pl=fract(q.y*4.+step(.5,fract(q.x*.5+floor(q.y*4.)*.5))*.0);float seam=smoothstep(.0,.06,pl)*smoothstep(1.,.94,pl);c=fl.rgb*(.86+.14*seam)*(.96+.06*vn(p*vec2(2.,12.)));}   /* 家の床：板のすじ（仮） */
   if(tile.x>=0.&&tile.y>=0.&&tile.x<${MW}.&&tile.y<${MH}.&&vNy>.5){vec4 fs=texture2D(uFS,(tile+.5)/vec2(${MW}.,${MH}.));   /* 道・床の絵（2Dの描き方で描いたマスの絵。draw-3d.js の G3FA） */
     if(fs.b>.5){float sl=floor(fs.r*255.+.5)+floor(fs.g*255.+.5)*256.;vec2 q=clamp(fract(p),.5/${G3FT}.,1.-.5/${G3FT}.),cell=vec2(mod(sl,${G3FN}.),floor(sl/${G3FN}.));
       vec4 fa=texture2D(uFA,vec2((cell.x+q.x)/${G3FN}.,1.-(cell.y+q.y)/${G3FN}.));c=mix(c,fa.rgb,fa.a);}}
   if(mk4.a>.5)c=mix(c,${C3(WATER.shallow)},.35);   /* 浅瀬 */
   if(uDOn>.5&&vNy>.5){vec2 ip=vec2((pw.x-pw.y)*32.,(pw.x+pw.y)*24.-vTop/${HSTEP}*36.),du=vec2((ip.x-uDR.x)/uDR.z,1.-(ip.y-uDR.y)/uDR.w);   /* 地面にはる絵（ゲームの今の描き方で描いた、地面の上の物）：クォータービューの地面の点で */
     if(du.x>0.&&du.y>0.&&du.x<1.&&du.y<1.){vec4 dc=texture2D(uDrape,du);c=mix(c,dc.rgb,dc.a);tnDU=du;}}
   if(vNy<.5){
     vec3 ct=texture2D(uG[2],vec2(p.x+p.y,-vW.y)/${GTEX.cliff.span}).rgb;vec3 cl=pow(lin(${C3(C.cliff)})*dot(ct,vec3(.3,.59,.11))/${GTEX.cliff.lum}*.7+ct*.9,vec3(1./2.2));
     float q=(p.x+p.y)*6.,tooth=.06+.16*hs(vec2(floor(q),3.))*(1.-abs(fract(q)*2.-1.));c=mix(cl,c,step(vTop-tooth,vW.y)*step(.5,1.-step(.7,fl.a)));}
   {float e=.02,sD=max(pm,smoothstep(.45,.6,mk.b+(n1-.5)*.3));vec3 L3=vec3(.3,.59,.11);
    if(vNy<.5){vec2 q=vec2(p.x+p.y,-vW.y);tnUV=q;tnG=(vec2(dot(texture2D(uG[2],(q+vec2(e,0.))/${GTEX.cliff.span}).rgb,L3),dot(texture2D(uG[2],(q+vec2(0.,e))/${GTEX.cliff.span}).rgb,L3))-dot(texture2D(uG[2],q/${GTEX.cliff.span}).rgb,L3))/e*${BUMP.ground};}
    else if(fl.a<.7){
#define TNGH(q) mix(dot(texture2D(uG[0],(q)/${GTEX.grass.span}.).rgb,L3)/${GTEX.grass.lum},dot(texture2D(uG[1],(q)/${GTEX.dirt.span}).rgb,L3)/${GTEX.dirt.lum},sD)
     tnUV=p;tnG=(vec2(TNGH(p+vec2(e,0.)),TNGH(p+vec2(0.,e)))-TNGH(p))/e*${(BUMP.ground*.3).toFixed(4)};}}
   diffuseColor.rgb=lin(c);}`);
    };
    m.customProgramCacheKey=()=>'ground'+KEY+'|'+MN+'|'+OZ;return m;
  }
  buildWater(stage){
    const M=this.M,MN=this.MN,cloud=stage===4;   /* 風のステージの雲の海（uSky のマス）は、白い雲の色。雨の輪・波うち際はなし。池・川は、ほかのステージと同じ水 */
    const sh=WATER.shallow,dp=WATER.deep,shc='#f4f8fb',dpc='#c9dbe8';
    const wg=new THREE.PlaneGeometry(M.W+2*BORDER,M.H+2*BORDER,(M.W+2*BORDER),(M.H+2*BORDER));wg.rotateX(-Math.PI/2);wg.translate(M.W/2,-.16,M.H/2);
    /* glsl-studies（tools/glsl-studies・MIT）からかりた所：
       雨の輪（liquids 14「Rain rings on a pond」）：ます目ごとに、しずくが落ちた所から波のつぶがひろがり、水面のかたむきをかえる。小さくて見えないときは消す。
       波うち際（liquids 08「Shoreline swash and retreat」）：岸からの近さ（水のしるし w）で、波がよせては引き、ふちのあわ・あわの帯・引いたあとにのこるあわ。
       水にうつる雲（volumes 01）・オーロラ（volumes 13）は mats.js の SKYFX・AURFX */
    const wm=new THREE.ShaderMaterial({transparent:true,fog:true,uniforms:nightU({uMask:{value:this.mask},uSky:{value:this.sktex},uTime:U.time,uSunW:U.sunW,uSkyL:U.skyL,uSkyT:U.skyT,uRain:U.rain,...THREE.UniformsLib.fog}),
      vertexShader:`uniform float uTime;varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec3 transformed=position;vW=(modelMatrix*vec4(position,1.)).xyz;${PROJ_VS}\n#include <fog_vertex>\n}`,
      fragmentShader:`uniform sampler2D uMask,uSky;uniform float uTime,uRain;uniform vec3 uSunW,uSkyL,uSkyT;varying vec3 vW;\n#include <fog_pars_fragment>\n${NOISE}${NIGHT_U}${SKYFX}
        float wv(vec2 p){return fbm(p*1.6+vec2(uTime*.15,uTime*.1))+.5*fbm(p*3.1-vec2(uTime*.12,0.));}
        vec2 rainSl(vec2 p){vec2 q=p*${RAIN.cell},sl=vec2(0.);float fp=max(length(dFdx(q)),length(dFdy(q)));
          for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=floor(q)+vec2(i,j);float tk=${RAIN.rate}*uRain*uTime+hs(id+9.7);vec2 ev=id+floor(tk)*13.37;float t=fract(tk);
            vec2 dl=q-id-.13-.74*vec2(hs(ev+1.1),hs(ev+7.8));float r=length(dl),wr=r-1.26*t,pk=exp(-pow((wr+.086)/(.08+.07*t),2.)),ph=(59.+12.*hs(ev))*wr+24.*wr*wr,lf=smoothstep(0.,.09,t)*(1.-smoothstep(.51,.97,t));
            sl+=dl/max(r,.001)*(.15*lf*pk*cos(ph)+.33*exp(-pow((r-.062*t/.13)/.035,2.))*exp(-21.*t));}
          return sl*exp(-pow(fp*36.,2.));}
        float bw(vec2 p){vec2 c=floor(p),f=fract(p);float d1=5.,d2=5.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=vec2(float(i),float(j)),q=id+.13+.74*vec2(hs(c+id),hs(c+id+19.))-f;float d=dot(q,q);if(d<d1){d2=d1;d1=d;}else d2=min(d2,d);}return sqrt(d2)-sqrt(d1);}
        void main(){vec2 p=vW.xz;float w=texture2D(uMask,(p+${BORDER}.)/${MN}.+(vec2(fbm(p*1.3),fbm(p*1.3+9.))-.5)*.012).g;if(w<.42)discard;float sk=${cloud?`smoothstep(.4,.6,texture2D(uSky,(p+${BORDER}.)/${MN}.).r)`:'0.'};
          float e=.04,h0=wv(p);vec3 N=normalize(vec3((h0-wv(p+vec2(e,0.)))*.7,1.,(h0-wv(p+vec2(0.,e)))*.7));
          ${`if(uRain>0.&&sk<.5){vec2 rs=rainSl(p)*${RAIN.k}*min(uRain,1.);N=normalize(N+vec3(-rs.x,0.,-rs.y));}`}
          vec3 V=normalize(cameraPosition-vW),Rf=reflect(-V,N);float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.),ry=max(Rf.y,.08);
          float dp=smoothstep(.46,.98,w+(fbm(p*.9)-.5)*.12);
          vec3 sky=skCloud(mix(lin(uSkyL),lin(uSkyT),smoothstep(0.,.6,Rf.y)),p+Rf.xz/ry*${CLOUD.h}.,Rf);   /* うつる雲は、地面に雲のかげをおとす雲と同じ（高さ CLOUD.h） */
          vec3 body=mix(mix(lin(${C3(sh)}),lin(${C3(dp)}),dp),mix(lin(${C3(shc)}),lin(${C3(dpc)}),dp),sk)*lin(mix(uAmbC,uSunC,.6));
          vec2 cw=p+(vec2(fbm(p*1.1+uTime*.06),fbm(p*1.1+7.-uTime*.05))-.5)*1.1;
          float c1=smoothstep(.3,0.,vor(cw*1.9+vec2(uTime*.04,uTime*.025))),c2=smoothstep(.3,0.,vor(cw*3.1-vec2(uTime*.03,0.)+3.));float ca=c1*c1*c2*2.2+.25*c1*c1;
          body+=vec3(.9,1.,.85)*${WATER.caus}*ca*(1.-dp*.75);
          float rfk=clamp(fr*1.8+.06,0.,1.);
          vec3 c=mix(body,sky,rfk)+vec3(1.,.95,.82)*uSunC*1.6*pow(max(dot(Rf,uSunW),0.),220.)*(1.-uDk);
          {vec2 q=p/${RIPPLE.cell},ci=floor(q);float ph=fract(uTime/${RIPPLE.period}+hs(ci)),rr=ph*${RIPPLE.r},dd=length(fract(q)-.5-(vec2(hs(ci+3.1),hs(ci+7.7))-.5)*.4)*${RIPPLE.cell};
           c+=vec3(${RIPPLE.k})*smoothstep(.035,0.,abs(dd-rr))*(1.-ph)*smoothstep(0.,.08,ph)*step(.35,hs(ci+1.3));
           vec2 gi=floor(p*${GLINT.n}.);float tw=pow(.5+.5*sin(uTime*2.6+hs(gi)*6.283),12.);c+=vec3(1.,.97,.86)*${GLINT.k}*tw*step(.972,hs(gi+5.))*smoothstep(.3,0.,length(fract(p*${GLINT.n}.)-.5));}
          float a=max(mix(${WATER.alpha[0]},${WATER.alpha[1]},dp),fr);
          if(sk>.5){float foam=smoothstep(.5,.44,w+.03*sin(uTime*1.6+fbm(p*3.)*9.))*(.55+.45*fbm(p*7.+uTime*.2));c=mix(c,lin(vec3(.92,.98,1.)*uSunC),foam*.7);a=max(a,foam);}else
          ${`if(w<${(.42+SWASH.reach+.2).toFixed(3)}){
            float ph=${SWASH.speed}*uTime+.13*sin(2.6*(p.x+p.y))+2.*fbm(p*.35),ex=-.34*cos(ph)-.085*cos(2.*ph+.35);   /* 波のよせ（ex が大きいほど岸へ） */
            float d=(w-.42-${SWASH.reach}*(.5-ex/.84))/${SWASH.w}+.058*(fbm(p*vec2(3.,1.))-.5);   /* 波のふちからの近さ（+ が水のがわ） */
            vec2 fl=p*${SWASH.cell}.;fl+=.076*${SWASH.cell}.*vec2(fbm(p*3.+.27*uTime),fbm(p*2.-.22*uTime));
            float cl=fbm(fl*.6+vec2(.07*uTime,0.)),cells=bw(fl*1.4+1.8*fbm(fl*.5)),fine=bw(fl*4.+.7*uTime);
            float lip=exp(-abs(d-.024)/.055),area=exp(-4.*abs(d-.15))*smoothstep(.34,.67,cl),th=.039+.24*area+.39*lip;
            float fo=(1.-smoothstep(th,th+.12,cells))*(.9*lip+.82*area)+.41*area*(1.-smoothstep(.07,.19,fine))+.4*lip*smoothstep(.33,.66,fbm(p*12.-.4*uTime));
            float ret=smoothstep(-.13,.36,sin(ph)),res=exp(-abs(d+.05)/.064)*ret*smoothstep(.52,.7,cl)*(1.-smoothstep(.045,.16,cells));   /* 引いたあとに、のこるあわ */
            fo=clamp(fo*(1.-.13*ret*(1.-area))+.55*res,0.,1.);
            c=mix(c,lin(mix(vec3(.69,.80,.76),vec3(.98,.97,.89),.33+.6*fbm(p*20.))*uSunC),fo);
            a=max(a*mix(${SWASH.film},1.,smoothstep(-.03,.03,d)),fo);}`}
          c=tnDark(c,p);
          if(uAur>0.)c+=ntAur((p+Rf.xz/ry*${AUR.h}.)*${AUR.scale},uTime)*${AUR.k}*uAur*rfk;   /* オーロラが水にうつる（夜の暗さのあと：光る物） */
          gl_FragColor=vec4(c,a);\n#include <fog_fragment>\n}`});
    this.water=new THREE.Mesh(wg,wm);this.water.renderOrder=1;this.scene.add(this.water);
  }
  /* 画面の光線（せかいの点 o・向き d）と地形があたる所：段の高さの表を、マスごとにたどる。かえすのは {x,z,y,lv}（マス） */
  ray(o0,d){const M=this.M;if(!M)return null;let t=0;const o={x:o0.x,y:o0.y,z:o0.z-this.oz};/* 地図の場所でたどって、せかいの点でかえす */const tmax=400,stp=.05;
    for(let i=0;t<tmax&&i<12000;i++){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,tx=Math.floor(x),tz=Math.floor(z);
      const gy=this.hAt(tx,tz)*HSTEP;if(y<=gy){/* 少しもどって、くわしく。水のマスは、水面（段の高さ）でとめる */let a=t-stp,b=t;for(let k=0;k<8;k++){const c=(a+b)/2,cy=o.y+d.y*c;if(cy<=this.hAt(Math.floor(o.x+d.x*c),Math.floor(o.z+d.z*c))*HSTEP)b=c;else a=c}
        const X=o.x+d.x*b,Z=o.z+d.z*b,TX=Math.floor(X),TZ=Math.floor(Z);return {x:X,z:Z+this.oz,y:o.y+d.y*b,lv:this.inMap(TX,TZ)||M.outH?this.hAt(TX,TZ):0}}
      if(y<-(M.deep?8:4)*HSTEP)break;t+=stp}
    return null}
}
