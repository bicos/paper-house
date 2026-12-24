// 두 키트가 함께 쓰는 돋을새김 그림: 판자, 벽돌, 징두리, 창틀, 가랜드, 리본 …
import { R, C, P, Line, sub, rng, smooth, place, leaf, leafPts, ringPts, mirrorX } from './lib.mjs';

/** 세로 판자 → 색깔별 레이어 */
export function planks(x, y, w, h, { width = 16, colors, seed = 1, avoid = [], hgt = 0.6, gap = 0.7 }) {
  const r = rng(seed), by = colors.map(() => []);
  for (let u = x; u < x + w - 1; u += width) {
    const a = Math.max(u + gap / 2, x), b = Math.min(u + width - gap / 2, x + w);
    if (b - a < 1) continue;
    const hit = avoid.filter(([ax, , aw]) => ax < b && ax + aw > a).map((q) => R(...q));
    by[Math.floor(r() * colors.length)].push(sub(R(a, y, b - a, h), hit));
  }
  return by.map((s, i) => ({ h: hgt, color: colors[i], s, note: 'Wall boards' }));
}
/** 가로로 엇갈린 마루 */
export function floorboards(x, y, w, h, { width = 14, colors, seed = 1, avoid = [], hgt = 0.6, gap = 0.7 }) {
  const r = rng(seed), by = colors.map(() => []);
  for (let v = y; v < y + h - 1; v += width) {
    let u = x - r() * 60;
    while (u < x + w) {
      const len = 55 + r() * 60;
      const a = Math.max(u + gap / 2, x), b = Math.min(u + len - gap / 2, x + w), t = Math.min(v + width - gap / 2, y + h);
      if (b - a > 2) {
        const hit = avoid.filter(([ax, ay, aw, ah]) => ax < b && ax + aw > a && ay < t && ay + ah > v).map((q) => R(...q));
        by[Math.floor(r() * colors.length)].push(sub(R(a, v + gap / 2, b - a, t - v - gap / 2), hit));
      }
      u += len;
    }
  }
  return by.map((s, i) => ({ h: hgt, color: colors[i], s, note: 'Floor boards' }));
}
/** 벽돌. skip(cx, cy, w, h) 가 참이면 뺌 */
export function bricks(x, y, w, h, { colors, seed = 2, bw = 15, bh = 6, gap = 1, hgt = 1, skip }) {
  const r = rng(seed), by = colors.map(() => []);
  for (let v = y, row = 0; v < y + h - 1; v += bh, row++) {
    for (let u = x - (row % 2 ? bw / 2 : 0); u < x + w; u += bw) {
      const a = Math.max(u + gap / 2, x), b = Math.min(u + bw - gap / 2, x + w), t = Math.min(v + bh - gap / 2, y + h);
      if (b - a < 1.5 || skip?.(a, v + gap / 2, b - a, t - v - gap / 2)) continue;
      by[Math.floor(r() * colors.length)].push(R(a, v + gap / 2, b - a, t - v - gap / 2, { c: 0.6 }));
    }
  }
  return by.map((s, i) => ({ h: hgt, color: colors[i], s, note: 'Raised bricks' }));
}
/** 징두리 판벽: 바탕 + 틀 + 볼록 패널 */
export function wainscot(x, y, w, h, { base, frame, panel, cap, unit = 42, avoid = [] }) {
  const runs = [];
  let u = x;
  for (const [ax, , aw] of avoid.slice().sort((p, q) => p[0] - q[0])) { if (ax > u) runs.push([u, ax - u]); u = Math.max(u, ax + aw); }
  if (u < x + w) runs.push([u, x + w - u]);
  const B = [], F = [], N = [], K = [];
  for (const [rx, rw] of runs) {
    const m = Math.max(1, Math.round(rw / unit)), pw = rw / m;
    B.push(R(rx, y, rw, h));
    const holes = [];
    for (let i = 0; i < m; i++) {
      const px = rx + i * pw + 5, ww = pw - 10;
      holes.push(R(px, y + 11, ww, h - 21));
      N.push(R(px + 2.2, y + 13.2, ww - 4.4, h - 25.4, { c: 1.5 }));
    }
    F.push(sub(R(rx, y, rw, h), holes));
    K.push(R(rx, y + h - 3, rw, 4));
  }
  return [
    { h: 0.4, color: base, s: B, note: 'Panelling: backing' },
    { h: 1.1, color: frame, s: F, note: 'Panelling: rails and stiles' },
    { h: 1.2, color: panel, s: N, soft: 0.5, note: 'Panelling: raised fields' },
    { h: 2.4, color: cap, s: K, note: 'Chair rail' },
  ];
}
/** 창: 유리 구멍들 + 창틀 레이어 */
export function windowSet(x, y, w, h, cols, rows, bar, { frame, dark, light }) {
  const pw = (w - bar * (cols - 1)) / cols, ph = (h - bar * (rows - 1)) / rows, holes = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) holes.push(R(x + i * (pw + bar), y + j * (ph + bar), pw, ph));
  return {
    holes, zone: [x - 7, y - 9, w + 14, h + 17],
    layers: [
      { h: 1.2, color: light, s: [sub(R(x - 1.5, y - 1.5, w + 3, h + 3), holes)], note: 'Window bars' },
      { h: 1.9, color: frame, s: [sub(R(x - 7, y - 7, w + 14, h + 14), R(x - 0.8, y - 0.8, w + 1.6, h + 1.6))], soft: 0.5, note: 'Window casing' },
      { h: 3.6, color: dark, s: [R(x - 10, y - 9, w + 20, 5, { c: 1 }), R(x - 9, y + h + 5, w + 18, 4, { c: 1 })], note: 'Sill and head' },
    ],
  };
}
/** 늘어진 가랜드: 잎 두 겹 + 열매 */
export function garland(x0, x1, y, sag, { seed = 1, step = 3, greens, berry, gold, size = 7.5, bows = [] }) {
  const r = rng(seed), at = (k) => [x0 + (x1 - x0) * k, y - Math.sin(k * Math.PI) * sag];
  const N = Math.round((x1 - x0) / step), A = [], B = [], beads = [[], []];
  for (let i = 0; i <= N; i++) {
    const [px, py] = at(i / N), [qx, qy] = at(Math.min(1, i / N + 0.01)), dir = i === N ? 0 : (Math.atan2(qy - py, qx - px) * 180) / Math.PI;
    const side = i % 2 ? 1 : -1;
    A.push(leaf(px, py, size * (0.85 + r() * 0.35), size * 0.42, dir + side * (48 + r() * 30), 3));
    B.push(leaf(px + 1, py, size * (0.7 + r() * 0.3), size * 0.36, dir - side * (30 + r() * 40), 3));
    if (i % 4 === 2) beads[(i >> 2) % 2].push([px + (r() - 0.5) * 2, py - 1.5 + (r() - 0.5) * 2, 1.7]);
  }
  const line = Array.from({ length: 13 }, (_, i) => at(i / 12));
  const b = bows.map((k) => bow(...at(k), 1, berry));
  return {
    layers: [
      { h: 1.3, color: greens[1], s: [Line(line, 4.2)], note: 'Garland stem' },
      { h: 2, color: greens[0], s: A, note: 'Garland leaves' },
      { h: 2.6, color: greens[2], s: B, note: 'Garland leaves, upper' },
      ...b.flat(),
    ],
    domes: [{ color: berry, z: 2, h: 1.7, at: beads[0] }, { color: gold, z: 2, h: 1.7, at: beads[1], glow: true }],
  };
}
export const bowPts = () => {
  const right = smooth([[0, 0.4], [3, 3.2], [6.6, 3.6], [7.6, 0.6], [6, -2.4], [2.6, -1.4]], { k: 3 });
  return { right, left: mirrorX(right, 0), tr: [[0.2, 0], [4.6, -8.6], [2.6, -8], [1.6, -9.6], [-1.2, -0.6]], tl: [[-0.2, 0], [-4.6, -8.6], [-2.6, -8], [-1.6, -9.6], [1.2, -0.6]] };
};
/** 납작한 리본 매듭 레이어 */
export function bow(x, y, s, color, dark = '#8c2620') {
  const b = bowPts();
  return [
    { h: 3, color: dark, s: [P(place(b.tr, x, y, 0, s)), P(place(b.tl, x, y, 0, s))], note: 'Ribbon tails' },
    { h: 3.8, color, s: [P(place(b.right, x, y, 0, s)), P(place(b.left, x, y, 0, s))], soft: 0.6, note: 'Ribbon loops' },
    { h: 4.6, color: dark, s: [C(x, y, 1.8 * s)], soft: 0.5, note: 'Ribbon knot' },
  ];
}
/** 눈 결정 */
export function flake(x, y, r, w = 1.2) {
  const out = [];
  for (let i = 0; i < 3; i++) out.push(Line(place([[-r, 0], [r, 0]], x, y, i * 60), w));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) out.push(Line(place([[r * 0.5, 0], [r * 0.78, s * r * 0.26]], x, y, i * 60), w * 0.85));
  return out;
}
export const scallop = (cx, cy, rx, ry, m, d = 0.05) => P(ringPts(cx, cy, rx, ry, m * 6, (a) => 1 - d + d * Math.abs(Math.sin((m * a) / 2)) * 1.6));
/** 넝쿨: 줄기 + 잎 두 겹 + 꽃 */
export function vine(pts, { seed = 1, size = 8, step = 1, greens, stem, flower, every = 5 }) {
  const r = rng(seed), line = smooth(pts, { closed: false, k: 4 }), A = [], B = [], fl = [];
  line.forEach(([px, py], i) => {
    if (i % step) return;
    const [qx, qy] = line[Math.min(line.length - 1, i + 1)], dir = (Math.atan2(qy - py, qx - px) * 180) / Math.PI, side = (i / step) % 2 ? 1 : -1;
    A.push(P(place(ivyPts(), px, py, dir + side * (60 + r() * 30), size * (0.75 + r() * 0.45))));
    if (r() < 0.6) B.push(P(place(ivyPts(), px, py, dir - side * (40 + r() * 50), size * (0.55 + r() * 0.35))));
    if (flower && i % every === 2) fl.push([px + (r() - 0.5) * 4, py + (r() - 0.5) * 4]);
  });
  return {
    layers: [
      { h: 1.1, color: stem, s: [Line(line, 1.4)], note: 'Vine stem', clip: 1 },
      { h: 1.7, color: greens[0], s: A, note: 'Ivy leaves', clip: 1 },
      { h: 2.3, color: greens[1], s: B, note: 'Ivy leaves, upper', clip: 1 },
      ...(fl.length ? [{ h: 3, color: flower, s: fl.map(([x, y]) => P(ringPts(x, y, size * 0.36, size * 0.36, 15, (a) => 0.72 + 0.28 * Math.abs(Math.cos(2.5 * a))))), note: 'Small flowers', clip: 1 }] : []),
    ],
    domes: fl.length ? [{ color: '#f2c84b', z: 2.8, h: 0.8, at: fl.map(([x, y]) => [x, y, 0.9]) }] : [],
  };
}
export const ivyPts = () => [[0, 0], [0.12, -0.3], [0.42, -0.5], [0.5, -0.2], [1, 0], [0.5, 0.2], [0.42, 0.5], [0.12, 0.3]];
export { leafPts };
