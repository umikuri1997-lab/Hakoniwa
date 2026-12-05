// はこにわクラフトの雨：自分のまわりの箱の中に、雨のすじを落とす（場所はシェーダーで動かすので、毎コマの計算はない）。
// 屋根や洞窟の下では見せない（自分の上がふさがっているとき、うすくする）。
import * as THREE from 'three';

const RAIN = {
  n: 2600,                               // すじの数
  box: 26, hgt: 18,                      // 箱のはば・高さ（ブロック。自分がまん中）
  fall: 17,                              // 落ちる速さ（ブロック/秒）
  len: 0.55,                             // すじの長さ（ブロック）
  wind: [0.12, 0.05],                    // 横へながれる量（落ちる1ブロックあたり）
  alpha: 0.42,                           // こさ
};
export function makeRain(scene) {
  const p = new Float32Array(RAIN.n * 2 * 3), o = new Float32Array(RAIN.n * 2 * 4);
  for (let i = 0; i < RAIN.n; i++) {
    const x = Math.random() * RAIN.box, z = Math.random() * RAIN.box, ph = Math.random() * RAIN.hgt, sp = 0.85 + Math.random() * 0.3;
    for (let e = 0; e < 2; e++) { o.set([x, z, ph, sp], (i * 2 + e) * 4); p.set([0, e, 0], (i * 2 + e) * 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('aO', new THREE.BufferAttribute(o, 4));
  const u = {uT: {value: 0}, uC: {value: new THREE.Vector3()}, uK: {value: 0}, uCol: {value: new THREE.Color(0xdfe8f4)}};
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: `uniform float uT;uniform vec3 uC;attribute vec4 aO;varying float vA;
const float B=${RAIN.box.toFixed(1)},HG=${RAIN.hgt.toFixed(1)},F=${RAIN.fall.toFixed(1)},L=${RAIN.len.toFixed(2)};const vec2 WD=vec2(${RAIN.wind[0]},${RAIN.wind[1]});
void main(){float y=HG-mod(aO.z+uT*F*aO.w,HG);
  vec2 xz=mod(aO.xy-uC.xz+B*.5+WD*y,B)-B*.5;
  vec3 w=vec3(uC.x+xz.x,uC.y-HG*.35+y+position.y*L,uC.z+xz.y)+vec3(WD.x,0.,WD.y)*position.y*L;
  float d=length(xz)/(B*.5);vA=(1.-smoothstep(.55,1.,d))*(.55+.45*position.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: 'uniform float uK;uniform vec3 uCol;varying float vA;void main(){float a=vA*uK*' + RAIN.alpha.toFixed(2) + ';if(a<.01)discard;gl_FragColor=vec4(uCol,a);}',
  });
  const mesh = new THREE.LineSegments(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 3;
  scene.add(mesh);
  // k：雨のつよさ（0〜1）・cover：自分の上がふさがっている（0〜1）・lit：明るさ（夜は暗く）
  function update(cam, k, now, cover, lit) {
    u.uT.value = now / 1000; u.uC.value.copy(cam.position);
    u.uK.value = k * (1 - cover);
    u.uCol.value.setRGB(0.6 + 0.3 * lit, 0.66 + 0.3 * lit, 0.75 + 0.22 * lit);
    mesh.visible = u.uK.value > 0.01;
  }
  return {update};
}
