// 합판 위에 인쇄/그린 그림들 (캔버스, 단위 좌표, y 위쪽)
import { rng } from './ply.js';

export const C = {
  plank: ['#c8935e', '#bd8754', '#d09d68', '#b97f4c'],
  plankLine: 'rgba(80,45,20,0.55)',
  wainscot: '#7a4a2a',
  wainscotDark: '#5e381f',
  brick: ['#a9472f', '#b5533a', '#9c3f2a', '#b04a32'],
  mortar: '#d9b99b',
  green: '#2f6b3f',
  greenDark: '#245534',
  greenLight: '#4c8a4f',
  red: '#b3322b',
  gold: '#e2b24a',
  cream: '#f2e6cf',
  wood: '#8a5a35',
  woodLight: '#a8754a',
  woodDark: '#5e3a20',
  night: '#1b2a4a',
};

export function planks(ctx, x, y, w, h, { vertical = true, width = 0.16, seed = 1, colors = C.plank } = {}) {
  const r = rng(seed);
  ctx.save();
  if (vertical) {
    for (let px = x; px < x + w; px += width) {
      ctx.fillStyle = colors[Math.floor(r() * colors.length)];
      ctx.globalAlpha = 0.88;
      ctx.fillRect(px, y, width, h);
      ctx.globalAlpha = 1;
      grain(ctx, px, y, width, h, r, true);
      ctx.fillStyle = C.plankLine;
      ctx.fillRect(px, y, 0.008, h);
    }
  } else {
    let row = 0;
    for (let py = y; py < y + h; py += width, row++) {
      let px = x - r() * 0.6;
      while (px < x + w) {
        const len = 0.5 + r() * 0.6;
        ctx.fillStyle = colors[Math.floor(r() * colors.length)];
        ctx.globalAlpha = 0.9;
        ctx.fillRect(px, py, len, width);
        ctx.globalAlpha = 1;
        grain(ctx, px, py, len, width, r, false);
        ctx.fillStyle = C.plankLine;
        ctx.fillRect(px, py, 0.008, width);
        px += len;
      }
      ctx.fillStyle = C.plankLine;
      ctx.fillRect(x, py, w, 0.008);
    }
  }
  ctx.restore();
}

function grain(ctx, x, y, w, h, r, vertical) {
  ctx.strokeStyle = 'rgba(90,50,20,0.16)';
  ctx.lineWidth = 0.004;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    if (vertical) {
      const gx = x + 0.02 + r() * (w - 0.04);
      ctx.moveTo(gx, y);
      ctx.bezierCurveTo(gx + (r() - 0.5) * 0.03, y + h * 0.3, gx + (r() - 0.5) * 0.03, y + h * 0.7, gx, y + h);
    } else {
      const gy = y + 0.02 + r() * (h - 0.04);
      ctx.moveTo(x, gy);
      ctx.bezierCurveTo(x + w * 0.3, gy + (r() - 0.5) * 0.03, x + w * 0.7, gy + (r() - 0.5) * 0.03, x + w, gy);
    }
    ctx.stroke();
  }
  // 옹이
  if (r() < 0.25) {
    ctx.strokeStyle = 'rgba(90,50,20,0.25)';
    const cx = x + r() * w, cy = y + r() * h;
    ctx.beginPath(); ctx.ellipse(cx, cy, 0.018, 0.01, vertical ? Math.PI / 2 : 0, 0, Math.PI * 2); ctx.stroke();
  }
}

export function bricks(ctx, x, y, w, h, seed = 2) {
  const r = rng(seed);
  ctx.save();
  ctx.fillStyle = C.mortar;
  ctx.fillRect(x, y, w, h);
  const bh = 0.06, bw = 0.15, m = 0.012;
  let row = 0;
  for (let py = y; py < y + h; py += bh, row++) {
    for (let px = x - (row % 2 ? bw / 2 : 0); px < x + w; px += bw) {
      ctx.fillStyle = C.brick[Math.floor(r() * C.brick.length)];
      const x0 = Math.max(px + m / 2, x), x1 = Math.min(px + bw - m / 2, x + w);
      if (x1 > x0) ctx.fillRect(x0, py + m / 2, x1 - x0, bh - m);
    }
  }
  ctx.restore();
}

export function wainscot(ctx, x, y, w, h, panel = 0.42) {
  ctx.save();
  ctx.fillStyle = C.wainscot;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = C.wainscotDark;
  ctx.lineWidth = 0.012;
  const n = Math.max(1, Math.round(w / panel));
  const pw = w / n;
  for (let i = 0; i < n; i++) {
    ctx.strokeRect(x + i * pw + 0.05, y + 0.07, pw - 0.1, h - 0.16);
  }
  ctx.fillStyle = C.woodDark;
  ctx.fillRect(x, y + h - 0.03, w, 0.03);
  ctx.restore();
}

export function garland(ctx, x0, x1, y, sag = 0.12, seed = 5, bows = 3) {
  const r = rng(seed);
  ctx.save();
  const pt = (s) => [x0 + (x1 - x0) * s, y - Math.sin(s * Math.PI) * sag];
  for (let i = 0; i <= 60; i++) {
    const [px, py] = pt(i / 60);
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = [C.green, C.greenDark, C.greenLight][Math.floor(r() * 3)];
      ctx.beginPath(); ctx.arc(px + (r() - 0.5) * 0.04, py + (r() - 0.5) * 0.04, 0.022 + r() * 0.012, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 작은 장식 공
  for (let i = 1; i < 10; i++) {
    const [px, py] = pt(i / 10);
    ctx.fillStyle = i % 2 ? C.red : C.gold;
    ctx.beginPath(); ctx.arc(px, py - 0.035, 0.016, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i <= bows - 1; i++) bow(ctx, ...pt(bows === 1 ? 0.5 : i / (bows - 1)), 0.05);
  ctx.restore();
}

export function bow(ctx, x, y, s) {
  ctx.save();
  ctx.fillStyle = C.red;
  ctx.beginPath(); ctx.ellipse(x - s * 0.6, y, s * 0.6, s * 0.35, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + s * 0.6, y, s * 0.6, s * 0.35, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s * 0.5, y - s * 1.1); ctx.lineTo(x - s * 0.2, y - s * 1.0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * 0.5, y - s * 1.1); ctx.lineTo(x + s * 0.2, y - s * 1.0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8e231e';
  ctx.beginPath(); ctx.arc(x, y, s * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function wreathArt(ctx, cx, cy, r, seed = 9) {
  const rr = rng(seed);
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    const d = r + (rr() - 0.5) * r * 0.35;
    ctx.fillStyle = [C.green, C.greenDark, C.greenLight][Math.floor(rr() * 3)];
    ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * 0.18, r * 0.09, a + 0.8, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    ctx.fillStyle = C.red;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.07, 0, Math.PI * 2); ctx.fill();
  }
  bow(ctx, cx, cy - r * 0.95, r * 0.35);
  ctx.restore();
}

// 창살 둘레 나무 틀(인쇄)
export function windowFrame(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = C.woodDark;
  const f = 0.05;
  ctx.fillRect(x - f, y - f, w + f * 2, f);
  ctx.fillRect(x - f, y + h, w + f * 2, f);
  ctx.fillRect(x - f, y, f, h);
  ctx.fillRect(x + w, y, f, h);
  ctx.fillStyle = C.wood;
  ctx.fillRect(x - f - 0.03, y - f - 0.035, w + f * 2 + 0.06, 0.04); // 창턱
  ctx.restore();
}

// 창 구멍(창살 사이 유리칸) 목록
export function paneHoles(x, y, w, h, cols, rows, bar = 0.035) {
  const out = [];
  const pw = (w - bar * (cols - 1)) / cols, ph = (h - bar * (rows - 1)) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const px = x + i * (pw + bar), py = y + j * (ph + bar);
    out.push((P) => P.rect(px, py, pw, ph));
  }
  return out;
}

export function flameArt(ctx, cx, y, w) {
  ctx.save();
  ctx.fillStyle = '#2a1a12';
  ctx.fillRect(cx - w * 0.45, y, w * 0.9, w * 0.08);
  for (const [dx, s, col] of [[-0.18, 0.9, '#e2622a'], [0.15, 0.8, '#e2622a'], [0, 1.1, '#f08a2a'], [-0.05, 0.7, '#f6c64a'], [0.07, 0.6, '#fbe27a']]) {
    ctx.fillStyle = col;
    const fx = cx + dx * w, fh = w * 0.6 * s;
    ctx.beginPath();
    ctx.moveTo(fx - w * 0.12 * s, y + w * 0.06);
    ctx.quadraticCurveTo(fx - w * 0.14 * s, y + fh * 0.5, fx, y + fh);
    ctx.quadraticCurveTo(fx + w * 0.14 * s, y + fh * 0.5, fx + w * 0.12 * s, y + w * 0.06);
    ctx.fill();
  }
  ctx.restore();
}

export function giftArt(ctx, w, h, body, ribbon) {
  ctx.save();
  ctx.fillStyle = body;
  ctx.fillRect(0.01, 0.01, w - 0.02, h - 0.06);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(0.04 + (i * 0.37 % 1) * (w - 0.08), 0.04 + ((i * 0.61) % 1) * (h - 0.12), 0.01, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = ribbon;
  ctx.fillRect(w / 2 - 0.015, 0, 0.03, h - 0.05);
  ctx.fillRect(0, (h - 0.05) * 0.55, w, 0.025);
  // 뚜껑 선
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0.01, h - 0.1, w - 0.02, 0.01);
  bow(ctx, w / 2, h - 0.05, Math.min(0.045, w * 0.18));
  ctx.restore();
}
