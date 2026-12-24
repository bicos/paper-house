// 키트 정의(christmas.mjs …) → 3D Builds 파일(.part/.asm) + 웹용 GLB와 배치 JSON
//   node cad/build.mjs <kit> <3D Builds 폴더> <cad 명령>
// cad 명령은 3D Builds 유형에 딸린 커널입니다. 저장소에는 넣지 않았습니다.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { T, FILE, R, lineDefs } from './lib.mjs';
import { writeGLB } from './glb.mjs';

const [kitId, root, cad] = process.argv.slice(2);
const kit = (await import(`./${kitId}.mjs`)).default;
const proj = path.join(root, 'project');
const here = path.dirname(new URL(import.meta.url).pathname);
const outDir = path.join(here, '..', 'public', 'models');
fs.mkdirSync(proj, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(proj)) if (/\.(part|asm)\.txt$/.test(f)) fs.rmSync(path.join(proj, f));

const DEG = Math.PI / 180;
const quat = (r = [0, 0, 0], ry = 0) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry * DEG).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r.map((x) => x * DEG))));
const mat = (p = [0, 0, 0], q = new THREE.Quaternion()) => new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1));

// ── 조각 모으기 ─────────────────────────────────────────────
const pieces = new Map(); // id → piece
const uses = []; // 조립된 자리 하나하나
kit.parts.forEach((p, pi) => {
  const fr = p.frame ? kit.frames[p.frame] : null;
  const M = mat(fr?.pos, quat([0, fr?.rotY ?? 0, 0])).multiply(mat(p.pos, quat(p.rot)));
  p.pieces.forEach((u, ui) => {
    const had = pieces.get(u.piece.id);
    if (had && had.src !== u.piece.src) throw new Error(`id가 겹침: ${u.piece.id}`);
    pieces.set(u.piece.id, u.piece);
    const m = M.clone().multiply(mat(u.pos, quat(u.rot, u.ry)));
    uses.push({ part: p, pi, ui, piece: u.piece, m });
  });
});
const write = (name, text) => fs.writeFileSync(path.join(proj, `${name}.txt`), text);
for (const p of pieces.values()) write(`${FILE(p.id)}.part`, p.src);

// 웹 좌표(y 위) → CAD 좌표(z 위)
const Z_UP = new THREE.Matrix4().makeRotationX(Math.PI / 2);
const num = (v) => String(Math.round(v * 10000) / 10000 || 0);
function placeLine(name, m) {
  const w = Z_UP.clone().multiply(m), e = w.elements;
  return `frame ${name} = place(origin: [${[12, 13, 14].map((i) => num(e[i])).join(', ')}], z: [${[8, 9, 10].map((i) => num(e[i])).join(', ')}], x: [${[0, 1, 2].map((i) => num(e[i])).join(', ')}])`;
}
function assembly(sheets) {
  const L = ['partdown 2', `assembly "${kit.nameEn}" {`];
  kit.parts.forEach((p, pi) => {
    L.push('', `  // ${p.labelEn ?? p.id}`);
    uses.filter((u) => u.pi === pi).forEach((u) => {
      const n = `${FILE(p.id)}_${u.ui}`;
      L.push(`  use ${n} = part("${FILE(u.piece.id)}.part")`, `  ${placeLine(`${n}_place`, u.m)}`, `  joint ${n}_joint = fixed(${n}_place, ${n}.seat, same_way: true)`);
    });
  });
  if (sheets.length) L.push('', '  // The sheets that the pieces pop out of, laid out beside the finished kit');
  sheets.forEach((s, i) => {
    const m = mat([-190 - s.w / 2 - (i % 2) * (14 + Math.max(...sheets.filter((_, k) => k % 2 === 0).map((q) => q.w))), 2, -140 + s.d / 2 + sheets.slice(0, i).filter((_, k) => k % 2 === i % 2).reduce((a, q) => a + q.d + 12, 0)], quat([-90, 0, 0]));
    L.push(`  use sheet_${i + 1} = part("sheet_${i + 1}.part")`, `  ${placeLine(`sheet_${i + 1}_place`, m)}`, `  joint sheet_${i + 1}_joint = fixed(sheet_${i + 1}_place, sheet_${i + 1}.seat, same_way: true)`);
  });
  L.push('}', '');
  return L.join('\n');
}
function run(...args) {
  try { return execFileSync(cad, [proj, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }); } catch (e) { console.error(e.stdout, e.stderr); throw new Error('cad 실패'); }
}
const first = !fs.existsSync(path.join(proj, 'manifest.txt'));
function built(tag) {
  const log = run(...(first && tag === 'a' ? ['--manifest', 'new'] : []));
  const bad = log.split('\n').filter((l) => /^(ERROR|NOTE)|Fault|failed/.test(l) && !/very thin|hair-thin|touches itself|sealed cavity|these notes begin/.test(l));
  if (bad.length) console.log(bad.slice(0, 40).join('\n'));
  const f = path.join(root, `built-${tag}.json`);
  run('--built', f);
  const b = JSON.parse(fs.readFileSync(f));
  if (b.problems?.length) console.log('problems', JSON.stringify(b.problems).slice(0, 3000));
  return { b, log };
}

// ── 1차: 조각만 지어 크기를 잼 ──────────────────────────────
write('main.asm', assembly([]));
const A = built('a');
const f32 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const u32 = (s) => { const b = Buffer.from(s, 'base64'); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
function bodyOf(b, file) { return b.bodies.find((x) => x.file === `${file}.part`); }
const outlineBox = new Map();
for (const p of pieces.values()) {
  const body = bodyOf(A.b, FILE(p.id));
  if (!body) { console.log('지어지지 않은 조각:', p.id); continue; }
  const s = A.b.shapes[body.shape], pos = f32(s.positions), idx = u32(s.indices);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  body.faces.forEach((f, i) => { // 판(plate)만: 장식이 넘쳐도 구멍 크기는 윤곽선대로
    if (!f.features.includes('plate')) return;
    const { first: a, count } = s.faces[i];
    for (let k = a * 3; k < (a + count) * 3; k++) { const v = idx[k] * 3; x0 = Math.min(x0, pos[v]); x1 = Math.max(x1, pos[v]); y0 = Math.min(y0, pos[v + 1]); y1 = Math.max(y1, pos[v + 1]); }
  });
  outlineBox.set(p.id, [x0, y0, x1, y1]);
}

// ── 판 배치: 조립 순서대로 부품을 담아 가며 키 순서로 줄 세움 ──
const { W, D } = kit.sheets, GAP = 7, NUM = 6, EDGE = 9;
function layout(items) {
  const list = items.map((u, k) => { const [x0, y0, x1, y1] = outlineBox.get(u.piece.id); return { u, k, w: x1 - x0, h: y1 - y0, x0, y0 }; }).sort((a, b) => b.h - a.h || a.k - b.k);
  const width = Math.max(W, ...list.map((i) => i.w)), rows = [];
  for (const it of list) {
    let spot = null;
    for (const r of rows) {
      const c = r.cols.find((q) => it.w <= q.w + 0.1 && q.y + it.h + NUM <= r.h + 0.1);
      if (c) { spot = [r, c]; break; }
      if (r.x + it.w <= width + 0.1) { const nc = { x: r.x, w: it.w, y: 0 }; r.cols.push(nc); r.x += it.w + GAP; spot = [r, nc]; break; }
    }
    if (!spot) { const nc = { x: 0, w: it.w, y: 0 }, r = { h: it.h + NUM, x: it.w + GAP, cols: [nc] }; rows.push(r); spot = [r, nc]; }
    it.r = spot[0]; it.x = spot[1].x; it.dy = spot[1].y; spot[1].y += it.h + NUM + GAP * 0.4;
  }
  let v = 0; for (const r of rows) { r.v = v; v += r.h + GAP * 0.4; }
  const h = v - GAP * 0.4, w = Math.max(...rows.map((r) => r.x - GAP));
  // 위쪽이 0인 줄 좌표 → 왼쪽 아래가 0인 판 좌표
  for (const it of list) { it.sx = EDGE + it.x; it.sy = EDGE + h - (it.r.v + it.dy) - it.h; }
  return { list, w: w + EDGE * 2, d: h + EDGE * 2 };
}
const sheets = [];
let cur = [];
const flush = () => { if (cur.length) sheets.push(layout(cur)); cur = []; };
kit.parts.forEach((p, pi) => {
  const mine = uses.filter((u) => u.pi === pi);
  const solo = mine.some((u) => { const b = outlineBox.get(u.piece.id); return b[2] - b[0] > W * 0.8; });
  if (solo) { flush(); cur = mine; flush(); return; }
  const both = layout([...cur, ...mine]);
  if (cur.length && both.d > D) { flush(); }
  cur.push(...mine);
});
flush();

sheets.forEach((s, i) => {
  const L = ['partdown 2', `part "Sheet ${i + 1}" {`, '  material "Birch plywood" (density: 680 kg/m3)', '  color "#e3cba3"', '  made by laser', '  or made by cnc_router', '', `  param t: length = ${T} in 2..6 "Plywood thickness"`, '', ...s.list.flatMap((it, k) => { [it.defs, it.expr] = lineDefs(`outline_${k}`, it.u.piece.body); return it.defs; }), '  // The empty places that the pieces leave, with the width of the laser cut around them', '  sketch plan on xy {', `    sheet = ${R(0, 0, s.w, s.d, { c: 4 })}`];
  s.list.forEach((it, k) => L.push(`    gone_${k} = move(offset(${it.expr}, 0.3), by: [${num(it.sx - it.x0)}, ${num(it.sy - it.y0)}])`));
  const names = s.list.map((_, k) => `gone_${k}`), some = [];
  for (let i = 0; i < names.length; i += 12) { some.push(`all_${i / 12}`); L.push(`    all_${i / 12} = ${names.slice(i, i + 12).join(' + ')}`); }
  L.push(`    outline = sheet - ${some.join(' - ')}`, '  }', '  plate = extrude(plan, t)', '', '  // Part numbers, as printed on the sheet', '  sketch numbers on xy(t) {');
  s.list.forEach((it, k) => L.push(`    n${k} = text("${String(it.u.pi + 1).padStart(2, '0')}", height: 3, stroke: 0.5, at: [${num(it.sx + 0.6)}, ${num(it.sy - 4.4)}])`));
  L.push('  }', '  marks = extrude(numbers, 0.1)', '  color marks "#8a5f38"', '', `  frame seat = place(origin: [${num(s.w / 2)}, ${num(s.d / 2)}, t / 2], z: [0, 0, 1], x: [1, 0, 0])`, '}', '');
  write(`sheet_${i + 1}.part`, L.join('\n'));
});
write('main.asm', assembly(sheets));
const B = built('b');
console.log(B.log.split('\n').filter((l) => /bod(y|ies)/.test(l)).slice(0, 2).join('\n'));

// ── 웹용 GLB: 조각마다 노드 하나, 꼭짓점 색 ─────────────────
const S = 0.01; // mm → three.js 단위
const nodes = [];
const node = (name, file, cx, cy, t) => {
  const body = bodyOf(B.b, file); if (!body) { console.log('없음', file); return; }
  nodes.push({ name, shape: B.b.shapes[body.shape], body, pos: f32(B.b.shapes[body.shape].positions), nor: f32(B.b.shapes[body.shape].normals), idx: u32(B.b.shapes[body.shape].indices), cx, cy, cz: t / 2, scale: S });
};
for (const p of pieces.values()) node(p.id, FILE(p.id), p.center[0], p.center[1], p.t);
sheets.forEach((s, i) => node(`sheet-${i + 1}`, `sheet_${i + 1}`, s.w / 2, s.d / 2, T));
const stats = writeGLB(nodes, path.join(outDir, `${kit.id}.glbz`));
const r5 = (v) => Math.round(v * 1e5) / 1e5;
const pose = (m) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); return { p: p.toArray().map((v) => r5(v * S)), q: q.toArray().map(r5) }; };
const json = {
  parts: kit.parts.map((p, pi) => ({
    id: p.id, label: p.label, needs: p.needs,
    pieces: uses.filter((u) => u.pi === pi).map((u) => {
      const si = sheets.findIndex((s) => s.list.some((i) => i.u === u)), s = sheets[si], it = s.list.find((i) => i.u === u);
      return { mesh: u.piece.id, end: pose(u.m), sheet: si, at: [(it.sx - it.x0 + u.piece.center[0] - s.w / 2) * S, (it.sy - it.y0 + u.piece.center[1] - s.d / 2) * S, ((T - u.piece.t) / 2) * S].map(r5) };
    }),
  })),
  // 완성되면 빛나는 구슬 (조각 좌표)
  glow: Object.fromEntries([...pieces.values()].map((p) => [p.id, (p.domes ?? []).filter((d) => d.glow).flatMap((d) => d.at.flatMap(([x, y, r]) => (p.both ? [1, -1] : [1]).map((s) => [x - p.center[0], y - p.center[1], s * (p.t / 2 + (d.z ?? 0) + r)].map((v) => r5(v * S)))))]).filter(([, v]) => v.length)),
  sheets: sheets.map((s) => ({ w: r5(s.w * S), d: r5(s.d * S) })),
};
fs.writeFileSync(path.join(outDir, `${kit.id}.json`), JSON.stringify(json));
console.log(`조각 ${pieces.size}종 ${uses.length}개, 판 ${sheets.length}장(${sheets.map((s) => `${Math.round(s.w)}×${Math.round(s.d)}`).join(', ')}), 삼각형 ${stats.tris}(놓인 수 ${uses.reduce((a, u) => a + stats.by[u.piece.id], 0)}), ${(stats.bytes / 1024).toFixed(0)}KB`);
console.log(Object.entries(stats.by).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k}:${v}`).join(' '));
