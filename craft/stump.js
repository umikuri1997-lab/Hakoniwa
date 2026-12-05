// 切り株の木（お話の調べ）：切り株 → 芽 → 一枚の葉 → 若木 → 御神木。形は、かんたんな立体（ぶつからない）
import * as THREE from 'three';
import {GLTFLoader} from '../proto3d/vendor/addons/loaders/GLTFLoader.js';
import {matcapify} from './gfx.js';
// 形は、ゲームの3Dの御神木（tools/art/models/tripo/sacred_stump.glb を tools/craft/make_sacred.py で5つの段階にわけた craft/sacred/stages.glb）。木の皮・葉の絵はモデルのもの
const stone = new THREE.MeshLambertMaterial({color: 0x9a948a});
let MODEL = null, TEXMAT = null;
export async function loadStump(base) {
  const gl = await new GLTFLoader().loadAsync(base + 'sacred/stages.glb'); MODEL = {};
  gl.scene.traverse(o => { if (o.isMesh && /^stage\d$/.test(o.parent && o.parent.name !== 'Scene' ? o.parent.name : o.name) || (o.isMesh && /^stage\d$/.test(o.name))) { const k = /^stage\d$/.test(o.name) ? o.name : o.parent.name; MODEL[k] = o; } });
  const map = Object.values(MODEL)[0].material.map; if (map) map.colorSpace = THREE.SRGBColorSpace;
  TEXMAT = new THREE.MeshLambertMaterial({map, side: THREE.DoubleSide, alphaTest: 0.01});
  for (const k in MODEL) { MODEL[k].geometry.computeVertexNormals(); MODEL[k].geometry.computeBoundingBox(); }
}
export function makeStump(scene, x, y, z) {
  const root = new THREE.Group(); root.position.set(x + 0.5, y, z + 0.5); scene.add(root);
  const body = new THREE.Group(); root.add(body);
  let stage = -1, t = 0, topY = 2.6;
  function build(s) {
    body.clear();
    const M = MODEL['stage' + Math.min(4, s)], m = new THREE.Mesh(M.geometry, TEXMAT); m.castShadow = m.receiveShadow = true; body.add(m);
    topY = M.geometry.boundingBox.max.y + 0.3;
    if (s >= 1) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2, q = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), stone); q.position.set(Math.cos(a) * 1.45, 0.07, Math.sin(a) * 1.45); q.scale.y = 0.6; body.add(q); }
  }
  function set(s) { if (s === stage) return; stage = s; build(s); body.scale.setScalar(0.01); t = 0; }
  // 育つとき、ふわっと大きくなる。風で、ほんの少しゆれる
  function update(dt, time) { if (t < 1) { t = Math.min(1, t + dt / 1.6); const k = 1 - Math.pow(1 - t, 3); body.scale.setScalar(Math.max(0.01, k * (1 + 0.06 * Math.sin(k * 3.14)))); } body.rotation.z = Math.sin(time * 0.9) * (stage >= 3 ? 0.008 : 0.002); }
  // ヌシのかけら：御神木の上に、3つの光る結晶がまわる／glow：木が光る（1 かけらがそろった・2 ヌシ様が帰った）
  const shards = new THREE.Group(); root.add(shards); let gl = 0;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  { const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.35, 'rgba(255,225,150,0.45)'); gr.addColorStop(1, 'rgba(255,210,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const glowMat = new THREE.SpriteMaterial({map: new THREE.CanvasTexture(cv), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending});
  const halo = new THREE.Sprite(glowMat); halo.scale.set(11, 11, 1); halo.position.y = 3.5; root.add(halo);
  function setShards(n) {
    shards.clear();
    const col = [0x8fe07a, 0xff9ac8, 0xffe27a];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({color: col[i]})); m.scale.y = 1.5; m.userData.a = i / 3 * 6.283; shards.add(m); }
  }
  function glow(k) { gl = k; }
  set(0);
  return {set, update, setShards, glow, get stage() { return stage; }, x: x + 0.5, y, z: z + 0.5, root};
}
