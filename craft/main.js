// はこにわクラフト：ブロックをほる・置く・歩く。
// ふつうのボクセルの作り：区画（16×16）ごとに、見える面だけをメッシュにする・角の暗さ（AO）・DDA でねらうブロック・体の箱で当たり。
import * as THREE from 'three';
import {LOOK, BLKU, blockMaterial, makeWater, makeSky, makePost} from './gfx.js';
import {makeTrees, TREEKIND} from './trees.js';
import {makeFx} from './fx.js';
import {makeLife} from './life.js';
import {shapeQuads, shapeBoxes} from './shape.js';
import {OTAKI, LEARN, KWR, GEAR, WELCOME, FIRST, gearAt} from './power.js';
import {makeRain} from './rain.js';
import {makeStump, loadStump} from './stump.js';
import {makeNight, LIGHT} from './night.js';
import {makeFinale} from './finale.js';
import {GOALS, PROLOGUE, DREAM, INTRO, REST, GOD, E08, plain} from './story.js';
import {makeFurn, FURN, SNDOF, LOOM, ORDERMAX, FURNCAT} from './furn.js';
import {Spirits} from '../js/3d/spirits.js';
import {U} from '../js/3d/mats.js';
import {ELS} from '../js/3d/look.js';
import {TEX} from '../js/3d/files.js';
import {POSE} from '../js/3d/pose-data.js';

const W = 176, H = 64, CH = 16;          // 世界のはば・高さ・区画のはば（ブロック）
const SEA = 22;                          // 水面の高さ
const REACH = 6;                         // とどく長さ（ブロック）
const GRAV = 28, JUMPV = 8.6, WALK = 4.3, SWIM = 3.1;   // 重さ・ジャンプ・歩く速さ・泳ぐ速さ（ブロック/秒）
const SINK = 0.5, RISE = 3.2;            // 水の中で、なにもしないときにしずむ速さ・ジャンプで上がる速さ（ブロック/秒）
const PW = 0.3, PH = 1.8, EYE = 1.62;    // 体の半はば・高さ・目の高さ
const SAVEKEY = 'hkcraft2';
const WOODPATH_FAST = 1.55;              // 木の道の上を歩く速さ（はこにわぐらしと同じ）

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
  {n: '木', tree: true, t: 2.4},
  {n: '砂', all: 'sand', t: 0.35},
  {n: '雪', all: 'snow', t: 0.3},
  // 家のブロック（はこにわぐらしの壁・道。数は RECIPES）。fast＝上を歩く速さの倍
  {n: '木の道', all: 'woodpath', t: 0.8, fast: WOODPATH_FAST},
  {n: '木の壁', all: 'hwall', t: 0.8},
  {n: '丸太の壁', all: 'logwall', t: 1.2},
  {n: 'しっくいの壁', all: 'plaster', t: 1},
  {n: 'よぞらの壁', all: 'yozora', t: 1},
  // 形のブロック（shape.js）。shape＝形の名前。マスいっぱいの箱ではない。alt＝ドアの絵の右がわ
  {n: '柵', all: 'planks', t: 0.6, shape: 'fence', cut: true},
  {n: '柵のドア', all: 'planks', t: 0.6, shape: 'gate', cut: true},
  {n: 'ドア', all: 'door', t: 0.6, shape: 'door', cut: true},
  {n: 'よぞらのドア', all: 'door', t: 0.6, shape: 'door', alt: 1, cut: true},
  {n: '窓', all: 'planks', tex2: ['glass'], t: 0.5, shape: 'pane', cut: true},
  {n: '木のハシゴ', all: 'planks', t: 0.4, shape: 'ladder', cut: true},
  {n: '木の階段', all: 'planks', t: 0.8, shape: 'stairs', cut: true},
  {n: '土の坂', all: 'dirt', t: 0.6, shape: 'slope', cut: true},
  {n: '木の橋', all: 'planks', t: 0.6, shape: 'plank', cut: true},
  {n: '花壇のふち', all: 'log', t: 0.4, shape: 'edge', cut: true},
  // 木・しげみの幹（見えないブロック。形は trees.js のオブジェクト）
  // ここから、ブロックでない物（世界には置かない）：item＝素材の名前（はこにわぐらしの MATN）、furn＝家具（furn.js の FURN）
  {n: '枝', item: 'eda'},
  {n: 'しなやかな草', item: 'shina'},
  {n: 'かさかさ草', item: 'kasa'},
  {n: 'ふんばり草', item: 'funba'},
  {n: '布', item: 'nuno'},
  {n: 'シロツメクサのたね', item: 'seed_clover'},
  {n: 'ききょうのたね', item: 'seed_bellf'},
  {n: 'サルビアのたね', item: 'seed_salvia'},
  {n: 'ゆりのたね', item: 'seed_lily'},
  {n: 'ふしぎなふくろ', item: 'fukuro'},
  ...Object.keys(FURN).filter(k => !FURN[k].fixed).map(k => ({n: FURN[k].n, furn: k})),
];
const WOODPATH = 19, HWALL = 20, LOGWALL = 21, PLASTER = 22, YOZORA = 23, FENCE = 24, GATE = 25, DOOR = 26, YDOOR = 27, PANE = 28, LADDER = 29, STAIRS = 30, SLOPE = 31, BRIDGE = 32, BEDGE = 33;
const GRASS = 1, DIRT = 2, STONE = 3, GRAVEL = 5, PATH = 6, DRY = 7, LOG = 9, LEAF = 10, WATER = 15, TRUNK = 16, SAND = 17, SNOW = 18;
// 素材の名前 → もちものの番号（丸太＝木材・石＝石材として数える。持ち主がえらんだ）
const MATID = {wood: LOG, stone: STONE, ...Object.fromEntries(BL.map((b, i) => b && b.item ? [b.item, i] : null).filter(Boolean))};
const FURNID = Object.fromEntries(BL.map((b, i) => b && b.furn ? [b.furn, i] : null).filter(Boolean));
const isThing = id => !!(BL[id].item || BL[id].furn);   // ブロックでない物
const STACK = 64;                        // ひとまとめの数
let SLOTS = 36;                          // もちもののマス（はじめの9つが下のバー。道具の強化でふえる）
// レシピ：in＝いる物と数、out＝できる物と数
const RECIPES = [
  {in: [[LOG, 1]], out: [8, 4]},
  {in: [[STONE, 1]], out: [4, 1]},
  {in: [[4, 4]], out: [12, 4]},
  {in: [[8, 4]], out: [13, 4]},
  {in: [[DRY, 4]], out: [11, 2]},
  {in: [[LEAF, 4]], out: [14, 1]},
  {k: 'woodpath', in: [[LOG, 6]], out: [WOODPATH, 10]},
  {k: 'hwall', in: [[LOG, 3]], out: [HWALL, 10]},
  {k: 'logwall', in: [[LOG, 5]], out: [LOGWALL, 10]},
  {k: 'plasterwall', in: [[LOG, 3], [STONE, 2]], out: [PLASTER, 10]},
  {k: 'yozorawall', in: [[LOG, 3], [STONE, 2]], out: [YOZORA, 10]},
  {k: 'fence', in: [[LOG, 5]], out: [FENCE, 10]},
  {k: 'gate', in: [[LOG, 3]], out: [GATE, 1]},
  {k: 'door', in: [[LOG, 2]], out: [DOOR, 1]},
  {k: 'yozoradoor', in: [[LOG, 3]], out: [YDOOR, 1]},
  {k: 'window', in: [[LOG, 2]], out: [PANE, 1]},
  {k: 'ladder_wood', in: [[LOG, 8]], out: [LADDER, 1]},
  {k: 'stairs_wood', in: [[LOG, 25]], out: [STAIRS, 1]},
  {k: 'slope_earth', in: [[STONE, 20]], out: [SLOPE, 1]},
  {k: 'bridge', in: [[LOG, 4]], out: [BRIDGE, 1]},
  {k: 'bedge', in: [[LOG, 1]], out: [BEDGE, 10]},
  {in: [[LOG, FURN.wbench.mat.wood], [STONE, FURN.wbench.mat.stone]], out: [FURNID.wbench, 1]},   // 作業台は、どこでも作れる（ほかの家具は作業台で）
];
const opaque = id => id > 0 && !BL[id].cut && !BL[id].water && !BL[id].tree;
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

// 3つの向きのノイズ（洞窟）
function hash3(x, y, z, s) { let h = (x * 374761393 + y * 1103515245 + z * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise3(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let u = x - xi, v = y - yi, w = z - zi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash3(xi, yi, zi, s), hash3(xi + 1, yi, zi, s), u), L(hash3(xi, yi + 1, zi, s), hash3(xi + 1, yi + 1, zi, s), u), v),
    L(L(hash3(xi, yi, zi + 1, s), hash3(xi + 1, yi, zi + 1, s), u), L(hash3(xi, yi + 1, zi + 1, s), hash3(xi + 1, yi + 1, zi + 1, s), u), v), w);
}
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 島の形（ブロック）
const ISLE = {
  R: 68, coast: 0.3,                     // 島の半径・岸のでこぼこ（半径の割合）
  plain: 4, hill: 9,                     // 平地のうねり・丘の高さ
  peak: 30, peakR: 30, peakAt: 0.3,      // 山の高さ・すその半径・山の場所（中心から。半径の割合）
  mesa: 4, mesaAt: 0.56,                 // 台地（がけ）の高さ・台地になるノイズの値
  seaDeep: 17,                           // 沖の海の深さ
  lakeR: 8, lakeAt: 0.4, lakeDeep: 4,    // 湖の半径・場所・深さ
  riverW: 2.6, riverDeep: 2,             // 川のはば・深さ
  rockY: 15, snowY: 25,                  // これより高い所は岩・雪（海面から）
  caveW: 0.05,                           // 洞窟の太さ（ノイズのはば）
};
function generate(seed) {
  world.fill(0);
  const hm = new Int16Array(W * W), rrm = new Float32Array(W * W);
  const c = W / 2, I = ISLE, a0 = hash(1, 2, seed) * 6.283, a1 = a0 + 2.3;
  const pkx = c + Math.cos(a0) * I.R * I.peakAt, pkz = c + Math.sin(a0) * I.R * I.peakAt;
  const lkx = c + Math.cos(a1) * I.R * I.lakeAt, lkz = c + Math.sin(a1) * I.R * I.lakeAt;
  const ux = Math.cos(a1), uz = Math.sin(a1);
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    const rr = Math.hypot(x - c, z - c) / (I.R * (1 - I.coast / 2 + I.coast * fbm(x / 34, z / 34, seed + 3)));   // 0＝中心、1＝岸
    let h;
    if (rr < 1) {
      let land = SEA + 2 + fbm(x / 28, z / 28, seed) * I.plain + Math.pow(fbm(x / 18, z / 18, seed + 9), 2) * I.hill;
      const m = Math.max(0, 1 - Math.hypot(x - pkx, z - pkz) / I.peakR), ridge = 1 - Math.abs(fbm(x / 16, z / 16, seed + 20) * 2 - 1);
      land += m * m * (3 - 2 * m) * I.peak * (0.55 + 0.45 * ridge);
      land += I.mesa * sstep(I.mesaAt, I.mesaAt + 0.025, fbm(x / 22, z / 22, seed + 30)) * sstep(0.1, 0.35, 1 - rr);
      h = SEA + 1 + (land - SEA - 1) * sstep(1, 0.72, rr);
      // 湖と、湖から海へながれる川
      const ld = Math.hypot(x - lkx, z - lkz) / I.lakeR;
      if (ld < 1.5) h = (SEA - I.lakeDeep) + (h - SEA + I.lakeDeep) * sstep(0.6, 1.5, ld);
      const t = (x - lkx) * ux + (z - lkz) * uz, sd = (x - lkx) * -uz + (z - lkz) * ux - Math.sin(t / 7) * 4 - (fbm(t / 12, 0.5, seed + 60) - 0.5) * 9;
      if (t > 0) { const rd = Math.abs(sd) / I.riverW; if (rd < 2.2) h = Math.min(h, (SEA - I.riverDeep) + (h - SEA + I.riverDeep) * sstep(0.8, 2.2, rd)); }
    } else {
      h = SEA + 1 - sstep(1, 1.45, rr) * I.seaDeep + (fbm(x / 11, z / 11, seed + 40) - 0.5) * 6 * sstep(1.04, 1.25, rr);
    }
    hm[z * W + x] = Math.max(3, Math.min(H - 8, Math.round(h))); rrm[z * W + x] = rr;
  }
  const hAt = (x, z) => hm[Math.max(0, Math.min(W - 1, z)) * W + Math.max(0, Math.min(W - 1, x))];
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    const h = hm[z * W + x], rr = rrm[z * W + x], up = h - SEA;
    const steep = Math.max(Math.abs(h - hAt(x + 1, z)), Math.abs(h - hAt(x - 1, z)), Math.abs(h - hAt(x, z + 1)), Math.abs(h - hAt(x, z - 1)));
    const jit = (hash(x, z, seed + 44) - 0.5) * 3;
    const dry = fbm(x / 30, z / 30, seed + 50) > 0.62;   // かわいた土の野原
    // 上の面と、そのすぐ下
    let top, sub;
    if (up <= 0) { top = sub = up < -11 ? STONE : fbm(x / 7, z / 7, seed + 46) > 0.66 ? GRAVEL : SAND; }
    else if (up <= 2) top = sub = SAND;
    else if (up + jit > I.snowY) { top = SNOW; sub = STONE; }
    else if (up + jit > I.rockY || steep >= 3) { top = sub = steep >= 3 && up + jit <= I.rockY && hash(x, z, seed + 47) < 0.3 ? GRAVEL : STONE; }
    else if (dry) top = sub = DRY;
    else { top = GRASS; sub = DIRT; }
    const cave = rr < 0.93 && up > 3;
    for (let y = 0; y <= h; y++) {
      let id = STONE;
      if (y === h) id = top;
      else if (y >= h - 3) id = sub;
      else if (vnoise(x / 5 + y * 3.1, z / 5, seed + 33) > 0.8) id = GRAVEL;   // 石の中の砂利のかたまり
      // 洞窟：2つのノイズが、どちらもまん中に近い所（ほそい通り道）。上の面の近くと、底はほらない
      if (cave && y >= 4 && y <= h - 3 && Math.abs(vnoise3(x / 13, y / 9, z / 13, seed + 80) - 0.5) < I.caveW && Math.abs(vnoise3(x / 13, y / 9, z / 13, seed + 81) - 0.5) < I.caveW) id = 0;
      world[idx(x, y, z)] = id;
    }
    for (let y = h + 1; y <= SEA; y++) world[idx(x, y, z)] = WATER;
  }
  // 木・しげみ（オブジェクト）：5ブロックのますに1本まで。草にはオーク・実のなる木・ベリーのしげみ、かわいた土には枯れ木
  treeList.length = 0; treeAt.clear();
  for (let gz = 0; gz < W / TREECELL; gz++) for (let gx = 0; gx < W / TREECELL; gx++) {
    const x = Math.floor(gx * TREECELL + 1 + hash(gx, gz, seed + 70) * (TREECELL - 2)), z = Math.floor(gz * TREECELL + 1 + hash(gx, gz, seed + 71) * (TREECELL - 2));
    if (x < 3 || z < 3 || x >= W - 3 || z >= W - 3) continue;
    const h = hm[z * W + x], top = world[idx(x, h, z)], r = hash(gx, gz, seed + 77), r2 = hash(gx, gz, seed + 78);
    let kind = null;
    const oakP = fbm(x / 26, z / 26, seed + 90) > FOREST.at ? FOREST.oak : TREEP.oak;
    if (top === GRASS) kind = r < oakP ? 'oak' : r < TREEP.oak ? 'oak' : r < TREEP.oak + TREEP.fruit ? 'fruit' : r < TREEP.oak + TREEP.fruit + TREEP.berry ? 'berry' : null;
    else if (top === DRY && r < TREEP.dead) kind = 'dead';
    if (!kind || h + 5 >= H) continue;
    const t = {id: treeList.length, x, y: h + 1, z, kind, rot: r2 * 6.283, sc: 0.85 + hash(gx, gz, seed + 79) * 0.35};
    treeList.push(t);
  }
}
// 木のますの大きさ・しゅるいごとの生える割合
const TREECELL = 5, TREEP = {oak: 0.16, fruit: 0.04, berry: 0.07, dead: 0.14};
const FOREST = {at: 0.52, oak: 0.62};     // 森になる所（ノイズがこれより上）と、そこでオークの生える割合
const treeList = [], treeAt = new Map();   // 木のならび・幹のブロックの場所 → 木
let cutTrees = new Map();                  // たおした木の番号 → たおした時（daySec。セーブする。REGROW で生えなおす）
function plantTrunks() {
  for (const t of treeList) {
    if (cutTrees.has(t.id)) continue;
    for (let k = 0; k < TREEKIND[t.kind].cells; k++) { const i = idx(t.x, t.y + k, t.z); if (world[i] === 0) { world[i] = TRUNK; treeAt.set(i, t); } }
  }
}

// ---- セーブ（はじめの世界の種と、かえたブロックだけ） ----
// パワー（power.js）：pt パワー・rem おたきあげののこり・know おぼえた物・gear 道具の段・els いるせいれい
let pw = {pt: 0, rem: {}, know: {}, gear: {dig: 0, bag: 0, walk: 0, light: 0}, els: [FIRST[0]]};
const known = k => !(k in LEARN) && !KWR.has(k) || !!pw.know[k];   // 作れるか（おぼえた物・はじめから作れる物）
// お話（story.js）：i 目標の番号・ph 'new' はじまり前／'talk' 依頼を話す前／'go' 目標をめざす／'rest' つづきはこれから・tot ためたパワーのごうけい
let st = {i: 0, ph: 'new', tot: 0, nights: 0, kills: 0, enemy: false, bossWarn: null, bossKills: 0, ookDay: null, kills0: 0, guard: false, guardUsed: false, ch: {}, kg: null};
let seed = 1, edits = {}, saveT = 0, furnSave = null;
let smeta = {};                          // 形のブロックの向き・ひらき：マスの番号 → 下2ビット＝向き・4＝ひらいている・8＝ドアの上
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVEKEY) || 'null');
    if (d && d.seed) { seed = d.seed; furnSave = d.furn || null; edits = d.edits || {}; smeta = d.sm || {}; if (d.pw) pw = {...pw, ...d.pw}; if (d.story) st = {...st, ...d.story}; cutTrees = new Map(d.cut || []); for (const [k, t] of d.mow || []) mowedM.set(k, t); for (const [k, t] of d.pf || []) planted.set(k, t); for (const [k, t] of d.ber || []) picked.set(k, t); return d; }
  } catch (e) { /* こわれたセーブは使わない */ }
  seed = 1 + Math.floor(Math.random() * 1e6); edits = {};
  return null;
}
function save() {
  saveT = 0;
  try { localStorage.setItem(SAVEKEY, JSON.stringify({seed, edits, sm: smeta, pw, story: st, cut: [...cutTrees], mow: [...mowedM], pf: [...planted], ber: [...picked], furn: furn && furn.dump(), cnt: life && life.cnt, p: [pl.x, pl.y, pl.z, yaw, pitch], inv, daySec})); } catch (e) { /* いっぱいのときは、のこせない */ }
}


// ---- 音（はこにわぐらしの効果音。js/audio.js の SAMPLES と同じファイル・同じ鳴らし方） ----
const G = '../assets/g/';
const SAMPLES = {
  dig: ['56f3308409'], digSoil: ['f3b927e9d4'], blkStone: ['f98e722ff3'], click: ['dc1fab61b3'], wdone: ['57c354d44f'],
  tsoil: ['36c529ba3d', '50021808b0', '376e7e0de5', 'c1c7931242', 'fb1d866378', '2da263eecb', '118cb5438c', '75c1292d54'],
  tstone: ['c0313b87df', '42909bf5c3', 'd740607154', 'fc149ecd6d', 'f00873c212'],
  twood: ['c4d66fe5c8', '31d3db8da0', '0a2507b504', '5428603b66', '27d96d985a'],
  tgrass: ['4a314261fa', '16d30726b3', 'fbc86f2c44', '9178e82c39', '24268c983c'],
  tcloth: ['c2cdd95470', 'ce2640c6dd', 'cdb321f6cb'],
  fgrass: ['e76e72a5bf', 'f937ecdd86', '5565fac559', '5d5d8a4911', '79a17adc48', '234a6775ab', '4cb4389b5c'],
  fsoil: ['36c529ba3d', '50021808b0', '376e7e0de5', 'c1c7931242', 'fb1d866378', '2da263eecb', '118cb5438c', '75c1292d54'],
  fwood: ['08121bade6', '05b90bfcbf', 'ae70c7f931', 'e9157474af', '9f90000f11', 'c40e30c91c', '5f7e079309'],
  fstone: ['6fa35d1b01', 'ba4664f469', 'a0f2c1c2e6', '7667426112', 'fcfd0d7ef9', 'fca4b889f9', '435c9a588f'],
  fcloth: ['61589ac538', 'd6fd055650', '9b55ed379f'],
  twater: ['1856221d15', '15b3735de2', '7689d8c500', '8cb0dba7a9'],
  loomk: ['bdeafe2c64', 'c36dad1860', '5be427e58a'], knockw: ['b16e923e81', '44cd883b60', 'c00e91f7e0', 'b4f4e74b6b', 'ff0c586227'],
  voice: ['fc5ad15d4b'], chop: ['1d86cabda1', '676cf2fa6d', 'a8dd704564'], treefall: ['9d8376a84b'], splash: ['05adadaa1c'], joyc: ['658e945ea5'], rain: ['7178ec736f'],
};
// 触り心地の音：ゲームの効果音（js/audio.js の SAMPLES と同じファイル）。扉・はしご・戦い・ひろう・画面・ひろい空の音
Object.assign(SAMPLES, {"door": ["02047b788c"], "doorClose": ["5d1a410eea"], "ladder": ["71d1b47f0b", "5618fc1b14", "9eca791594", "868d642cab"], "wallbreak": ["43e010b66b"], "kill": ["e4b242fc2e"], "shoot": ["8c1be13e0e"], "arrow": ["4020d45f73"], "spike": ["5e814bb008"], "glight": ["449e80d89c"], "glightc": ["c50d03e358"], "punch": ["5124e82f60"], "pick": ["443dd77412"], "place": ["c75dd30fa4"], "equip": ["b1909223de"], "tsacred": ["b5b66ae8d4", "01dbe882fb", "501918a536", "e935b9741f"], "midnight": ["6d7f06402d"], "dawn": ["fdcc2d2ca8"], "birds": ["c0eec144c6"], "amb_sum": ["30cea289a6"], "amb_morn": ["cecc7fdf2e"], "night": ["982aef2204"], "thunder": ["838e080f8c", "76dfb6bdbe"], "bubble": ["3dae9cab95"], "tink": ["329095dca9", "d5c75b01cb", "77a6e1091e"], "page": ["853378766a", "a3901e0d93", "5e890e7bc8"], "mpage": ["466793c686", "621c1bf73b", "33d1c2051b", "713cf89c67", "e38deebe0b", "f8cd659c4e"], "notch": ["e4390406ba", "0ab0818cbf", "bd4aa0ed1d"], "tab": ["646421dca2", "8553ad0946"], "rwget": ["5b40bc0a75"], "rwlevel": ["3e2df49689"], "gfopen": ["9791181c5a"], "shard": ["9464bc7161"], "furniturePlace": ["e33cbd97b8"], "dust": ["814fe2b628", "8189f95d0a", "6bfc4bd6ec", "ca1ad9eafa"], "gravel": ["1367715265"], "fsnow": ["4bd16a4daf", "5d4601b4b3", "f96dc8d284", "938e7207ab", "312ce216f6", "98abc74bf4"], "fwet": ["94bc2c34e1", "f32efb3157", "d2bfcb9225", "b1885232a2", "34e8464018", "41565c56cb"], "stamp": ["5fb1653535", "9f56c224e9", "f1cb5ea1ff"], "bell": ["cb9ff20140"]});
// ブロックの材質（ほる・置く音）と、上を歩く足音
const BMAT = {19: 'twood', 20: 'twood', 21: 'twood', 22: 'tstone', 23: 'tstone', 24: 'twood', 25: 'twood', 26: 'twood', 27: 'twood', 28: 'twood', 29: 'twood', 30: 'twood', 31: 'tsoil', 32: 'twood', 33: 'twood', 1: 'tsoil', 2: 'tsoil', 3: 'tstone', 4: 'tstone', 5: 'gravel', 6: 'tsoil', 7: 'tsoil', 8: 'twood', 9: 'twood', 10: 'tgrass', 11: 'tstone', 12: 'tstone', 13: 'twood', 14: 'tcloth', 17: 'tsoil', 18: 'tsoil'};
const BFOOT = {19: 'fwood', 20: 'fwood', 21: 'fwood', 22: 'fstone', 23: 'fstone', 24: 'fwood', 25: 'fwood', 26: 'fwood', 27: 'fwood', 28: 'fwood', 29: 'fwood', 30: 'fwood', 31: 'fsoil', 32: 'fwood', 33: 'fwood', 1: 'fgrass', 2: 'fsoil', 3: 'fstone', 4: 'fstone', 5: 'gravel', 6: 'fsoil', 7: 'fsoil', 8: 'fwood', 9: 'fwood', 10: 'fgrass', 11: 'fstone', 12: 'fstone', 13: 'fwood', 14: 'fcloth', 17: 'fsoil', 18: 'fsnow'};
const FOOTSTEP = 1.6;                    // 何ブロック歩くごとに足音
const FOOTVOL = 0.3;                     // 自分の足音の大きさ
const HITMS = 250;                       // ほっているあいだ、たたく音の間（ミリ秒）
let AC = null, OUT = null, LP = null;
const SBUF = {};
function audioStart() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  AC = new C();
  OUT = AC.createGain(); LP = AC.createBiquadFilter(); LP.type = 'lowpass'; LP.frequency.value = 22000; LP.Q.value = 0.5; OUT.connect(LP); LP.connect(AC.destination);
  for (const k in SAMPLES) {
    SBUF[k] = [];
    SAMPLES[k].forEach((h, i) => fetch(G + h + '.mp3').then(r => r.arrayBuffer()).then(b => AC.decodeAudioData(b, buf => { SBUF[k][i] = buf; }, () => {})).catch(() => {}));
  }
}
// 鳴らす：vol 大きさ・rt 速さ（高さ。少しゆらす）
function playU(k, vol, rt) {
  if (!AC || AC.state !== 'running') return;
  const L = (SBUF[k] || []).filter(Boolean);
  if (!L.length) return;
  const src = AC.createBufferSource(), g = AC.createGain();
  src.buffer = L[Math.floor(Math.random() * L.length)];
  src.playbackRate.value = (rt || 1) * (0.92 + Math.random() * 0.16);
  g.gain.value = vol * (0.85 + Math.random() * 0.3);
  src.connect(g); g.connect(OUT); src.start();
}
// 話し声：会話の声（js/audio.js の voiceStart）。ひとりずつ高さがちがう。しゃべっているあいだ、くりかえして鳴らす
const VOICEVO = {'フタバ': 1.18, 'ノドカ': 1.02, 'ホノ': 1.1, 'アオ': 1.06, 'フウ': 1.16, [GOD]: 0.78, '？？？': 0.78, '？': 0.9, 'ヌシ': 0.55};
const ELVO = {wood: 1.18, earth: 1.02, fire: 1.1, water: 1.06, wind: 1.16};
let voiceNow = null;
function voiceStart(who) {
  voiceStop();
  if (!AC || AC.state !== 'running') return;
  const b = (SBUF.voice || [])[0]; if (!b) return;
  const src = AC.createBufferSource(), g = AC.createGain(), cp = AC.createDynamicsCompressor();
  src.buffer = b; src.loop = true; src.playbackRate.value = VOICEVO[who] || 1.12;
  cp.threshold.value = -38; cp.ratio.value = 12; cp.knee.value = 4; cp.attack.value = 0.003; cp.release.value = 0.1;
  const t = AC.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.03);
  src.connect(g); g.connect(cp); cp.connect(OUT); src.start(0, Math.random() * b.duration * 0.5); voiceNow = {src, g};
}
function voiceStop() { if (!voiceNow) return; const v = voiceNow; voiceNow = null; try { const t = AC.currentTime; v.g.gain.setTargetAtTime(0, t, 0.04); v.src.stop(t + 0.2); } catch (e) { /* 止まっている */ } }
// せいれいどうしのおしゃべり：短い話し声（遠いほど小さい）
let murmurT = 0;
function murmur(s) {
  if (!AC || AC.state !== 'running' || voiceNow) return;
  const now = performance.now() / 1000; if (now < murmurT) return;
  const d = Math.hypot(s.x - pl.x, s.y - pl.y, s.z - pl.z); if (d > 22) return;
  const b = (SBUF.voice || [])[0]; if (!b) return;
  const vo = ELVO[s.el] || 1.12, dur = 0.35 + Math.random() * 0.6, t = AC.currentTime, src = AC.createBufferSource(), env = AC.createGain(), cp = AC.createDynamicsCompressor(), g = AC.createGain();
  src.buffer = b; src.playbackRate.setValueAtTime(vo, t);
  for (let x = t; x < t + dur;) { x += 0.08 + Math.random() * 0.08; src.playbackRate.linearRampToValueAtTime(vo * (0.92 + Math.random() * 0.18), x); }
  env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(0.8, t + 0.04); env.gain.setValueAtTime(0.8, t + dur - 0.08); env.gain.linearRampToValueAtTime(0, t + dur);
  cp.threshold.value = -38; cp.ratio.value = 12; cp.knee.value = 4; cp.attack.value = 0.003; cp.release.value = 0.1; g.gain.value = 0.15 * Math.max(0, 1 - d / 22);
  src.connect(env); env.connect(cp); cp.connect(g); g.connect(OUT); src.start(t, Math.random() * Math.max(0, b.duration - dur - 0.1)); src.stop(t + dur + 0.05);
  murmurT = now + dur + 0.15 + Math.random() * 0.5;
}
// 高さをかえて鳴らす・つづけてひろうと音が上がる
const play2 = (k, vol, rt) => playU(k, vol, rt);
// ひろい空の音：昼・朝のとり・夜のむし。ゆっくり出入りする
const AMB = {};
function ambSet(k, target) {
  if (!AC || AC.state !== 'running') return;
  let a = AMB[k];
  if (!a) { const b = (SBUF[k] || [])[0]; if (!b) return; if (target < 0.005) return; const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = b; src.loop = true; g.gain.value = 0; src.connect(g); g.connect(OUT); src.start(0, Math.random() * b.duration * 0.5); a = AMB[k] = {src, g}; }
  a.g.gain.setTargetAtTime(target, AC.currentTime, 1.6);
}
function ambStep(rain) {
  const h = hourAt(daySec), day = h >= 6.5 && h < 19.5, night = h >= 20 || h < 5.5, morn = h >= 5.5 && h < 9.5;
  ambSet('amb_sum', day ? 0.1 * (1 - rain * 0.8) : 0);
  ambSet('birds', morn ? 0.1 * (1 - rain) : 0);
  ambSet('night', night ? 0.14 * (1 - rain * 0.5) : 0);
}
// 雨の音：くりかえし鳴らして、大きさだけかえる
const RAINVOL = 0.45;                    // 雨の音の大きさ（ゲームと同じ）
let rainSrc = null, rainGain = null;
function rainSnd(k) {
  if (!AC || AC.state !== 'running') return;
  if (!rainSrc) {
    const b = (SBUF.rain || [])[0]; if (!b || k < 0.01) return;
    rainSrc = AC.createBufferSource(); rainSrc.buffer = b; rainSrc.loop = true; rainGain = AC.createGain(); rainGain.gain.value = 0;
    rainSrc.connect(rainGain); rainGain.connect(OUT); rainSrc.start();
  }
  rainGain.gain.setTargetAtTime(k * RAINVOL, AC.currentTime, 0.3);
}
const sndBreak = m => { if (m === 'tstone') { playU('blkStone', 1, 0.85); return; } playU(m, 0.9, 0.85); playU(m === 'tsoil' ? 'digSoil' : 'dig', 0.8); };
const sndHit = m => { if (m === 'tstone') { playU('blkStone', 0.68); return; } playU(m, 0.6, 0.95); playU(m === 'tsoil' ? 'digSoil' : 'dig', 0.35, 1.15); };
const sndPut = m => playU(m, 0.7, 1.05);
const sndTap = () => playU('click', 0.6);

// ---- 3D ----
const cv = $('cv');
const renderer = new THREE.WebGLRenderer({canvas: cv, antialias: false, powerPreference: 'high-performance'});
// 画質：きれい（こまかい・ふちをなめらかに・こまかいかげ）／かるい
const QUAL = {hi: {pr: 1.5, samples: 4, shadow: 2048}, lo: {pr: 1, samples: 0, shadow: 1024}};
let qual = localStorage.getItem('hkcraft-q') || (matchMedia('(pointer:coarse)').matches ? 'lo' : 'hi');
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9ccbe8, 40, 90);
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400);
camera.rotation.order = 'YXZ';
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a66, LOOK.hemi);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4e0, LOOK.sun);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {left: -LOOK.shadowR, right: LOOK.shadowR, top: LOOK.shadowR, bottom: -LOOK.shadowR, near: 1, far: LOOK.shadowFar});
sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.07;
scene.add(sun, sun.target);
const post = makePost(renderer);
const sunDir = new THREE.Vector3(0.3, 1, 0.3).normalize();
let shadowKey = '';

// ---- 昼と夜 ----
// 時刻の色：はこにわぐらしの DAYC（js/daycolor.js）の 3D の光の数字をそのまま写した物。
// sun＝日なたの色、amb＝かげの色、sky＝[地平線の赤,緑,青, 上の赤,緑,青]、el＝日（夜は月）の高さ（度）
const DAYC = [
  {h: 0, sun: [196, 202, 240], amb: [176, 184, 230], sky: [34, 40, 82, 8, 12, 36], el: 50},
  {h: 4.5, sun: [204, 210, 242], amb: [184, 192, 234], sky: [44, 50, 96, 12, 16, 44], el: 50},
  {h: 5.75, sun: [255, 212, 214], amb: [214, 198, 226], sky: [236, 176, 186, 96, 100, 170], el: 8},
  {h: 6.5, sun: [255, 234, 222], amb: [232, 226, 238], sky: [246, 214, 206, 92, 150, 214], el: 22},
  {h: 8, sun: [255, 255, 255], amb: [255, 255, 255], sky: [215, 236, 240, 47, 134, 214], el: 57},
  {h: 15.5, sun: [255, 250, 240], amb: [250, 248, 252], sky: [215, 236, 240, 47, 134, 214], el: 45},
  {h: 17, sun: [255, 212, 166], amb: [236, 214, 216], sky: [255, 206, 160, 86, 132, 204], el: 18},
  {h: 18.3, sun: [255, 182, 150], amb: [220, 190, 212], sky: [240, 150, 128, 70, 72, 150], el: 6},
  {h: 19.3, sun: [190, 190, 240], amb: [170, 172, 228], sky: [86, 84, 150, 26, 32, 84], el: 40},
  {h: 21, sun: [200, 206, 240], amb: [180, 188, 232], sky: [40, 46, 90, 10, 14, 40], el: 50},
  {h: 24, sun: [196, 202, 240], amb: [176, 184, 230], sky: [34, 40, 82, 8, 12, 36], el: 50},
];
// 夜の暗さ：はこにわぐらしの darkness()（ふだんの月 .66）と夜の暗さの色 dk を、画面にかさねる
const DARKM = 0.66;
const DK = [{h: 0, c: [12, 16, 50]}, {h: 4.5, c: [16, 20, 58]}, {h: 5.75, c: [64, 40, 92]}, {h: 6.5, c: [90, 60, 90]}, {h: 17, c: [96, 52, 44]}, {h: 18.3, c: [84, 42, 74]}, {h: 19.3, c: [42, 36, 104]}, {h: 21, c: [20, 24, 70]}, {h: 24, c: [12, 16, 50]}];
function darkness(h) {
  if (h >= 7 && h < 17) return 0;
  if (h >= 17 && h < 20.5) return (h - 17) / 3.5 * DARKM;
  if (h >= 20.5 || h < 4.5) return DARKM;
  return DARKM * (1 - (h - 4.5) / 2.5);
}
// 1日20分：昼（7〜17時）10分・夕方（17〜20.5時）1分半・夜（20.5〜4.5時）7分・朝（4.5〜7時）1分半。[はじめの時刻, おわりの時刻, 実際の秒]
const DAYSEG = [[7, 17, 600], [17, 20.5, 90], [20.5, 28.5, 420], [28.5, 31, 90]];
const DAYSEC = 1200;
const WXSKY = 0.65, WXGRAY = 0.85, WXAMB = 0.4;   // 雲の日の空：灰色にする量・灰色の明るさ・かげの色もよわくする割合
function hourAt(sec) {                    // 1日のはじめ（朝7時）からの秒 → 時刻
  let t = ((sec % DAYSEC) + DAYSEC) % DAYSEC;
  for (const [a, b, d] of DAYSEG) { if (t < d) return (a + (b - a) * t / d) % 24; t -= d; }
  return 7;
}
let daySec = 60;                          // 朝8時ごろからはじめる
function lerpRow(tab, h, k) {
  let i = 0; while (i < tab.length - 2 && tab[i + 1].h <= h) i++;
  const a = tab[i], b = tab[i + 1], t = Math.max(0, Math.min(1, (h - a.h) / (b.h - a.h)));
  const A = [].concat(a[k]), B = [].concat(b[k]);
  return A.map((v, j) => v + (B[j] - v) * t);
}
// 空（太陽・月・星）と雲（gfx.js）
const sky = makeSky(scene);
const skyHor = new THREE.Color(), skyTop = new THREE.Color(), dkCol = new THREE.Color();
let dkNow = 0;
function applyDay(under, now) {
  const h = hourAt(daySec);
  const S = lerpRow(DAYC, h, 'sun'), A = lerpRow(DAYC, h, 'amb'), K = lerpRow(DAYC, h, 'sky'), el = lerpRow(DAYC, h, 'el')[0];
  // 天気：日の光をよわく・空を灰色に（雲の多さぶん）
  const gm = WXSKY * wx.cloud;
  for (let i = 0; i < 3; i++) { S[i] *= wx.light; A[i] *= 1 - (1 - wx.light) * WXAMB; }
  for (const o of [0, 3]) { const l = (K[o] * 0.3 + K[o + 1] * 0.59 + K[o + 2] * 0.11) * WXGRAY; for (let i = 0; i < 3; i++) K[o + i] += (l - K[o + i]) * gm; }
  sun.color.setRGB(S[0] / 255, S[1] / 255, S[2] / 255, THREE.SRGBColorSpace);
  hemi.color.setRGB(A[0] / 255, A[1] / 255, A[2] / 255, THREE.SRGBColorSpace);
  U.sunC.value.set(S[0] / 255, S[1] / 255, S[2] / 255);
  U.ambC.value.set(A[0] / 255, A[1] / 255, A[2] / 255);
  // 日は東（+x）から西へ。夜は月が同じ道を通る
  const day = h >= 6 && h < 18, a = ((day ? h - 6 : (h + 6) % 24) / 12) * Math.PI;
  const e = el * Math.PI / 180;
  sunDir.set(Math.cos(a) * Math.cos(e), Math.sin(e), 0.3).normalize();
  // かげ：自分のまわりだけ。場所は1ブロックごとに動かす（ちらつかない）。動いた・日が動いた・世界がかわったときだけ作りなおす
  const tx = Math.round(pl.x), ty = Math.round(pl.y), tz = Math.round(pl.z);
  sun.target.position.set(tx, ty, tz);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, LOOK.shadowFar / 2);
  const sk = tx + ',' + ty + ',' + tz + ',' + Math.round(daySec / 2);
  if (sk !== shadowKey) { shadowKey = sk; renderer.shadowMap.needsUpdate = true; }
  skyHor.setRGB(K[0] / 255, K[1] / 255, K[2] / 255, THREE.SRGBColorSpace);
  skyTop.setRGB(K[3] / 255, K[4] / 255, K[5] / 255, THREE.SRGBColorSpace);
  dkNow = darkness(h);
  const su = sky.u;
  su.uHor.value.copy(skyHor); su.uTop.value.copy(skyTop); su.uT.value = now / 1000;
  su.uSunDir.value.copy(sunDir); su.uMoonDir.value.copy(sunDir); su.uSunC.value.copy(sun.color);
  su.uSunK.value = (day ? 1 : 0) * (1 - 0.9 * wx.cloud); su.uMoonK.value = (day ? 0 : 1) * (1 - 0.9 * wx.cloud); su.uStar.value = dkNow / DARKM * (1 - wx.cloud);
  sky.mesh.position.copy(camera.position);
  sky.cu.uSunC.value.copy(sun.color); sky.cu.uAmbC.value.copy(hemi.color); sky.cu.uCov.value = wx.cloud;
  sky.cu.uOff.value.set(daySec * 0.8, 0);   // 雲は1秒に0.8ブロック流れる
  sky.clouds.position.set(camera.position.x, LOOK.cloudY, camera.position.z);
  if (!under) scene.fog.color.copy(skyHor);
  if (water) {
    const wu = water.u;
    BLKU.uT.value = now / 1000; BLKU.uSea.value = SEA;
    wu.uT.value = now / 1000; wu.uSunDir.value.copy(sunDir); wu.uSunC.value.copy(sun.color).multiplyScalar(day ? 1 : 0.5); wu.uAmbC.value.copy(hemi.color);
    wu.uHor.value.copy(skyHor); wu.uTop.value.copy(skyTop);
    wu.fogColor.value.copy(scene.fog.color); wu.fogNear.value = scene.fog.near; wu.fogFar.value = scene.fog.far;
  }
  const dk = lerpRow(DK, h, 'c');
  dkCol.setRGB(dk[0] / 255, dk[1] / 255, dk[2] / 255);   // 画面の仕上げで、sRGB のままかさねる
  return h;
}

const texNames = [...new Set(BL.slice(1).filter(b => !b.tree && !b.item && !b.furn).flatMap(b => [...(b.all ? [b.all] : [b.top, b.side, b.bot]), ...(b.tex2 || [])]))];
const TEXPX = 128;                        // 1ブロックの絵の大きさ（px。tools/craft/make_tex.py と同じ）
const tex = {}, mats = {};
let water = null, trees = null, fx = null, furn = null;
function loadTex() {
  const ld = new THREE.TextureLoader();
  return Promise.all(texNames.map(n => new Promise((ok, ng) => ld.load('tex/' + n + '.png', t => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 4;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(TEXPX / t.image.width, TEXPX / t.image.height);
    tex[n] = t; ok();
  }, undefined, () => ng(new Error(n + '.png が読めない'))))).concat(
    // ノーマルマップ（<名前>_n.png。ある面だけ・きれいな画質だけ）と、水面のさざ波
    [...(qual === 'hi' ? texNames.filter(n => NRMTEX.has(n)) : []).map(n => [n, n + '_n']), ['ripple', 'ripple_n']].map(([k, f]) => new Promise(ok => ld.load('tex/' + f + '.png', t => {
      t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (k !== 'ripple') t.repeat.set(TEXPX / t.image.width, TEXPX / t.image.height);
      texN[k] = t; ok();
    }, undefined, () => ok())))));
}
// ノーマルマップのある面（tools/craft/make_tex.py の NRM と同じ）
const NRMTEX = new Set(['grass', 'grass_side', 'dirt', 'granite', 'cobble', 'gravel', 'path', 'dry', 'sand', 'snow', 'planks', 'log', 'logtop', 'leaves', 'brick', 'stonefloor', 'herrfloor', 'carpet', 'woodpath', 'hwall', 'logwall', 'plaster']);
const texN = {};
function matFor(n) {
  if (mats[n]) return mats[n];
  if (n === 'water') { water = makeWater(tex.water, texN.ripple); return (mats[n] = water.mat); }
  if (n === 'glass') { const m = blockMaterial({map: tex[n], vertexColors: true, transparent: true, depthWrite: false}); m.shadowSide = THREE.FrontSide; return (mats[n] = m); }
  return (mats[n] = blockMaterial({map: tex[n], normalMap: texN[n] || null, vertexColors: true, alphaTest: n === 'leaves' || n === 'door' ? 0.5 : 0}));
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
const COVER = {dark: 0.3, side: 0.07};   // 屋根の下・洞窟の明るさ：まっくらな所・まわりの空の見える列1つごとに足す分
const faceTex = (b, k) => b.all || b[k];

function showFace(id, nb) {
  if (nb === TRUNK) return !BL[id].water;
  if (nb === id && (BL[id].cut || BL[id].water)) return false;
  if (BL[id].water) return nb === 0 || BL[nb].cut;
  return !opaque(nb);
}

// 形のブロックの面：箱ごとの面を、マスの場所に置く（角の暗さ・ベベルはなし。空の見えかたの暗さだけ）
const connects = (x, y, z, dx, dz) => { const nb = get(x + dx, y, z + dz); return !!nb && (opaque(nb) || ['fence', 'edge', 'gate'].includes(BL[nb].shape)); };
const shapeOf = (x, y, z) => { const id = get(x, y, z), m = smeta[idx(x, y, z)] || 0; return {id, kind: BL[id].shape, o: {r: m & 3, open: !!(m & 4), top: !!(m & 8), alt: !!BL[id].alt, conn: (dx, dz) => connects(x, y, z, dx, dz)}}; };
function emitShape(buf, x, y, z, id, open) {
  const sh = shapeOf(x, y, z);
  let sky = 1;
  if (!open(x, y, z)) { let n = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) n += open(x + dx, y, z + dz); sky = COVER.dark + n * COVER.side; }
  for (const q of shapeQuads(sh.kind, sh.o)) {
    if (q.cull && opaque(get(x + q.cull[0], y + q.cull[1], z + q.cull[2]))) continue;
    const tn = q.t || BL[id].all;
    const o = buf[tn] || (buf[tn] = {p: [], n: [], u: [], c: [], i: [], q: [], e: [], w: []});
    const base = o.p.length / 3, n = q.n, an = [Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])];
    q.p.forEach((c, k) => {
      const px = x + c[0], py = y + c[1], pz = z + c[2];
      o.p.push(px, py, pz); o.n.push(n[0], n[1], n[2]);
      if (q.uv) o.u.push(q.uv[k][0], q.uv[k][1]);
      else if (an[0] >= an[1] && an[0] >= an[2]) o.u.push(n[0] > 0 ? -pz : pz, py);
      else if (an[1] >= an[2]) o.u.push(px, n[1] > 0 ? -pz : pz);
      else o.u.push(n[2] > 0 ? px : -px, py);
      o.q.push(k & 1, k >> 1, 0); o.e.push(0, 0, 0, 0);
      o.c.push(sky, sky, sky);
    });
    o.i.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  }
}

const NC = W / CH;
const OCEAN_FAR = 500;                  // 島の外の海を、世界のはしからどこまでひろげるか（ブロック）
const chunks = [];                      // [cx+cz*NC] = Group
function buildChunk(cx, cz) {
  const key = cx + cz * NC;
  if (chunks[key]) { scene.remove(chunks[key]); chunks[key].children.forEach(m => m.geometry.dispose()); }
  const buf = {};
  const x0 = cx * CH, z0 = cz * CH;
  // 列ごとの、いちばん上のふさがったブロック（まわり2マスまで）：それより下の面は、屋根の下・洞窟
  const CW = CH + 4, colTop = new Int16Array(CW * CW);
  for (let z = 0; z < CW; z++) for (let x = 0; x < CW; x++) { let y = H - 1; while (y >= 0 && !opaque(get(x0 + x - 2, y, z0 + z - 2))) y--; colTop[z * CW + x] = y; }
  const open = (x, y, z) => y > colTop[(z - z0 + 2) * CW + x - x0 + 2] ? 1 : 0;
  for (let y = 0; y < H; y++) for (let z = z0; z < z0 + CH; z++) for (let x = x0; x < x0 + CH; x++) {
    const id = world[idx(x, y, z)];
    if (!id || id === TRUNK) continue;
    const b = BL[id];
    if (b.shape) { emitShape(buf, x, y, z, id, open); continue; }
    const lowTop = b.water && get(x, y + 1, z) !== WATER;
    for (const f of FACES) {
      const nx = x + f.d[0], ny = y + f.d[1], nz = z + f.d[2];
      if (!showFace(id, get(nx, ny, nz))) continue;
      const tn = faceTex(b, f.k);
      const o = buf[tn] || (buf[tn] = {p: [], n: [], u: [], c: [], i: [], q: [], e: [], w: []});
      const base = o.p.length / 3;
      const ao = [];
      // 空が見えるか：見えないときは、まわり8列の空の見える割合で暗くする
      let sky = 1;
      if (!open(nx, ny, nz)) { let n = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) n += open(nx + dx, ny, nz + dz); sky = COVER.dark + n * COVER.side; }
      const wet = sky === 1 && get(nx, ny, nz) === WATER ? (f.d[1] > 0 ? 1 : 0.5) : 0;
      // 接する2つの向き
      const ax = f.d[0] ? [1, 2] : f.d[1] ? [0, 2] : [0, 1];
      // 出っぱった辺（となりに同じ面がつづかない辺）：角のてりをつける
      const ed = [0, 0, 0, 0];
      if (!b.water && !b.cut) for (let k = 0; k < 4; k++) {
        const s0 = [x, y, z]; s0[ax[k >> 1]] += k & 1 ? 1 : -1;
        ed[k] = !opaque(get(s0[0], s0[1], s0[2])) && !opaque(get(s0[0] + f.d[0], s0[1] + f.d[1], s0[2] + f.d[2])) ? 1 : 0;
      }
      for (const c of f.c) {
        const px = x + c[0], py = y + (lowTop && c[1] ? 0.88 : c[1]), pz = z + c[2];
        o.p.push(px, py, pz);
        o.n.push(f.d[0], f.d[1], f.d[2]);
        const uv = f.uv([px, py, pz]);
        o.u.push(uv[0], uv[1]);
        o.q.push(c[ax[0]], c[ax[1]], wet); o.e.push(ed[0], ed[1], ed[2], ed[3]);
        if (b.water) {
          // 深さ（下につづく水の数）と、岸に近いか（この角のまわり4マスに、水でない物があるか）
          let dep = 0; while (dep < 4 && get(x, y - 1 - dep, z) === WATER) dep++;
          let shore = 0;
          for (const ox of [-1, 0]) for (const oz of [-1, 0]) { const t = get(x + c[0] + ox, y, z + c[2] + oz); if (t !== WATER && t !== 0) shore = 1; }
          o.w.push(dep / 4, shore);
        }
        // 角の暗さ
        const s = [nx, ny, nz], s1 = s.slice(), s2 = s.slice(), s3 = s.slice();
        const o1 = c[ax[0]] ? 1 : -1, o2 = c[ax[1]] ? 1 : -1;
        s1[ax[0]] += o1; s2[ax[1]] += o2; s3[ax[0]] += o1; s3[ax[1]] += o2;
        const a = opaque(get(...s1)) ? 1 : 0, bb = opaque(get(...s2)) ? 1 : 0, cc = opaque(get(...s3)) ? 1 : 0;
        const lv = a && bb ? 0 : 3 - a - bb - cc;
        ao.push(lv);
        const l = AOC[lv] * sky;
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
    if (tn === 'water') geo.setAttribute('aW', new THREE.Float32BufferAttribute(o.w, 2));
    else { geo.setAttribute('aQ', new THREE.Float32BufferAttribute(o.q, 3)); geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(o.e, 4)); }
    const m = new THREE.Mesh(geo, matFor(tn));
    if (tn === 'water') m.renderOrder = 1; else if (tn === 'glass') m.renderOrder = 2; else { m.castShadow = true; m.receiveShadow = true; }
    g.add(m);
  }
  chunks[key] = g;
  scene.add(g);
  if (trees) trees.buildDecor(cx, cz, seed, qual === 'lo');
}
function setBlock(x, y, z, id, m) {
  const was = get(x, y, z), i = idx(x, y, z), wasM = smeta[i] || 0;
  world[i] = id;
  edits[i] = id;
  if (m) smeta[i] = m; else delete smeta[i];
  // ドアは、上と下の2マス：かたほうがなくなれば、もうかたほうも
  if (BL[was] && BL[was].shape === 'door' && id !== was) { const d = wasM & 8 ? -1 : 1, j = idx(x, y + d, z); if (inW(x, y + d, z) && world[j] === was) setBlock(x, y + d, z, 0); }
  const cx = Math.floor(x / CH), cz = Math.floor(z / CH);
  const todo = new Set([cx + ',' + cz]);
  // さかいのブロックは、となりの区画の面・角の暗さもかわる
  for (const dx of [-2, 0, 2]) for (const dz of [-2, 0, 2]) {
    const X = Math.floor((x + dx) / CH), Z = Math.floor((z + dz) / CH);
    if (X >= 0 && Z >= 0 && X < NC && Z < NC) todo.add(X + ',' + Z);
  }
  for (const k of todo) { const [a, b] = k.split(',').map(Number); buildChunk(a, b); }
  renderer.shadowMap.needsUpdate = true;
  saveT = saveT || 1;
  // 木の根もとの地面がなくなったら、木はたおれる
  const up = treeAt.get(idx(x, Math.min(H - 1, y + 1), z));
  if (up && up.y === y + 1 && !solid(id)) fellTree(up, Math.random() * 6.283);
}

// ---- 自分 ----
const pl = {x: W / 2, y: 30, z: W / 2, vx: 0, vy: 0, vz: 0, ground: false};
let yaw = 0, pitch = 0;
const topY = (x, z) => { let y = H - 1; while (y > 0 && !solid(get(x, y, z))) y--; return y; };
// (cx,cz) から外へ、草の上（木と水の上でない所）をさがす
function findGrass(cx, cz, skip) {
  for (let r = 0; r < W / 2; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const X = cx + dx, Z = cz + dz;
    if (inW(X, 0, Z) && get(X, topY(X, Z), Z) === GRASS && !(skip && skip.has(X + ',' + Z))) return {x: X, z: Z};
  }
  return {x: cx, z: cz};
}
// はじめの場所：山の反対がわの平地
function startCell() {
  const a = hash(1, 2, seed) * 6.283 + Math.PI;
  return findGrass(Math.round(W / 2 + Math.cos(a) * ISLE.R * START_AT), Math.round(W / 2 + Math.sin(a) * ISLE.R * START_AT));
}
const START_AT = 0.38;
const TEMPLE_AT = 10;                    // 神殿を置く、はじめの場所からのきょり（ブロック）
// 神殿の場所をさがして、地面をならして置く（木・水・海のない所を、北のほうからさがす）
function placeTemple() {
  const [w, d] = FURN.temple.sz;
  for (let r = TEMPLE_AT; r < TEMPLE_AT + 14; r++) for (let k = 0; k < 24; k++) {
    const a = -Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.22, x = Math.floor(home.x + 0.5 + Math.cos(a) * r) - 1, z = Math.floor(home.z + 0.5 + Math.sin(a) * r);
    if (!inW(x - 2, 0, z - 2) || !inW(x + w + 2, 0, z + d + 3)) continue;
    let ok = true, y = 0, n = 0;
    for (let X = x - 1; X <= x + w && ok; X++) for (let Z = z - 1; Z <= z + d + 1 && ok; Z++) {
      const t = topY(X, Z), id = get(X, t, Z);
      if (id !== GRASS && id !== DIRT && id !== DRY && id !== PATH) ok = false;   // 水・石・砂・木の根もとの所は、さける
      for (let Y = t + 1; Y < t + 4; Y++) if (get(X, Y, Z) === TRUNK) ok = false;
      y += t; n++;
    }
    if (!ok) continue;
    y = Math.round(y / n);
    for (let X = x - 1; X <= x + w; X++) for (let Z = z - 1; Z <= z + d + 1; Z++) {
      for (let Y = y + 1; Y < y + 8; Y++) if (get(X, Y, Z)) { world[idx(X, Y, Z)] = 0; edits[idx(X, Y, Z)] = 0; }
      for (let Y = Math.min(y, topY(X, Z)) - 0; Y <= y; Y++) { const id = Y === y ? GRASS : DIRT; if (get(X, Y, Z) !== id && (!get(X, Y, Z) || Y === y)) { world[idx(X, Y, Z)] = id; edits[idx(X, Y, Z)] = id; } }
    }
    if (furn.canPut('temple', x, y + 1, z, 0)) { furn.add('temple', x, y + 1, z, 0); return true; }
  }
  return false;
}
// 切り株（お話の調べの場所）：はじめの場所から東の、たいらな草の所（3×3）。見えるだけの物で、ぶつからない
let ambT = 0, night = null, fin = null, lightCd = 0, freezeT = 0, fovPunch = 0, flashT = 0;   // ぶつかったときの一瞬の止まり・光のときの画角・画面の白
let stump = null;
function placeStump() {
  const sp = st.stump;
  if (sp) { stump = makeStump(scene, sp[0], sp[1], sp[2]); return; }
  for (let r = 8; r < 24; r++) for (let k = 0; k < 24; k++) {
    const a = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.26, x = Math.floor(home.x + 0.5 + Math.cos(a) * r), z = Math.floor(home.z + 0.5 + Math.sin(a) * r);
    if (!inW(x - 3, 0, z - 3) || !inW(x + 3, 0, z + 3)) continue;
    const y0 = topY(x, z); let ok = true;
    for (let X = x - 2; X <= x + 2 && ok; X++) for (let Z = z - 2; Z <= z + 2 && ok; Z++) {
      const t = topY(X, Z), id = get(X, t, Z);
      if (t !== y0 || (id !== GRASS && id !== DIRT)) ok = false;
      for (let Y = t + 1; Y < t + 5; Y++) if (get(X, Y, Z) === TRUNK || furn.furnAt(X, Y, Z)) ok = false;
    }
    if (!ok) continue;
    st.stump = [x, y0 + 1, z]; stump = makeStump(scene, x, y0 + 1, z); saveT = saveT || 1; return;
  }
  st.stump = [Math.floor(home.x) + 8, topY(Math.floor(home.x) + 8, Math.floor(home.z)) + 1, Math.floor(home.z)];
  stump = makeStump(scene, ...st.stump);
}
const YARDR = 3;                         // 材料置き場を置く、はじめの場所からのきょり（ブロック）                   // はじめの場所（中心から。半径の割合）
function spawn() {
  const {x, z} = startCell();
  pl.x = x + 0.5; pl.z = z + 0.5; pl.y = topY(x, z) + 1; pl.vx = pl.vy = pl.vz = 0;
}
// (x,y,z) に、体（はんけい r・高さ h）を おいたとき、ぶつかる物のいちばん上の高さ。ぶつからなければ -1。sp＝せいれい（ドア・柵のドアは通れる）
function hitTop(x, y, z, r = PW, h = PH, sp = false) {
  const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y), y1 = Math.floor(y + h - 0.001), z0 = Math.floor(z - r), z1 = Math.floor(z + r);
  let top = -1;
  for (let Y = y0; Y <= y1; Y++) for (let Z = z0; Z <= z1; Z++) for (let X = x0; X <= x1; X++) {
    if (X < 0 || Z < 0 || X >= W || Z >= W) return Infinity;
    const id = get(X, Y, Z);
    if (id && BL[id].shape) {
      const k = BL[id].shape;
      if (sp && (k === 'door' || k === 'gate')) continue;
      const sh = shapeOf(X, Y, Z);
      for (const b of shapeBoxes(k, sh.o)) if (x + r > X + b[0] && x - r < X + b[3] && y + h > Y + b[1] && y < Y + b[4] && z + r > Z + b[2] && z - r < Z + b[5]) top = Math.max(top, Y + b[4]);
      continue;
    }
    if (solid(id)) { top = Math.max(top, Y + 1); continue; }
    const f = furn && furn.blockAt(X, Y, Z);   // 家具：その高さまで（ラグ・カーテン・額はぶつからない）
    if (f && y < Y + furn.height(f.id) && y + h > Y) top = Math.max(top, Y + furn.height(f.id));
  }
  return top;
}
const hitsAt = (x, y, z, r, h, sp) => hitTop(x, y, z, r, h, sp) >= 0;
// 落ちた先の足もとの高さ（ふつうのブロックなら 次のマスの上。階段・坂・家具なら、その高さ）
const landY = (x, y, z, r = PW, h = PH) => { const t = hitTop(x, y, z, r, h); return (t === Infinity ? Math.floor(y) + 1 : t) + 1e-4; };
const inWater = () => get(Math.floor(pl.x), Math.floor(pl.y + 0.4), Math.floor(pl.z)) === WATER;

const keys = {};
let ladD = 0, bubT = 0, stepD = 0, wasWet = false, landDip = 0, bobAmt = 0, stepLag = 0;   // stepLag：段をのぼったとき、目の高さが少しおくれてついてくる分   // 足音までの道のり・水の中だったか・着地のしずみ・歩きのゆれの大きさ
const DIVE_PITCH = -0.45;                 // 水面で、これより下を向いて進むと、もぐる（ラジアン）
const STEPH = 0.51, LADDERV = 2.6;       // のぼれる段の高さ（ブロック）・はしごをのぼる速さ
const BOB = 0.04;                        // 歩くときの目のゆれ（ブロック）
const mv = {x: 0, z: 0};               // スティック（-1〜1）
let jumpHeld = false;
function step(dt) {
  const wet = inWater();
  let mvx = mv.x, fz = mv.z;
  if (keys.KeyW) fz += 1; if (keys.KeyS) fz -= 1; if (keys.KeyA) mvx -= 1; if (keys.KeyD) mvx += 1;
  const len = Math.hypot(mvx, fz); if (len > 1) { mvx /= len; fz /= len; }
  const head = get(Math.floor(pl.x), Math.floor(pl.y + EYE), Math.floor(pl.z)) === WATER;   // 顔まで水の中
  const dive = wet && (head || pitch < DIVE_PITCH) ? fz * Math.sin(pitch) : 0;                // 見ている向きへ泳ぐ（上下）
  if (dive) { fz *= Math.cos(pitch); }
  const under = pl.ground && !wet ? BL[get(Math.floor(pl.x), Math.floor(pl.y - 0.1), Math.floor(pl.z))] : null;
  const sp = wet ? SWIM : WALK * (under && under.fast || 1) * gearAt('walk', pw.gear.walk);
  const sn = Math.sin(yaw), cs = Math.cos(yaw);
  // 前は -z（カメラの向き）
  const tx = (mvx * cs - fz * sn) * sp, tz = (-mvx * sn - fz * cs) * sp;
  const k = pl.ground || wet ? 1 : 0.35;   // 空中は少しだけ向きをかえられる
  pl.vx += (tx - pl.vx) * Math.min(1, 12 * k * dt);
  pl.vz += (tz - pl.vz) * Math.min(1, 12 * k * dt);
  const jump = jumpHeld || keys.Space;
  if (wet) {
    // 水面ではうかぶ。顔まで入ると、ゆっくりしずむ。見ている向きに進むと、もぐる・うかぶ。ジャンプで上がる
    const ty = jump ? RISE : dive ? dive * SWIM : head ? -SINK : 0;
    pl.vy += (ty - pl.vy) * Math.min(1, 6 * dt);
  } else {
    pl.vy -= GRAV * dt; pl.vy = Math.max(pl.vy, -40);
    if (jump && pl.ground) { pl.vy = JUMPV; const k0 = BFOOT[get(Math.floor(pl.x), Math.floor(pl.y - 0.1), Math.floor(pl.z))]; if (k0) playU(k0, FOOTVOL * 0.9, 1.25); }
    // はしご：前へ（上を向いていれば上へ・下を向いていれば下へ）。なにもしないと、つかまったまま
    const lad = [0.2, 0.9].some(k => { const id = get(Math.floor(pl.x), Math.floor(pl.y + k), Math.floor(pl.z)); return id && BL[id].shape === 'ladder'; });
    if (lad) { pl.vy = jump ? LADDERV : fz > 0.1 ? (pitch > -0.3 ? LADDERV : -LADDERV) : fz < -0.1 ? -LADDERV : 0; ladD += Math.abs(pl.vy) * dt; if (ladD > 0.55) { ladD = 0; playU('ladder', 0.5, 0.95); } }
  }
  // 軸ごとに動かして、ぶつかったら止める
  const wasGround = pl.ground, fallV = pl.vy, x0 = pl.x, z0 = pl.z;
  // 半ブロックまでの段（階段・坂・橋・低い家具）は、そのまま のぼる
  const stepUp = (x, z) => {
    if (!pl.ground || wet || hitsAt(x, pl.y + STEPH, z) || hitsAt(pl.x, pl.y + STEPH, pl.z)) return false;
    pl.y += STEPH; stepLag = Math.min(STEPH * 1.2, stepLag + STEPH); return true;
  };
  let nx = pl.x + pl.vx * dt;
  if (hitsAt(nx, pl.y, pl.z) && !stepUp(nx, pl.z)) { nx = pl.x; pl.vx = 0; }
  pl.x = nx;
  let nz = pl.z + pl.vz * dt;
  if (hitsAt(pl.x, pl.y, nz) && !stepUp(pl.x, nz)) { nz = pl.z; pl.vz = 0; }
  pl.z = nz;
  let ny = pl.y + pl.vy * dt;
  pl.ground = false;
  if (hitsAt(pl.x, ny, pl.z)) {
    if (pl.vy < 0) { ny = landY(pl.x, ny, pl.z); pl.ground = true; if (hitsAt(pl.x, ny, pl.z)) ny = pl.y; }
    else ny = pl.y;
    pl.vy = 0;
  }
  pl.y = ny;
  if (pl.y < -10) spawn();
  // 足音：地面を FOOTSTEP ブロック歩くごと・着地したとき
  const fm = () => wet ? 'twater' : BFOOT[get(Math.floor(pl.x), Math.floor(pl.y - 0.1), Math.floor(pl.z))];
  if (head && wet) { bubT -= dt; if (bubT <= 0) { bubT = 2 + Math.random() * 2.5; playU('bubble', 0.22, 0.9 + Math.random() * 0.3); } }
  if (wet !== wasWet) { wasWet = wet; if (Math.abs(fallV) > 2 || wet) { playU('splash', 0.3); fx.splash(pl.x, SEA + 0.9, pl.z, wet ? 1 : 0.6); } }
  if (pl.ground && !wasGround && fallV < -4) { const k = fm(); if (k) playU(k, FOOTVOL * 1.6, 0.95); stepD = 0; landDip = Math.min(0.16, -fallV * 0.012); if (fallV < -7 && !wet) { fx.dust(pl.x, pl.y, pl.z, 8, 1.2); playU('dust', 0.5, 0.9); buzz(18); } else buzz(6); }
  else if (pl.ground || wet) {
    stepD += Math.hypot(pl.x - x0, pl.z - z0);
    if (stepD >= FOOTSTEP) { stepD = 0; const k = fm(); if (k) playU(k, FOOTVOL * (k === 'twater' ? 0.6 : 1), k === 'twater' ? 1.3 : 1); }
  }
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
    // 家具（その高さの箱）・雑草（草の高さの箱）
    const f = furn && furn.furnAt(x, y, z);
    if (f && rayBox(o, dir, x, y, z, x + 1, y + furn.height(f.id), z + 1) <= REACH) return {x, y, z, n, furn: f};
    if (!id && y > 0 && solid(get(x, y - 1, z)) && get(x, y - 1, z) !== TRUNK) { const d = weedAt(x, y, z); if (d && rayBox(o, dir, x + 0.15, y, z + 0.15, x + 0.85, y + WEEDH, z + 0.85) <= REACH) return {x, y, z, n, weed: d}; }
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; n = [-sx, 0, 0]; }
    else if (ty < tz) { y += sy; t = ty; ty += tdy; n = [0, -sy, 0]; }
    else { z += sz; t = tz; tz += tdz; n = [0, 0, -sz]; }
  }
  return null;
}

// ---- せいれい ----
// 形・骨の動き・色は、はこにわぐらしの 3D のせいれい（js/3d/spirits.js）をそのまま使う。1ブロック＝ゲームの1マス。くらしは craft/life.js
let spirits = null, spH = 1, home = {x: W / 2, z: W / 2}, life = null;
let sps = [], SP_R = 0.3;
function spirit3dHeight() {
  // 休みの形の高さ（いちばん高い属性）
  let h = 0;
  for (const el of ELS) { const g = spirits.M[el].body; g.computeBoundingBox(); h = Math.max(h, g.boundingBox.max.y); }
  return h;
}
// ねらいの先のせいれい（ブロックより手前のときだけ）
function rayBox(o, d, x0, y0, z0, x1, y1, z1) {
  let tn = -Infinity, tf = Infinity;
  for (const [oo, dd, a, b] of [[o.x, d.x, x0, x1], [o.y, d.y, y0, y1], [o.z, d.z, z0, z1]]) {
    if (Math.abs(dd) < 1e-9) { if (oo < a || oo > b) return Infinity; continue; }
    let t1 = (a - oo) / dd, t2 = (b - oo) / dd;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tn = Math.max(tn, t1); tf = Math.min(tf, t2);
  }
  return tn <= tf && tf > 0 ? Math.max(tn, 0) : Infinity;
}
function spRay(blk) {
  const d = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation), o = camera.position;
  let lim = blk ? rayBox(o, d, blk.x, blk.y, blk.z, blk.x + 1, blk.y + 1, blk.z + 1) : REACH, best = null;
  for (const s of sps) {
    const t = rayBox(o, d, s.x - SP_R, s.y, s.z - SP_R, s.x + SP_R, s.y + spH, s.z + SP_R);
    if (t <= REACH && t < lim) { lim = t; best = s; }
  }
  return best;
}
const spTap = s => life.tap(s);

// 自分でかれる雑草（はこにわぐらしの雑草と同じ素材をおとす）：草むらの形の名前 → 素材
const WEEDMAT = {weed0g: 'shina', weed0k: 'kasa', weedc: 'funba', clover: 'seed_clover', bellf: 'seed_bellf', salvia: 'seed_salvia', lily: 'seed_lily'};   // 草むらの形の名前 → もらう物（雑草は素材・花はたね）
const WEEDH = 0.4, WEEDT = 0.3;           // ねらう高さ（ブロック）・かるのにかかる秒
function weedAt(x, y, z) { if (topY(x, z) !== y - 1) return null; const d = decorAt(x, z); return d && WEEDMAT[d.k] ? d : null; }
// ---- 生えなおす・かった草・つんだベリー ----
const REGROW = 3 * 1200;                 // たおした木が、なえからもとの木にもどるまで（秒。3日）
const MOWBACK = 3 * 1200;                // かった草むらが、また生えるまで（秒。3日）
const BERRYBACK = 1200;                  // つんだベリーに、また実がなるまで（秒。1日）
const planted = new Map();               // うえた花：マス x+z*W → 花の名前（clover・bellf・salvia・lily）
const mowedM = new Map(), picked = new Map();   // マス x+z*W → かった時・木の番号 → つんだ時（daySec）
const mowed = (x, z) => mowedM.has(x + z * W);
function decorAt(x, z) { if (!inW(x, 0, z) || mowed(x, z)) return null; const y = topY(x, z); return trees.landDecor(x, y, z, get(x, y, z), seed, qual === 'lo'); }
function mow(x, z) { mowedM.set(x + z * W, daySec); trees.buildDecor(Math.floor(x / CH), Math.floor(z / CH), seed, qual === 'lo'); saveT = saveT || 1; }
// 2秒ごと：なえを育てる・育ったら幹を置く・草と実をもどす
let growT = 0;
function regrow() {
  for (const [id, at] of cutTrees) {
    const t = treeList[id], k = (daySec - at) / REGROW;
    if (daySec - at < 3) continue;          // たおれるとちゅう
    const okGround = solid(get(t.x, t.y - 1, t.z)) && get(t.x, t.y - 1, t.z) !== TRUNK && !get(t.x, t.y, t.z);
    if (!okGround) { if (trees.objs.has(id)) { trees.objs.get(id).g.removeFromParent(); trees.objs.delete(id); } continue; }
    if (!trees.objs.has(id)) trees.add(t);
    if (k < 1) { trees.grow(id, k); continue; }
    // 育った：幹の所があいていて、自分もせいれいもいなければ、もとの木に
    const cells = TREEKIND[t.kind].cells;
    let free = true;
    for (let j = 0; j < cells; j++) if (get(t.x, t.y + j, t.z)) free = false;
    const inBox = (x, y, z, r, h) => t.x + 1 > x - r && t.x < x + r && t.z + 1 > z - r && t.z < z + r && t.y + cells > y && t.y < y + h;
    if (inBox(pl.x, pl.y, pl.z, PW, PH) || sps.some(s => inBox(s.x, s.y, s.z, SP_R, spH))) free = false;
    trees.grow(id, 1);
    if (!free) continue;
    cutTrees.delete(id);
    for (let j = 0; j < cells; j++) { const i = idx(t.x, t.y + j, t.z); world[i] = TRUNK; treeAt.set(i, t); }
    saveT = saveT || 1;
  }
  const re = new Set();
  for (const [k, at] of mowedM) if (daySec - at >= MOWBACK) { mowedM.delete(k); re.add(Math.floor((k % W) / CH) + ',' + Math.floor(Math.floor(k / W) / CH)); }
  for (const r of re) { const [a, b] = r.split(',').map(Number); trees.buildDecor(a, b, seed, qual === 'lo'); }
  for (const [id, at] of picked) if (daySec - at >= BERRYBACK || cutTrees.has(id)) { picked.delete(id); trees.setFruit(id, true); }
}

// ---- 天気：その日の天気は、日の番号と世界の種からきまる。p＝なる割合・cloud＝雲の多さ・light＝日の光の強さ ----
const WX = {sun: {p: 0.6, cloud: 0, light: 1}, cloud: {p: 0.2, cloud: 0.55, light: 0.82}, rain: {p: 0.2, cloud: 1, light: 0.62}};
const WXFADE = 25;                       // 天気がかわるのにかかる秒
const dayNo = () => Math.floor(daySec / DAYSEC);
let wxForce = null;
function wxOf(d) {
  if (wxForce) return wxForce;
  if (st.stormDay === d) return 'rain';   // 霧のむこうの影の前の日は、あらし
  if (d <= 0) return 'sun';              // 1日めは晴れ
  let r = hash(d, 7, seed);
  for (const k in WX) { if ((r -= WX[k].p) < 0) return k; }
  return 'sun';
}
const wx = {cloud: 0, light: 1, rain: 0};   // いまの天気（ゆっくりかわる）
function wxStep(el) {
  const k = wxOf(dayNo()), W1 = WX[k], f = Math.min(1, el / WXFADE);
  wx.cloud += (W1.cloud - wx.cloud) * f; wx.light += (W1.light - wx.light) * f; wx.rain += ((k === 'rain' ? 1 : 0) - wx.rain) * f;
}

// 置く前に、置く所に うすい形（体にかさなって置けない所は 赤）
const ghost = new THREE.Mesh(new THREE.BoxGeometry(1.006, 1.006, 1.006), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false})); ghost.visible = false; ghost.renderOrder = 5; scene.add(ghost);
function ghostUpdate() {
  const it = inv[sel];
  if (!aim || paused || !it || BL[it.id].item || BL[it.id].furn || aim.weed) { ghost.visible = false; return; }
  const x = aim.x + aim.n[0], y = aim.y + aim.n[1], z = aim.z + aim.n[2];
  if (!inW(x, y, z) || (get(x, y, z) && !BL[get(x, y, z)].water)) { ghost.visible = false; return; }
  const bad = solid(it.id) && hitsBody(x, y, z);
  ghost.position.set(x + 0.5, y + 0.5, z + 0.5); ghost.material.color.setHex(bad ? 0xff6a5a : 0xffffff); ghost.material.opacity = bad ? 0.3 : 0.18 + 0.05 * Math.sin(performance.now() / 260); ghost.visible = true;
}
// ---- ほる・置く ----
let spAim = null;
let aim = null, digging = false, digT = 0, digKey = '', digHit = -1;
const prog = $('prog'), progBar = prog.firstChild;
// 家具の材質の音と、さわったときのぷるん（つぶれてもどる）。もとからある音の高さを変えた物で、聞いていない
const sndFurn = (id, v = 1) => { const s = SNDOF[FURN[id].snd]; if (s) playU(s[0], s[1] * v, s[2] * (0.94 + Math.random() * 0.12)); };
const wobs = [];
function wobble(o, a = 1) { o.g.scale.set(1 + 0.1 * a, 1 - 0.14 * a, 1 + 0.1 * a); if (!wobs.some(w => w.o === o)) wobs.push({o, a, t: 0}); else wobs.find(w => w.o === o).t = 0; }
function wobStep(dt) {
  for (let i = wobs.length - 1; i >= 0; i--) {
    const w = wobs[i]; w.t += dt; const k = Math.exp(-w.t * 7) * Math.cos(w.t * 22);
    w.o.g.scale.set(1 + 0.1 * w.a * k, 1 - 0.14 * w.a * k, 1 + 0.1 * w.a * k);
    if (w.t > 0.7) { w.o.g.scale.set(1, 1, 1); wobs.splice(i, 1); }
  }
}
function place() {
  if (!aim) return;
  if (aim.furn && FURN[aim.furn.id].snd && !inv[sel]) { sndFurn(aim.furn.id); wobble(aim.furn); buzz(6); if (FURN[aim.furn.id].light) playU('click', 0.2, 1.6); return; }   // 手があいているとき、さわると鳴る
  if (aim.furn && FURN[aim.furn.id].ui) { openFurn(aim.furn); return; }   // 作業台・箱など：画面をひらく
  if (aim.weed) return;
  if (toggleShape(aim.x, aim.y, aim.z)) return;   // ドア・柵のドアは、さわるとひらく・しまる
  const x = aim.x + aim.n[0], y = aim.y + aim.n[1], z = aim.z + aim.n[2];
  if (!inW(x, y, z)) return;
  const cur = get(x, y, z);
  if (cur && !BL[cur].water) return;
  const it = inv[sel];
  if (!it) return;
  const id = it.id;
  if (BL[id].item) { if (BL[id].item.startsWith('seed_')) plantSeed(id, x, y, z, it); else if (BL[id].item === 'fukuro') openFukuro(it); return; }   // 素材は置けない（たねは うえる）
  if (BL[id].furn) { putFurn(BL[id].furn, x, y, z, it); return; }
  if (BL[id].shape) { putShape(id, x, y, z, it); return; }
  if (solid(id)) {
    // 自分の体に重なる所には置かない
    if (x + 1 > pl.x - PW && x < pl.x + PW && z + 1 > pl.z - PW && z < pl.z + PW && y + 1 > pl.y && y < pl.y + PH) return;
    if (sps.some(s => x + 1 > s.x - SP_R && x < s.x + SP_R && z + 1 > s.z - SP_R && z < s.z + SP_R && y + 1 > s.y && y < s.y + spH)) return;
  }
  setBlock(x, y, z, id);
  sndPut(BMAT[id]);
  fx.placeBlock(id, x, y, z); fx.hand.place();
  if (--it.n <= 0) inv[sel] = null;
  drawBar();
}
// ---- 冒険で見つかる物：宝のしるし（光る×・ほると、ふしぎなふくろと、ときどき家具）・ふしぎなふくろ（あけると、素材・たね・家具など） ----
// もとの treasure.js：宝＝ふしぎなふくろ1こと、家具1つ（神殿から12マスより遠い所）。ふくろ＝素材2しゅるい（8こ・5こ）40%・たね3こ 25%・丸太10こ 15%・ふしぎな種 10%・地図のきれはし 7%・家具 3%
const FURNPOOL = () => Object.keys(FURN).filter(k => !FURN[k].fixed && !KWR.has(k) && FURN[k].cat !== 'guard').map(k => FURNID[k]);
const TRMATS = ['wood', 'stone', 'eda', 'shina', 'kasa', 'funba'], TRSEEDS = ['seed_clover', 'seed_bellf', 'seed_salvia', 'seed_lily'];
const tpick = L => L[Math.floor(Math.random() * L.length)];
function giveFound(id, n) { const l = addItem(id, n); if (l) fx.dropItem(id, l, pl.x, pl.y + 1, pl.z); feedAdd(id, n - l || n); drawBar(); }
function openFukuro(it) {
  if (--it.n <= 0) inv[sel] = null;
  const q = Math.random(), got = [];
  if (q < 0.4) { const a = tpick(TRMATS); let b = tpick(TRMATS); if (b === a) b = TRMATS[(TRMATS.indexOf(a) + 1) % TRMATS.length]; giveFound(MATID[a], 8); giveFound(MATID[b], 5); got.push(BL[MATID[a]].n + '×8', BL[MATID[b]].n + '×5'); }
  else if (q < 0.65) { const k = MATID[tpick(TRSEEDS)]; giveFound(k, 3); got.push(BL[k].n + '×3'); }
  else if (q < 0.8) { giveFound(LOG, 10); got.push('丸太×10'); }
  else if (q < 0.9) { giveFound(MATID.seed_bellf, 1); got.push('ふしぎな種（ききょう）'); }
  else if (q < 0.97) { treasureMarks(1); got.push('宝の場所のしるし'); }
  else { const f = tpick(FURNPOOL()); giveFound(f, 1); got.push(BL[f].n); }
  playU('gfopen', 0.8, 1); playU('rwget', 0.35, 1.3); buzz(12); fx.sparkle(pl.x, pl.y + 1.2, pl.z, 14); toast('ふしぎなふくろ：' + got.join('・')); drawBar();
}
let trMesh = new Map();
function trShow() {
  for (const [k, m] of trMesh) if (!(st.tr || []).some(p => p.join() === k)) { scene.remove(m); trMesh.delete(k); }
  for (const p of st.tr || []) {
    const k = p.join(); if (trMesh.has(k)) continue;
    const g = new THREE.Group(), M = new THREE.MeshBasicMaterial({color: 0xffd257, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending});
    for (const r of [0.785, -0.785]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.2), M); b.rotation.x = -Math.PI / 2; b.rotation.z = r; b.position.y = 0.04; g.add(b); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.5, 8, 1, true), new THREE.MeshBasicMaterial({color: 0xffe9a0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending})); beam.position.y = 2.2; g.add(beam);
    g.position.set(p[0] + 0.5, p[1] + 1.02, p[2] + 0.5); scene.add(g); trMesh.set(k, g);
  }
}
function treasureMarks(n) {
  const h = home, out = [];
  for (let t = 0; t < 400 && out.length < n; t++) {
    const a = Math.random() * 6.283, r = 14 + Math.random() * 34, x = Math.floor(h.x + Math.cos(a) * r), z = Math.floor(h.z + Math.sin(a) * r);
    if (!inW(x, 0, z)) continue;
    const y = topY(x, z), id = get(x, y, z);
    if (y < SEA + 1 || (id !== GRASS && id !== DIRT && id !== DRY) || get(x, y + 1, z) || (st.tr || []).some(q => Math.hypot(q[0] - x, q[2] - z) < 6) || out.some(q => Math.hypot(q[0] - x, q[2] - z) < 6)) continue;
    out.push([x, y, z]);
  }
  st.tr = [...(st.tr || []), ...out]; trShow(); saveT = saveT || 1;
}
// 宝のしるしの地面をほったとき
function treasureDug(x, y, z) {
  const i = (st.tr || []).findIndex(q => q[0] === x && q[2] === z && Math.abs(q[1] - y) <= 1);
  if (i < 0) return;
  st.tr.splice(i, 1); trShow();
  giveFound(MATID.fukuro, 1); let f = '';
  if (Math.random() < 0.7) { const id = tpick(FURNPOOL()); giveFound(id, 1); f = '・' + BL[id].n; }
  fx.sparkle(x + 0.5, y + 1, z + 0.5, 40); fx.dust(x + 0.5, y + 0.6, z + 0.5, 12, 1.4); playU('rwget', 0.9, 1); playU('matDrop', 0.6, 1); shake = 0.3; buzz(20);
  toast('宝をほりあてた！ ふしぎなふくろ' + f); addPower(2); saveT = saveT || 1;
}
// たねをうえる：草・かわいた土の上に、花（うえた花は、つむと また たねになる）
function plantSeed(id, x, y, z, it) {
  const kind = BL[id].item.slice(5);
  if (aim.n[1] !== 1 || ![GRASS, DRY].includes(get(x, y - 1, z)) || get(x, y, z) || furn.furnAt(x, y, z)) { toast('花は、草や土の上にうえます'); return; }
  if (planted.has(x + z * W)) return;
  planted.set(x + z * W, kind); mowedM.delete(x + z * W);
  trees.buildDecor(Math.floor(x / CH), Math.floor(z / CH), seed, qual === 'lo');
  playU('tgrass', 0.6, 1.1); fx.leaves(x + 0.5, y + 0.15, z + 0.5, 0.25, 5, true); fx.hand.place();
  if (--it.n <= 0) inv[sel] = null;
  saveT = saveT || 1; drawBar();
}
// 形のブロック：ドア・柵のドアをひらく／しめる（ドアは上と下の2マスいっしょに）
function toggleShape(x, y, z) {
  const id = get(x, y, z), k = id && BL[id].shape;
  if (k !== 'door' && k !== 'gate') return false;
  const i = idx(x, y, z), m = (smeta[i] || 0) ^ 4;
  const flip = (X, Y, Z) => { const j = idx(X, Y, Z); smeta[j] = ((smeta[j] || 0) & ~4) | (m & 4); };
  flip(x, y, z);
  if (k === 'door') { const Y = (m & 8) ? y - 1 : y + 1; if (get(x, Y, z) === id) flip(x, Y, z); }
  // かたちが かわるので、まわりを作りなおす（ひらいた所に体があっても、はまらない：ひらくと すきまが ふえるだけ）
  setBlock(x, y, z, id, smeta[i]);
  playU(m & 4 ? 'door' : 'doorClose', 0.7, 1); buzz(7); saveT = saveT || 1;
  return true;
}
const facing = (x, z) => { const a = Math.atan2(pl.x - (x + 0.5), pl.z - (z + 0.5)); return ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4; };   // 正面がこちらを向く向き（0 南・1 東・2 北・3 西）
// 形のブロックを置く。向き：階段・坂は自分のほうが正面（のぼる先が向こう）・ドア・窓・柵のドアは、両がわの壁にそろえる・はしごは、かべにはる
function putShape(id, x, y, z, it) {
  const k = BL[id].shape;
  if (hitsBody(x, y, z)) return;
  let r = facing(x, z);
  const wall = (dx, dz) => connects(x, y, z, dx, dz);
  if (k === 'door' || k === 'gate' || k === 'pane') {
    const ew = wall(1, 0) && wall(-1, 0), ns = wall(0, 1) && wall(0, -1);
    if (ew && !ns) r = r % 2 ? 0 : r; else if (ns && !ew) r = r % 2 ? r : 1;
  } else if (k === 'ladder') {
    if (aim.n[1]) r = r; else r = aim.n[2] > 0 ? 0 : aim.n[0] > 0 ? 1 : aim.n[2] < 0 ? 2 : 3;
    const back = [[0, -1], [-1, 0], [0, 1], [1, 0]][r];   // うしろ（かべ）の向き
    if (!solid(get(x + back[0], y, z + back[1])) || BL[get(x + back[0], y, z + back[1])].shape) { toast('はしごは、かべにかけます'); return; }
  } else if (k === 'fence' || k === 'edge' || k === 'plank') r = 0;
  let m = r;
  if (k === 'door') {
    if (get(x, y + 1, z) || !inW(x, y + 1, z) || hitsBody(x, y + 1, z)) { toast('ドアには、2ブロックぶんの高さがいります'); return; }
    if (!solid(get(x, y - 1, z))) { toast('ドアは、下に地面がいります'); return; }
    setBlock(x, y + 1, z, id, r | 8);
  }
  setBlock(x, y, z, id, m);
  sndPut('twood');
  fx.placeBlock(id, x, y, z); fx.hand.place();
  if (--it.n <= 0) inv[sel] = null;
  drawBar();
}
// 家具を置く：上の面に。正面を自分のほうへ向ける。2×1 は、えらんだマスから右へ（向きによって手前へ）
function putFurn(fid, x, y, z, it) {
  const wall = FURN[fid].wall;
  if (wall ? aim.n[1] !== 0 : aim.n[1] !== 1) { if (wall) toast('かべにかけます'); return; }
  if (furn.furnAt(x, y, z)) return;
  const a = Math.atan2(pl.x - (x + 0.5), pl.z - (z + 0.5)), r = wall ? (aim.n[2] > 0 ? 0 : aim.n[0] > 0 ? 1 : aim.n[2] < 0 ? 2 : 3) : ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4;   // 0 南・1 東・2 北・3 西（かべにかける物は、かべの面の向き）
  const [w] = furn.szOf(fid);
  const tries = w > 1 ? (r === 0 ? [[0, 0], [-1, 0]] : r === 2 ? [[-1, 0], [0, 0]] : r === 1 ? [[0, -1], [0, 0]] : [[0, 0], [0, -1]]) : [[0, 0]];
  const ok = tries.map(([dx, dz]) => [x + dx, z + dz]).find(([X, Z]) => furn.canPut(fid, X, y, Z, r) && !furn.cellsOf(fid, X, y, Z, r).some(([a1, b1, c1]) => !FURN[fid].flat && hitsBody(a1, b1, c1)));
  if (!ok) { toast('ここには置けません'); return; }
  const o = furn.add(fid, ok[0], y, ok[1], r);
  playU('furniturePlace', FURN[fid].snd ? 0.35 : 0.8, 1); playU('dust', 0.25, 1.3); if (FURN[fid].snd) { sndFurn(fid, 1.2); wobble(o, 1.4); } fx.dust(o.x + 0.5, y, o.z + 0.5, 6, 0.8); fx.hand.place(); buzz(8);
  if (--it.n <= 0) inv[sel] = null;
  renderer.shadowMap.needsUpdate = true; saveT = saveT || 1;
  drawBar();
}
// そのマスに、自分かせいれいの体が入っているか
const hitsBody = (x, y, z) => (x + 1 > pl.x - PW && x < pl.x + PW && z + 1 > pl.z - PW && z < pl.z + PW && y + 1 > pl.y && y < pl.y + PH) || sps.some(s => x + 1 > s.x - SP_R && x < s.x + SP_R && z + 1 > s.z - SP_R && z < s.z + SP_R && y + 1 > s.y && y < s.y + spH);
// 木をたおす：dir の向きへたおれて、たおれた所に丸太などが落ちる
function fellTree(t, dir, by) {   // by：たおしたせいれい（落ちる物は、その子が運ぶ）
  if (cutTrees.has(t.id)) return;
  cutTrees.set(t.id, daySec);
  for (let k = 0; k < TREEKIND[t.kind].cells; k++) { const i = idx(t.x, t.y + k, t.z); if (world[i] === TRUNK) world[i] = 0; treeAt.delete(i); }
  const K = TREEKIND[t.kind], big = K.cells > 1, c = trees.crown(t);
  if (big) playU('treefall', 0.8);
  fx.leaves(c.x ?? t.x + 0.5, c.y, t.z + 0.5, c.r, big ? 26 : 12, true);
  trees.fell(t.id, dir, () => {
    // たおれた先：葉と土けむり、落ちる物
    const len = big ? 3.2 * t.sc : 0.4, ex = t.x + 0.5 + Math.sin(dir) * len, ez = t.z + 0.5 + Math.cos(dir) * len;
    if (big) { fx.leaves(ex, t.y + 0.8, ez, 1.6, 30, true); fx.dust(ex, t.y, ez, 12, 1.6); fx.dust(t.x + 0.5 + Math.sin(dir) * len * 0.5, t.y, t.z + 0.5 + Math.cos(dir) * len * 0.5, 8, 1.3); shake = 0.25; }
    else fx.leaves(t.x + 0.5, t.y + 0.5, t.z + 0.5, 0.7, 14, true);
    if (by) { life.carry(by, K.drops); return; }
    for (const [id, n] of K.drops) for (let i = 0; i < n; i++) { const k = big ? (i + 0.5) / n : 0.5; fx.dropItem(id, 1, t.x + 0.5 + Math.sin(dir) * len * k * (id === LEAF ? 1 : 0.7), t.y + 0.6, t.z + 0.5 + Math.cos(dir) * len * k * (id === LEAF ? 1 : 0.7)); }
  });
  renderer.shadowMap.needsUpdate = true;
  saveT = saveT || 1;
}
// 落ちたアイテムをひろう：入りきらなかった数をかえす。quiet＝音とバーの動きなし
let pickT = 0, pickChain = 0;   // つづけてひろうと、音が少しずつ上がる
function pickup(id, n, quiet) {
  const left = addItem(id, n);
  if (left < n) {
    saveT = saveT || 1;
    feedAdd(id, n - left);
    if (!quiet) { const now = performance.now(); pickChain = now - pickT < 600 ? Math.min(pickChain + 1, 7) : 0; pickT = now; playU('pick', 0.42, 1 + pickChain * 0.07); buzz(4); drawBar(); const i = inv.findIndex((it, k) => k < 9 && it && it.id === id); if (i >= 0 && bar.children[i]) { bar.children[i].classList.remove('pop'); void bar.children[i].offsetWidth; bar.children[i].classList.add('pop'); } }
  }
  return left;
}
let shake = 0;                            // 画面のゆれ（秒）
function digStep(dt) {
  if (!digging || !aim || aim.y === 0) { digT = 0; prog.style.display = 'none'; fx.crack(0, 0, 0, -1); return; }
  const key = aim.x + ',' + aim.y + ',' + aim.z;
  if (key !== digKey) { digKey = key; digT = 0; digHit = -1; }
  if (aim.furn || aim.weed) { digThing(dt); return; }
  const cur = get(aim.x, aim.y, aim.z), tree = cur === TRUNK ? treeAt.get(idx(aim.x, aim.y, aim.z)) : null;
  const need = tree ? TREEKIND[tree.kind].t : BL[cur].t;
  digT += dt * gearAt('dig', pw.gear.dig);
  const hit = Math.floor(digT * 1000 / HITMS);
  if (hit > digHit) {
    digHit = hit; fx.hand.swing();
    if (tree) {
      // 木：たたくたびに、ゆれて、木くずと葉がちる
      const big = TREEKIND[tree.kind].cells > 1, c = trees.crown(tree);
      playU(big ? 'chop' : 'tgrass', big ? 0.5 : 0.6); trees.hit(tree.id);
      if (big) fx.woodChips(aim.x + 0.5 + aim.n[0] * 0.3, aim.y + 0.5, aim.z + 0.5 + aim.n[2] * 0.3, 5);
      fx.leaves(tree.x + 0.5, c.y, tree.z + 0.5, c.r, big ? 5 : 4, false);
    } else { sndHit(BMAT[cur]); fx.hitBlock(cur, aim.x, aim.y, aim.z, aim.n); }
  }
  prog.style.display = 'block';
  progBar.style.width = Math.min(100, digT / need * 100) + '%';
  if (tree) fx.crack(0, 0, 0, -1); else fx.crack(aim.x, aim.y, aim.z, digT / need);
  if (digT >= need) {
    if (tree) fellTree(tree, Math.atan2(tree.x + 0.5 - pl.x, tree.z + 0.5 - pl.z));
    else {
      // まわりに水があれば、ほった所に水が入る
      const wet = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(d => get(aim.x + d[0], aim.y + d[1], aim.z + d[2]) === WATER);
      setBlock(aim.x, aim.y, aim.z, wet ? WATER : 0);
      treasureDug(aim.x, aim.y, aim.z);
      sndBreak(BMAT[cur]);
      fx.breakBlock(cur, aim.x, aim.y, aim.z);
      fx.dropItem(BL[cur].drop || cur, 1, aim.x + 0.5, aim.y + 0.5, aim.z + 0.5);
      shake = 0.1;
    }
    fx.crack(0, 0, 0, -1);
    digT = 0; digKey = '';
    aim = ray();
  }
}

// 家具をしまう・雑草をかる（ブロックでない物）
function digThing(dt) {
  const f = aim.furn, need = f ? furn.FURNTIME : WEEDT;
  if (f && FURN[f.id].fixed) { if (digHit < 0) { digHit = 0; toast(FURN[f.id].n + 'は、しまえません'); } return; }
  digT += dt;
  const hit = Math.floor(digT * 1000 / HITMS);
  if (hit > digHit) { digHit = hit; fx.hand.swing(); if (f && FURN[f.id].snd) sndFurn(f.id, 0.9); else playU(f ? 'twood' : 'tgrass', 0.6, 0.95); }
  prog.style.display = 'block'; progBar.style.width = Math.min(100, digT / need * 100) + '%';
  if (digT < need) return;
  if (f) {
    // 家具は、もちものにもどる。箱の中身も、もちものへ（入らない物は材料置き場）
    furn.remove(f);
    if (addItem(FURNID[f.id], 1)) furn.stPut(FURNID[f.id], 1);
    if (f.box) for (const it in f.box) { const l = addItem(+it, f.box[it]); if (l) furn.stPut(+it, l); }
    feedAdd(FURNID[f.id], 1); if (FURN[f.id].snd) { sndFurn(f.id, 1.3); playU('pick', 0.4, 1); } else sndBreak('twood'); fx.dust(f.x + 0.5, f.y, f.z + 0.5, 8, 1);
    renderer.shadowMap.needsUpdate = true;
  } else {
    const m = MATID[WEEDMAT[aim.weed.k]];
    planted.delete(aim.x + (aim.z) * W);
    fx.leaves(aim.x + 0.5, aim.y + 0.15, aim.z + 0.5, 0.3, 6, true); mow(aim.x, aim.z);
    fx.dropItem(m, 1, aim.x + 0.5, aim.y + 0.3, aim.z + 0.5);
  }
  prog.style.display = 'none'; digT = 0; digKey = ''; saveT = saveT || 1; drawBar();
  aim = ray();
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
  if (r.k && !known(r.k)) return 'locked';
  if (r.in.some(([id, n]) => count(id) < n)) return 'lack';
  const save0 = inv.map(it => it && {...it});
  for (const [id, n] of r.in) removeItem(id, n);
  if (addItem(r.out[0], r.out[1]) > 0) { inv = save0; return 'full'; }
  saveT = saveT || 1;
  return 'ok';
}
// 形のブロックの3Dの形（アイコン・落ちた物）。ドアは上と下の2マス
function shapeModel(id) {
  const b = BL[id], g = new THREE.Group(), parts = b.shape === 'door' ? [{top: false}, {top: true}] : [{}];
  const by = {};
  parts.forEach((p, n) => { for (const q of shapeQuads(b.shape, {r: 0, open: false, top: p.top, alt: !!b.alt, conn: (dx) => !!dx})) { const t = q.t || b.all; (by[t] = by[t] || []).push([q, n]); } });
  for (const t in by) {
    const P = [], N = [], U = [], I = [];
    for (const [q, n] of by[t]) {
      const base = P.length / 3, an = q.n.map(Math.abs);
      q.p.forEach((c, k) => {
        P.push(c[0], c[1] + n, c[2]); N.push(...q.n);
        if (q.uv) U.push(q.uv[k][0], q.uv[k][1] + 0); else if (an[0] >= an[1] && an[0] >= an[2]) U.push(q.n[0] > 0 ? -c[2] : c[2], c[1] + n); else if (an[1] >= an[2]) U.push(c[0], q.n[1] > 0 ? -c[2] : c[2]); else U.push(q.n[2] > 0 ? c[0] : -c[0], c[1] + n);
      });
      I.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
    g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({map: tex[t], transparent: t === 'glass', alphaTest: t === 'door' ? 0.5 : 0, side: THREE.DoubleSide})));
  }
  g.position.set(-0.5, 0, -0.5); const w = new THREE.Group(); w.add(g); return w;
}
const iconCache = {};
function icon(id) {
  if (iconCache[id]) return iconCache[id];
  const b = BL[id];
  if (isThing(id)) return (iconCache[id] = furn.iconOf(furn.itemModel(b.item || b.furn)));   // 素材・家具：3Dの形から
  if (b.shape) return (iconCache[id] = furn.iconOf(shapeModel(id)));
  const c = document.createElement('canvas');
  c.width = c.height = 72;
  const g = c.getContext('2d');
  g.scale(2, 2);
  const img = k => tex[faceTex(b, k)].image;
  // 上の面（ひしがた）
  g.setTransform(1, 0.5, -1, 0.5, 36, 4); g.drawImage(img('top'), 0, 0, TEXPX, TEXPX, 0, 0, 34, 34);
  // 左の面
  g.setTransform(1, 0.5, 0, 1.12, 2, 21); g.drawImage(img('side'), 0, 0, TEXPX, TEXPX, 0, 0, 34, 34);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 34, 34);
  // 右の面
  g.setTransform(1, -0.5, 0, 1.12, 36, 38); g.drawImage(img('side'), 0, 0, TEXPX, TEXPX, 0, 0, 34, 34);
  g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(0, 0, 34, 34);
  return (iconCache[id] = c);
}
function iconCopy(id) { const s = icon(id), c = document.createElement('canvas'); c.width = c.height = 72; c.getContext('2d').drawImage(s, 0, 0); return c; }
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
    d.addEventListener('pointerdown', e => { e.stopPropagation(); sel = i; playU('tab', 0.45, 1.15); buzz(4); drawBar(); });
    bar.appendChild(d);
  }
  nameShow();
  if ($('bag').style.display === 'flex') drawBag();
}
// もちもの：マスをタップしてえらび、べつのマスをタップすると入れかわる
let pick = -1;
function drawBag() {
  const grid = $('grid');
  grid.innerHTML = '';
  const order = [];
  for (let i = 9; i < SLOTS; i++) order.push(i);
  for (let i = 0; i < 9; i++) order.push(i);
  order.forEach(i => {
    const it = inv[i];
    if (i === 0) { const g = document.createElement('div'); g.className = 'gap'; grid.appendChild(g); }
    const d = slotEl(it, i === pick);
    d.onclick = () => {
      sndTap();
      if (pick < 0) { if (it) pick = i; }
      else { [inv[pick], inv[i]] = [inv[i], inv[pick]]; pick = -1; saveT = saveT || 1; }
      drawBar();
    };
    grid.appendChild(d);
  });
  $('pickName').textContent = pick >= 0 && inv[pick] ? BL[inv[pick].id].n + '（' + inv[pick].n + '）を、うつす先のマスへ' : '';
  // レシピ：いる物を1つでも持っていたら出す
  const rl = $('recipes');
  rl.innerHTML = '';
  const shown = RECIPES.filter(r => (!r.k || known(r.k)) && r.in.some(([id]) => count(id) > 0));
  if (!shown.length) { rl.innerHTML = '<p class="none">ブロックをほると、作れる物が出ます。</p>'; return; }
  for (const r of shown) {
    const row = document.createElement('div'); row.className = 'rc';
    row.appendChild(iconCopy(r.out[0]));
    const t = document.createElement('div');
    t.innerHTML = BL[r.out[0]].n + '（' + r.out[1] + '）<br><small>' + r.in.map(([id, n]) => {
      const have = count(id);
      return '<span' + (have < n ? ' class="lack"' : '') + '>' + BL[id].n + '（' + have + '/' + n + '）</span>';
    }).join(' ') + '</small>';
    row.appendChild(t);
    const bt = document.createElement('button');
    bt.textContent = 'つくる';
    if (r.in.some(([id, n]) => count(id) < n)) bt.classList.add('lackb');
    bt.onclick = () => {
      const res = craft(r);
      if (res === 'locked') toast('神殿で、おぼえてから作れます');
      else if (res === 'lack') toast('素材が足りません');
      else if (res === 'full') toast('もちものがいっぱいです');
      else playU('wdone', 0.6);
      drawBar();
    };
    row.appendChild(bt);
    rl.appendChild(row);
  }
  paged(rl, 'rec');
}
// ---- 家具の画面（作業台・箱・材料置き場・はたおり機） ----
// 使える数：もちもの＋箱と材料置き場。使うときは、もちものから先に
const haveN = id => count(id) + furn.stTotal(id);
function takeN(id, n) { const a = Math.min(n, count(id)); removeItem(id, a); const b = n - a ? furn.stTake(id, n - a) : 0; return a + b; }
const matList = m => Object.entries(m).map(([k, n]) => [MATID[k], n]);
const enough = L => L.every(([id, n]) => haveN(id) >= n);
function takeAll(L) { const use = {}; for (const [id, n] of L) use[id] = takeN(id, n); return use; }
// できた物をもらう：もちものに入らない分は、材料置き場へ
function receive(id, n) { const l = addItem(id, n); if (l) { furn.stPut(id, l); toast('もちものがいっぱいなので、材料置き場にしまいました'); } feedAdd(id, n - l || n); drawBar(); }
let fOpen = null;                        // ひらいている家具
function openFurn(o) { fOpen = o; openSheet('fsheet'); drawFurn(); }
$('fClose').onclick = () => { fOpen = null; closeSheet('fsheet'); };
// 自分で作る（その場で）
function makeSelf(fid) {
  if (!known(fid)) { toast('神殿で、おぼえてから作れます'); return false; }
  const L = matList(FURN[fid].mat);
  if (!enough(L)) { toast('素材が足りません'); return false; }
  takeAll(L); receive(FURNID[fid], 1); playU('wdone', 0.6); saveT = saveT || 1; return true;
}
// せいれいにたのむ：素材は、いまとっておく（とりけすと、もどる）
function order(k, at) {
  if (k !== 'nuno' && !known(k)) { toast('神殿で、おぼえてから作れます'); return false; }
  const L = k === 'nuno' ? loomGrass() : matList(FURN[k].mat);
  if (!L || !enough(L)) { toast('素材が足りません'); return false; }
  if (furn.ordersAt(at).length >= (k === 'nuno' ? LOOM.cap : ORDERMAX)) { toast('もう、たのめません'); return false; }
  furn.orders.push({k, at, use: takeAll(L), done: 0, who: null});
  playU('click', 0.6, 1.2); saveT = saveT || 1; return true;
}
// せいれいが作りおえた：作った台に近い箱へ
function orderDone(od, s) {
  furn.orders.splice(furn.orders.indexOf(od), 1);
  const id = od.k === 'nuno' ? MATID.nuno : FURNID[od.k];
  furn.stPut(id, 1, od.at);
  if (Math.hypot(s.x - pl.x, s.z - pl.z) < 24) toast('せいれいが' + BL[id].n + 'を作って、しまいました');
  saveT = saveT || 1;
  if (fOpen) drawFurn();
}
// はたおり機：いちばん多い草3こ
function loomGrass() { const k = LOOM.grass.map(g => MATID[g]).sort((a, b) => haveN(b) - haveN(a))[0]; return [[k, LOOM.n]]; }
// ---- 画面は スクロールしない：長い物は、ページでめくる。1ページの数は、画面におさまるまで へらす ----
const pageIx = {}, pageN = {};
function paged(host, key, unit = 1) {
  const els = [...host.children], box = host.closest('.sheet > div');
  if (!box || els.length <= 1) return;
  let n = Math.max(unit, Math.min(els.length, pageN[key] || els.length));
  for (;;) {
    n = Math.max(unit, Math.floor(n / unit) * unit);
    const pages = Math.ceil(els.length / n), pg = Math.min(pageIx[key] || 0, pages - 1);
    host.innerHTML = '';
    els.slice(pg * n, (pg + 1) * n).forEach(e => host.appendChild(e));
    if (pages > 1) {
      const bar = el('div', 'pager'), prev = el('button', '', '◀'), next = el('button', '', '▶');
      prev.setAttribute('aria-label', 'まえのページ'); next.setAttribute('aria-label', 'つぎのページ');
      prev.disabled = pg === 0; next.disabled = pg === pages - 1;
      prev.onclick = () => { playU('mpage', 0.5, 1.1); host.replaceChildren(...els); pageIx[key] = pg - 1; paged(host, key, unit); };
      next.onclick = () => { playU('mpage', 0.5, 1); host.replaceChildren(...els); pageIx[key] = pg + 1; paged(host, key, unit); };
      bar.append(prev, el('span', '', (pg + 1) + ' / ' + pages), next); host.appendChild(bar);
    }
    if (box.scrollHeight <= box.clientHeight + 1 || n <= unit) break;
    n -= unit;
  }
  pageN[key] = n;
}
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const needTxt = L => L.map(([id, n]) => { const h = haveN(id); return '<span' + (h < n ? ' class="lack"' : '') + '>' + BL[id].n + '（' + h + '/' + n + '）</span>'; }).join(' ');
function rcRow(iconId, title, sub, btns) {
  const row = el('div', 'rc'); if (iconId >= 0) row.appendChild(iconCopy(iconId)); row.appendChild(el('div', '', title + '<br><small>' + sub + '</small>'));
  for (const [t, fn, off, pri] of btns) { const b = el('button', pri ? 'pri' : ''); b.textContent = t; if (off) b.classList.add('lackb'); b.onclick = () => { fn(); drawFurn(); drawBar(); }; row.appendChild(b); }
  return row;
}
function ordersBox(o, cap) {
  const L = furn.ordersAt(o), box = el('div', 'list');
  box.appendChild(el('h3', '', 'たのんだ物（' + L.length + '/' + cap + '）'));
  if (!L.length) box.appendChild(el('p', 'note', 'せいれいが、ひまなときに作ります。'));
  for (const od of L) {
    const id = od.k === 'nuno' ? MATID.nuno : FURNID[od.k], k = Math.min(1, (od.done || 0) / furn.needMin(od));
    const row = rcRow(id, BL[id].n, od.who ? 'せいれいが作っている' : 'まっている', [['とりけす', () => furn.cancel(od)]]);
    const b = el('div', 'bar2', '<i style="width:' + Math.round(k * 100) + '%"></i>'); row.children[1].appendChild(b);
    box.appendChild(row);
  }
  return box;
}
// ---- パワーと神殿（power.js）：おたきあげ・おぼえる・強化・せいれいをむかえる ----
const pwN = $('pwN');
const pwShow = () => { pwN.textContent = pw.pt; };
function addPower(n) { pw.pt += n; if (n > 0) st.tot += n; pwShow(); saveT = saveT || 1; }
const OFFERS = ['wood', 'stone', 'eda', 'shina', 'kasa', 'funba', 'nuno'];   // 神殿にささげられる素材
const SPNAME = {earth: '土', water: '水', fire: '火', wind: '風', wood: '木'};
// おぼえる物の番号（家具は、そのまま・ブロックは、名前から）
const LEARNID = {woodpath: WOODPATH, hwall: HWALL, logwall: LOGWALL, plasterwall: PLASTER, gate: GATE, door: DOOR, window: PANE, ladder_wood: LADDER, stairs_wood: STAIRS, slope_earth: SLOPE, bridge: BRIDGE, bedge: BEDGE};
const learnId = k => LEARNID[k] != null ? LEARNID[k] : FURNID[k];
const learnMat = k => LEARNID[k] != null ? RECIPES.find(r => r.k === k).in : matList(FURN[k].mat);
function offer(key, n) {
  const id = MATID[key], k = Math.min(n, haveN(id));
  if (k <= 0) { toast('もっていません'); return; }
  takeN(id, k);
  const t = OTAKI[key], r = (pw.rem[key] || 0) + k, p = Math.floor(r / t);
  pw.rem[key] = r % t; if (!pw.rem[key]) delete pw.rem[key];
  addPower(p); playU('tsacred', 0.7, 1); if (p) playU('rwget', 0.3, 1.2); drawBar();
  toast(p ? 'おたきあげ：パワー+' + p : 'おたきあげ：あと' + (t - pw.rem[key]) + 'こで パワー+1');
}
function learn(key) {
  const c = LEARN[key];
  if (pw.know[key]) return;
  if (pw.pt < c) { toast('パワーが足りません（' + c + '）'); return; }
  pw.pt -= c; pw.know[key] = true; pwShow(); saveT = saveT || 1; playU('rwget', 0.7, 1);
  toast(BL[learnId(key)].n + 'を おぼえました');
}
function gearUp(k) {
  const lv = pw.gear[k], st = GEAR[k].steps[lv];
  if (!st) return;
  if (pw.pt < st[1]) { toast('パワーが足りません（' + st[1] + '）'); return; }
  pw.pt -= st[1]; pw.gear[k] = lv + 1; pwShow();
  if (k === 'bag') { while (inv.length < st[0]) inv.push(null); SLOTS = st[0]; }
  saveT = saveT || 1; playU('rwlevel', 0.75, 1); toast(GEAR[k].n + 'が ' + GEAR[k].fmt(st[0]) + ' になりました');
}
function welcome() {
  const el = FIRST.find(e => !pw.els.includes(e));
  if (!el) return;
  const c = WELCOME[pw.els.length - 1];
  if (pw.pt < c) { toast('パワーが足りません（' + c + '）'); return; }
  const t = furn.list.find(o => o.id === 'temple');
  if (!t) return;
  pw.pt -= c; pw.els.push(el); pwShow(); saveT = saveT || 1;
  const x = t.x + 1, z = t.z + 2;
  life.summon(el, x, topY(x, z) + 1, z); playU('tsacred', 0.8, 1); playU('bell', 0.5, 1.1);
  toast(SPNAME[el] + 'のせいれいが、きてくれました');
}
let tTab = 0;
function drawTemple(body) {
  const tabs = el('div', 'tabs');
  ['おたきあげ', 'おぼえる', '強化', 'せいれい'].forEach((t, i) => { const b = el('button', i === tTab ? 'on' : ''); b.textContent = t; b.onclick = () => { tTab = i; drawFurn(); }; tabs.appendChild(b); });
  body.appendChild(tabs);
  body.appendChild(el('p', 'note', 'パワー　' + pw.pt));
  const list = el('div', 'list');
  if (tTab === 0) {
    body.appendChild(el('p', 'note', '素材をささげると、パワーになります。'));
    for (const key of OFFERS) {
      const id = MATID[key], have = haveN(id), t = OTAKI[key], r = pw.rem[key] || 0;
      list.appendChild(rcRow(id, BL[id].n + '　' + have + 'こ', t + 'こで パワー1' + (r ? '（ためている：' + r + 'こ）' : ''), [['1こ', () => offer(key, 1), !have], ['10こ', () => offer(key, 10), have < 10], ['ぜんぶ', () => offer(key, have), !have, true]]));
    }
  } else if (tTab === 1) {
    const L = Object.keys(LEARN).filter(k => !pw.know[k]);
    if (!L.length) body.appendChild(el('p', 'note', 'ぜんぶ おぼえました。'));
    body.appendChild(el('p', 'note', 'おぼえると、そのあとは素材だけで作れます。'));
    for (const k of L) list.appendChild(rcRow(learnId(k), BL[learnId(k)].n, needTxt(learnMat(k)), [['おぼえる　パワー' + LEARN[k], () => learn(k), pw.pt < LEARN[k], true]]));
  } else if (tTab === 2) {
    for (const k in GEAR) {
      const G = GEAR[k], lv = pw.gear[k], now = gearAt(k, lv), st = G.steps[lv];
      list.appendChild(rcRow(-1, G.n + '　' + G.fmt(now), st ? 'つぎは ' + G.fmt(st[0]) : 'いちばん つよくなりました', st ? [['よくする　パワー' + st[1], () => gearUp(k), pw.pt < st[1], true]] : []));
    }
  } else {
    const nx = FIRST.find(e => !pw.els.includes(e));
    for (const e of pw.els) list.appendChild(rcRow(-1, SPNAME[e] + 'のせいれい', 'いっしょに くらしています', []));
    if (nx) list.appendChild(rcRow(-1, SPNAME[nx] + 'のせいれい', 'むかえると、神殿の前に きてくれます', [['むかえる　パワー' + WELCOME[pw.els.length - 1], welcome, pw.pt < WELCOME[pw.els.length - 1], true]]));
    else body.appendChild(el('p', 'note', 'みんなで5人です。'));
  }
  body.appendChild(list); paged(list, 'tp' + tTab);
}
function drawFurn() {
  const o = fOpen; if (!o) return;
  if (!furn.list.includes(o)) { fOpen = null; closeSheet('fsheet'); return; }
  const F = FURN[o.id], body = $('fBody');
  $('fTitle').textContent = F.n; body.innerHTML = '';
  if (F.ui === 'temple') drawTemple(body);
  else if (F.ui === 'bench') {
    body.appendChild(ordersBox(o, ORDERMAX));
    body.appendChild(el('h3', '', '作る'));
    body.appendChild(el('p', 'note', '素材は、もちものと、箱・材料置き場から使います。'));
    const list = el('div', 'list');
    for (const [cat, cn] of FURNCAT) for (const fid in FURN) {
      if (FURN[fid].fixed || FURN[fid].cat !== cat || !known(fid)) continue;
      if (!list.querySelector('[data-cat="' + cat + '"]')) { const h = el('h4', '', cn); h.dataset.cat = cat; list.appendChild(h); }
      const L = matList(FURN[fid].mat), ok = enough(L);
      list.appendChild(rcRow(FURNID[fid], FURN[fid].n, needTxt(L), [['つくる', () => makeSelf(fid), !ok, true], ['たのむ', () => order(fid, o), !ok || furn.ordersAt(o).length >= ORDERMAX]]));
    }
    body.appendChild(list); paged(list, 'bench' + (o.id));
  } else if (F.ui === 'loom') {
    body.appendChild(ordersBox(o, LOOM.cap));
    body.appendChild(el('h3', '', '布をおる'));
    const L = loomGrass();
    body.appendChild(el('p', 'note', '草' + LOOM.n + 'こ（同じ草）で、布1こ。'));
    body.appendChild(el('div', 'list')).appendChild(rcRow(MATID.nuno, '布', needTxt(L), [['おる', () => { if (!enough(L)) return toast('草が足りません'); takeAll(L); receive(MATID.nuno, 1); playU('loomk', 0.5); saveT = saveT || 1; }, !enough(L), true], ['たのむ', () => order('nuno', o), !enough(L) || furn.ordersAt(o).length >= LOOM.cap]]));
  } else if (F.ui === 'box') {
    // 箱の中：わくごとに。タップでもちものへ。もちもの：タップで箱へ
    const cap = F.box, slots = [];
    for (const it in o.box) { let n = o.box[it]; while (n > 0) { slots.push({id: +it, n: Math.min(n, furn.BOXSTACK)}); n -= furn.BOXSTACK; } }
    const cols = el('div', 'boxcols'), cA = el('div', 'bc'), cB = el('div', 'bc'); cols.append(cA, cB); body.appendChild(cols);
    cA.appendChild(el('h3', '', cap === Infinity ? 'おいてある物（' + slots.length + 'わく）' : '箱の中（' + slots.length + '/' + cap + 'わく）'));
    const g1 = el('div', 'fgrid');
    const shown = cap === Infinity ? Math.max(9, Math.ceil(slots.length / 9) * 9) : cap;
    for (let i = 0; i < shown; i++) {
      const it = slots[i], d = slotEl(it, false);
      if (it) d.onclick = () => { const got = furn.boxTake(o, it.id, it.n), l = addItem(it.id, got); if (l) furn.boxPut(o, it.id, l); if (l === got) toast('もちものがいっぱいです'); sndTap(); saveT = saveT || 1; drawBar(); drawFurn(); };
      g1.appendChild(d);
    }
    cA.appendChild(g1); if (cap === Infinity) paged(g1, 'box' + o.id, 9);
    cB.appendChild(el('h3', '', 'もちもの'));
    const g2 = el('div', 'fgrid');
    for (let i = 0; i < SLOTS; i++) {
      const it = inv[i], d = slotEl(it, false);
      if (it) d.onclick = () => { const l = furn.boxPut(o, it.id, it.n); if (l === it.n) toast('箱がいっぱいです'); it.n = l; if (!l) inv[i] = null; sndTap(); saveT = saveT || 1; drawBar(); drawFurn(); };
      g2.appendChild(d);
    }
    cB.appendChild(g2);
    const acts = el('div', 'acts'), all = el('button', 'pri'); all.textContent = '素材をぜんぶしまう';
    all.onclick = () => { for (let i = 0; i < SLOTS; i++) { const it = inv[i]; if (it && BL[it.id].item || it && [LOG, STONE, LEAF].includes(it.id)) { const l = furn.boxPut(o, it.id, it.n); it.n = l; if (!l) inv[i] = null; } } saveT = saveT || 1; drawBar(); drawFurn(); };
    acts.appendChild(all); body.appendChild(acts);
  }
}
let toastT = 0;
function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.style.display = 'none'; void el.offsetWidth; el.style.display = 'block';
  clearTimeout(toastT); toastT = setTimeout(() => { el.style.display = 'none'; }, 1600);
}
function openBag() { pick = -1; openSheet('bag'); drawBag(); }

// ---- 画面の文 ----
const touchUI = matchMedia('(pointer:coarse)').matches;
// えらんだ物の名前：かえたときだけ、バーの上に出す
// 触り心地：スマホの ぶるっ
const buzz = ms => { try { if (touchUI && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ない */ } };
const NAME_MS = 1800, FEED_MS = 2200, FEED_MAX = 4;
let nameT = 0, nameKey = '';
function nameShow() {
  const it = inv[sel], key = sel + ':' + (it ? it.id : 0);
  if (key === nameKey) return;
  nameKey = key;
  const el = $('name');
  clearTimeout(nameT); el.classList.remove('show');
  if (!it) return;
  el.textContent = BL[it.id].n; void el.offsetWidth; el.classList.add('show');
  nameT = setTimeout(() => el.classList.remove('show'), NAME_MS);
}
// ひろった物：同じ物は1行にまとめて数をふやす
const feedRows = new Map();
function feedAdd(id, n) {
  const box = $('feed');
  let r = feedRows.get(id);
  if (!r) {
    r = {el: document.createElement('div'), n: 0, txt: document.createElement('span'), t: 0};
    r.el.className = 'pn'; const c = iconCopy(id); r.el.appendChild(c); r.el.appendChild(r.txt);
    box.appendChild(r.el); feedRows.set(id, r);
    while (box.children.length > FEED_MAX) { const old = box.firstChild; for (const [k, v] of feedRows) if (v.el === old) { clearTimeout(v.t); feedRows.delete(k); } old.remove(); }
  }
  r.n += n; r.txt.textContent = BL[id].n + ' +' + r.n;
  clearTimeout(r.t); r.t = setTimeout(() => { r.el.remove(); feedRows.delete(id); }, FEED_MS);
}
$('howPc').style.display = touchUI ? 'none' : '';
$('howTouch').style.display = touchUI ? '' : 'none';
$('jump').style.display = touchUI ? 'block' : 'none';

let paused = true;
const clockBody = $('clockBody'), clockWx = $('clockWx');
const CLOCK_ARC = {cx: 32, cy: 30, r: 22};   // 時計の弧（clockArc の中の場所・半径）
let clockTf = '';
// 時計のしるし：日と月
const CLOCK_IC = {
  day: '<circle r="4.6" fill="#ffd257"/><path d="M0-8.6v2.2M0 6.4v2.2M-8.6 0h2.2M6.4 0h2.2M-6.1-6.1l1.6 1.6M4.5 4.5l1.6 1.6M-6.1 6.1l1.6-1.6M4.5-4.5l1.6-1.6" stroke="#ffd257" stroke-width="1.8" stroke-linecap="round"/>',
  night: '<path d="M5.6 1.8A6 6 0 0 1-1.8-5.6 6 6 0 1 0 5.6 1.8z" fill="#dfe6ff"/>',
  cloud: '<svg viewBox="0 0 24 24"><path d="M7 19h10.5a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 6.5 9.1 5 5 0 0 0 7 19z" fill="#dfe6f2"/></svg>',
  rain: '<svg viewBox="0 0 24 24"><path d="M7 15h10.5a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 6.5 5.1 5 5 0 0 0 7 15z" fill="#dfe6f2"/><path d="M8 17.5l-1 3M12.5 17.5l-1 3M17 17.5l-1 3" stroke="#8fc4ff" stroke-width="2" stroke-linecap="round"/></svg>',
};
const DAY_FROM = 6, DAY_TO = 18;
let clockKind = '';
function openSheet(id) { playU('page', 0.45, 1.1); buzz(5); $(id).style.display = 'flex'; paused = true; digging = false; if (document.pointerLockElement) document.exitPointerLock(); }
function closeSheet(id) { playU('tab', 0.5, 0.85); $(id).style.display = 'none'; paused = false; last = performance.now(); if (!touchUI) cv.requestPointerLock?.(); }
$('start').onclick = () => { audioStart(); closeSheet('help'); storyBegin(); };

// ---- お話（story.js）：下の会話・左上の目標 ----
// 目標の条件（もとの目標を、ブロックの世界に読みかえた）：壁・道・柵は「置いたブロックの数」・ベッドは「屋根の下に置いた」・村レベルは「ためたパワー」・ききょうは「植えた数」
const nostory = /nostory/.test(location.search);
const edCount = ids => { let n = 0; for (const k in edits) if (ids.includes(edits[k])) n++; return n; };
const furnN = id => furn.list.filter(o => o.id === id).length;
const roofOver = o => { for (let y = o.y + 1; y < o.y + 7; y++) if (opaque(get(o.x, y, o.z))) return true; return false; };
const GCTX = {
  get tot() { return st.tot; }, furnN,
  wallN: () => edCount([HWALL, LOGWALL, PLASTER, YOZORA]), pathN: () => edCount([PATH]), fenceN: () => edCount([FENCE, GATE]),
  bedRoofed: () => furn.list.some(o => (o.id === 'bed' || o.id === 'yorubed') && roofOver(o)),
  bellfN: () => { let n = 0; for (const k of planted.values()) if (k === 'bellf') n++; return n; },
  killsSince: () => (st.kills || 0) - (st.kills0 || 0), bossKills: () => st.bossKills || 0, bossDays: () => night.bossDays(), guardUsed: () => !!st.guardUsed, kageDone: () => !!(st.kg && st.kg.done),
  has: el => sps.some(s => s.el === el), haveN: k => haveN(MATID[k]),
};
// もらう物：名前 → もちものの番号
const giveId = k => ({wood: LOG, stone: STONE, hwall: HWALL, path: PATH, fence: FENCE})[k] || FURNID[k] || MATID[k];
function giveAll(o, msg) {
  if (!o) return;
  for (const k in o) receive(giveId(k), o[k]);
  if (msg) toast(msg);
}
const NAMEC = {[GOD]: '#ffd257', 'フタバ': '#9be38a', 'ノドカ': '#e0b384', 'ホノ': '#ff9a7d', 'アオ': '#86c8ff', 'フウ': '#c9a8ff'};
let talkOn = false, talkL = null, talkI = 0, talkEnd0 = null, talkChars = 0, talkTy = 0, talkSkip = false, stWait = 0, stChk = 0, stBegun = false;
const talkLine = () => talkL[talkI][0] && talkL[talkI][0].choice ? '' : plain(talkL[talkI][1]);
// えらぶ行（[{choice, opts: [{t, v, lines}]}, '']）：ボタンを2つ出して、えらんだ答えを st.ch にとっておき、その答えの行をつづける
function talkChoice(c0) {
  const box = $('talkOpts'); box.innerHTML = ''; box.style.display = 'flex'; $('talkWho').textContent = ''; $('talkTxt').textContent = '';
  for (const o of c0.opts) { const b = el('button', 'pri'); b.textContent = o.t; b.onclick = e => { e.stopPropagation(); box.style.display = 'none'; st.ch[c0.choice] = o.v; saveT = saveT || 1; talkL.splice(talkI + 1, 0, ...o.lines); if (++talkI >= talkL.length) talkEnd(false); else talkDraw(); }; box.appendChild(b); }
}
// 話しているせいれい：名前 → せいれい。行のしるし（#joy など）→ 話す動き・顔
const NAMEEL = {'フタバ': 'wood', 'ノドカ': 'earth', 'ホノ': 'fire', 'アオ': 'water', 'フウ': 'wind'};
const spOf = name => NAMEEL[name] && sps.find(q => q.el === NAMEEL[name]);
function talkMo(txt) {
  const m = /^#([^|]*)\|/.exec(txt), k = m ? m[1] : '';
  if (/joy|heart|wave/.test(k)) return ['talkjoy', 'hap'];
  if (/worry|sigh|cry|teary|hush|sad/.test(k)) return ['talksad', 'sad'];
  if (/think/.test(k)) return ['talkthink', 'n'];
  if (/surprise|alarm|scared|danger|shake/.test(k)) return ['talkshock', 'shock'];
  if (/nod|proud/.test(k)) return ['talkproud', 'brave'];
  return ['talk', 'n'];
}
// 話す人の顔：せいれいは、ゲームの3Dのせいれいを一度だけ小さく写した絵。カミサマ・ヌシは色の玉
const PORT = {};
async function makePortraits(cloth) {
  const sc = new THREE.Scene(), sp2 = new Spirits(sc); await sp2.load(cloth, '../');
  const W0 = 192, rt = new THREE.WebGLRenderTarget(W0, W0, {samples: 4}); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30), buf = new Uint8Array(W0 * W0 * 4), cvs = document.createElement('canvas'); cvs.width = cvs.height = W0;
  const keep = {sc: U.sunC.value.clone(), am: U.ambC.value.clone(), dk: U.dk.value, sv: U.sunV.value.clone(), vi: U.viewInv.value.clone()}, oc = renderer.getClearColor(new THREE.Color()), oa = renderer.getClearAlpha(), ort = renderer.getRenderTarget();
  U.sunC.value.set(1, 0.97, 0.9); U.ambC.value.set(0.8, 0.84, 0.95); U.dk.value = 0;
  for (const el of ELS) {
    sp2.set([{el, x: 0, y: 0, z: 0, gy: 0, yaw: 0, mo: 'stand', ph: 0, fm: 'hap', cheek: true, an: false}]);
    cam.position.set(0.15, spH * 0.78, 2.6); cam.lookAt(0, spH * 0.7, 0); cam.updateMatrixWorld(true);
    U.sunV.value.copy(sunDir).transformDirection(cam.matrixWorldInverse); U.viewInv.value.setFromMatrix4(cam.matrixWorld); U.time.value = 0;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, W0, W0, buf);
    const g = cvs.getContext('2d'), im = g.createImageData(W0, W0);
    for (let y = 0; y < W0; y++) im.data.set(buf.subarray((W0 - 1 - y) * W0 * 4, (W0 - y) * W0 * 4), y * W0 * 4);
    g.putImageData(im, 0, 0); PORT[el] = cvs.toDataURL('image/png');
  }
  renderer.setRenderTarget(ort); renderer.setClearColor(oc, oa); U.sunC.value.copy(keep.sc); U.ambC.value.copy(keep.am); U.dk.value = keep.dk; U.sunV.value.copy(keep.sv); U.viewInv.value.copy(keep.vi);
  sp2.set([]); rt.dispose();
}
function portShow(who) {
  const e = $('talkPort'), el = who && NAMEEL[who];
  if (!who) { e.className = 'none'; return; }
  e.className = ''; e.style.borderColor = NAMEC[who] || '#ffd257';
  if (el && PORT[el]) { e.style.backgroundImage = 'url(' + PORT[el] + ')'; return; }
  const col = who === GOD ? ['#fff3b0', '#e0a830'] : who === 'ヌシ' ? ['#ffffff', '#cfd8ff'] : ['#d8d0e8', '#7a6fa0'];
  e.style.backgroundImage = 'radial-gradient(circle at 35% 30%,' + col[0] + ',' + col[1] + ')';
}
let talkSp = [], talkSpk = null;
function talkHolds(who, txt) {
  talkSpk = spOf(who) || null;
  for (const q of talkSp) { if (q === talkSpk) { const [mo, fm] = talkMo(txt); life.hold(q, mo, fm); } else life.hold(q, 'storyListen', 'n'); }
}
function talkDraw() {
  if (talkL[talkI][0] && talkL[talkI][0].choice) { clearInterval(talkTy); $('talk').classList.remove('done'); talkChoice(talkL[talkI][0]); return; }
  const [who, txt] = talkL[talkI];
  const w = $('talkWho'); w.textContent = who; w.style.color = NAMEC[who] || '#fff'; w.style.display = who === '？？？' ? 'none' : '';
  talkHolds(who, txt); portShow(who);
  $('talkSkip').style.display = talkSkip ? '' : 'none';
  talkChars = 0; clearInterval(talkTy);
  const full = plain(txt), p = $('talkTxt');
  p.textContent = ''; $('talk').classList.remove('done');
  voiceStart(who);
  talkTy = setInterval(() => { talkChars++; p.textContent = full.slice(0, talkChars); if (talkChars >= full.length) { clearInterval(talkTy); voiceStop(); $('talk').classList.add('done'); } }, 32);
}
// 話すせいれいを、守り神のそばへ呼ぶ（歩いてくる。着かなければ、そばへ来る）。つぎへ cb
let callWait = null;
function callSpirits(list, cb) {
  const far = list.filter(q => Math.hypot(q.x - pl.x, q.z - pl.z) >= 3.7 && !q.hold);
  if (!far.length) { cb(); return; }
  for (const q of far) if (!life.come(q)) arriveNear(q);
  callWait = {list: far, t: 0, cb};
}
function arriveNear(q) {
  const a = Math.random() * 6.283, x = pl.x + Math.cos(a) * 2.4, z = pl.z + Math.sin(a) * 2.4, y = topY(Math.floor(x), Math.floor(z)) + 1;
  fx.sparkle(q.x, q.y + 0.6, q.z, 8); life.stop(q); q.x = x; q.z = z; q.y = y; q.vy = 0; fx.sparkle(x, y + 0.6, z, 8);
}
function callStep(dt) {
  if (!callWait) return;
  const w = callWait; w.t += dt;
  const arrived = w.list.every(q => Math.hypot(q.x - pl.x, q.z - pl.z) < 4.0);
  if (arrived || w.t > 14) { for (const q of w.list) if (Math.hypot(q.x - pl.x, q.z - pl.z) >= 4.0) arriveNear(q); callWait = null; w.cb(); }
}
// lines を話す。おわったら cb。skip：とばせる場面。opts.call：話すせいれいを先に呼ぶ
function talkStart(lines, cb, skip, opts) {
  const names = [...new Set(lines.map(l => l[0]).filter(n => typeof n === 'string'))], sp = names.map(spOf).filter(Boolean);
  const open = () => { talkSp = sp.filter(q => Math.hypot(q.x - pl.x, q.z - pl.z) < 30); talkOpen(lines, cb, skip); };
  if (opts && opts.call && sp.length) callSpirits(sp, open); else open();
}
function talkOpen(lines, cb, skip) {
  talkL = lines.slice(); talkI = 0; talkEnd0 = cb || null; talkSkip = !!skip; talkOn = true;
  $('talk').style.display = 'block'; paused = true; digging = false;
  if (document.pointerLockElement) document.exitPointerLock();
  talkDraw();
}
function talkNext(force) {
  if (!talkOn || $('talkOpts').style.display === 'flex') return;
  if (!force && $('talkTxt').textContent.length < talkLine().length) { clearInterval(talkTy); voiceStop(); $('talkTxt').textContent = talkLine(); $('talk').classList.add('done'); return; }
  if (++talkI >= talkL.length) { talkEnd(false); return; }
  playU('page', 0.3, 1.25); talkDraw();
}
function talkEnd() {
  clearInterval(talkTy); voiceStop(); for (const q of talkSp) life.release(q); talkSp = []; talkSpk = null; portShow(null);
  talkOn = false; $('talk').style.display = 'none';
  const cb = talkEnd0; talkEnd0 = null; talkL = null;
  paused = false; last = performance.now(); stWait = 2.5; saveT = saveT || 1;
  if (!touchUI && !document.querySelector('.sheet[style*="flex"]')) cv.requestPointerLock?.();
  if (cb) cb();
}
$('talk').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); talkNext(); });
$('talkSkip').onclick = () => talkEnd();
// ゆめ：セピアのうすい幕。ひらひら花びらがまう
function dreamOn(on) { const d = $('dream'); if (on) { d.style.display = 'block'; void d.offsetWidth; d.classList.add('on'); } else { d.classList.remove('on'); setTimeout(() => { if (!d.classList.contains('on')) d.style.display = 'none'; }, 1400); } }
{ const d = $('dream'); for (let i = 0; i < 16; i++) { const p = document.createElement('i'); p.style.cssText = 'left:' + (i * 6.5 + (i * 37 % 11)) + '%;animation-delay:' + (-(i * 0.9 % 7)) + 's;animation-duration:' + (6 + i % 5) + 's;width:' + (8 + i % 4 * 3) + 'px;height:' + (6 + i % 3 * 3) + 'px'; d.appendChild(p); } }
// はじまり：カミサマ → ゆめ → 着いた場面 → 目標へ
function storyBegin() {
  if (nostory || stBegun) return;
  stBegun = true;
  if (st.ph === 'new') talkStart(PROLOGUE, () => { dreamOn(true); setTimeout(() => talkStart(DREAM, () => { dreamOn(false); setTimeout(() => talkStart(INTRO, () => { st.ph = 'talk'; goalDraw(); }, true, {call: true}), 1200); }, true), 1200); }, true);
  else goalDraw();
}
// 調べ（story.js の field）：切り株のそばに家具を置いて、近づくと、場面がはじまる
const STUMPR = 9, STUMPNEAR = 3.6;
const dirTxt = (dx, dz) => { const n = Math.hypot(dx, dz); const a = Math.round((Math.atan2(dx, -dz) / (Math.PI / 4) + 8)) % 8; return Math.round(n) + 'マス ' + ['北', '北東', '東', '南東', '南', '南西', '西', '北西'][a] + 'のほう'; };
const stumpD = () => stump ? Math.hypot(stump.x - pl.x, stump.z - pl.z) : 1e9;
const stumpHas = id => !!stump && furn.list.some(o => o.id === id && Math.hypot(o.x + 0.5 - stump.x, o.z + 0.5 - stump.z) <= STUMPR);
// 御神木のそばの、うえた花の数／花畑をひろげる／かけらをとどける
function plantedNear(kind) { if (!stump) return 0; let n = 0; for (const [k, v] of planted) { if (v !== kind) continue; if (Math.hypot(k % W + 0.5 - stump.x, Math.floor(k / W) + 0.5 - stump.z) <= 8) n++; } return n; }
function bloomAround(cx, cz, r, n) {
  const KINDS = ['clover', 'bellf', 'salvia', 'lily'], ch = new Set();
  for (let i = 0; i < n * 3 && n > 0; i++) {
    const a = Math.random() * 6.283, d = 1.6 + Math.random() * r, x = Math.floor(cx + Math.cos(a) * d), z = Math.floor(cz + Math.sin(a) * d);
    if (!inW(x, 0, z) || planted.has(x + z * W)) continue;
    const y = topY(x, z), id = get(x, y, z); if ((id !== GRASS && id !== DRY) || get(x, y + 1, z) || furn.furnAt(x, y + 1, z)) continue;
    planted.set(x + z * W, KINDS[Math.floor(Math.random() * 4)]); mowedM.delete(x + z * W); ch.add(Math.floor(x / CH) + ',' + Math.floor(z / CH)); n--;
  }
  for (const k of ch) { const [a, b] = k.split(',').map(Number); trees.buildDecor(a, b, seed, qual === 'lo'); }
  saveT = saveT || 1;
}
function addShard() { st.shards = (st.shards || 0) + 1; if (stump) stump.setShards(st.shards); saveT = saveT || 1; }
function stumpGrow() { if (stump) { stump.set(Math.max(0, ...GOALS.filter(g => g.field && st.fd && st.fd[g.id]).map(g => g.field.stage))); stump.setShards(st.shards || 0); if (st.setSh >= 3) stump.glow(st.cleared ? 2 : 1); } }
function fieldHint(g) {
  if (!stump) return '';
  if (!stumpHas(g.field.prep)) return FURN[g.field.prep].n + 'を、切り株のそばに置こう（切り株は ' + dirTxt(stump.x - pl.x, stump.z - pl.z) + '）';
  const miss = g.field.need.find(e => !GCTX.has(e));
  if (miss) return 'せいれいが そろうのを待とう';
  return stumpD() > STUMPNEAR ? '切り株に近づこう（' + dirTxt(stump.x - pl.x, stump.z - pl.z) + '）' : '';
}
function kageHint() {
  const k = st.kg; if (!k) return '';
  if (!k.mark) return 'あしたの朝、あとが見つかる';
  if (!k.look) return '島の南のはしにある大きなあとへ行こう（' + dirTxt(k.mark[0] + 0.5 - pl.x, k.mark[2] + 0.5 - pl.z) + '）';
  return '18時になると、フタバが話しはじめる';
}
function fieldTry(g) {
  if (!stumpHas(g.field.prep) || stumpD() > STUMPNEAR || g.field.need.some(e => !GCTX.has(e))) return;
  st.fd = st.fd || {};
  talkStart(g.field.lines, () => { st.fd[g.id] = 1; stumpGrow(); playU('wdone', 0.6, 1.3); if (stump) fx.sparkle(stump.x, stump.y + 1, stump.z, 28); goalDraw(); });
}
// 目標をうけたとき：オオカゲの日をかぞえはじめる・こもれびのまもりをおぼえる・大きなかげのあとの日をかぞえる
function goalStart(g) {
  if (g.boss) { st.bossWarn = dayNo(); st.kills0 = st.kills || 0; }
  if (g.learn === 'guard') { st.guard = true; toast('フタバが「こもれびのまもり」をおぼえた'); }
  if (g.fin) fin.start(g.fin);
  if (g.kage) st.kg = {day: dayNo(), mark: null, look: false, taleDay: null, taleLate: false, done: false};
}
// 大きなかげのあと：話を聞いたつぎの日から、島の南に出る。近づいて調べ、そのあとの18時に、フタバの話
let kageMesh = null;
function kagePlace() {
  const k = st.kg; if (k.mark) return;
  for (let r = 22; r < 40; r++) for (let n = 0; n < 24; n++) {
    const a = Math.PI / 2 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.12, x = Math.floor(home.x + Math.cos(a) * r), z = Math.floor(home.z + Math.sin(a) * r);
    if (!inW(x - 2, 0, z - 2) || !inW(x + 2, 0, z + 2)) continue;
    const y = topY(x, z); if (y < SEA + 1) continue;
    let ok = true; for (let X = x - 1; X <= x + 1 && ok; X++) for (let Z = z - 1; Z <= z + 1 && ok; Z++) { const t = topY(X, Z), id = get(X, t, Z); if (t !== y || (id !== GRASS && id !== DIRT)) ok = false; if (get(X, t + 1, Z) === TRUNK || furn.furnAt(X, t + 1, Z)) ok = false; }
    if (ok) { k.mark = [x, y + 1, z]; kageShow(); saveT = saveT || 1; return; }
  }
  k.mark = [Math.floor(home.x), topY(Math.floor(home.x), Math.floor(home.z) + 24) + 1, Math.floor(home.z) + 24]; kageShow();
}
function kageShow() {
  if (kageMesh || !st.kg || !st.kg.mark) return;
  const [x, y, z] = st.kg.mark, g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color: 0x120c1c, transparent: true, opacity: 0.72, depthWrite: false});
  const oval = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28), m); oval.rotation.x = -Math.PI / 2; oval.scale.set(1, 1.5, 1); g.add(oval);
  for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), m); t.rotation.x = -Math.PI / 2; t.position.set((i - 1) * 0.7, 0.01, -1.9); t.scale.y = 1.8; g.add(t); }
  g.position.set(x + 0.5, y + 0.06, z + 0.5); scene.add(g); kageMesh = g;
}
function kageStep() {
  const k = st.kg; if (!k || k.done) return;
  if (!k.mark && dayNo() > k.day) kagePlace();
  if (k.mark) kageShow();
  if (k.mark && !k.look && Math.hypot(k.mark[0] + 0.5 - pl.x, k.mark[2] + 0.5 - pl.z) < 4.0) { k.look = true; k.taleDay = dayNo(); k.taleLate = hourAt(daySec) >= 18; toast('大きな、つめたいあと……'); saveT = saveT || 1; }
  const h = hourAt(daySec);
  if (k.look && (dayNo() > k.taleDay || k.taleLate === false) && h >= 18 && h < 20) { k.done = true; saveT = saveT || 1; }
}
function goalDraw() {
  const g = GOALS[st.i], r = !g;
  $('goal').style.display = st.ph === 'new' ? 'none' : 'block';
  { const t = r ? REST.text : g.text; if ($('goalT').textContent !== t) { const gp = $('goal'); gp.classList.remove('new'); void gp.offsetWidth; gp.classList.add('new'); if (st.ph !== 'new' && $('goalT').textContent) playU('wdone', 0.35, 1.6); } }
  $('goalT').textContent = r ? REST.text : g.text;
  const ht = r ? REST.how : g.fin ? fin.hint(g.fin) : g.kage ? kageHint() : g.field ? fieldHint(g) : (g.prog ? g.prog(GCTX) + '　' : '') + g.how;
  $('goalH').textContent = ht;
  // 「3/5」のような数があれば、棒でも見せる
  const m = !r && /(\d+)\s*\/\s*(\d+)/.exec(ht), bar = $('goalBar');
  if (m && +m[2] > 0) { bar.style.display = 'block'; bar.firstChild.style.width = Math.min(100, +m[1] / +m[2] * 100) + '%'; } else bar.style.display = 'none';
}
function storyStep(dt) {
  if (nostory || talkOn || callWait || st.ph === 'new' || !stBegun) return;
  if (fin) fin.step(dt, GOALS[st.i]);
  if (stWait > 0) { stWait -= dt; return; }
  const g = GOALS[st.i];
  if (!g) { if (st.ph !== 'rest') { st.ph = 'rest'; goalDraw(); } return; }
  if (st.ph === 'talk') {
    goalDraw();
    const go = () => { giveAll(g.give); st.ph = 'go'; goalStart(g); goalDraw(); };
    if (g.talk) talkStart(g.talk, go, false, {call: true}); else go();
    return;
  }
  stChk -= dt;
  if (stChk > 0) return;
  stChk = 0.5;
  if (g.kage) kageStep();
  if (g.prog || g.field || g.kage || g.fin) goalDraw();
  if (g.field && !(st.fd && st.fd[g.id])) fieldTry(g);
  if (g.fin ? fin.done(g.fin) : g.field ? !!(st.fd && st.fd[g.id]) : g.check(GCTX)) {
    playU('rwlevel', 0.7, 1); buzz(14);
    if (!g.story) { st.i++; st.ph = 'talk'; goalDraw(); return; }
    talkStart(typeof g.story === 'function' ? g.story({choice: st.ch.futabaBrave}) : g.story, () => { if (g.pay) for (const k in g.pay) takeN(MATID[k], g.pay[k]); giveAll(g.give2, g.msg2); if (g.shard) { addShard(); toast('ヌシのかけらが、御神木にとどいた（' + st.shards + '/3）'); } if (g.kage && kageMesh) { scene.remove(kageMesh); kageMesh = null; } if (g.enemy) { st.enemy = true; lightBtnShow(); } st.i++; st.ph = 'talk'; goalDraw(); }, false, {call: true});
  }
}
// ぶつけた数字：当てた所から ふわっとのぼって消える
const floats = [];
function popText(x, y, z, txt, col) {
  const d = document.createElement('div'); d.className = 'dmg'; d.textContent = txt; d.style.color = col || '#fff'; $('floats').appendChild(d);
  floats.push({d, x: x + (Math.random() - 0.5) * 0.5, y, z, t: 0, k: 0.9 + Math.random() * 0.4});
  while (floats.length > 14) { const o = floats.shift(); o.d.remove(); }
}
function floatStep(dt) {
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt;
    if (f.t > 0.9) { f.d.remove(); floats.splice(i, 1); continue; }
    PV.set(f.x, f.y + f.t * 1.1 * f.k, f.z).project(camera);
    if (PV.z > 1) { f.d.style.display = 'none'; continue; }
    const sc = f.t < 0.12 ? 0.6 + f.t / 0.12 * 0.7 : 1.3 - Math.min(0.3, (f.t - 0.12) * 0.5);
    f.d.style.display = 'block'; f.d.style.opacity = Math.min(1, (0.9 - f.t) / 0.3).toFixed(2);
    f.d.style.transform = 'translate(' + ((PV.x + 1) / 2 * innerWidth).toFixed(0) + 'px,' + ((1 - PV.y) / 2 * innerHeight).toFixed(0) + 'px) translate(-50%,-50%) scale(' + sc.toFixed(2) + ')';
  }
}
// ---- 目標のしるし：見えている所は 目じるし、見えない方向は 画面のふちの矢と 距離（どこへ行くか を探させない） ----
const ptr = $('ptr'), ptrD = ptr.querySelector('.d'), ptrAr = ptr.querySelector('.ar'), PV = new THREE.Vector3();
function goalTarget() {
  const g = GOALS[st.i]; if (!g || st.ph !== 'go' || talkOn) return null;
  const tp = furn.list.find(o => o.id === 'temple');
  const near = L => L.filter(Boolean).sort((a, b) => Math.hypot(a[0] - pl.x, a[2] - pl.z) - Math.hypot(b[0] - pl.x, b[2] - pl.z))[0] || null;
  if (g.id === 'statue' || g.id === 'fire' || g.id === 'water' || g.id === 'wind' || g.id === 'summon') return tp ? [tp.x + 1.5, tp.y + 1.2, tp.z + 1] : null;
  if (g.kage) return st.kg && st.kg.mark && !st.kg.look ? [st.kg.mark[0] + 0.5, st.kg.mark[1] + 0.5, st.kg.mark[2] + 0.5] : null;
  if (g.field || g.id === 'tower') return stump ? [stump.x, stump.y + 1.2, stump.z] : null;
  if (g.fin === 'lv5') return near((st.fp || []).filter((p, i) => !(st.fpGot || []).includes(i)).map(p => [p[0] + 0.5, p[1] + 1, p[2] + 0.5]));
  if (g.fin === 'wood6') return (st.sdGot || []).length < 5 ? near((st.sd || []).filter((p, i) => !(st.sdGot || []).includes(i)).map(p => [p[0] + 0.5, p[1] + 1, p[2] + 0.5])) : stump && [stump.x, stump.y + 1.2, stump.z];
  if (g.fin === 'nushi') return st.finalWon && st.shardAt && !st.shardTaken ? [st.shardAt[0] + 0.5, st.shardAt[1] + 1, st.shardAt[2] + 0.5] : st.finalWon && stump ? [stump.x, stump.y + 1.2, stump.z] : null;
  return null;
}
function ptrUpdate() {
  const t = !paused && goalTarget();
  if (!t) { ptr.style.display = 'none'; return; }
  const dx = t[0] - pl.x, dz = t[2] - pl.z, d = Math.hypot(dx, dz);
  if (d < 2.5) { ptr.style.display = 'none'; return; }
  PV.set(t[0], t[1], t[2]).project(camera);
  const w = innerWidth, h = innerHeight, front = PV.z < 1 && ((t[0] - camera.position.x) * -Math.sin(yaw) + (t[2] - camera.position.z) * -Math.cos(yaw)) > 0;
  let x = (PV.x + 1) / 2 * w, y = (1 - PV.y) / 2 * h, on = front && x > 24 && x < w - 24 && y > 24 && y < h - 24, rot;
  const mx = 40, top = 120, bot = h - 130;
  if (!on) {   // 画面の外：中心から目標への向きで、ふちに
    let ax = dx * Math.cos(yaw) - dz * Math.sin(yaw), az = -(dx * Math.sin(yaw) + dz * Math.cos(yaw));   // 自分の向きから見た 右・前
    const ang = Math.atan2(ax, az); rot = ang;
    const cx = w / 2, cy = (top + bot) / 2, rx = w / 2 - mx, ry = (bot - top) / 2, sx = Math.sin(ang), sy = -Math.cos(ang), k = Math.min(Math.abs(sx) > 1e-4 ? rx / Math.abs(sx) : 1e9, Math.abs(sy) > 1e-4 ? ry / Math.abs(sy) : 1e9);
    x = cx + sx * k; y = cy + sy * k;
  } else { rot = Math.PI; y -= 6; }
  ptr.style.display = 'block'; ptr.classList.toggle('on', on);
  ptr.style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)';
  ptrAr.style.transform = on ? 'rotate(180deg)' : 'rotate(' + rot.toFixed(3) + 'rad)'; ptrD.textContent = Math.round(d) + 'm';
}
// ---- 守り神の光：ねらった所（コワイノか地面）に光を落とす。パワー1・つぎまで 10秒（強化でみじかく） ----
const lightBtn = $('lightBtn');
function lightBtnShow() { lightBtn.style.display = st.enemy ? 'block' : 'none'; }
function castLight() {
  if (paused || !st.enemy) return;
  if (lightCd > 0) { toast('光は、あと ' + Math.ceil(lightCd) + '秒'); return; }
  if (pw.pt < 1) { toast('パワーが足りません（1）'); return; }
  const lv = pw.gear.light, cp = Math.cos(pitch), d = {x: -Math.sin(yaw) * cp, y: Math.sin(pitch), z: -Math.cos(yaw) * cp}, ex = pl.x, ey = pl.y + EYE, ez = pl.z;
  let x = ex, y = ey, z = ez, hitE = null;
  for (let t = 0.5; t <= 14; t += 0.4) {
    const px = ex + d.x * t, py = ey + d.y * t, pz = ez + d.z * t;
    hitE = night.enemies.find(e => Math.hypot(e.x - px, e.z - pz) < 1.1 && py > e.y - 0.3 && py < e.y + 1.8);
    if (hitE) break;
    if (solid(get(Math.floor(px), Math.floor(py), Math.floor(pz)))) { x = px - d.x * 0.4; y = py - d.y * 0.4; z = pz - d.z * 0.4; break; }
    x = px; y = py; z = pz;
  }
  let gy = Math.floor(y); while (gy > 0 && !solid(get(Math.floor(x), gy - 1, Math.floor(z)))) gy--;
  if (hitE) { x = hitE.x; z = hitE.z; gy = hitE.y; }
  pw.pt -= 1; pwShow(); saveT = saveT || 1; lightCd = LIGHT[lv][3];
  const n = night.light(x, gy, z, lv); playU('glight', 0.9, 1); fx.hand.swing(); shake = 0.15 + (n ? 0.15 : 0); fovPunch = 1; flashT = 1; buzz(n ? 28 : 16); if (n) { playU('glightc', 0.9, 1); freezeT = 0.07; }
}
lightBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); castLight(); }, {passive: false});
lightBtn.addEventListener('click', castLight);
const qualBtn = $('qual');
const qualText = () => { qualBtn.textContent = '画質：' + (qual === 'hi' ? 'きれい' : 'かるい'); };
qualBtn.onclick = () => { qual = qual === 'hi' ? 'lo' : 'hi'; localStorage.setItem('hkcraft-q', qual); qualText(); resize(); };
qualText();
// ボタンの音（シートの中・メニュー）
document.addEventListener('click', e => { if (e.target.closest('button')) sndTap(); }, true);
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
  if (/^Digit[1-9]$/.test(e.code)) { sel = +e.code.slice(5) - 1; playU('tab', 0.4, 1.15); drawBar(); }
  if (talkOn && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE')) { e.preventDefault(); talkNext(); return; }
  if (e.code === 'KeyF' && !paused) castLight();
  if (e.code === 'KeyE' && !paused) openBag();
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mousedown', e => {
  if (touchUI || paused) return;
  if (!document.pointerLockElement) { cv.requestPointerLock?.(); return; }
  if (spAim && (e.button === 0 || e.button === 2)) { spTap(spAim); return; }
  if (e.button === 0) digging = true;
  if (e.button === 2) place();
});
addEventListener('mouseup', e => { if (e.button === 0) digging = false; });
addEventListener('mousemove', e => {
  if (!document.pointerLockElement || paused) return;
  look(e.movementX * 0.0025, e.movementY * 0.0025);
});
addEventListener('wheel', e => { if (paused) return; sel = (sel + (e.deltaY > 0 ? 1 : 8)) % 9; playU('tab', 0.35, 1.2); drawBar(); }, {passive: true});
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
      else if (!o.moved && e.type === 'touchend') { aim = ray(); const s = spRay(aim); if (s) spTap(s); else place(); }
      lookT.delete(t.identifier);
    }
  }
}
cv.addEventListener('touchend', touchEnd);
cv.addEventListener('touchcancel', touchEnd);
const jb = $('jump');
jb.addEventListener('touchstart', e => { e.preventDefault(); jumpHeld = true; jb.classList.add('down'); }, {passive: false});
jb.addEventListener('touchend', () => { jumpHeld = false; jb.classList.remove('down'); });
jb.addEventListener('touchcancel', () => { jumpHeld = false; jb.classList.remove('down'); });

// ---- まわす ----
function resize() {
  const Q = QUAL[qual], pr = Math.min(devicePixelRatio || 1, Q.pr);
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight, false);
  post.resize(Math.round(innerWidth * pr), Math.round(innerHeight * pr), Q.samples);
  if (sun.shadow.mapSize.x !== Q.shadow) { sun.shadow.mapSize.set(Q.shadow, Q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } renderer.shadowMap.needsUpdate = true; }
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
addEventListener('pagehide', () => { if (fx) fx.collectAll(); save(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (fx) fx.collectAll(); save(); } });

let last = performance.now(), acc = 0, nearT = 0, nearTrees = [], rain = null, rainCov = 0;
const DT = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  let el = Math.min(0.1, (now - last) / 1000); last = now;
  if (talkOn) {   // お話のあいだ：話しているせいれいの動き・ふきだしだけすすむ。自分は話し手のほうを向く
    life.step(el); if (talkSpk) { const dx = talkSpk.x - pl.x, dz = talkSpk.z - pl.z, ty = Math.atan2(-dx, -dz), tp = Math.atan2(talkSpk.y + 0.8 - (pl.y + EYE), Math.hypot(dx, dz)); let dy = ty - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * Math.min(1, el * 3.5); pitch += (tp - pitch) * Math.min(1, el * 3.5); }
  }
  if (!paused) {
    callStep(el);
    if (freezeT > 0) freezeT -= el; else acc += el;   // 一瞬の止まり（ぶつかった重さ）
    while (acc >= DT) { step(DT); life.step(DT); night.step(DT); lightCd = Math.max(0, lightCd - DT); acc -= DT; }
    furn.flicker(now / 1000);
  }
  // 目：歩くとゆれる・着地でしずむ・こわしたときにゆれる
  const moving = Math.min(1, Math.hypot(pl.vx, pl.vz) / WALK) * (pl.ground ? 1 : 0);
  bobAmt += (moving - bobAmt) * Math.min(1, el * 8); landDip *= Math.exp(-el * 9); stepLag *= Math.exp(-el * 12); shake = Math.max(0, shake - el);
  const bob = Math.abs(Math.sin(stepD / FOOTSTEP * Math.PI)) * BOB * bobAmt, sk = shake > 0 ? shake * 0.25 : 0;
  camera.position.set(pl.x + (Math.random() - 0.5) * sk, pl.y + EYE + bob - landDip - stepLag + (Math.random() - 0.5) * sk, pl.z + (Math.random() - 0.5) * sk);
  camera.rotation.set(pitch, yaw, 0);
  aim = paused ? null : ray();
  spAim = paused ? null : spRay(aim);
  if (spAim) aim = null;
  if (!paused) digStep(el);
  fx.aim(aim && get(aim.x, aim.y, aim.z) !== TRUNK ? aim : null); ghostUpdate();
  // 水の中は青く
  const under = get(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z)) === WATER;
  if (under) scene.fog.color.setHex(0x3f78a8);
  if (!paused) { storyStep(el); daySec += el; wxStep(el); if ((growT -= el) <= 0) { growT = 2; regrow(); } }
  scene.fog.near = under ? 1 : 40 - 22 * wx.rain; scene.fog.far = under ? 26 : 110 - 45 * wx.rain;
  const h = applyDay(under, now);
  // 時計：数字は出さない。日（昼）・月（夜）が、弧の上を左から右へ動く。くもり・雨の日は、となりにしるし
  {
    const day = h >= DAY_FROM && h < DAY_TO, k = (day ? h - DAY_FROM : (h - DAY_TO + 24) % 24) / 12, a = Math.PI * (1 - k);
    const tf = 'translate(' + (CLOCK_ARC.cx + Math.cos(a) * CLOCK_ARC.r).toFixed(1) + ' ' + (CLOCK_ARC.cy - Math.sin(a) * CLOCK_ARC.r).toFixed(1) + ')';
    if (tf !== clockTf) { clockTf = tf; clockBody.setAttribute('transform', tf); }
    const wk = wxOf(dayNo()), ck = (day ? 'day' : 'night') + wk;
    if (ck !== clockKind) { clockKind = ck; clockBody.innerHTML = CLOCK_IC[day ? 'day' : 'night']; clockWx.innerHTML = wk === 'sun' ? '' : CLOCK_IC[wk]; clockWx.style.display = wk === 'sun' ? 'none' : ''; }
  }
  if (saveT) { saveT += el; if (saveT > 2) save(); }
  ptrUpdate(); floatStep(el); wobStep(el);
  // 画角・画面の白：光を落としたとき
  if (fovPunch > 0 || camera.userData.f0 == null) { if (camera.userData.f0 == null) camera.userData.f0 = camera.fov; fovPunch = Math.max(0, fovPunch - el * 4); camera.fov = camera.userData.f0 + fovPunch * fovPunch * 7; camera.updateProjectionMatrix(); }
  if (flashT > 0) { flashT = Math.max(0, flashT - el * 3.2); $('flash').style.opacity = (flashT * 0.4).toFixed(2); }
  if (LP) LP.frequency.setTargetAtTime(under ? 650 : 22000, AC.currentTime, 0.07);
  if ((ambT -= el) <= 0) { ambT = 1; ambStep(wx.rain); }
  if (st.enemy) { const L = LIGHT[pw.gear.light][3], k = lightCd > 0 ? 1 - lightCd / L : 1; lightBtn.style.setProperty('--p', (k * 360).toFixed(0) + 'deg'); lightBtn.classList.toggle('cd', lightCd > 0); lightBtn.querySelector('.n').textContent = lightCd > 0 ? Math.ceil(lightCd) : ''; }
  // せいれいの色：ゲームと同じ光の数字（日なた・かげ・日の向き）
  camera.updateMatrixWorld();
  U.time.value = now / 1000;
  U.sunV.value.copy(sunDir).transformDirection(camera.matrixWorldInverse);
  U.viewInv.value.setFromMatrix4(camera.matrixWorld);
  life.draw();
  trees.uTime.value = now / 1000;
  trees.update(el); if (stump) stump.update(el, now / 1000);
  fx.hand.set(inv[sel] ? inv[sel].id : 0);
  nearT -= el;
  if (nearT <= 0) { nearT = 1; nearTrees = treeList.filter(t => !cutTrees.has(t.id) && TREEKIND[t.kind].drops.some(d => d[0] === LEAF) && Math.hypot(t.x - pl.x, t.z - pl.z) < 26).map(t => { const c = trees.crown(t); return {x: t.x + 0.5, y: c.y, z: t.z + 0.5, r: c.r}; }); }
  // 雨：自分の上がふさがっている・水の中では見せない。音は、ぬけているときだけ
  {
    const cx = Math.floor(camera.position.x), cz = Math.floor(camera.position.z);
    let cov = 0; for (let y = Math.floor(camera.position.y) + 1; y < H; y++) if (opaque(get(cx, y, cz))) { cov = 1; break; }
    rainCov += ((under ? 1 : cov) - rainCov) * Math.min(1, el * 3);
    rain.update(camera, wx.rain, now, rainCov, 1 - dkNow / DARKM * 0.7);
    rainSnd(paused ? 0 : wx.rain * (1 - rainCov * 0.6));
  }
  fx.update(el, now, {pl, moving, night: dkNow / DARKM, sunC: sun.color, ambC: hemi.color, sunDir, trees: nearTrees, paused});
  post.render(scene, camera, fx.handScene, {dk: dkNow, dkc: dkCol, under});
}

async function boot() {
  const d = load();
  generate(seed);
  for (const k in edits) world[+k] = edits[k];
  plantTrunks();
  await loadTex();
  rain = makeRain(scene);
  trees = await makeTrees({scene, get, solid, hash, fbm, W, H, CH, mowed, planted: (x, z) => planted.get(x + z * W), shadowDirty: () => { renderer.shadowMap.needsUpdate = true; }});
  fx = makeFx({scene, camera, get, solid, tex, BL, pickup, viewH: () => renderer.domElement.height, thing: id => isThing(id) ? furn.itemModel(BL[id].item || BL[id].furn) : BL[id].shape ? shapeModel(id) : null});
  furn = makeFurn({scene, renderer, get, solid, WATER, plants: trees.plants, save: () => { saveT = saveT || 1; }, give: (id, n) => { const l = addItem(+id, n); drawBar(); return l; }, hasEl: el => sps.some(s => s.el === el)});
  await furn.load();
  furn.restore(furnSave);
  for (const t of treeList) if (!cutTrees.has(t.id)) trees.add(t);
  for (const id of picked.keys()) trees.setFruit(id, false);
  for (let cz = 0; cz < NC; cz++) for (let cx = 0; cx < NC; cx++) buildChunk(cx, cz);
  // 島の外の海：世界のはしから先へ、水面だけをひろげる
  {
    const far = OCEAN_FAR, y = SEA + 0.88, p = [], w = [], n = [];
    const quad = (x0, z0, x1, z1) => { p.push(x0, y, z1, x1, y, z1, x0, y, z0, x0, y, z0, x1, y, z1, x1, y, z0); for (let i = 0; i < 6; i++) { w.push(1, 0); n.push(0, 1, 0); } };
    quad(-far, -far, W + far, 0); quad(-far, W, W + far, W + far); quad(-far, 0, 0, W); quad(W, 0, W + far, W);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('aW', new THREE.Float32BufferAttribute(w, 2));
    const m = new THREE.Mesh(geo, matFor('water')); m.renderOrder = 1; m.frustumCulled = false; scene.add(m);
  }
  if (d && d.p) { [pl.x, pl.y, pl.z, yaw, pitch] = d.p; if (hitsAt(pl.x, pl.y, pl.z)) spawn(); } else spawn();
  if (d && Array.isArray(d.inv) && d.inv.length >= SLOTS) { inv = d.inv; SLOTS = inv.length; }
  if (d && d.daySec >= 0) daySec = d.daySec;
  // せいれい：ゲームの形・動きのファイルと布の絵を読む
  const cloth = await new THREE.TextureLoader().loadAsync('../' + TEX.cloth);
  cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping; cloth.colorSpace = THREE.NoColorSpace;
  U.mat.value = [cloth]; U.cloud.value = 0;
  spirits = new Spirits(scene);
  await spirits.load(cloth, '../');
  spH = spirit3dHeight();
  try { await makePortraits(cloth); } catch (e) { console.warn('portraits', e); }
  home = startCell();
  // 材料置き場：はじめの場所のそば（せいれいが、とった物を運ぶ所。箱がいっぱいでも、いつも入る）
  if (!furn.yard()) {
    let done = false;
    for (let r = YARDR; r < YARDR + 6 && !done; r++) for (let k = 0; k < 16 && !done; k++) {
      const a = k / 16 * Math.PI * 2 + 0.3, x = Math.floor(home.x + 0.5 + Math.cos(a) * r), z = Math.floor(home.z + 0.5 + Math.sin(a) * r), y = topY(x, z) + 1;
      if (inW(x, y, z) && furn.canPut('matyard', x, y, z, 0) && !treeAt.has(idx(x, y, z))) { furn.add('matyard', x, y, z, 0); done = true; }
    }
  }
  // 神殿：はじめの場所から北へ少しはなれた、たいらな所（地面をならして、3×2マスの神殿を置く）。パワーをわたす場所
  if (!furn.list.some(o => o.id === 'temple')) placeTemple();
  if (!st.tr) { st.tr = []; treasureMarks(10); } trShow();
  await loadStump('./');
  placeStump(); stumpGrow();
  const SPSHAPE = ['door', 'gate', 'ladder'];   // せいれいが通れる形（ドアは、せいれいがあける）
  life = makeLife({get, solid: id => solid(id) && !(BL[id].shape && SPSHAPE.includes(BL[id].shape)), stand: id => solid(id) && !(BL[id].shape && ['fence', 'edge', 'gate', 'door', 'pane', 'ladder'].includes(BL[id].shape)), inW, topY, hitsAt: (x, y, z, r, h) => hitsAt(x, y, z, r, h, true), landY: (x, y, z) => landY(x, y, z, SP_R, spH), W, H, GRAV, ID: {WATER, STONE, GRASS, TRUNK}, home: () => ({x: home.x + 0.5, z: home.z + 0.5}), spirits, spH: () => spH,
    trees, treeList, TREEKIND, cut: cutTrees, picked, fellTree, setBlock, fx, sfx: playU, pl, hour: () => hourAt(daySec), time: () => daySec, day: dayNo,
    dh: () => ((hourAt(daySec + DT) - hourAt(daySec)) + 24) % 24, rainK: () => wx.rain, decorAt, mow, mowed, save: () => { saveT = saveT || 1; }, camera, bubbles: $('bubbles'),
    furn, MAT: MATID, orderDone, elements: () => pw.els, get night() { return night; }, frozen: () => talkOn, onTalk: () => { st.talks = (st.talks || 0) + 1; }, murmur,
    near: (x, y, z) => [pl, ...sps].some(o => Math.abs(o.x - x - 0.5) < 1.2 && Math.abs(o.z - z - 0.5) < 1.2 && Math.abs(o.y - y - 1) < 1.5)});
  sps = life.sps; SP_R = life.SP_R;
  night = makeNight({scene, get, solid, inW, W, H, BL, state: st, camera,
    ID: {WATER, STONE, LOG, HWALL, LOGWALL, PLASTER, YOZORA, FENCE, GATE, DOOR, YDOOR, PANE},
    home: () => home, shake: t => { shake = t; }, talk: L => talkStart(L || E08), hour: () => hourAt(daySec), day: dayNo, sps: () => sps, life, fx, sfx: playU, toast, addPower, setBlock, topY, furn, wxRain: () => wx.rain,
    lit: (x, y, z) => furn.list.some(o => FURN[o.id].light && Math.hypot(o.x + 0.5 - x, o.z + 0.5 - z) < 5),
    treeTarget: () => stump && !st.cleared ? {x: stump.x, y: stump.y, z: stump.z, tree: true, cd: {}} : null, loseFinal: () => { st.finalDay = dayNo() + 3; st.finalLose = (st.finalLose || 0) + 1; },
    pop: popText, hitstop: t => { freezeT = Math.max(freezeT, t); }, buzz,
    dropFukuro: (x, y, z) => fx.dropItem(MATID.fukuro, 1, x, y, z),
    dropRecipe: (x, y, z) => { const L = [...KWR].filter(k => !pw.know[k]); if (!L.length) return; const k = L[Math.floor(Math.random() * L.length)]; pw.know[k] = true; saveT = saveT || 1; fx.sparkle(x, y, z, 14); toast('コワイノのレシピを おぼえた：' + FURN[k].n); }});
  await night.load('./kw/');
  fin = makeFinale({scene, st, pl, SEA, ID: {GRASS, DIRT, DRY}, get, inW, topY, furn, get stump() { return stump; }, home: () => home, sps: () => sps, life, night, fx, sfx: playU, toast, talk: (L, cb) => talkStart(L, cb), talkOn: () => talkOn,
    hour: () => hourAt(daySec), day: dayNo, give: (k, n) => { receive(MATID[k], n); }, plantedNear, bloom: bloomAround, addShard, save: () => { saveT = saveT || 1; }, shake: t => { shake = t; }, setBlock});
  stumpGrow();
  lightBtnShow();
  life.init(); pwShow();
  if (d && d.cnt) Object.assign(life.cnt, d.cnt);
  resize();
  drawBar();
  window.CRAFT = {talk: (L, cb, sk, o) => talkStart(L, cb, sk, o), get pw() { return pw; }, get portraits() { return PORT; }, get callWait() { return !!callWait; }, ptrUpdate, get night() { return night; }, castLight, lightBtnShow, get lightCd() { return lightCd; }, setLightCd: v => { lightCd = v; }, story: {get stump() { return stump; }, stumpHas, fieldHint, get st() { return st; }, GOALS, skip: () => talkEnd(true), get on() { return talkOn; }, get line() { return talkL ? talkL[talkI] : null; }, next: () => talkNext(true), goal: () => $('goalT').textContent, bellfN: () => planted && [...planted.values()].filter(k => k === 'bellf').length},  known, offer, learn, gearUp, welcome, learnAll: () => { for (const k in LEARN) pw.know[k] = true; }, welcomeAll: () => { pw.pt += 1000; while (FIRST.some(e => !pw.els.includes(e))) welcome(); }, setAim: a => { aim = a; }, putFurn, plantSeed, digStep, planted, icon, putShape, toggleShape, save, hitsSp: (x, y, z) => hitsAt(x, y, z, SP_R, spH, true), walkTo: (tx, tz, sec) => { yaw = Math.atan2(-(tx - pl.x), -(tz - pl.z)); keys.KeyW = true; window.CRAFT.run(sec); keys.KeyW = false; }, holdFwd: sec => { keys.KeyW = true; window.CRAFT.run(sec); keys.KeyW = false; }, weedAt, furn, FURN, FURNID, MATID, openFurn, order, makeSelf, place, setSel: i => { sel = i; drawBar(); }, aim: () => aim, frameAim: () => { aim = ray(); return aim; }, get daySec() { return daySec; }, get snd() { return Object.fromEntries(Object.entries(SBUF).map(([k, v]) => [k, v.filter(Boolean).length])); }, hourAt, setDay: v => { daySec = v; }, get, setBlock, pl, ray, chunks, world, look, get inv() { return inv; }, addItem, pickup, craft, RECIPES, dbg: {scene, sun, renderer, camera, hemi, post}, treeList, get fx() { return fx; }, fellTree, dig: v => { digging = v; }, get sps() { return sps; }, life, wx, cut: cutTrees, setWx: k => { wxForce = k; }, regrow, mowed, picked, spRay, setView: (y, p) => { yaw = y; pitch = p; }, get spH() { return spH; }, spTap, run: sec => { for (let t = 0; t < sec; t += DT) { callStep(DT); step(DT); life.step(DT); night.step(DT); lightCd = Math.max(0, lightCd - DT); storyStep(DT); daySec += DT; wxStep(DT); if ((growT -= DT) <= 0) { growT = 2; regrow(); } } }, digAt: (x, y, z) => { const got = get(x, y, z); setBlock(x, y, z, 0); treasureDug(x, y, z); addItem(BL[got].drop || got, 1); drawBar(); }};   // たしかめ用
  requestAnimationFrame(frame);
}
boot().catch(showErr);
