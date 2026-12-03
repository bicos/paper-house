// KIT-03 · 작은 식물원
// 유리창(구멍)이 잔뜩 뚫린 박공지붕 온실. 화분, 화단, 작업대, 벤치, 나비까지 모두 납작한 합판 조각.
// 좌표: 방 안쪽 x -1.5~1.5, z -1.1~1.1, 바닥 윗면 y = T
import { T, rng } from './ply.js';

export const G = {
  frame: '#f2ead9', frameShade: '#d8ccb3',
  sage: '#9ab595', sageDark: '#62815f',
  terracotta: '#c9734d', terraDark: '#9f5536', terraLight: '#de9670',
  leaf: ['#4f8a4c', '#3f7340', '#6aa35c', '#2f5f37', '#78ad63'],
  pink: '#eba7a2', rose: '#d66f7c', butter: '#f2d06b', lilac: '#b9a5d8', white: '#fbf6ea',
  soil: '#5b3b27', wood: '#a8754a', woodDark: '#6b4527', woodLight: '#c99a6a',
  stone: '#b9b2a6', ink: '#3e2a1c',
};

const W = 3.1, D = 2.3;     // 바닥 크기
const H = 1.6;              // 처마 높이 (옆벽)
const HR = 2.5;             // 용마루 높이 (뒷벽 박공 꼭대기)
const BACK_Z = -D / 2 + T / 2;
const LEFT_X = -W / 2 + T / 2;
const BACK_FACE = -D / 2 + T;
const LEFT_FACE = -W / 2 + T;

// ── 그림 도구 ───────────────────────────────────────────────
function leaf(ctx, x, y, len, wid, ang, color) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, wid, len, 0);
  ctx.quadraticCurveTo(len * 0.5, -wid, 0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,50,25,0.35)'; ctx.lineWidth = Math.max(0.003, wid * 0.12);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.9, 0); ctx.stroke();
  ctx.restore();
}

function potArt(ctx, cx, y0, wTop, wBot, h, col = G.terracotta) {
  ctx.save();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(cx - wBot / 2, y0); ctx.lineTo(cx + wBot / 2, y0); ctx.lineTo(cx + wTop / 2, y0 + h); ctx.lineTo(cx - wTop / 2, y0 + h); ctx.fill();
  ctx.fillStyle = G.terraDark;
  ctx.fillRect(cx - wTop / 2, y0 + h - h * 0.22, wTop, h * 0.22);
  ctx.fillStyle = 'rgba(255,240,220,0.25)';
  ctx.fillRect(cx - wTop / 2, y0 + h - h * 0.05, wTop, h * 0.05);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(cx - wBot * 0.3, y0 + h * 0.1, wBot * 0.1, h * 0.55);
  ctx.restore();
}

function vine(ctx, x0, y0, x1, y1, seed, size = 0.05) {
  const r = rng(seed);
  ctx.save();
  ctx.strokeStyle = G.sageDark; ctx.lineWidth = 0.008;
  ctx.beginPath(); ctx.moveTo(x0, y0);
  const n = 24;
  const pts = [];
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    const x = x0 + (x1 - x0) * k + Math.sin(k * 9 + seed) * 0.04;
    const y = y0 + (y1 - y0) * k + Math.cos(k * 7 + seed) * 0.03;
    ctx.lineTo(x, y); pts.push([x, y]);
  }
  ctx.stroke();
  pts.forEach(([x, y], i) => {
    leaf(ctx, x, y, size * (0.7 + r() * 0.5), size * 0.35, (i % 2 ? 1 : -1) * (0.6 + r() * 0.8) + (r() - 0.5), G.leaf[Math.floor(r() * 4)]);
    if (r() < 0.12) { ctx.fillStyle = r() < 0.5 ? G.pink : G.white; ctx.beginPath(); ctx.arc(x, y, size * 0.25, 0, Math.PI * 2); ctx.fill(); }
  });
  ctx.restore();
}

function tiles(ctx, x, y, w, h, s, seed) {
  const r = rng(seed);
  ctx.save();
  ctx.fillStyle = '#d9c3a3'; ctx.fillRect(x, y, w, h);
  const m = 0.012;
  for (let py = y; py < y + h; py += s) for (let px = x; px < x + w; px += s) {
    const t = r();
    ctx.fillStyle = t < 0.33 ? G.terracotta : t < 0.66 ? G.terraLight : '#cf7f58';
    ctx.fillRect(px + m / 2, py + m / 2, s - m, s - m);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(px + m, py + s * 0.6, s - m * 2, s * 0.3);
  }
  ctx.restore();
}

/** 창틀 칠: 판 전체를 크림색으로, 아래 허리벽은 세이지색 판자 */
function frameWall(ctx, w, h, knee) {
  ctx.fillStyle = G.frame; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = G.sage; ctx.fillRect(0, 0, w, knee);
  ctx.strokeStyle = G.sageDark; ctx.lineWidth = 0.01;
  for (let x = 0.12; x < w; x += 0.12) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, knee); ctx.stroke(); }
  ctx.fillStyle = G.frameShade; ctx.fillRect(0, knee, w, 0.04);
}

// 위가 둥근 창 구멍
function archHole(x, y, w, h) {
  return (P) => P.moveTo(x, y).lineTo(x + w, y).lineTo(x + w, y + h - w / 2).arc(x + w / 2, y + h - w / 2, w / 2, 0, Math.PI).close();
}
function paneGrid(x0, x1, cols, y0, y1, bar, arched) {
  const out = [];
  const pw = (x1 - x0 - bar * (cols - 1)) / cols;
  const mid = (y0 + y1) / 2;
  for (let i = 0; i < cols; i++) {
    const x = x0 + i * (pw + bar);
    out.push((P) => P.rect(x, y0, pw, mid - bar / 2 - y0));
    out.push(arched ? archHole(x, mid + bar / 2, pw, y1 - mid - bar / 2) : (P) => P.rect(x, mid + bar / 2, pw, y1 - mid - bar / 2));
  }
  return out;
}

// ── 바닥: 테라코타 타일 + 가운데 흙길 ─────────────────────
const floor = {
  w: W, h: D, seed: 11,
  outline: (P) => P.rect(0, 0, W, D),
  art: (ctx) => {
    tiles(ctx, 0, 0, W, D, 0.2, 5);
    // 잔디/이끼 틈
    const r = rng(8);
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = G.leaf[Math.floor(r() * 5)];
      ctx.globalAlpha = 0.5;
      const x = Math.round(r() * 15) * 0.2, y = r() * D;
      ctx.beginPath(); ctx.ellipse(x, y, 0.012, 0.03, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
};

// ── 뒷벽: 박공, 아치 유리창 5칸 + 둥근 장미창 ──────────────
const ROSE = { x: W / 2, y: H + (HR - H) * 0.42, r: 0.26 };
const backHoles = [
  ...paneGrid(0.14, W - 0.14, 5, 0.46, 1.5, 0.07, true),
  ...[0, 1, 2, 3].map((i) => (P) => {
    const a0 = i * Math.PI / 2 + 0.12, a1 = (i + 1) * Math.PI / 2 - 0.12, mid = (a0 + a1) / 2;
    P.moveTo(ROSE.x + Math.cos(mid) * 0.04, ROSE.y + Math.sin(mid) * 0.04)
      .lineTo(ROSE.x + Math.cos(a0) * ROSE.r, ROSE.y + Math.sin(a0) * ROSE.r)
      .arc(ROSE.x, ROSE.y, ROSE.r, a0, a1).close();
  }),
];
const backWall = {
  w: W, h: HR, seed: 12,
  outline: (P) => P.poly([[0, 0], [W, 0], [W, H], [W / 2, HR], [0, H]]),
  holes: backHoles,
  art: (ctx) => {
    frameWall(ctx, W, HR, 0.4);
    ctx.strokeStyle = G.frameShade; ctx.lineWidth = 0.025;
    ctx.beginPath(); ctx.arc(ROSE.x, ROSE.y, ROSE.r + 0.04, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W / 2, HR); ctx.lineTo(W, H); ctx.stroke();
    vine(ctx, 0.05, 0.3, 0.6, 1.62, 3);
    vine(ctx, W - 0.05, 0.25, W - 0.9, 1.75, 7);
    vine(ctx, 0.9, 1.75, 1.3, 2.25, 11, 0.04);
  },
};

// ── 왼쪽 벽: 유리창 4칸 ─────────────────────────────────────
const LW = D - T;
const leftHoles = paneGrid(0.12, LW - 0.12, 4, 0.46, 1.5, 0.07, false);
const leftWall = {
  w: LW, h: H, seed: 13,
  outline: (P) => P.rect(0, 0, LW, H),
  holes: leftHoles,
  art: (ctx) => {
    frameWall(ctx, LW, H, 0.4);
    vine(ctx, 0.04, 0.35, LW * 0.45, 1.56, 17);
    vine(ctx, LW - 0.04, 0.3, LW - 0.5, 1.5, 19);
  },
};

// ── 왼쪽 지붕: 유리 격자 ─────────────────────────────────────
const SLOPE = Math.hypot(W / 2, HR - H);
const ROOF_W = D + 0.08, ROOF_H = SLOPE + 0.04;
const roofHoles = [];
{
  const cols = 5, rows = 3, m = 0.08, bar = 0.06;
  const pw = (ROOF_W - m * 2 - bar * (cols - 1)) / cols, ph = (ROOF_H - m * 2 - bar * (rows - 1)) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = m + i * (pw + bar), y = m + j * (ph + bar);
    roofHoles.push((P) => P.rect(x, y, pw, ph));
  }
}
const roof = {
  w: ROOF_W, h: ROOF_H, seed: 14,
  outline: (P) => P.rect(0, 0, ROOF_W, ROOF_H),
  holes: roofHoles,
  art: (ctx) => {
    ctx.fillStyle = G.frame; ctx.fillRect(0, 0, ROOF_W, ROOF_H);
    ctx.fillStyle = G.sage; ctx.fillRect(0, ROOF_H - 0.06, ROOF_W, 0.06);
    vine(ctx, 0.05, 0.05, ROOF_W * 0.35, ROOF_H * 0.8, 23, 0.045);
  },
};
const ROOF_PHI = Math.atan2(W / 2, HR - H) * 180 / Math.PI; // 지붕이 세로에서 기운 각도
// 지붕 판 중심: 처마(왼쪽 벽 위)와 용마루 사이, 판 두께만큼 바깥으로
const ROOF_N = [-(HR - H) / SLOPE, (W / 2) / SLOPE];
const ROOF_POS = [-W / 4 + ROOF_N[0] * T * 0.6, T + (H + HR) / 2 + ROOF_N[1] * T * 0.6, 0];

// ── 화분 식물 실루엣: 화분(사다리꼴) + 잎 덤불(극좌표 울퉁불퉁) ──
function pottedPlant({ w, h, potW, potH, lobes = 7, depth = 0.2, phase = 0, crownY, seed, art }) {
  const cx = w / 2, cy = crownY ?? potH + (h - potH) * 0.5;
  const R = Math.min(w / 2, h - cy) * 0.98;
  const rim = [cx - potW / 2, potH], rimR = [cx + potW / 2, potH];
  const r = (a) => R * (1 - depth + depth * Math.abs(Math.cos((lobes / 2) * (a - Math.PI / 2) + phase)) ** 0.7);
  const aStart = Math.PI + Math.asin(Math.min(0.95, (cy - potH) / R)), aEnd = -Math.asin(Math.min(0.95, (cy - potH) / R));
  const outline = (P) => {
    P.moveTo(cx - potW * 0.38, 0).lineTo(cx + potW * 0.38, 0).lineTo(...rimR);
    const n = 90;
    for (let i = 0; i <= n; i++) {
      const a = aEnd + (aStart - aEnd) * (i / n);
      const x = cx + Math.cos(a) * r(a), y = Math.max(potH, cy + Math.sin(a) * r(a));
      P.lineTo(Math.min(w, Math.max(0, x)), Math.min(h, y));
    }
    P.lineTo(...rim).close();
  };
  return {
    w, h, seed, outline,
    art: (ctx) => {
      const rr = rng(seed);
      ctx.fillStyle = G.leaf[3]; ctx.fillRect(0, potH, w, h);
      art?.(ctx, { cx, cy, R, rr });
      if (!art) for (let i = 0; i < 70; i++) {
        const a = rr() * Math.PI * 2, d = rr() * R * 0.85;
        leaf(ctx, cx + Math.cos(a) * d * 0.4, cy + Math.sin(a) * d * 0.4, R * (0.35 + rr() * 0.5), R * 0.12, a, G.leaf[Math.floor(rr() * 5)]);
      }
      potArt(ctx, cx, 0, potW, potW * 0.76, potH);
    },
  };
}

// 몬스테라 잎 (큰 화분)
const monstera = (seed) => pottedPlant({
  w: 0.8, h: 1.2, potW: 0.34, potH: 0.32, lobes: 9, depth: 0.32, phase: seed * 0.3, crownY: 0.78, seed,
  art: (ctx, { cx, cy, R, rr }) => {
    ctx.strokeStyle = G.leaf[3]; ctx.lineWidth = 0.014;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.05 + 0.9 * (i / 8)) + (rr() - 0.5) * 0.15;
      const x = cx + Math.cos(a) * R * 0.75, y = cy + Math.sin(a) * R * 0.75;
      ctx.beginPath(); ctx.moveTo(cx, 0.3); ctx.quadraticCurveTo(cx + Math.cos(a) * R * 0.2, cy - 0.1, x, y); ctx.stroke();
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.fillStyle = G.leaf[i % 3 === 0 ? 2 : i % 3 === 1 ? 0 : 1];
      ctx.beginPath(); ctx.ellipse(0, 0, R * 0.32, R * 0.24, 0, 0, Math.PI * 2); ctx.fill();
      // 몬스테라 잎의 갈라진 틈
      ctx.strokeStyle = G.leaf[3]; ctx.lineWidth = 0.012;
      for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(R * 0.05, k * R * 0.1); ctx.lineTo(R * 0.3, k * R * 0.28); ctx.stroke(); }
      ctx.restore();
    }
  },
});

// 작은 화분들
const smallPlant = (seed, flower) => pottedPlant({
  w: 0.26, h: 0.34, potW: 0.15, potH: 0.12, lobes: 6 + (seed % 3), depth: 0.3, phase: seed, seed,
  art: (ctx, { cx, cy, R, rr }) => {
    for (let i = 0; i < 26; i++) {
      const a = Math.PI * (0.05 + rr() * 0.9);
      leaf(ctx, cx, 0.12, R * (0.7 + rr() * 0.35), R * 0.18, a, G.leaf[Math.floor(rr() * 5)]);
    }
    if (flower) for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.15 + rr() * 0.7), d = R * (0.5 + rr() * 0.4);
      ctx.fillStyle = flower; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.022, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = G.butter; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.007, 0, Math.PI * 2); ctx.fill();
    }
  },
});

// 선인장 (팔 둘 달린 기둥)
const CAC_W = 0.36, CAC_H = 0.62;
const cactus = {
  w: CAC_W, h: CAC_H, seed: 31,
  outline: (P) => {
    const c = CAC_W / 2;
    P.moveTo(c - 0.07, 0).lineTo(c + 0.07, 0).lineTo(c + 0.09, 0.14).lineTo(c + 0.05, 0.14)
      .lineTo(c + 0.05, 0.27).lineTo(c + 0.1, 0.27).quad(c + 0.12, 0.27, c + 0.12, 0.3).lineTo(c + 0.12, 0.4).quad(c + 0.15, 0.45, c + 0.17, 0.4)
      .lineTo(c + 0.17, 0.28).quad(c + 0.17, 0.22, c + 0.11, 0.22).lineTo(c + 0.05, 0.22)
      .lineTo(c + 0.05, 0.14).lineTo(c + 0.05, 0.56).quad(c, 0.64, c - 0.05, 0.56)
      .lineTo(c - 0.05, 0.36).lineTo(c - 0.1, 0.36).quad(c - 0.16, 0.36, c - 0.16, 0.42).lineTo(c - 0.16, 0.48).quad(c - 0.135, 0.53, c - 0.11, 0.48)
      .lineTo(c - 0.11, 0.43).quad(c - 0.11, 0.41, c - 0.09, 0.41).lineTo(c - 0.05, 0.41).lineTo(c - 0.05, 0.14).lineTo(c - 0.09, 0.14).close();
  },
  art: (ctx) => {
    const c = CAC_W / 2;
    ctx.fillStyle = '#5f9a5a'; ctx.fillRect(0, 0.12, CAC_W, CAC_H);
    ctx.strokeStyle = 'rgba(30,70,35,0.5)'; ctx.lineWidth = 0.008;
    for (const dx of [-0.025, 0, 0.025]) { ctx.beginPath(); ctx.moveTo(c + dx, 0.15); ctx.lineTo(c + dx, 0.58); ctx.stroke(); }
    ctx.fillStyle = G.white;
    for (let i = 0; i < 20; i++) { ctx.fillRect(c - 0.04 + (i % 3) * 0.04, 0.17 + i * 0.02, 0.006, 0.006); }
    ctx.fillStyle = G.rose; ctx.beginPath(); ctx.arc(c, 0.6, 0.025, 0, Math.PI * 2); ctx.fill();
    potArt(ctx, c, 0, 0.18, 0.14, 0.14, '#d98b62');
  },
};

// ── 작업대 (선반 달린 포팅 벤치) ────────────────────────────
const BENCH_H = 0.6;
const potBenchSide = {
  w: 0.46, h: BENCH_H, seed: 41,
  outline: (P) => P.poly([[0, 0], [0.07, 0], [0.07, 0.15], [0.39, 0.15], [0.39, 0], [0.46, 0], [0.46, BENCH_H], [0, BENCH_H]]),
  holes: [(P) => P.moveTo(0.1, 0.24).lineTo(0.36, 0.24).lineTo(0.36, 0.5).quad(0.23, 0.56, 0.1, 0.5).close()],
  art: (ctx) => { ctx.fillStyle = G.sage; ctx.fillRect(0, 0, 0.46, BENCH_H); ctx.fillStyle = G.sageDark; ctx.fillRect(0, BENCH_H - 0.03, 0.46, 0.03); },
};
const potBenchTop = {
  w: 1.1, h: 0.5, seed: 42,
  outline: (P) => P.moveTo(0, 0).lineTo(1.1, 0).lineTo(1.1, 0.46).quad(1.1, 0.5, 1.06, 0.5).lineTo(0.04, 0.5).quad(0, 0.5, 0, 0.46).close(),
  art: (ctx) => {
    ctx.fillStyle = G.woodLight; ctx.fillRect(0, 0, 1.1, 0.5);
    ctx.strokeStyle = 'rgba(90,50,20,0.35)'; ctx.lineWidth = 0.006;
    for (let y = 0.1; y < 0.5; y += 0.1) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1.1, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(91,59,39,0.35)'; ctx.beginPath(); ctx.ellipse(0.8, 0.2, 0.08, 0.04, 0.3, 0, Math.PI * 2); ctx.fill(); // 흙 흘린 자국
  },
};
const potBenchShelf = {
  w: 1.02, h: 0.4, seed: 43,
  outline: (P) => P.rect(0, 0, 1.02, 0.4),
  art: (ctx) => {
    ctx.fillStyle = G.wood; ctx.fillRect(0, 0, 1.02, 0.4);
    // 선반 위 흙 포대와 빈 화분 그림
    potArt(ctx, 0.2, 0.08, 0.16, 0.12, 0.12); potArt(ctx, 0.36, 0.08, 0.12, 0.09, 0.09, G.terraLight);
    ctx.fillStyle = '#c9b48a'; ctx.fillRect(0.6, 0.06, 0.26, 0.28);
    ctx.fillStyle = G.ink; ctx.font = '0.05px sans-serif'; ctx.save(); ctx.translate(0.63, 0.18); ctx.scale(1, -1); ctx.fillText('SOIL', 0, 0); ctx.restore();
  },
};

// ── 화단 (나무 상자 + 흙 + 꽃 띠 2줄) ───────────────────────
const BED_L = 1.0, BED_S = 0.46, BED_H = 0.22;
const bedBoard = (w, seed) => ({
  w, h: BED_H, seed,
  outline: (P) => P.rect(0, 0, w, BED_H),
  art: (ctx) => {
    ctx.fillStyle = G.wood; ctx.fillRect(0, 0, w, BED_H);
    ctx.fillStyle = 'rgba(60,35,15,0.35)'; ctx.fillRect(0, BED_H / 2 - 0.004, w, 0.008);
    ctx.fillStyle = G.woodDark; for (const x of [0.04, w - 0.04]) for (const y of [0.05, BED_H - 0.05]) { ctx.beginPath(); ctx.arc(x, y, 0.01, 0, Math.PI * 2); ctx.fill(); }
  },
});
const bedSoil = {
  w: BED_L - 2 * T, h: BED_S - 2 * T, seed: 45,
  outline: (P) => P.rect(0, 0, BED_L - 2 * T, BED_S - 2 * T),
  art: (ctx) => {
    ctx.fillStyle = G.soil; ctx.fillRect(0, 0, 1, 1);
    const r = rng(4); ctx.fillStyle = 'rgba(255,220,180,0.15)';
    for (let i = 0; i < 120; i++) ctx.fillRect(r() * 1, r() * 0.5, 0.008, 0.008);
  },
};
function flowerStrip(w, h, n, colors, seed) {
  const step = w / n, base = 0.07;
  const heads = Array.from({ length: n }, (_, i) => ({ x: step * (i + 0.5), top: h - 0.02 - ((i * 37 + seed) % 5) * 0.025, c: colors[i % colors.length] }));
  return {
    w, h, seed,
    outline: (P) => {
      P.moveTo(0, 0).lineTo(w, 0).lineTo(w, base);
      for (let i = n - 1; i >= 0; i--) {
        const { x, top } = heads[i];
        const hw = 0.05, hb = top - 0.1;
        P.lineTo(x + 0.008, base).lineTo(x + 0.008, hb).lineTo(x + hw, hb + 0.02)
          .lineTo(x + hw, top).lineTo(x + hw * 0.4, top - 0.035).lineTo(x, top + 0.005).lineTo(x - hw * 0.4, top - 0.035).lineTo(x - hw, top)
          .lineTo(x - hw, hb + 0.02).lineTo(x - 0.008, hb).lineTo(x - 0.008, base);
      }
      P.lineTo(0, base).close();
    },
    art: (ctx) => {
      ctx.fillStyle = G.leaf[1]; ctx.fillRect(0, 0, w, h);
      const r = rng(seed);
      for (const { x, top, c } of heads) {
        ctx.fillStyle = c; ctx.fillRect(x - 0.06, top - 0.11, 0.12, 0.13);
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x - 0.03, top - 0.09, 0.012, 0.06);
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x - 0.002, top - 0.1, 0.004, 0.08);
      }
      for (let i = 0; i < 30; i++) leaf(ctx, r() * w, 0.02, 0.06 + r() * 0.05, 0.016, Math.PI * (0.3 + r() * 0.4), G.leaf[Math.floor(r() * 5)]);
    },
  };
}

// ── 정원 벤치 ───────────────────────────────────────────────
const seatSide = {
  w: 0.42, h: 0.62, seed: 51,
  outline: (P) => P.moveTo(0.02, 0).lineTo(0.08, 0).quad(0.1, 0.18, 0.12, 0.26).lineTo(0.3, 0.26).quad(0.32, 0.12, 0.36, 0).lineTo(0.42, 0)
    .quad(0.38, 0.2, 0.37, 0.32).lineTo(0.08, 0.32).lineTo(0.08, 0.6).quad(0.05, 0.64, 0.02, 0.6).quad(0.04, 0.3, 0.02, 0).close(),
  art: (ctx) => { ctx.fillStyle = G.sageDark; ctx.fillRect(0, 0, 0.5, 0.7); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0.08, 0.29, 0.28, 0.01); },
};
const seat = {
  w: 0.86, h: 0.32, seed: 52,
  outline: (P) => P.rect(0, 0, 0.86, 0.32),
  holes: [0, 1, 2].map((i) => (P) => P.rect(0.05, 0.08 + i * 0.08, 0.76, 0.012)),
  art: (ctx) => { ctx.fillStyle = G.woodLight; ctx.fillRect(0, 0, 0.86, 0.32); },
};
const seatBack = {
  w: 0.86, h: 0.3, seed: 53,
  outline: (P) => P.moveTo(0, 0).lineTo(0.86, 0).lineTo(0.86, 0.22).quad(0.43, 0.36, 0, 0.22).close(),
  holes: [0, 1, 2, 3, 4, 5].map((i) => (P) => P.moveTo(0.1 + i * 0.12, 0.05).lineTo(0.15 + i * 0.12, 0.05).lineTo(0.15 + i * 0.12, 0.19).quad(0.125 + i * 0.12, 0.23, 0.1 + i * 0.12, 0.19).close()),
  art: (ctx) => { ctx.fillStyle = G.woodLight; ctx.fillRect(0, 0, 0.86, 0.4); },
};

// ── 물뿌리개, 표지판, 걸이 화분, 징검돌, 나비 ─────────────────
const can = {
  w: 0.36, h: 0.3, seed: 61,
  outline: (P) => P.moveTo(0.06, 0).lineTo(0.26, 0).lineTo(0.26, 0.08).lineTo(0.33, 0.2).lineTo(0.36, 0.23).lineTo(0.33, 0.25).lineTo(0.26, 0.14).lineTo(0.26, 0.18)
    .lineTo(0.24, 0.18).quad(0.16, 0.34, 0.08, 0.18).lineTo(0.06, 0.18).close(),
  holes: [(P) => P.moveTo(0.11, 0.19).lineTo(0.21, 0.19).quad(0.16, 0.27, 0.11, 0.19).close()],
  art: (ctx) => {
    ctx.fillStyle = '#7fa7a8'; ctx.fillRect(0, 0, 0.36, 0.34);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0.09, 0.03, 0.02, 0.13);
    ctx.fillStyle = '#5f8687'; ctx.fillRect(0.06, 0, 0.2, 0.025);
  },
};

const SIGN_W = 0.56, SIGN_H = 0.66;
const sign = {
  w: SIGN_W, h: SIGN_H, seed: 62,
  outline: (P) => P.moveTo(0.25, 0).lineTo(0.31, 0).lineTo(0.31, 0.38).lineTo(0.52, 0.38).quad(0.56, 0.38, 0.56, 0.42).lineTo(0.56, 0.62).quad(0.56, 0.66, 0.52, 0.66)
    .lineTo(0.04, 0.66).quad(0, 0.66, 0, 0.62).lineTo(0, 0.42).quad(0, 0.38, 0.04, 0.38).lineTo(0.25, 0.38).close(),
  art: (ctx) => {
    ctx.fillStyle = G.woodDark; ctx.fillRect(0.25, 0, 0.06, 0.4);
    ctx.fillStyle = G.white; ctx.fillRect(0, 0.38, SIGN_W, 0.28);
    ctx.strokeStyle = G.sageDark; ctx.lineWidth = 0.01; ctx.strokeRect(0.03, 0.41, SIGN_W - 0.06, 0.22);
    ctx.save(); ctx.fillStyle = G.ink; ctx.textAlign = 'center';
    ctx.translate(SIGN_W / 2, 0.5); ctx.scale(1, -1);
    ctx.font = '600 0.072px "IBM Plex Sans KR", "Apple SD Gothic Neo", sans-serif'; ctx.fillText('작은 식물원', 0, 0);
    ctx.font = '500 0.03px "IBM Plex Mono", monospace'; ctx.fillStyle = G.sageDark; ctx.fillText('GREENHOUSE · KIT-03', 0, 0.06);
    ctx.restore();
    leaf(ctx, 0.05, 0.64, 0.08, 0.02, -0.6, G.leaf[0]); leaf(ctx, SIGN_W - 0.05, 0.64, 0.08, 0.02, Math.PI + 0.6, G.leaf[2]);
  },
};

const hanger = {
  w: 0.42, h: 0.6, seed: 63,
  outline: (P) => {
    const top = 0.6, pt = 0.34, pb = 0.2;
    P.moveTo(0, top - 0.04).lineTo(0, top).lineTo(0.3, top).lineTo(0.3, top - 0.04).lineTo(0.235, top - 0.04).lineTo(0.235, pt)
      .lineTo(0.38, pt).lineTo(0.33, pb)
      .quad(0.36, 0.08, 0.33, 0.0).quad(0.3, 0.06, 0.28, pb - 0.04)
      .quad(0.26, 0.04, 0.22, 0.03).quad(0.2, 0.1, 0.18, pb - 0.03)
      .quad(0.15, 0.06, 0.11, 0.08).quad(0.12, 0.15, 0.12, pb)
      .lineTo(0.07, pt).lineTo(0.215, pt).lineTo(0.215, top - 0.04).close();
  },
  art: (ctx) => {
    ctx.fillStyle = G.woodDark; ctx.fillRect(0, 0.56, 0.3, 0.04);
    ctx.fillStyle = '#9b8f7a'; ctx.fillRect(0.215, 0.34, 0.02, 0.22);
    ctx.fillStyle = G.leaf[1]; ctx.fillRect(0.08, 0, 0.32, 0.22);
    const r = rng(6);
    for (let i = 0; i < 40; i++) leaf(ctx, 0.12 + r() * 0.24, 0.2 - r() * 0.2, 0.04, 0.014, -Math.PI / 2 + (r() - 0.5) * 2, G.leaf[Math.floor(r() * 5)]);
    potArt(ctx, 0.225, 0.2, 0.31, 0.21, 0.14, G.white);
    ctx.fillStyle = G.pink; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(0.13 + i * 0.05, 0.31, 0.01, 0, Math.PI * 2); ctx.fill(); }
  },
};

function stone(seed) {
  const r = rng(seed);
  const k = Array.from({ length: 5 }, () => r());
  const w = 0.3, h = 0.24;
  const rad = (a) => 1 - 0.09 * Math.sin(a * 2 + k[0] * 6) - 0.06 * Math.sin(a * 3 + k[1] * 6);
  return {
    w, h, seed,
    outline: (P) => {
      const pts = [];
      for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push([w / 2 + Math.cos(a) * w * 0.48 * rad(a), h / 2 + Math.sin(a) * h * 0.48 * rad(a)]); }
      P.poly(pts);
    },
    art: (ctx) => {
      ctx.fillStyle = G.stone; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(80,70,60,0.2)' : 'rgba(255,255,255,0.25)'; ctx.fillRect(r() * w, r() * h, 0.008, 0.008); }
    },
  };
}

function butterfly(c1, c2, seed) {
  const w = 0.16, h = 0.12;
  const rad = (a) => 0.35 + 0.65 * Math.abs(Math.sin(2 * a)) ** 0.8;
  return {
    w, h, seed,
    outline: (P) => {
      const pts = [];
      for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; pts.push([w / 2 + Math.cos(a) * w * 0.5 * rad(a), h / 2 + Math.sin(a) * h * 0.5 * rad(a) * (Math.sin(a) > 0 ? 1 : 0.8)]); }
      P.poly(pts);
    },
    art: (ctx) => {
      ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = c2;
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(w / 2 + sx * 0.045, h / 2 + 0.025, 0.014, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(w / 2 + sx * 0.035, h / 2 - 0.025, 0.009, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = G.ink; ctx.fillRect(w / 2 - 0.005, h * 0.15, 0.01, h * 0.7);
    },
  };
}

// ─────────────────────────────────────────────────────────────
const BENCH = [0.78, T, BACK_FACE + 0.3];   // 작업대 중심(바닥)
const BED = [-0.15, T, 0.45];                // 화단 중심(바닥)

export const greenhouseKit = {
  code: 'KIT-03',
  name: '작은 식물원',
  text: { idle: '통통 튀는 부품을 판에서 떼어 온실 안 자리에 놓아 보세요', done: '완성! 노을 지는 작은 식물원' },
  bg: ['#33402f', '#2a1b18'],
  roomBox: [[-1.7, 0, -1.25], [1.6, 2.6, 1.25]],
  finale: { sun: 1.25, hemi: 0.55, bloom: 0.55, sunColor: '#ffb37a' },
  frames: {},
  lights: [
    { pos: [0, T + 2.1, -0.4], color: '#ffd28a', intensity: 1.6, distance: 4.5 },
    { pos: [0, T + 2.0, 0.6], color: '#ffc983', intensity: 1.4, distance: 4.5 },
  ],
  // 창밖 정원 배경 (벽이 끼워지면 보임)
  backdrops: [
    { wall: 'wall-back', shape: [[0.1, 0.1], [W - 0.1, 0.1], [W - 0.1, H - 0.02], [W / 2, HR - 0.1], [0.1, H - 0.02]], origin: [-W / 2, T, -D / 2 - 0.16], rotY: 0 },
    { wall: 'wall-left', shape: [[0.1, 0.1], [LW - 0.1, 0.1], [LW - 0.1, H - 0.1], [0.1, H - 0.1]], origin: [-W / 2 - 0.16, T, D / 2 - T], rotY: 90 },
  ],
  // 용마루를 따라 늘어지는 꼬마전구
  ridge: { from: [0, T + HR - 0.05, BACK_FACE + 0.02], to: [0, T + HR - 0.05, D / 2 + 0.02], sag: 0.22 },
  sway: ['monstera', 'pots', 'flowers', 'hanger'],
  needs: {
    'wall-back': ['floor'], 'wall-left': ['floor'], roof: ['wall-back', 'wall-left'],
    'pot-bench': ['wall-back'], pots: ['pot-bench'], monstera: ['wall-left'], hanger: ['wall-left'],
    bed: ['floor'], flowers: ['bed'], butterflies: ['flowers'], stones: ['floor'], cactus: ['floor'],
    bench: ['floor'], can: ['bench'], sign: ['stones'],
  },
  parts: [
    { id: 'floor', label: '타일 바닥', big: true, gap: 0, pos: [0, T / 2, 0], rot: [-90, 0, 0], pieces: [floor] },
    { id: 'wall-back', label: '박공 유리벽', big: true, gap: 0.6, pos: [0, T + HR / 2, BACK_Z], pieces: [backWall] },
    { id: 'wall-left', label: '옆 유리벽', big: true, gap: 0.6, pos: [LEFT_X, T + H / 2, T / 2], rot: [0, 90, 0], pieces: [leftWall] },
    { id: 'roof', label: '유리 지붕', big: true, gap: 0.6, pos: ROOF_POS, rot: [0, 0, -ROOF_PHI], pieces: [{ ...roof, rot: [0, -90, 0] }] },
    {
      id: 'stones', label: '징검돌', gap: 0.35, pos: [0.3, T + T / 2, 0.3],
      pieces: [stone(71), stone(72), stone(73)].map((s, i) => ({ ...s, pos: [i * 0.1 - 0.1, 0, 0.42 - i * 0.36], rot: [-90, 0, i * 25] })),
    },
    {
      id: 'pot-bench', label: '작업대', gap: 0.35, pos: BENCH,
      pieces: [
        { ...potBenchSide, pos: [-0.48, BENCH_H / 2, 0], rot: [0, 90, 0] },
        { ...potBenchSide, pos: [0.48, BENCH_H / 2, 0], rot: [0, 90, 0] },
        { ...potBenchTop, pos: [0, BENCH_H + T / 2, 0], rot: [-90, 0, 0] },
        { ...potBenchShelf, pos: [0, 0.2, 0], rot: [-90, 0, 0] },
      ],
    },
    {
      id: 'pots', label: '작은 화분 셋', gap: 0.3, pos: [BENCH[0], T + BENCH_H + T, BENCH[2] - 0.05],
      pieces: [smallPlant(81, G.pink), smallPlant(82), smallPlant(83, G.butter)].map((s, i) => ({ ...s, pos: [(i - 1) * 0.32, s.h / 2, (i % 2) * 0.1], rot: [0, (i - 1) * -12, 0] })),
    },
    {
      id: 'monstera', label: '몬스테라', gap: 0.35, pos: [-1.05, T, -0.68],
      pieces: [{ ...monstera(1), pos: [0, 0.6, 0], rot: [0, 30, 0] }, { ...monstera(2), pos: [0, 0.6, 0], rot: [0, 120, 0] }],
    },
    { id: 'hanger', label: '걸이 화분', gap: 0.3, pos: [LEFT_FACE + T / 2 + 0.003, T + 1.15, 0.55], rot: [0, 90, 0], pieces: [hanger] },
    {
      id: 'bed', label: '화단 상자', gap: 0.35, pos: BED,
      pieces: [
        { ...bedBoard(BED_L, 91), pos: [0, BED_H / 2, BED_S / 2 - T / 2] },
        { ...bedBoard(BED_L, 92), pos: [0, BED_H / 2, -BED_S / 2 + T / 2] },
        { ...bedBoard(BED_S - 2 * T, 93), pos: [-BED_L / 2 + T / 2, BED_H / 2, 0], rot: [0, 90, 0] },
        { ...bedBoard(BED_S - 2 * T, 94), pos: [BED_L / 2 - T / 2, BED_H / 2, 0], rot: [0, 90, 0] },
        { ...bedSoil, pos: [0, BED_H - 0.04, 0], rot: [-90, 0, 0] },
      ],
    },
    {
      id: 'flowers', label: '튤립', gap: 0.3, pos: [BED[0], T + BED_H - 0.04, BED[2]],
      pieces: [
        { ...flowerStrip(0.86, 0.36, 6, [G.pink, G.rose, G.white], 3), pos: [0, 0.18, -0.08] },
        { ...flowerStrip(0.86, 0.3, 6, [G.butter, G.lilac, G.pink], 5), pos: [0, 0.15, 0.08] },
      ],
    },
    {
      id: 'butterflies', label: '나비 한 쌍', gap: 0.25, pos: [BED[0], T + 0.75, BED[2]],
      pieces: [
        { ...butterfly(G.pink, G.white, 101), pos: [-0.22, 0, 0], rot: [0, 20, 10] },
        { ...butterfly(G.butter, G.rose, 102), pos: [0.25, 0.12, -0.05], rot: [0, -25, -8] },
      ],
    },
    {
      id: 'cactus', label: '선인장', gap: 0.3, pos: [-1.05, T, 0.75],
      pieces: [{ ...cactus, pos: [0, CAC_H / 2, 0] }, { ...cactus, pos: [0, CAC_H / 2, 0], rot: [0, 90, 0] }],
    },
    {
      id: 'bench', label: '정원 벤치', gap: 0.35, pos: [1.05, T, 0.55], rot: [0, -25, 0],
      pieces: [
        { ...seatSide, pos: [-0.4, 0.31, 0], rot: [0, -90, 0] },
        { ...seatSide, pos: [0.4, 0.31, 0], rot: [0, -90, 0] },
        { ...seat, pos: [0, 0.32 + T / 2, 0.02], rot: [-90, 0, 0] },
        { ...seatBack, pos: [0, 0.48, -0.17], rot: [8, 0, 0] },
      ],
    },
    { id: 'can', label: '물뿌리개', gap: 0.25, pos: [1.25, T + 0.15, -0.15], rot: [0, -35, 0], pieces: [can] },
    { id: 'sign', label: '식물원 팻말', gap: 0.3, pos: [-0.1, T + SIGN_H / 2, 0.98], rot: [0, 10, 0], pieces: [sign] },
  ],
};
