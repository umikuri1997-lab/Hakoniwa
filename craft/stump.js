// 切り株の木（お話の調べ）：切り株 → 芽 → 一枚の葉 → 若木 → 御神木。形は、かんたんな立体（ぶつからない）
import * as THREE from 'three';
import {matcapify} from './gfx.js';
const bark = new THREE.MeshLambertMaterial({color: 0x7a5232}), ring = new THREE.MeshLambertMaterial({color: 0xd9b27c}), moss = new THREE.MeshLambertMaterial({color: 0x5f8a3e});
const leaf = new THREE.MeshLambertMaterial({color: 0x6fbf4a}), leaf2 = new THREE.MeshLambertMaterial({color: 0x4f9b3a}), stone = new THREE.MeshLambertMaterial({color: 0x9a948a});
for (const m of [bark, ring, moss, leaf, leaf2, stone]) matcapify(m);
function add(g, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
export function makeStump(scene, x, y, z) {
  const root = new THREE.Group(); root.position.set(x + 0.5, y, z + 0.5); scene.add(root);
  const body = new THREE.Group(); root.add(body);
  let stage = -1, t = 0;
  function build(s) {
    body.clear();
    // 切り株：ねもとが ひろがる
    add(body, new THREE.CylinderGeometry(0.58, 0.8, 0.62, 14), bark, 0, 0.31, 0);
    add(body, new THREE.CylinderGeometry(0.55, 0.55, 0.04, 14), ring, 0, 0.64, 0);
    add(body, new THREE.TorusGeometry(0.3, 0.015, 6, 16), bark, 0, 0.665, 0).rotation.x = Math.PI / 2;
    add(body, new THREE.SphereGeometry(0.2, 8, 6), moss, 0.4, 0.58, 0.18, 1, 0.45, 1);
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.5; add(body, new THREE.CylinderGeometry(0.1, 0.2, 0.22, 6), bark, Math.cos(a) * 0.78, 0.08, Math.sin(a) * 0.78, 1, 1, 1).rotation.z = Math.cos(a) * 0.5; }
    if (s >= 1) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add(body, new THREE.SphereGeometry(0.13, 6, 5), stone, Math.cos(a) * 1.15, 0.08, Math.sin(a) * 1.15, 1, 0.6, 1); }
    if (s === 1) { add(body, new THREE.CylinderGeometry(0.012, 0.016, 0.16, 5), leaf2, 0.1, 0.74, 0.05); add(body, new THREE.SphereGeometry(0.05, 6, 5), leaf, 0.1, 0.84, 0.05, 1.3, 0.8, 1); }
    if (s === 2) { add(body, new THREE.CylinderGeometry(0.015, 0.02, 0.3, 5), leaf2, 0.1, 0.8, 0.05); add(body, new THREE.SphereGeometry(0.14, 8, 6), leaf, 0.2, 0.98, 0.05, 1.4, 0.5, 0.9); }
    if (s === 3) { add(body, new THREE.CylinderGeometry(0.05, 0.08, 1.5, 7), bark, 0.05, 1.3, 0); for (let i = 0; i < 6; i++) { const a = i * 1.1; add(body, new THREE.SphereGeometry(0.28, 8, 6), i % 2 ? leaf : leaf2, 0.05 + Math.cos(a) * 0.35, 1.7 + i * 0.12, Math.sin(a) * 0.35, 1.3, 0.55, 1); } }
    if (s >= 4) {
      add(body, new THREE.CylinderGeometry(0.2, 0.4, 3.6, 9), bark, 0, 2.3, 0);
      for (const [dx, dy, dz, r] of [[0, 4.7, 0, 1.7], [1.5, 3.9, 0.3, 1.3], [-1.4, 4.0, -0.4, 1.35], [0.2, 4.0, 1.5, 1.2], [-0.3, 4.1, -1.5, 1.25], [0.6, 5.5, -0.3, 1.0]]) add(body, new THREE.SphereGeometry(r, 10, 8), (dx + dz) > 0.5 ? leaf : leaf2, dx, dy, dz, 1, 0.8, 1);
    }
  }
  function set(s) { if (s === stage) return; stage = s; build(s); body.scale.setScalar(0.01); t = 0; }
  // 育つとき、ふわっと大きくなる。風で、ほんの少しゆれる
  function update(dt, time) { if (t < 1) { t = Math.min(1, t + dt / 1.6); const k = 1 - Math.pow(1 - t, 3); body.scale.setScalar(Math.max(0.01, k * (1 + 0.06 * Math.sin(k * 3.14)))); } body.rotation.z = Math.sin(time * 0.9) * (stage >= 3 ? 0.012 : 0.004); }
  set(0);
  return {set, update, get stage() { return stage; }, x: x + 0.5, y, z: z + 0.5, root};
}
