// はこにわクラフトの家具：形（はこにわぐらしの3Dの設計図。tools/craft/make_furn.py が craft/furn/<id>.json に書き出す）・置く・こわす・箱と材料置き場・せいれいへの依頼。
// 家具は、せいれいの大きさ（1ブロック＝ゲームの1マス。持ち主がえらんだ）。数字は、はこにわぐらし（js/data.js の BL・js/boxes.js・js/proc.js）と同じ実数。
import * as THREE from 'three';
import {matcapify} from './gfx.js';
import {GLTFLoader} from '../proto3d/vendor/addons/loaders/GLTFLoader.js';

// 家具：n 名前・sz 置くマス（よこ,おく）・mat 素材（wood＝丸太・stone＝石のブロック。ほかは素材の物）・min せいれいが作る時間（時計の分。ゲームの time÷1.5）
//   deco 絵のある物（JSON でなく DECO の形）・flat ぶつからない・wall かべにかける（うしろのマスがブロック）
//   cat 一覧の分け方（FURNCAT）・box 箱のわくの数・ui タップしたときの画面・sit すわる高さ（ブロック。2×1 のベンチは2人）・sleep ねる高さ（せいれいが使う）・fixed こわせない・hand 作業台なしで作れる
export const FURN = {
  wbench: {n: '作業台', cat: 'other', mat: {wood: 8, stone: 2}, min: 53, ui: 'bench', hand: true},
  crate: {n: '木箱', cat: 'other', mat: {wood: 8}, min: 53, box: 10, ui: 'box'},
  taru: {n: 'たる', cat: 'other', mat: {wood: 8}, min: 53, box: 7, ui: 'box'},
  loom: {n: 'はたおり機', cat: 'other', mat: {wood: 6}, min: 53, ui: 'loom'},
  bed: {n: 'ベッド', cat: 'living', mat: {wood: 6, nuno: 1}, min: 133, sleep: 0.4},
  chair: {n: 'いす', cat: 'living', mat: {wood: 3}, min: 40, sit: 0.45},
  table: {n: '食卓', cat: 'living', mat: {wood: 8}, min: 60},
  stool: {n: '木のスツール', cat: 'living', mat: {wood: 1, eda: 2}, min: 40, sit: 0.46},
  bench: {n: 'ベンチ', cat: 'living', sz: [2, 1], mat: {wood: 5}, min: 67, sit: 0.39},
  campfire: {n: 'たき火', cat: 'env', mat: {wood: 3, eda: 8, stone: 8}, min: 107, light: {c: 0xffa040, i: 2.2, d: 7, y: 0.5}},
  torch: {n: 'たいまつ', cat: 'env', mat: {eda: 3}, min: 67, light: {c: 0xffb050, i: 1.4, d: 5, y: 0.75}},
  // 暮らしの家具（はこにわぐらしの表と同じ素材の数・作る時間は time÷1.5）。cat：living くらし・cook 料理・other しまう・env まわり・toy 遊び
  pouf: {n: 'まるクッション', cat: 'living', mat: {wood: 1, nuno: 2}, min: 40, sit: 0.15},
  achair: {n: 'ひじかけいす', cat: 'living', mat: {wood: 8}, min: 67, sit: 0.36},
  ltable: {n: 'ローテーブル', cat: 'living', mat: {wood: 6}, min: 67},
  dtable: {n: '大きな食卓', cat: 'living', sz: [2, 2], mat: {wood: 16}, min: 100},
  yorubed: {n: 'よぞらのベッド', cat: 'living', mat: {wood: 8}, min: 133, sleep: 0.4},
  monstera: {n: 'かんようしょくぶつ', cat: 'living', mat: {shina: 5, stone: 3}, min: 53},
  tub: {n: '水おけ', cat: 'cook', mat: {wood: 3}, min: 53},
  cooktable: {n: '調理台', cat: 'cook', mat: {wood: 4}, min: 53},
  sink: {n: '流し台', cat: 'cook', mat: {stone: 5}, min: 80},
  jar: {n: 'みずがめ', cat: 'cook', mat: {stone: 5}, min: 80},
  composter: {n: 'コンポスター', cat: 'cook', mat: {wood: 10}, min: 53},
  kabebukuro: {n: 'かべかけのふくろ', cat: 'other', mat: {funba: 5, wood: 2}, min: 47, box: 5, ui: 'box'},
  asabukuro: {n: 'あさぶくろ', cat: 'other', mat: {funba: 6, wood: 2}, min: 47, box: 7, ui: 'box'},
  makidana: {n: 'まき棚', cat: 'other', mat: {wood: 10}, min: 60, box: 3, ui: 'box'},
  shelf1: {n: '本棚', cat: 'other', mat: {wood: 20}, min: 80, box: 13, ui: 'box'},
  wshelf: {n: 'かべ棚', cat: 'other', mat: {wood: 20}, min: 67, box: 17, ui: 'box'},
  niguruma: {n: 'にぐるま', cat: 'other', sz: [2, 1], mat: {wood: 10}, min: 60},
  signpost: {n: '道しるべ', cat: 'env', mat: {wood: 6, eda: 3}, min: 40},
  noren: {n: 'のれん', cat: 'env', mat: {wood: 8, funba: 4}, min: 67},
  parasol: {n: 'パラソル', cat: 'env', mat: {wood: 8, funba: 4}, min: 67},
  slide: {n: 'すべり台', cat: 'toy', sz: [2, 1], mat: {wood: 8, stone: 3}, min: 93},
  sandbox: {n: '砂場', cat: 'toy', sz: [2, 1], mat: {wood: 11, stone: 11}, min: 93},
  seesaw: {n: 'シーソー', cat: 'toy', mat: {wood: 25}, min: 107},
  swing: {n: 'ブランコ', cat: 'toy', sz: [2, 1], mat: {wood: 12, shina: 4}, min: 107},
  // 絵のある物（形は furn.js の DECO。flat＝ぶつからない・wall＝かべにかける）
  rug1: {n: 'ひしがたラグ', cat: 'living', sz: [2, 2], mat: {nuno: 3}, min: 53, deco: 'rug', flat: true},
  hoshirug: {n: 'ほしぞらのラグ', cat: 'living', sz: [2, 2], mat: {wood: 5}, min: 53, deco: 'rug', flat: true},
  curtain1: {n: 'カーテン', cat: 'other', mat: {wood: 10, nuno: 2}, min: 53, deco: 'curtain', flat: true, wall: true},
  paint2: {n: '葉っぱの額', cat: 'other', mat: {wood: 8}, min: 53, deco: 'paint', flat: true, wall: true},
  // 夜のそなえ（はこにわぐらしの表と同じ素材の数・作る時間は time÷1.5）。guard＝せいれいが上に立つ高さ（見張り台の床）・trap＝上のコワイノにダメージ
  spike: {n: 'とげの罠', cat: 'guard', mat: {wood: 2, stone: 2}, min: 67, flat: true, trap: 1},
  watch: {n: '見張り台', cat: 'guard', sz: [2, 2], mat: {wood: 25, stone: 20}, min: 100, guard: 2.45},
  // NVIDIA SimReady Assets（CC-BY-4.0。furn/sr/CREDITS.txt）の本物の形。glb 形のファイル・sc 大きさの倍（実物のメートル×sc ＝ ブロック。Claude がえらんだ数字）・snd さわった音の材質（SNDOF）
  tsubo: {n: 'つぼ', cat: 'cook', mat: {stone: 3}, min: 53, glb: 'tsubo', sc: 2.5, snd: 'clay'},
  tokkuri: {n: 'とっくり', cat: 'cook', mat: {stone: 2}, min: 53, glb: 'tokkuri', sc: 2.4, snd: 'clay'},
  bin: {n: 'ガラスびん', cat: 'cook', mat: {stone: 2, wood: 1}, min: 53, glb: 'bin', sc: 3, snd: 'glass'},
  rosoku: {n: 'ろうそく', cat: 'env', mat: {wood: 1, eda: 2}, min: 40, glb: 'rosoku', sc: 5, snd: 'wax', flat: true, light: {c: 0xffb860, i: 0.9, d: 4, y: 0.42}},
  ryouribon: {n: '料理の本', cat: 'living', mat: {wood: 2, nuno: 1}, min: 40, glb: 'ryouribon', sc: 3.2, snd: 'paper', flat: true},
  temple: {n: '神殿', sz: [3, 2], ui: 'temple', fixed: true},
  matyard: {n: '材料置き場', box: Infinity, ui: 'box', fixed: true},
};
// さわった・置いた音（main.js の playU の名前・大きさ・高さ）。どれも、もとからある音を材質に合わせて高さを変えた物（聞いていない）
export const SNDOF = {clay: ['tink', 0.7, 0.62], glass: ['tink', 0.8, 1.45], wax: ['dust', 0.5, 1.5], paper: ['page', 0.6, 0.9]};
export const FURNCAT = [['living', 'くらし'], ['cook', '料理・水'], ['other', 'しまう・はたらく'], ['env', 'まわり・あかり'], ['toy', '遊び'], ['guard', '夜のそなえ']];   // 作業台の一覧の分け方
export const BOXSTACK = 99;              // 箱の1つのわくに入る数（ゲームの STACK）
export const ORDERMAX = 3;               // 作業台1つに、たのめる数（ゲームの依頼ボード）
// はたおり機：草3こで布1こ。せいれいが1こおるのに40分（時計の分）。風のせいれいがおる（いなければ、だれでも）。10こまでたのめる
export const LOOM = {grass: ['shina', 'kasa', 'funba'], n: 3, min: 40, el: 'wind', cap: 10};   // cap：たのめる数
const FURNTIME = 0.6;                    // 自分が家具をこわす（しまう）のにかかる秒
const ICONPX = 144;                      // アイコンを描く大きさ（px。72にちぢめる）
const GRAINK = 0.55;                     // はる絵（木目・石など）の明るさのちがいの強さ

// ---- 絵のある物の形（1ブロック＝1マス。ぶつからない）。絵は craft/tex（tools/craft/make_tex.py） ----
// 向き：うしろ（かべ）が z=0。ラグは、よこ w・おくゆき d
const quad = (g, P, N, U) => { const o = g.p.length / 3; for (let i = 0; i < 4; i++) { g.p.push(...P[i]); g.n.push(...N); g.u.push(...U[i]); } g.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); };
const mk = g => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); b.setIndex(g.i); return b; };
const DECO = {
  rug(id) {
    const [w, d] = FURN[id].sz, h = 0.04, g = {p: [], n: [], u: [], i: []}, Z = [[0, 0], [0, 0], [0, 0], [0, 0]];   // ふちの面は、絵のすみの色
    quad(g, [[0, h, d], [w, h, d], [0, h, 0], [w, h, 0]], [0, 1, 0], [[0, 0], [1, 0], [0, 1], [1, 1]]);
    quad(g, [[0, h, d], [w, h, d], [0, 0, d], [w, 0, d]], [0, 0, 1], Z);
    quad(g, [[w, h, 0], [0, h, 0], [w, 0, 0], [0, 0, 0]], [0, 0, -1], Z);
    quad(g, [[0, h, 0], [0, h, d], [0, 0, 0], [0, 0, d]], [-1, 0, 0], Z);
    quad(g, [[w, h, d], [w, h, 0], [w, 0, d], [w, 0, 0]], [1, 0, 0], Z);
    return mk(g);
  },
  curtain(id) {
    // かべのそばに、ひだのある布を たらす。上に、さお
    const g = {p: [], n: [], u: [], i: []}, N = 20, W = 0.94, top = 0.98, bot = 0.06, z0 = 0.09;
    const f = u => z0 + 0.05 * (0.5 - 0.5 * Math.cos(u * Math.PI * 2 * 4)), df = u => 0.05 * 0.5 * Math.sin(u * Math.PI * 8) * Math.PI * 8;
    for (let k = 0; k <= N; k++) {
      const u = k / N, x = 0.03 + W * u, nz = 1 / Math.hypot(1, df(u) / W), nx = -df(u) / W * nz;
      for (const y of [top, bot]) { g.p.push(x, y, f(u)); g.n.push(nx, 0, nz); g.u.push(u, y === top ? 1 : 0); }
      if (k) { const o = g.p.length / 3 - 4; g.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
    }
    // さお
    quad(g, [[0, top + 0.05, 0.13], [1, top + 0.05, 0.13], [0, top, 0.13], [1, top, 0.13]], [0, 0, 1], [[0, 1], [1, 1], [0, 1], [1, 1]]);
    return mk(g);
  },
  paint(id) {
    // 額：うすい板に、絵（うら表）
    const g = {p: [], n: [], u: [], i: []}, a = 0.12, b = 0.88, y0 = 0.14, y1 = 0.86, t = 0.07;
    quad(g, [[a, y1, t], [b, y1, t], [a, y0, t], [b, y0, t]], [0, 0, 1], [[0, 1], [1, 1], [0, 0], [1, 0]]);
    quad(g, [[b, y1, 0], [a, y1, 0], [b, y0, 0], [a, y0, 0]], [0, 0, -1], [[0, 0], [0, 0], [0, 0], [0, 0]]);
    quad(g, [[a, y1, 0], [b, y1, 0], [a, y1, t], [b, y1, t]], [0, 1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]]);
    quad(g, [[a, y0, t], [b, y0, t], [a, y0, 0], [b, y0, 0]], [0, -1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]]);
    quad(g, [[a, y1, 0], [a, y1, t], [a, y0, 0], [a, y0, t]], [-1, 0, 0], [[0, 0], [0, 0], [0, 0], [0, 0]]);
    quad(g, [[b, y1, t], [b, y1, 0], [b, y0, t], [b, y0, 0]], [1, 0, 0], [[0, 0], [0, 0], [0, 0], [0, 0]]);
    return mk(g);
  },
};
const DECOTEX = {rug1: 'rug1', hoshirug: 'hoshirug', curtain1: 'curtain1', paint2: 'paint2'};
function decoMaterial(id) {
  const t = new THREE.TextureLoader().load('tex/' + DECOTEX[id] + '.png'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (id === 'curtain1') { t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1); }
  return new THREE.MeshLambertMaterial({map: t, side: THREE.DoubleSide});
}

export function makeFurn(c) {
  // c：scene・renderer・ID（素材の名前 → もちものの番号：wood・stone・eda・shina・kasa・funba・nuno）・itemOf（家具の id → もちものの番号）
  //    get・solid・save()・plants（草のかたち）・hourAt・time()・sfx(名前,大きさ,高さ)・fx
  const {scene} = c;
  const data = {}, geos = {}, decoMat = {}, glbs = {};
  const grain = new THREE.TextureLoader().load('tex/fgrain.png');
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.colorSpace = THREE.NoColorSpace; grain.anisotropy = 4;
  // 色は頂点の色、木目などは、場所から3つの向きの面にはる（はる絵の番号 aK：1 木目・2 石・3 しっくい・4 金属・5 木の皮）
  const mat = new THREE.MeshLambertMaterial({vertexColors: true});
  mat.onBeforeCompile = sh => {
    sh.uniforms.uGrain = {value: grain};
    sh.vertexShader = 'attribute float aK;varying float vK;varying vec3 vP;varying vec3 vN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK;vP=position;vN=normal;');
    sh.fragmentShader = 'uniform sampler2D uGrain;varying float vK;varying vec3 vP;varying vec3 vN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {float k=mod(vK,10.);if(k>.5){vec3 a=abs(vN);float sc=k>1.5&&k<2.5?1.:.5;vec2 uv=a.x>a.y&&a.x>a.z?vP.zy:a.y>a.z?vP.xz:vP.xy;vec4 t=texture2D(uGrain,uv*sc);
       float g=k<1.5||k>4.5?t.r:k<2.5?t.g:k<3.5?t.b:t.a;diffuseColor.rgb*=1.+(g-.5)*${GRAINK.toFixed(2)};}}`);
  };
  matcapify(mat);
  async function load() {
    await Promise.all(Object.keys(FURN).map(async id => {
      if (FURN[id].deco) { geos[id] = DECO[FURN[id].deco](id); geos[id].computeBoundingBox(); data[id] = {h: geos[id].boundingBox.max.y}; decoMat[id] = decoMaterial(id); return; }
      if (FURN[id].glb) {
        const g = (await new GLTFLoader().loadAsync('furn/sr/' + FURN[id].glb + '.glb')).scene, b = new THREE.Box3().setFromObject(g), k = FURN[id].sc;
        g.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);   // 底の真ん中を原点に
        const w = new THREE.Group(); w.add(g); w.scale.setScalar(k);
        w.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const m = o.material; if (m.map) m.map.anisotropy = 4; if ((o.name || m.name || '').includes('glass')) { m.transparent = true; m.opacity = 0.55; m.depthWrite = false; } } });
        glbs[id] = w; data[id] = {h: (b.max.y - b.min.y) * k}; return;
      }
      const d = await (await fetch('furn/' + id + '.json')).json();
      const n = d.c.length, P = new Float32Array(n * 9), C = new Float32Array(n * 9), K = new Float32Array(n * 3), col = new THREE.Color();
      for (let i = 0; i < n * 9; i++) P[i] = d.v[i] / 1000;
      for (let t = 0; t < n; t++) {
        const p = d.p[d.c[t]]; col.setRGB(p[0] / 255, p[1] / 255, p[2] / 255, THREE.SRGBColorSpace);
        for (let v = 0; v < 3; v++) { C.set([col.r, col.g, col.b], t * 9 + v * 3); K[t * 3 + v] = p[3]; }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 1));
      g.computeVertexNormals(); g.computeBoundingBox();
      geos[id] = g; data[id] = {h: g.boundingBox.max.y};
    }));
  }
  const szOf = id => FURN[id].sz || [1, 1];
  const height = id => data[id] ? data[id].h : 1;

  // ---- 置いた家具 ----
  const list = [], at = new Map();       // 置いた物のならび・マス（x,y,z の文字）→ 物
  const key = (x, y, z) => x + ',' + y + ',' + z;
  // 向き r：0 正面が南・1 東・2 北・3 西。2×1 は、r が 0・2 なら東へ、1・3 なら南へのびる
  function cellsOf(id, x, y, z, r) {
    const [w, d] = szOf(id), out = [];
    const W = r % 2 ? d : w, D = r % 2 ? w : d;
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) out.push([x + i, y, z + j]);
    return out;
  }
  function meshOf(id) {
    if (glbs[id]) { const [w, d] = szOf(id), g = new THREE.Group(), q = glbs[id].clone(); q.position.set(w / 2, 0, d / 2); g.add(q); return g; }
    const m = new THREE.Mesh(geos[id], decoMat[id] || mat); m.castShadow = m.receiveShadow = true; return m;
  }
  function add(id, x, y, z, r, box) {
    const o = {id, x, y, z, r, cells: cellsOf(id, x, y, z, r), box: box || (FURN[id].box ? {} : null), g: new THREE.Group()};
    const [w, d] = szOf(id), W = r % 2 ? d : w, D = r % 2 ? w : d;
    const m = meshOf(id); m.position.set(-w / 2, 0, -d / 2); o.g.add(m);
    o.g.position.set(x + W / 2, y, z + D / 2); o.g.rotation.y = r * Math.PI / 2;
    const L = FURN[id].light;
    if (L) { const p = new THREE.PointLight(L.c, L.i, L.d, 2); p.position.set(0, L.y, 0); o.g.add(p); o.light = p; }
    scene.add(o.g);
    list.push(o); for (const q of o.cells) at.set(key(...q), o);
    return o;
  }
  function remove(o) {
    scene.remove(o.g); list.splice(list.indexOf(o), 1); for (const q of o.cells) at.delete(key(...q));
    for (const od of orders.filter(od => od.at === o)) cancel(od);
  }
  const furnAt = (x, y, z) => at.get(key(x, y, z)) || null;
  const blockAt = (x, y, z) => { const o = at.get(key(x, y, z)); return o && !FURN[o.id].flat ? o : null; };   // ぶつかる家具
  // 置けるか：どのマスもあいていて、下がブロック
  const BACK = [[0, -1], [-1, 0], [0, 1], [1, 0]];   // 向き r のうしろ（0 正面が南 → うしろは北）
  function canPut(id, x, y, z, r) {
    if (FURN[id].wall) { const [dx, dz] = BACK[r]; return !furnAt(x, y, z) && !c.solid(c.get(x, y, z)) && c.get(x, y, z) !== c.WATER && c.solid(c.get(x + dx, y, z + dz)); }
    return cellsOf(id, x, y, z, r).every(([a, b, d]) => !c.solid(c.get(a, b, d)) && c.get(a, b, d) !== c.WATER && c.solid(c.get(a, b - 1, d)) && !furnAt(a, b, d));
  }

  // ---- 箱と材料置き場（BOX：わくの数×BOXSTACK。1つのわくに1しゅるい） ----
  const stores = () => list.filter(o => o.box);
  const boxHas = (o, it) => o.box[it] || 0;
  const slotsUsed = o => Object.values(o.box).reduce((a, n) => a + Math.ceil(n / BOXSTACK), 0);
  function room(o, it) {
    const cap = FURN[o.id].box; if (cap === Infinity) return Infinity;
    const part = boxHas(o, it) % BOXSTACK ? BOXSTACK - boxHas(o, it) % BOXSTACK : 0;
    return Math.max(0, cap - slotsUsed(o)) * BOXSTACK + part;
  }
  const stTotal = it => stores().reduce((a, o) => a + boxHas(o, it), 0);
  function boxPut(o, it, n) { const k = Math.min(n, room(o, it)); if (k > 0) o.box[it] = boxHas(o, it) + k; return n - k; }
  function boxTake(o, it, n) { const k = Math.min(n, boxHas(o, it)); if (k > 0) { o.box[it] -= k; if (!o.box[it]) delete o.box[it]; } return k; }
  // しまう：近い箱から。入らなければ材料置き場（いつも入る）
  function stPut(it, n, near) {
    const L = stores().filter(o => o.id !== 'matyard');
    if (near) L.sort((a, b) => Math.hypot(a.x - near.x, a.z - near.z) - Math.hypot(b.x - near.x, b.z - near.z));
    for (const o of L) if ((n = boxPut(o, it, n)) <= 0) break;
    if (n > 0) { const y = yard(); if (y) n = boxPut(y, it, n); }
    c.save();
    return n;
  }
  // とり出す：材料置き場から先に（箱にしまった物は、あとにのこす）
  function stTake(it, n) {
    const L = stores().sort((a, b) => (b.id === 'matyard') - (a.id === 'matyard'));
    let got = 0; for (const o of L) { got += boxTake(o, it, n - got); if (got >= n) break; }
    c.save(); return got;
  }
  const yard = () => list.find(o => o.id === 'matyard');
  // たき火・たいまつのあかり：ゆらゆら
  function flicker(t) { for (const o of list) if (o.light) { const L = FURN[o.id].light; o.light.intensity = L.i * (1 + 0.1 * Math.sin(t * 9 + o.x * 3.1) + 0.06 * Math.sin(t * 23 + o.z * 5.3)); } }
  // いちばん近い、しまえる所（せいれいが運ぶ先）。入らない箱はのぞく
  function storeNear(p, it) {
    let best = null, bd = 1e9;
    for (const o of stores()) { if (room(o, it) <= 0) continue; const d = Math.hypot(o.x + 0.5 - p.x, o.z + 0.5 - p.z) + (o.id === 'matyard' ? 6 : 0); if (d < bd) { bd = d; best = o; } }
    return best;
  }

  // ---- せいれいへの依頼：作業台（家具）・はたおり機（布）。素材は、たのんだときに、もちもの → しまった所からとる ----
  const orders = [];                     // {k（家具の id か 'nuno'）, at（作業台・はたおり機）, use（とった素材）, done（時計の分）, who}
  function cancel(od) {
    orders.splice(orders.indexOf(od), 1);
    for (const it in od.use) { const left = c.give(it, od.use[it]); if (left) stPut(it, left, od.at); }
    if (od.who) od.who.order = null;
    c.save();
  }
  const ordersAt = o => orders.filter(od => od.at === o);
  // まだ手のついていない依頼（その子が作れる物）
  function orderFor(s) {
    const L = orders.filter(od => !od.who && list.includes(od.at));
    return L.find(od => od.k !== 'nuno' || s.el === LOOM.el || !c.hasEl(LOOM.el)) || null;
  }
  const needMin = od => od.k === 'nuno' ? LOOM.min : FURN[od.k].min;

  // ---- セーブ ----
  function dump() { return {f: list.map(o => [o.id, o.x, o.y, o.z, o.r, o.box]), o: orders.map(od => [od.k, list.indexOf(od.at), od.use, od.done])}; }
  function restore(d) {
    if (!d) return;
    for (const [id, x, y, z, r, box] of d.f || []) if (FURN[id]) add(id, x, y, z, r, box);
    for (const [k, i, use, done] of d.o || []) if (list[i]) orders.push({k, at: list[i], use, done, who: null});
  }

  // ---- アイコン（3Dの形を、ななめ上から描く。ドットにしない） ----
  const iconScene = new THREE.Scene(), iconCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  iconScene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.6));
  const iconSun = new THREE.DirectionalLight(0xfff4e0, 2.2); iconSun.position.set(-1, 2, 1.5); iconScene.add(iconSun);
  const rt = new THREE.WebGLRenderTarget(ICONPX, ICONPX, {samples: 4, colorSpace: THREE.SRGBColorSpace});
  const px = new Uint8Array(ICONPX * ICONPX * 4);
  // obj を、まん中に入るように描いて、72×72 のキャンバスにする
  function iconOf(obj) {
    const box = new THREE.Box3().setFromObject(obj), ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    const R = Math.max(sz.x, sz.y, sz.z) * 0.62;
    iconCam.left = iconCam.bottom = -R; iconCam.right = iconCam.top = R; iconCam.updateProjectionMatrix();
    iconCam.position.copy(ctr).add(new THREE.Vector3(1.2, 1.0, 1.6).normalize().multiplyScalar(20)); iconCam.lookAt(ctr);
    iconScene.add(obj);
    const r = c.renderer, prev = r.getRenderTarget(), pc = r.getClearAlpha();
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(iconScene, iconCam);
    r.readRenderTargetPixels(rt, 0, 0, ICONPX, ICONPX, px);
    r.setRenderTarget(prev); r.setClearAlpha(pc);
    iconScene.remove(obj);
    const cv = document.createElement('canvas'); cv.width = cv.height = ICONPX;
    const im = new ImageData(ICONPX, ICONPX);
    for (let y = 0; y < ICONPX; y++) im.data.set(px.subarray((ICONPX - 1 - y) * ICONPX * 4, (ICONPX - y) * ICONPX * 4), y * ICONPX * 4);   // 上下を直す
    cv.getContext('2d').putImageData(im, 0, 0);
    const out = document.createElement('canvas'); out.width = out.height = 72;
    const g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, 72, 72);
    return out;
  }
  // 素材の物の形（手に持つ・落ちた物・アイコン）
  const EDA = 0x8a6440, NUNO = 0xeeeadb, SEEDC = {clover: 0xd8cf9a, bellf: 0x7a5a9a, salvia: 0xb04040, lily: 0xe8a0b4};   // たねの色
  function itemModel(it) {
    if (FURN[it]) { const g = new THREE.Group(), m = meshOf(it), [w, d] = szOf(it); m.position.set(-w / 2, 0, -d / 2); g.add(m); return g; }
    const g = new THREE.Group();
    if (it === 'eda') {
      const M = new THREE.MeshLambertMaterial({color: EDA});
      const st = (x, y, z, l, r, rx, rz) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, l, 7), M); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); };
      st(0, 0.06, 0, 0.9, 0.035, 0, 1.45); st(0.18, 0.13, 0, 0.32, 0.022, 0, 0.6); st(-0.12, 0.1, 0.04, 0.26, 0.018, 0.4, -0.7);
    } else if (it === 'nuno') {
      const M = new THREE.MeshLambertMaterial({color: NUNO});
      for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.62 - i * 0.03, 0.07, 0.42), M); m.position.y = 0.035 + i * 0.075; m.rotation.y = i * 0.05; g.add(m); }
    } else if (it === 'fukuro') {   // ふしぎなふくろ：ふくらんだ布のふくろ・口をひもでしばる
      const M = new THREE.MeshLambertMaterial({color: 0xd9b27a}), R = new THREE.MeshLambertMaterial({color: 0xc23a3a});
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), M); b.scale.set(1, 0.95, 0.9); b.position.y = 0.28; g.add(b);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.2, 10), M); t.position.y = 0.58; g.add(t);
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), R); r.rotation.x = Math.PI / 2; r.position.y = 0.52; g.add(r);
      for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), M); f.position.set(0.1 * sx, 0.72, 0); f.rotation.z = -0.5 * sx; g.add(f); }
    } else if (it.startsWith('seed_')) {
      const M = new THREE.MeshLambertMaterial({color: SEEDC[it.slice(5)]});
      for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M); m.scale.set(1, 0.7, 1.6); m.position.set(Math.cos(i * 1.26) * 0.14, 0.05, Math.sin(i * 1.26) * 0.14); m.rotation.y = i; g.add(m); }
    } else {
      const k = {shina: 'weed0g', kasa: 'weed0k', funba: 'weedc'}[it], P = c.plants[k];
      if (P) for (const p of P) g.add(new THREE.Mesh(p.geo, p.mat));
    }
    return g;
  }
  return {flicker, load, add, remove, furnAt, blockAt, info: id => FURN[id], canPut, cellsOf, height, list, stores, stTotal, stPut, stTake, storeNear, boxPut, boxTake, boxHas, room, yard,
    orders, ordersAt, orderFor, cancel, needMin, dump, restore, iconOf, itemModel, szOf, FURNTIME, BOXSTACK};
}
