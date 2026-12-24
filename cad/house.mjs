// 햇살 이층집: 앞이 트인 인형의 집. 1층을 짓고 꾸민 뒤 2층을 얹고 지붕을 덮는 순서 (단위 mm)
//   바닥판 윗면 y = 4, 2층 바닥 윗면 y = 108, 용마루 y = 265. 앞은 +z
import { T, piece, R, C, P, Path, Line, Slot, sum, sub, rng, smooth, place, leaf, ringPts, starPts } from './lib.mjs';
import { planks, floorboards, bricks, windowSet, vine, scallop } from './art.mjs';
import { hangul, spot, pot, bush } from './plants.mjs';

const K = {
  cream: '#fbf3e2', creamSh: '#e8dabf', wood: '#a87446', woodLt: '#cb9b63', woodDk: '#74502f',
  blue: '#86adc4', blueLt: '#9fc2d5', blueDk: '#5f879f', roof: '#d56a55', roofLt: '#e28470', roofDk: '#b9523f',
  mustard: '#f3d793', mint: '#c4e0cd', mintDk: '#8fbfa1', pinkLt: '#f7d5cf', pink: '#e99f9d', rose: '#cf5f6d', sky: '#cfe3ee', teal: '#3f8a8c', tealLt: '#5ea9a8', tealDk: '#2e6b6e',
  butter: '#f2c75c', green: '#4d8a4a', greenLt: '#83b765', greenDk: '#33663a', lilac: '#b3a0d8', steel: '#aebcc2', ink: '#4a3626', white: '#fffdf7',
};
const G = ['#33663a', '#447f45', '#64a157', '#8dbf6c'];
const W = 280, D = 130, H1 = 100, H2 = 62, RISE = 95, GY = 2 * T, F2 = T + H1 + T; // F2: 2층 바닥 윗면
const XP = 20; // 가운데 벽
const petal = (x, y, r, m = 5) => P(ringPts(x, y, r, r, m * 5, (a) => 0.7 + 0.3 * Math.abs(Math.cos((m / 2) * a))));
const heart = (x, y, s) => P(place(smooth([[0, -4], [4.4, 0.6], [4.2, 4], [1.8, 4.6], [0, 2.6], [-1.8, 4.6], [-4.2, 4], [-4.4, 0.6]], { k: 3 }), x, y, 0, s));
const grid = (x0, y0, w, h, sx, sy, f, avoid = []) => { const out = []; let j = 0; for (let y = y0 + sy / 2; y < y0 + h; y += sy, j++) for (let x = x0 + (j % 2 ? sx : sx / 2); x < x0 + w - 1; x += sx) if (!avoid.some(([a, b, c, d]) => x > a - 3 && x < a + c + 3 && y > b - 3 && y < b + d + 3)) out.push(f(x, y)); return out; };
const siding = (w, h, avoid = [], step = 9) => { // 바깥 비늘판자
  const by = [[], []];
  for (let y = 0, i = 0; y < h; y += step, i++) by[i % 2].push(sub(R(0, y + 0.5, w, Math.min(step, h - y) - 0.9), avoid.map((q) => (typeof q === 'string' ? q : R(...q)))));
  return [{ h: 0.7, color: K.blueLt, s: by[0], note: 'Clapboards' }, { h: 0.7, color: '#94b9cd', s: by[1], note: 'Clapboards' }];
};
const tiles = (x, y, w, h, s, a, b) => { const A = [], B = []; for (let i = 0; i * s < w - 0.5; i++) for (let j = 0; j * s < h - 0.5; j++) ((i + j) % 2 ? A : B).push(R(x + i * s + 0.3, y + j * s + 0.3, Math.min(s, w - i * s) - 0.6, Math.min(s, h - j * s) - 0.6)); return [{ h: 0.5, color: a, s: A, note: 'Tiles' }, { h: 0.5, color: b, s: B, note: 'Tiles' }]; };
const win = (x, y, w, h, c = 2, r = 2) => windowSet(x, y, w, h, c, r, 2.6, { frame: K.cream, dark: K.creamSh, light: K.white });
const outWin = (x, y, w, h, holes, box) => [ // 바깥 창: 틀, 덧문, 꽃 상자
  { h: 1.6, color: K.cream, s: [sub(R(x - 4, y - 4, w + 8, h + 8), holes)], note: 'Outside casing' },
  { h: 1.3, color: K.roof, s: [R(x - 14, y - 3, 9, h + 6, { c: 0.6 }), R(x + w + 5, y - 3, 9, h + 6, { c: 0.6 })], note: 'Shutters' },
  { h: 1.8, color: K.roofLt, s: [x - 12.6, x + w + 6.4].flatMap((u) => [0, 1, 2, 3].map((i) => R(u, y + i * ((h + 1) / 4), 6.2, (h + 1) / 4 - 1.4))), note: 'Shutter slats' },
  ...(box ? [{ h: 5, color: K.woodLt, s: [R(x - 5, y - 13, w + 10, 8, { c: 1 })], note: 'Flower box' }, { h: 4.4, color: K.green, s: Array.from({ length: 9 }, (_, i) => leaf(x - 2 + (i * (w + 4)) / 8, y - 6, 8, 4, 90 + (i % 2 ? 24 : -24), 4)) }, { h: 5.6, color: K.rose, s: Array.from({ length: 5 }, (_, i) => petal(x + (i * w) / 4, y - 1.6 + (i % 2) * 2.4, 2.7)) }] : []),
];
const skirting = (w, x = 0) => ({ h: 1.6, color: K.cream, s: [R(x, 0, w, 6)], note: 'Skirting board' });

// ── 바닥판과 마당 ───────────────────────────────────────────
const BW = 324, BD = 186, BZ0 = -72; // 판의 뒤쪽 끝 z
const bx = (x) => x + BW / 2, bv = (z) => BD - (z - BZ0); // 집 좌표 → 판 그림 좌표 (v 큰 쪽이 뒤)
const slotX = [-118, -50, 62], slotZ = [-52, 22];
const base = (() => {
  const r = rng(4), grass = [[], []], stones = [];
  const gx0 = 1.5, gy1 = bv(D / 2 + 1);
  for (let i = 0; i < 190; i++) { const x = 4 + r() * (BW - 8), y = r() < 0.8 ? 3 + r() * (gy1 - 6) : gy1 + r() * 130; if (y > gy1 && x > 17 && x < BW - 17) continue; if (Math.abs(x - bx(66)) < 13 && y < gy1) continue; grass[i % 2].push(leaf(x, y, 4 + r() * 2.6, 2, 60 + r() * 60, 3)); }
  for (let i = 0; i < 3; i++) stones.push(P(ringPts(bx(66) + (i % 2 ? 2 : -2), 8 + i * 14, 10, 5.8, 22, (a) => 1 - 0.06 * Math.sin(2 * a + i) - 0.05 * Math.sin(3 * a))));
  const liv = floorboards(bx(-W / 2), bv(D / 2), XP - 2 + W / 2, D - 1, { colors: ['#c58f58', '#b9824c', '#cf9b64', '#ac7643'], seed: 6, width: 11 });
  void gx0;
  return piece({
    id: 'base', name: 'Base and garden', center: [BW / 2, BD / 2], paint: '#6f9d55', body: R(0, 0, BW, BD, { c: 8 }),
    holes: [...slotX.map((x) => R(bx(x) - 0.15, bv(-D / 2 + T) - 0.15, 24.3, T + 0.3)), ...slotZ.flatMap((z) => [-1, 1].map((s) => R(bx(s * (W / 2 + T / 2)) - T / 2 - 0.15, bv(z + 24) - 0.15, T + 0.3, 24.3)))],
    layers: [{ h: 0.4, color: K.woodDk, s: [R(bx(-W / 2 - T - 1), bv(D / 2 + 1), W + 2 * T + 2, D + 2)], note: 'Foundation' }, ...liv.map((q) => ({ ...q, h: 0.9 })), ...tiles(bx(XP + 2), bv(D / 2), W / 2 - XP - 2, D - 1, 12, K.cream, '#8fb8b4').map((q) => ({ ...q, h: 0.9 })),
      { h: 0.7, color: K.greenLt, s: grass[0], note: 'Grass' }, { h: 1, color: K.green, s: grass[1], note: 'Grass' }, { h: 1.3, color: '#cfc7ba', s: stones, soft: 0.4, note: 'Path' }],
  });
})();

// ── 1층 벽 ──────────────────────────────────────────────────
const LX = (x) => x + W / 2; // 뒷벽 그림 좌표
const wL = win(LX(-118), 44, 40, 38), wK = win(LX(66), 52, 44, 30, 3, 1);
const sideKeys = [18, 70]; // 뒷벽 옆 돌기가 옆벽 구멍에
const back1 = piece({
  id: 'back-1', name: 'Ground floor back wall', center: [W / 2, H1 / 2], paint: K.mustard,
  body: sum(R(0, 0, W, H1), slotX.map((x) => R(LX(x), -T, 24, T + 1)), sideKeys.flatMap((y) => [R(-T, y, T + 1, 16), R(W - 1, y, T + 1, 16)])),
  holes: [...wL.holes, ...wK.holes],
  layers: [
    { h: 0.3, color: '#fae7b8', s: Array.from({ length: 14 }, (_, i) => sub(R(3 + i * 11.4, 28, 5, H1 - 34), R(...wL.zone))), note: 'Striped wallpaper' },
    { h: 0.6, color: K.cream, s: [R(0, 0, LX(XP - 2), 28)], note: 'Panelling' }, { h: 1.2, color: K.white, s: Array.from({ length: 10 }, (_, i) => R(2.5 + i * 15.6, 9, 12.4, 15, { c: 1 })), soft: 0.4, note: 'Panels' }, { h: 1.8, color: K.creamSh, s: [R(0, 27, LX(XP - 2), 2.6)] },
    { h: 0.35, color: K.mint, s: [sub(R(LX(XP + 2), 0, W / 2 - XP - 2, H1), wK.holes)], note: 'Kitchen wall' },
    ...tiles(LX(XP + 2), 36, W / 2 - XP - 2, 14, 7, K.white, K.mintDk).map((q) => ({ ...q, h: 0.9 })),
    skirting(W), { h: 1.6, color: K.cream, s: [R(0, H1 - 6, W, 6)], note: 'Cornice' }, ...wL.layers, ...wK.layers,
    { h: 3, color: K.rose, s: [Path([LX(-126), 91], [['L', LX(-70), 91], ['L', LX(-70), 82], ['A', LX(-84), 82, LX(-77), 77], ['A', LX(-98), 82, LX(-91), 77], ['A', LX(-112), 82, LX(-105), 77], ['A', LX(-126), 82, LX(-119), 77]])], note: 'Valance' },
    { h: 3, color: K.butter, s: [Path([LX(60), 92], [['L', LX(116), 92], ['L', LX(116), 84], ['A', LX(102), 84, LX(109), 79.6], ['A', LX(88), 84, LX(95), 79.6], ['A', LX(74), 84, LX(81), 79.6], ['A', LX(60), 84, LX(67), 79.6]])], note: 'Valance' },
    { h: 3.5, color: K.white, s: [...[-119, -105, -91, -77].map((x) => C(LX(x), 82, 1.3)), ...[67, 81, 95, 109].map((x) => petal(LX(x), 84.4, 2))] },
  ],
  back: { paint: K.blueDk, layers: [...siding(W, H1, [[LX(-122), 40, 48, 46], [LX(62), 48, 52, 38]]), ...outWin(LX(-118), 44, 40, 38, wL.holes), ...outWin(LX(66), 52, 44, 30, wK.holes)] },
});
// 옆벽: 그림 좌표 u는 rot 90일 때 뒤로 갈수록 커짐(오른쪽 벽), 왼쪽 벽은 앞면이 안쪽
const keyHoles = (u) => sideKeys.map((y) => R(u, y - 0.15, T + 0.3, 16.3));
const uL = (z) => D / 2 - z; // 왼쪽/오른쪽 벽 공통: u = 65 - z
const sideTabs = slotZ.map((z) => R(uL(z + 24), -T, 24, T + 1));
const wS1 = win(uL(32), 42, 44, 40);
const left1 = piece({
  id: 'left-1', name: 'Ground floor left wall', center: [D / 2, H1 / 2], paint: K.mustard, body: sum(R(0, 0, D, H1), sideTabs), holes: [...wS1.holes, ...keyHoles(D - T - 0.15)],
  layers: [{ h: 0.3, color: '#fae7b8', s: Array.from({ length: 11 }, (_, i) => sub(R(4 + i * 11.4, 28, 5, H1 - 34), R(...wS1.zone))), note: 'Striped wallpaper' }, { h: 0.6, color: K.cream, s: [R(0, 0, D - T, 28)] }, { h: 1.2, color: K.white, s: Array.from({ length: 8 }, (_, i) => R(2.5 + i * 15.6, 9, 12.4, 15, { c: 1 })), soft: 0.4, note: 'Panels' }, { h: 1.8, color: K.creamSh, s: [R(0, 27, D - T, 2.6)] }, skirting(D - T), { h: 1.6, color: K.cream, s: [R(0, H1 - 6, D - T, 6)] }, ...wS1.layers],
  back: { paint: K.blueDk, layers: [...siding(D, H1, [[uL(36), 38, 52, 48]]), ...outWin(uL(32), 42, 44, 40, wS1.holes, true)] },
});
// 오른쪽 벽은 앞면(+x)이 바깥: 문과 창
const doorU = uL(-18), wS2 = win(uL(44), 46, 30, 34);
const right1 = piece({
  id: 'right-1', name: 'Ground floor right wall', center: [D / 2, H1 / 2], paint: K.blueDk, body: sum(R(0, 0, D, H1), sideTabs), holes: [...wS2.holes, ...keyHoles(D - T - 0.15)],
  layers: [...siding(D, H1, [[uL(48), 42, 38, 42], [doorU - 21, 0, 42, 84]]), ...outWin(uL(44), 46, 30, 34, wS2.holes, true),
    { h: 1.4, color: K.cream, s: [sub(Path([doorU - 21, 0], [['L', doorU + 21, 0], ['L', doorU + 21, 64], ['A', doorU - 21, 64, doorU, 84]]), Path([doorU - 16, -1], [['L', doorU + 16, -1], ['L', doorU + 16, 63], ['A', doorU - 16, 63, doorU, 78.4]]))], note: 'Door surround' },
    { h: 0.9, color: K.butter, s: [Path([doorU - 16, 0], [['L', doorU + 16, 0], ['L', doorU + 16, 63], ['A', doorU - 16, 63, doorU, 78.4]])], note: 'Front door' },
    { h: 1.7, color: '#f8d987', s: [R(doorU - 12, 6, 10.6, 20, { c: 1 }), R(doorU + 1.4, 6, 10.6, 20, { c: 1 }), R(doorU - 12, 30, 24, 14, { c: 1 })], soft: 0.4 }, { h: 1.6, color: K.sky, s: [Path([doorU - 10, 50], [['L', doorU + 10, 50], ['L', doorU + 10, 62], ['A', doorU - 10, 62, doorU, 71.6]])] },
    { h: 2.2, color: K.white, s: [R(doorU - 0.8, 50, 1.6, 21), R(doorU - 10, 59, 20, 1.6)] }, { h: 2.6, color: K.green, s: Array.from({ length: 12 }, (_, i) => { const a = i * 30, q = place([[4.4, 0]], doorU, 37, a)[0]; return leaf(...q, 4.6, 2.6, a + 70, 3); }) }, { h: 3.2, color: K.rose, s: [C(doorU, 32.4, 1.4), C(doorU - 3.4, 40, 1.1), C(doorU + 3.4, 40, 1.1)] }],
  domes: [{ color: K.woodDk, z: 0.8, h: 2, at: [[doorU + 13.4, 30, 1.6]] }],
  back: { paint: K.mint, layers: [{ h: 1, color: K.cream, s: [R(0, 0, D - T, 6), R(0, H1 - 6, D - T, 6)] }, { h: 1.2, color: K.cream, s: [sub(R(uL(44) - 4, 42, 38, 42), wS2.holes)] }, { h: 0.8, color: '#f0d48b', s: [Path([doorU - 16, 0], [['L', doorU + 16, 0], ['L', doorU + 16, 63], ['A', doorU - 16, 63, doorU, 78.4]])] }] },
});
const archDoor = (u, w, h) => Path([u - w / 2, -9], [['L', u + w / 2, -9], ['L', u + w / 2, h - w / 2], ['A', u - w / 2, h - w / 2, u, h]]);
const MU = 78; // 문 가운데 (그림 u: 앞에서부터)
const doorTrim = (u, w, h, c = K.cream) => ({ h: 1.5, color: c, s: [sub(Path([u - w / 2 - 4, 0], [['L', u + w / 2 + 4, 0], ['L', u + w / 2 + 4, h - w / 2], ['A', u - w / 2 - 4, h - w / 2, u, h + 4]]), archDoor(u, w, h))], note: 'Door trim' });
const mid1 = piece({
  id: 'mid-1', name: 'Ground floor inner wall', center: [59, H1 / 2], paint: K.mint, body: R(0, 0, 118, H1), holes: [archDoor(40, 38, 78)],
  layers: [skirting(118), { h: 1.6, color: K.cream, s: [R(0, H1 - 6, 118, 6)] }, doorTrim(40, 38, 78), { h: 0.9, color: K.woodLt, s: [R(70, 40, 38, 3), R(70, 62, 38, 3)], note: 'Shelves' }, { h: 2.4, color: K.woodLt, s: [R(69, 41, 40, 2), R(69, 63, 40, 2)] },
    ...[[74, 43, K.rose], [84, 43, K.white], [94, 43, K.butter], [78, 65, K.teal], [90, 65, K.pink], [101, 65, K.white]].map(([x, y, c]) => ({ h: 1.6, color: c, s: [P([[x - 3, y], [x + 3, y], [x + 3.8, y + 8], [x - 3.8, y + 8]])] })).slice(0, 6)],
  back: { paint: K.mustard, layers: [{ h: 0.6, color: K.cream, s: [sub(R(0, 0, 118, 28), archDoor(40, 38, 78))] }, { h: 1.2, color: K.creamSh, s: [sub(R(0, 27, 118, 2.6), archDoor(40, 38, 78))] }, { ...doorTrim(40, 38, 78), h: 1.5 }, { h: 1.6, color: K.cream, s: [R(0, H1 - 6, 118, 6)] }] },
});

// ── 계단 ────────────────────────────────────────────────────
const SN = 8, SR = 9.2, SH = 13; // 단 수, 디딤, 높이
const stepPts = [[0, 0], ...Array.from({ length: SN }, (_, i) => [[i * SR, (i + 1) * SH - 3], [(i + 1) * SR, (i + 1) * SH - 3]]).flat(), [SN * SR, 0]].filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
const stringer = piece({
  id: 'stair-side', name: 'Staircase side', center: [(SN * SR) / 2, 0], paint: K.cream, body: P(stepPts),
  layers: [{ h: 0.9, color: K.white, s: [P([[30, 5], [44, 5], [44, 44], [30, 30]], { c: 1 }), P([[48, 5], [68, 5], [68, 66], [48, 47]], { c: 1 }), P([[12, 5], [26, 5], [26, 26], [12, 12]], { c: 1 })], soft: 0.4, note: 'Panels' }],
  domes: [{ color: K.butter, z: 0.8, h: 1.6, at: [[65, 26, 1.3]] }],
});
const tread = piece({ id: 'stair-tread', name: 'Stair tread', t: 3, center: [15.5, 5.6], paint: K.woodLt, rim: 0.8, body: R(0, 0, 31, 11.2, { c: 1 }), layers: [{ h: 0.5, color: K.rose, s: [R(8, 0, 15, 11.2)], note: 'Stair runner' }] });
const railPts = (d) => [[-1, 40 + d], [SN * SR - 3, 40 + d + SH * (SN - 0.6)]];
const banister = piece({
  id: 'stair-rail', name: 'Banister', t: 2.5, both: true, center: [(SN * SR) / 2, 0], paint: K.white,
  body: [Line(railPts(0), 4), Line(railPts(-24), 3), ...Array.from({ length: 11 }, (_, i) => { const x = 3 + i * 6.2, y = 40 + (x + 1) * ((SH * (SN - 0.6)) / (SN * SR - 2)); return sum(Line([[x, y - 24], [x, y]], 1.6), C(x, y - 12, 1.7)); }), R(-3.4, 0, 5.4, 44, { c: 1 }), C(-0.7, 47, 4)],
  layers: [{ h: 0.7, color: K.woodLt, s: [Line(railPts(0.2), 2.4), C(-0.7, 47, 2.6)] }],
});

// ── 거실: 소파, 러그, 스탠드, 협탁 화분 ───────────────────────
const sofaBack = piece({ id: 'sofa-back', name: 'Sofa back', both: false, center: [36, 0], paint: K.tealDk, edge: K.tealDk, rimColor: K.tealDk, body: Path([0, 0], [['L', 72, 0], ['L', 72, 27], ['A', 54, 34, 66, 34], ['A', 18, 34, 36, 39.6], ['A', 0, 27, 6, 34]]),
  layers: [{ h: 1.6, color: K.teal, s: [R(3, 16, 32, 15, { c: 4 }), R(37, 16, 32, 15, { c: 4 })], soft: 0.8, note: 'Back cushions' }], domes: [{ color: K.butter, z: 1.4, h: 0.9, at: [12, 26, 46, 60].map((x) => [x, 24, 1]) }] });
const sofaArm = piece({ id: 'sofa-arm', name: 'Sofa arm', both: true, center: [15, 0], paint: K.teal, edge: K.tealDk, rimColor: K.tealDk, body: sum(R(3, 3, 25, 18, { c: 1 }), C(6.4, 20.6, 5.4), Line([[6, 23.4], [28, 24]], 5), R(4, 0, 4, 5), R(23, 0, 4, 5)), layers: [{ h: 0.7, color: K.tealLt, s: [sub(C(6.4, 20.6, 3.8), C(6.4, 20.6, 2.6)), Line([[11, 23.8], [26, 24]], 1.2)] }] });
const sofaSeat = piece({ id: 'sofa-seat', name: 'Sofa seat', t: 5, center: [31, 12], paint: K.teal, edge: K.tealDk, rimColor: K.tealDk, body: R(0, 0, 62, 24, { c: 2 }), layers: [{ h: 2.4, color: K.tealLt, s: [R(0.8, 0.8, 29.6, 22.4, { c: 4 }), R(31.6, 0.8, 29.6, 22.4, { c: 4 })], soft: 1, note: 'Seat cushions' }] });
const sofaFront = piece({ id: 'sofa-front', name: 'Sofa front', center: [32, 0], paint: K.teal, edge: K.tealDk, rimColor: K.tealDk, body: sum(R(0, 4, 64, 9), R(3, 0, 5, 5), R(56, 0, 5, 5)), layers: [{ h: 0.6, color: K.tealLt, s: [Line([[3, 6.4], [61, 6.4]], 0.9)] }] });
const pillow = (id, c, deco) => piece({ id, name: `Cushion ${id.slice(-1)}`, t: 4, both: true, rim: 1.2, rimColor: c, edge: c, center: [7.5, 7.5], paint: c, body: P(smooth([[0, 0], [7.5, 1.2], [15, 0], [13.8, 7.5], [15, 15], [7.5, 13.8], [0, 15], [1.2, 7.5]], { k: 3 })), layers: [{ h: 0.8, color: K.white, s: [deco(7.5, 7.5)] }] });
const pil = [pillow('cushion-1', K.butter, (x, y) => P(starPts(x, y, 4.4, 2))), pillow('cushion-2', K.rose, (x, y) => heart(x, y - 0.4, 0.8))];
const rug = piece({ id: 'rug', name: 'Round rug', t: 1.5, center: [33, 33], paint: K.creamSh, body: scallop(33, 33, 31, 31, 22, 0.045), layers: [{ h: 0.6, color: K.roofLt, s: [sub(C(33, 33, 28), C(33, 33, 24))] }, { h: 0.6, color: K.butter, s: [sub(C(33, 33, 20), C(33, 33, 17))] }, { h: 0.9, color: K.teal, s: [petal(33, 33, 13, 8)] }, { h: 1.2, color: K.white, s: [C(33, 33, 4), ...ringPts(33, 33, 22, 22, 12).map(([x, y]) => C(x, y, 1.2))] }] });
const lampOut = [Path([3, 38], [['L', 25, 38], ['L', 19.6, 56], ['L', 8.4, 56]]), Line([[14, 2], [14, 40]], 2.6), Slot([6, 1.8], [22, 1.8], 3.6), C(14, 58, 2)];
const lamp = (id, hole, out = lampOut) => piece({ id, name: `Floor lamp ${id.slice(-1)}`, t: 2, both: true, rim: 0.3, center: [14, 0], paint: K.woodDk, body: out, holes: [hole], layers: [{ h: 0.8, color: '#ffe2a0', s: [P([[4.4, 39], [23.6, 39], [18.9, 55], [9.1, 55]])], note: 'Lampshade' }, { h: 1.3, color: K.rose, s: [Line([[3.6, 40], [24.4, 40]], 1.8), ...[6, 10, 14, 18, 22].map((x) => C(x, 38.6, 1.3))] }] });
const lamps = [lamp('lamp-a', R(13, 30, 2.1, 17), [lampOut[0], lampOut[3]]), lamp('lamp-b', R(13, 47, 2.1, 20), lampOut.slice(0, 3))];
const stoolTop = piece({ id: 'side-table', name: 'Side table top', t: 3, center: [11, 11], paint: K.woodLt, rim: 0.7, body: C(11, 11, 10.5), layers: [{ h: 0.5, color: K.white, s: [scallop(11, 11, 7.6, 7.6, 10, 0.1)] }] });
const stoolLeg = (id, hole) => piece({ id, name: 'Side table leg', t: 2.5, both: true, center: [8, 0], paint: K.wood, body: Path([0.5, 0], [['A', 5.6, 18, 5, 8], ['L', 10.4, 18], ['A', 15.5, 0, 11, 8], ['L', 12.6, 0], ['A', 3.4, 0, 8, 4.2]]), holes: [hole] });
const legsS = [stoolLeg('side-leg-a', R(6.7, -2, 2.6, 15)), stoolLeg('side-leg-b', R(6.7, 13, 2.6, 9))];
const stool = (x, y, z, ry = 0) => { const at = spot(x, y, z, ry); return [{ piece: legsS[0], ...at(0, 0, 0) }, { piece: legsS[1], ...at(0, 0, 0, [0, 0, 0], 90) }, { piece: stoolTop, ...at(0, 19.5, 0, [-90, 0, 0]) }]; };
const potS = pot('pot-small', 15, 11, 12, { t: 1.5, col: K.white, rim: K.roofLt }), fern = bush('house-plant', { seed: 5, n: 9, len: 18, wid: 5, spread: 78, greens: G });

// ── 부엌: 조리대, 식탁 ──────────────────────────────────────
const KW = 98, KH = 36, KD = 27;
const counterFront = piece({
  id: 'counter-front', name: 'Kitchen counter front', center: [KW / 2, KH / 2], paint: K.teal, body: R(0, 0, KW, KH),
  layers: [{ h: 0.8, color: K.tealLt, s: [[3, 26], [31, 0], [31, 0]].slice(0, 0) }, { h: 1, color: K.tealLt, s: [R(3, 6, 12, 26, { c: 1 }), R(17, 6, 12, 26, { c: 1 }), R(67, 6, 13, 16, { c: 1 }), R(82, 6, 13, 16, { c: 1 }), R(67, 24, 28, 8, { c: 1 })], soft: 0.4, note: 'Cupboard doors' },
    { h: 1.2, color: '#dfe6e6', s: [R(32, 1.5, 32, 33, { c: 1.2 })], note: 'Oven' }, { h: 1.9, color: K.ink, s: [R(35.6, 6, 24.8, 14, { c: 2 })] }, { h: 2.3, color: '#f0a04b', s: [Path([39, 7.4], [['L', 57, 7.4], ['A', 39, 7.4, 48, 13.6]])], note: 'Bread in the oven' }, { h: 2.8, color: K.steel, s: [R(35, 22.4, 26, 2, { c: 1 })] }, { h: 0.9, color: K.tealDk, s: [R(0, 0, 32, 3.4), R(64, 0, 34, 3.4)] }],
  domes: [{ color: K.butter, z: 0.8, h: 1.6, at: [[13, 24, 1.2], [19, 24, 1.2], [78, 16, 1.2], [84, 16, 1.2], [81, 28, 1.2]] }, { color: K.rose, z: 1, h: 1.6, at: [[38, 29.4, 1.5], [44.6, 29.4, 1.5], [51.4, 29.4, 1.5], [58, 29.4, 1.5]] }],
});
const counterSide = piece({ id: 'counter-side', name: 'Kitchen counter side', center: [(KD - T) / 2, KH / 2], paint: K.teal, body: R(0, 0, KD - T, KH), layers: [{ h: 0.8, color: K.tealLt, s: [R(3, 6, KD - T - 6, KH - 10, { c: 1 })] }] });
const counterTop = piece({
  id: 'counter-top', name: 'Kitchen worktop', t: 3, center: [KW / 2 + 1, KD / 2 + 1], paint: K.woodLt, rim: 0.6, body: R(0, 0, KW + 2, KD + 2, { c: [2, 2, 0.4, 0.4] }),
  layers: [{ h: 0.5, color: '#d9ad78', s: [R(1.5, 1.5, 30, KD - 1), R(67, 1.5, 32, KD - 1)] }, { h: 0.9, color: '#e6ecec', s: [R(33, 1.5, 32, KD - 1, { c: 1 })] }, { h: 1.4, color: K.ink, s: [[41, 8.6], [57, 8.6], [41, 20], [57, 20]].map(([x, y]) => sub(C(x, y, 4.4), C(x, y, 2.6))), note: 'Burners' },
    { h: 1.1, color: K.steel, s: [R(71, 6, 23, 16, { c: 3 })], note: 'Sink' }, { h: 1.4, color: K.sky, s: [R(73, 8, 19, 12, { c: 2.4 })] }, { h: 1.7, color: K.white, s: [[78, 12, 1.8], [82, 15, 2.4], [87, 11.6, 1.5], [88, 16, 1.2]].map(([x, y, r]) => C(x, y, r)), note: 'Bubbles' }],
});
const kettle = piece({ id: 'kettle', name: 'Kettle', t: 5, both: true, rimColor: K.roofDk, edge: K.roofDk, center: [9, 0], paint: K.roof, body: [Path([3, 0], [['L', 15, 0], ['A', 3, 0, 9, 11.6]]), Line([[13, 4], [18.6, 9]], 2.6), sub(C(9, 9.6, 6), C(9, 9.6, 4.2)), C(9, 11.2, 1.9)], layers: [{ h: 0.8, color: K.white, s: [R(3.8, 3, 10.4, 1.6), R(4.4, 6, 9.2, 1)] }] });
const tap = piece({ id: 'tap', name: 'Tap', t: 2, both: true, rim: 0.2, rimColor: '#8b999f', edge: '#8b999f', center: [4, 0], paint: K.steel, body: [Line(smooth([[2, 0], [2, 9], [6, 12.4], [9.6, 9], [9.6, 7]], { closed: false, k: 4 }), 2), R(-1, 0, 6, 2)] });
const DTW = 58;
const dineTop = piece({
  id: 'dining-top', name: 'Dining table top', t: 3, center: [DTW / 2, 18], paint: K.woodLt, rim: 0.7, body: R(0, 0, DTW, 36, { c: 9 }),
  layers: [{ h: 0.6, color: K.white, s: [R(DTW / 2 - 9, 0.6, 18, 34.8)], note: 'Table runner' }, { h: 0.9, color: K.rose, s: [R(DTW / 2 - 8, 0.6, 1.4, 34.8), R(DTW / 2 + 6.6, 0.6, 1.4, 34.8)] }, { h: 1.1, color: K.white, s: [C(10, 18, 6), C(DTW - 10, 18, 6)], note: 'Plates' }, { h: 1.5, color: K.sky, s: [sub(C(10, 18, 5), C(10, 18, 3.9)), sub(C(DTW - 10, 18, 5), C(DTW - 10, 18, 3.9))] }],
});
const dineLeg = piece({ id: 'dining-leg', name: 'Dining table leg', both: true, center: [14, 0], paint: K.white, body: sub(Path([0, 0], [['L', 5, 0], ['A', 23, 0, 14, 13], ['L', 28, 0], ['A', 24, 26, 24, 13], ['L', 4, 26], ['A', 0, 0, 4, 13]]), heart(14, 20, 0.7)) });
const dineRail = piece({ id: 'dining-rail', name: 'Dining table rail', t: 3, center: [15.6, 0], paint: K.white, body: Path([0, 0], [['A', 31.2, 0, 15.6, 4], ['L', 31.2, 8], ['L', 0, 8]]) });
const cakeOut = [Path([1, 2], [['L', 21, 2], ['L', 21, 11], ['L', 1, 11]]), R(4, 10, 14, 7), R(0, 0, 22, 2.4, { c: 1 }), C(11, 18.6, 2)];
const cake = (id, hole, top) => piece({ id, name: 'Cake', t: 3, both: true, rim: 0.3, rimColor: '#d8a08e', edge: '#e2b08e', center: [11, 0], paint: '#f0c9a0', body: top ? cakeOut : cakeOut.slice(0, 3), holes: [hole], layers: [{ h: 0.8, color: K.white, s: [Path([1.4, 10.7], [['L', 20.6, 10.7], ['L', 20.6, 8], ['A', 15.8, 8, 18.2, 5.6], ['A', 11, 8, 13.4, 5.6], ['A', 6.2, 8, 8.6, 5.6], ['A', 1.4, 8, 3.8, 5.6]]), Path([4.4, 16.6], [['L', 17.6, 16.6], ['L', 17.6, 14.4], ['A', 11, 14.4, 14.3, 12.2], ['A', 4.4, 14.4, 7.7, 12.2]])], note: 'Icing' }, { h: 1.2, color: K.rose, s: [top && C(11, 18.6, 1.7), C(4, 4.4, 0.9), C(18, 4.4, 0.9)].filter(Boolean) }, { h: 0.9, color: K.sky, s: [R(0.4, 0.3, 21.2, 1.7)] }] });
const cakes = [cake('cake-a', R(9.4, -2, 3.2, 11), true), cake('cake-b', R(9.4, 9, 3.2, 14))];

// ── 2층 바닥, 벽 ────────────────────────────────────────────
const FW2 = W + 2 * T + 6, FD2 = D + 5, fx = (x) => x + FW2 / 2, fv = (z) => FD2 - (z + D / 2);
const HOLE = [-60, -61, 78, 35]; // 계단 구멍 x, z, w, d
const s2X = [-124, 40, 100], s2Z = [-40, 26];
const floor2 = piece({
  id: 'floor-2', name: 'Upper floor', center: [FW2 / 2, FD2 / 2], paint: K.woodDk, body: R(0, 0, FW2, FD2, { c: [3, 3, 0.4, 0.4] }),
  holes: [R(fx(HOLE[0]), fv(HOLE[1] + HOLE[3]), HOLE[2], HOLE[3], { c: 1 }), ...s2X.map((x) => R(fx(x) - 0.15, fv(-D / 2 + T) - 0.15, 24.3, T + 0.3)), ...s2Z.flatMap((z) => [-1, 1].map((s) => R(fx(s * (W / 2 + T / 2)) - T / 2 - 0.15, fv(z + 24) - 0.15, T + 0.3, 24.3)))],
  layers: [...floorboards(fx(-W / 2), fv(D / 2), XP - 2 + W / 2, D, { colors: ['#d8ab78', '#cf9f6a', '#e0b786', '#c6945f'], seed: 9, width: 11, avoid: [[fx(HOLE[0]), fv(HOLE[1] + HOLE[3]), HOLE[2], HOLE[3]]] }), ...tiles(fx(XP + 2), fv(D / 2), W / 2 - XP - 2, D, 9, K.white, '#a9cbdb')],
  back: { paint: K.cream, layers: [] },
});
const gableY = (x) => H2 + RISE * (1 - Math.abs(x) / (W / 2));
const wB = win(LX(-112), 26, 36, 34), wT = { x: LX(84), y: 74, r: 17 };
const roseBars = [0, 90].map((a) => Line(place([[-19, 0], [19, 0]], wT.x, wT.y, a), 2.4));
const back2 = piece({
  id: 'back-2', name: 'Upper back wall', center: [W / 2, 0], paint: K.pinkLt,
  body: sum(P([[0, 0], [W, 0], [W, H2], [W / 2, H2 + RISE], [0, H2]]), s2X.map((x) => R(LX(x), -T, 24, T + 1)), [16].flatMap((y) => [R(-T, y, T + 1, 24), R(W - 1, y, T + 1, 24)])),
  holes: [...wB.holes, sub(C(wT.x, wT.y, wT.r), roseBars), P(starPts(W / 2, 128, 10, 4.6), { c: 0.6 })],
  layers: [
    { h: 0.4, color: K.pink, s: grid(4, 10, LX(XP) - 8, 120, 15, 11, (x, y) => (y < gableY(x - W / 2) - 9 ? petal(x, y, 2.2) : null), [wB.zone, [W / 2 - 14, 112, 28, 30]]).filter(Boolean), note: 'Flowered wallpaper' },
    { h: 0.35, color: K.sky, s: [sub(P([[LX(XP + 2), 0], [W, 0], [W, H2], [LX(XP + 2), gableY(XP + 2)]]), C(wT.x, wT.y, wT.r))], note: 'Bathroom wall' },
    ...tiles(LX(XP + 2), 6, W / 2 - XP - 2, 30, 10, K.white, '#e4eff5').map((q) => ({ ...q, h: 0.8 })), { h: 1.6, color: K.blue, s: [R(LX(XP + 2), 36, W / 2 - XP - 2, 3)] },
    skirting(W), ...wB.layers, { h: 1.6, color: K.white, s: [sub(C(wT.x, wT.y, wT.r + 4), C(wT.x, wT.y, wT.r))] }, { h: 1.4, color: K.butter, s: [sub(P(starPts(W / 2, 128, 14.4, 6.9), { c: 0.8 }), P(starPts(W / 2, 128, 10, 4.6), { c: 0.6 }))] },
    { h: 3, color: K.butter, s: [Path([LX(-117), 67], [['L', LX(-71), 67], ['L', LX(-71), 60], ['A', LX(-82.5), 60, LX(-76.7), 55.8], ['A', LX(-94), 60, LX(-88.2), 55.8], ['A', LX(-105.5), 60, LX(-99.7), 55.8], ['A', LX(-117), 60, LX(-111.2), 55.8]])], note: 'Valance' },
    { h: 1.4, color: K.cream, s: [Line([[-3, H2 - 5.6], [W / 2, H2 + RISE - 6], [W + 3, H2 - 5.6]], 6)], clip: true, note: 'Rake trim' },
  ],
  back: { paint: K.blueDk, layers: [...siding(W, H2 + RISE, [[LX(-116), 22, 44, 42], C(wT.x, wT.y, wT.r + 4), P(starPts(W / 2, 128, 15, 7.2), { c: 0.8 })]).map((q) => ({ ...q, clip: 0.4 })), ...outWin(LX(-112), 26, 36, 34, wB.holes).slice(0, 1), { h: 1.6, color: K.cream, s: [sub(C(wT.x, wT.y, wT.r + 4), C(wT.x, wT.y, wT.r))] }] },
});
const H2S = H2 - 3.4, s2Tabs = s2Z.map((z) => R(uL(z + 24), -T, 24, T + 1)), key2 = [R(D - T - 0.15, 15.85, T + 0.3, 24.3)];
const w2 = win(uL(22), 22, 34, 28);
const left2 = piece({
  id: 'left-2', name: 'Upper left wall', center: [D / 2, H2 / 2], paint: K.pinkLt, body: sum(R(0, 0, D, H2S), s2Tabs), holes: [...w2.holes, ...key2],
  layers: [{ h: 0.4, color: K.pink, s: grid(3, 8, D - 10, 52, 15, 11, (x, y) => petal(x, y, 2.2), [w2.zone]) }, skirting(D - T), ...w2.layers],
  back: { paint: K.blueDk, layers: [...siding(D, H2S, [[uL(26), 18, 42, 36]]), ...outWin(uL(22), 22, 34, 28, w2.holes, true)] },
});
const right2 = piece({
  id: 'right-2', name: 'Upper right wall', center: [D / 2, H2 / 2], paint: K.blueDk, body: sum(R(0, 0, D, H2S), s2Tabs), holes: [...w2.holes, ...key2],
  layers: [...siding(D, H2S, [[uL(26), 18, 42, 36]]), ...outWin(uL(22), 22, 34, 28, w2.holes, true)],
  back: { paint: K.sky, layers: [{ h: 0.6, color: K.white, s: [R(0, 0, D - T, 30)] }, { h: 1, color: K.blue, s: [R(0, 30, D - T, 3)] }, { h: 1.2, color: K.cream, s: [sub(R(uL(26), 18, 42, 36), w2.holes)] }] },
});
const mid2 = piece({
  id: 'mid-2', name: 'Upper inner wall', center: [59, 0], paint: K.sky, body: Path([0, 0], [['L', 118, 0], ['L', 118, 92], ['L', 60, 92], ['A', 0, 74, 24, 88]]), holes: [archDoor(36, 32, 68)],
  layers: [{ h: 0.6, color: K.white, s: [sub(R(0, 0, 118, 30), archDoor(36, 32, 68))] }, { h: 1, color: K.blue, s: [sub(R(0, 30, 118, 3), archDoor(36, 32, 68))] }, doorTrim(36, 32, 68)],
  back: { paint: K.pinkLt, layers: [{ h: 0.4, color: K.pink, s: grid(4, 8, 112, 80, 15, 11, (x, y) => (y < 74 + Math.min(16, x * 0.4) ? petal(x, y, 2.2) : null), [[14, 0, 44, 74]]).filter(Boolean) }, doorTrim(36, 32, 68)] },
});
const landing = piece({
  id: 'landing-rail', name: 'Landing rail', t: 2.5, both: true, center: [30, 0], paint: K.white,
  body: [R(0, 20, 60, 3.4, { c: 1 }), R(0, 3, 60, 2.4), ...Array.from({ length: 9 }, (_, i) => sum(R(4.4 + i * 6.2, 4, 1.7, 17), C(5.25 + i * 6.2, 12.4, 1.8))), R(-1, 0, 5, 26, { c: 1 }), R(56, 0, 5, 26, { c: 1 }), C(1.5, 27.6, 3), C(58.5, 27.6, 3)],
  layers: [{ h: 0.6, color: K.woodLt, s: [R(5, 20.8, 50, 1.8), C(1.5, 27.6, 1.8), C(58.5, 27.6, 1.8)] }],
});

// ── 침실 ────────────────────────────────────────────────────
const headboard = piece({ id: 'bed-head', name: 'Headboard', both: true, center: [25, 0], paint: K.white, body: sum(Path([3, 0], [['L', 47, 0], ['L', 47, 32], ['A', 3, 32, 25, 46]]), R(0, 0, 6, 36, { c: 1 }), R(44, 0, 6, 36, { c: 1 }), C(3, 37.6, 3.4), C(47, 37.6, 3.4)), holes: [heart(25, 33, 1.1)], layers: [{ h: 0.7, color: K.pink, s: [Line(smooth([[9, 31], [16, 36], [25, 41.6], [34, 36], [41, 31]], { closed: false, k: 4 }), 1.4), R(9, 14, 32, 1.6)] }] });
const footboard = piece({ id: 'bed-foot', name: 'Footboard', both: true, center: [25, 0], paint: K.white, body: sum(Path([3, 3], [['L', 47, 3], ['L', 47, 17], ['A', 3, 17, 25, 24]]), R(0, 0, 6, 21, { c: 1 }), R(44, 0, 6, 21, { c: 1 }), C(3, 22.6, 3.4), C(47, 22.6, 3.4)), layers: [{ h: 0.7, color: K.pink, s: [heart(25, 13, 0.9), Line([[9, 7], [41, 7]], 1.2)] }] });
const bedSide = piece({ id: 'bed-side', name: 'Bed side', t: 3, center: [38, 0], paint: K.white, body: R(0, 0, 76, 9), layers: [{ h: 0.5, color: K.pink, s: [R(3, 3.6, 70, 1.4)] }] });
const mattress = piece({
  id: 'bed-quilt', name: 'Mattress and quilt', t: 6, rim: 1, rimColor: '#f3e6d6', edge: '#f7ecdf', center: [22, 38], paint: K.white, body: R(0, 0, 44, 76, { c: 2 }),
  layers: [{ h: 2.6, color: K.lilac, s: [R(0, 0, 44, 52, { c: 2.4 })], soft: 1, note: 'Quilt' }, { h: 3, color: '#cdbdea', s: Array.from({ length: 15 }, (_, i) => i).filter((i) => i % 2 === 0).map((i) => R(3 + (i % 3) * 13, 3 + Math.floor(i / 3) * 9.6, 12, 8.6, { c: 0.8 })), note: 'Patchwork' }, { h: 3, color: K.butter, s: Array.from({ length: 15 }, (_, i) => i).filter((i) => i % 2).map((i) => heart(9 + (i % 3) * 13, 7 + Math.floor(i / 3) * 9.6, 0.62)) }, { h: 3.4, color: K.white, s: [R(0, 49, 44, 7, { c: 2 })], soft: 0.25, note: 'Folded sheet' }, { h: 5, color: '#fdeee9', s: [R(6, 58.5, 32, 15, { c: 5 })], soft: 1.6, note: 'Pillow' }],
});
const RW = 38, RH = 56, RDp = 20;
const robeFront = piece({
  id: 'robe-front', name: 'Wardrobe front', center: [RW / 2, 0], paint: K.mintDk, body: sum(R(2, 0, 5, 6), R(RW - 7, 0, 5, 6), R(0, 4, RW, RH - 8), Path([0, RH - 5], [['L', RW, RH - 5], ['A', 0, RH - 5, RW / 2, RH + 4]])),
  layers: [{ h: 1, color: K.mint, s: [R(2.4, 14, 16, 36, { c: 1 }), R(19.6, 14, 16, 36, { c: 1 }), R(2.4, 6, 33.2, 6.4, { c: 1 })], soft: 0.4, note: 'Doors and drawer' }, { h: 1.6, color: K.white, s: [petal(10.4, 40, 3), petal(27.6, 40, 3), heart(RW / 2, 53, 0.6)] }], domes: [{ color: K.butter, z: 0.8, h: 1.5, at: [[16.2, 30, 1.1], [21.8, 30, 1.1], [12, 9.2, 1], [26, 9.2, 1]] }],
});
const robeSide = piece({ id: 'robe-side', name: 'Wardrobe side', center: [RDp / 2 - T, 0], paint: K.mintDk, body: R(0, 3, RDp - 2 * T, RH - 6), layers: [{ h: 0.8, color: K.mint, s: [R(2, 8, RDp - 2 * T - 4, RH - 18, { c: 1 })] }] });
const robeTop = piece({ id: 'robe-top', name: 'Wardrobe top', t: 2, center: [RW / 2, RDp / 2 - T], paint: K.mintDk, body: R(0, 0, RW, RDp - 2 * T) });

// ── 욕실 ────────────────────────────────────────────────────
const tubPts = smooth([[2, 27], [4, 14], [10, 6], [30, 4.6], [50, 6], [57, 14], [60, 28]], { closed: false, k: 4 });
const tubSide = piece({ id: 'tub-side', name: 'Bathtub side', center: [31, 0], paint: K.white, edge: '#e6ded0', body: sum(P([...tubPts, [60, 28], [2, 27]]), Line([[0, 27.4], [62, 28.4]], 4), C(0.4, 27.6, 2.2), C(61.6, 28.4, 2.2), P([[12, 7], [18, 6], [16, 0], [11, 0]]), P([[44, 6], [50, 7], [51, 0], [46, 0]])), layers: [{ h: 0.8, color: K.blue, s: [Line([[5, 23], [57, 23.8]], 1.4)] }, { h: 0.9, color: K.butter, s: [P([[12, 5.4], [17.6, 4.8], [16, 0], [11, 0]]), P([[44.6, 4.8], [50, 5.4], [51, 0], [46, 0]]), petal(31, 14, 4.4)] }] });
const tubEnd = piece({ id: 'tub-end', name: 'Bathtub end', center: [11, 0], paint: K.white, edge: '#e6ded0', body: Path([0, 0], [['L', 22, 0], ['L', 22, 22], ['L', 0, 22]]), layers: [{ h: 0.8, color: K.blue, s: [R(0, 17.6, 22, 1.4)] }] });
const tubWater = piece({
  id: 'tub-water', name: 'Bubble bath', t: 3, rim: 0, edge: '#cfe3ee', center: [25, 10.7], paint: K.sky, body: R(0, 0, 50, 21.4),
  layers: [{ h: 2, color: '#f4fafd', s: (() => { const r = rng(2); return Array.from({ length: 16 }, () => C(5 + r() * 34, 4 + r() * 14, 2.4 + r() * 2.2)); })(), note: 'Foam' }], domes: [{ color: K.white, z: 1.6, h: 2.6, at: [[10, 8, 3.4], [18, 14, 3.8], [26, 8, 3.2], [34, 14, 3], [12, 16, 2.6], [28, 16, 2.4]] }],
});
const duck = piece({ id: 'duck', name: 'Rubber duck', t: 4, both: true, rim: 0.8, rimColor: '#e8b23c', edge: '#e8b23c', center: [6, 0], paint: '#f8cf4d', body: [P(smooth([[0.6, 4.4], [2.4, 0.6], [9, 0.4], [12, 3.6], [8, 5], [4, 4.6]], { k: 4 })), C(8.4, 7, 3)], layers: [{ h: 0.5, color: '#f0a83a', s: [P(smooth([[2.6, 3.4], [5.4, 1.4], [7.6, 2.8], [5, 4]], { k: 3 }))] }, { h: 0.7, color: K.ink, s: [C(9.2, 7.8, 0.55)] }, { h: 0.8, color: '#e8743a', s: [P([[10.4, 7.4], [12.8, 6.6], [10.4, 5.8]])] }] });
const basin = piece({ id: 'basin', name: 'Washbasin', t: 5, center: [14, 10], paint: K.white, edge: '#e6ded0', rim: 1, body: Path([0, 20], [['L', 28, 20], ['L', 28, 10], ['A', 0, 10, 14, 0]]), layers: [{ h: 0.5, color: K.sky, s: [`ellipse(18, 9, center: [14, 9.6])`] }, { h: 1.4, color: K.butter, s: [C(8, 17.4, 1.4), C(20, 17.4, 1.4), Line([[14, 18.4], [14, 12.6]], 2)] }] });
const pedestal = piece({ id: 'pedestal', name: 'Washbasin stand', t: 5, both: true, center: [9, 0], paint: K.white, edge: '#e6ded0', body: Path([1, 0], [['L', 17, 0], ['A', 13, 12, 14.4, 4], ['A', 16, 24, 13, 19], ['L', 2, 24], ['A', 5, 12, 5, 19], ['A', 1, 0, 3.6, 4]]), layers: [{ h: 0.6, color: K.blue, s: [Line([[9, 5], [9, 20]], 1.4)] }] });
const mirror = piece({ id: 'mirror', name: 'Mirror', t: 2, center: [12, 0], paint: K.butter, body: P(ringPts(12, 16, 12, 16, 48, (a) => 0.95 + 0.05 * Math.abs(Math.sin(6 * a)))), layers: [{ h: 0.6, color: '#dff0f6', s: [`ellipse(18.4, 25.6, center: [12, 16])`] }, { h: 0.9, color: K.white, s: [Line([[7, 18], [12, 25]], 1.4), Line([[7.6, 13], [15, 23.4]], 1)] }] });
const towel = piece({ id: 'towel', name: 'Towel rail', t: 2, center: [11, 0], paint: K.woodLt, body: sum(R(0, 24, 22, 2.4, { c: 1 }), R(3, 6, 16, 19)), layers: [{ h: 1.4, color: K.pink, s: [R(3, 6, 16, 20, { c: 0.6 })], soft: 0.4 }, { h: 1.8, color: K.white, s: [R(3, 9.6, 16, 1.6), R(3, 12.6, 16, 1)] }] });

// ── 지붕 ────────────────────────────────────────────────────
const TH = Math.atan2(RISE, W / 2), OV = 17, RL = (W / 2 + OV) / Math.cos(TH), RDZ = D + 22, PH = 90 - (TH * 180) / Math.PI;
const shingles = (() => {
  const r = rng(8), by = [[], [], []], step = 17, w = 13;
  for (let j = Math.ceil(RL / step) - 1; j >= 0; j--) for (let i = -1; i * w < RDZ; i++) { const x = i * w + (j % 2 ? w / 2 : 0), y = j * step; by[Math.floor(r() * 3)].push(Path([x + 0.5, y + step - 0.7], [['L', x + 0.5, y + 6], ['A', x + w - 0.5, y + 6, x + w / 2, y + 0.4], ['L', x + w - 0.5, y + step - 0.7]])); }
  return by;
})();
const roofBody = sum(R(0, 0, RDZ, RL), Array.from({ length: 13 }, (_, i) => C(6 + i * ((RDZ - 12) / 12), 0.6, 5.4)));
const roof = (id) => piece({
  id, name: id === 'roof-l' ? 'Left roof' : 'Right roof', center: [RDZ / 2, RL / 2], paint: K.roofDk, body: roofBody,
  layers: [{ h: 1, color: K.roof, s: shingles[0], clip: 0.5, note: 'Shingles' }, { h: 1, color: K.roofLt, s: shingles[1], clip: 0.5, note: 'Shingles' }, { h: 1, color: '#cd5f4b', s: shingles[2], clip: 0.5, note: 'Shingles' }],
  back: { paint: K.cream, layers: [{ h: 0.6, color: K.white, s: Array.from({ length: 11 }, (_, i) => R(2 + i * 13.6, 24, 12.6, RL - 34)), note: 'Ceiling boards' }] },
});
const roofs = { l: roof('roof-l'), r: roof('roof-r') };
const crest = piece({ id: 'crest', name: 'Ridge crest', t: 3, both: true, center: [RDZ / 2, 0], paint: K.cream, body: [R(0, 0, RDZ, 7), ...Array.from({ length: 11 }, (_, i) => sub(C(8 + i * ((RDZ - 16) / 10), 8, 5.6), C(8 + i * ((RDZ - 16) / 10), 9, 2.4)))], layers: [{ h: 0.5, color: K.roofLt, s: [R(2, 2, RDZ - 4, 1.6)] }] });

// ── 굴뚝: 지붕 물매대로 밑이 잘린 앞뒤판, 옆판, 갓 ─────────────
const CX = 76, CWd = 26, slope = RISE / (W / 2), cb = { colors: ['#b85c45', '#c56b52', '#a94f3a'], bw: 9, bh: 5, hgt: 0.8 };
const chimB = bricks(0, 0, CWd, 57.4, { ...cb, seed: 3 }).map((q) => ({ ...q, clip: 0.4 }));
const chimF = piece({ id: 'chimney-front', name: 'Chimney front', t: 3, center: [CWd / 2, 0], paint: '#e6d2b8', body: P([[0, CWd * slope], [CWd, 0], [CWd, 58], [0, 58]]), layers: chimB, back: { paint: '#e6d2b8', layers: chimB } });
const chimS = (id, h) => piece({ id, name: `Chimney ${id.slice(-5)}`, t: 3, center: [10, 0], paint: '#e6d2b8', body: R(0, 0, 20, h), layers: bricks(0.3, 0, 19.4, h - 0.6, { ...cb, seed: 5 }) });
const chimLow = chimS('chimney-right', 58), chimHi = chimS('chimney-inner', 58 - CWd * slope);
const chimCap = piece({ id: 'chimney-cap', name: 'Chimney cap', center: [16, 16], paint: K.creamSh, rim: 0.8, body: R(0, 0, 32, 32, { c: 2 }), holes: [C(10, 16, 4), C(22, 16, 4)], layers: [{ h: 0.8, color: K.cream, s: [sub(R(3, 3, 26, 26, { c: 1 }), C(10, 16, 4), C(22, 16, 4))] }, { h: 6, color: K.roofLt, s: [sub(C(10, 16, 5.6), C(10, 16, 4)), sub(C(22, 16, 5.6), C(22, 16, 4))], note: 'Chimney pots' }] });
const vane = piece({
  id: 'vane', name: 'Weather vane', t: 2, both: true, rim: 0.3, center: [20, 0], paint: K.woodDk,
  body: [R(18.9, 0, 2.2, 22), R(3, 20, 34, 2.2), P([[36, 17], [43, 21.1], [36, 25.2]]), P([[-1, 17], [5, 21.1], [-1, 25.2], [1.4, 21.1]]), P(smooth([[11, 24.6], [9.4, 32], [13.6, 30.4], [19, 28.8], [24, 30], [25.6, 35], [28.6, 35.4], [30.8, 32], [28, 29], [26.6, 24.4], [20, 22], [14, 22]], { k: 3 })), C(20, 6, 2.6)],
  layers: [{ h: 0.6, color: K.butter, s: [P(smooth([[13, 25], [12, 29.4], [18.6, 27], [24.6, 28], [25, 25], [20, 23.4]], { k: 3 }))] }, { h: 0.7, color: K.roof, s: [C(27.8, 35.4, 1.5), P([[30, 33.4], [33.4, 32.6], [30, 31.6]])] }],
});

// ── 마당: 울타리, 우체통, 나무 두 그루 ────────────────────────
const fence = piece({ id: 'fence', name: 'Picket fence', t: 2.5, both: true, center: [50, 0], paint: K.white, body: [R(0, 6, 100, 3), R(0, 17, 100, 3), ...Array.from({ length: 11 }, (_, i) => P([[0.6 + i * 9.4, 0], [6.4 + i * 9.4, 0], [6.4 + i * 9.4, 22], [3.5 + i * 9.4, 26], [0.6 + i * 9.4, 22]]))], layers: [{ h: 0.5, color: K.creamSh, s: [R(1, 7, 98, 1), R(1, 18, 98, 1)] }] });
const gateSign = piece({
  id: 'mailbox', name: 'Name post', t: 3, center: [24, 0], paint: K.woodDk, body: [R(21.5, 0, 5, 26), Path([2, 22], [['L', 46, 22], ['A', 48, 24, 47.4, 22.6], ['L', 48, 36], ['A', 0, 36, 24, 43], ['L', 0, 24], ['A', 2, 22, 0.6, 22.6]])],
  layers: [{ h: 0.7, color: K.white, s: [Path([3, 24], [['L', 45, 24], ['L', 46, 35], ['A', 2, 35, 24, 41]])] }, { h: 1.4, color: K.roofDk, s: hangul('햇살 이층집', 8.4, 24, 26.6), note: 'Raised lettering' }, { h: 1.8, color: K.rose, s: [heart(24, 38.4, 0.4)] }],
});
const topiaryOut = [C(17, 36, 15), C(17, 56, 10.5), Line([[17, 12], [17, 30]], 4)];
const topiary = (id, hole) => piece({ id, name: 'Garden tree', t: 3, both: true, edge: G[0], rimColor: G[0], center: [17, 0], paint: G[1], body: topiaryOut, holes: [hole], layers: [{ h: 0.7, color: G[2], s: (() => { const r = rng(3); return Array.from({ length: 34 }, () => { const a = r() * 6.28, up = r() < 0.4, q = Math.sqrt(r()) * (up ? 8 : 12); return leaf(17 + Math.cos(a) * q, (up ? 56 : 36) + Math.sin(a) * q, 5.4, 3, r() * 360, 3); }); })(), clip: 0.6 }, { h: 0.6, color: K.wood, s: [R(15.4, 12, 3.2, 10)] }, { h: 1.3, color: K.white, s: [[10, 30], [24, 34], [16, 43], [13, 57], [21, 60], [20, 27]].map(([x, y]) => petal(x, y, 2.4)) }, { h: 1.8, color: K.butter, s: [[10, 30], [24, 34], [16, 43], [13, 57], [21, 60], [20, 27]].map(([x, y]) => C(x, y, 0.8)) }] });
const trees = [topiary('tree-a', R(15.4, 0, 3.2, 38)), topiary('tree-b', R(15.4, 38, 3.2, 40))], potT = pot('pot-tree', 22, 17, 17, { t: 2, col: K.roof, rim: K.roofLt });

// ── 마당 고양이 ──────────────────────────────────────────
const catOut = [P(smooth([[7, 0], [23, 0], [24.4, 8], [21, 17], [17.6, 22], [11.4, 22], [8, 15], [6, 7]], { k: 4 })), C(14.4, 26, 7.4), P([[7.8, 28], [8.4, 37], [14, 32.6]]), P([[21, 28], [20.4, 37], [14.8, 32.6]]), Line(smooth([[21, 2.4], [30, 2], [34, 8], [30.6, 13], [28, 10.4]], { closed: false, k: 5 }), 3.4)];
const cat = piece({ id: 'cat', name: 'Cat', t: 5, both: true, rim: 1, rimColor: '#c98245', edge: '#c98245', center: [15, 0], paint: '#e9a865', body: catOut,
  layers: [{ h: 0.7, color: '#fbeedd', s: [P(smooth([[10.4, 0.8], [18.6, 0.8], [18, 9], [14.6, 15], [11, 9]], { k: 3 })), `ellipse(9, 6, center: [14.4, 23.4])`, P([[9.4, 31], [9.6, 34.4], [12.2, 32.2]]), P([[19.4, 31], [19.2, 34.4], [16.6, 32.2]])] }, { h: 0.9, color: '#cd8444', s: [Line([[14.4, 33], [14.4, 30]], 1.2), Line([[11.8, 32.6], [12.2, 30.4]], 1), Line([[17, 32.6], [16.6, 30.4]], 1), Line([[21, 10], [24, 10.6]], 1.2), Line([[20.6, 13], [23, 13.8]], 1.2)], clip: 0.4 }, { h: 1.3, color: K.ink, s: [C(11.6, 26.6, 0.95), C(17.2, 26.6, 0.95)] }, { h: 1.4, color: K.rose, s: [P([[13.5, 24.8], [15.3, 24.8], [14.4, 23.7]]), Line([[9, 19.6], [20, 19.6]], 1.8)] }, { h: 1.9, color: K.butter, s: [C(14.4, 18.2, 1.4)] }] });

// ─────────────────────────────────────────────────────────────
const BACK = -D / 2 + T, wallZ = -D / 2 + T / 2, slopeAt = (x) => F2 + H2 + RISE * (1 - Math.abs(x) / (W / 2));
const roofPart = (s) => { const m = RL / 2; const c = [s * m * Math.cos(TH), F2 + H2 + RISE - m * Math.sin(TH), 0]; return [c[0] + s * Math.sin(TH) * (T / 2 + 0.9), c[1] + Math.cos(TH) * (T / 2 + 0.9), -1]; };
void vine; void planks; void GY;
const ST = [-58 + (SN * SR) / 2, T + 0.9, -43];
export default {
  id: 'house', title: '햇살 이층집', nameEn: 'Sunny two-storey dollhouse',
  frames: {}, sheets: { W: 250, D: 190 },
  parts: [
    { id: 'base', label: '바닥판', needs: [], pos: [0, T / 2, BZ0 + BD / 2], rot: [-90, 0, 0], pieces: [{ piece: base }] },
    { id: 'back-1', label: '1층 뒷벽', needs: ['base'], pos: [0, T + H1 / 2, wallZ], pieces: [{ piece: back1 }] },
    { id: 'left-1', label: '1층 왼쪽 벽', needs: ['back-1'], pos: [-W / 2 - T / 2, T + H1 / 2, 0], rot: [0, 90, 0], pieces: [{ piece: left1 }] },
    { id: 'right-1', label: '1층 오른쪽 벽', needs: ['back-1'], pos: [W / 2 + T / 2, T + H1 / 2, 0], rot: [0, 90, 0], pieces: [{ piece: right1 }] },
    { id: 'mid-1', label: '1층 가운데 벽', needs: ['back-1'], pos: [XP, T + H1 / 2, -1], rot: [0, 90, 0], pieces: [{ piece: mid1 }] },
    { id: 'stairs', label: '계단', needs: ['mid-1'], pos: ST, pieces: [
      { piece: stringer, pos: [0, 0, 15.5 - T / 2] }, { piece: stringer, pos: [0, 0, -15.5 + T / 2] },
      ...Array.from({ length: SN }, (_, i) => ({ piece: tread, pos: [-(SN * SR) / 2 + (i + 0.5) * SR - 0.6, (i + 1) * SH - 3 + 1.5, 0], rot: [-90, 0, 90] })), { piece: banister, pos: [0, 0, 15.5 + 1.5] }] },
    { id: 'sofa', label: '소파', needs: ['left-1'], pos: [-101, T + 0.9, BACK + 21], pieces: [
      { piece: sofaBack, pos: [0, 0, -12] }, { piece: sofaArm, pos: [-34, 0, 2], rot: [0, 90, 0] }, { piece: sofaArm, pos: [34, 0, 2], rot: [0, 90, 0] }, { piece: sofaFront, pos: [0, 0, 14] }, { piece: sofaSeat, pos: [0, 15.5, 4], rot: [-90, 0, 0] }, { piece: pil[0], pos: [-21, 28, -2], rot: [-18, 14, 0] }, { piece: pil[1], pos: [20, 28, -2], rot: [-18, -12, 0] }] },
    { id: 'living', label: '러그와 스탠드', needs: ['sofa'], pos: [0, T + 0.9, 0], pieces: [
      { piece: rug, pos: [-84, 0.8, 24], rot: [-90, 0, 0] }, { piece: lamps[0], pos: [-126, 0, 8], rot: [0, 20, 0] }, { piece: lamps[1], pos: [-126, 0, 8], rot: [0, 110, 0] }, ...stool(-84, 1.5, 24, 15), ...potS(-84, 22.6, 24, 10), { piece: fern, pos: [-84, 32, 24], rot: [0, 50, 0] }, { piece: fern, pos: [-84, 32, 24], rot: [0, 140, 0] }] },
    { id: 'kitchen', label: '조리대와 오븐', needs: ['mid-1'], pos: [88, T + 0.9, BACK + 1.8], pieces: [
      { piece: counterFront, pos: [0, KH / 2, KD - T / 2] }, { piece: counterSide, pos: [-KW / 2 + T / 2, KH / 2, (KD - T) / 2], rot: [0, -90, 0] }, { piece: counterSide, pos: [KW / 2 - T / 2, KH / 2, (KD - T) / 2], rot: [0, 90, 0] },
      { piece: counterTop, pos: [0, KH + 1.5, KD / 2 + 1], rot: [-90, 0, 0] }, { piece: kettle, pos: [-10, KH + 4.4, 9], rot: [0, 20, 0] }, { piece: tap, pos: [33, KH + 3.4, 6], rot: [0, -90, 0] }] },
    { id: 'dining', label: '식탁과 의자', needs: ['kitchen'], pos: [84, T + 0.9, 26], pieces: [
      { piece: dineLeg, pos: [-18, 0, 0], rot: [0, 90, 0] }, { piece: dineLeg, pos: [18, 0, 0], rot: [0, 90, 0] }, { piece: dineRail, pos: [0, 17, 0] }, { piece: dineTop, pos: [0, 27.5, 0], rot: [-90, 0, 0] },
      { piece: cakes[0], pos: [0, 29.9, 0], rot: [0, 25, 0] }, { piece: cakes[1], pos: [0, 29.9, 0], rot: [0, 115, 0] }, ...stool(-41, 0, 6, 10), ...stool(41, 0, -4, 30)] },
    { id: 'floor-2', label: '2층 바닥', needs: ['right-1', 'stairs', 'living', 'dining'], pos: [0, T + H1 + T / 2, 2.5], rot: [-90, 0, 0], pieces: [{ piece: floor2 }] },
    { id: 'back-2', label: '2층 뒷벽', needs: ['floor-2'], pos: [0, F2, wallZ], pieces: [{ piece: back2 }] },
    { id: 'left-2', label: '2층 왼쪽 벽', needs: ['back-2'], pos: [-W / 2 - T / 2, F2 + H2 / 2, 0], rot: [0, 90, 0], pieces: [{ piece: left2 }] },
    { id: 'right-2', label: '2층 오른쪽 벽', needs: ['back-2'], pos: [W / 2 + T / 2, F2 + H2 / 2, 0], rot: [0, 90, 0], pieces: [{ piece: right2 }] },
    { id: 'mid-2', label: '2층 가운데 벽과 난간', needs: ['back-2'], pos: [0, F2 + 0.6, 0], pieces: [{ piece: mid2, pos: [XP, 0, -1], rot: [0, 90, 0] }, { piece: landing, pos: [-30, 0, -23.4] }] },
    { id: 'bed', label: '침대', needs: ['left-2'], pos: [-108, F2 + 0.6, 0], pieces: [
      { piece: headboard, pos: [0, 0, BACK + 5] }, { piece: footboard, pos: [0, 0, BACK + 5 + 80] }, { piece: bedSide, pos: [-20.5, 5, BACK + 45], rot: [0, -90, 0] }, { piece: bedSide, pos: [20.5, 5, BACK + 45], rot: [0, 90, 0] }, { piece: mattress, pos: [0, 17.4, BACK + 45], rot: [-90, 0, 0] }] },
    { id: 'wardrobe', label: '옷장', needs: ['mid-2'], pos: [-42, F2 + 0.6, 36], rot: [0, 24, 0], pieces: [
      { piece: robeFront, pos: [0, 0, RDp / 2 - T / 2] }, { piece: robeFront, pos: [0, 0, -RDp / 2 + T / 2], rot: [0, 180, 0] }, { piece: robeSide, pos: [-RW / 2 + T / 2, 0, 0], rot: [0, -90, 0] }, { piece: robeSide, pos: [RW / 2 - T / 2, 0, 0], rot: [0, 90, 0] }, { piece: robeTop, pos: [0, RH - 2, 0], rot: [-90, 0, 0] }] },
    { id: 'tub', label: '욕조', needs: ['right-2'], pos: [100, F2 + 0.6, BACK + 24], pieces: [
      { piece: tubSide, pos: [0, 0, 13] }, { piece: tubSide, pos: [0, 0, -13], rot: [0, 180, 0] }, { piece: tubEnd, pos: [-25, 5, 0], rot: [10, 0, 0], ry: -90 }, { piece: tubEnd, pos: [25, 5, 0], rot: [10, 0, 0], ry: 90 }, { piece: tubWater, pos: [0, 22, 0], rot: [-90, 0, 0] }, { piece: duck, pos: [16, 23.4, 2], rot: [0, -25, 0] }] },
    { id: 'wash', label: '세면대와 거울', needs: ['mid-2'], pos: [42, F2 + 0.6, BACK], pieces: [
      { piece: pedestal, pos: [0, 0, 12] }, { piece: basin, pos: [0, 26.5, 11.6], rot: [-90, 0, 0] }, { piece: mirror, pos: [0, 42, 2] }, { piece: towel, pos: [94, 22, 60], rot: [0, -90, 0] }] },
    { id: 'roof-left', label: '왼쪽 지붕', needs: ['bed', 'wardrobe', 'tub', 'wash'], pos: roofPart(-1), rot: [0, 0, -PH], pieces: [{ piece: roofs.l, rot: [0, -90, 0] }] },
    { id: 'roof-right', label: '오른쪽 지붕', needs: ['bed', 'wardrobe', 'tub', 'wash'], pos: roofPart(1), rot: [0, 0, PH], pieces: [{ piece: roofs.r, rot: [0, 90, 0] }] },
    { id: 'chimney', label: '굴뚝과 용마루', needs: ['roof-left', 'roof-right'], pos: [0, 0, 0], pieces: [
      { piece: crest, pos: [0, slopeAt(0) + 4, -1], rot: [0, 90, 0] }, { piece: vane, pos: [0, slopeAt(0) + 17, 66], rot: [0, -20, 0] },
      ...(() => { const y = slopeAt(CX + CWd / 2) + (T + 2) / Math.cos(TH), z = -22; return [{ piece: chimF, pos: [CX, y, z + 11.5] }, { piece: chimF, pos: [CX, y, z - 11.5] }, { piece: chimLow, pos: [CX + CWd / 2 - 1.5, y + 0.4, z], rot: [0, 90, 0] }, { piece: chimHi, pos: [CX - CWd / 2 + 1.5, y + CWd * slope, z], rot: [0, -90, 0] }, { piece: chimCap, pos: [CX, y + 60, z], rot: [-90, 0, 0] }]; })()] },
    { id: 'garden', label: '울타리와 나무', needs: ['base'], pos: [0, T + 0.4, 0], pieces: [
      { piece: fence, pos: [-104, 0, 104] }, { piece: fence, pos: [-2.5, 0, 104] }, { piece: gateSign, pos: [118, 0, 100], rot: [0, 12, 0] }, ...potT(-142, 0, 82, 0), { piece: trees[0], pos: [-142, 4, 82], rot: [0, 35, 0] }, { piece: trees[1], pos: [-142, 4, 82], rot: [0, 125, 0] }] },
    { id: 'cat', label: '마당 고양이', needs: ['chimney'], pos: [30, T + 1.2, 86], pieces: [{ piece: cat, rot: [0, 14, 0] }] },
  ],
};
