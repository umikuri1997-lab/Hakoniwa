// はこにわクラフトの夜：コワイノ（影）が、はじめの場所へ歩いてくる。せいれいをおそい、壁をこわす。
// 数字は、はこにわぐらしの実数（js/night.js の EN・waveFor・罠）。この世界に合わせて Claude が置いた数字には「Claude」と書いた。
import * as THREE from 'three';
import {GLTFLoader} from '../proto3d/vendor/addons/loaders/GLTFLoader.js';
import {E15} from './story.js';

// コワイノ：hp・hit＝[火のせいれいが受ける・ほかのせいれいが受ける]おなかのへり（もとの hitF・hitN の1/10）・pw＝追いはらったときのパワー・sp＝歩く速さ（ブロック/秒）
// sp・brk（壁をこわす速さ・1秒）・ハヤカゲとカタカゲの hit は Claude が置いた
export const EN = {
  basic: {n: 'コカゲ', hp: 100, hit: [8, 12], pw: 4, sp: 1.3, brk: 1.5, size: 1, h: 0.9},
  fast: {n: 'ハヤカゲ', hp: 50, hit: [6, 10], pw: 3, sp: 2.6, brk: 1, size: 0.75, h: 0.96},
  brute: {n: 'カタカゲ', hp: 100, hit: [14, 20], pw: 6, sp: 1.2, brk: 2, size: 1.3, h: 1.5},
  // オオカゲ：hp 600・おなか 6/8（もとの hitF・hitN）・壁は2・パワー20。sp は もとの .84（コカゲ .8 → 1.3 と同じ割合）。形は、ボスのモデルがまだないので、カタカゲのモデルを大きく・色をこく
  // 最後の夜に出る物（hp・パワーはもとの数字。おなかのへり・速さ・壁をこわす速さは Claude：カベクダキは壁を3倍）
  breaker: {n: 'カベクダキ', hp: 90, hit: [8, 12], pw: 5, sp: 1.3, brk: 4.5, size: 1.1, h: 1.0},
  trapper: {n: 'ワナクイ', hp: 80, hit: [8, 12], pw: 5, sp: 1.45, brk: 1.5, size: 0.95, h: 0.95},
  boss2: {n: 'ヨルノオオカゲ', hp: 1100, hit: [8, 10], pw: 30, sp: 1.45, brk: 2, size: 2.6, h: 3.8, model: 'brute'},
  boss: {n: 'オオカゲ', hp: 600, hit: [6, 8], pw: 20, sp: 1.35, brk: 2, size: 2.2, h: 3.2, model: 'brute'},
};
// 形は、はこにわぐらしの3Dのコワイノ（tools/art/kowaino3d/models/kg_<名前>.glb をそのまま）。色は、絵に写すときの色（kowaino_paint.py の labcol・目）。
// 色わけの名前（マテリアル）：cloth 布・under・red 裏地・face 顔・deco かざり・pom ぽんぽん・hand 手・sleeve そで
const PAINT = {
  basic: {cloth: '#6f6487', under: '#2c2440', red: '#2c2440', face: '#241c33', deco: '#b9aab6', pom: '#c8bcc8', hand: '#241c33', sleeve: '#6f6487', eye: '#c2afae', ex: 0.085, ez: 0.52},
  fast: {cloth: '#5e5480', under: '#1f1a33', red: '#1f1a33', face: '#1f1a33', deco: '#5b7fae', pom: '#5b7fae', hand: '#8a84b4', sleeve: '#5e5480', eye: '#a9c4e0', ex: 0.085, ez: 0.52},
  boss: {cloth: '#2a2438', under: '#120d1c', red: '#120d1c', face: '#0d0a14', deco: '#8a2a3a', pom: '#8a2a3a', hand: '#3a2f4a', sleeve: '#2a2438', eye: '#ff6a5a', ex: 0.085, ez: 0.52},
  breaker: {cloth: '#5e5474', under: '#1d1729', red: '#1d1729', face: '#1d1729', deco: '#8c8496', pom: '#8c8496', hand: '#8c80a0', sleeve: '#5e5474', eye: '#c2afae', ex: 0.085, ez: 0.52},
  trapper: {cloth: '#3e3654', under: '#171223', red: '#171223', face: '#171223', deco: '#c4b2b0', pom: '#c4b2b0', hand: '#171223', sleeve: '#3e3654', eye: '#c2afae', ex: 0.085, ez: 0.52},
  boss2: {cloth: '#1c2238', under: '#0a0e1c', red: '#0a0e1c', face: '#070a14', deco: '#6a8ad8', pom: '#6a8ad8', hand: '#2a3250', sleeve: '#1c2238', eye: '#e8f0ff', ex: 0.085, ez: 0.52},
  brute: {cloth: '#4a4262', under: '#1b1628', red: '#1b1628', face: '#1b1628', deco: '#968a9e', pom: '#968a9e', hand: '#8c80a0', sleeve: '#4a4262', eye: '#c2afae', ex: 0.085, ez: 0.52},
};
const HIT_EVERY = 3;                     // せいれいをおそう間かく（秒。Claude）
const FAINT_HUN = 10;                    // おなかがこれより少なくなると、たおれる（Claude）
const FAINT_SEC = 45;
const TRAP = {dmg: 5, every: 8.3};       // とげの罠：10分ごとに5（時計の分を秒に）
// 壁などの じょうぶさ（もとの hp）。コワイノが こわせる物
export function breakables(ID) { return {[ID.HWALL]: 30, [ID.LOGWALL]: 50, [ID.PLASTER]: 48, [ID.YOZORA]: 48, [ID.FENCE]: 20, [ID.GATE]: 20, [ID.DOOR]: 20, [ID.YDOOR]: 20, [ID.PANE]: 20, 8: 30}; }
// 光：[いりょく・止める秒・まわり（ブロック）・つぎまで（秒）]。いりょくは もとの 10・14・18・22。まわりは Claude
export const LIGHT = [[10, 2.5, 0.8, 10], [14, 3.75, 1.8, 8], [18, 5.25, 2.8, 6.5], [22, 6.75, 3.8, 5]];
const SPAWN_FROM = 22.5, SPAWN_TO = 3.5;   // 来る時間（時）。Claude
const wmul = d => 1 + Math.min(1, Math.max(0, (d - 2) / 10));   // 夜の数のふえ方（Claude。もとは 1〜2 の小数）

export function makeNight(c) {
  const {scene, get, solid, inW, W, H, ID, BL} = c;
  const BRK = breakables(ID);
  const enemies = [];
  const brkHp = new Map();               // こわしかけの壁（マス → のこり）
  const trapT = new Map();               // とげの罠ごとの間かく
  let plan = null, planDay = -1, hurt = 0, kills = 0, wasNight = false, rings = [];
  const st = c.state;                    // st.nights・st.kills・st.enemy
  const hourPhase = h => h >= 20 ? h - 20 : h + 4;   // 20時＝0 … 6時＝10
  const isNight = () => { const h = c.hour(); return h >= 20 || h < 6; };
  const active = () => enemies.length > 0 || (plan && plan.list.some(q => !q.done));

  // ---- 姿：3Dのコワイノ（load でそろえる） ----
  const models = {};
  const barGeo = new THREE.PlaneGeometry(1, 0.1);
  async function load(base) {
    const L = new GLTFLoader();
    await Promise.all(Object.keys(EN).map(async type => {
      const gl = await L.loadAsync(base + 'kg_' + (EN[type].model || type) + '.glb'), P = PAINT[type], model = gl.scene, root = new THREE.Group(); root.add(model);   // root：モデルの外（目は、ここにつける）
      // モデルに法線がないので、面ごとの光（flatShading）
      model.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshLambertMaterial({color: new THREE.Color(P[o.material.name] || P.cloth), emissive: 0x0c0818, flatShading: true, side: THREE.DoubleSide}); o.castShadow = true; o.receiveShadow = true; } });
      const box = new THREE.Box3().setFromObject(root), H0 = box.max.y, k = EN[type].h / H0;
      // 目：顔の前の面に、うすい色のたての だ円（モデルに目がないので）
      const ray = new THREE.Raycaster(), eyes = [];
      root.updateMatrixWorld(true);
      for (const sx of [-1, 1]) {
        ray.set(new THREE.Vector3(P.ex * H0 * sx, P.ez * H0, 1), new THREE.Vector3(0, 0, -1));
        const hit = ray.intersectObject(model, true)[0];   // 顔のモデルにだけあてる（先につけた目にはあてない）
        const e = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(P.eye)}));
        e.scale.set(0.03 * H0, 0.075 * H0, 0.012 * H0); e.position.set(P.ex * H0 * sx, P.ez * H0, hit ? hit.point.z + 0.002 * H0 : 0.05 * H0); root.add(e); eyes.push(e);
      }
      models[type] = {root, k};
    }));
  }
  function mesh(type) {
    const g = new THREE.Group(), body = new THREE.Group(), M = models[type], m = M.root.clone(true);
    m.scale.setScalar(M.k); body.add(m); g.add(body);
    m.traverse(o => { if (o.isMesh && o.material.emissive) o.material = o.material.clone(); });   // 1体ごとの材質（ぶつかったとき、その1体だけ白くひかる）
    const bar = new THREE.Group(), back = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({color: 0x1a1020, depthTest: false, transparent: true})), fill = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({color: 0xff6a5a, depthTest: false, transparent: true}));
    back.renderOrder = 20; fill.renderOrder = 21; fill.position.z = 0.001; bar.add(back, fill); bar.position.y = EN[type].h + 0.3; bar.visible = false; g.add(bar);
    return {g, body, bar, fill};
  }

  // ---- 道：壁は こわして通る（こわす手間を、歩く手間にかえる）。ふさがった所は とおれない ----
  const furnBlock = (x, y, z) => c.furn.blockAt(x, y, z);
  const wetAt = (x, y, z) => get(x, y, z) === ID.WATER;
  const brkAt = (x, y, z) => { const id = get(x, y, z); return BRK[id] != null && !furnBlock(x, y, z) ? BRK[id] : 0; };
  const passCell = (x, y, z) => !solid(get(x, y, z)) && !furnBlock(x, y, z) && !wetAt(x, y, z);
  // (x,z) に、高さ y0 の近くで立てるか：かえすのは {y, brk（こわす所）, cost}
  function cellAt(x, z, y0) {
    if (!inW(x, 0, z)) return null;
    for (const y of [y0, y0 + 1, y0 - 1, y0 - 2, y0 - 3]) {
      if (y < 1 || y > H - 3) continue;
      const fl = get(x, y - 1, z);
      if (!solid(fl) || wetAt(x, y - 1, z) || furnBlock(x, y - 1, z)) continue;
      let cost = 1 + (y > y0 ? 0.6 : 0); const brk = [];
      let ok = true;
      for (let k = 0; k < 2 && ok; k++) {
        if (passCell(x, y + k, z)) continue;
        const hp = brkAt(x, y + k, z);
        if (hp) { brk.push([x, y + k, z]); cost += hp / 6; } else ok = false;
      }
      if (ok) return {y, brk, cost};
    }
    return null;
  }
  const hpush = (Hh, v) => { Hh.push(v); let i = Hh.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (Hh[p][0] <= v[0]) break; Hh[i] = Hh[p]; i = p; } Hh[i] = v; };
  function hpop(Hh) { const top = Hh[0], v = Hh.pop(); if (!Hh.length) return top; let i = 0; for (;;) { let l = i * 2 + 1; if (l >= Hh.length) break; if (l + 1 < Hh.length && Hh[l + 1][0] < Hh[l][0]) l++; if (Hh[l][0] >= v[0]) break; Hh[i] = Hh[l]; i = l; } Hh[i] = v; return top; }
  // A*：(sx,sz,sy) から (tx,tz) のとなり（2マスの高さのちがいまで）へ
  function findPath(sx, sz, sy, tx, tz, ty, lim = 3500) {
    const key = (x, z) => x + z * W, open = [], g = new Map(), prev = new Map(), node = new Map();
    const k0 = key(sx, sz); g.set(k0, 0); node.set(k0, {y: sy, brk: []}); hpush(open, [Math.hypot(sx - tx, sz - tz), sx, sz]);
    let n = 0;
    while (open.length && n++ < lim) {
      const [, x, z] = hpop(open), kk = key(x, z), cur = node.get(kk);
      if (Math.abs(x - tx) <= 1 && Math.abs(z - tz) <= 1 && Math.abs(cur.y - ty) <= 2) {
        const out = []; let q = kk;
        while (q !== k0) { const nd = node.get(q); out.push({x: q % W, z: Math.floor(q / W), y: nd.y, brk: nd.brk}); q = prev.get(q); }
        return out.reverse();
      }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz, nk = key(nx, nz), cd = cellAt(nx, nz, cur.y);
        if (!cd) continue;
        const ng = g.get(kk) + cd.cost;
        if (g.has(nk) && g.get(nk) <= ng) continue;
        g.set(nk, ng); prev.set(nk, kk); node.set(nk, cd); hpush(open, [ng + Math.hypot(nx - tx, nz - tz), nx, nz]);
      }
    }
    return null;
  }

  // ---- 来る：数と種類（もとの waveFor を、この世界の日と せいれいの数で） ----
  // オオカゲの来る日：目標でおしえたあと3日め・たおせなければ3日ごと・たおしたあとは5日ごと（もとの bossNight）。せいれい4人・火のせいれい1人がそろっていること
  function bossNight(d) {
    if (st.bossWarn == null) return false;
    const sps = c.sps();
    if (sps.length < 4 || !sps.some(s => s.el === 'fire')) return false;
    if ((st.bossKills || 0) < 1) return d - st.bossWarn >= 3 && (d - st.bossWarn - 3) % 3 === 0;
    return d - st.ookDay >= 5 && (d - st.ookDay) % 5 === 0;
  }
  function bossDays() {
    if (st.bossWarn == null) return 'オオカゲ：まだ';
    const d = c.day(); let n = 0; for (; n < 40; n++) { const k = d + n; if ((st.bossKills || 0) < 1 ? k - st.bossWarn >= 3 && (k - st.bossWarn - 3) % 3 === 0 : k - st.ookDay >= 5 && (k - st.ookDay) % 5 === 0) break; }
    return (st.bossKills || 0) >= 1 ? 'オオカゲを追いはらった' : n === 0 ? 'オオカゲ：今夜' : 'オオカゲ：あと' + n + '日';
  }
  // 最後の夜：ヌシ様をむかえる目標のあと、finalDay の2日前・1日前に強い影の群れ、finalDay にヨルノオオカゲ（もとの rush と final）
  function finalKind(day) {
    if (st.finalDay == null || st.finalWon || st.cleared || !c.sps().some(s => s.el === 'wood')) return 0;
    const k = st.finalDay - day; return k === 2 ? 1 : k === 1 ? 2 : k === 0 ? 3 : 0;
  }
  function makePlan(day) {
    const first = st.nights === 0, nsp = c.sps().length, fk = finalKind(day);
    let list = [];
    if (first) list = ['basic'];
    else if (day >= 2) {
      const n = Math.floor(nsp * wmul(day));
      for (let i = 0; i < n; i++) list.push(i % 3 === 2 && day >= 4 ? 'fast' : i % 4 === 3 && day >= 6 ? 'brute' : 'basic');
    }
    const span = (SPAWN_TO + 24 - SPAWN_FROM), gap = Math.min(35 / 60, list.length > 1 ? span / (list.length - 1) : 0);   // 来る間かく：もとの min(35, 220/(数-1)) 分
    plan = {day, list: list.map((type, i) => ({type, at: hourPhase(SPAWN_FROM) + i * Math.max(gap, 0.25), done: false}))};
    if (fk) {
      const base = fk === 1 ? ['boss', 'brute', 'brute', 'breaker', 'fast', 'fast'] : fk === 2 ? ['boss', 'brute', 'brute', 'brute', 'breaker', 'breaker', 'trapper', 'fast', 'fast'] : ['boss2', 'boss', ...list, 'brute', 'brute', 'fast', 'fast', 'breaker'];
      const rest = base.filter(t => t !== 'boss' && t !== 'boss2'), gp = (7.5 - 2.5) / Math.max(1, rest.length - 1);
      plan.list = base.map(type => type === 'boss2' ? {type, at: 3.2, done: false} : type === 'boss' ? {type, at: 4.5, done: false} : {type, at: 2.5 + rest.indexOf(type) * 0, done: false});
      let i = 0; for (const q of plan.list) if (q.type !== 'boss' && q.type !== 'boss2') q.at = 2.5 + (i++) * gp;
      plan.list.sort((a, b) => a.at - b.at);
      c.toast(fk === 3 ? '今夜、いちばん大きな影が来る！ 御神木を守りぬこう' : '強い影が、あつまってくる……');
    } else if (bossNight(day)) { plan.list.unshift({type: 'boss', at: 5, done: false}); plan.list.sort((a, b) => a.at - b.at); list.push('boss'); c.toast('今夜は、オオカゲが来る！'); }
    st.nights++; hurt = 0; kills = 0; c.sfx('midnight', 0.5, 1);
    if (!fk && list.length && !list.includes('boss')) c.toast(first ? 'コワイノが来る！ せいれいを まもろう' : 'コワイノが来る！ ' + list.length + 'ひき');
  }
  function spawn(type) {
    const h = c.home();
    for (let t = 0; t < 40; t++) {
      const a = Math.random() * 6.283, r = 22 + Math.random() * 12 - (t > 25 ? 8 : 0), x = Math.floor(h.x + Math.cos(a) * r), z = Math.floor(h.z + Math.sin(a) * r);
      if (!inW(x, 0, z)) continue;
      let y = c.topY(x, z) + 1; if (wetAt(x, y - 1, z) || !solid(get(x, y - 1, z)) || !passCell(x, y, z) || !passCell(x, y + 1, z)) continue;
      const hy = c.topY(Math.floor(h.x), Math.floor(h.z)) + 1;
      if (!findPath(x, z, y, Math.floor(h.x), Math.floor(h.z), hy, 3000)) continue;
      add(type, x + 0.5, y, z + 0.5); return true;
    }
    return false;
  }
  function add(type, x, y, z) {
    const T = EN[type], m = mesh(type), e = {type, T, hp: T.hp, x, y, z, yaw: 0, path: null, repath: 0, tgt: null, stun: 0, hitCd: 1, ph: Math.random() * 6, dead: false, m, trapCd: 0};
    m.g.position.set(x, y, z); scene.add(m.g); enemies.push(e); c.fx.sparkle(x, y + 0.5, z, 6, new THREE.Color(0.5, 0.3, 0.9)); return e;
  }

  // ---- ねらう・歩く・なぐる ----
  function pickTarget(e) {
    let best = null, bd = 1e9;
    for (const s of c.sps()) {
      if (s.perch || (s.cd.faint || 0) > 0) continue;
      const d = Math.hypot(s.x - e.x, s.z - e.z) + Math.abs(s.y - e.y) * 0.5;
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }
  function plot(e) {
    const t = e.tgt; e.repath = 1.5 + Math.random();
    if (!t) { e.path = null; return; }
    const sx = Math.floor(e.x), sz = Math.floor(e.z), p = findPath(sx, sz, Math.round(e.y), Math.floor(t.x), Math.floor(t.z), Math.floor(t.y + 0.01));
    e.path = p; e.pi = 0;
  }
  function breakStep(e, cells, dt) {
    for (const [x, y, z] of cells) {
      const id = get(x, y, z); if (!BRK[id]) continue;
      const k = x + ',' + y + ',' + z, left = (brkHp.has(k) ? brkHp.get(k) : BRK[id]) - e.T.brk * dt;
      if (e.hitFx == null || e.hitFx <= 0) { e.hitFx = 0.5; c.fx.hitBlock(id, x, y, z, [0, 0, 0]); c.sfx('knockw', 0.55, 0.9); }
      if (left <= 0) { brkHp.delete(k); c.setBlock(x, y, z, 0); c.fx.breakBlock(id, x, y, z); c.sfx('wallbreak', 0.8, 1); c.buzz(14); e.repath = 0; } else brkHp.set(k, left);
      return true;
    }
    return false;
  }
  function stepEnemy(e, dt) {
    e.ph += dt; e.hitFx = (e.hitFx || 0) - dt;
    if (e.flash > 0) { e.flash = Math.max(0, e.flash - dt * 7); e.m.g.traverse(o => { if (o.isMesh && o.material.emissive) o.material.emissive.setScalar(0.05 + e.flash * 0.85); }); }
    if (e.kx || e.kz) { const nx = e.x + e.kx * dt, nz = e.z + e.kz * dt; if (passCell(Math.floor(nx), Math.floor(e.y), Math.floor(nz)) && passCell(Math.floor(nx), Math.floor(e.y) + 1, Math.floor(nz))) { e.x = nx; e.z = nz; } e.kx *= Math.max(0, 1 - dt * 9); e.kz *= Math.max(0, 1 - dt * 9); if (Math.abs(e.kx) + Math.abs(e.kz) < 0.1) e.kx = e.kz = 0; } e.hitFx2 = Math.max(0, (e.hitFx2 || 0) - dt * 4);
    if (e.stun > 0) { e.stun -= dt; e.m.body.rotation.z = Math.sin(e.ph * 14) * 0.12; return; }
    e.m.body.rotation.z = 0;
    const TT = e.type === 'boss2' && c.treeTarget();
    if (TT) { if (e.tgt !== TT && !(e.tgt && e.tgt.tree)) { e.tgt = TT; e.repath = 0; } }
    else if (!e.tgt || e.tgt.perch || (e.tgt.cd.faint || 0) > 0 || !c.sps().includes(e.tgt)) { e.tgt = pickTarget(e); e.repath = 0; }
    const t = e.tgt;
    e.repath -= dt; e.hitCd -= dt;
    if (e.repath <= 0) plot(e);
    // なぐる
    if (t) {
      const dx = t.x - e.x, dz = t.z - e.z, d = Math.hypot(dx, dz), reach = (e.T.size > 1.2 ? 1.5 : 1.1) + (t.tree ? 1.2 : 0);
      e.yaw = Math.atan2(dx, dz);
      if (d <= reach && Math.abs(t.y - e.y) < 1.8) { if (e.hitCd <= 0) { e.hitCd = HIT_EVERY; strike(e, t); } bobEnemy(e, 0); return; }
    }
    // 歩く
    const P = e.path;
    if (!P || e.pi >= P.length) { bobEnemy(e, 0); return; }
    const n = P[e.pi];
    if (n.brk.length && breakStep(e, n.brk, dt)) { bobEnemy(e, 0); return; }
    const tx = n.x + 0.5, tz = n.z + 0.5, d = Math.hypot(tx - e.x, tz - e.z);
    let sp = e.T.sp * (c.wxRain() > 0.5 ? 0.9 : 1) * (e.rageT > 0 ? 1.3 : 1);
    if (e.rageT > 0) e.rageT -= dt;
    if (c.lit(e.x, e.y, e.z)) sp *= 0.8;   // あかりの中は 0.8 倍
    if (d < 0.15) { e.pi++; return; }
    const k = Math.min(d, sp * dt) / d;
    e.x += (tx - e.x) * k; e.z += (tz - e.z) * k; e.y += (n.y - e.y) * Math.min(1, dt * 8);
    e.yaw = Math.atan2(tx - e.x, tz - e.z);
    bobEnemy(e, 1);
  }
  // 歩く：よこにゆれる（7度）・前にかたむく（6度）・はねる／まつ：ゆっくりちぢむ（もとの動き WALK・IDLE）／なぐる：前へのめる
  function bobEnemy(e, walk) {
    const b = e.m.body, w = Math.sin(e.ph * 7), hitK = Math.max(0, e.hitFx2 || 0);
    b.position.y = walk ? Math.abs(w) * 0.05 : 0; b.rotation.z = walk ? w * 0.12 : 0; b.rotation.x = (walk ? 0.1 : 0) + hitK * 0.5;
    b.scale.y = walk ? 1 : 1 - 0.025 * (1 + Math.sin(e.ph * 2)); b.scale.x = b.scale.z = 1 / Math.sqrt(b.scale.y);
  }
  // せいれいをおそう
  function strike(e, s) {
    if (s.tree) { loseFinal(e); return; }
    const fire = s.el === 'fire', dmg = e.T.hit[fire ? 0 : 1] * (s.guardT > 0 ? 0.5 : 1);   // こもれびのまもり：受けるおなかのへり 0.5倍
    s.hun = Math.max(0, s.hun - dmg); hurt++;
    c.life.stop(s); c.life.react(s, 'talkshock', 0.9, {face: e, fm: 'shock'}); c.sfx('atkK', 0.6, 0.9); c.sfx('punch', 0.4, 0.7);
    c.fx.dust(s.x, s.y + 0.4, s.z, 6, 1.2); c.pop(s.x, s.y + 1.4, s.z, 'いたい！', '#ff8f7d');
    e.hitFx2 = 1;
    if (e.type === 'boss' && Math.random() < 0.25) s.hun = Math.min(s.hun, FAINT_HUN);   // オオカゲは 25% で たおす（もとの気絶）
    if (s.hun <= FAINT_HUN) { s.cd.faint = FAINT_SEC; c.life.stop(s); c.life.react(s, 'sleepcurl', FAINT_SEC, {fm: 'shut'}); c.life.say(s, 'きゅう……'); }
    else c.life.say(s, c.life.SAY.scared);
  }

  // 御神木がやられた：その夜は おわり。3日あとに、また来る
  function loseFinal(e) {
    c.toast('御神木が……！ 影は、あさになって きえた。3日あとに、また来る'); c.sfx('click', 0.8, 0.4); c.shake(0.8);
    for (const q of [...enemies]) { c.fx.dust(q.x, q.y + 0.4, q.z, 8, 1); scene.remove(q.m.g); } enemies.length = 0;
    if (plan) for (const q of plan.list) q.done = true;
    c.loseFinal(); st.hint2 = 0; st.e16 = 0; st.e15 = 0;
  }
  // ---- ダメージ・光・矢 ----
  function hit(e, dmg, stun, by) {
    if (e.dead) return;
    e.hp -= dmg; if (stun) e.stun = Math.max(e.stun, stun);
    // ぶつかった感じ：白くひかる・うしろへよろける・数字・音・一瞬の止まり
    e.flash = 1; if (by && !(by.x == null)) { const dx = e.x - by.x, dz = e.z - by.z, d = Math.hypot(dx, dz) || 1, k = e.T.size > 1.5 ? 1.6 : 3.2; e.kx = dx / d * k; e.kz = dz / d * k; }
    if (dmg < 9000) { c.pop(e.x, e.y + e.T.h + 0.2, e.z, Math.round(dmg), dmg >= 18 ? '#ffd257' : '#ffffff'); c.sfx('punch', 0.5, 0.9 + Math.random() * 0.3); }
    if (e.type === 'boss' || e.type === 'boss2') c.hitstop(0.04);
    e.m.bar.visible = true; e.m.fill.scale.x = Math.max(0.001, e.hp / e.T.hp); e.m.fill.position.x = -(1 - e.m.fill.scale.x) / 2;
    c.fx.dust(e.x, e.y + 0.5, e.z, 5, 1);
    if (e.type === 'boss' && !e.raged && e.hp > 0 && e.hp <= e.T.hp / 2) {   // 半分で ほえる：コカゲ2ひきをよんで、8.3秒 1.3倍の速さ
      e.raged = true; e.rageT = 8.3; c.toast('オオカゲが ほえた！'); c.sfx('thunder', 0.8, 0.8); shake();
      for (let k = 0; k < 2; k++) add('basic', e.x + (k ? 1.5 : -1.5), e.y, e.z + 1.5);
    }
    if (e.type === 'boss2' && !e.raged && e.hp > 0 && e.hp <= e.T.hp / 2) {   // 半分で、コカゲ3びき
      e.raged = true; c.toast('ヨルノオオカゲが ほえた！'); c.sfx('thunder', 0.9, 0.7); shake();
      for (let k = 0; k < 3; k++) add('basic', e.x + (k - 1) * 2, e.y, e.z + 2);
    }
    if (e.hp <= 0) die(e);
  }
  const shake = () => { if (c.shake) c.shake(0.5); };
  function die(e) {
    e.dead = true; scene.remove(e.m.g); enemies.splice(enemies.indexOf(e), 1);
    c.fx.sparkle(e.x, e.y + 0.6, e.z, 18, new THREE.Color(0.7, 0.5, 1)); c.sfx('kill', 0.8, 1); c.hitstop(0.07); c.buzz(18);
    st.kills = (st.kills || 0) + 1; kills++;
    c.addPower(e.T.pw);
    for (const [id, n, p] of [[ID.LOG, 3, 0.2], [ID.STONE, 3, 0.2]]) if (Math.random() < p) c.fx.dropItem(id, n, e.x, e.y + 0.6, e.z);
    if (e.type !== 'boss' && e.type !== 'boss2' && Math.random() < 0.02) c.dropFukuro(e.x, e.y + 0.6, e.z);   // ふしぎなふくろ（もとは 地図のきれはし 2%・ふくろ 1%）
    if (Math.random() < 0.001) c.dropRecipe(e.x, e.y + 0.6, e.z);   // コワイノのレシピ（5つのうち まだ おぼえていない物）：0.1%
    if (e.type === 'boss') { st.bossKills = (st.bossKills || 0) + 1; st.ookDay = c.day(); for (const q of [...enemies]) if (q.type !== 'boss') hit(q, 9999, 0); c.fx.sparkle(e.x, e.y + 1.5, e.z, 50, new THREE.Color(1, 0.8, 0.5)); for (const [id, n] of [[ID.LOG, 6], [ID.STONE, 6]]) c.fx.dropItem(id, n, e.x, e.y + 0.8, e.z); }
    if (e.type === 'boss2') {   // ヨルノオオカゲ：勝ち。消えた所に、さいごのかけらが出る
      st.finalWon = true; st.shardAt = [Math.floor(e.x), Math.floor(e.y), Math.floor(e.z)]; st.shardTaken = false; st.shardMarked = 0;
      for (const q of [...enemies]) { c.fx.dust(q.x, q.y + 0.4, q.z, 8, 1); scene.remove(q.m.g); } enemies.length = 0; if (plan) for (const q of plan.list) q.done = true;
      c.fx.sparkle(e.x, e.y + 2, e.z, 80, new THREE.Color(1, 0.9, 0.6)); c.toast('ヨルノオオカゲを追いはらった！ 光る結晶が、のこっている');
    }
    c.toast(e.T.n + 'を おいはらった！ パワー+' + e.T.pw);
  }
  // 守り神の光：(x,z) にまわり
  function light(x, y, z, lv) {
    const L = LIGHT[lv] || LIGHT[0]; let n = 0;
    for (const e of [...enemies]) if (Math.hypot(e.x - x, e.z - z) <= L[2] + 0.4 && Math.abs(e.y - y) < 3) { hit(e, L[0], e.type === 'boss' ? L[1] / 2 : L[1], {x, z}); n++; }
    // 光の柱と輪
    const col = new THREE.Color(1, 0.9, 0.5);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false}));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + 0.08, z); scene.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * L[2] / 2 + 0.1, 0.25 * L[2] / 2 + 0.1, 14, 14, 1, true), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide}));
    beam.position.set(x, y + 7, z); scene.add(beam);
    rings.push({ring, beam, t: 0, R: L[2] + 0.4});
    c.fx.sparkle(x, y + 0.4, z, 14, col);
    for (const s of c.sps()) if (Math.hypot(s.x - x, s.z - z) < 3 && !s.react) c.life.react(s, 'banzai', 0.8, {hop: true});
    return n;
  }
  function shoot(s, e, dmg) {
    c.sfx('shoot', 0.55, 1);
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 5), new THREE.MeshBasicMaterial({color: 0xe8d29a}));
    const p0 = new THREE.Vector3(s.x, s.y + 0.9, s.z), p1 = new THREE.Vector3(e.x, e.y + 0.5, e.z);
    a.position.copy(p0); scene.add(a); arrows.push({a, p0, p1, t: 0, e, dmg});
  }
  const arrows = [];

  // ---- 1コマ ----
  function step(dt) {
    const night = isNight(), h = c.hour();
    if (st.enemy) {
      if (night && !wasNight) {}
      // 20時：その夜の数をきめる
      if (h >= 20 && planDay !== c.day()) { planDay = c.day(); makePlan(planDay); }
      if (plan && night) {
        const ph = hourPhase(h);
        for (const q of plan.list) if (!q.done && ph >= q.at) { q.done = true; spawn(q.type) || (q.done = true); }
      }
    }
    // 朝：消える・ごほうび
    if (wasNight && !night) morning();
    wasNight = night;
    for (const e of [...enemies]) {
      stepEnemy(e, dt);
      e.m.g.position.set(e.x, e.y, e.z); e.m.g.rotation.y = e.yaw;
      e.m.bar.quaternion.copy(c.camera.quaternion).premultiply(e.m.g.quaternion.clone().invert());
      // とげの罠
      for (const o of c.furn.list) if (FURN_TRAP(o)) { if (o.x === Math.floor(e.x) && o.z === Math.floor(e.z) && Math.abs(o.y - e.y) < 1.5) { const k = e.trapCd = (e.trapCd || 0) - dt; if (k <= 0) { e.trapCd = TRAP.every; hit(e, TRAP.dmg, 0); c.sfx('spike', 0.6, 1); } } }
    }
    if (enemies.length) alarm();
    for (const s of c.sps()) if (s.guardT > 0) s.guardT -= dt;
    // こもれびのまもり：フタバが、前に出ている火のせいれいを 葉っぱで守る（75分＝62秒に1回）
    guardCd -= dt;
    if (st.guard && guardCd <= 0 && enemies.length) {
      const f = c.sps().find(s => s.el === 'wood' && !(s.cd.faint > 0)), fi = c.sps().find(s => s.el === 'fire' && !(s.cd.faint > 0));
      if (f && fi && Math.hypot(f.x - fi.x, f.z - fi.z) < 12 && nearest(fi, 4)) {
        guardCd = 62; fi.guardT = 33; st.guardUsed = true;
        c.life.stop(f); c.life.react(f, 'raise', 1.6, {face: fi, say: 'こもれびの まもり！'}); c.fx.leaves(fi.x, fi.y + 1.2, fi.z, 0.7, 16, true); c.fx.sparkle(fi.x, fi.y + 0.8, fi.z, 12, new THREE.Color(0.6, 1, 0.5)); c.sfx('tgrass', 0.6, 1.2);
      }
    }
    // オオカゲがフタバの近くに来たら、はじめの1回だけ、フタバが話す
    if (!st.e15) { const b2 = enemies.find(q => q.type === 'boss2'), f = c.sps().find(s => s.el === 'wood'); if (b2 && f && Math.hypot(b2.x - f.x, b2.z - f.z) < 16) { st.e15 = 1; c.talk(E15); } }
    if (!st.e08) { const bo = enemies.find(q => q.type === 'boss'), f = c.sps().find(s => s.el === 'wood'); if (bo && f && Math.hypot(bo.x - f.x, bo.z - f.z) < 14 && c.talk) { st.e08 = 1; c.talk(); } }
    for (const q of arrows) {
      q.t += dt / 0.25; const k = Math.min(1, q.t); if (q.e && !q.e.dead) q.p1.set(q.e.x, q.e.y + 0.5, q.e.z);
      q.a.position.lerpVectors(q.p0, q.p1, k); q.a.lookAt(q.p1); q.a.rotateX(Math.PI / 2);
      if (q.t >= 1) { scene.remove(q.a); if (q.e && !q.e.dead) { c.sfx('arrow', 0.5, 1); hit(q.e, q.dmg, 0, {x: q.p0.x, z: q.p0.z}); } q.done = true; }
    }
    for (let i = arrows.length - 1; i >= 0; i--) if (arrows[i].done) arrows.splice(i, 1);
    for (const r of rings) { r.t += dt / 0.6; const k = Math.min(1, r.t); r.ring.scale.setScalar(r.R * (0.3 + 0.7 * k)); r.ring.material.opacity = 0.9 * (1 - k); r.beam.material.opacity = 0.55 * (1 - k); if (r.t >= 1) { scene.remove(r.ring, r.beam); r.done = true; } }
    for (let i = rings.length - 1; i >= 0; i--) if (rings[i].done) rings.splice(i, 1);
  }
  let alarmT = 0, guardCd = 0;
  // せいれいに知らせる：近くに来たら、ねている子も起こす
  function alarm() {
    if ((alarmT -= 1 / 30) > 0) return; alarmT = 0.5;
    for (const s of c.sps()) {
      if ((s.cd.faint || 0) > 0 || s.react) continue;
      const a = s.act && s.act.k;
      if (a === 'flee' || a === 'fight' || a === 'guard') continue;
      const e = nearest(s, 12);
      if (e) { c.life.stop(s); s.cd.think = 0; c.life.think(s); }
    }
  }
  const FURN_TRAP = o => o.id === 'spike';
  function nearest(s, r) { let b = null, bd = r; for (const e of enemies) { const d = Math.hypot(e.x - s.x, e.z - s.z); if (d < bd) { bd = d; b = e; } } return b; }
  function morning() {
    for (const e of [...enemies]) { c.fx.dust(e.x, e.y + 0.4, e.z, 10, 1); scene.remove(e.m.g); }
    enemies.length = 0; plan = null;
    if (!st.enemy || st.nights === 0) return;
    c.sfx('dawn', 0.7, 1);
    if (hurt === 0) { const p = Math.min(10, 3 + Math.floor(st.nights / 2)); c.addPower(p); for (const s of c.sps()) s.fun = Math.min(100, s.fun + 10); c.toast('夜をぶじに守りきった！ パワー+' + p); }
    else c.toast('朝になった。コワイノは、きえていった');
    for (const s of c.sps()) { if ((s.cd.faint || 0) > 0) { s.cd.faint = 0; if (s.react) s.react = null; } if (s.hun < 30) s.hun = 30; }
  }
  return {load, bossDays, enemies, step, nearest, hit, shoot, active, light, add, makePlan, get plan() { return plan; }, brkHp, isNight, get hurt() { return hurt; }};
}
