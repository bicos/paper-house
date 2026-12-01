import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────
// 레이저 커팅 합판 부품 엔진
//   - 부품 모양은 2D 윤곽선 함수 하나로 정의합니다 (u, v 단위, 왼쪽 아래가 0,0).
//   - 같은 함수로 three.js Shape(입체), 키트 판의 구멍, 캔버스 그림 클리핑을 모두 만듭니다.
//   - 앞면에는 캔버스로 그린 그림, 뒷면은 생 합판, 옆면은 레이저에 그을린 갈색.
// ─────────────────────────────────────────────────────────────

export const T = 0.04; // 합판 두께
const PPU = 300; // 그림 해상도 (픽셀/단위)
const DEG = Math.PI / 180;

// 같은 그리기 명령을 여러 대상(Shape, Path, Canvas)에 동시에 보내는 펜
export class Pen {
  constructor(target, dx = 0, dy = 0, kind = 'three') {
    this.t = target; this.dx = dx; this.dy = dy; this.kind = kind;
  }
  moveTo(x, y) { this.t.moveTo(x + this.dx, y + this.dy); return this; }
  lineTo(x, y) { this.t.lineTo(x + this.dx, y + this.dy); return this; }
  quad(cx, cy, x, y) { this.t.quadraticCurveTo(cx + this.dx, cy + this.dy, x + this.dx, y + this.dy); return this; }
  bez(c1x, c1y, c2x, c2y, x, y) {
    this.t.bezierCurveTo(c1x + this.dx, c1y + this.dy, c2x + this.dx, c2y + this.dy, x + this.dx, y + this.dy); return this;
  }
  arc(x, y, r, a0, a1, cw = false) {
    if (this.kind === 'three') this.t.absarc(x + this.dx, y + this.dy, r, a0, a1, cw);
    else this.t.arc(x + this.dx, y + this.dy, r, a0, a1, cw);
    return this;
  }
  close() { if (this.kind === 'canvas') this.t.closePath(); else this.t.closePath?.(); return this; }
  // 자주 쓰는 모양
  rect(x, y, w, h) { return this.moveTo(x, y).lineTo(x + w, y).lineTo(x + w, y + h).lineTo(x, y + h).close(); }
  poly(pts) { this.moveTo(...pts[0]); for (const p of pts.slice(1)) this.lineTo(...p); return this.close(); }
  circle(x, y, r) { return this.moveTo(x + r, y).arc(x, y, r, 0, Math.PI * 2).close(); }
  ellipse(x, y, rx, ry, n = 48) {
    this.moveTo(x + rx, y);
    for (let i = 1; i <= n; i++) { const a = (i / n) * Math.PI * 2; this.lineTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); }
    return this.close();
  }
}

// 결정적 난수
export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// 자작나무 합판 결
export function drawPly(ctx, x, y, w, h, seed = 1, tone = 0) {
  const r = rng(seed);
  ctx.save();
  ctx.fillStyle = `hsl(36, ${46 + tone * 4}%, ${80 - tone * 6}%)`;
  ctx.fillRect(x, y, w, h);
  const n = Math.ceil(h * 26);
  for (let i = 0; i < n; i++) {
    const yy = y + r() * h;
    ctx.strokeStyle = `rgba(150,105,60,${0.04 + r() * 0.07})`;
    ctx.lineWidth = 0.002 + r() * 0.006;
    ctx.beginPath();
    ctx.moveTo(x, yy);
    const k = 0.12 + r() * 0.2;
    for (let xx = x; xx <= x + w + 0.1; xx += 0.1) ctx.lineTo(xx, yy + Math.sin(xx / k + i) * 0.008 + (r() - 0.5) * 0.004);
    ctx.stroke();
  }
  ctx.restore();
}

function canvasFor(w, h) {
  const pw = Math.min(2048, Math.ceil(w * PPU)), ph = Math.min(2048, Math.ceil(h * PPU));
  const c = document.createElement('canvas');
  c.width = pw; c.height = ph;
  const ctx = c.getContext('2d');
  // 단위 좌표, y 위쪽
  ctx.setTransform(pw / w, 0, 0, -ph / h, 0, ph);
  return [c, ctx];
}

function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// 공용 재질
let shared = null;
function sharedMats() {
  if (shared) return shared;
  const [c, ctx] = canvasFor(2, 2);
  drawPly(ctx, 0, 0, 2, 2, 77, 0);
  const back = tex(c);
  back.wrapS = back.wrapT = THREE.RepeatWrapping;
  shared = {
    back: new THREE.MeshStandardMaterial({ map: back, roughness: 0.85 }),
    edge: new THREE.MeshStandardMaterial({ color: '#5c3a1f', roughness: 0.95 }),
    hidden: new THREE.MeshBasicMaterial({ visible: false }),
  };
  return shared;
}

function shapeFrom(spec) {
  const s = new THREE.Shape();
  spec.outline(new Pen(s));
  for (const h of spec.holes ?? []) {
    const p = new THREE.Path();
    h(new Pen(p));
    s.holes.push(p);
  }
  return s;
}

function remapUV(geo, w, h) {
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w, pos.getY(i) / h);
  uv.needsUpdate = true;
}

/**
 * 합판 부품 한 장 → Group (중심이 원점, 판은 XY 평면, 두께는 z)
 * spec: { w, h, outline(pen), holes?: [pen=>{}], art?(ctx, spec), seed? }
 */
export function buildPiece(spec) {
  const { w, h } = spec;
  const m = sharedMats();
  const shape = shapeFrom(spec);

  // 앞면 그림
  const [c, ctx] = canvasFor(w, h);
  const clip = new Path2D();
  const cp = new Pen(clip, 0, 0, 'canvas');
  spec.outline(cp);
  for (const hole of spec.holes ?? []) hole(cp);
  ctx.save();
  ctx.clip(clip, 'evenodd');
  drawPly(ctx, 0, 0, w, h, spec.seed ?? 3, 0);
  spec.art?.(ctx, spec);
  // 레이저에 그을린 가장자리
  ctx.strokeStyle = 'rgba(92,52,22,0.75)';
  ctx.lineWidth = 0.022;
  ctx.stroke(clip);
  ctx.strokeStyle = 'rgba(92,52,22,0.25)';
  ctx.lineWidth = 0.05;
  ctx.stroke(clip);
  ctx.restore();
  const front = new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.82 });

  const gFront = new THREE.ShapeGeometry(shape, 16);
  remapUV(gFront, w, h);
  gFront.translate(-w / 2, -h / 2, T / 2);

  const gBack = new THREE.ShapeGeometry(shape, 16);
  gBack.translate(-w / 2, -h / 2, 0);
  gBack.rotateY(Math.PI);
  gBack.translate(0, 0, -T / 2);

  const gSide = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 16 });
  gSide.translate(-w / 2, -h / 2, -T / 2);

  const g = new THREE.Group();
  for (const [geo, mat] of [[gFront, front], [gBack, m.back], [gSide, [m.hidden, m.edge]]]) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  g.userData.spec = spec;
  return g;
}

// ─────────────────────────────────────────────────────────────
// 키트: 부품(여러 장의 합판 조각) + 부품 판(구멍 뚫린 합판)
// ─────────────────────────────────────────────────────────────
const eul = (r = [0, 0, 0]) => new THREE.Euler(r[0] * DEG, r[1] * DEG, r[2] * DEG);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeInOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/**
 * kit.parts[i] = {
 *   id, label, needs?, gap?,
 *   pieces: [{ ...spec, pos, rot }]   // 한 부품 = 판 조각 여러 장 (예: 테이블 = 상판 + 다리 2장)
 *   pos, rot, frame                   // 완성 자세
 *   sheet: 판에 놓일 조각 (기본 = 첫 번째 조각. 여러 장이면 모두 나란히 놓임)
 * }
 * KitAssembly(room)와 같은 인터페이스(parts, setTime, glow ...)를 제공합니다.
 */
export class LaserKit {
  constructor(kit, { sheetW = 2.7, sheetMaxD = 2.2, sheetOrigin = [2.0, -1.4], gap = 0.08, margin = 0.14 } = {}) {
    this.kit = kit;
    this.group = new THREE.Group();
    this.parts = [];
    this.sheetBoxes = [];
    const frames = kit.frames ?? {};
    const sheetTop = T;

    let clock = 0;
    for (const p of kit.parts) {
      clock += p.gap ?? 0.25;
      const obj = new THREE.Group();
      obj.name = p.id;
      // 판 위에서는 조각들을 한 줄로 나란히 눕혀 둡니다 → 조각별 "판 위 오프셋"
      const flat = [];
      let fx = 0, fd = 0;
      for (const spec of p.pieces) {
        const piece = buildPiece(spec);
        piece.position.fromArray(spec.pos ?? [0, 0, 0]);
        piece.quaternion.setFromEuler(eul(spec.rot));
        obj.add(piece);
        flat.push({ piece, spec, off: fx + spec.w / 2 });
        fx += spec.w + gap * 0.6;
        fd = Math.max(fd, spec.h);
      }
      fx -= gap * 0.6;

      const fr = p.frame ? frames[p.frame] : null;
      const frameM = new THREE.Matrix4();
      if (fr) frameM.compose(new THREE.Vector3().fromArray(fr.pos ?? [0, 0, 0]), new THREE.Quaternion().setFromEuler(eul([0, fr.rotY ?? 0, 0])), new THREE.Vector3(1, 1, 1));
      const endM = frameM.multiply(new THREE.Matrix4().compose(new THREE.Vector3().fromArray(p.pos ?? [0, 0, 0]), new THREE.Quaternion().setFromEuler(eul(p.rot)), new THREE.Vector3(1, 1, 1)));
      const endPos = new THREE.Vector3(), endQuat = new THREE.Quaternion();
      endM.decompose(endPos, endQuat, new THREE.Vector3());

      const box = new THREE.Box3().setFromObject(obj);
      obj.traverse((o) => { o.userData.partIndex = this.parts.length; });
      this.group.add(obj);
      this.parts.push({
        p, obj, flat, flatW: fx, flatD: fd, endPos, endQuat,
        localCenter: box.getCenter(new THREE.Vector3()),
        start: clock, duration: p.duration ?? (p.big ? 1.3 : 1.0),
        placed: false,
      });
    }

    const byId = new Map(this.parts.map((x) => [x.p.id, x]));
    for (const part of this.parts) {
      const ids = kit.needs?.[part.p.id] ?? (part.p.id === 'floor' ? [] : ['floor']);
      part.needs = ids.map((id) => byId.get(id)).filter(Boolean);
    }

    this.lastEnd = Math.max(...this.parts.map((x) => x.start + x.duration));
    this.finale = 1.8;
    this.duration = this.lastEnd + this.finale;

    this.#layoutSheets(sheetW, sheetMaxD, sheetOrigin, gap, margin, sheetTop);
    this.sheetBox = new THREE.Box3();
    for (const b of this.sheetBoxes) this.sheetBox.union(b);
    this.setTime(0);
  }

  // 부품들을 여러 장의 판에 나눠 담고, 판에는 부품 모양대로 구멍을 뚫습니다
  #layoutSheets(W, D, [ox, oz], gap, margin, sheetTop) {
    const sheets = [];
    let cur = null;
    const newSheet = (w) => { cur = { items: [], w, x: 0, z: 0, row: 0, maxX: 0 }; sheets.push(cur); };
    for (const part of this.parts) {
      const big = part.flatW > W - 0.01 || part.flatD > D * 0.75;
      if (big) {
        // 벽, 바닥 같은 큰 판은 한 장에 하나
        const s = { items: [{ part, x: 0, z: 0 }], w: part.flatW, d: part.flatD, big: true };
        sheets.push(s);
        cur = null;
        continue;
      }
      if (!cur || cur.big) newSheet(W);
      if (cur.x > 0 && cur.x + part.flatW > W) { cur.x = 0; cur.z += cur.row + gap; cur.row = 0; }
      if (cur.z + part.flatD > D) { newSheet(W); }
      cur.items.push({ part, x: cur.x, z: cur.z });
      cur.x += part.flatW + gap;
      cur.maxX = Math.max(cur.maxX, cur.x - gap);
      cur.row = Math.max(cur.row, part.flatD);
      cur.d = cur.z + cur.row;
    }
    for (const s of sheets) if (!s.big) s.w = s.maxX;

    // 작업대 위 배치: 2열로 겹치지 않게, 살짝 비뚤게
    const r = rng(31);
    let col = 0, zc = [oz, oz];
    const colX = [ox, ox + W + margin * 2 + 0.35];
    const plyBack = sharedMats().back;
    sheets.forEach((s, si) => {
      const sw = s.w + margin * 2, sd = s.d + margin * 2;
      // 큰 판은 1열, 작은 판은 2열에 우선
      col = s.big ? 0 : 1;
      if (zc[col] - zc[1 - col] > 1.2) col = 1 - col;
      const cx = colX[col] + sw / 2, cz = zc[col] + sd / 2;
      zc[col] += sd + 0.3;
      const yaw = (r() - 0.5) * 5 * DEG;
      const sheetM = new THREE.Matrix4().compose(new THREE.Vector3(cx, sheetTop / 2 + si * 0.0005, cz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1));

      // 판 모양: 사각형 + 부품 조각 모양 구멍
      const holes = [];
      for (const it of s.items) {
        for (const f of it.part.flat) {
          // 판 좌표(왼쪽 아래 0,0)에서 조각 왼쪽 아래 위치
          const px = margin + it.x + f.off - f.spec.w / 2;
          const py = margin + (s.d - it.z - it.part.flatD) + (it.part.flatD - f.spec.h) / 2;
          f.sheetXY = [px, py];
          holes.push((pen) => f.spec.outline(new Pen(pen.t, px, py, pen.kind)));
          for (const h of f.spec.holes ?? []) {
            // 조각 안쪽 구멍(창살 등)은 판에서는 그대로 남은 조각처럼 보이게: 따로 작은 판으로 채움 X → 생략
          }
        }
      }
      const sheetSpec = {
        w: sw, h: sd, seed: 100 + si,
        outline: (P) => P.rect(0, 0, sw, sd),
        holes,
        art: (ctx) => {
          // 부품 번호를 레이저로 새긴 것처럼
          ctx.save();
          ctx.fillStyle = 'rgba(92,52,22,0.55)';
          s.items.forEach((it, k) => {
            const f = it.part.flat[0];
            const [px, py] = f.sheetXY;
            ctx.save();
            ctx.translate(px + 0.02, py - 0.05);
            ctx.scale(1, -1);
            ctx.font = '0.055px "IBM Plex Mono", monospace';
            ctx.fillText(`${String(this.parts.indexOf(it.part) + 1).padStart(2, '0')}`, 0, 0);
            ctx.restore();
          });
          ctx.restore();
        },
      };
      const sheet = buildPiece(sheetSpec);
      // 판은 눕혀서: 로컬 XY → 월드 XZ (앞면이 위)
      const layM = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
      const M = sheetM.clone().multiply(layM);
      sheet.applyMatrix4(M);
      sheet.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; } });
      this.group.add(sheet);
      this.sheetBoxes.push(new THREE.Box3().setFromObject(sheet));

      // 각 부품의 출발 자세 = 판 변환 × (조각이 판 안에 놓인 자리)
      for (const it of s.items) {
        const part = it.part;
        // 부품 Group의 출발 자세: 첫 조각 기준이 아니라, 각 조각을 판 위에 따로 놓아야 하므로
        // 조각마다 출발 자세를 저장하고, 부품 Group은 원점에 둔 채 조각을 움직입니다.
        part.pieceStarts = part.flat.map((f) => {
          const [px, py] = f.sheetXY;
          const local = new THREE.Matrix4().makeTranslation(px + f.spec.w / 2 - sw / 2, py + f.spec.h / 2 - sd / 2, T * 0.0);
          const m = M.clone().multiply(local);
          const pos = new THREE.Vector3(), q = new THREE.Quaternion();
          m.decompose(pos, q, new THREE.Vector3());
          return { pos, q };
        });
      }
    });
  }

  // 조각 단위로 출발 자세(판 위) ↔ 도착 자세(방 안)를 보간
  #applyPart(part, k, lift = 0) {
    const e = easeInOutCubic(k);
    const endM = new THREE.Matrix4().compose(part.endPos, part.endQuat, new THREE.Vector3(1, 1, 1));
    part.flat.forEach((f, i) => {
      const s = part.pieceStarts[i];
      const local = new THREE.Matrix4().compose(new THREE.Vector3().fromArray(f.spec.pos ?? [0, 0, 0]), new THREE.Quaternion().setFromEuler(eul(f.spec.rot)), new THREE.Vector3(1, 1, 1));
      const em = endM.clone().multiply(local);
      const ep = new THREE.Vector3(), eq = new THREE.Quaternion();
      em.decompose(ep, eq, new THREE.Vector3());
      const pos = s.pos.clone().lerp(ep, e);
      pos.y += Math.sin(Math.PI * e) * (0.3 + s.pos.distanceTo(ep) * 0.2) + lift;
      const q = s.q.clone().slerp(eq, e);
      f.piece.position.copy(pos);
      f.piece.quaternion.copy(q);
    });
    part.obj.position.set(0, 0, 0);
    part.obj.quaternion.identity();
  }

  setTime(time) {
    this.time = time;
    for (const part of this.parts) this.#applyPart(part, clamp01((time - part.start) / part.duration));
  }

  /** 직접 조립: k(0~1)만큼 완성 자세로, lift만큼 띄움 */
  pose(part, k, lift = 0) { this.#applyPart(part, k, lift); }

  /** 조각별 도착 자세 */
  pieceEnds(part) {
    const endM = new THREE.Matrix4().compose(part.endPos, part.endQuat, new THREE.Vector3(1, 1, 1));
    return part.flat.map((f) => {
      const local = new THREE.Matrix4().compose(new THREE.Vector3().fromArray(f.spec.pos ?? [0, 0, 0]), new THREE.Quaternion().setFromEuler(eul(f.spec.rot)), new THREE.Vector3(1, 1, 1));
      const m = endM.clone().multiply(local);
      const pos = new THREE.Vector3(), q = new THREE.Quaternion();
      m.decompose(pos, q, new THREE.Vector3());
      return { piece: f.piece, pos, q };
    });
  }
  pieceStartsOf(part) { return part.flat.map((f, i) => ({ piece: f.piece, pos: part.pieceStarts[i].pos.clone(), q: part.pieceStarts[i].q.clone() })); }

  /** 들고 있는 동안: 조각 배치를 판 위 모양 → 완성 모양으로 near만큼 섞고, 중심을 center에 */
  holdAt(part, center, near) {
    const ends = this.pieceEnds(part);
    const sc = this.startCenter(part), ec = this.endCenter(part);
    part.flat.forEach((f, i) => {
      const s = part.pieceStarts[i], e = ends[i];
      const rel = s.pos.clone().sub(sc).lerp(e.pos.clone().sub(ec), near);
      f.piece.position.copy(center).add(rel);
      f.piece.quaternion.copy(s.q).slerp(e.q, near);
    });
  }

  /** 현재 조각 자세 (트윈 시작점) */
  pieceNow(part) { return part.flat.map((f) => ({ piece: f.piece, pos: f.piece.position.clone(), q: f.piece.quaternion.clone() })); }

  glow(time = this.time) { return clamp01((time - this.lastEnd) / this.finale); }
  activeLabel(time = this.time) {
    let label = null;
    for (const part of this.parts) if (time >= part.start && time <= part.start + part.duration) label = part.p.label;
    return label;
  }
  resetManual() { for (const part of this.parts) { part.placed = false; this.#applyPart(part, 0); } }
  isReady(part) { return !part.placed && part.needs.every((n) => n.placed); }
  missing(part) { return part.needs.filter((n) => !n.placed); }
  get placedCount() { return this.parts.filter((x) => x.placed).length; }
  endCenter(part) { return part.localCenter.clone().applyQuaternion(part.endQuat).add(part.endPos); }
  /** 판 위 부품(조각들) 중심 */
  startCenter(part) {
    const c = new THREE.Vector3();
    part.pieceStarts.forEach((s) => c.add(s.pos));
    return c.multiplyScalar(1 / part.pieceStarts.length);
  }
}
