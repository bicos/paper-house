import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const DEG = Math.PI / 180;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeInOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
// 마지막에 살짝 "톡" 하고 들어가는 느낌
const settle = (k) => {
  const c1 = 1.2, c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};

function makeGeometry(s) {
  if (s.box) return new THREE.BoxGeometry(...s.box);
  // 둥근 모서리 상자: [x, y, z, 모서리 반지름]
  if (s.rbox) {
    const [x, y, z, rad] = s.rbox;
    return new RoundedBoxGeometry(x, y, z, 4, Math.min(rad, Math.min(x, y, z) / 2 - 1e-4));
  }
  // 캡슐(말린 쿠션, 팔걸이): [반지름, 가운데 길이]  — 기본은 y축 방향
  if (s.capsule) return new THREE.CapsuleGeometry(s.capsule[0], s.capsule[1], 6, 20);
  // 회전체(선반에서 깎은 모양): [[반지름, 높이], ...]
  if (s.lathe) return new THREE.LatheGeometry(s.lathe.map(([r, y]) => new THREE.Vector2(r, y)), 32);
  if (s.cyl) return new THREE.CylinderGeometry(s.cyl[0], s.cyl[1], s.cyl[2], 28);
  if (s.cone) return new THREE.ConeGeometry(s.cone[0], s.cone[1], 28);
  if (s.sphere) return new THREE.SphereGeometry(s.sphere, 16, 12);
  if (s.torus) return new THREE.TorusGeometry(s.torus[0], s.torus[1], 12, 36);
  if (s.oct) return new THREE.OctahedronGeometry(s.oct);
  throw new Error('알 수 없는 도형: ' + JSON.stringify(s));
}

const eulerDeg = (rot = [0, 0, 0]) => new THREE.Euler(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG);

// 키트 판 위에 눕힐 때 쓸 후보 회전들 (90° 단위)
const LAY_CANDIDATES = (() => {
  const out = [];
  for (const [x, z] of [[0, 0], [90, 0], [0, 90], [-90, 0], [180, 0]]) {
    for (const y of [0, 90]) {
      out.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(x * DEG, y * DEG, z * DEG, 'YXZ')));
    }
  }
  return out;
})();

function rotatedBox(box, q) {
  const out = new THREE.Box3();
  const v = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    out.expandByPoint(v.applyQuaternion(q));
  }
  return out;
}

/**
 * 키트 데이터 → 부품 메시 + 조립 타임라인
 *
 * 부품마다 "출발 자세"(키트 판 위에 납작하게 누운 자리)와 "도착 자세"(방 안의 자리)를 계산해 두고,
 * setTime(t)에서 그 사이를 포물선 궤적 + 회전 보간으로 움직입니다.
 */
export class KitAssembly {
  constructor(kit, materials, { sheetWidth = 4.4, sheetGap = 0.07, sheetX = 2.15, sheetZ = 0.1, sheetTop = 0.06 } = {}) {
    this.kit = kit;
    this.group = new THREE.Group();
    this.parts = [];
    this.sheetTop = sheetTop;

    const frames = kit.frames ?? {};
    let clock = 0;
    for (const p of kit.parts) {
      clock += p.gap ?? 0.25;
      const obj = new THREE.Group();
      obj.name = p.id;
      for (const s of p.children ?? [p.geo]) {
        const mat = materials[s.mat];
        if (!mat) throw new Error(`부품 "${p.id}": 재질 "${s.mat}"이 없습니다.`);
        const m = new THREE.Mesh(makeGeometry(s), mat);
        m.position.fromArray(s.pos ?? [0, 0, 0]);
        if (s.rot) m.rotation.copy(eulerDeg(s.rot));
        m.castShadow = !mat.transparent;
        m.receiveShadow = true;
        obj.add(m);
      }

      // 도착 자세 = frame 변환 × 부품 자체 변환
      const fr = p.frame ? frames[p.frame] : null;
      const frameM = new THREE.Matrix4();
      if (fr) {
        frameM.compose(new THREE.Vector3().fromArray(fr.pos ?? [0, 0, 0]),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (fr.rotY ?? 0) * DEG, 0)), new THREE.Vector3(1, 1, 1));
      }
      const localM = new THREE.Matrix4().compose(new THREE.Vector3().fromArray(p.pos ?? [0, 0, 0]),
        new THREE.Quaternion().setFromEuler(eulerDeg(p.rot)), new THREE.Vector3(1, 1, 1));
      const endM = frameM.multiply(localM);
      const endPos = new THREE.Vector3(), endQuat = new THREE.Quaternion();
      endM.decompose(endPos, endQuat, new THREE.Vector3());

      // 부품 자체 좌표계 기준 크기
      const box = new THREE.Box3().setFromObject(obj);

      // 가장 납작하게 눕는 회전 고르기 (높이 최소, 그다음 가로로 긴 쪽)
      let best = null;
      for (const q of LAY_CANDIDATES) {
        const rb = rotatedBox(box, q);
        const size = rb.getSize(new THREE.Vector3());
        const score = size.y * 100 + (size.x >= size.z ? 0 : 0.01);
        if (!best || score < best.score - 1e-6) best = { q, rb, size, score };
      }

      this.group.add(obj);
      obj.traverse((o) => { o.userData.partIndex = this.parts.length; });
      this.parts.push({
        localCenter: box.getCenter(new THREE.Vector3()),
        p, obj, endPos, endQuat,
        layQuat: best.q, layBox: best.rb, laySize: best.size,
        start: clock, duration: p.duration ?? (p.stack ? 1.25 : 1.0),
      });
    }

    // 선행 부품
    const byId = new Map(this.parts.map((x) => [x.p.id, x]));
    for (const part of this.parts) {
      const ids = kit.needs?.[part.p.id] ?? (part.p.id === 'floor' ? [] : ['floor']);
      part.needs = ids.map((id) => byId.get(id)).filter(Boolean);
      part.placed = false;
    }

    this.lastEnd = Math.max(...this.parts.map((x) => x.start + x.duration));
    this.finale = 1.6; // 다 끼운 뒤 불이 켜지는 시간
    this.duration = this.lastEnd + this.finale;

    this.#layoutSheet(materials, sheetWidth, sheetGap, sheetX, sheetZ);
    this.setTime(0);
  }

  // 키트 판 위에 부품을 줄지어 배치 (큰 판재는 한 무더기로)
  #layoutSheet(materials, W, gap, x0, zc) {
    const slots = [];
    const stacks = new Map();
    for (const part of this.parts) {
      if (part.p.stack) {
        let s = stacks.get(part.p.stack);
        if (!s) {
          s = { items: [], fx: 0, fz: 0 };
          stacks.set(part.p.stack, s);
          slots.push(s);
        }
        s.items.push(part);
        s.fx = Math.max(s.fx, part.laySize.x);
        s.fz = Math.max(s.fz, part.laySize.z);
      } else {
        slots.push({ items: [part], fx: part.laySize.x, fz: part.laySize.z });
      }
    }
    // 깊이 순으로 정렬해서 선반식 배치
    const order = [...slots].sort((a, b) => b.fz - a.fz || b.fx - a.fx);
    let x = 0, z = 0, rowDepth = 0, maxX = 0;
    for (const s of order) {
      if (x > 0 && x + s.fx > W) { x = 0; z += rowDepth + gap; rowDepth = 0; }
      s.cx = x + s.fx / 2;
      s.cz = z + s.fz / 2;
      x += s.fx + gap;
      maxX = Math.max(maxX, x - gap);
      rowDepth = Math.max(rowDepth, s.fz);
    }
    const depth = z + rowDepth;
    const margin = 0.18;
    const ox = x0 + margin, oz = zc - depth / 2;

    // 합판
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(maxX + margin * 2, this.sheetTop, depth + margin * 2),
      materials.ply,
    );
    sheet.position.set(ox + maxX / 2, this.sheetTop / 2, oz + depth / 2);
    sheet.receiveShadow = true;
    sheet.castShadow = true;
    this.group.add(sheet);
    this.sheet = sheet;
    this.sheetBox = new THREE.Box3().setFromObject(sheet);

    for (const s of slots) {
      const cx = ox + s.cx, cz = oz + s.cz;
      // 떼어 낸 자리 (어두운 홈)
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(s.fx + 0.02, s.fz + 0.02), materials.slot);
      hole.rotation.x = -Math.PI / 2;
      hole.position.set(cx, this.sheetTop + 0.001, cz);
      hole.receiveShadow = true;
      this.group.add(hole);

      // 무더기: 먼저 쓰는 판이 맨 위
      let y = this.sheetTop;
      for (const part of [...s.items].reverse()) {
        const c = part.layBox.getCenter(new THREE.Vector3());
        part.startPos = new THREE.Vector3(cx - c.x, y - part.layBox.min.y + 0.002, cz - c.z);
        y += part.laySize.y + 0.004;
      }
    }
  }

  setTime(time) {
    this.time = time;
    for (const part of this.parts) {
      const k = clamp01((time - part.start) / part.duration);
      const e = easeInOutCubic(k);
      const { obj, startPos, endPos } = part;
      obj.position.lerpVectors(startPos, endPos, k < 1 ? settle(k) * 0.15 + e * 0.85 : 1);
      const dist = startPos.distanceTo(endPos);
      obj.position.y += Math.sin(Math.PI * e) * (0.35 + dist * 0.22);
      obj.quaternion.slerpQuaternions(part.layQuat, part.endQuat, e);
    }
  }

  // ── 직접 조립용 ───────────────────────────────────────────
  resetManual() {
    for (const part of this.parts) {
      part.placed = false;
      part.obj.position.copy(part.startPos);
      part.obj.quaternion.copy(part.layQuat);
    }
  }
  isReady(part) { return !part.placed && part.needs.every((n) => n.placed); }
  missing(part) { return part.needs.filter((n) => !n.placed); }
  get placedCount() { return this.parts.filter((x) => x.placed).length; }
  /** 완성 위치에서 부품의 눈에 보이는 중심 */
  endCenter(part) { return part.localCenter.clone().applyQuaternion(part.endQuat).add(part.endPos); }
  /** 중심이 c에 오도록 하는 위치 (자세 q일 때) */
  posForCenter(part, c, q) { return c.clone().sub(part.localCenter.clone().applyQuaternion(q)); }

  /** 0~1: 모든 부품이 끼워진 뒤 불이 켜지는 정도 */
  glow(time = this.time) {
    return clamp01((time - this.lastEnd) / this.finale);
  }

  /** 지금 움직이고 있는 부품 이름 */
  activeLabel(time = this.time) {
    let label = null;
    for (const part of this.parts) if (time >= part.start && time <= part.start + part.duration) label = part.p.label;
    return label;
  }
}
