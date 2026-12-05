// はこにわクラフトの木・しげみ（1本まるごとのオブジェクト）と、草むら・花。
// 形は、はこにわぐらしの3Dの植物（proto3d/tex/flowers.glb：オーク・実のなる木・枯れ木・ベリーのしげみ・花・草）をそのまま使う。
import * as THREE from 'three';
import {matcapify} from './gfx.js';
import {GLTFLoader} from '../proto3d/vendor/addons/loaders/GLTFLoader.js';
import {mergeVertices} from '../proto3d/vendor/addons/utils/BufferGeometryUtils.js';

const TEXDIR = '../proto3d/tex/';
// 木・しげみ：model＝glb の名前、card＝葉の絵、size＝大きさ（倍）、cells＝幹のブロックの高さ、t＝たおすのにかかる秒、drops＝[もちものの番号, 数]（9 丸太・10 葉・19 枝）
export const TREEKIND = {
  oak: {model: 'oak', card: 'card_oak_leaf', size: 1.5, cells: 3, t: 2.4, drops: [[9, 4], [10, 2], [19, 1]], n: 'オークの木'},
  fruit: {model: 'fruit', card: 'card_oak_leaf', size: 1.5, cells: 3, t: 2.4, drops: [[9, 4], [10, 2], [19, 1]], n: '実のなる木'},
  dead: {model: 'deadtree', card: null, size: 1.4, cells: 3, t: 1.6, drops: [[9, 2], [19, 3]], n: '枯れ木'},
  berry: {model: 'berry', card: 'card_berry_leaf', size: 1.15, cells: 1, t: 0.7, drops: [[10, 2], [19, 1]], n: 'ベリーのしげみ'},
};
// 草花（かざり。ぶつからない）：model・card・size、on＝生える地面（1 草・7 かわいた土）
const PLANTKIND = {
  salvia: {card: 'card_salvia_leaf', size: 1.1, on: 1}, clover: {card: 'card_clover_leaf', size: 1.1, on: 1},
  bellf: {card: 'card_bellf_leaf', petal: 'card_bellf_petal', size: 1.1, on: 1}, lily: {card: 'card_lily_leaf', size: 1.05, on: 1},
  weedc: {card: 'card_weed_leaf', size: 1.2, on: 1}, weed0g: {card: 'card_weed_leaf', size: 1.1, on: 1},
  weed0k: {card: 'card_weeddry_leaf', size: 1.1, on: 7},
};
const FLOWERS = ['salvia', 'clover', 'bellf', 'lily'];
const DECOR = {tuft: 0.2, weed: 0.035, patch: 0.66, flower: 0.3, dry: 0.03};   // 草むら・雑草の割合、花畑になる所（ノイズがこれより上）と、その中の花の割合、かわいた土の枯れ草
const LEAFNRM = 0.7;                     // 葉のノーマルマップの強さ
const LEAFGAIN = 1.35;                   // 葉の明るさ（もとの色の何倍）
const SHAKE = 0.45, FALLSEC = 1.15;      // たたいたときのゆれ（秒）・たおれる時間（秒）
const GROW0 = 0.12;                      // なえの大きさ（もとの木の何倍）
// 形を、三角の色でふたつにわける（ok(r,g,b) が3つの点ともにあう三角 → 2つめ）
function splitBy(g, ok) {
  const C = g.attributes.color, I = g.index ? g.index.array : [...Array(g.attributes.position.count).keys()], a = [], b = [];
  const hit = i => ok(C.getX(i), C.getY(i), C.getZ(i));
  for (let i = 0; i < I.length; i += 3) (hit(I[i]) && hit(I[i + 1]) && hit(I[i + 2]) ? b : a).push(I[i], I[i + 1], I[i + 2]);
  const mk = L => { const n = g.clone(); n.setIndex(L); return n; };
  return [mk(a), mk(b)];
}

export const uTime = {value: 0};
// 風でゆれる：高さ（もとの形の y）の2乗で先ほど大きく。k＝ゆれの大きさ
function windify(m, k, key) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  {vec4 wp0=vec4(position,1.);
   #ifdef USE_INSTANCING
   wp0=instanceMatrix*wp0;
   #endif
   wp0=modelMatrix*wp0;float ph=wp0.x*.7+wp0.z*.9;float hh=max(position.y,0.);
   float sw=sin(uTime*1.7+ph)+.5*sin(uTime*3.1+ph*1.7+position.y*2.);
   transformed.x+=sw*${k.toFixed(4)}*hh*hh;transformed.z+=cos(uTime*1.3+ph*1.3)*${(k * 0.6).toFixed(4)}*hh*hh;}`);
  };
  m.customProgramCacheKey = () => 'wind' + key + k;
  return m;
}
// 木の皮：ゲームの3Dの木の皮の絵（proto3d/tex/m_bark.jpg。1枚で 0.8 ブロック）を、場所から3つの向きの面にはる。頂点の色（茶色）に、絵の明暗をかさねる
const BARKSPAN = 0.8, BARKGAIN = 0.95;
function barkify(m, tex, avg) {
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.uniforms.uBark = {value: tex};
    sh.vertexShader = 'varying vec3 vBP;varying vec3 vBN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP=position;vBN=normal;');
    sh.fragmentShader = 'uniform sampler2D uBark;varying vec3 vBP;varying vec3 vBN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {vec3 a=abs(vBN);vec2 uv=a.y>a.x&&a.y>a.z?vBP.xz:(a.x>a.z?vec2(vBP.z,vBP.y):vec2(vBP.x,vBP.y));uv/=${BARKSPAN.toFixed(2)};
   vec3 t=texture2D(uBark,uv).rgb;diffuseColor.rgb*=mix(vec3(1.),t/${avg.toFixed(3)},${BARKGAIN.toFixed(2)});}`);
  };
  m.customProgramCacheKey = () => 'bark' + (pk ? pk.call(m) : '');
  return m;
}
// 板の裏も、表と同じ向きの光にする（裏が黒くならない）
function noFlip(m) {
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;\n#ifdef USE_NORMALMAP_TANGENTSPACE\nmat3 tbn=getTangentFrame(-vViewPosition,normal,vNormalMapUv);\n#endif\n'); };
  m.customProgramCacheKey = () => 'nf' + (pk ? pk.call(m) : '');
  return m;
}

// 海ぞこの草：生える所（ノイズの値）・その中で生える割合・大きさ（草むらの何倍）
export const SEAWEED = {patch: 0.52, rate: 0.3, size: 2.2};
export async function makeTrees(ctx) {
  const {scene, get, solid, hash, fbm, W, H, CH} = ctx;
  const gltf = await new GLTFLoader().loadAsync(TEXDIR + 'flowers.glb');
  const texs = {};
  const tex = async n => texs[n] || (texs[n] = new THREE.TextureLoader().loadAsync(TEXDIR + n + '.png').then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }));
  const geoOf = (name, size, smooth) => {
    const o = gltf.scene.getObjectByName(name);
    if (!o) return null;
    let g = o.geometry.clone();
    g.deleteAttribute('_mat');
    g.scale(size, size, size);
    if (smooth) { g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); }
    g.computeVertexNormals();
    return g;
  };
  // 葉のかたまりは、まん中から外へ向く向きで光をあてる（1まい1まいの板の向きだと、ざらざらに見える）
  const puff = (g, mix) => {
    g.computeBoundingBox();
    const c = g.boundingBox.getCenter(new THREE.Vector3()); c.y -= (g.boundingBox.max.y - g.boundingBox.min.y) * 0.15;
    const P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.set(P.getX(i) - c.x, P.getY(i) - c.y, P.getZ(i) - c.z).normalize();
      N.setXYZ(i, N.getX(i) * (1 - mix) + v.x * mix, Math.abs(N.getY(i)) * (1 - mix) + v.y * mix, N.getZ(i) * (1 - mix) + v.z * mix);
    }
    return g;
  };
  // 葉・花びらの板：絵といっしょのノーマルマップ（<絵>_n.png）で、葉脈やふくらみに光をあてる
  const nrm = n => new THREE.TextureLoader().loadAsync(TEXDIR + n + '_n.png').then(t => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; }, () => null);
  const leafMat = (map, wind, key, normalMap) => noFlip(windify(new THREE.MeshLambertMaterial({vertexColors: true, color: new THREE.Color(LEAFGAIN, LEAFGAIN, LEAFGAIN * 0.92), map, normalMap: normalMap || null, normalScale: new THREE.Vector2(LEAFNRM, LEAFNRM), alphaTest: 0.5, side: THREE.DoubleSide}), wind, key));
  const depthMat = map => new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5, side: THREE.DoubleSide});

  // ---- 木・しげみ ----
  const barkTex = await new THREE.TextureLoader().loadAsync('../proto3d/tex/m_bark.jpg'); barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping; barkTex.colorSpace = THREE.SRGBColorSpace; barkTex.anisotropy = 8;
  const barkAvg = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.drawImage(barkTex.image, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const n = d.length / 4 * 255; return Math.pow((0.3 * r + 0.59 * gg + 0.11 * b) / n, 2.2) || 0.4; })();
  const kinds = {};
  for (const k in TREEKIND) {
    const K = TREEKIND[k];
    const trunk = geoOf(K.model, K.size, true), leaf = K.card ? puff(geoOf(K.model + '_leaf', K.size, false), 0.75) : null;
    const map = K.card ? await tex(K.card) : null;
    kinds[k] = {
      trunk, leaf, trunkMat: matcapify(barkify(new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide}), barkTex, barkAvg)),
      leafMat: map && leafMat(map, K.cells > 1 ? 0.0035 : 0.02, k, await nrm(K.card)), depth: map && depthMat(map),
    };
    // ベリーのしげみ：実（青い色の三角）を、べつの形にわける（つんだしげみは、実だけ消す）
    if (k === 'berry') { const [rest, fruit] = splitBy(trunk, (r, g, b) => b > r * 1.6 && b > g * 1.3); kinds[k].trunk = rest; kinds[k].fruit = fruit; }
  }
  const objs = new Map();                  // 木の番号 → {t, g（Group）, shake, fall}
  const anim = new Set();
  function add(t) {
    const K = kinds[t.kind], g = new THREE.Group();
    const a = new THREE.Mesh(K.trunk, K.trunkMat); a.castShadow = a.receiveShadow = true; g.add(a);
    if (K.leaf) { const b = new THREE.Mesh(K.leaf, K.leafMat); b.castShadow = true; b.receiveShadow = true; b.customDepthMaterial = K.depth; g.add(b); }
    let fr = null;
    if (K.fruit) { fr = new THREE.Mesh(K.fruit, K.trunkMat); fr.castShadow = fr.receiveShadow = true; g.add(fr); }
    g.position.set(t.x + 0.5, t.y, t.z + 0.5); g.rotation.order = 'YXZ'; g.rotation.y = t.rot; g.scale.setScalar(t.sc);
    scene.add(g);
    objs.set(t.id, {t, g, fr, shake: 0, fall: -1, dir: 0});
  }
  // なえから育つ：k＝0〜1（1でもとの大きさ）
  function grow(id, k) { const o = objs.get(id); if (o) { o.g.scale.setScalar(o.t.sc * (GROW0 + (1 - GROW0) * k)); ctx.shadowDirty(); } }
  // ベリーの実を出す・消す
  function setFruit(id, on) { const o = objs.get(id); if (o && o.fr && o.fr.visible !== on) { o.fr.visible = on; ctx.shadowDirty(); } }
  // たたいた：ゆれる
  function hit(id) { const o = objs.get(id); if (o && o.fall < 0) { o.shake = SHAKE; anim.add(o); } }
  // たおす：dir（ラジアン。たおれる向き）。おわったら done(木)
  function fell(id, dir, done) { const o = objs.get(id); if (!o || o.fall >= 0) return; o.fall = 0; o.dir = dir; o.done = done; anim.add(o); }
  function update(dt) {
    for (const o of anim) {
      const g = o.g;
      if (o.fall >= 0) {
        o.fall += dt;
        const k = Math.min(1, o.fall / FALLSEC), a = k * k * (Math.PI / 2 - 0.06);   // だんだん速く
        // dir の向きへ、根もとをじくにたおす（Y でまわしたあとの体の向きに直す）
        const rel = o.dir - o.t.rot;
        g.rotation.x = Math.cos(rel) * a; g.rotation.z = -Math.sin(rel) * a;
        if (k >= 1) { scene.remove(g); objs.delete(o.t.id); anim.delete(o); if (o.done) o.done(o.t); }
        ctx.shadowDirty();
      } else {
        o.shake -= dt;
        const s = Math.max(0, o.shake) / SHAKE;
        g.rotation.x = Math.sin(o.shake * 38) * 0.035 * s; g.rotation.z = Math.cos(o.shake * 31) * 0.035 * s;
        if (o.shake <= 0) { g.rotation.x = g.rotation.z = 0; anim.delete(o); }
      }
    }
  }
  // 葉のある高さ（葉をちらす場所）
  const crown = t => { const K = TREEKIND[t.kind]; return K.cells > 1 ? {y: t.y + 2.9 * t.sc, r: 1.5 * t.sc} : {y: t.y + 0.8 * t.sc, r: 0.7 * t.sc}; };

  // ---- 草むら（コードで作る葉のたば）・花・雑草：区画ごとにまとめて描く ----
  const tuftGeo = (() => {
    const p = [], c = [], n = [], idx = [];
    const lo = new THREE.Color(0x74b53c), hi = new THREE.Color(0xd4f47c);
    for (let b = 0; b < 7; b++) {
      const a = b / 7 * 6.283 + (b % 2) * 0.5, r = 0.05 + (b % 3) * 0.05, h = 0.22 + ((b * 37) % 5) * 0.045, w = 0.035, lean = 0.1 + (b % 4) * 0.035;
      const bx = Math.cos(a) * r, bz = Math.sin(a) * r, dx = Math.cos(a + 1.6), dz = Math.sin(a + 1.6), ox = Math.cos(a) * lean, oz = Math.sin(a) * lean;
      const base = p.length / 3;
      const pts = [[bx - dx * w, 0, bz - dz * w, 0], [bx + dx * w, 0, bz + dz * w, 0], [bx - dx * w * 0.7 + ox * 0.4, h * 0.55, bz - dz * w * 0.7 + oz * 0.4, 0.55], [bx + dx * w * 0.7 + ox * 0.4, h * 0.55, bz + dz * w * 0.7 + oz * 0.4, 0.55], [bx + ox, h, bz + oz, 1]];
      for (const q of pts) { p.push(q[0], q[1], q[2]); const col = lo.clone().lerp(hi, q[3]); c.push(col.r, col.g, col.b); n.push(0, 1, 0); }
      idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3, base + 2, base + 3, base + 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setIndex(idx);
    return g;
  })();
  const tuftMat = noFlip(windify(new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide}), 0.9, 'tuft'));
  const plants = {};
  for (const k in PLANTKIND) {
    const K = PLANTKIND[k], parts = [];
    const stem = geoOf(k, K.size, false); if (stem) parts.push({geo: stem, mat: noFlip(windify(new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide}), 0.12, 'stem'))});
    const lf = geoOf(k + '_leaf', K.size, false); if (lf) parts.push({geo: lf, mat: leafMat(await tex(K.card), 0.12, k + 'l', await nrm(K.card))});
    const pt = geoOf(k + '_petal', K.size, false); if (pt) parts.push({geo: pt, mat: leafMat(await tex(K.petal), 0.12, k + 'p', await nrm(K.petal))});
    plants[k] = parts;
  }
  // 地面の草花：そのマスに生えている物（k）と置き方。草むらの多い所は、もう1つ（k2）。lite＝かるい画質（花・雑草を半分に）
  function landDecor(x, y, z, id, seed, lite) {
    if ((id !== 1 && id !== 7) || get(x, y + 1, z)) return null;
    const pk = ctx.planted && ctx.planted(x, z);   // うえた花
    if (pk) return {k: pk, px: x + 0.5, pz: z + 0.5, rot: hash(x, z, seed + 302), s: 1, flower: true};
    const r = hash(x, z, seed + 301), r2 = hash(x, z, seed + 302), r3 = hash(x, z, seed + 303);
    const px = x + 0.2 + r2 * 0.6, pz = z + 0.2 + r3 * 0.6;
    if (id === 7) return r < DECOR.dry ? {k: 'weed0k', px, pz, rot: r2, s: 0.85 + r3 * 0.4} : null;
    if (fbm(x / 9, z / 9, seed + 200) > DECOR.patch && r < DECOR.flower * (lite ? 0.5 : 1)) return {k: FLOWERS[Math.floor(hash(Math.floor(x / 7), Math.floor(z / 7), seed + 210) * FLOWERS.length)], px, pz, rot: r2, s: 0.8 + r3 * 0.45, flower: true};
    if (r < DECOR.weed * (lite ? 0.5 : 1)) return {k: r2 < 0.5 ? 'weedc' : 'weed0g', px, pz, rot: r3, s: 0.85 + r2 * 0.4};
    if (r > 1 - DECOR.tuft) return {k: 'tuft', px, pz, rot: r2, s: 0.8 + r3 * 0.9, k2: r > 1 - DECOR.tuft * 0.4 ? [x + 0.2 + r3 * 0.6, z + 0.2 + r * 0.6, r3, 0.7 + r2 * 0.6] : null};
    return null;
  }
  const decor = [];                        // [cx+cz*NC] = Group
  const NC = W / CH, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function buildDecor(cx, cz, seed, lite) {
    const key = cx + cz * NC;
    if (decor[key]) { scene.remove(decor[key]); decor[key].children.forEach(m => m.dispose()); }
    const L = {};                          // しゅるい → [行列]
    const put = (k, x, y, z, r, s) => { Q.setFromAxisAngle(UP, r * 6.283); (L[k] = L[k] || []).push(new THREE.Matrix4().compose(V.set(x, y, z), Q, S.set(s, s, s))); };
    for (let z = cz * CH; z < cz * CH + CH; z++) for (let x = cx * CH; x < cx * CH + CH; x++) {
      let y = H - 1; while (y > 0 && !get(x, y, z)) y--;
      const id = get(x, y, z);
      if (id === 15) {
        // 海ぞこ・湖のそこの草（砂・砂利の上、水の深さ2から）
        let d = 0; while (y > 0 && get(x, y, z) === 15) { y--; d++; }
        const bed = get(x, y, z);
        if (d >= 2 && (bed === 17 || bed === 5) && fbm(x / 8, z / 8, seed + 311) > SEAWEED.patch && hash(x, z, seed + 310) < SEAWEED.rate) {
          const r2 = hash(x, z, seed + 302), r3 = hash(x, z, seed + 303);
          put('tuft', x + 0.2 + r2 * 0.6, y + 1, z + 0.2 + r3 * 0.6, r2, Math.min(d * 1.6, SEAWEED.size + r3 * SEAWEED.size));
          put('tuft', x + 0.2 + r3 * 0.6, y + 1, z + 0.2 + r2 * 0.6, r3, Math.min(d * 1.2, SEAWEED.size * 0.6 + r2 * SEAWEED.size));
        }
        continue;
      }
      const d = landDecor(x, y, z, id, seed, lite);
      if (!d || ctx.mowed(x, z)) continue;
      put(d.k, d.px, y + 1, d.pz, d.rot, d.s);
      if (d.k2) put('tuft', d.k2[0], y + 1, d.k2[1], d.k2[2], d.k2[3]);
    }
    const g = new THREE.Group();
    for (const k in L) {
      const parts = k === 'tuft' ? [{geo: tuftGeo, mat: tuftMat}] : plants[k];
      for (const pt of parts) {
        const im = new THREE.InstancedMesh(pt.geo, pt.mat, L[k].length);
        L[k].forEach((m, i) => im.setMatrixAt(i, m));
        im.receiveShadow = true;
        g.add(im);
      }
    }
    decor[key] = g; scene.add(g);
  }
  return {add, hit, fell, update, crown, buildDecor, landDecor, grow, setFruit, objs, uTime, plants};
}
