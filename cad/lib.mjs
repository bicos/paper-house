// 키트 부품을 Partdown(3D Builds의 CAD 언어)으로 적어 주는 도구.
// 단위 mm. 조각은 모두 판에 누운 자세(XY 평면, 앞면이 +Z)로 그립니다.
export const T = 4; // 기본 합판 두께

const n = (v) => {
  const r = Math.round(v * 1000) / 1000;
  return Object.is(r, -0) ? '0' : String(r);
};
const pt = (p) => `[${p.map(n).join(', ')}]`;

// ── 2D 도형 (Partdown 식을 문자열로) ─────────────────────────
export const R = (x, y, w, h, o = {}) =>
  `rect(${n(w)}, ${n(h)}, center: ${pt([x + w / 2, y + h / 2])}${o.c ? `, corner: ${Array.isArray(o.c) ? pt(o.c) : n(o.c)}` : ''}${o.turn ? `, turn: ${n(o.turn)} deg` : ''})`;
export const C = (x, y, r) => `circle(r: ${n(r)}, center: ${pt([x, y])})`;
export const P = (pts, o = {}) => `polygon([${pts.map(pt).join(', ')}]${o.c ? `, corner: ${n(o.c)}` : ''})`;
export const Slot = (a, b, w) => `slot(from: ${pt(a)}, to: ${pt(b)}, width: ${n(w)})`;
export const Line = (pts, w) => `stroke([${pts.map(pt).join(', ')}], width: ${n(w)})`;
/** 직선, 호, 곡선이 섞인 윤곽: ['L',x,y] ['A',x,y,mx,my] (mx,my를 지나는 호) */
export const Path = (start, segs) =>
  `path(${pt(start)}, ${segs.map((s) => (s[0] === 'L' ? `line(${pt([s[1], s[2]])})` : `arc(${pt([s[1], s[2]])}, through: ${pt([s[3], s[4]])})`)).join(', ')})`;
export const sum = (...s) => s.flat(Infinity).filter(Boolean).join(' + ');
export const sub = (a, ...b) => {
  const f = b.flat(Infinity).filter(Boolean);
  return f.length ? `(${a}) - ${f.map((x) => `(${x})`).join(' - ')}` : a;
};
export const and = (a, b) => `(${a}) & (${b})`;
export const off = (a, d) => `offset(${a}, ${n(d)})`;
export const Txt = (s, h, x, y, font = 'bold') => `text("${s}", height: ${n(h)}, font: ${font}, at: ${pt([x, y])}, align: center)`;

// ── 점 만들기 ───────────────────────────────────────────────
export function rng(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
/** 점들을 지나는 매끄러운 닫힌/열린 곡선을 잘게 나눔 (Catmull-Rom) */
export function smooth(pts, { closed = true, k = 5 } = {}) {
  const N = pts.length, out = [];
  const at = (i) => (closed ? pts[(i + N) % N] : pts[Math.min(N - 1, Math.max(0, i))]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  if (!closed) out.push(pts[N - 1]);
  return out;
}
export const mirrorX = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]).reverse();
export const place = (pts, x, y, deg = 0, s = 1) => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a) * s, d = Math.sin(a) * s;
  return pts.map(([u, v]) => [x + u * c - v * d, y + u * d + v * c]);
};
/** 점이 다각형 안에서 m 이상 안쪽인지 */
export function within(poly, x, y, m = 0) {
  let c = false, d = 1e9;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
    d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
  }
  return c && d >= m;
}
/** 뾰족한 잎: 밑동이 (0,0), +x로 len */
export const leafPts = (len, wid, m = 4) => {
  const up = [], lo = [];
  for (let i = 1; i < m; i++) {
    const t = i / m, w = (wid / 2) * Math.sin(Math.PI * t ** 0.8);
    up.push([len * t, w]); lo.unshift([len * t, -w]);
  }
  return [[0, 0], ...lo.slice().reverse(), [len, 0], ...up.slice().reverse()];
};
export const leaf = (x, y, len, wid, deg, m) => P(place(leafPts(len, wid, m), x, y, deg));
export const ringPts = (cx, cy, rx, ry, m, wob = () => 1, a0 = 0) =>
  Array.from({ length: m }, (_, i) => { const a = a0 + (i / m) * Math.PI * 2, w = wob(a, i); return [cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w]; });
export const starPts = (cx, cy, r, r2, m = 5, a0 = Math.PI / 2) =>
  Array.from({ length: m * 2 }, (_, i) => { const a = a0 + (i * Math.PI) / m, q = i % 2 ? r2 : r; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });

// ── 조각 ────────────────────────────────────────────────────
// 장식을 윤곽선 안으로 자름. 식이 길어지지 않게 열 개씩 나눔
function clipTo(L, l, s) {
  if (!l.clip) return;
  for (let i = 0; i < s.length; i += 10) L.push(`    inside_${i / 10} = (${s.slice(i, i + 10).map((_, k) => `s${i + k}`).join(' + ')}) & offset(cut_line(), ${n(-(l.clip === true ? 0 : l.clip))})`);
}
/** 긴 윤곽 식을 열두 개씩 나눠 이름을 붙임 → [정의 줄들, 합친 식] */
export function lineDefs(name, body) {
  const terms = [body].flat(Infinity).filter(Boolean);
  if (terms.length <= 12) return [[], sum(terms)];
  const defs = [];
  for (let i = 0; i < terms.length; i += 12) defs.push(`  let ${name}_${i / 12} = formula(is: ${sum(terms.slice(i, i + 12))})`);
  return [defs, defs.map((_, i) => `${name}_${i}()`).join(' + ')];
}
const PLY = '#dfc59a', BURN = '#6a4222';
/**
 * piece({ id, name, t, body, center, paint, layers })
 *  body   : 바깥 윤곽(판에서 떨어지는 선)   holes: 안쪽 구멍들
 *  center : 조각의 원점(이 점이 three.js에서 (0,0,0)이 됨)
 *  layers : [{ h, color, s:[도형…], clip, deep }]  h>0 돋을새김, h<0 새김
 *  domes  : [{ color, h, at:[[x,y,r]…] }]  반구 장식
 */
export function piece(o) {
  const t = o.t ?? T;
  const L = [], [cutDefs, cutExpr] = lineDefs('outline_part', o.body);
  L.push('partdown 2', `part "${o.name}" {`, '  material "Birch plywood" (density: 680 kg/m3)', `  color "${PLY}"`,
    '  made by laser then glue then "painting"', '  or made by cnc_router then glue then "painting"', '');
  L.push(`  param t: length = ${n(t)} in ${n(t * 0.5)}..${n(t * 1.5)} "Plywood thickness"`);
  L.push('  // The line that the laser cuts, shared by the sheet that the piece pops out of', ...cutDefs, `  let cut_line = formula(is: ${cutExpr})`, '');
  const holes = (o.holes ?? []).flat(Infinity);
  L.push('  sketch plate_plan on xy {', '    line = cut_line()');
  holes.forEach((h, i) => L.push(`    hole_${i} = ${h}`));
  L.push(`    outline = line${holes.map((_, i) => ` - hole_${i}`).join('')}`, '  }', '  plate = extrude(plate_plan, t)');
  const colors = [];
  if (o.rim !== 0) {
    L.push('  // The scorched, sanded edge that a laser leaves', `  rim = chamfer(edges(plate.top, plate.sides), ${n(o.rim ?? 0.4)})`);
    colors.push(`  color rim "${o.rimColor ?? BURN}"`);
  }
  if (o.paint) colors.push(`  color plate.top "${o.paint}"`);
  if (o.edge) colors.push(`  color plate.sides "${o.edge}"`);
  if (o.paint && o.both) colors.push(`  color plate.bottom "${o.paint}"`);
  (o.layers ?? []).forEach((l, i) => {
    const s = l.s.flat(Infinity).filter(Boolean);
    if (!s.length) return;
    const id = l.id ?? `layer_${i}`;
    L.push('', `  // ${l.note ?? (l.h < 0 ? 'Engraved detail' : 'Glued-on detail, cut from thin card')}`, `  sketch ${id}_plan on xy(t) {`);
    s.forEach((e, k) => L.push(`    s${k} = ${e}`));
    clipTo(L, l, s);
    L.push('  }');
    if (l.h > 0) L.push(`  ${id} = extrude(${id}_plan, ${n(l.h)})`);
    else L.push(`  ${id} = cut(${id}_plan, depth: ${n(-l.h)})`);
    if (l.soft) L.push(`  ${id}_soft = chamfer(edges(${id}.end, ${id}.sides), ${n(l.soft)})`);
    colors.push(l.h > 0 ? `  color ${id} "${l.color}"` : `  color ${id}.floor "${l.color}"`);
    if (l.soft) colors.push(`  color ${id}_soft "${l.color}"`);
    if (o.both && l.h > 0) {
      L.push(`  // The same detail on the back`, `  sketch ${id}_back_plan on xy {`);
      s.forEach((e, k) => L.push(`    s${k} = ${e}`));
      clipTo(L, l, s);
      L.push('  }', `  ${id}_back = extrude(${id}_back_plan, ${n(l.h)}, down: true)`);
      colors.push(`  color ${id}_back "${l.color}"`);
    }
  });
  // 뒷면(집의 바깥쪽)에만 있는 그림
  if (o.back) {
    colors.push(`  color plate.bottom "${o.back.paint}"`);
    (o.back.layers ?? []).forEach((l, i) => {
      const s = l.s.flat(Infinity).filter(Boolean), id = `outside_${i}`;
      if (!s.length) return;
      L.push('', `  // ${l.note ?? 'Detail on the other side'}`, `  sketch ${id}_plan on xy {`);
      s.forEach((e, k) => L.push(`    s${k} = ${e}`));
      clipTo(L, l, s);
      L.push('  }', `  ${id} = extrude(${id}_plan, ${n(l.h)}, down: true)`);
      colors.push(`  color ${id} "${l.color}"`);
    });
  }
  (o.domes ?? []).forEach((d, i) => {
    d.at.forEach(([x, y, r], k) => {
      const id = `bead_${i}_${k}`, h = d.h ?? r;
      // 납작한 구슬: 옆에서 본 반원을 돌려서
      L.push(`  sketch ${id}_plan on xz(${n(-y)}) { half = polygon([${pt([x, t])}, ${[0, 30, 60, 90].map((a) => pt([x + r * Math.cos((a * Math.PI) / 180), t + (d.z ?? 0) + h * Math.sin((a * Math.PI) / 180)])).join(', ')}]) }`,
        `  ${id} = revolve(${id}_plan, axis: y, at: ${n(x)})`);
      colors.push(`  color ${id} "${d.color}"`);
      if (o.both) {
        L.push(`  sketch ${id}_back_plan on xz(${n(-y)}) { half = polygon([${pt([x, 0])}, ${[0, 30, 60, 90].map((a) => pt([x + r * Math.cos((a * Math.PI) / 180), -(d.z ?? 0) - h * Math.sin((a * Math.PI) / 180)])).join(', ')}]) }`,
          `  ${id}_back = revolve(${id}_back_plan, axis: y, at: ${n(x)})`);
        colors.push(`  color ${id}_back "${d.color}"`);
      }
    });
  });
  L.push('', ...colors, '', `  frame seat = place(origin: ${pt([...o.center, t / 2])}, z: [0, 0, 1], x: [1, 0, 0])`, '}', '');
  return { ...o, t, src: L.join('\n') };
}
export const FILE = (id) => id.replace(/-/g, '_');
