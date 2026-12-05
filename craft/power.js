// はこにわクラフトの「パワー」：おたきあげ（素材を神殿にささげる）でふえ、設計図をおぼえる・道具をよくする・せいれいをむかえるのに使う。
// 数字は、はこにわぐらしの実数（js/data.js の pc・js/village.js の MATTRADE）。道具・せいれいの数は、このゲームで置いた数字（持ち主がえらんだ形）。

// おたきあげ：素材をパワー1にかえるのに要る数（もとの MATTRADE。ない物は5。のこりは、ためておく）
export const OTAKI = {wood: 3, stone: 3, eda: 3, shina: 5, kasa: 5, funba: 5, nuno: 5};
// おぼえるパワー（もとの pc）。この表にない物は、はじめから作れる（もとのゲームで村レベルがいらない物）
export const LEARN = {
  stool: 1, chair: 3, torch: 1, pouf: 1, achair: 5, ltable: 5, tub: 3, cooktable: 3, sink: 7, monstera: 4, shelf1: 9, wshelf: 9, signpost: 1,
  noren: 7, parasol: 7, slide: 9, sandbox: 9, seesaw: 11, dtable: 14, jar: 3, swing: 9, campfire: 7, rug1: 3, curtain1: 5, paint2: 5,
  tsubo: 1, tokkuri: 1, bin: 2, rosoku: 1, ryouribon: 2,
  spike: 1, watch: 20, woodpath: 4, hwall: 6, logwall: 9, plasterwall: 11, gate: 4, door: 5, window: 3, ladder_wood: 8, stairs_wood: 25, slope_earth: 20, bridge: 2, bedge: 2,
};
// コワイノのレシピ（夜のPRで手に入るようにする。それまでは作れない）
export const KWR = new Set(['yorubed', 'hoshirug', 'yozorawall', 'yozoradoor']);
// 道具・強化：[えらぶ数字, パワー] を3段。0段めは、はじめの数字
export const GEAR = {
  dig: {n: 'ほる速さ', base: 1, steps: [[1.25, 50], [1.5, 100], [2, 200]], fmt: v => v + '倍'},
  bag: {n: 'もちもの', base: 36, steps: [[45, 50], [54, 100], [63, 200]], fmt: v => v + 'マス'},
  light: {n: 'まもりの光', base: 10, steps: [[14, 50], [18, 100], [22, 200]], fmt: v => 'いりょく ' + v},
  walk: {n: '歩く速さ', base: 1, steps: [[1.15, 50], [1.3, 100], [1.5, 200]], fmt: v => v + '倍'},
};
// せいれいをむかえるパワー（2人めから）。はじめは木のせいれいフタバ1人。むかえる順は、土・火・水・風（お話の順。もとのゲームと同じ）
export const WELCOME = [30, 60, 90, 120];
export const FIRST = ['wood', 'earth', 'fire', 'water', 'wind'];
export const gearAt = (k, lv) => lv ? GEAR[k].steps[lv - 1][0] : GEAR[k].base;
