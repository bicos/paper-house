// 키트: 3D Builds에서 만든 조각(GLB)과 배치(JSON)를 읽어 판 위 자세 ↔ 완성 자세를 다룹니다.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import { plyMaterial, prepareGeometry } from './ply.js';

const T = 0.04;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const LAY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

async function fetchBytes(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status}`);
  const total = Number(res.headers.get('content-length')) || 1.3e6;
  if (!res.body?.getReader) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader(), chunks = [];
  let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); n += value.length; onProgress?.(Math.min(1, n / total)); }
  const out = new Uint8Array(n); let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

export async function loadKit(id, { small, onProgress } = {}) {
  const base = import.meta.env.BASE_URL;
  const [data, z] = await Promise.all([fetch(`${base}models/${id}.json`).then((r) => r.json()), fetchBytes(`${base}models/${id}.glbz`, onProgress)]);
  const glb = z[0] === 31 ? gunzipSync(z) : z;
  const gltf = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
  const geos = new Map();
  let seed = 0;
  gltf.scene.children.forEach((m) => geos.set(m.userData.name ?? m.name, prepareGeometry(m.geometry, m.scale.x, ++seed)));
  return new Kit(data, geos, plyMaterial(small));
}

export class Kit {
  constructor(data, geos, mat) {
    this.data = data;
    this.mat = mat;
    this.group = new THREE.Group();
    const mesh = (name) => { const m = new THREE.Mesh(geos.get(name), mat); m.castShadow = m.receiveShadow = true; return m; };

    // 판: 한 번에 한 장씩 작업대에 올라옴
    this.sheets = data.sheets.map((s, i) => {
      const m = mesh(`sheet-${i + 1}`);
      m.visible = false;
      this.group.add(m);
      return { mesh: m, w: s.w, d: s.d, pos: new THREE.Vector3(), quat: LAY.clone(), show: 0, i };
    });
    let clock = 0;
    this.parts = data.parts.map((p, index) => {
      clock += index ? 0.32 : 0.2;
      const obj = new THREE.Group();
      obj.name = p.id;
      const pieces = p.pieces.map((u) => {
        const m = mesh(u.mesh);
        m.userData.partIndex = index;
        obj.add(m);
        return { mesh: m, id: u.mesh, endPos: new THREE.Vector3(...u.end.p), endQuat: new THREE.Quaternion(...u.end.q), at: new THREE.Vector3(...u.at), sheet: this.sheets[u.sheet] };
      });
      this.group.add(obj);
      const start = clock;
      const box = new THREE.Box3();
      for (const e of pieces) box.union(e.mesh.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().compose(e.endPos, e.endQuat, new THREE.Vector3(1, 1, 1))));
      return { id: p.id, label: p.label, needIds: p.needs, obj, pieces, sheet: pieces[0].sheet, placed: false, start, duration: 1.15, box, endCenter: box.getCenter(new THREE.Vector3()) };
    });
    for (const p of this.parts) p.needs = p.needIds.map((id) => this.part(id)).filter(Boolean);
    this.lastEnd = Math.max(...this.parts.map((p) => p.start + p.duration));
    this.finale = 1.8;
    this.duration = this.lastEnd + this.finale;
    this.box = new THREE.Box3();
    for (const p of this.parts) this.box.union(p.box);
    this.current = this.sheets[0];
  }

  part(id) { return this.parts.find((p) => p.id === id); }
  get placedCount() { return this.parts.filter((p) => p.placed).length; }
  isReady(p) { return !p.placed && p.needs.every((n) => n.placed); }
  missing(p) { return p.needs.filter((n) => !n.placed); }
  partsOn(sheet) { return this.parts.filter((p) => p.sheet === sheet); }
  left(sheet) { return this.partsOn(sheet).filter((p) => !p.placed); }

  /** 판 위 자세 */
  startOf(e, pos = new THREE.Vector3()) { return pos.copy(e.at).applyQuaternion(e.sheet.quat).add(e.sheet.pos); }
  startCenter(p, out = new THREE.Vector3()) {
    const v = new THREE.Vector3(), b = new THREE.Box3();
    for (const e of p.pieces) b.expandByPoint(this.startOf(e, v));
    return b.getCenter(out);
  }
  /** k: 0 = 판 위, 1 = 완성 자리 */
  pose(p, k, lift = 0) {
    const e = ease(clamp01(k)), s = new THREE.Vector3();
    for (const q of p.pieces) {
      this.startOf(q, s);
      const far = s.distanceTo(q.endPos);
      q.mesh.position.copy(s).lerp(q.endPos, e);
      q.mesh.position.y += Math.sin(Math.PI * e) * (0.3 + far * 0.18) + lift;
      q.mesh.quaternion.copy(q.sheet.quat).slerp(q.endQuat, e);
    }
  }
  /** 들고 있는 동안: 판 위 배치 → 완성 배치로 near만큼 모으며 중심을 c에 */
  hold(p, c, near) {
    const sc = this.startCenter(p), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const q of p.pieces) {
      this.startOf(q, a).sub(sc);
      b.copy(q.endPos).sub(p.endCenter);
      q.mesh.position.copy(a.lerp(b, near)).add(c);
      q.mesh.quaternion.copy(q.sheet.quat).slerp(q.endQuat, near);
    }
  }
  now(p) { return p.pieces.map((q) => ({ pos: q.mesh.position.clone(), quat: q.mesh.quaternion.clone() })); }

  setTime(t) {
    this.time = t;
    for (const p of this.parts) this.pose(p, (t - p.start) / p.duration);
  }
  active(t) { let a = null; for (const p of this.parts) if (t >= p.start - 0.1 && t <= p.start + p.duration) a = p; return a; }
}
export { T, clamp01 };
