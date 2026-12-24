// 작은 식물원: 글, 조명, 완성 연출(창밖 정원, 노을, 용마루 꼬마전구, 꽃가루, 살랑이는 식물과 나비)
import * as THREE from 'three';
import { rng } from './ply.js';
import { dotTexture } from './glow.js';

// 창밖: 하늘, 먼 나무, 가까운 산울타리 (위쪽이 하늘)
function gardenTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 768;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 768);
  sky.addColorStop(0, '#a9d4e6'); sky.addColorStop(0.55, '#e3f0e6'); sky.addColorStop(1, '#f6e9cf');
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 768);
  const r = rng(12);
  // 구름
  g.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i++) {
    const x = r() * 1024, y = 60 + r() * 160;
    for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 28, y + Math.sin(k) * 8, 40, 22, 0, 0, Math.PI * 2); g.fill(); }
  }
  // 먼 나무들
  for (let i = 0; i < 26; i++) {
    const x = (i / 26) * 1100 - 40 + r() * 20, y = 470 + r() * 40, s = 50 + r() * 50;
    g.fillStyle = ['#8fb38a', '#7ea67b', '#a2c298'][i % 3];
    g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
  }
  // 가까운 산울타리와 꽃
  g.fillStyle = '#5f8f58'; g.fillRect(0, 560, 1024, 208);
  for (let i = 0; i < 40; i++) { g.fillStyle = ['#4f804b', '#6a9b5e'][i % 2]; g.beginPath(); g.arc(i * 27, 565 + r() * 12, 30, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 90; i++) {
    g.fillStyle = ['#f3b2ac', '#fbf3e3', '#f2d06b', '#c4b0e0'][Math.floor(r() * 4)];
    g.beginPath(); g.arc(r() * 1024, 590 + r() * 170, 5 + r() * 4, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}


const W = 3.1, H = 1.6, HR = 2.5, LW = 2.26, T = 0.04;
const BACKDROPS = [
  { wall: 'wall-back', shape: [[0.08, 0.3], [W - 0.08, 0.3], [W - 0.08, H - 0.02], [W / 2, HR - 0.1], [0.08, H - 0.02]], origin: [-W / 2, T, -1.15 - 0.14], rotY: 0 },
  { wall: 'wall-left', shape: [[0.08, 0.3], [LW - 0.08, 0.3], [LW - 0.08, H - 0.06], [0.08, H - 0.06]], origin: [-W / 2 - 0.14, T, 1.15], rotY: Math.PI / 2 },
];

function fx({ scene, kit, settled, sway }) {
  const byId = (id) => kit.part(id);
  // ── 창밖 정원: 벽이 끼워지면 나타남 ──
  const gardenMat = new THREE.MeshBasicMaterial({ map: gardenTexture(), fog: false });
  const DAY = new THREE.Color('#ffffff'), DUSK = new THREE.Color('#ff9f73');
  const backdrops = BACKDROPS.map((b) => {
    const geo = new THREE.ShapeGeometry(new THREE.Shape(b.shape.map(([x, y]) => new THREE.Vector2(x, y))));
    geo.computeBoundingBox();
    const bb = geo.boundingBox, pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), ((pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y)) * 0.9);
    const mesh = new THREE.Mesh(geo, gardenMat);
    mesh.position.fromArray(b.origin); mesh.rotation.y = b.rotY; mesh.visible = false;
    scene.add(mesh);
    return { mesh, wall: byId(b.wall) };
  });

  // ── 용마루에서 늘어진 꼬마전구 ──
  const lights = new THREE.Group();
  scene.add(lights);
  const a = new THREE.Vector3(0, T + HR - 0.1, -1.05), b = new THREE.Vector3(0, T + HR - 0.1, 1.17), mid = a.clone().lerp(b, 0.5); mid.y -= 0.46;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  lights.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.005, 5), new THREE.MeshStandardMaterial({ color: '#4a3a2a', roughness: 0.8 })));
  const bulbs = [0, 1, 2].map((i) => { const m = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffc060', emissiveIntensity: 0 }); m.userData.phase = i * 2.1; return m; });
  const bulbGeo = new THREE.SphereGeometry(0.028, 12, 10);
  for (let i = 1; i < 14; i++) { const m = new THREE.Mesh(bulbGeo, bulbs[i % 3]); m.position.copy(curve.getPoint(i / 14)); m.position.y -= 0.03; lights.add(m); }
  lights.visible = false;

  // ── 떠오르는 꽃가루 ──
  const N = 90, ppos = new Float32Array(N * 3), seeds = [], r = rng(5);
  for (let i = 0; i < N; i++) { ppos[i * 3] = -1.4 + r() * 2.8; ppos[i * 3 + 1] = 0.1 + r() * 2; ppos[i * 3 + 2] = -1 + r() * 2.1; seeds.push(r() * 10); }
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
  const pmat = new THREE.PointsMaterial({ size: 0.045, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const pollen = new THREE.Points(pgeo, pmat); pollen.frustumCulled = false;
  scene.add(pollen);

  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion();
  const base = (p) => new THREE.Vector3(p.endCenter.x, p.box.min.y, p.endCenter.z);
  const plants = ['monstera', 'flowers'].map(byId).map((p) => ({ p, pivot: base(p) }));
  const hanger = byId('hanger'), hook = new THREE.Vector3(-1.04, 1.54, 0.6), flies = byId('butterflies');

  return {
    update(dt, ge, t) {
      for (const d of backdrops) d.mesh.visible = settled(d.wall);
      gardenMat.color.lerpColors(DAY, DUSK, ge);
      lights.visible = ge > 0.01;
      bulbs.forEach((m) => { m.emissiveIntensity = 3 * ge * (0.75 + 0.25 * Math.sin(t * 2 + m.userData.phase)); });
      pmat.opacity = 0.8 * ge; pollen.visible = ge > 0.01;
      if (ge <= 0.01) { if (flies) for (const e of flies.pieces) e.mesh.scale.x = 1; return; }
      const p = ppos;
      for (let i = 0; i < N; i++) { p[i * 3 + 1] += dt * (0.03 + (i % 5) * 0.01); p[i * 3] += Math.sin(t * 0.7 + seeds[i]) * dt * 0.05; if (p[i * 3 + 1] > 2.2) p[i * 3 + 1] = 0.1; }
      pgeo.attributes.position.needsUpdate = true;
      plants.forEach(({ p: part, pivot }, i) => { if (settled(part)) sway(part, pivot, i % 2 ? X : Z, Math.sin(t * 1.4 + i * 1.7) * 0.02 * ge); });
      // 걸이 화분은 고리 아래만 흔들림
      if (settled(hanger)) { q.setFromAxisAngle(X, Math.sin(t * 1.2) * 0.06 * ge); hanger.pieces.slice(1).forEach((e) => { e.mesh.position.copy(e.endPos).sub(hook).applyQuaternion(q).add(hook); e.mesh.quaternion.copy(q).multiply(e.endQuat); }); }
      if (settled(flies)) flies.pieces.forEach((e, i) => {
        const k = t * 0.6 + i * Math.PI;
        e.mesh.position.copy(e.endPos).add(new THREE.Vector3(Math.sin(k) * 0.28 * ge, Math.sin(k * 2.3) * 0.07 * ge, Math.cos(k) * 0.2 * ge));
        q.setFromAxisAngle(Y, Math.cos(k) * 0.6 * ge);
        e.mesh.quaternion.copy(q).multiply(e.endQuat);
        e.mesh.scale.x = 1 - 0.65 * ge * Math.abs(Math.sin(t * 13 + i * 2));
      });
    },
  };
}

export default {
  bg: ['#dfe6d3', '#4b3a3f'],
  desk: [36, 40, 74],
  text: { first: '판에 있는 타일 바닥을 끌어 반투명한 자리에 놓아 보세요', done: '완성! 노을 지는 작은 식물원이에요' },
  finale: { sun: 1.9, sunColor: '#ffa468', hemi: 1.05, bloom: 0.42 },
  lights: [
    { pos: [0, 2.05, -0.4], color: '#ffc878', intensity: 2.2, distance: 4.5 },
    { pos: [0, 2.0, 0.6], color: '#ffbf70', intensity: 2, distance: 4.5 },
  ],
  fx,
};
