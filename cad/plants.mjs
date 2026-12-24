// 화분과 식물: 두 키트가 함께 쓰는 납작한 조각들
import fs from 'node:fs';
import { piece, R, C, P, Line, sum, sub, and, rng, smooth, place, leaf, leafPts, ringPts } from './lib.mjs';

const glyphs = JSON.parse(fs.readFileSync(new URL('./glyphs.json', import.meta.url)));
/** 한글 돋을새김 글자 (가운데 맞춤) */
export function hangul(text, size, cx, y, gap = 0) {
  const w = [...text].reduce((a, ch) => a + (ch === ' ' ? 0.3 : glyphs[ch].w) * size + gap, -gap), out = [];
  let x = cx - w / 2;
  for (const ch of text) {
    if (ch !== ' ') {
      const g = glyphs[ch], to = (pts) => P(pts.map(([u, v]) => [x + u * size, y + v * size]));
      out.push(sub(sum(g.on.map(to)), g.off.map(to)));
    }
    x += (ch === ' ' ? 0.3 : glyphs[ch].w) * size + gap;
  }
  return out;
}
/** 자리(x,y,z)를 ry만큼 돌려 놓는 도우미 */
export const spot = (x, y, z, ry = 0) => (px, py, pz, rot = [0, 0, 0], r2 = 0) => {
  const a = (ry * Math.PI) / 180;
  return { pos: [x + px * Math.cos(a) + pz * Math.sin(a), y + py, z - px * Math.sin(a) + pz * Math.cos(a)], rot, ry: ry + r2 };
};
/** 위가 벌어진 네모 화분: 앞뒤 + 옆 + 흙 */
export function pot(id, top, bot, h, { t = 2, col, rim, deco, soil = '#5a3d2b' }) {
  const th = Math.atan((top - bot) / 2 / h), L = h / Math.cos(th), tc = t / Math.cos(th), deg = (th * 180) / Math.PI, band = Math.max(2.4, h * 0.2);
  const make = (name, cut) => {
    const b = bot - cut, a = top - cut, m = a / 2;
    const body = P([[m - b / 2, 0], [m + b / 2, 0], [a, L], [0, L]]);
    return piece({ id: `${id}-${name}`, name: `${id} pot ${name}`, t, rim: 0.3, center: [m, L / 2], paint: col, edge: rim, body,
      layers: [{ h: 0.9, color: rim, s: [and(body, R(0, L - band, a, band))], soft: 0.3, note: 'Pot rim' }, ...(deco ? deco(m, L - band, b) : [])] });
  };
  const front = make('front', 0), side = make('side', 2 * tc + 0.05), si = top - 2 * tc - 1.2, r = rng(top);
  const earth = piece({ id: `${id}-soil`, name: `${id} soil`, t: 1.5, rim: 0, center: [si / 2, si / 2], paint: soil, edge: soil, body: R(0, 0, si, si), layers: [{ h: 0.6, color: '#7b5840', s: Array.from({ length: 7 }, () => C(2 + r() * (si - 4), 2 + r() * (si - 4), 0.5 + r() * 0.5)) }] });
  return (x, y, z, ry = 0) => {
    const at = spot(x, y, z, ry), d = (top + bot) / 4 - tc / 2;
    const w = (a, p) => { const k = (a * Math.PI) / 180; return { piece: p, ...at(Math.sin(k) * d, h / 2, Math.cos(k) * d, [deg, 0, 0], a) }; };
    return [w(0, front), w(180, front), w(90, side), w(270, side), { piece: earth, ...at(0, h - band * 0.8, 0, [-90, 0, 0]) }];
  };
}
/** 밑동에서 부채처럼 퍼진 잎 덤불 */
export function bush(id, { seed = 1, n = 11, len = 20, wid = 6, spread = 80, greens, base = 3, flower, t = 2, eye = '#f2c84b', fr = 2.4 }) {
  const r = rng(seed), body = [C(0, 0.5, base)], A = [], fl = [];
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, a = 90 - u * spread + (r() - 0.5) * 9, l = len * (1 - 0.3 * Math.abs(u) + (r() - 0.5) * 0.25);
    body.push(leaf(0, 0, l, wid, a, 5));
    A.push([leaf(...place([[l * 0.18, 0]], 0, 0, a)[0], l * 0.72, wid * 0.5, a, 4), i % 2]);
    if (flower && i % 2 === 0) { const p = place([[l * 0.9, 0]], 0, 0, a)[0]; fl.push(p); body.push(C(...p, fr * 0.95)); }
  }
  const petals = ([x, y]) => P(ringPts(x, y, fr, fr, 20, (a) => 0.74 + 0.26 * Math.abs(Math.cos(2.5 * a))));
  return piece({ id, name: `${id} leaves`, t, both: true, rim: 0.3, rimColor: greens[0], edge: greens[0], center: [0, 0], paint: greens[1], body,
    layers: [{ h: 0.6, color: greens[2], s: A.filter((q) => q[1]).map((q) => q[0]) }, { h: 0.7, color: greens[3] ?? greens[2], s: A.filter((q) => !q[1]).map((q) => q[0]) },
      ...(flower ? [{ h: 1.3, color: flower, s: fl.map(petals) }, { h: 1.8, color: eye, s: fl.map(([x, y]) => C(x, y, fr * 0.32)) }] : [])] });
}
/** 갈라진 몬스테라 잎 + 줄기 */
export function splitLeaf(id, { stem, len, wid, greens, t = 2 }) {
  const half = (k = 1) => smooth([[0, -0.02], [0.16, -0.12], [0.36, 0.0], [0.5, 0.26], [0.42, 0.58], [0.22, 0.86], [0, 1]].map(([x, y]) => [x * k, y]), { closed: false, k: 4 });
  const pts = [...half(), ...half().slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * wid, stem + y * len]);
  const cuts = [], veins = [];
  for (const s of [-1, 1]) [[0.2, 0.05, 0.6, 0.06], [0.4, 0.28, 0.6, 0.32], [0.6, 0.5, 0.56, 0.6]].forEach(([v, , , ve], i) => {
    const y0 = stem + (v + 0.02) * len;
    cuts.push(P([[s * wid * 0.17, y0 - 0.2], [s * wid * 0.62, y0 + len * 0.13 - len * 0.045], [s * wid * 0.62, y0 + len * 0.13 + len * 0.03], [s * wid * 0.18, y0 + len * 0.028]]));
    veins.push(Line([[0, stem + (v - 0.1) * len], [s * wid * (0.33 - i * 0.05), stem + (v + 0.02) * len]], 0.9)); void ve;
  });
  const holes = [-1, 1].flatMap((s) => [0.3, 0.52].map((v) => `ellipse(${(wid * 0.055).toFixed(2)}, ${(len * 0.09).toFixed(2)}, center: [${(s * wid * 0.09).toFixed(2)}, ${(stem + v * len).toFixed(2)}])`));
  void holes;
  return piece({ id, name: `${id}`, t, both: true, rim: 0.4, rimColor: greens[0], edge: greens[0], center: [0, 0], paint: greens[1],
    body: sum(sub(P(pts), cuts), Line([[0, 0], [0, stem + len * 0.3]], 2.6)),
    layers: [{ h: 0.6, color: greens[2], s: [Line([[0, stem - 2], [0, stem + len * 0.93]], 1.3), ...veins], clip: 0.4, note: 'Leaf veins' }] });
}
export { leafPts };
