// KIT-03 · 작은 식물원 (단위 mm, 온실 안쪽 바닥 윗면 y = 4)
import { T, piece, R, C, P, Path, Line, sum, sub, and, rng, smooth, place, leaf, ringPts } from './lib.mjs';
import { scallop, vine } from './art.mjs';
import { hangul, spot, pot, bush, splitLeaf } from './plants.mjs';

const K = {
  frame: '#f6eedd', frameSh: '#e2d4b8', plate: '#d9c9a8', sage: '#a3bd97', sageDk: '#6f9069', sageLt: '#bdd0b0',
  terra: '#cf7a52', terraDk: '#a9583a', terraLt: '#e09a72', wood: '#a9774a', woodDk: '#75502f', woodLt: '#cda06c',
  pink: '#efa9a6', rose: '#d96c7d', butter: '#f3cd66', lilac: '#b7a2dc', white: '#fdf8ec', blue: '#7fb0b8', blueDk: '#578a93', stone: '#c3bcb0', moss: '#7da05a',
};
const G = ['#2f5f38', '#3f7a45', '#5f9d57', '#84b869']; // 가장자리, 바탕, 잎, 밝은 잎
const IVY = { greens: [G[1], G[3]], stem: '#6b5a35' };
const W = 310, D = 230, H = 160, HR = 250, LW = D - T;
const BACK = -D / 2 + T, LEFT = -W / 2 + T;
const backTabs = [38, 143, 248], sideTabs = [30, 172], fingers = [22, 112];

// ── 타일 바닥 ───────────────────────────────────────────────
const floor = (() => {
  const r = rng(5), S = 20, by = [[], [], [], []], motif = [], moss = [];
  const nx = Math.floor((W - T) / S), nz = Math.floor((D - T) / S);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = T + 1.5 + i * S, y = 1.5 + j * S, edge = i === 0 || j === 0 || i === nx - 1 || j === nz - 1;
    const k = edge ? 3 : Math.floor(r() * 3);
    by[k].push(R(x + 0.5, y + 0.5, S - 1, S - 1, { c: 1 }));
    if (edge && (i + j) % 2 === 0) motif.push(P(ringPts(x + S / 2, y + S / 2, 6.4, 6.4, 16, (a) => 0.62 + 0.38 * Math.abs(Math.cos(2 * a)))));
    if (!edge && r() < 0.24) for (let m = 0; m < 3; m++) moss.push(leaf(x, y + (r() - 0.5) * 10, 3 + r() * 2.5, 1.8, r() * 360, 3));
  }
  const cols = [K.terra, K.terraLt, '#c56d48', '#efe3c9'];
  return piece({
    id: 'floor', name: 'Tiled floor', center: [W / 2, D / 2], paint: '#c9b38f',
    body: sub(R(0, 0, W, D), backTabs.map((x) => R(x - 0.15, D - T, 24.3, 10)), sideTabs.map((y) => R(-5, y - 0.15, 5 + T, 24.3))),
    layers: [...by.map((s, i) => ({ h: 0.8, color: cols[i], s, note: 'Tiles' })), { h: 1.1, color: K.sageDk, s: motif, note: 'Tile pattern' }, { h: 1.4, color: K.moss, s: moss, note: 'Moss in the joints' }],
  });
})();

// ── 유리벽 ──────────────────────────────────────────────────
const archWin = (x, y, w, h) => Path([x, y], [['L', x + w, y], ['L', x + w, y + h - w / 2], ['A', x, y + h - w / 2, x + w / 2, y + h]]);
function windows(x0, x1, cols, y0, y1, bar) { // 아래칸 + 아치 윗칸, 가는 살 하나
  const pw = (x1 - x0 - bar * (cols - 1)) / cols, mid = y0 + (y1 - y0) * 0.42, holes = [], trim = [], bars = [];
  for (let i = 0; i < cols; i++) {
    const x = x0 + i * (pw + bar), lo = R(x, y0, pw, mid - y0 - 2), hi = archWin(x, mid + 2, pw, y1 - mid - 2), b = R(x + pw / 2 - 1, y0 - 1, 2, y1 - y0 + 2);
    holes.push(sub(lo, b), sub(hi, b));
    trim.push(sub(archWin(x - 2.2, y0 - 2.2, pw + 4.4, y1 - y0 + 4.4), archWin(x, y0, pw, y1 - y0)));
    bars.push(R(x - 0.5, mid - 1.6, pw + 1, 3.2));
  }
  return { holes, trim, bars };
}
const knee = (w, h, holesAt = 12) => [
  { h: 0.5, color: K.sageDk, s: [R(0, 0, w, h)], note: 'Low wall: backing' },
  { h: 1, color: K.sage, s: Array.from({ length: Math.floor(w / holesAt) }, (_, i) => R(i * (w / Math.floor(w / holesAt)) + 0.4, 4, w / Math.floor(w / holesAt) - 0.8, h - 4)), note: 'Low wall: boards' },
  { h: 1.6, color: K.sageDk, s: [R(0, 0, w, 5)], note: 'Skirting' },
  { h: 2.6, color: K.frame, s: [R(0, h - 1, w, 4.5)], note: 'Window sill' },
];
const ROSE = { x: W / 2, y: H + 36, r: 27 };
const wb = windows(14, W - 14, 5, 47, 150, 8);
const roseBars = [0, 45, 90, 135].map((a) => Line(place([[-ROSE.r - 1, 0], [ROSE.r + 1, 0]], ROSE.x, ROSE.y, a), 2.2));
const vb1 = vine([[8, 40], [16, 70], [8, 100], [20, 132], [40, 158], [70, 176], [96, 192]], { seed: 3, size: 8.5, ...IVY, flower: K.pink });
const vb2 = vine([[W - 6, 36], [W - 12, 72], [W - 6, 110], [W - 22, 146], [W - 52, 172], [W - 78, 186]], { seed: 7, size: 8.5, ...IVY, flower: K.white });
const rake = (s) => { const n = 9, out = []; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = W / 2 + s * (W / 2) * (1 - k), y = H + (HR - H) * k; out.push(C(x - s * 2.6, y - 5.4, 4.6)); } return out; };
const gable = P([[0, 0], [W, 0], [W, H], [W / 2, HR], [0, H]]);
const wallBack = piece({
  id: 'wall-back', name: 'Gable wall', center: [W / 2, HR / 2], paint: K.frame,
  body: sub(sum(gable, backTabs.map((x) => R(x, -T, 24, T + 1))), fingers.map((y) => R(-5, y - 0.15, 5 + T, 24.3))),
  holes: [...wb.holes, sub(C(ROSE.x, ROSE.y, ROSE.r), roseBars, C(ROSE.x, ROSE.y, 6))],
  layers: [
    ...knee(W, 40),
    { h: 1.3, color: K.frameSh, s: wb.trim, note: 'Arch trim' }, { h: 1.8, color: K.frame, s: wb.bars, note: 'Transoms' },
    { h: 1.4, color: K.sage, s: [sub(C(ROSE.x, ROSE.y, ROSE.r + 4), C(ROSE.x, ROSE.y, ROSE.r))], note: 'Rose window ring' }, { h: 1.2, color: K.frameSh, s: [R(10, 157, W - 20, 3)] },
    { h: 2, color: K.butter, s: [sub(C(ROSE.x, ROSE.y, 5.4), C(ROSE.x, ROSE.y, 2.6))] },
    { h: 1.2, color: K.sageLt, s: [...rake(1), ...rake(-1)], clip: 0.3, note: 'Scalloped barge board' },
    { h: 2, color: K.sageDk, s: [Line([[-2, H - 2.5], [W / 2, HR - 2.9], [W + 2, H - 2.5]], 5)], clip: true, note: 'Barge board' },
    ...vb1.layers, ...vb2.layers,
  ],
  domes: [...vb1.domes, ...vb2.domes],
});
const wl = windows(12, LW - 12, 4, 47, 146, 8);
const vl1 = vine([[LW - 5, 38], [LW - 12, 70], [LW - 5, 100], [LW - 20, 132], [LW - 52, 151], [LW - 86, 148]], { seed: 17, size: 8, ...IVY, flower: K.butter });
const vl2 = vine([[5, 40], [12, 66], [5, 92], [10, 118]], { seed: 19, size: 7.5, ...IVY });
const wallLeft = piece({
  id: 'wall-left', name: 'Side wall', center: [LW / 2, H / 2], paint: K.frame,
  body: sum(R(0, 0, LW, H), sideTabs.map((x) => R(x, -T, 24, T + 1)), fingers.map((y) => R(LW - 1, y, T + 1, 24))),
  holes: wl.holes,
  layers: [...knee(LW, 40), { h: 1.3, color: K.frameSh, s: wl.trim, note: 'Arch trim' }, { h: 1.8, color: K.frame, s: wl.bars, note: 'Transoms' }, { h: 2, color: K.sageDk, s: [R(0, H - 5, LW, 5)], note: 'Wall plate' }, ...vl1.layers, ...vl2.layers],
  domes: vl1.domes,
});

// ── 유리 지붕 ───────────────────────────────────────────────
const SLOPE = Math.hypot(W / 2, HR - H), RW = D + 8, RH = SLOPE + 6, PHI = (Math.atan2(W / 2, HR - H) * 180) / Math.PI;
const rn = [-(HR - H) / SLOPE, W / 2 / SLOPE];
const roof = (() => {
  const cols = 5, rows = 3, m = 9, bar = 6, pw = (RW - m * 2 - bar * (cols - 1)) / cols, ph = (RH - m * 2 - bar * (rows - 1)) / rows, holes = [], mull = [];
  for (let i = 0; i < cols; i++) { for (let j = 0; j < rows; j++) holes.push(R(m + i * (pw + bar), m + j * (ph + bar), pw, ph, { c: 1.5 })); if (i) mull.push(R(m + i * (pw + bar) - bar / 2 - 1.4, 3, 2.8, RH - 6)); }
  const v = vine([[4, 8], [14, 34], [6, 62], [22, 90], [46, 106]], { seed: 23, size: 8, ...IVY, flower: K.pink });
  const lace = Array.from({ length: 17 }, (_, i) => C(7 + i * ((RW - 14) / 16), 1.5, 5.6));
  return piece({
    id: 'roof', name: 'Glass roof', both: false, center: [RW / 2, RH / 2], paint: K.frame, body: sum(R(0, 0, RW, RH), lace), holes,
    layers: [{ h: 1.2, color: K.frameSh, s: mull, note: 'Glazing bars' }, { h: 1.8, color: K.sage, s: [R(0, RH - 7, RW, 7)], note: 'Ridge' }, { h: 1.4, color: K.sage, s: [R(0, 0, RW, 5)], note: 'Eaves' }, ...v.layers], domes: v.domes,
  });
})();

// ── 징검돌 ──────────────────────────────────────────────────
const stone = (i) => {
  const r = rng(70 + i), a = r() * 6, b = r() * 6, w = 17, h = 13.5, shape = (k) => P(ringPts(18, 15, w * k, h * k, 36, (q) => 1 - 0.07 * Math.sin(2 * q + a) - 0.05 * Math.sin(3 * q + b)));
  return piece({ id: `stone-${i + 1}`, name: `Stepping stone ${i + 1}`, t: 3, rim: 0.9, rimColor: '#9d958a', edge: '#9d958a', center: [18, 15], paint: '#b3aba0', body: shape(1),
    layers: [{ h: 0.8, color: K.stone, s: [shape(0.8)], soft: 0.5 }, { h: 1.2, color: '#d6d0c5', s: Array.from({ length: 5 }, () => C(18 + (r() - 0.5) * 18, 15 + (r() - 0.5) * 13, 0.8 + r())) }, { h: 1.3, color: K.moss, s: Array.from({ length: 7 }, () => { const q = a + r() * 1.6; return leaf(18 + Math.cos(q) * w * 0.82, 15 + Math.sin(q) * h * 0.82, 4 + r() * 2, 2.6, r() * 360, 3); }), clip: 0.2 }] });
};
const stones = [0, 1, 2, 3].map(stone);

// ── 작업대: 옆판 2, 상판, 선반, 공구 걸이판 ─────────────────
const BH = 60;
const benchSide = piece({
  id: 'work-side', name: 'Potting bench side', both: true, center: [24, BH / 2], paint: K.sage,
  body: sub(R(0, 0, 48, BH), Path([8, -1], [['L', 40, -1], ['L', 40, 9], ['A', 8, 9, 24, 17]])), holes: [Path([9, 27], [['L', 39, 27], ['L', 39, 42], ['A', 9, 42, 24, 53]])],
  layers: [{ h: 0.8, color: K.sageLt, s: [Line([[3.6, 3], [3.6, BH - 3]], 1.4), Line([[44.4, 3], [44.4, BH - 3]], 1.4), Line([[3, 22], [45, 22]], 1.4)] }],
});
const benchTop = piece({
  id: 'work-top', name: 'Potting bench top', center: [57, 26], paint: K.woodDk, rim: 0.8, body: R(0, 0, 114, 52, { c: [5, 5, 0.5, 0.5] }),
  layers: [{ h: 0.8, color: K.woodLt, s: [0, 2, 4].map((i) => R(1.5, 1.5 + i * 9.9, 111, 9.3, { c: i ? 0.5 : 3 })) }, { h: 0.8, color: '#c0935f', s: [1, 3].map((i) => R(1.5, 1.5 + i * 9.9, 111, 9.3)) }, { h: 1.2, color: '#6f4c35', s: [P(ringPts(88, 13, 9, 5, 18, (a) => 0.85 + 0.15 * Math.sin(5 * a)))], note: 'Spilled soil' }],
});
const benchShelf = piece({ id: 'work-shelf', name: 'Potting bench shelf', center: [49, 20], paint: K.woodDk, body: R(0, 0, 98, 40), layers: [{ h: 0.6, color: K.wood, s: [0, 1, 2, 3].map((i) => R(0.8, 0.8 + i * 9.8, 96.4, 9)) }] });
const toolBoard = piece({
  id: 'work-board', name: 'Tool board', center: [57, 0], paint: K.sage,
  body: sum(R(0, 0, 114, 22), Path([0, 21], [['L', 114, 21], ['L', 114, 26], ['A', 80, 30, 98, 31], ['A', 34, 30, 57, 40], ['A', 0, 26, 16, 31]])),
  layers: [{ h: 0.7, color: K.sageLt, s: [R(4, 3, 106, 20, { c: 2 })] },
    { h: 1.8, color: K.woodLt, s: [Line([[24, 23], [24, 15]], 2.6), Line([[42, 23], [42, 15]], 2.6), Line([[86, 23], [86, 14]], 2.4)], note: 'Tool handles' },
    { h: 1.5, color: '#8b9aa0', s: [P(smooth([[21.4, 15], [26.6, 15], [26.4, 8], [24, 4.4], [21.6, 8]], { k: 3 })), Line([[42, 15], [42, 11.6]], 1.4), Line([[38.6, 5], [38.6, 11], [45.4, 11], [45.4, 5]], 1.3), Line([[42, 11], [42, 5]], 1.3), P([[80, 14.6], [92, 14.6], [92, 12], [80, 12]]), ...[0, 1, 2, 3].map((i) => R(80.4 + i * 3.4, 6.6, 1.3, 6))], note: 'Trowel, fork and rake' },
    { h: 1.9, color: K.butter, s: [R(56, 7, 14, 11, { c: 1 })], note: 'Seed packet' }, { h: 2.4, color: K.rose, s: [P(ringPts(63, 13.4, 3, 3, 20, (a) => 0.7 + 0.3 * Math.abs(Math.cos(2.5 * a))))] }, { h: 2.4, color: G[2], s: [Line([[63, 10.4], [63, 8]], 0.9)] }],
});

// ── 작은 화분 셋 ────────────────────────────────────────────
const stripe = (color) => (m, y, b) => [{ h: 0.7, color, s: [R(m - b / 2 + 1, y * 0.36, b - 2, 1.6), R(m - b / 2 + 1, y * 0.6, b - 2, 1.6)] }];
const potA = pot('pot-a', 21, 15, 17, { col: K.terra, rim: K.terraLt }), potB = pot('pot-b', 21, 15, 17, { col: K.white, rim: K.blue, deco: stripe(K.blue) }), potC = pot('pot-c', 21, 15, 17, { col: K.butter, rim: '#fae3a0' });
const plantA = bush('geranium', { seed: 4, n: 11, len: 23, wid: 6.5, spread: 74, greens: G, flower: K.rose, fr: 2.9 });
const plantB = bush('fern', { seed: 9, n: 13, len: 26, wid: 4.6, spread: 86, greens: [G[0], '#4d8a4a', '#79b063', '#9cc97e'] });
const plantC = bush('daisy', { seed: 13, n: 9, len: 25, wid: 5.4, spread: 60, greens: G, flower: K.white, fr: 3.2 });

// ── 몬스테라 ────────────────────────────────────────────────
const bigPot = pot('pot-big', 44, 32, 36, { t: 3, col: K.white, rim: K.sage, deco: (m, y) => [{ h: 0.8, color: K.sage, s: [Line([[m - 12, y * 0.55], [m - 6, y * 0.35], [m, y * 0.55], [m + 6, y * 0.35], [m + 12, y * 0.55]], 1.8)] }] });
const mA = splitLeaf('monstera-a', { stem: 46, len: 44, wid: 42, greens: G.slice(0, 3) }), mB = splitLeaf('monstera-b', { stem: 34, len: 36, wid: 35, greens: [G[0], '#4a8a4b', G[3]] }), mC = splitLeaf('monstera-c', { stem: 58, len: 38, wid: 36, greens: [G[0], G[2], '#9ccb80'] });

// ── 걸이 화분 ───────────────────────────────────────────────
const bracket = piece({
  id: 'bracket', name: 'Hanging bracket', t: 3, both: true, center: [0, 0], paint: K.woodDk,
  body: sum(R(0, -26, 5, 34, { c: 1.5 }), R(0, 0, 46, 4.6, { c: 2 }), sub(C(46, 2.3, 4.4), C(46, 2.3, 1.9)), Line(smooth([[3, -22], [14, -18], [22, -8], [30, 1]], { closed: false, k: 4 }), 3), sub(C(12, -8, 5.6), C(12, -8, 3))),
  layers: [{ h: 0.6, color: K.wood, s: [Line([[8, 2.3], [38, 2.3]], 1.4), Line([[2.5, -22], [2.5, -4]], 1.2)] }],
});
const rope = piece({ id: 'rope', name: 'Hanging rope', t: 2, both: true, rim: 0.3, center: [15, 0], paint: '#d9c08f', edge: '#b79b68', body: sum(Line([[1.4, 0], [15, 42], [28.6, 0]], 1.8), sub(C(15, 43, 3), C(15, 43, 1.5)), C(1.6, 0.4, 1.6), C(28.4, 0.4, 1.6)), layers: [] });
const hangPot = pot('pot-hang', 27, 19, 19, { col: K.blue, rim: '#a4cad0', deco: (m, y) => [{ h: 0.8, color: K.white, s: [-6, 0, 6].map((d) => C(m + d, y * 0.5, 1.5)) }] });
const trail = (() => {
  const r = rng(6), body = [Line([[-15, 2], [15, 2]], 4)], A = [], B = [], fl = [];
  for (const [sx, len] of [[-1, 40], [-1, 26], [1, 34], [1, 46]]) {
    const x0 = sx * (15.5 + (len % 7) * 0.6), pts = smooth([[sx * 6, 2], [sx * 13, 4.6], [x0 + sx * 1.5, -4], [x0 + sx * 2, -len * 0.55], [x0 + sx * (len > 30 ? 0.4 : 4), -len]], { closed: false, k: 4 });
    body.push(Line(pts, 2));
    pts.forEach(([x, y], i) => { if (i % 2 === 0 && i > 2) { const a = r() * 50, l = 6.4 + r() * 2; for (const q of [-150 + a, -30 - a]) { body.push(leaf(x, y, l, 3.8, q, 4)); (i % 4 ? A : B).push(leaf(x + Math.cos((q * Math.PI) / 180), y + Math.sin((q * Math.PI) / 180), l * 0.72, 2, q, 3)); } } if (i % 5 === 4) fl.push([x, y]); });
  }
  for (let i = -3; i <= 3; i++) { const l = 13 - Math.abs(i) * 1.6; body.push(leaf(i * 3.4, 2, l, 5, 90 - i * 16, 5)); A.push(leaf(i * 3.4 - i * 0.2, 4, l * 0.7, 2.4, 90 - i * 16, 4)); fl.push([i * 4.6, 2 + l * 0.78]); body.push(C(i * 4.6, 2 + l * 0.78, 2)); }
  return piece({ id: 'trailing', name: 'Trailing plant', t: 2, both: true, rim: 0, rimColor: G[0], edge: G[0], center: [0, 0], paint: G[1], body, layers: [{ h: 0.6, color: G[2], s: A }, { h: 0.6, color: G[3], s: B }, { h: 1.3, color: K.lilac, s: fl.map(([x, y]) => P(ringPts(x, y, 2.2, 2.2, 15, (a) => 0.72 + 0.28 * Math.abs(Math.cos(2.5 * a))))) }] });
})();

// ── 화단과 튤립 ─────────────────────────────────────────────
const BL = 104, BS = 48, BX = 22;
const bedFront = piece({
  id: 'bed-front', name: 'Planter front', center: [BL / 2, BX / 2], paint: K.woodDk, body: sub(sum(R(0, 0, BL, BX), [6, BL - 6].map((x) => C(x, BX, 5))), Path([14, -1], [['L', BL - 14, -1], ['L', BL - 14, 0.5], ['A', 14, 0.5, BL / 2, 4]])),
  layers: [{ h: 0.8, color: K.wood, s: [R(12.6, 5, BL - 25.2, 7.8), R(12.6, 13.6, BL - 25.2, 7.6)] }, { h: 1.6, color: K.woodLt, s: [6, BL - 6].map((x) => sum(R(x - 5, 0.6, 10, BX - 1), C(x, BX, 4.3))), soft: 0.5, note: 'Posts' }, { h: 1.7, color: K.white, s: [P(place(smooth([[0, -4], [4.4, 0.6], [4.2, 4], [1.8, 4.6], [0, 2.6], [-1.8, 4.6], [-4.2, 4], [-4.4, 0.6]], { k: 3 }), BL / 2, 12.4, 0, 1))] }],
});
const bedEnd = piece({ id: 'bed-end', name: 'Planter end', center: [(BS - 2 * T) / 2, BX / 2], paint: K.woodDk, body: R(0, 0, BS - 2 * T, BX), layers: [{ h: 0.8, color: K.wood, s: [R(0.6, 5, BS - 2 * T - 1.2, 7.8), R(0.6, 13.6, BS - 2 * T - 1.2, 7.6)] }] });
const bedSoil = (() => { const r = rng(4), w = BL - 2 * T, h = BS - 2 * T; return piece({ id: 'bed-soil', name: 'Planter soil', t: 3, rim: 0, edge: '#5a3d2b', center: [w / 2, h / 2], paint: '#5f4130', body: R(0, 0, w, h), layers: [{ h: 0.7, color: '#7d5941', s: Array.from({ length: 40 }, () => C(2 + r() * (w - 4), 2 + r() * (h - 4), 0.7 + r() * 0.9)) }] }); })();
const tulipHead = [[-5.4, 2], [-5.9, 7], [-5.4, 12.4], [-2.8, 9.4], [0, 13.6], [2.8, 9.4], [5.4, 12.4], [5.9, 7], [5.4, 2], [2.6, -0.6], [-2.6, -0.6]];
function tulips(id, n, cols, h, seed) {
  const r = rng(seed), w = 90, step = w / n, body = [R(0, 0, w, 7, { c: 1 })], L1 = [], L2 = [], by = {}, mid = {}, light = { [K.pink]: '#f8cdca', [K.rose]: '#ea95a1', [K.white]: '#fff', [K.butter]: '#fbe49c', [K.lilac]: '#d6c8ee' };
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5) + (r() - 0.5) * 3, top = h - r() * 8, c = cols[i % cols.length], lean = (r() - 0.5) * 6;
    const stem = smooth([[x, 0], [x + lean * 0.2, top * 0.4], [x + lean, top - 11]], { closed: false, k: 3 }), head = place(tulipHead, x + lean, top - 12, -lean * 1.5);
    body.push(Line(stem, 2.2), P(head));
    for (const s of [-1, 1]) { const len = 17 + r() * 8, a = 90 - s * (14 + r() * 14); body.push(leaf(x + s * 0.6, 3, len, 5.6, a, 5)); (s > 0 ? L1 : L2).push(leaf(x + s * 0.9, 6, len * 0.72, 2.4, a, 4)); }
    (by[c] ??= []).push(P(head)); (mid[light[c]] ??= []).push(P(place([[-2.4, 1.6], [-2.8, 6.4], [0, 11.6], [2.8, 6.4], [2.4, 1.6]], x + lean, top - 12, -lean * 1.5)));
  }
  return piece({ id, name: `Tulip row ${id.slice(-1)}`, t: 2, both: true, rim: 0.3, rimColor: G[0], edge: G[0], center: [w / 2, 0], paint: G[1], body,
    layers: [{ h: 0.6, color: G[2], s: L1 }, { h: 0.6, color: G[3], s: L2 }, ...Object.entries(by).map(([color, s]) => ({ h: 1.2, color, s, note: 'Tulip petals' })), ...Object.entries(mid).map(([color, s]) => ({ h: 1.8, color, s, note: 'Front petal' }))] });
}
const tulipRows = [tulips('tulips-1', 6, [K.rose, K.white, K.pink], 50, 3), tulips('tulips-2', 7, [K.butter, K.lilac, K.white], 42, 5), tulips('tulips-3', 6, [K.pink, K.butter, K.rose], 34, 8)];

// ── 나비 ────────────────────────────────────────────────────
function butterfly(id, c1, c2, c3) {
  const up = smooth([[0.6, 0], [4, 7.4], [9.6, 9.6], [11.6, 6], [8.6, 0.8], [2, -0.6]], { k: 4 }), lo = smooth([[0.6, 0], [6, 0], [8.4, -3.4], [6, -7.6], [2.6, -5.4]], { k: 4 }), m = (q) => q.map(([x, y]) => [-x, y]).reverse(), at = (q, s = 1, x = 0, y = 0) => P(q.map(([a, b]) => [13 + x + (a - x) * s, 10 + y + (b - y) * s]));
  const wings = (s, a, b) => [at(up, s, ...a), at(m(up), s, -a[0], a[1]), at(lo, s, ...b), at(m(lo), s, -b[0], b[1])];
  return piece({ id, name: `Butterfly ${id.slice(-1)}`, t: 1.5, both: true, rim: 0.2, center: [13, 10], paint: c1, edge: '#5b4230', body: sum(wings(1, [0, 0], [0, 0]), Line([[13, 4], [13, 15]], 2)),
    layers: [{ h: 0.5, color: c2, s: wings(0.66, [6.6, 4.6], [5, -3.6]) }, { h: 0.8, color: c3, s: [[8, 6], [5.6, -4.4]].flatMap(([x, y]) => [C(13 + x, 10 + y, 1.1), C(13 - x, 10 + y, 1.1)]) }, { h: 1.1, color: '#4a3628', s: [Line([[13, 4.6], [13, 14]], 1.5), Line([[13, 14], [10.8, 18]], 0.6), Line([[13, 14], [15.2, 18]], 0.6)] }] });
}
const fly = [butterfly('butterfly-1', '#e98f9b', K.pink, K.white), butterfly('butterfly-2', '#e8a93e', K.butter, K.rose)];

// ── 선인장 ──────────────────────────────────────────────────
const cacPot = pot('pot-cactus', 28, 20, 20, { t: 2, col: K.terra, rim: K.terraLt, deco: (m, y) => [{ h: 0.8, color: K.white, s: [Line([[m - 8, y * 0.7], [m - 4, y * 0.35], [m, y * 0.7], [m + 4, y * 0.35], [m + 8, y * 0.7]], 1.3)] }] });
const saguaro = (id, holes, arms) => {
  const trunk = Line([[0, 0], [0, 46]], 13), cap = C(0, 46, 6.5), arm = ([s, y0, x, y1]) => sum(Line(smooth([[0, y0], [s * x * 0.7, y0 + 0.4], [s * x, y0 + 5], [s * x, y1]], { closed: false, k: 4 }), 8), C(s * x, y1, 4));
  const spines = []; for (let y = 5; y < 48; y += 6) for (const x of [-4.4, 0, 4.4]) spines.push(P(ringPts(x, y + (x ? 3 : 0), 1, 1, 6, (a, i) => (i % 2 ? 0.35 : 1))));
  arms.forEach(([s, y0, x, y1]) => { for (let y = y0 + 6; y < y1 + 2; y += 5) spines.push(P(ringPts(s * x, y, 0.9, 0.9, 6, (a, i) => (i % 2 ? 0.35 : 1)))); });
  const flower = (x, y, r) => [{ h: 1.5, color: K.rose, s: [P(ringPts(x, y, r, r, 25, (a) => 0.7 + 0.3 * Math.abs(Math.cos(2.5 * a))))] }, { h: 2, color: K.butter, s: [C(x, y, r * 0.32)] }];
  return piece({ id, name: id, t: 3, both: true, rim: 0.5, rimColor: '#3f7a4a', edge: '#3f7a4a', center: [0, 0], paint: '#5d9e5f', body: sum(trunk, cap, arms.map(arm), C(0, 51.6, 3.4), arms.map(([s, , x, y1]) => C(s * x, y1 + 4.4, 2.2))), holes,
    layers: [{ h: 0.5, color: '#7ab873', s: [Line([[-2.3, 1], [-2.3, 49]], 1), Line([[2.3, 1], [2.3, 49]], 1), ...arms.map(([s, y0, x, y1]) => Line([[s * x, y0 + 6], [s * x, y1 + 2]], 1.2))] }, { h: 1, color: K.white, s: spines }, ...flower(0, 51.6, 3.6), ...arms.flatMap(([s, , x, y1]) => flower(s * x, y1 + 4.4, 2.4))] });
};
const cacA = saguaro('cactus-a', [R(-1.6, -10, 3.2, 35)], [[1, 20, 15, 35], [-1, 13, 14.5, 27]]), cacB = saguaro('cactus-b', [R(-1.6, 25, 3.2, 60)], [[1, 11, 13.5, 24]]);

// ── 정원 벤치 ───────────────────────────────────────────────
const curve = (pts, w) => Line(smooth(pts, { closed: false, k: 4 }), w);
const seatSide = piece({
  id: 'bench-side', name: 'Garden bench side', both: true, center: [22, 32], paint: K.sageDk,
  body: sum(curve([[36, 1], [33.6, 14], [34, 30], [38, 48], [43, 63]], 5), C(43, 63, 3), curve([[5, 1], [7.4, 12], [7, 30], [6, 44]], 4.8), curve([[4, 40.6], [10, 46], [24, 44.6], [38, 46.6]], 4.6), C(4.4, 40.4, 3.6), Line([[5, 28], [36, 27]], 5.4), curve([[8, 9], [20, 19], [34, 9]], 3)),
  layers: [{ h: 0.7, color: K.sage, s: [curve([[34, 10], [34.4, 30], [38.2, 48], [42, 61]], 1.3), curve([[9, 45], [24, 44.8], [35, 46]], 1.3), curve([[7.3, 10], [7, 38]], 1.3), Line([[9, 27.8], [31, 27.1]], 1.3)], clip: 0.5 }],
});
const slat = piece({ id: 'bench-slat', name: 'Garden bench slat', t: 3, center: [40.7, 4.4], paint: K.woodLt, rim: 0.7, body: R(0, 0, 81.4, 8.8, { c: 1 }), layers: [{ h: 0.3, color: '#b98a57', s: [Line([[4, 2.8], [54, 2.8]], 0.5), Line([[28, 5.8], [77, 5.8]], 0.5)] }] });
const seatBack = piece({
  id: 'bench-back', name: 'Garden bench back', both: true, center: [41, 17], paint: K.woodLt,
  body: Path([0, 0], [['L', 82, 0], ['L', 82, 25], ['A', 0, 25, 41, 37]]),
  holes: [...[0, 1, 2, 6, 7, 8].map((i) => { const x = 6 + i * 8, h = 29.6 - ((x + 2.5 - 41) / 41) ** 2 * 10; return Path([x, 5], [['L', x + 5, 5], ['L', x + 5, h - 2.5], ['A', x, h - 2.5, x + 2.5, h]]); }), sub(C(41, 17, 11.4), Line(place([[0, -12], [0, 12]], 41, 17, 45), 2.2), Line(place([[0, -12], [0, 12]], 41, 17, -45), 2.2), C(41, 17, 4))],
  layers: [{ h: 0.8, color: K.wood, s: [sub(C(41, 17, 13.6), C(41, 17, 11.4))] }, { h: 1.2, color: K.rose, s: [P(ringPts(41, 17, 3.2, 3.2, 25, (a) => 0.7 + 0.3 * Math.abs(Math.cos(2.5 * a))))] }],
});

// ── 물뿌리개: 가운데 판(주둥이, 손잡이) + 양쪽 배 ────────────
const canMid = piece({
  id: 'can-middle', name: 'Watering can middle', t: 4, both: true, edge: K.blueDk, rimColor: K.blueDk, center: [20, 0], paint: K.blue,
  body: sum(P([[9, 0], [31, 0], [29, 19], [11, 19]]), P([[28, 3], [28, 9], [43, 23.4], [46, 20.6]]), P([[40.6, 24.6], [47.4, 17.8], [50.4, 22.6], [45.6, 27.6]]), sub(curve([[13, 17], [12, 27], [20, 31], [28, 27], [27, 17]], 3)), curve([[10.6, 15], [2.4, 16.6], [0.6, 9], [10, 4]], 3)),
  layers: [{ h: 0.6, color: '#a7ced4', s: [Line([[33, 9.6], [42, 19]], 1.3), curve([[13.6, 22], [15, 27.6], [20, 29.8], [25, 27.6]], 1)] }],
});
const canSide = piece({
  id: 'can-side', name: 'Watering can side', t: 4, edge: K.blueDk, rimColor: K.blueDk, rim: 1.2, center: [11, 0], paint: K.blue, body: P([[0, 0], [22, 0], [20, 18], [2, 18]]),
  layers: [{ h: 0.7, color: K.white, s: [R(1.6, 13.4, 18.8, 2), R(0.9, 2.6, 20.2, 2)] }, { h: 1.2, color: K.white, s: [P(ringPts(11, 9, 3.4, 3.4, 25, (a) => 0.7 + 0.3 * Math.abs(Math.cos(2.5 * a))))] }, { h: 1.7, color: K.butter, s: [C(11, 9, 1.1)] }],
});

// ── 팻말 ────────────────────────────────────────────────────
const SW = 68;
const signLeaves = (x, s) => [[20, 9], [60, 8], [-15, 8], [100, 6]].map(([a, l]) => leaf(x, 60, l, 3.6, s > 0 ? a : 180 - a, 4));
const sign = piece({
  id: 'sign', name: 'Name sign', center: [SW / 2, 34], paint: K.woodDk,
  body: sum(P([[SW / 2 - 3, 0], [SW / 2 + 3, 0], [SW / 2 + 3, 40], [SW / 2 - 3, 40]]), Path([3, 36], [['L', SW - 3, 36], ['A', SW, 39, SW - 0.9, 36.9], ['L', SW, 58], ['A', SW - 18, 63, SW - 7, 62], ['A', 18, 63, SW / 2, 69], ['A', 0, 58, 7, 62], ['L', 0, 39], ['A', 3, 36, 0.9, 36.9]])),
  layers: [{ h: 0.8, color: K.white, s: [Path([4, 38.4], [['L', SW - 4, 38.4], ['L', SW - 2.6, 57], ['A', SW - 18, 60.4, SW - 9, 59.8], ['A', 18, 60.4, SW / 2, 66.2], ['A', 2.6, 57, 9, 59.8]])] },
    { h: 1.7, color: '#4b6b48', s: hangul('작은 식물원', 13.2, SW / 2, 45.4, 0.2), note: 'Raised lettering' },
    { h: 1.5, color: K.terra, s: [Line([[14, 41.4], [SW - 14, 41.4]], 1.2)] }, { h: 2.1, color: G[2], s: [...signLeaves(7, 1), ...signLeaves(SW - 7, -1)] }],
  domes: [{ color: K.rose, z: 1.6, h: 1.6, at: [[7, 60, 2], [SW - 7, 60, 2]] }],
});

// ─────────────────────────────────────────────────────────────
const cross = (p, at, y, r2 = 0) => [{ piece: p, ...at(0, y, 0, [0, 0, 0], r2) }, { piece: p, ...at(0, y, 0, [0, 0, 0], r2 + 90) }];
const little = (mk, plant, x, z, ry) => [...mk(x, 0, z, ry), ...cross(plant, spot(x, 0, z, ry), 12, 45)];
const leafAt = (p, yaw, tilt, y = 26) => { // 잎 앞면이 보는 쪽(약 30°)을 향하게 줄기를 비틈
  const a = (yaw * Math.PI) / 180;
  let tw = ((30 - yaw + 540) % 360) - 180;
  if (Math.abs(tw) > 90) tw -= Math.sign(tw) * 180;
  return { piece: p, pos: [Math.sin(a) * 6, y, Math.cos(a) * 6], rot: [tilt, tw * 0.75, 0], ry: yaw };
};
export default {
  id: 'greenhouse', title: '작은 식물원', nameEn: 'Little greenhouse',
  frames: {},
  sheets: { W: 250, D: 190 },
  parts: [
    { id: 'floor', label: '타일 바닥', needs: [], pos: [0, T / 2, 0], rot: [-90, 0, 0], pieces: [{ piece: floor }] },
    { id: 'wall-back', label: '박공 유리벽', needs: ['floor'], pos: [0, T + HR / 2, -D / 2 + T / 2], pieces: [{ piece: wallBack }] },
    { id: 'wall-left', label: '옆 유리벽', needs: ['floor'], pos: [-W / 2 + T / 2, T + H / 2, T / 2], rot: [0, 90, 0], pieces: [{ piece: wallLeft }] },
    { id: 'roof', label: '유리 지붕', needs: ['wall-back', 'wall-left'], pos: [-W / 4 + rn[0] * 2.8, T + (H + HR) / 2 + rn[1] * 2.8, 0], rot: [0, 0, -PHI], pieces: [{ piece: roof, rot: [0, -90, 0] }] },
    { id: 'stones', label: '징검돌', needs: ['floor'], pos: [0, T + 2.2, 0], pieces: stones.map((p, i) => ({ piece: p, pos: [[22, 0, 84], [38, 0, 50], [30, 0, 14], [50, 0, -20]][i], rot: [-90, 0, i * 25] })) },
    { id: 'pot-bench', label: '작업대', needs: ['wall-back'], pos: [84, T + 0.8, BACK + 31], pieces: [
      { piece: benchSide, pos: [-49, BH / 2, 0], rot: [0, 90, 0] }, { piece: benchSide, pos: [49, BH / 2, 0], rot: [0, 90, 0] },
      { piece: benchTop, pos: [0, BH + T / 2, 0], rot: [-90, 0, 0] }, { piece: benchShelf, pos: [0, 22, 0], rot: [-90, 0, 0] }, { piece: toolBoard, pos: [0, BH + T, -23] }] },
    { id: 'pots', label: '작은 화분 셋', needs: ['pot-bench'], pos: [84, T + 0.8 + BH + T + 0.8, BACK + 33], pieces: [...little(potA, plantA, -36, 0, 8), ...little(potB, plantB, -4, -3, -6), ...little(potC, plantC, 27, 2, 12)] },
    { id: 'monstera', label: '몬스테라', needs: ['wall-left'], pos: [-106, T + 0.8, -66], rot: [0, 0, 0], pieces: [...bigPot(0, 0, 0, 20),
      leafAt(mC, 10, 14, 27), leafAt(mA, 62, 34), leafAt(mA, 175, 20), leafAt(mB, 120, 52), leafAt(mB, 20, 56), leafAt(mA, 335, 38), leafAt(mB, 250, 30), leafAt(mC, 100, 16, 27)] },
    { id: 'hanger', label: '걸이 화분', needs: ['wall-left'], pos: [LEFT + 1, T + 150, 60], pieces: [
      { piece: bracket, pos: [0, 0, 0] }, { piece: rope, pos: [46, -45, 0], rot: [0, 45, 0] }, { piece: rope, pos: [46, -45, 0], rot: [0, 135, 0] }, ...hangPot(46, -63, 0, 0), { piece: trail, pos: [46, -47, 0], rot: [0, 20, 0] }, { piece: trail, pos: [46, -47, 0], rot: [0, 110, 0] }] },
    { id: 'bed', label: '화단 상자', needs: ['floor'], pos: [-40, T + 0.8, 50], pieces: [
      { piece: bedFront, pos: [0, BX / 2, BS / 2 - T / 2] }, { piece: bedFront, pos: [0, BX / 2, -BS / 2 + T / 2], rot: [0, 180, 0] },
      { piece: bedEnd, pos: [-BL / 2 + T / 2 + 2, BX / 2, 0], rot: [0, -90, 0] }, { piece: bedEnd, pos: [BL / 2 - T / 2 - 2, BX / 2, 0], rot: [0, 90, 0] }, { piece: bedSoil, pos: [0, BX - 6, 0], rot: [-90, 0, 0] }] },
    { id: 'flowers', label: '튤립', needs: ['bed'], pos: [-40, T + 0.8 + BX - 8, 50], pieces: tulipRows.map((p, i) => ({ piece: p, pos: [[-1, 0, -12], [1, 0, 0], [0, 0, 12]][i] })) },
    { id: 'butterflies', label: '나비 한 쌍', needs: ['flowers'], pos: [-40, T + 88, 50], pieces: [{ piece: fly[0], pos: [-24, 0, 0], rot: [-30, 20, 14] }, { piece: fly[1], pos: [27, 13, -6], rot: [-30, -25, -12] }] },
    { id: 'cactus', label: '선인장', needs: ['floor'], pos: [2, T + 0.8, -90], rot: [0, 12, 0], pieces: [...cacPot(0, 0, 0, 0), { piece: cacA, pos: [0, 15, 0], rot: [0, 30, 0] }, { piece: cacB, pos: [0, 15, 0], rot: [0, 120, 0] }] },
    { id: 'bench', label: '정원 벤치', needs: ['floor'], pos: [108, T + 0.8, 42], rot: [0, -38, 0], pieces: [
      { piece: seatSide, pos: [-44, 32, 0], rot: [0, 90, 0] }, { piece: seatSide, pos: [44, 32, 0], rot: [0, 90, 0] },
      ...[0, 1, 2].map((i) => ({ piece: slat, pos: [0, 32 - i * 0.3, 12.4 - i * 9.8], rot: [-90, 0, 0] })), { piece: seatBack, pos: [0, 50, -17.4], rot: [-13, 0, 0] }] },
    { id: 'can', label: '물뿌리개', needs: ['floor'], pos: [96, T + 0.8, 96], rot: [0, 200, 0], pieces: [{ piece: canMid }, { piece: canSide, pos: [0, 0, 4] }, { piece: canSide, pos: [0, 0, -4], rot: [0, 180, 0] }] },
    { id: 'sign', label: '식물원 팻말', needs: ['bed'], pos: [-104, T + 34.6, 100], rot: [0, 14, 0], pieces: [{ piece: sign }] },
  ],
};
void and;
