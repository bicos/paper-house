// KIT-02 · 크리스마스 합판 방 (단위 mm, 방 안쪽 바닥 윗면 y = 4)
import { T, piece, R, C, P, Path, Line, Slot, sum, sub, and, rng, smooth, place, leaf, within, ringPts, starPts } from './lib.mjs';
import { planks, floorboards, bricks, wainscot, windowSet, garland, bow, bowPts, flake, scallop } from './art.mjs';

const K = {
  plank: ['#d2a269', '#c8965c', '#dbb07a', '#bf8a50'], gap: '#6e4a2b',
  boards: ['#a4693c', '#965c32', '#b17747', '#8a532c'],
  brick: ['#b04e36', '#bd5e42', '#a0432e', '#c46d4e'], mortar: '#e2cdb2',
  wood: '#8f5d36', woodLt: '#b98452', woodDk: '#5f3a20',
  green: '#3b7a48', greenDk: '#27573a', greenLt: '#5f9a58', red: '#bb3a30', redDk: '#8c2620', gold: '#e3b04b', cream: '#f6ead2',
};
const G3 = [K.green, K.greenDk, K.greenLt];
const FW = 310, FD = 230, H = 210;
const BACK = -FD / 2 + T, LEFT = -FW / 2 + T; // 벽 안쪽 면
const lapUp = (cx, h, t = T) => R(cx - t / 2 - 0.1, -10, t + 0.2, h + 10);
const lapDn = (cx, y, t = T) => R(cx - t / 2 - 0.1, y, t + 0.2, 200);

// ── 바닥, 벽 (벽 아래 돌기가 바닥 홈에, 옆벽 돌기가 뒷벽 홈에 끼워짐) ──
const backTabs = [38, 143, 248], sideTabs = [30, 172], fingers = [30, 95, 160];
const hearth = [107, FD - 40 - T, 100, 40];
const floor = piece({
  id: 'floor', name: 'Floor', center: [FW / 2, FD / 2], paint: K.woodDk,
  body: sub(R(0, 0, FW, FD), backTabs.map((x) => R(x - 0.15, FD - T, 24.3, 10)), sideTabs.map((y) => R(-5, y - 0.15, 5 + T, 24.3))),
  layers: [
    ...floorboards(T, 1, FW - T - 1, FD - T - 1, { colors: K.boards, seed: 5, avoid: [hearth] }),
    ...bricks(...hearth, { colors: K.brick, seed: 9, bw: 20, bh: 10, hgt: 1.1 }),
    { h: 1.6, color: K.woodDk, s: [sub(R(hearth[0] - 3, hearth[1] - 3, hearth[2] + 6, hearth[3] + 3), R(...hearth))], note: 'Hearth border' },
  ],
});

const W1 = windowSet(220, 92, 66, 68, 3, 3, 3.6, { frame: K.wood, dark: K.woodDk, light: K.cream });
const g1 = garland(8, 108, 186, 13, { seed: 3, greens: G3, berry: K.red, gold: K.gold, bows: [0.02, 0.98] });
const g2 = garland(206, 300, 190, 9, { seed: 4, greens: G3, berry: K.red, gold: K.gold, bows: [0.5] });
const chimney = [117, 0, 80, H - 9];
const wallBack = piece({
  id: 'wall-back', name: 'Back wall', center: [FW / 2, H / 2], paint: K.gap,
  body: sub(sum(R(0, 0, FW, H), backTabs.map((x) => R(x, -T, 24, T + 1))), fingers.map((y) => R(-5, y - 0.15, 5 + T, 24.3))),
  holes: W1.holes,
  layers: [
    ...planks(T, 55, FW - T, 146, { colors: K.plank, seed: 8, avoid: [chimney, W1.zone] }),
    ...wainscot(T, 0, FW - T, 55, { base: K.woodDk, frame: K.wood, panel: K.woodLt, cap: K.woodDk, avoid: [chimney] }),
    { h: 0.7, color: K.mortar, s: [sub(R(...chimney), Path([134, -1], [['L', 180, -1], ['L', 180, 32], ['A', 134, 32, 157, 48]]))], note: 'Chimney mortar' },
    { h: 0.3, color: '#2b1a14', s: [Path([134, 0], [['L', 180, 0], ['L', 180, 32], ['A', 134, 32, 157, 48]])], note: 'Soot in the firebox' },
    ...bricks(...chimney, { colors: K.brick, seed: 4, hgt: 1.7, skip: (x, y, w, h) => y < 50 && x + w > 132 && x < 182 }),
    ...W1.layers,
    { h: 2.2, color: K.wood, s: [R(0, H - 9, FW, 9)], note: 'Crown moulding' },
    { h: 3.6, color: K.woodDk, s: [R(0, H - 4, FW, 4)], note: 'Crown moulding, top' },
    ...g1.layers, ...g2.layers,
  ],
  domes: [...g1.domes, ...g2.domes],
});

const LW = FD - T;
const W2 = windowSet(72, 88, 84, 70, 4, 3, 3.6, { frame: K.wood, dark: K.woodDk, light: K.cream });
const g3 = garland(58, 170, 188, 10, { seed: 6, greens: G3, berry: K.red, gold: K.gold, bows: [0.02, 0.5, 0.98] });
const val = (x0, x1, y, h, m) => { // 물결 커튼
  const w = (x1 - x0) / m, seg = [['L', x1, y]];
  for (let i = m; i > 0; i--) seg.push(['A', x0 + (i - 1) * w, y - h + 4, x0 + (i - 0.5) * w, y - h]);
  return Path([x0, y], [seg[0], ['L', x1, y - h + 4], ...seg.slice(1)]);
};
const wallLeft = piece({
  id: 'wall-left', name: 'Left wall', center: [LW / 2, H / 2], paint: K.gap,
  body: sum(R(0, 0, LW, H), sideTabs.map((x) => R(x, -T, 24, T + 1)), fingers.map((y) => R(LW - 1, y, T + 1, 24))),
  holes: W2.holes,
  layers: [
    ...planks(0, 55, LW, 146, { colors: K.plank, seed: 12, avoid: [W2.zone] }),
    ...wainscot(0, 0, LW, 55, { base: K.woodDk, frame: K.wood, panel: K.woodLt, cap: K.woodDk }),
    ...W2.layers,
    { h: 3, color: K.red, s: [val(70, 158, 160, 17, 8)], note: 'Curtain valance' },
    { h: 3.5, color: K.cream, s: [Array.from({ length: 8 }, (_, i) => C(75.5 + i * 11, 147.5, 1.5)), Array.from({ length: 7 }, (_, i) => C(81 + i * 11, 153, 1.1))], note: 'Curtain dots' },
    { h: 2.2, color: K.wood, s: [R(0, H - 9, LW, 9)], note: 'Crown moulding' },
    { h: 3.6, color: K.woodDk, s: [R(0, H - 4, LW, 4)], note: 'Crown moulding, top' },
    ...g3.layers,
  ],
  domes: g3.domes,
});

// ── 러그 ────────────────────────────────────────────────────
const el = (kx, ky = kx) => P(ringPts(76, 51, 74 * kx, 49 * ky, 60));
const rug = piece({
  id: 'rug', name: 'Braided rug', t: 2, center: [76, 51], body: scallop(76, 51, 77, 52, 34, 0.028), paint: K.redDk,
  layers: [
    { h: 0.8, color: K.cream, s: [sub(el(0.95), el(0.88))] }, { h: 1, color: K.green, s: [sub(el(0.87), el(0.78))] },
    { h: 0.8, color: K.cream, s: [sub(el(0.77), el(0.72))] }, { h: 1, color: K.red, s: [el(0.71)] },
    { h: 1.5, color: K.cream, s: [flake(76, 51, 19, 2), flake(42, 51, 8, 1.3), flake(110, 51, 8, 1.3)] },
    { h: 1.5, color: K.gold, s: [ringPts(76, 51, 74 * 0.61, 49 * 0.61, 16).map(([x, y]) => C(x, y, 1.6))] },
  ],
});

// ── 벽난로: 앞판 + 옆판 2 + 선반 + 장작 ─────────────────────
const MW = 104, MH = 78, MD = 17;
const arch = (d = 0) => Path([MW / 2 - 25 + d, -1], [['L', MW / 2 + 25 - d, -1], ['L', MW / 2 + 25 - d, 28], ['A', MW / 2 - 25 + d, 28, MW / 2, 49 - d]]);
const vouss = Array.from({ length: 11 }, (_, i) => { // 아치 벽돌
  const cx = MW / 2, cy = 17.5, a = 25 + i * 13, w = 5.4;
  return P(place([[27.6 + Math.abs(i - 5) * 0.1, -w / 2], [36.5, -w * 0.62], [36.5, w * 0.62], [27.6 + Math.abs(i - 5) * 0.1, w / 2]], cx, cy + 4, a));
});
const mantelFront = piece({
  id: 'mantel-front', name: 'Fireplace front', center: [MW / 2, MH / 2], paint: K.mortar,
  body: sub(R(0, 0, MW, MH), arch()),
  layers: [
    ...bricks(1, 1, MW - 2, 58, { colors: K.brick, seed: 21, bw: 14, hgt: 1.2, skip: (x, y, w, h) => Math.hypot(Math.max(Math.abs(x + w / 2 - MW / 2) - w / 2, 0), Math.max(y - 21, 0)) < 38 && (y > 26 || Math.abs(x + w / 2 - MW / 2) - w / 2 < 26) }),
    { h: 1.9, color: '#c97a56', s: vouss, note: 'Arch bricks', soft: 0.4 },
    { h: 2.8, color: K.cream, s: [P([[MW / 2 - 4, 48], [MW / 2 + 4, 48], [MW / 2 + 6, 60], [MW / 2 - 6, 60]])], soft: 0.6, note: 'Keystone' },
    { h: 1.6, color: K.wood, s: [R(0, 60, MW, 18)], note: 'Frieze' },
    { h: 2.4, color: K.woodDk, s: [R(0, 59, MW, 2.4), R(0, 75, MW, 3)] },
    { h: 2.4, color: K.gold, s: [flake(22, 68, 5, 1), flake(82, 68, 5, 1)], note: 'Gilded snowflakes' },
  ],
});
const mantelSide = piece({
  id: 'mantel-side', name: 'Fireplace side', center: [(MD - T) / 2, MH / 2], paint: K.mortar, body: R(0, 0, MD - T, MH),
  layers: [...bricks(0.5, 1, MD - T - 1, 58, { colors: K.brick, seed: 22, bw: 14, hgt: 1.2 }), { h: 1.6, color: K.wood, s: [R(0, 60, MD - T, 18)] }],
});
const mantelShelf = piece({
  id: 'mantel-shelf', name: 'Mantel shelf', center: [60, 15], paint: K.wood, body: R(0, 0, 120, 30, { c: [7, 7, 0.5, 0.5] }), rim: 1,
  layers: [{ h: 0.8, color: K.woodLt, s: [R(5, 5, 110, 23, { c: 4 })] }],
});
const log = (x, y, l, d, a) => Slot(place([[-l / 2, 0]], x, y, a)[0], place([[l / 2, 0]], x, y, a)[0], d);
const logs = piece({
  id: 'logs', name: 'Logs', t: 5, center: [22, 10], paint: '#7a4b2a',
  body: sum(log(22, 5, 32, 9, 0), log(22, 12, 24, 8, 14), log(23, 13, 24, 7, -18), R(6, 0, 4, 9), R(34, 0, 4, 9)),
  layers: [{ h: 0.8, color: '#a06a3e', s: [Line(place([[-13, 0], [13, 0]], 22, 5), 1.4), Line(place([[-9, 1], [9, 1]], 22, 12, 14), 1.2), Line(place([[-9, 0], [6, 0]], 23, 14, -18), 1.2)] },
    { h: 1.4, color: '#e0b27a', s: [C(5.8, 5, 3.2), C(38.2, 5, 3.2)] }, { h: 1.8, color: '#8a5a34', s: [C(5.8, 5, 1.3), C(38.2, 5, 1.3)] }],
});

// ── 양말 셋 ─────────────────────────────────────────────────
const sockPts = smooth([[4, 26], [13, 26], [13.4, 13], [17.5, 8.5], [18, 3.2], [14, 0.8], [8, 1.8], [3.6, 5], [3.4, 12]], { k: 4 });
const sock = (id, a, b, deco) => piece({
  id, name: `Stocking ${id.slice(-1)}`, t: 2.5, center: [10, 14], paint: a,
  body: sum(P(sockPts), R(2, 20, 13, 8, { c: 1.5 }), sub(C(8.5, 29.5, 2.6), C(8.5, 29.5, 1.3))),
  layers: [{ h: 1.4, color: b, s: [R(1.6, 20.5, 13.8, 7, { c: 1.8 })], soft: 0.5, note: 'Cuff' },
    { h: 0.8, color: b, s: [and(P(sockPts), C(17, 3, 5)), and(P(sockPts), C(2.4, 5.5, 4))], note: 'Toe and heel' }, ...deco],
});
const socks = [
  sock('sock-1', K.red, K.cream, [{ h: 0.9, color: K.gold, s: [flake(8.6, 14.5, 3.4, 0.8)] }]),
  sock('sock-2', K.green, K.cream, [{ h: 0.9, color: K.red, s: [R(3.4, 16.4, 10, 1.4), R(3.4, 12.6, 10, 1.4)] }]),
  sock('sock-3', K.cream, K.red, [{ h: 0.9, color: K.green, s: [P([[5, 11.5], [12, 11.5], [8.5, 18.5]])] }]),
];

// ── 리스 ────────────────────────────────────────────────────
const wr = rng(7);
const wreathLeaves = (rad, m, len, wid, da) => Array.from({ length: m }, (_, i) => { const a = (i / m) * 360 + da; const [x, y] = place([[rad, 0]], 24, 25, a)[0]; return leaf(x, y, len, wid, a + (i % 2 ? 62 : 118) + (wr() - 0.5) * 24, 4); });
const wreath = piece({
  id: 'wreath', name: 'Wreath', t: 3, center: [24, 25], paint: K.greenDk,
  body: sub(P(ringPts(24, 25, 21.5, 21.5, 72, (a) => 0.94 + 0.06 * Math.abs(Math.sin(9 * a)))), C(24, 25, 10)),
  layers: [
    { h: 0.9, color: K.green, s: wreathLeaves(17, 26, 8, 3.6, 0), clip: 0.3 }, { h: 1.6, color: K.greenLt, s: wreathLeaves(13.5, 22, 6.5, 3, 6), clip: 0.3 },
    ...bow(24, 9, 1.05, K.red),
  ],
  domes: [{ color: K.red, z: 1.2, h: 1.6, at: [20, 95, 150, 200, 330].map((a) => [...place([[16, 0]], 24, 25, a)[0], 1.8]) }, { color: K.gold, z: 1.2, h: 1.4, at: [55, 120, 175, 350].map((a) => [...place([[14, 0]], 24, 25, a)[0], 1.5]) }],
});

// ── 액자: 눈 덮인 오두막 ────────────────────────────────────
const pane = R(5, 5, 40, 28);
const frame = piece({
  id: 'frame', name: 'Picture frame', t: 3, center: [25, 19], paint: '#8fa9c9', body: R(0, 0, 50, 38, { c: 2 }),
  layers: [
    { h: 0.4, color: '#f3e3a6', s: [C(37, 27, 3)] },
    { h: 0.5, color: '#b9cbe2', s: [and(pane, `ellipse(50, 26, center: [12, 8])`), and(pane, `ellipse(44, 22, center: [40, 8])`)] },
    { h: 0.8, color: '#f7f6f1', s: [and(pane, `ellipse(70, 18, center: [25, 4])`)] },
    { h: 1.2, color: K.green, s: [[10.5, 9, 1], [16, 8, 0.8], [40, 9, 1.05]].map(([x, y, s]) => P(place([[-3.5, 0], [3.5, 0], [1.6, 4.4], [2.6, 4.4], [0, 10], [-2.6, 4.4], [-1.6, 4.4]], x, y, 0, s))) },
    { h: 1.4, color: K.red, s: [R(22.5, 8.5, 12, 7.5)] }, { h: 1.8, color: '#fbfaf5', s: [P([[20.5, 15.4], [36.5, 15.4], [28.5, 22]])] },
    { h: 1.9, color: K.gold, s: [R(24.5, 10.6, 2.8, 2.8), R(30, 10.6, 2.8, 2.8)] },
    { h: 2.2, color: K.wood, s: [sub(R(0.5, 0.5, 49, 37, { c: 1.8 }), R(5, 5, 40, 28))], soft: 0.6, note: 'Frame' },
    { h: 2.6, color: K.gold, s: [sub(R(4, 4, 42, 30), R(5, 5, 40, 28))], note: 'Gilt slip' },
  ],
});

// ── 수납장 ──────────────────────────────────────────────────
const CW = 84, CH = 46, CD = 30;
const door = (x, w) => Path([x, 10], [['L', x + w, 10], ['L', x + w, 33], ['A', x, 33, x + w / 2, 38]]);
const cabFront = piece({
  id: 'cab-front', name: 'Cabinet front', center: [CW / 2, CH / 2], paint: K.woodLt,
  body: sub(R(0, 0, CW, CH), Path([8, -1], [['L', 8, 1.5], ['A', 28, 5, 16, 5.8], ['L', CW - 28, 5], ['A', CW - 8, 1.5, CW - 16, 5.8], ['L', CW - 8, -1]])),
  layers: [
    { h: 0.7, color: K.wood, s: [sub(R(2, 7, CW - 4, 36, { c: 1 }), [5, 31.2, 57.4].map((x) => R(x, 9, 21.6, 32)))], note: 'Face frame' },
    { h: 1.3, color: K.greenDk, s: [5, 31.2, 57.4].map((x) => R(x + 0.5, 9.5, 20.6, 31, { c: 0.8 })), note: 'Doors' },
    { h: 1.9, color: K.green, s: [5, 31.2, 57.4].map((x) => door(x + 3.6, 14.4)), soft: 0.6, note: 'Door panels' },
  ],
  domes: [{ color: K.gold, z: 1.2, h: 1.8, at: [[23.6, 25, 1.4], [34, 25, 1.4], [60.2, 25, 1.4]] }],
});
const cabTop = piece({ id: 'cab-top', name: 'Cabinet top', center: [CW / 2 + 4, CD / 2 + 2], paint: K.wood, body: R(0, 0, CW + 8, CD + 4, { c: [6, 6, 0.5, 0.5] }), rim: 1, layers: [{ h: 0.6, color: K.woodLt, s: [R(4, 4, CW, CD - 2, { c: 4 })] }] });
const cabSide = piece({ id: 'cab-side', name: 'Cabinet side', center: [(CD - T) / 2, CH / 2], paint: K.woodLt, body: sub(R(0, 0, CD - T, CH), Path([5, -1], [['L', 5, 1], ['A', CD - T - 5, 1, (CD - T) / 2, 6], ['L', CD - T - 5, -1]])), layers: [{ h: 0.8, color: K.wood, s: [sub(R(2, 8, CD - T - 4, CH - 11), R(5.5, 11.5, CD - T - 11, CH - 18))] }] });

// ── 선물 상자: 앞뒤 + 옆 2 + 뚜껑 + 세운 리본 ────────────────
const GT = 2;
function giftBox(id, w, h, d, col, rib, deco) {
  const band = (W, HH, bw) => [{ h: 0.7, color: rib, s: [R(W / 2 - bw / 2, 0, bw, HH)], note: 'Ribbon' }];
  const dots = (W, HH) => (deco === 'dot' ? [{ h: 0.4, color: K.cream, s: [0.2, 0.5, 0.8].flatMap((v, j) => [0.12, 0.3, 0.7, 0.88].map((u) => C(W * u + (j % 2 ? 1 : 0), HH * v, 0.9))) }]
    : deco === 'stripe' ? [{ h: 0.4, color: K.cream, s: [0.14, 0.34, 0.66, 0.86].map((u) => R(W * u - 0.8, 0, 1.6, HH)) }] : [{ h: 0.4, color: K.gold, s: [flake(W * 0.22, HH * 0.6, Math.min(3, W * 0.13), 0.6), flake(W * 0.79, HH * 0.32, Math.min(3, W * 0.13), 0.6)] }]);
  const bw = Math.max(3, w * 0.15), b = bowPts(), s = Math.min(1.15, w / 21);
  const front = piece({ id: `${id}-front`, name: `${id} front`, t: GT, rim: 0.3, center: [w / 2, h / 2], paint: col, body: R(0, 0, w, h), layers: [...dots(w, h), ...band(w, h, bw)] });
  const side = piece({ id: `${id}-side`, name: `${id} side`, t: GT, rim: 0.3, center: [(d - 2 * GT) / 2, h / 2], paint: col, body: R(0, 0, d - 2 * GT, h), layers: [...dots(d - 2 * GT, h), ...band(d - 2 * GT, h, bw)] });
  const lid = piece({ id: `${id}-lid`, name: `${id} lid`, t: GT, rim: 0.4, center: [w / 2 + 1, d / 2 + 1], paint: col, body: R(0, 0, w + 2, d + 2, { c: 1 }), layers: [{ h: 0.7, color: rib, s: [R(w / 2 + 1 - bw / 2, 0, bw, d + 2), R(0, d / 2 + 1 - bw / 2, w + 2, bw)], note: 'Ribbon' }] });
  const loops = (k) => [P(place(b.right, 0, 0, 24, s * k)), P(place(b.left, 0, 0, -24, s * k))];
  const bw2 = piece({ id: `${id}-bow`, name: `${id} bow`, t: GT, rim: 0.3, both: true, center: [0, -1], paint: rib, body: sum(loops(1), C(0, 0.6, 2.4 * s)), holes: [P(place(b.right, 1.6 * s, 0.9 * s, 24, s * 0.42)), P(place(b.left, -1.6 * s, 0.9 * s, -24, s * 0.42))], layers: [{ h: 0.7, color: rib, s: [C(0, 0.6, 1.9 * s)] }] });
  return (x, y, z, ry) => {
    const at = (px, py, pz, r = [0, 0, 0]) => { const a = (ry * Math.PI) / 180; return { pos: [x + px * Math.cos(a) + pz * Math.sin(a), y + py, z - px * Math.sin(a) + pz * Math.cos(a)], rot: r, ry }; };
    return [
      { piece: front, ...at(0, h / 2, d / 2 - GT / 2) }, { piece: front, ...at(0, h / 2, -d / 2 + GT / 2, [0, 180, 0]) },
      { piece: side, ...at(w / 2 - GT / 2, h / 2, 0, [0, 90, 0]) }, { piece: side, ...at(-w / 2 + GT / 2, h / 2, 0, [0, -90, 0]) },
      { piece: lid, ...at(0, h + GT / 2, 0, [-90, 0, 0]) }, { piece: bw2, ...at(0, h + GT + 0.7, 0, [0, 0, 0]) },
    ];
  };
}
const giftA = giftBox('gift-a', 27, 20, 20, K.green, K.red, 'dot'), giftB = giftBox('gift-b', 18, 13, 16, K.gold, K.red, 'stripe'), giftC = giftBox('gift-c', 15, 24, 15, K.red, K.gold, 'flake');
const giftD = giftBox('gift-d', 32, 22, 26, K.red, K.gold, 'flake'), giftE = giftBox('gift-e', 22, 28, 20, K.cream, K.red, 'plain'), giftF = giftBox('gift-f', 24, 14, 20, K.green, K.gold, 'stripe');

// ── 책장 ────────────────────────────────────────────────────
const SW = 56, SH = 92, SD = 28;
const shelfBack = piece({
  id: 'shelf-back', name: 'Bookcase back', center: [SW / 2, SH / 2], paint: K.woodDk,
  body: sum(R(0, 0, SW, SH), Path([0, SH - 1], [['L', SW, SH - 1], ['L', SW, SH], ['A', 0, SH, SW / 2, SH + 11]])),
  layers: [{ h: 0.6, color: K.wood, s: [0, 1, 2, 3].map((i) => R(4.4 + i * 12, 3, 11.2, SH - 6)) }, { h: 1, color: K.wood, s: [Path([3, SH + 0.5], [['L', SW - 3, SH + 0.5], ['A', 3, SH + 0.5, SW / 2, SH + 9]])] }, { h: 1.8, color: K.gold, s: [P(starPts(SW / 2, SH + 4.6, 3.6, 1.6))] }],
});
const shelfSide = (left) => piece({
  id: left ? 'shelf-side-l' : 'shelf-side-r', name: left ? 'Bookcase side, left' : 'Bookcase side, right', center: [(SD - T) / 2, SH / 2], paint: K.wood,
  body: left ? Path([0, 0], [['L', SD - T, 0], ['L', SD - T, SH - 10], ['A', SD - T - 8, SH, SD - T - 2.4, SH - 2.6], ['L', 0, SH]])
    : Path([0, 0], [['L', SD - T, 0], ['L', SD - T, SH], ['L', 8, SH], ['A', 0, SH - 10, 2.4, SH - 2.6]]),
  layers: [{ h: 0.8, color: K.woodLt, s: [R(5, 8, SD - T - 10, 34, { c: 2 }), R(5, 48, SD - T - 10, 32, { c: 2 })] }],
});
const shelfBoard = piece({ id: 'shelf-board', name: 'Bookcase shelf', center: [(SW - 2 * T) / 2, (SD - T) / 2], paint: K.woodLt, body: R(0, 0, SW - 2 * T, SD - T), layers: [{ h: 0.4, color: K.wood, s: [R(0, 0, SW - 2 * T, 3)] }] });
function books(id, seed, w, hmax, extra) {
  const r = rng(seed), cols = [K.red, K.green, K.cream, '#34507e', K.gold, '#7d3040', '#5b7f86'], B = [], by = {}, bands = [];
  let x = 0, i = seed;
  while (x < w - 3) {
    const bw = Math.min(3.6 + r() * 3.4, w - x), bh = hmax * (0.72 + r() * 0.28), c = cols[i++ % cols.length];
    B.push(R(x, 0, bw + 0.05, bh, { c: 0.4 })); (by[c] ??= []).push(R(x + 0.25, 0.3, bw - 0.5, bh - 0.6, { c: 0.5 }));
    bands.push(R(x + 0.25, bh * 0.72, bw - 0.5, 1), R(x + 0.25, bh * 0.2, bw - 0.5, 0.8));
    x += bw;
  }
  return piece({ id, name: `Books ${id.slice(-1)}`, t: 5, rim: 0.3, center: [w / 2, 0], paint: '#efe2c8', body: sum(B, R(0, 0, w, hmax * 0.6)), layers: [...Object.entries(by).map(([color, s]) => ({ h: 0.9, color, s, soft: 0.35, note: 'Book spines' })), { h: 1.2, color: '#e9c987', s: bands, note: 'Gilt bands' }, ...(extra ?? [])] });
}
const books1 = books('books-1', 1, 46, 21), books2 = books('books-2', 5, 46, 19), books3 = books('books-3', 9, 30, 18);
const clock = piece({ id: 'clock', name: 'Mantel clock', t: 5, center: [7, 0], paint: K.wood, body: Path([0, 0], [['L', 14, 0], ['L', 14, 9], ['A', 0, 9, 7, 17]]), layers: [{ h: 0.8, color: K.cream, s: [C(7, 9, 4.8)] }, { h: 1.2, color: K.woodDk, s: [Line([[7, 12.4], [7, 9], [9.4, 7.8]], 0.8)] }, { h: 1.2, color: K.gold, s: [sub(C(7, 9, 5.6), C(7, 9, 4.8)), R(1.5, 0.8, 11, 1.4)] }] });

// ── 트리: 십자 2장(반턱맞춤) + 작은 날개 4장 + 받침 + 별 ─────
const TH = 136;
const TIER = [[14, 48, 58], [40, 40, 80], [64, 32, 101], [87, 24, 120], [107, 15.5, 135]]; // [밑, 반폭, 꼭대기]
const bez = (p, c, q, k) => Array.from({ length: k }, (_, i) => { const t = (i + 1) / k, u = 1 - t; return [u * u * p[0] + 2 * u * t * c[0] + t * t * q[0], u * u * p[1] + 2 * u * t * c[1] + t * t * q[1]]; });
function treeRight(s = 1) { // 오른쪽 윤곽: 꼭대기 → 밑동
  const out = [[0, TH]];
  for (let i = TIER.length - 1; i >= 0; i--) {
    const [yb, hw0, top] = TIER[i], hw = hw0 * s, x0 = i === TIER.length - 1 ? 0 : TIER[i + 1][1] * s * 0.5, y0 = i === TIER.length - 1 ? TH : TIER[i + 1][0] - 3;
    out.push(...bez([x0, y0], [x0 + (hw - x0) * 0.32, yb + (y0 - yb) * 0.34], [hw, yb + 1.5], 6));
    // 처진 가지 끝: 물결 세 번
    const xi = i ? hw * 0.5 : 6, m = 3;
    for (let j = 0; j < m; j++) { const a = hw + ((xi - hw) * j) / m, b = hw + ((xi - hw) * (j + 1)) / m; out.push(...bez([a, yb + 1.5 - (j ? 1.5 : 0)], [(a + b) / 2, yb - (j === m - 1 ? 4 : 5)], [b, yb - (j === m - 1 ? 3 : 0)], 4)); }
  }
  out.push([5.5, 14], [5.5, 0]);
  return out;
}
const treePts = (() => { const r = treeRight(); return [...r.map(([x, y]) => [x + 50, y]), ...r.slice(1).reverse().map(([x, y]) => [50 - x, y])]; })();
const treeOut = P(treePts);
const wingPts = (() => { const r = treeRight(0.86).filter(([, y]) => y < TH * 0.93 && y >= 14); return [[3.2, TH * 0.9], ...r.filter(([x]) => x > 3.4), [3.2, 15]]; })();
const onTree = (side) => ([x, y, r]) => within(side ? wingPts : treePts, x, y, r * 0.55) && (side || Math.abs(x - 50) > 4.5);
function treeDeco(seed, side = 0, s = 1, cx = 50) {
  const r = rng(seed), N1 = [], N2 = [], gold = [], dA = [], dB = [], dC = [];
  TIER.forEach(([yb, hw0], i) => {
    const hw = hw0 * s, m = Math.round(hw / 4.2);
    for (let j = side ? 0 : -m; j <= m; j++) {
      const u = (j / m) * hw * 0.88; if (side && u < 5) continue;
      N1.push(leaf(cx + u * 0.86, yb + 12 + (1 - Math.abs(j / m)) * 2, 12, 4.4, -90 + (j / m) * 38, 3));
      if (j % 2 === 0) N2.push(leaf(cx + u * 0.62, yb + 20 - Math.abs(j / m) * 3, 9.5, 3.6, -90 + (j / m) * 34, 3));
    }
    const a = side ? 0.15 : -0.92, g = Array.from({ length: 9 }, (_, k) => { const q = a + ((0.9 - a) * k) / 8; return [cx + q * hw * 0.84, yb + 7 + (1 - q * q) * 3 + q * 2.4]; });
    gold.push(Line(g, 1.5));
    for (let k = side ? 1 : 0; k < (side ? 3 : 5); k++) { const q = side ? 0.2 + k * 0.28 : -0.72 + k * 0.36; const hgt = yb + 5.4 + (1 - q * q) * 3 + ((k + i) % 2 ? 7 : -0.5); [dA, dB, dC][(k + i + seed) % 3].push([cx + q * hw * 0.84 + (r() - 0.5) * 2, hgt, 2.5 - i * 0.15]); }
  });
  return {
    layers: [{ h: 0.6, color: K.green, s: N1, clip: 0.6, note: 'Fir needles' }, { h: 1.1, color: K.greenLt, s: N2, clip: 0.6, note: 'Fir needles, upper' }, { h: 1.6, color: K.gold, s: gold, clip: 0.5, note: 'Tinsel' }],
    domes: [{ color: K.red, z: 0.8, h: 2.2, at: dA.filter(onTree(side)) }, { color: K.gold, z: 0.8, h: 2.2, at: dB.filter(onTree(side)), glow: true }, { color: K.cream, z: 0.8, h: 2.2, at: dC.filter(onTree(side)) }],
  };
}
const trunk = { h: 0.7, color: K.wood, s: [R(44.5, 0, 11, 13)] };
const tA = treeDeco(1), tB = treeDeco(2);
const treeA = piece({ id: 'tree-a', name: 'Fir tree A', both: true, edge: '#2f6a42', rimColor: '#2f6a42', center: [50, 0], paint: K.greenDk, body: treeOut, holes: [lapUp(50, TH / 2)], layers: [trunk, ...tA.layers], domes: tA.domes });
const treeB = piece({ id: 'tree-b', name: 'Fir tree B', both: true, edge: '#2f6a42', rimColor: '#2f6a42', center: [50, 0], paint: K.greenDk, body: treeOut, holes: [lapDn(50, TH / 2)], layers: [trunk, ...tB.layers], domes: tB.domes });
const wingOut = P(wingPts);
const tW = treeDeco(4, 1, 0.86, 0);
const treeWing = piece({ id: 'tree-wing', name: 'Fir tree wing', both: true, edge: '#2f6a42', rimColor: '#2f6a42', center: [0, 0], paint: K.greenDk, body: wingOut, layers: tW.layers, domes: tW.domes });
const treeFoot = piece({ id: 'tree-foot', name: 'Tree stand', center: [22, 22], paint: K.redDk, body: scallop(22, 22, 22, 22, 14, 0.06), holes: [sum(R(22 - 5.7, 22 - 2.15, 11.4, 4.3), R(22 - 2.15, 22 - 5.7, 4.3, 11.4))], layers: [{ h: 0.8, color: K.red, s: [sub(C(22, 22, 18), C(22, 22, 9))] }, { h: 1.2, color: K.cream, s: [sub(C(22, 22, 15), C(22, 22, 13.6)), ringPts(22, 22, 11.3, 11.3, 8).map(([x, y]) => C(x, y, 0.9))] }] });
const star = piece({ id: 'star', name: 'Tree star', t: 3, both: true, center: [13, 13], paint: '#c98f2e', body: P(starPts(13, 13, 13, 6), { c: 0.8 }), layers: [{ h: 1.4, color: K.gold, s: [P(starPts(13, 13, 10.8, 4.8), { c: 0.6 })], soft: 0.8 }, { h: 2, color: '#f8dd8e', s: [P(starPts(13, 13, 5.6, 2.5))] }] });

// ── 둥근 테이블 ─────────────────────────────────────────────
const LH = 50;
const legR = [[6, LH], [8, LH - 2.4], [5, LH - 7], [3.6, 38], [5.8, 32], [6.4, 27], [4, 21], [4.6, 16], [9, 12.6], [16, 10], [21, 5], [24, 3.6], [26, 1.8], [25, 0]];
const legOut = (() => { const s = smooth(legR, { closed: false, k: 3 }); return P([...s.map(([x, y]) => [27 + x, y]), [27 + 20, 0], [27 + 13, 5.4], [27 + 5, 8], [27 - 5, 8], [27 - 13, 5.4], [7, 0], ...s.slice().reverse().map(([x, y]) => [27 - x, y])]); })();
const legLay = [{ h: 0.7, color: K.woodLt, s: [Line([[27, 14], [27, 23]], 2.4), C(27, 29.5, 3), Line([[27, 36], [27, 44]], 2.2)] }];
const legA = piece({ id: 'leg-a', name: 'Table leg A', both: true, center: [27, 0], paint: K.wood, body: legOut, holes: [lapUp(27, 28)], layers: legLay });
const legB = piece({ id: 'leg-b', name: 'Table leg B', both: true, center: [27, 0], paint: K.wood, body: legOut, holes: [lapDn(27, 28)], layers: legLay });
const doily = P(ringPts(34, 34, 23, 23, 96, (a) => 0.9 + 0.1 * Math.abs(Math.sin(8 * a))));
const tableTop = piece({
  id: 'table-top', name: 'Table top', center: [34, 34], paint: K.woodLt, rim: 1, body: C(34, 34, 33),
  layers: [{ h: 0.3, color: K.wood, s: [sub(C(34, 34, 30.5), C(34, 34, 29.3))] }, { h: 0.8, color: K.cream, s: [sub(doily, ringPts(34, 34, 18.4, 18.4, 16).map(([x, y]) => C(x, y, 1.1)), ringPts(34, 34, 13.5, 13.5, 12).map(([x, y]) => C(x, y, 0.8)))], note: 'Lace doily' }, { h: 1, color: K.red, s: [sub(C(34, 34, 16.6), C(34, 34, 15.7))] }],
});

// ── 양초와 쿠키 ─────────────────────────────────────────────
const candleOut = Path([5, 0], [['L', 11, 0], ['L', 11, 17], ['L', 9, 17.5], ['A', 8, 26, 11.4, 20.4], ['A', 7, 17.5, 4.8, 20.4], ['L', 5, 17]]);
const candleL = [{ h: 0.4, color: '#e6d3ac', s: [Line([[6.4, 16], [6.4, 11]], 1), Line([[9.4, 16.4], [9.4, 13]], 1)] }, { h: 0.7, color: '#ffb83d', s: [P(smooth([[8, 25], [10, 20.6], [8, 18], [6.2, 20.6]], { k: 3 }))] }, { h: 1, color: '#fff0b0', s: [P(smooth([[8, 22.6], [9, 20.2], [8, 18.6], [7, 20.2]], { k: 3 }))] }];
const candleA = piece({ id: 'candle-a', name: 'Candle A', t: 2, both: true, rim: 0.3, rimColor: '#d9c08e', center: [8, 0], paint: K.cream, body: candleOut, holes: [lapUp(8, 9, 2)], layers: candleL });
const candleB = piece({ id: 'candle-b', name: 'Candle B', t: 2, both: true, rim: 0.3, rimColor: '#d9c08e', center: [8, 0], paint: K.cream, body: candleOut, holes: [lapDn(8, 9, 2)], layers: candleL });
const saucer = piece({ id: 'saucer', name: 'Candle holder', t: 2, center: [9, 9], paint: '#c08a2c', body: sum(C(9, 9, 8), sub(C(18.4, 9, 3), C(18.4, 9, 1.5))), layers: [{ h: 0.8, color: K.gold, s: [sub(C(9, 9, 7), C(9, 9, 4.6))] }] });
const ginger = (x, y, a, s) => { const q = (u, v) => place([[u, v]], x, y, a, s)[0]; return sum(C(...q(0, 4), 2.1 * s), Slot(q(-3.6, 1.2), q(3.6, 1.2), 2.2 * s), Slot(q(0, 1), q(-2.2, -4), 2.6 * s), Slot(q(0, 1), q(2.2, -4), 2.6 * s)); };
const cookies = piece({
  id: 'cookies', name: 'Cookie plate', t: 2, center: [12, 12], paint: '#e9f0ee', body: C(12, 12, 11.5), layers: [
    { h: 0.5, color: K.green, s: [sub(C(12, 12, 10.6), C(12, 12, 9.6))] }, { h: 1.6, color: '#a8683a', s: [ginger(8.4, 13.4, 16, 0.95), P(starPts(16.6, 15.8, 4.2, 2.1, 5, 0.4), { c: 0.4 }), C(15.8, 7.2, 3.1)], soft: 0.3 },
    { h: 2.1, color: K.cream, s: [Line(place([[-1.1, 1.8], [1.1, 1.8]], 8.4, 13.4, 16), 0.6), Line(place([[-1, -0.4], [1, -0.4]], 8.4, 13.4, 16), 0.6), C(16.6, 15.8, 1.2)] }, { h: 2, color: K.red, s: [C(15, 8, 0.7), C(16.9, 7.6, 0.7), C(15.7, 6, 0.7)] }],
});

// ── 흔들의자 ────────────────────────────────────────────────
const curve = (pts, w) => Line(smooth(pts, { closed: false, k: 4 }), w);
const chairLines = { rock: [[-1, 14.5], [14, 5.6], [33, 2.6], [52, 6], [69, 16.5]], post: [[50, 6], [51.5, 28], [55, 56], [64, 90]], leg: [[15, 6], [12.4, 28], [14, 55]], arm: [[6, 51.6], [14, 56.8], [34, 55.4], [56, 58]], rail: [[11, 31], [33, 30], [53, 30]] };
const chairSide = piece({
  id: 'chair-side', name: 'Rocking chair side', both: true, center: [32, 43], paint: K.wood,
  body: sum(curve(chairLines.rock, 5), C(-1, 14.5, 2.9), C(69, 16.5, 2.9), curve(chairLines.post, 5.6), C(64, 90, 3.7), curve(chairLines.leg, 5.2), curve(chairLines.arm, 5), C(6.4, 51, 4.2), curve(chairLines.rail, 6), Line([[14, 17], [51, 17]], 3.6), [22, 31, 40].map((x) => sum(Line([[x, 31], [x + 0.6, 56]], 2.4), C(x + 0.3, 43, 2.3)))),
  layers: [{ h: 0.7, color: K.woodLt, s: [curve(chairLines.rock.slice(0), 1.3), curve([[50.6, 14], [51.8, 30], [55, 55], [62.6, 86]], 1.5), curve([[11, 54], [16, 57], [34, 55.6], [51, 57]], 1.3), sub(C(6.4, 51, 2.7), C(6.4, 51, 1.3))], clip: 0.6 }],
});
const chairSeat = piece({
  id: 'chair-seat', name: 'Rocking chair seat', center: [23, 21], paint: K.woodLt, body: Path([0, 42], [['L', 46, 42], ['L', 46, 4], ['A', 0, 4, 23, -2]]), rim: 0.8,
  layers: [{ h: 3, color: K.red, s: [R(3.5, 4, 39, 33, { c: 6 })], soft: 1.2, note: 'Cushion' }, { h: 3.3, color: '#d8786a', s: [0, 1, 2, 3].flatMap((i) => [R(8 + i * 8, 5.4, 3.6, 30), R(5, 8 + i * 7.4, 36, 3.4)]).slice(0, 8), note: 'Gingham' }, { h: 3.6, color: K.cream, s: [0, 1, 2, 3].flatMap((i) => [0, 1, 2, 3].map((j) => R(8 + i * 8, 8 + j * 7.4, 3.6, 3.4))) }],
});
const heart = (x, y, s) => P(place(smooth([[0, -4], [4.4, 0.6], [4.2, 4], [1.8, 4.6], [0, 2.6], [-1.8, 4.6], [-4.2, 4], [-4.4, 0.6]], { k: 3 }), x, y, 0, s));
const chairBack = piece({
  id: 'chair-back', name: 'Rocking chair back', both: true, center: [23, 27], paint: K.wood,
  body: Path([0, 0], [['L', 46, 0], ['L', 46, 44], ['A', 34, 51, 41.4, 49.6], ['A', 12, 51, 23, 59], ['A', 0, 44, 4.6, 49.6]]),
  holes: [...[0, 1, 2, 3].map((i) => R(6.2 + i * 9, 6, 5.6, 28, { c: 2.7 })), heart(23, 45, 1.05)],
  layers: [{ h: 0.7, color: K.woodLt, s: [curve([[4, 42], [10, 48], [14, 48.6]], 1.3), curve([[42, 42], [36, 48], [32, 48.6]], 1.3), Line([[4, 37], [42, 37]], 1.4), Line([[4, 3], [42, 3]], 1.4)] }],
});
const chairRail = piece({ id: 'chair-rail', name: 'Rocking chair rail', center: [23, 4], paint: K.wood, body: Path([0, 0], [['A', 46, 0, 23, 3.4], ['L', 46, 8], ['L', 0, 8]]) });

// ─────────────────────────────────────────────────────────────
const MX = 12, MZ = BACK + MD; // 벽난로 가운데 x, 앞판 앞면 z
export default {
  id: 'christmas', title: '크리스마스 합판 방', nameEn: 'Christmas room',
  frames: { chair: { pos: [88, T, 30], rotY: -128 }, table: { pos: [-14, T + 3, 44] } },
  sheets: { W: 250, D: 190 },
  parts: [
    { id: 'floor', label: '바닥', needs: [], pos: [0, T / 2, 0], rot: [-90, 0, 0], pieces: [{ piece: floor }] },
    { id: 'wall-back', label: '뒷벽', needs: ['floor'], pos: [0, T + H / 2, -FD / 2 + T / 2], pieces: [{ piece: wallBack }] },
    { id: 'wall-left', label: '왼쪽 벽', needs: ['floor'], pos: [-FW / 2 + T / 2, T + H / 2, T / 2], rot: [0, 90, 0], pieces: [{ piece: wallLeft }] },
    { id: 'rug', label: '러그', needs: ['floor'], pos: [-14, T + 1.7, 44], rot: [-90, 0, 0], pieces: [{ piece: rug }] },
    { id: 'mantel', label: '벽난로', needs: ['wall-back'], pos: [MX - 10, T + 1.2, 0], pieces: [
      { piece: mantelFront, pos: [0, MH / 2, MZ - T / 2] },
      { piece: mantelSide, pos: [-MW / 2 + T / 2, MH / 2, BACK + (MD - T) / 2 + 1], rot: [0, -90, 0] }, { piece: mantelSide, pos: [MW / 2 - T / 2, MH / 2, BACK + (MD - T) / 2 + 1], rot: [0, 90, 0] },
      { piece: mantelShelf, pos: [0, MH + T / 2, BACK + 15 + 4], rot: [-90, 0, 0] },
      { piece: logs, pos: [0, 10, BACK + 6] }] },
    { id: 'stockings', label: '양말 셋', needs: ['mantel'], pos: [MX - 10, T + 55.5, MZ + 3.2], pieces: socks.map((p, i) => ({ piece: p, pos: [(i - 1) * 30, 0, 0], rot: [0, 0, (1 - i) * 4] })) },
    { id: 'wreath', label: '리스', needs: ['mantel'], pos: [MX - 10, T + 130, BACK + 1.7 + 1.5], pieces: [{ piece: wreath }] },
    { id: 'frame', label: '액자', needs: ['wall-back'], pos: [-92, T + 144, BACK + 0.6 + 1.5], pieces: [{ piece: frame }] },
    { id: 'cabinet', label: '수납장', needs: ['wall-back'], pos: [103, T + 0.6, BACK + 2.4], pieces: [
      { piece: cabFront, pos: [0, CH / 2, CD - T / 2] }, { piece: cabTop, pos: [0, CH + T / 2, CD / 2 + 2], rot: [-90, 0, 0] },
      { piece: cabSide, pos: [-CW / 2 + T / 2 + 0.3, CH / 2, (CD - T) / 2], rot: [0, -90, 0] }, { piece: cabSide, pos: [CW / 2 - T / 2 - 0.3, CH / 2, (CD - T) / 2], rot: [0, 90, 0] }] },
    { id: 'gifts-top', label: '수납장 위 선물', needs: ['cabinet'], pos: [103, T + CH + T + 1.4, BACK + 19], pieces: [...giftA(-23, 0, 0, 8), ...giftB(5, 0, 4, -8), ...giftC(27, 0, -1, -14)] },
    { id: 'bookshelf', label: '책장', needs: ['wall-left'], pos: [LEFT + 2.4, T + 0.6, 72], rot: [0, 90, 0], pieces: [
      { piece: shelfBack, pos: [0, SH / 2, T / 2] },
      { piece: shelfSide(true), pos: [-SW / 2 + T / 2, SH / 2, T + (SD - T) / 2], rot: [0, -90, 0] }, { piece: shelfSide(false), pos: [SW / 2 - T / 2, SH / 2, T + (SD - T) / 2], rot: [0, 90, 0] },
      ...[2, 31, 60, 86].map((y) => ({ piece: shelfBoard, pos: [0, y, T + (SD - T) / 2], rot: [-90, 0, 0] })),
      { piece: books1, pos: [0, 4.4, 17] }, { piece: books2, pos: [0, 33.4, 17] }, { piece: books3, pos: [-8, 62.4, 17] }, { piece: clock, pos: [15.5, 62.4, 17] }] },
    { id: 'tree', label: '크리스마스트리', needs: ['floor'], pos: [-98, T + 0.6, -58], rot: [0, 12, 0], pieces: [
      { piece: treeFoot, pos: [0, 2, 0], rot: [-90, 0, 0] }, { piece: treeA, pos: [0, 0, 0] }, { piece: treeB, pos: [0, 0, 0], rot: [0, 90, 0] },
      ...[45, 135, 225, 315].map((a) => ({ piece: treeWing, pos: [0, 1, 0], rot: [0, a, 0] })), { piece: star, pos: [0, TH + 8, 0], rot: [0, 40, 0] }] },
    { id: 'gifts-tree', label: '트리 밑 선물', needs: ['tree'], pos: [-86, T + 0.6, -10], pieces: [...giftD(-24, 0, 6, 24), ...giftE(12, 0, -4, -18), ...giftF(3, 0, 25, 6)] },
    { id: 'table', label: '둥근 테이블', needs: ['rug'], frame: 'table', pieces: [
      { piece: legA }, { piece: legB, rot: [0, 90, 0] }, { piece: tableTop, pos: [0, LH + T / 2, 0], rot: [-90, 0, 0] }] },
    { id: 'candle', label: '양초와 쿠키', needs: ['table'], frame: 'table', pos: [0, LH + T + 1, 0], pieces: [
      { piece: saucer, pos: [9, 1, -9], rot: [-90, 0, 20] }, { piece: candleA, pos: [9, 2.4, -9], rot: [0, 20, 0] }, { piece: candleB, pos: [9, 2.4, -9], rot: [0, 110, 0] },
      { piece: cookies, pos: [-10, 1, 8], rot: [-90, 0, -20] }] },
    { id: 'chair', label: '흔들의자', needs: ['floor'], frame: 'chair', pieces: [
      { piece: chairSide, pos: [-26, 43, 0], rot: [0, 90, 0] }, { piece: chairSide, pos: [26, 43, 0], rot: [0, 90, 0] },
      { piece: chairSeat, pos: [0, 34.6, 0], rot: [-90, 0, 0] }, { piece: chairBack, pos: [0, 62, -24.6], rot: [-14, 0, 0] }, { piece: chairRail, pos: [0, 28.6, 17] }] },
  ],
};
