// はこにわクラフト：ブロックをほる・置く・歩く。
// ふつうのボクセルの作り：区画（16×16）ごとに、見える面だけをメッシュにする・角の暗さ（AO）・DDA でねらうブロック・体の箱で当たり。
import * as THREE from 'three';

const W = 96, H = 48, CH = 16;          // 世界のはば・高さ・区画のはば（ブロック）
const SEA = 13;                          // 水面の高さ
const REACH = 6;                         // とどく長さ（ブロック）
const GRAV = 28, JUMPV = 8.6, WALK = 4.3, SWIM = 2.2;   // 重さ・ジャンプ・歩く速さ（ブロック/秒）
const PW = 0.3, PH = 1.8, EYE = 1.62;    // 体の半はば・高さ・目の高さ
const SAVEKEY = 'hkcraft1';

// ブロック：top/side/bot は面の絵（craft/tex/*.png）。t はほるのにかかる秒。drop はほったときにもらう物（ないときは同じ物）。
const BL = [
  null,
  {n: '草', top: 'grass', side: 'grass_side', bot: 'dirt', t: 0.45, drop: 2},
  {n: '土', all: 'dirt', t: 0.4},
  {n: '石', all: 'granite', t: 1.2},
  {n: '石だたみ', all: 'cobble', t: 1.2},
  {n: '砂利', all: 'gravel', t: 0.5},
  {n: 'あぜ道', all: 'path', t: 0.4},
  {n: 'かわいた土', all: 'dry', t: 0.4},
  {n: '木の板', all: 'planks', t: 0.8},
  {n: '丸太', top: 'logtop', side: 'log', bot: 'logtop', t: 0.9},
  {n: '葉', all: 'leaves', t: 0.15, cut: true},
  {n: 'レンガ', all: 'brick', t: 1},
  {n: '石の床', all: 'stonefloor', t: 1},
  {n: 'ヘリンボーンの床', all: 'herrfloor', t: 0.8},
  {n: 'じゅうたん', all: 'carpet', t: 0.3},
  {n: '水', all: 'water', water: true, t: 0},
];
const GRASS = 1, DIRT = 2, STONE = 3, GRAVEL = 5, PATH = 6, DRY = 7, LOG = 9, LEAF = 10, WATER = 15;
const STACK = 64;                        // ひとまとめの数
const SLOTS = 36;                        // もちもののマス（はじめの9つが下のバー）
// レシピ：in＝いる物と数、out＝できる物と数
const RECIPES = [
  {in: [[LOG, 1]], out: [8, 4]},
  {in: [[STONE, 1]], out: [4, 1]},
  {in: [[4, 4]], out: [12, 4]},
  {in: [[8, 4]], out: [13, 4]},
  {in: [[DRY, 4]], out: [11, 2]},
  {in: [[LEAF, 4]], out: [14, 1]},
];
const opaque = id => id > 0 && !BL[id].cut && !BL[id].water;
const solid = id => id > 0 && !BL[id].water;

const $ = id => document.getElementById(id);
const errBox = $('err');
const showErr = e => { errBox.style.display = 'block'; errBox.textContent = 'エラー：' + (e && (e.stack || e.message) || e); };
addEventListener('error', e => showErr(e.error || e.message));
addEventListener('unhandledrejection', e => showErr(e.reason));

// ---- 世界 ----
const world = new Uint8Array(W * W * H);
const idx = (x, y, z) => (y * W + z) * W + x;
const inW = (x, y, z) => x >= 0 && z >= 0 && x < W && z < W && y >= 0 && y < H;
const get = (x, y, z) => inW(x, y, z) ? world[idx(x, y, z)] : (y < 0 ? STONE : 0);

function hash(x, z, s) { let h = (x * 374761393 + z * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(xi, zi, s), b = hash(xi + 1, zi, s), c = hash(xi, zi + 1, s), d = hash(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z, s) { let t = 0, a = 1, f = 1, n = 0; for (let i = 0; i < 4; i++) { t += vnoise(x * f, z * f, s + i) * a; n += a; a *= 0.5; f *= 2; } return t / n; }

function generate(seed) {
  world.fill(0);
  const hm = new Int16Array(W * W);
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    const base = fbm(x / 40, z / 40, seed);
    const hill = Math.pow(fbm(x / 22, z / 22, seed + 9), 2);
    hm[z * W + x] = Math.max(2, Math.min(H - 12, Math.round(6 + base * 14 + hill * 16)));
  }
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    const h = hm[z * W + x];
    const beach = h <= SEA + 1;
    const dry = fbm(x / 30, z / 30, seed + 50) > 0.6;   // かわいた土の野原
    for (let y = 0; y <= h; y++) {
      let id = STONE;
      if (y === h) id = beach ? PATH : dry ? DRY : GRASS;
      else if (y >= h - 3) id = beach ? PATH : dry ? DRY : DIRT;
      else if (vnoise(x / 5 + y * 3.1, z / 5, seed + 33) > 0.8) id = GRAVEL;   // 石の中の砂利のかたまり
      world[idx(x, y, z)] = id;
    }
    for (let y = h + 1; y <= SEA; y++) world[idx(x, y, z)] = WATER;
  }
  // 木
  for (let z = 3; z < W - 3; z++) for (let x = 3; x < W - 3; x++) {
    const h = hm[z * W + x];
    if (get(x, h, z) !== GRASS || hash(x, z, seed + 77) > 0.012) continue;
    const th = 4 + Math.floor(hash(x, z, seed + 78) * 2);
    for (let y = h + 1; y <= h + th; y++) world[idx(x, y, z)] = LOG;
    for (let dy = -2; dy <= 1; dy++) {
      const r = dy >= 0 ? 1 : 2;
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2 && hash(x + dx, z + dz, seed + dy) < 0.6) continue;
        const X = x + dx, Y = h + th + dy, Z = z + dz;
        if (inW(X, Y, Z) && world[idx(X, Y, Z)] === 0) world[idx(X, Y, Z)] = LEAF;
      }
    }
    if (inW(x, h + th + 2, z)) world[idx(x, h + th + 2, z)] = LEAF;
  }
}

// ---- セーブ（はじめの世界の種と、かえたブロックだけ） ----
let seed = 1, edits = {}, saveT = 0;
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVEKEY) || 'null');
    if (d && d.seed) { seed = d.seed; edits = d.edits || {}; return d; }
  } catch (e) { /* こわれたセーブは使わない */ }
  seed = 1 + Math.floor(Math.random() * 1e6); edits = {};
  return null;
}
function save() {
  saveT = 0;
  try { localStorage.setItem(SAVEKEY, JSON.stringify({seed, edits, p: [pl.x, pl.y, pl.z, yaw, pitch], inv})); } catch (e) { /* いっぱいのときは、のこせない */ }
}

// ---- 3D ----
const cv = $('cv');
const renderer = new THREE.WebGLRenderer({canvas: cv, antialias: false});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const scene = new THREE.Scene();
const SKY = 0x9ccbe8;
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 40, 90);
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 160);
camera.rotation.order = 'YXZ';
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.6));
const sun = new THREE.DirectionalLight(0xfff4e0, 1.5);
sun.position.set(0.5, 1, 0.3);
scene.add(sun);

const texNames = [...new Set(BL.slice(1).flatMap(b => b.all ? [b.all] : [b.top, b.side, b.bot]))];
const tex = {}, mats = {};
function loadTex() {
  const ld = new THREE.TextureLoader();
  return Promise.all(texNames.map(n => new Promise((ok, ng) => ld.load('tex/' + n + '.png', t => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestMipmapLinearFilter;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(32 / t.image.width, 32 / t.image.height);   // 1ブロック＝32ドット
    tex[n] = t; ok();
  }, undefined, () => ng(new Error(n + '.png が読めない'))))));
}
function matFor(n) {
  if (mats[n]) return mats[n];
  const isLeaf = n === 'leaves', isWater = n === 'water';
  return (mats[n] = new THREE.MeshLambertMaterial({
    map: tex[n], vertexColors: true,
    alphaTest: isLeaf ? 0.5 : 0,
    transparent: isWater, opacity: isWater ? 0.72 : 1, depthWrite: !isWater,
    side: isWater ? THREE.DoubleSide : THREE.FrontSide,
  }));
}

// 面：dir＝向き、c＝4つの角（三角は 0,1,2 と 2,1,3）。u・v は絵の向き（世界の座標から）
const FACES = [
  {d: [-1, 0, 0], c: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]], k: 'side', uv: p => [p[2], p[1]]},
  {d: [1, 0, 0], c: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]], k: 'side', uv: p => [-p[2], p[1]]},
  {d: [0, -1, 0], c: [[1, 0, 1], [0, 0, 1], [1, 0, 0], [0, 0, 0]], k: 'bot', uv: p => [p[0], p[2]]},
  {d: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]], k: 'top', uv: p => [p[0], -p[2]]},
  {d: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]], k: 'side', uv: p => [-p[0], p[1]]},
  {d: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], k: 'side', uv: p => [p[0], p[1]]},
];
const AOC = [0.45, 0.62, 0.8, 1];        // 角の暗さ（まわりのふさがりの数 3〜0）
const faceTex = (b, k) => b.all || b[k];

function showFace(id, nb) {
  if (nb === id && (BL[id].cut || BL[id].water)) return false;
  if (BL[id].water) return nb === 0 || BL[nb].cut;
  return !opaque(nb);
}

const NC = W / CH;
const chunks = [];                      // [cx+cz*NC] = Group
function buildChunk(cx, cz) {
  const key = cx + cz * NC;
  if (chunks[key]) { scene.remove(chunks[key]); chunks[key].children.forEach(m => m.geometry.dispose()); }
  const buf = {};
  const x0 = cx * CH, z0 = cz * CH;
  for (let y = 0; y < H; y++) for (let z = z0; z < z0 + CH; z++) for (let x = x0; x < x0 + CH; x++) {
    const id = world[idx(x, y, z)];
    if (!id) continue;
    const b = BL[id];
    const lowTop = b.water && get(x, y + 1, z) !== WATER;
    for (const f of FACES) {
      const nx = x + f.d[0], ny = y + f.d[1], nz = z + f.d[2];
      if (!showFace(id, get(nx, ny, nz))) continue;
      const tn = faceTex(b, f.k);
      const o = buf[tn] || (buf[tn] = {p: [], n: [], u: [], c: [], i: []});
      const base = o.p.length / 3;
      const ao = [];
      // 接する2つの向き
      const ax = f.d[0] ? [1, 2] : f.d[1] ? [0, 2] : [0, 1];
      for (const c of f.c) {
        const px = x + c[0], py = y + (lowTop && c[1] ? 0.88 : c[1]), pz = z + c[2];
        o.p.push(px, py, pz);
        o.n.push(f.d[0], f.d[1], f.d[2]);
        const uv = f.uv([px, py, pz]);
        o.u.push(uv[0], uv[1]);
        // 角の暗さ
        const s = [nx, ny, nz], s1 = s.slice(), s2 = s.slice(), s3 = s.slice();
        const o1 = c[ax[0]] ? 1 : -1, o2 = c[ax[1]] ? 1 : -1;
        s1[ax[0]] += o1; s2[ax[1]] += o2; s3[ax[0]] += o1; s3[ax[1]] += o2;
        const a = opaque(get(...s1)) ? 1 : 0, bb = opaque(get(...s2)) ? 1 : 0, cc = opaque(get(...s3)) ? 1 : 0;
        const lv = a && bb ? 0 : 3 - a - bb - cc;
        ao.push(lv);
        const l = AOC[lv];
        o.c.push(l, l, l);
      }
      if (ao[0] + ao[3] > ao[1] + ao[2]) o.i.push(base, base + 1, base + 3, base, base + 3, base + 2);
      else o.i.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  }
  const g = new THREE.Group();
  for (const tn in buf) {
    const o = buf[tn];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
    geo.setIndex(o.i);
    const m = new THREE.Mesh(geo, matFor(tn));
    if (tn === 'water') m.renderOrder = 1;
    g.add(m);
  }
  chunks[key] = g;
  scene.add(g);
}
function setBlock(x, y, z, id) {
  world[idx(x, y, z)] = id;
  edits[idx(x, y, z)] = id;
  const cx = Math.floor(x / CH), cz = Math.floor(z / CH);
  const todo = new Set([cx + ',' + cz]);
  // さかいのブロックは、となりの区画の面・角の暗さもかわる
  for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
    const X = Math.floor((x + dx) / CH), Z = Math.floor((z + dz) / CH);
    if (X >= 0 && Z >= 0 && X < NC && Z < NC) todo.add(X + ',' + Z);
  }
  for (const k of todo) { const [a, b] = k.split(',').map(Number); buildChunk(a, b); }
  saveT = saveT || 1;
}

// ねらっているブロックのわく
const hl = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({color: 0x2a2020}));
hl.visible = false;
scene.add(hl);

// ---- 自分 ----
const pl = {x: W / 2, y: 30, z: W / 2, vx: 0, vy: 0, vz: 0, ground: false};
let yaw = 0, pitch = 0;
function spawn() {
  // まん中から外へ、草の上（木と水の上でない所）をさがす
  const top = (x, z) => { let y = H - 1; while (y > 0 && !solid(get(x, y, z))) y--; return y; };
  let x = W >> 1, z = W >> 1;
  search: for (let r = 0; r < W / 2; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const X = (W >> 1) + dx, Z = (W >> 1) + dz;
    if (get(X, top(X, Z), Z) === GRASS) { x = X; z = Z; break search; }
  }
  pl.x = x + 0.5; pl.z = z + 0.5; pl.y = top(x, z) + 1; pl.vx = pl.vy = pl.vz = 0;
}
function hitsAt(x, y, z) {
  const x0 = Math.floor(x - PW), x1 = Math.floor(x + PW), y0 = Math.floor(y), y1 = Math.floor(y + PH - 0.001), z0 = Math.floor(z - PW), z1 = Math.floor(z + PW);
  for (let Y = y0; Y <= y1; Y++) for (let Z = z0; Z <= z1; Z++) for (let X = x0; X <= x1; X++) {
    if (X < 0 || Z < 0 || X >= W || Z >= W) return true;
    if (solid(get(X, Y, Z))) return true;
  }
  return false;
}
const inWater = () => get(Math.floor(pl.x), Math.floor(pl.y + 0.4), Math.floor(pl.z)) === WATER;

const keys = {};
const mv = {x: 0, z: 0};               // スティック（-1〜1）
let jumpHeld = false;
function step(dt) {
  const wet = inWater();
  let fx = mv.x, fz = mv.z;
  if (keys.KeyW) fz += 1; if (keys.KeyS) fz -= 1; if (keys.KeyA) fx -= 1; if (keys.KeyD) fx += 1;
  const len = Math.hypot(fx, fz); if (len > 1) { fx /= len; fz /= len; }
  const sp = wet ? SWIM : WALK;
  const sn = Math.sin(yaw), cs = Math.cos(yaw);
  // 前は -z（カメラの向き）
  const tx = (fx * cs - fz * sn) * sp, tz = (-fx * sn - fz * cs) * sp;
  const k = pl.ground || wet ? 1 : 0.35;   // 空中は少しだけ向きをかえられる
  pl.vx += (tx - pl.vx) * Math.min(1, 12 * k * dt);
  pl.vz += (tz - pl.vz) * Math.min(1, 12 * k * dt);
  const jump = jumpHeld || keys.Space;
  if (wet) {
    pl.vy -= GRAV * 0.25 * dt; pl.vy = Math.max(pl.vy, -3);
    if (jump) pl.vy = Math.min(pl.vy + 20 * dt, 3.2);
  } else {
    pl.vy -= GRAV * dt; pl.vy = Math.max(pl.vy, -40);
    if (jump && pl.ground) pl.vy = JUMPV;
  }
  // 軸ごとに動かして、ぶつかったら止める
  let nx = pl.x + pl.vx * dt;
  if (hitsAt(nx, pl.y, pl.z)) { nx = pl.x; pl.vx = 0; }
  pl.x = nx;
  let nz = pl.z + pl.vz * dt;
  if (hitsAt(pl.x, pl.y, nz)) { nz = pl.z; pl.vz = 0; }
  pl.z = nz;
  let ny = pl.y + pl.vy * dt;
  pl.ground = false;
  if (hitsAt(pl.x, ny, pl.z)) {
    if (pl.vy < 0) { ny = Math.floor(ny) + 1; pl.ground = true; if (hitsAt(pl.x, ny, pl.z)) ny = pl.y; }
    else ny = pl.y;
    pl.vy = 0;
  }
  pl.y = ny;
  if (pl.y < -10) spawn();
}

// ねらう（Amanatides & Woo の DDA）
function ray() {
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
  const o = camera.position;
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const sx = Math.sign(dir.x), sy = Math.sign(dir.y), sz = Math.sign(dir.z);
  const tdx = Math.abs(1 / dir.x), tdy = Math.abs(1 / dir.y), tdz = Math.abs(1 / dir.z);
  let tx = (sx > 0 ? x + 1 - o.x : o.x - x) * tdx, ty = (sy > 0 ? y + 1 - o.y : o.y - y) * tdy, tz = (sz > 0 ? z + 1 - o.z : o.z - z) * tdz;
  let n = [0, 0, 0], t = 0;
  while (t <= REACH) {
    const id = get(x, y, z);
    if (id && !BL[id].water && inW(x, y, z)) return {x, y, z, n};
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; n = [-sx, 0, 0]; }
    else if (ty < tz) { y += sy; t = ty; ty += tdy; n = [0, -sy, 0]; }
    else { z += sz; t = tz; tz += tdz; n = [0, 0, -sz]; }
  }
  return null;
}

// ---- ほる・置く ----
let aim = null, digging = false, digT = 0, digKey = '';
const prog = $('prog'), progBar = prog.firstChild;
function place() {
  if (!aim) return;
  const x = aim.x + aim.n[0], y = aim.y + aim.n[1], z = aim.z + aim.n[2];
  if (!inW(x, y, z)) return;
  const cur = get(x, y, z);
  if (cur && !BL[cur].water) return;
  const it = inv[sel];
  if (!it) return;
  const id = it.id;
  if (solid(id)) {
    // 自分の体に重なる所には置かない
    if (x + 1 > pl.x - PW && x < pl.x + PW && z + 1 > pl.z - PW && z < pl.z + PW && y + 1 > pl.y && y < pl.y + PH) return;
  }
  setBlock(x, y, z, id);
  if (--it.n <= 0) inv[sel] = null;
  drawBar();
}
function digStep(dt) {
  if (!digging || !aim || aim.y === 0) { digT = 0; prog.style.display = 'none'; return; }
  const key = aim.x + ',' + aim.y + ',' + aim.z;
  if (key !== digKey) { digKey = key; digT = 0; }
  const need = BL[get(aim.x, aim.y, aim.z)].t;
  digT += dt;
  prog.style.display = 'block';
  progBar.style.width = Math.min(100, digT / need * 100) + '%';
  if (digT >= need) {
    // まわりに水があれば、ほった所に水が入る
    const wet = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(d => get(aim.x + d[0], aim.y + d[1], aim.z + d[2]) === WATER);
    const got = get(aim.x, aim.y, aim.z);
    setBlock(aim.x, aim.y, aim.z, wet ? WATER : 0);
    addItem(BL[got].drop || got, 1);
    drawBar();
    digT = 0; digKey = '';
    aim = ray();
  }
}

// ---- 下のバー・もちもの ----
let inv = new Array(SLOTS).fill(null), sel = 0;
const count = id => inv.reduce((a, it) => a + (it && it.id === id ? it.n : 0), 0);
// 入れる：同じ物のまとまりにつめてから、あいたマスへ。入りきらなかった数をかえす
function addItem(id, n) {
  for (const it of inv) if (n > 0 && it && it.id === id && it.n < STACK) { const k = Math.min(n, STACK - it.n); it.n += k; n -= k; }
  for (let i = 0; i < SLOTS && n > 0; i++) if (!inv[i]) { const k = Math.min(n, STACK); inv[i] = {id, n: k}; n -= k; }
  return n;
}
function removeItem(id, n) {
  for (let i = SLOTS - 1; i >= 0 && n > 0; i--) { const it = inv[i]; if (it && it.id === id) { const k = Math.min(n, it.n); it.n -= k; n -= k; if (!it.n) inv[i] = null; } }
}
// 作る：たりるか・入るかをたしかめてから、まとめてへらして入れる
function craft(r) {
  if (r.in.some(([id, n]) => count(id) < n)) return 'lack';
  const save0 = inv.map(it => it && {...it});
  for (const [id, n] of r.in) removeItem(id, n);
  if (addItem(r.out[0], r.out[1]) > 0) { inv = save0; return 'full'; }
  saveT = saveT || 1;
  return 'ok';
}
const iconCache = {};
function icon(id) {
  if (iconCache[id]) return iconCache[id];
  const b = BL[id], c = document.createElement('canvas');
  c.width = c.height = 36;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const img = k => tex[faceTex(b, k)].image;
  // 上の面（ひしがた）
  g.setTransform(0.5, 0.25, -0.5, 0.25, 18, 2); g.drawImage(img('top'), 0, 0, 32, 32, 0, 0, 34, 34);
  // 左の面
  g.setTransform(0.5, 0.25, 0, 0.56, 1, 10.5); g.drawImage(img('side'), 0, 0, 32, 32, 0, 0, 34, 34);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 34, 34);
  // 右の面
  g.setTransform(0.5, -0.25, 0, 0.56, 18, 19); g.drawImage(img('side'), 0, 0, 32, 32, 0, 0, 34, 34);
  g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(0, 0, 34, 34);
  return (iconCache[id] = c);
}
function iconCopy(id) { const s = icon(id), c = document.createElement('canvas'); c.width = c.height = 36; c.getContext('2d').drawImage(s, 0, 0); return c; }
function slotEl(it, on) {
  const d = document.createElement('div');
  d.className = 'slot' + (on ? ' on' : '');
  if (it) {
    d.appendChild(iconCopy(it.id));
    const n = document.createElement('span'); n.className = 'cnt'; n.textContent = it.n; d.appendChild(n);
  }
  return d;
}
const bar = $('bar');
function drawBar() {
  bar.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const d = slotEl(inv[i], i === sel);
    d.addEventListener('pointerdown', e => { e.stopPropagation(); sel = i; drawBar(); });
    bar.appendChild(d);
  }
  hudText();
  if ($('bag').style.display === 'flex') drawBag();
}
// もちもの：マスをタップしてえらび、べつのマスをタップすると入れかわる
let pick = -1;
function drawBag() {
  const grid = $('grid');
  grid.innerHTML = '';
  inv.forEach((it, i) => {
    const d = slotEl(it, i === pick);
    if (i < 9) d.classList.add('hb');
    d.onclick = () => {
      if (pick < 0) { if (it) pick = i; }
      else { [inv[pick], inv[i]] = [inv[i], inv[pick]]; pick = -1; saveT = saveT || 1; }
      drawBar();
    };
    grid.appendChild(d);
  });
  $('pickName').textContent = pick >= 0 && inv[pick] ? BL[inv[pick].id].n + '（' + inv[pick].n + '）' : '';
  // レシピ：いる物を1つでも持っていたら出す
  const rl = $('recipes');
  rl.innerHTML = '';
  const shown = RECIPES.filter(r => r.in.some(([id]) => count(id) > 0));
  if (!shown.length) { rl.innerHTML = '<p>ブロックをほると、作れる物が出ます。</p>'; return; }
  for (const r of shown) {
    const row = document.createElement('div'); row.className = 'rc';
    row.appendChild(iconCopy(r.out[0]));
    const t = document.createElement('div');
    t.innerHTML = '<b>' + BL[r.out[0]].n + '（' + r.out[1] + '）</b><br>' + r.in.map(([id, n]) => {
      const have = count(id);
      return '<span' + (have < n ? ' class="lack"' : '') + '>' + BL[id].n + '（' + have + '/' + n + '）</span>';
    }).join('　');
    row.appendChild(t);
    const bt = document.createElement('button');
    bt.textContent = 'つくる';
    if (r.in.some(([id, n]) => count(id) < n)) bt.classList.add('lackb');
    bt.onclick = () => {
      const res = craft(r);
      if (res === 'lack') toast('素材が足りません');
      else if (res === 'full') toast('もちものがいっぱいです');
      drawBar();
    };
    row.appendChild(bt);
    rl.appendChild(row);
  }
}
let toastT = 0;
function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.style.display = 'block';
  clearTimeout(toastT); toastT = setTimeout(() => { el.style.display = 'none'; }, 1600);
}
function openBag() { pick = -1; openSheet('bag'); drawBag(); }

// ---- 画面の文 ----
const touchUI = matchMedia('(pointer:coarse)').matches;
function hudText() {
  const it = inv[sel];
  $('hud').innerHTML = '<b>' + (it ? BL[it.id].n + '（' + it.n + '）' : 'なにもない') + '</b><br>' + (touchUI ? '長おし：ほる ／ タップ：置く' : '左クリック長おし：ほる ／ 右クリック：置く');
}
$('howPc').style.display = touchUI ? 'none' : '';
$('howTouch').style.display = touchUI ? '' : 'none';
$('jump').style.display = touchUI ? 'block' : 'none';

let paused = true;
function openSheet(id) { $(id).style.display = 'flex'; paused = true; digging = false; if (document.pointerLockElement) document.exitPointerLock(); }
function closeSheet(id) { $(id).style.display = 'none'; paused = false; last = performance.now(); if (!touchUI) cv.requestPointerLock?.(); }
$('start').onclick = () => closeSheet('help');
$('helpBtn').onclick = () => openSheet('help');
$('bagBtn').onclick = openBag;
$('bagClose').onclick = () => closeSheet('bag');
// おしつづけて、はじめから
{
  const hb = $('hold'), fill = hb.querySelector('i');
  let t0 = 0, raf = 0;
  const tick = () => {
    const p = Math.min(1, (performance.now() - t0) / 1200);
    fill.style.width = p * 100 + '%';
    if (p >= 1) { t0 = 0; fill.style.width = '0'; localStorage.removeItem(SAVEKEY); location.reload(); return; }
    raf = requestAnimationFrame(tick);
  };
  hb.addEventListener('pointerdown', () => { t0 = performance.now(); tick(); });
  const stop = () => { cancelAnimationFrame(raf); fill.style.width = '0'; };
  hb.addEventListener('pointerup', stop); hb.addEventListener('pointerleave', stop); hb.addEventListener('pointercancel', stop);
}

// ---- パソコンの操作 ----
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (/^Digit[1-9]$/.test(e.code)) { sel = +e.code.slice(5) - 1; drawBar(); }
  if (e.code === 'KeyE' && !paused) openBag();
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mousedown', e => {
  if (touchUI || paused) return;
  if (!document.pointerLockElement) { cv.requestPointerLock?.(); return; }
  if (e.button === 0) digging = true;
  if (e.button === 2) place();
});
addEventListener('mouseup', e => { if (e.button === 0) digging = false; });
addEventListener('mousemove', e => {
  if (!document.pointerLockElement || paused) return;
  look(e.movementX * 0.0025, e.movementY * 0.0025);
});
addEventListener('wheel', e => { if (paused) return; sel = (sel + (e.deltaY > 0 ? 1 : 8)) % 9; drawBar(); }, {passive: true});
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && !touchUI && !paused && $('bag').style.display !== 'flex') openSheet('help');
});
function look(dx, dy) {
  yaw -= dx; pitch -= dy;
  pitch = Math.max(-1.55, Math.min(1.55, pitch));
}

// ---- スマホの操作 ----
const stick = $('stick'), knob = stick.firstChild;
let stickId = null, sx0 = 0, sy0 = 0;
const lookT = new Map();                 // 見まわす指：{x,y,t,moved,holdTimer}
const HOLD_MS = 280, TAP_MOVE = 10;
cv.addEventListener('touchstart', e => {
  e.preventDefault();
  if (paused) return;
  for (const t of e.changedTouches) {
    if (t.clientX < innerWidth * 0.45 && stickId === null) {
      stickId = t.identifier; sx0 = t.clientX; sy0 = t.clientY;
      stick.style.left = sx0 + 'px'; stick.style.top = sy0 + 'px'; stick.style.display = 'block';
      knob.style.transform = '';
    } else {
      const o = {x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, t: performance.now(), moved: false, dig: false};
      o.timer = setTimeout(() => { if (!o.moved) { o.dig = true; digging = true; } }, HOLD_MS);
      lookT.set(t.identifier, o);
    }
  }
}, {passive: false});
cv.addEventListener('touchmove', e => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === stickId) {
      let dx = t.clientX - sx0, dy = t.clientY - sy0;
      const r = Math.hypot(dx, dy), R = 40;
      if (r > R) { dx *= R / r; dy *= R / r; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      mv.x = dx / R; mv.z = -dy / R;
    } else if (lookT.has(t.identifier)) {
      const o = lookT.get(t.identifier);
      if (Math.hypot(t.clientX - o.x0, t.clientY - o.y0) > TAP_MOVE) o.moved = true;
      look((t.clientX - o.x) * 0.006, (t.clientY - o.y) * 0.006);
      o.x = t.clientX; o.y = t.clientY;
    }
  }
}, {passive: false});
function touchEnd(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === stickId) { stickId = null; mv.x = mv.z = 0; stick.style.display = 'none'; }
    const o = lookT.get(t.identifier);
    if (o) {
      clearTimeout(o.timer);
      if (o.dig) digging = [...lookT.values()].some(p => p !== o && p.dig);
      else if (!o.moved && e.type === 'touchend') { aim = ray(); place(); }
      lookT.delete(t.identifier);
    }
  }
}
cv.addEventListener('touchend', touchEnd);
cv.addEventListener('touchcancel', touchEnd);
const jb = $('jump');
jb.addEventListener('touchstart', e => { e.preventDefault(); jumpHeld = true; }, {passive: false});
jb.addEventListener('touchend', () => { jumpHeld = false; });
jb.addEventListener('touchcancel', () => { jumpHeld = false; });

// ---- まわす ----
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

let last = performance.now(), acc = 0;
const DT = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  let el = Math.min(0.1, (now - last) / 1000); last = now;
  if (!paused) {
    acc += el;
    while (acc >= DT) { step(DT); acc -= DT; }
  }
  camera.position.set(pl.x, pl.y + EYE, pl.z);
  camera.rotation.set(pitch, yaw, 0);
  aim = paused ? null : ray();
  if (!paused) digStep(el);
  if (aim) { hl.visible = true; hl.position.set(aim.x + 0.5, aim.y + 0.5, aim.z + 0.5); } else hl.visible = false;
  // 水の中は青く
  const under = get(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z)) === WATER;
  scene.fog.color.setHex(under ? 0x3f78a8 : SKY);
  scene.fog.near = under ? 1 : 40; scene.fog.far = under ? 14 : 90;
  if (saveT) { saveT += el; if (saveT > 2) save(); }
  renderer.render(scene, camera);
}

async function boot() {
  const d = load();
  generate(seed);
  for (const k in edits) world[+k] = edits[k];
  await loadTex();
  for (let cz = 0; cz < NC; cz++) for (let cx = 0; cx < NC; cx++) buildChunk(cx, cz);
  if (d && d.p) { [pl.x, pl.y, pl.z, yaw, pitch] = d.p; if (hitsAt(pl.x, pl.y, pl.z)) spawn(); } else spawn();
  if (d && Array.isArray(d.inv) && d.inv.length === SLOTS) inv = d.inv;
  resize();
  drawBar();
  window.CRAFT = {get, setBlock, pl, ray, chunks, world, look, get inv() { return inv; }, addItem, craft, RECIPES, digAt: (x, y, z) => { const got = get(x, y, z); setBlock(x, y, z, 0); addItem(BL[got].drop || got, 1); drawBar(); }};   // たしかめ用
  requestAnimationFrame(frame);
}
boot().catch(showErr);
