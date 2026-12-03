// KIT-02 · 크리스마스 합판 방
// 모든 부품은 얇은 합판 조각(pieces)으로 이루어져 있고, 조각마다 윤곽선과 앞면 그림이 있습니다.
// 좌표: 방 안쪽 x -1.5~1.5, z -1.1~1.1, 바닥 윗면 y = T
import { T, drawPly } from './ply.js';
import { C, planks, bricks, wainscot, garland, wreathArt, windowFrame, paneHoles, flameArt, giftArt, bow } from './art.js';

const H = 2.1;          // 벽 높이
const FW = 3.1, FD = 2.3; // 바닥 크기
const BACK_Z = -FD / 2 + T / 2;
const LEFT_X = -FW / 2 + T / 2;
const WALL_FACE_Z = -FD / 2 + T; // 뒷벽 앞면
const WALL_FACE_X = -FW / 2 + T; // 옆벽 앞면

const rect = (w, h) => (P) => P.rect(0, 0, w, h);

// ── 바닥 ────────────────────────────────────────────────────
const floor = {
  w: FW, h: FD, seed: 11,
  outline: rect(FW, FD),
  art: (ctx) => {
    planks(ctx, 0, 0, FW, FD, { vertical: false, width: 0.14, seed: 4, colors: ['#a86d3f', '#9c6236', '#b47848', '#93592f'] });
    // 벽난로 앞 벽돌 바닥 (뒷벽 쪽 = v 큰 쪽)
    bricks(ctx, 1.12, FD - 0.36, 0.9, 0.36, 8);
    ctx.strokeStyle = C.woodDark; ctx.lineWidth = 0.02;
    ctx.strokeRect(1.12, FD - 0.36, 0.9, 0.36);
  },
};

// ── 뒷벽: 판자, 벽돌 굴뚝, 창(오른쪽), 가랜드 ───────────────
const BW = { x: 2.18, y: 0.95, w: 0.66, h: 0.66 };
const backWall = {
  w: FW, h: H, seed: 12,
  outline: rect(FW, H),
  holes: paneHoles(BW.x, BW.y, BW.w, BW.h, 3, 3),
  art: (ctx) => {
    planks(ctx, 0, 0, FW, H, { seed: 21 });
    wainscot(ctx, 0, 0, FW, 0.55);
    // 굴뚝
    bricks(ctx, 1.17, 0, 0.8, H, 3);
    ctx.fillStyle = 'rgba(60,25,15,0.25)';
    ctx.fillRect(1.17, 0, 0.012, H); ctx.fillRect(1.958, 0, 0.012, H);
    // 화덕 안쪽 (맨틀 아치 뒤로 보이는 부분)
    ctx.fillStyle = '#24140e';
    ctx.beginPath(); ctx.moveTo(1.34, 0); ctx.lineTo(1.34, 0.32); ctx.quadraticCurveTo(1.57, 0.5, 1.8, 0.32); ctx.lineTo(1.8, 0); ctx.fill();
    flameArt(ctx, 1.57, 0.02, 0.38);
    windowFrame(ctx, BW.x, BW.y, BW.w, BW.h);
    garland(ctx, 0.1, 1.1, 1.88, 0.12, 3, 3);
    garland(ctx, 2.05, 2.97, 1.88, 0.1, 4, 2);
    // 위쪽 몰딩
    ctx.fillStyle = C.woodDark; ctx.fillRect(0, H - 0.07, FW, 0.07);
    ctx.fillStyle = C.wood; ctx.fillRect(0, H - 0.1, FW, 0.03);
  },
};

// ── 왼쪽 벽: 판자, 창(가운데), 창 위 가랜드 ─────────────────
const LW_W = FD - T;
const LWIN = { x: 0.75, y: 0.9, w: 0.82, h: 0.66 };
const leftWall = {
  w: LW_W, h: H, seed: 13,
  outline: rect(LW_W, H),
  holes: paneHoles(LWIN.x, LWIN.y, LWIN.w, LWIN.h, 4, 3),
  art: (ctx) => {
    planks(ctx, 0, 0, LW_W, H, { seed: 22 });
    wainscot(ctx, 0, 0, LW_W, 0.55);
    windowFrame(ctx, LWIN.x, LWIN.y, LWIN.w, LWIN.h);
    garland(ctx, LWIN.x - 0.12, LWIN.x + LWIN.w + 0.12, LWIN.y + LWIN.h + 0.16, 0.08, 7, 3);
    ctx.fillStyle = C.woodDark; ctx.fillRect(0, H - 0.07, LW_W, 0.07);
    ctx.fillStyle = C.wood; ctx.fillRect(0, H - 0.1, LW_W, 0.03);
  },
};

// ── 러그 (타원) ─────────────────────────────────────────────
const rug = {
  w: 1.5, h: 1.0, seed: 14,
  outline: (P) => P.ellipse(0.75, 0.5, 0.75, 0.5),
  art: (ctx) => {
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.ellipse(0.75, 0.5, 0.75, 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.cream; ctx.lineWidth = 0.03;
    for (const k of [0.88, 0.7]) { ctx.beginPath(); ctx.ellipse(0.75, 0.5, 0.75 * k, 0.5 * k, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = C.green; ctx.lineWidth = 0.02;
    ctx.beginPath(); ctx.ellipse(0.75, 0.5, 0.75 * 0.79, 0.5 * 0.79, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = C.cream;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(0.75 + Math.cos(a) * 0.38, 0.5 + Math.sin(a) * 0.24, 0.025, 0, Math.PI * 2); ctx.fill();
    }
  },
};

// ── 벽난로 맨틀 (앞판 + 선반) ───────────────────────────────
const mantelFront = {
  w: 0.95, h: 0.75, seed: 15,
  outline: (P) => P.moveTo(0, 0).lineTo(0.25, 0).lineTo(0.25, 0.28).quad(0.475, 0.5, 0.7, 0.28).lineTo(0.7, 0).lineTo(0.95, 0).lineTo(0.95, 0.75).lineTo(0, 0.75).close(),
  art: (ctx) => {
    bricks(ctx, 0, 0, 0.95, 0.75, 6);
    ctx.strokeStyle = C.mortar; ctx.lineWidth = 0.03;
    ctx.beginPath(); ctx.moveTo(0.25, 0); ctx.lineTo(0.25, 0.28); ctx.quadraticCurveTo(0.475, 0.5, 0.7, 0.28); ctx.lineTo(0.7, 0); ctx.stroke();
    ctx.fillStyle = C.woodDark; ctx.fillRect(0, 0.66, 0.95, 0.09);
  },
};
const mantelShelf = {
  w: 1.12, h: 0.2, seed: 16,
  outline: (P) => P.moveTo(0, 0).lineTo(1.12, 0).lineTo(1.12, 0.14).quad(1.12, 0.2, 1.06, 0.2).lineTo(0.06, 0.2).quad(0, 0.2, 0, 0.14).close(),
  art: (ctx) => { ctx.fillStyle = C.wood; ctx.fillRect(0, 0, 1.12, 0.2); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, 0.15, 1.12, 0.02); },
};

// ── 양말 ────────────────────────────────────────────────────
function stocking(body, cuff, seed) {
  return {
    w: 0.15, h: 0.24, seed,
    outline: (P) => P.moveTo(0.03, 0.24).lineTo(0.11, 0.24).lineTo(0.11, 0.1).quad(0.15, 0.06, 0.13, 0.02).quad(0.1, -0.01, 0.04, 0.02).quad(0.0, 0.04, 0.03, 0.09).close(),
    art: (ctx) => {
      ctx.fillStyle = body; ctx.fillRect(0, 0, 0.15, 0.24);
      ctx.fillStyle = cuff; ctx.fillRect(0, 0.18, 0.15, 0.06);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0.05 + (i % 2) * 0.04, 0.06 + i * 0.03, 0.007, 0, Math.PI * 2); ctx.fill(); }
    },
  };
}

// ── 트리 (같은 실루엣 2장을 십자로 끼움) ─────────────────────
const TREE_W = 0.95, TREE_H = 1.32;
const TIERS = [
  { yb: 0.14, hw: 0.47 },
  { yb: 0.44, hw: 0.38 },
  { yb: 0.72, hw: 0.29 },
  { yb: 0.98, hw: 0.2 },
];
function treeOutline(P) {
  const cx = TREE_W / 2;
  const L = [[cx - 0.06, 0], [cx - 0.06, TIERS[0].yb]];
  TIERS.forEach((t, i) => {
    L.push([cx - t.hw, t.yb]);
    const next = TIERS[i + 1];
    if (next) L.push([cx - next.hw * 0.55, next.yb]);
  });
  const apex = [cx, TREE_H];
  const R = L.map(([x, y]) => [TREE_W - x, y]).reverse();
  P.poly([...L, apex, ...R]);
}
function treeArt(seed) {
  return (ctx) => {
    const cx = TREE_W / 2;
    ctx.fillStyle = C.woodDark; ctx.fillRect(cx - 0.06, 0, 0.12, 0.2);
    TIERS.forEach((t, i) => {
      const top = TIERS[i + 1] ? TIERS[i + 1].yb + 0.12 : TREE_H;
      ctx.fillStyle = i % 2 ? C.greenDark : C.green;
      ctx.beginPath(); ctx.moveTo(cx - t.hw, t.yb); ctx.lineTo(cx, top + 0.05); ctx.lineTo(cx + t.hw, t.yb); ctx.closePath(); ctx.fill();
      // 가지 결
      ctx.strokeStyle = 'rgba(20,50,30,0.45)'; ctx.lineWidth = 0.008;
      for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(cx + k * t.hw * 0.25, t.yb + 0.01); ctx.lineTo(cx + k * t.hw * 0.08, t.yb + 0.16); ctx.stroke(); }
      // 가랜드 줄
      ctx.strokeStyle = C.gold; ctx.lineWidth = 0.012;
      ctx.beginPath(); ctx.moveTo(cx - t.hw * 0.85, t.yb + 0.06); ctx.quadraticCurveTo(cx, t.yb - 0.02 + 0.1, cx + t.hw * 0.7, t.yb + 0.16); ctx.stroke();
      // 오너먼트
      for (let k = 0; k < 4; k++) {
        const ox = cx + (k - 1.5) * t.hw * 0.42, oy = t.yb + 0.04 + (k % 2) * 0.05;
        ctx.fillStyle = (k + i + seed) % 3 === 0 ? C.gold : (k + i) % 3 === 1 ? C.red : C.cream;
        ctx.beginPath(); ctx.arc(ox, oy, 0.022, 0, Math.PI * 2); ctx.fill();
      }
    });
  };
}
const star = {
  w: 0.2, h: 0.2, seed: 18,
  outline: (P) => {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 0.042 : 0.1; pts.push([0.1 + Math.cos(a) * r, 0.1 + Math.sin(a) * r]); }
    P.poly(pts);
  },
  art: (ctx) => { ctx.fillStyle = C.gold; ctx.fillRect(0, 0, 0.2, 0.2); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(0.08, 0.12, 0.02, 0, Math.PI * 2); ctx.fill(); },
};

// ── 선물 상자 (세워 두는 판) ─────────────────────────────────
function gift(w, h, body, ribbon, seed) {
  return {
    w, h, seed,
    outline: (P) => P.moveTo(0, 0).lineTo(w, 0).lineTo(w, h - 0.05).lineTo(w / 2 + 0.06, h - 0.05).quad(w / 2 + 0.07, h + 0.005, w / 2, h - 0.02).quad(w / 2 - 0.07, h + 0.005, w / 2 - 0.06, h - 0.05).lineTo(0, h - 0.05).close(),
    art: (ctx) => giftArt(ctx, w, h, body, ribbon),
  };
}

// ── 흔들의자: 옆판 2장 + 좌판 + 등판 ─────────────────────────
const chairSide = {
  w: 0.64, h: 0.86, seed: 19,
  outline: (P) => P.moveTo(0, 0.1).quad(0.32, -0.06, 0.64, 0.12).lineTo(0.62, 0.17).lineTo(0.64, 0.84).lineTo(0.56, 0.86).lineTo(0.52, 0.57).lineTo(0.11, 0.57).quad(0.03, 0.56, 0.05, 0.5).lineTo(0.09, 0.47).lineTo(0.08, 0.15).lineTo(0.04, 0.135).close(),
  holes: [
    (P) => P.moveTo(0.14, 0.13).quad(0.3, 0.06, 0.46, 0.13).lineTo(0.47, 0.3).lineTo(0.14, 0.3).close(),
    (P) => P.poly([[0.14, 0.36], [0.48, 0.36], [0.5, 0.51], [0.14, 0.51]]),
  ],
  art: (ctx) => {
    ctx.fillStyle = C.wood; ctx.fillRect(0, -0.1, 0.7, 1);
    ctx.strokeStyle = 'rgba(255,230,190,0.25)'; ctx.lineWidth = 0.01;
    ctx.beginPath(); ctx.moveTo(0.02, 0.11); ctx.quadraticCurveTo(0.32, -0.03, 0.62, 0.14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.12, 0.555); ctx.lineTo(0.52, 0.555); ctx.stroke();
  },
};
const chairSeat = {
  w: 0.46, h: 0.4, seed: 20,
  outline: (P) => P.moveTo(0, 0).lineTo(0.46, 0).lineTo(0.46, 0.34).quad(0.46, 0.4, 0.4, 0.4).lineTo(0.06, 0.4).quad(0, 0.4, 0, 0.34).close(),
  art: (ctx) => {
    ctx.fillStyle = C.woodLight; ctx.fillRect(0, 0, 0.46, 0.4);
    // 체크무늬 방석
    ctx.fillStyle = C.red; ctx.fillRect(0.05, 0.05, 0.36, 0.3);
    ctx.fillStyle = 'rgba(30,70,40,0.6)';
    for (let i = 0; i < 4; i++) { ctx.fillRect(0.05 + i * 0.09 + 0.02, 0.05, 0.025, 0.3); ctx.fillRect(0.05, 0.05 + i * 0.075 + 0.02, 0.36, 0.02); }
  },
};
const chairBack = {
  w: 0.46, h: 0.5, seed: 21,
  outline: (P) => P.moveTo(0, 0).lineTo(0.46, 0).lineTo(0.46, 0.4).quad(0.23, 0.56, 0, 0.4).close(),
  holes: [0, 1, 2, 3].map((i) => (P) => P.rect(0.07 + i * 0.09, 0.07, 0.045, 0.28)),
  art: (ctx) => { ctx.fillStyle = C.wood; ctx.fillRect(0, 0, 0.46, 0.5); },
};

// ── 둥근 테이블: 상판 + 받침 2장(십자) ──────────────────────
const tableTop = {
  w: 0.62, h: 0.62, seed: 22,
  outline: (P) => P.circle(0.31, 0.31, 0.31),
  art: (ctx) => {
    ctx.fillStyle = C.woodLight; ctx.fillRect(0, 0, 0.62, 0.62);
    ctx.strokeStyle = 'rgba(90,50,20,0.3)'; ctx.lineWidth = 0.008;
    for (const r of [0.27, 0.2, 0.12]) { ctx.beginPath(); ctx.arc(0.31, 0.31, r, 0, Math.PI * 2); ctx.stroke(); }
  },
};
const tableLeg = {
  w: 0.44, h: 0.5, seed: 23,
  outline: (P) => P.poly([[0, 0], [0.44, 0], [0.42, 0.04], [0.27, 0.08], [0.25, 0.15], [0.3, 0.25], [0.245, 0.38], [0.27, 0.46], [0.33, 0.5], [0.11, 0.5], [0.17, 0.46], [0.195, 0.38], [0.14, 0.25], [0.19, 0.15], [0.17, 0.08], [0.02, 0.04]]),
  art: (ctx) => { ctx.fillStyle = C.wood; ctx.fillRect(0, 0, 0.44, 0.5); ctx.fillStyle = 'rgba(255,230,190,0.2)'; ctx.fillRect(0.21, 0.08, 0.015, 0.4); },
};

// ── 양초 ────────────────────────────────────────────────────
const candle = {
  w: 0.08, h: 0.2, seed: 24,
  outline: (P) => P.moveTo(0.02, 0).lineTo(0.06, 0).lineTo(0.06, 0.13).lineTo(0.05, 0.13).quad(0.07, 0.17, 0.04, 0.2).quad(0.01, 0.17, 0.03, 0.13).lineTo(0.02, 0.13).close(),
  art: (ctx) => {
    ctx.fillStyle = C.cream; ctx.fillRect(0, 0, 0.08, 0.13);
    ctx.fillStyle = C.gold; ctx.fillRect(0, 0, 0.08, 0.025);
    ctx.fillStyle = '#f6c64a'; ctx.beginPath(); ctx.ellipse(0.04, 0.16, 0.017, 0.03, 0, 0, Math.PI * 2); ctx.fill();
  },
};

// ── 수납장 (앞판 + 윗판 + 옆판 2장) ─────────────────────────
const cabFront = {
  w: 0.8, h: 0.46, seed: 25,
  outline: (P) => P.moveTo(0, 0).lineTo(0.06, 0).lineTo(0.06, 0.05).lineTo(0.74, 0.05).lineTo(0.74, 0).lineTo(0.8, 0).lineTo(0.8, 0.46).lineTo(0, 0.46).close(),
  art: (ctx) => {
    ctx.fillStyle = C.woodLight; ctx.fillRect(0, 0, 0.8, 0.46);
    ctx.strokeStyle = C.woodDark; ctx.lineWidth = 0.012;
    for (let i = 0; i < 3; i++) { ctx.strokeRect(0.07 + i * 0.225, 0.1, 0.2, 0.28); ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(0.17 + i * 0.225, 0.3, 0.014, 0, Math.PI * 2); ctx.fill(); }
  },
};
const cabTop = { w: 0.86, h: 0.3, seed: 26, outline: rect(0.86, 0.3), art: (ctx) => { ctx.fillStyle = C.wood; ctx.fillRect(0, 0, 0.86, 0.3); } };
const cabSide = { w: 0.28, h: 0.46, seed: 27, outline: rect(0.28, 0.46), art: (ctx) => { ctx.fillStyle = C.wood; ctx.fillRect(0, 0, 0.28, 0.46); } };

// ── 책장 (선반 칸이 뚫린 앞판 + 뒤판) ───────────────────────
const shelfFront = {
  w: 0.52, h: 0.92, seed: 28,
  outline: rect(0.52, 0.92),
  holes: [0, 1, 2].map((i) => (P) => P.rect(0.05, 0.07 + i * 0.28, 0.42, 0.22)),
  art: (ctx) => { ctx.fillStyle = C.wood; ctx.fillRect(0, 0, 0.52, 0.92); ctx.fillStyle = C.woodDark; ctx.fillRect(0, 0.89, 0.52, 0.03); },
};
const shelfBack = {
  w: 0.52, h: 0.92, seed: 29,
  outline: rect(0.52, 0.92),
  art: (ctx) => {
    ctx.fillStyle = '#6f4527'; ctx.fillRect(0, 0, 0.52, 0.92);
    const cols = [C.red, C.green, C.cream, '#2c3e63', C.gold, '#7b2d26'];
    for (let s = 0; s < 3; s++) {
      let x = 0.06;
      let i = s * 3;
      while (x < 0.44) {
        const bw = 0.028 + ((i * 37) % 10) / 400, bh = 0.13 + ((i * 53) % 7) / 100;
        if (x + bw > 0.46) break;
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(x, 0.07 + s * 0.28, bw, bh);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, 0.07 + s * 0.28 + bh * 0.7, bw, 0.008);
        x += bw + 0.004; i++;
      }
    }
  },
};

// ── 액자, 리스 ──────────────────────────────────────────────
const frame = {
  w: 0.38, h: 0.3, seed: 30,
  outline: rect(0.38, 0.3),
  art: (ctx) => {
    ctx.fillStyle = C.woodDark; ctx.fillRect(0, 0, 0.38, 0.3);
    ctx.fillStyle = C.cream; ctx.fillRect(0.04, 0.04, 0.3, 0.22);
    // 눈 덮인 작은 집 그림
    ctx.fillStyle = '#c9d6ea'; ctx.fillRect(0.04, 0.04, 0.3, 0.07);
    ctx.fillStyle = C.red; ctx.fillRect(0.15, 0.08, 0.09, 0.07);
    ctx.fillStyle = C.woodDark; ctx.beginPath(); ctx.moveTo(0.13, 0.15); ctx.lineTo(0.195, 0.21); ctx.lineTo(0.26, 0.15); ctx.fill();
    ctx.fillStyle = C.green;
    for (const x of [0.08, 0.3]) { ctx.beginPath(); ctx.moveTo(x - 0.03, 0.08); ctx.lineTo(x, 0.2); ctx.lineTo(x + 0.03, 0.08); ctx.fill(); }
  },
};
const wreath = {
  w: 0.4, h: 0.44, seed: 31,
  outline: (P) => P.circle(0.2, 0.24, 0.19),
  holes: [(P) => P.circle(0.2, 0.24, 0.09)],
  art: (ctx) => wreathArt(ctx, 0.2, 0.24, 0.14),
};

// ─────────────────────────────────────────────────────────────
const MANTEL = [0.12, T + 0.375, WALL_FACE_Z + 0.07];

export const christmasKit = {
  code: 'KIT-02',
  name: '크리스마스 합판 방',
  frames: {
    chair: { pos: [0.85, T, 0.25], rotY: -125 },
    table: { pos: [-0.12, 2 * T, 0.42] },
  },
  text: { idle: '통통 튀는 부품을 판에서 떼어 방 안 자리에 놓아 보세요', done: '완성! 메리 크리스마스' },
  glow: {
    fire: [MANTEL[0], T + 0.15, WALL_FACE_Z + 0.12],
  },
  lights: [
    { pos: [MANTEL[0], T + 0.15, WALL_FACE_Z + 0.12], color: '#ff8a3a', intensity: 2.0, distance: 3.5, flicker: true },
    { pos: [-1.0, T + 0.9, -0.3], color: '#ffc070', intensity: 1.8, distance: 3.5 },
    { pos: [0.2, T + 1.8, 0.4], color: '#ffd6a0', intensity: 1.3, distance: 5, decay: 1.5 },
  ],
  windows: [
    // 창밖 밤하늘과 눈: 벽 바깥쪽에 둠
    { center: [-FW / 2 + BW.x + BW.w / 2, T + BW.y + BW.h / 2, -FD / 2 - 0.12], size: [BW.w + 0.2, BW.h + 0.2], normal: 'z' },
    { center: [-FW / 2 - 0.12, T + LWIN.y + LWIN.h / 2, FD / 2 - T - (LWIN.x + LWIN.w / 2)], size: [LWIN.w + 0.2, LWIN.h + 0.2], normal: 'x' },
  ],
  needs: {
    'wall-back': ['floor'], 'wall-left': ['floor'],
    mantel: ['wall-back'], stockings: ['mantel'], wreath: ['mantel'],
    frame: ['wall-back'], cabinet: ['wall-back'], 'gifts-top': ['cabinet'],
    bookshelf: ['wall-left'], tree: ['floor'], 'gifts-tree': ['tree'],
    rug: ['floor'], table: ['rug'], candle: ['table'], chair: ['floor'],
  },
  parts: [
    { id: 'floor', label: '바닥', big: true, gap: 0, pos: [0, T / 2, 0], rot: [-90, 0, 0], pieces: [floor] },
    { id: 'wall-back', label: '뒷벽', big: true, gap: 0.6, pos: [0, T + H / 2, BACK_Z], pieces: [backWall] },
    { id: 'wall-left', label: '왼쪽 벽', big: true, gap: 0.6, pos: [LEFT_X, T + H / 2, T / 2], rot: [0, 90, 0], pieces: [leftWall] },
    { id: 'rug', label: '러그', gap: 0.4, pos: [-0.12, T + T / 2, 0.42], rot: [-90, 0, 0], pieces: [rug] },
    {
      id: 'mantel', label: '벽난로', gap: 0.35, pos: MANTEL,
      pieces: [{ ...mantelFront }, { ...mantelShelf, pos: [0, 0.375 + T / 2, -0.04], rot: [-90, 0, 0] }],
    },
    {
      id: 'stockings', label: '양말 셋', gap: 0.3, pos: [MANTEL[0], T + 0.6, WALL_FACE_Z + 0.07 + T + 0.004],
      pieces: [stocking(C.red, C.cream, 41), stocking(C.green, C.cream, 42), stocking(C.red, '#f6f1e6', 43)].map((s, i) => ({ ...s, pos: [(i - 1) * 0.28, 0, 0], rot: [0, 0, (i - 1) * -4] })),
    },
    { id: 'wreath', label: '리스', gap: 0.25, pos: [MANTEL[0], T + 1.32, WALL_FACE_Z + T / 2 + 0.003], pieces: [wreath] },
    { id: 'frame', label: '액자', gap: 0.25, pos: [-1.0, T + 1.62, WALL_FACE_Z + T / 2 + 0.003], pieces: [frame] },
    {
      id: 'cabinet', label: '수납장', gap: 0.3, pos: [0.98, T, WALL_FACE_Z + 0.3],
      pieces: [
        { ...cabFront, pos: [0, 0.23, 0] },
        { ...cabTop, pos: [0, 0.46 + T / 2, -0.13], rot: [-90, 0, 0] },
        { ...cabSide, pos: [-0.38, 0.23, -0.15], rot: [0, 90, 0] },
        { ...cabSide, pos: [0.38, 0.23, -0.15], rot: [0, 90, 0] },
      ],
    },
    {
      id: 'gifts-top', label: '수납장 위 선물', gap: 0.25, pos: [0.98, T + 0.46 + T, WALL_FACE_Z + 0.2],
      pieces: [
        { ...gift(0.26, 0.22, C.green, C.red, 51), pos: [-0.2, 0.11, 0], rot: [0, 8, 0] },
        { ...gift(0.2, 0.16, C.gold, C.red, 52), pos: [0.08, 0.08, 0.05], rot: [0, -6, 0] },
        { ...gift(0.14, 0.26, C.red, C.gold, 53), pos: [0.27, 0.13, -0.02], rot: [0, -12, 0] },
      ],
    },
    {
      id: 'bookshelf', label: '책장', gap: 0.3, pos: [WALL_FACE_X + 0.14, T + 0.46, 0.72], rot: [0, 90, 0],
      pieces: [{ ...shelfFront, pos: [0, 0, 0.09] }, { ...shelfBack, pos: [0, 0, -0.09] }],
    },
    {
      id: 'tree', label: '크리스마스트리', gap: 0.35, pos: [-0.98, T + TREE_H / 2, -0.58],
      pieces: [
        { w: TREE_W, h: TREE_H, seed: 17, outline: treeOutline, art: treeArt(0) },
        { w: TREE_W, h: TREE_H, seed: 17, outline: treeOutline, art: treeArt(1), rot: [0, 90, 0] },
        { ...star, pos: [0, TREE_H / 2 + 0.06, 0.03] },
      ],
    },
    {
      id: 'gifts-tree', label: '트리 밑 선물', gap: 0.3, pos: [-0.85, T, -0.15],
      pieces: [
        { ...gift(0.3, 0.24, C.red, C.gold, 54), pos: [-0.12, 0.12, 0], rot: [0, 25, 0] },
        { ...gift(0.22, 0.3, C.cream, C.red, 55), pos: [0.2, 0.15, -0.1], rot: [0, -20, 0] },
        { ...gift(0.24, 0.16, C.green, C.gold, 56), pos: [0.05, 0.08, 0.16], rot: [0, 5, 0] },
      ],
    },
    {
      id: 'table', label: '둥근 테이블', gap: 0.3, frame: 'table',
      pieces: [
        { ...tableLeg, pos: [0, 0.25, 0] },
        { ...tableLeg, pos: [0, 0.25, 0], rot: [0, 90, 0] },
        { ...tableTop, pos: [0, 0.5 + T / 2, 0], rot: [-90, 0, 0] },
      ],
    },
    { id: 'candle', label: '양초', gap: 0.22, frame: 'table', pos: [0.08, 0.5 + T + 0.1, -0.05], pieces: [candle] },
    {
      id: 'chair', label: '흔들의자', gap: 0.3, frame: 'chair',
      pieces: [
        { ...chairSide, pos: [-0.22, 0.43, 0], rot: [0, 90, 0] },
        { ...chairSide, pos: [0.22, 0.43, 0], rot: [0, 90, 0] },
        { ...chairSeat, pos: [0, 0.33, 0.0], rot: [-90, 0, 0] },
        { ...chairBack, pos: [0, 0.62, -0.23], rot: [-12, 0, 0] },
      ],
    },
  ],
};
