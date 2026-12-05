// はこにわクラフトの見た目：ブロックの面（角のてり）・水・空（太陽・月・星・雲）・画面の仕上げ（にじむ光・夜の暗さ・四すみ）
import * as THREE from 'three';

// 見た目の数字
export const LOOK = {
  edge: 0.22, edgeW: 0.07,                // ブロックの出っぱった角のてり（明るさ・はば：ブロックの割合）
  bevW: 0.085, bevK: 0.85, seam: 0.2,     // 角のベベル（はば：ブロックの割合・かたむき）・となりのブロックとのみぞの暗さ
  caustic: 0.55,                          // 水の底の光のあみ目の明るさ
  hemi: 0.66, sun: 0.85,                  // 空の光・日の光の強さ
  shadowR: 30, shadowFar: 130,           // かげを作るはんい（自分のまわり・ブロック）
  bloom: 0.55, bloomCut: 0.92,           // にじむ光（こさ・これより明るい所がにじむ）
  vig: 0.28, sat: 1.1, contrast: 1.04,   // 四すみの暗さ・あざやかさ・こさ
  waveH: 0.03,                           // 水面のゆれの高さ（ブロック）
  cloudY: 96,
};

const NOISE = `
float hk1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hk1(i),hk1(i+vec2(1,0)),f.x),mix(hk1(i+vec2(0,1)),hk1(i+vec2(1,1)),f.x),f.y);}
float fbm3(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.3+vn(p*4.1+3.3)*.2;}
`;

// ---- ブロックの面：ランバート＋角のベベル（面のふちで法線をかたむける）＋出っぱった角のてり＋水の底の光のあみ目
// aQ：x・y＝面の中の場所 0〜1、z＝水の底か。aEdge：4つの辺が出っぱりか
export const BLKU = {uT: {value: 0}, uSea: {value: 0}};
export function blockMaterial(o) {
  const m = new THREE.MeshLambertMaterial(o);
  m.shadowSide = THREE.FrontSide;   // かげは表の面で作る（中の面のないブロックの形は、裏の面だとすきまから光がもれる）
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = BLKU.uT; sh.uniforms.uSea = BLKU.uSea;
    sh.vertexShader = 'attribute vec3 aQ;attribute vec4 aEdge;varying vec3 vQ;varying vec4 vEdge;varying vec3 vWP;\n' + sh.vertexShader.replace('void main() {', 'void main() {\nvQ=aQ;vEdge=aEdge;vWP=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = 'uniform float uT,uSea;varying vec3 vQ;varying vec4 vEdge;varying vec3 vWP;\n' + NOISE + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  {float d=1.;if(vEdge.x>.5)d=min(d,vQ.x);if(vEdge.y>.5)d=min(d,1.-vQ.x);if(vEdge.z>.5)d=min(d,vQ.y);if(vEdge.w>.5)d=min(d,1.-vQ.y);
   diffuseColor.rgb*=1.+${LOOK.edge.toFixed(3)}*(1.-smoothstep(0.,${LOOK.edgeW.toFixed(3)},d));
   float s=1.;if(vEdge.x<.5)s=min(s,vQ.x);if(vEdge.y<.5)s=min(s,1.-vQ.x);if(vEdge.z<.5)s=min(s,vQ.y);if(vEdge.w<.5)s=min(s,1.-vQ.y);
   diffuseColor.rgb*=1.-${LOOK.seam.toFixed(3)}*(1.-smoothstep(0.,${(LOOK.bevW * 0.45).toFixed(3)},s));
   if(vQ.z>.5){vec2 cp=vWP.xz+vWP.y*.35;float ca=pow(1.-abs(vn(cp*1.1+uT*.33)-vn(cp*1.1-uT*.27+5.3))*2.,7.);
     diffuseColor.rgb*=mix(vec3(.62,.8,.9),vec3(1.),clamp((vWP.y-uSea+9.)/9.,0.,1.))*(1.+${LOOK.caustic.toFixed(3)}*ca*vQ.z);}}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {vec3 q0=dFdx(vViewPosition),q1=dFdy(vViewPosition);vec2 s0=dFdx(vQ.xy),s1=dFdy(vQ.xy);float det=s0.x*s1.y-s1.x*s0.y;
   if(abs(det)>1e-9){vec3 Tq=normalize((q1*s0.y-q0*s1.y)/det),Bq=normalize((q0*s1.x-q1*s0.x)/det);
    float w=${LOOK.bevW.toFixed(3)};vec2 bv=vec2(smoothstep(w,0.,1.-vQ.x)-smoothstep(w,0.,vQ.x),smoothstep(w,0.,1.-vQ.y)-smoothstep(w,0.,vQ.y));
    normal=normalize(normal+(Tq*bv.x+Bq*bv.y)*${LOOK.bevK.toFixed(3)});}}`);
  };
  m.customProgramCacheKey = () => 'blk2' + (o.alphaTest ? 'a' : '');
  return m;
}

// ---- 水：ゆれる面・空のうつりこみ・日のきらめき・波うち際のあわ（aW：x＝深さ 0〜1、y＝岸に近いか 0〜1） ----
export function makeWater(tex) {
  const u = {
    uT: {value: 0}, uTex: {value: tex},
    uSunDir: {value: new THREE.Vector3(0, 1, 0)}, uSunC: {value: new THREE.Color()}, uAmbC: {value: new THREE.Color()},
    uHor: {value: new THREE.Color()}, uTop: {value: new THREE.Color()},
    fogColor: {value: new THREE.Color()}, fogNear: {value: 40}, fogFar: {value: 90},
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aW;uniform float uT;varying vec3 vWP;varying vec2 vW;varying float vTop;varying float vFogD;
void main(){vec3 p=position;vTop=step(.5,normal.y);
  p.y+=vTop*(sin(p.x*1.3+uT*1.4)+sin(p.z*1.7+uT*1.1))*${LOOK.waveH.toFixed(3)};
  vec4 w=modelMatrix*vec4(p,1.);vWP=w.xyz;vW=aW;vec4 mv=viewMatrix*w;vFogD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float uT;uniform sampler2D uTex;uniform vec3 uSunDir,uSunC,uAmbC,uHor,uTop,fogColor;uniform float fogNear,fogFar;
varying vec3 vWP;varying vec2 vW;varying float vTop;varying float vFogD;
${NOISE}
float wh(vec2 p){return vn(p*1.5+vec2(uT*.35,uT*.22))*.6+vn(p*3.3-vec2(uT*.28,uT*.4))*.4;}
void main(){vec2 p=vWP.xz;float h=wh(p),e=.08;
  vec3 N=normalize(vec3((h-wh(p+vec2(e,0.)))*1.6,1.,(h-wh(p+vec2(0.,e)))*1.6));
  if(vTop<.5)N=vec3(0.,1.,0.);
  vec3 V=normalize(cameraPosition-vWP);if(V.y<0.)N=-N;
  float fr=pow(1.-max(dot(N,V),0.),3.)*.6+.05;
  vec3 R=reflect(-V,N);vec3 sky=mix(uHor,uTop,clamp(R.y*1.6,0.,1.));
  // ゲームの水の絵（光のあみ目）を、2まい、ちがう向きに流してかさねる
  float c1=texture2D(uTex,p/4.+vec2(uT*.02,uT*.013)).r,c2=texture2D(uTex,p/4.*1.37-vec2(uT*.016,-uT*.021)).r;
  float ca=smoothstep(.55,1.,c1*c2*2.2);
  vec3 lit=uAmbC*.75+uSunC*(.35+.65*max(dot(N,uSunDir),0.));
  vec3 base=mix(vec3(.1,.5,.62),vec3(.02,.16,.38),vW.x)*lit;
  base+=ca*mix(.22,.07,vW.x)*uSunC;
  vec3 col=mix(base,sky,fr);
  col+=uSunC*pow(max(dot(R,uSunDir),0.),220.)*5.*vTop;
  // 波うち際：岸の近くの白いあわ（よせてはかえす）
  float fo=smoothstep(.74,.92,vW.y+(h-.5)*.4+sin(uT*1.3+vW.y*9.)*.07)*vTop;
  col=mix(col,vec3(1.)*(uAmbC*.55+uSunC*.5),fo*.75);
  float a=mix(.6,.9,vW.x)+fr*.3+fo*.4;
  float f=smoothstep(fogNear,fogFar,vFogD);col=mix(col,fogColor,f);
  gl_FragColor=vec4(col,clamp(a,0.,1.));}`,
  });
  return {mat, u};
}

// ---- 空：色のうつりかわり・太陽・月・星 ----
export function makeSky(scene) {
  const u = {
    uHor: {value: new THREE.Color()}, uTop: {value: new THREE.Color()},
    uSunDir: {value: new THREE.Vector3(0, 1, 0)}, uSunC: {value: new THREE.Color()}, uSunK: {value: 1},
    uMoonDir: {value: new THREE.Vector3(0, -1, 0)}, uMoonK: {value: 0}, uStar: {value: 0}, uT: {value: 0},
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 uHor,uTop,uSunDir,uSunC,uMoonDir;uniform float uSunK,uMoonK,uStar,uT;varying vec3 vD;
${NOISE}
void main(){vec3 d=normalize(vD);float t=clamp(d.y*1.5,0.,1.);
  vec3 col=mix(uHor,uTop,pow(t,.65));
  float sd=max(dot(d,uSunDir),0.);
  col+=uSunC*uSunK*(smoothstep(.99915,.9996,sd)*7.+pow(sd,420.)*1.6+pow(sd,14.)*.2+pow(sd,3.)*.06*(1.-t));
  float md=dot(d,uMoonDir);
  if(uMoonK>0.){float disc=smoothstep(.9989,.9993,md);vec3 q=d-uMoonDir;float cr=vn(q.xy*260.)*.25+vn(q.zy*120.)*.2;
    col+=uMoonK*(vec3(.92,.95,1.)*disc*(2.6-cr*2.)+vec3(.5,.6,.9)*pow(max(md,0.),90.)*.35);}
  if(uStar>0.&&d.y>0.){vec2 sp=d.xz/(d.y+.35)*38.;vec2 id=floor(sp);vec2 f=fract(sp)-.5;float r=hk1(id);
    vec2 o=(vec2(hk1(id+3.1),hk1(id+7.7))-.5)*.7;float s=smoothstep(.09,0.,length(f-o))*step(.86,r);
    s*=.6+.4*sin(uT*(1.5+r*3.)+r*40.);col+=vec3(.9,.95,1.)*s*uStar*4.*smoothstep(0.,.25,d.y);}
  gl_FragColor=vec4(col,1.);}`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), m);
  mesh.renderOrder = -10; mesh.frustumCulled = false;
  scene.add(mesh);
  // 雲：やわらかい綿のかたまりが流れる（2そう）。日の色にそまる
  const cu = {uT: {value: 0}, uSunC: {value: new THREE.Color()}, uAmbC: {value: new THREE.Color()}, uOff: {value: new THREE.Vector2()}, uK: {value: 1}};
  const cm = new THREE.ShaderMaterial({
    uniforms: cu, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec2 vP;varying vec2 vWxz;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xz;vWxz=w.xz-cameraPosition.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,uK;uniform vec3 uSunC,uAmbC;uniform vec2 uOff;varying vec2 vP;varying vec2 vWxz;
${NOISE}
void main(){vec2 p=(vP+uOff)/46.;float n=fbm3(p)+.5*fbm3(p*2.7+11.)-.25;
  float a=smoothstep(.52,.74,n);float core=smoothstep(.6,.95,n);
  vec3 col=mix(uAmbC*.85+uSunC*.25,uAmbC*.6+uSunC*.75,core);
  a*=uK*.92*(1.-smoothstep(260.,420.,length(vWxz)));if(a<.01)discard;gl_FragColor=vec4(col,a);}`,
  });
  const cg = new THREE.PlaneGeometry(900, 900); cg.rotateX(-Math.PI / 2);
  const clouds = new THREE.Mesh(cg, cm); clouds.position.y = LOOK.cloudY; clouds.renderOrder = -5; clouds.frustumCulled = false;
  scene.add(clouds);
  return {mesh, u, clouds, cu};
}

// ---- 画面の仕上げ：明るい所がにじむ・夜の暗さ（ゲームと同じ色のかさね方）・四すみ・あざやかさ ----
export function makePost(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.PlaneGeometry(2, 2);
  const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const pass = (fs, uniforms) => { const m = new THREE.ShaderMaterial({uniforms, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false}); const s = new THREE.Scene(); s.add(new THREE.Mesh(tri, m)); return {s, m}; };
  const half = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float'));
  const type = half ? THREE.HalfFloatType : THREE.UnsignedByteType;
  let main = null, a = null, b = null;
  const stats = {tris: 0, calls: 0};   // たしかめ用：世界を描いた三角の数・描く回数
  const bright = pass(`uniform sampler2D t;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*max(l-${LOOK.bloomCut.toFixed(2)},0.)/max(l,1e-4),1.);}`, {t: {value: null}});
  const blur = pass(`uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;
    c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`, {t: {value: null}, d: {value: new THREE.Vector2()}});
  const fin = pass(`uniform sampler2D t,b;uniform vec3 uDkC;uniform float uDk,uUnder;varying vec2 vUv;
void main(){vec3 c=texture2D(t,vUv).rgb,bl=texture2D(b,vUv).rgb;
  c+=bl*${LOOK.bloom.toFixed(2)};
  c=pow(max(c,0.),vec3(1./2.2));
  c=mix(c,uDkC,uDk*clamp(1.2-dot(c,vec3(.33))*.5,0.,1.));   /* 夜：暗さの色をかさねる（とても明るい所＝月・星・ほたるは、のこる） */
  float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,${LOOK.sat.toFixed(2)});c=(c-.5)*${LOOK.contrast.toFixed(2)}+.5;
  vec2 q=vUv-.5;c*=1.-${LOOK.vig.toFixed(2)}*smoothstep(.25,.85,dot(q,q)*2.);
  c=mix(c,c*vec3(.55,.8,1.)+vec3(0.,.03,.08),uUnder);
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`, {t: {value: null}, b: {value: null}, uDkC: {value: new THREE.Color()}, uDk: {value: 0}, uUnder: {value: 0}});
  function resize(w, h, samples) {
    for (const r of [main, a, b]) if (r) r.dispose();
    main = new THREE.WebGLRenderTarget(w, h, {type, samples, depthBuffer: true});
    const o = {type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter};
    a = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), o);
    b = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), o);
  }
  const draw = (rt, s) => { renderer.setRenderTarget(rt); renderer.render(s, cam); };
  // scenes：[世界, 手に持った物]。あとの物は、奥行きをけしてから上に描く
  function render(scene, camera, over, o) {
    renderer.setRenderTarget(main); renderer.autoClear = true; renderer.render(scene, camera);
    stats.tris = renderer.info.render.triangles; stats.calls = renderer.info.render.calls;
    if (over) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(over, camera); renderer.autoClear = true; }
    bright.m.uniforms.t.value = main.texture; draw(a, bright.s);
    for (let i = 0; i < 2; i++) {
      blur.m.uniforms.t.value = a.texture; blur.m.uniforms.d.value.set((1 + i) / a.width, 0); draw(b, blur.s);
      blur.m.uniforms.t.value = b.texture; blur.m.uniforms.d.value.set(0, (1 + i) / a.height); draw(a, blur.s);
    }
    const f = fin.m.uniforms; f.t.value = main.texture; f.b.value = a.texture; f.uDk.value = o.dk; f.uDkC.value.copy(o.dkc); f.uUnder.value = o.under ? 1 : 0;
    draw(null, fin.s);
  }
  return {resize, render, stats};
}
