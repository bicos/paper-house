// 햇살 이층집: 글, 조명, 완성 연출(방마다 불이 켜지고 굴뚝 연기, 별, 도는 풍향계, 마당 반딧불이)
import * as THREE from 'three';
import { rng } from './ply.js';
import { dotTexture } from './glow.js';

function smokeTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = rng(4);
  for (let i = 0; i < 9; i++) {
    const x = 40 + r() * 48, y = 40 + r() * 48, s = 22 + r() * 16, d = g.createRadialGradient(x, y, 0, x, y, s);
    d.addColorStop(0, 'rgba(255,250,244,0.34)'); d.addColorStop(1, 'rgba(255,250,244,0)');
    g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function points(scene, pos, opt) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  const mat = new THREE.PointsMaterial({ map: dotTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...opt });
  const p = new THREE.Points(geo, mat); p.visible = false; p.frustumCulled = false; scene.add(p);
  return p;
}

function fx({ scene, kit, settled, sway }) {
  const r = rng(21);
  // ── 집 둘레에 떠 있는 별 (셋으로 나눠 반짝임) ──
  const stars = [0, 1, 2].map((k) => points(scene, Array.from({ length: 26 }, () => { const a = Math.PI * (1.02 + r() * 0.96), d = 2.3 + r() * 1.5; return [Math.cos(a) * d, 1.6 + r() * 2.1, Math.sin(a) * d * 0.7]; }).flat(), { size: 0.07 + k * 0.03, color: '#fff2c4' }));
  // ── 마당의 반딧불이 ──
  const N = 14, seeds = Array.from({ length: N }, () => [-1.5 + r() * 3, 0.15 + r() * 0.4, 0.76 + r() * 0.36, r() * 9]);
  const flies = points(scene, new Array(N * 3).fill(0), { size: 0.08, color: '#f4ff9a' });
  // ── 굴뚝 연기 ──
  const chimney = kit.part('chimney'), pots = chimney.pieces[chimney.pieces.length - 1].endPos, map = smokeTexture();
  const puffs = Array.from({ length: 16 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, color: '#ffe9d6' })); s.visible = false; s.userData = { k: i / 16, x: (i % 2 ? 1 : -1) * 0.06 }; scene.add(s); return s; });
  // ── 스탠드 갓이 은은하게 ──
  const lamp = points(scene, [-1.26, 0.53, 0.08], { size: 0.62, color: '#ffb45c' });

  const vane = chimney.pieces[1], Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion();
  const cat = kit.part('cat'), catFoot = new THREE.Vector3(cat.endCenter.x, cat.box.min.y, cat.endCenter.z);
  return {
    update(dt, ge, t) {
      const on = ge > 0.01;
      stars.forEach((s, i) => { s.visible = on; s.material.opacity = ge * (0.6 + 0.4 * Math.sin(t * 1.7 + i * 2.1)); });
      flies.visible = lamp.visible = on;
      for (const s of puffs) s.visible = on;
      if (!on) return;
      lamp.material.opacity = ge * 0.6; flies.material.opacity = ge * (0.55 + 0.35 * Math.sin(t * 2.6));
      const p = flies.geometry.attributes.position;
      seeds.forEach(([x, y, z, s], i) => p.setXYZ(i, x + Math.sin(t * 0.5 + s) * 0.16, y + Math.sin(t * 0.9 + s * 2) * 0.09, z + Math.cos(t * 0.4 + s) * 0.06));
      p.needsUpdate = true;
      for (const s of puffs) {
        const u = s.userData; u.k = (u.k + dt * 0.13) % 1;
        s.position.set(pots.x + u.x + Math.sin(u.k * 5 + u.x * 40) * 0.07 + u.k * 0.3, pots.y + 0.07 + u.k * 0.95, pots.z);
        s.scale.setScalar(0.17 + u.k * 0.5); s.material.opacity = ge * 0.7 * Math.min(1, u.k * 6) * (1 - u.k);
      }
      if (settled(chimney)) { q.setFromAxisAngle(Y, Math.sin(t * 0.5) * 0.7 * ge); vane.mesh.quaternion.copy(q).multiply(vane.endQuat); }
      if (settled(cat)) sway(cat, catFoot, Z, Math.sin(t * 1.6) * 0.045 * ge);
    },
  };
}

export default {
  bg: ['#dbe7ea', '#2c3050'],
  desk: [32, 38, 74],
  text: { first: '판에 있는 바닥판을 끌어 반투명한 자리에 놓아 보세요', done: '완성! 방마다 불이 켜졌어요' },
  finale: { sun: 0.75, sunColor: '#8fa3e0', hemi: 0.62, bloom: 0.45 },
  lights: [
    { pos: [-0.75, 0.86, 0.2], color: '#ffc27a', intensity: 1.5, distance: 2.6 },
    { pos: [0.85, 0.86, 0.2], color: '#ffd08c', intensity: 1.5, distance: 2.6 },
    { pos: [-0.6, 1.95, 0.1], color: '#ffbf8a', intensity: 1.7, distance: 2.6 },
    { pos: [0.8, 1.72, 0.1], color: '#ffe0ad', intensity: 1.3, distance: 2.4 },
  ],
  // 앞이 트인 집이라 두 층 안이 다 보이게 낮은 데서 봄: [세로 화면, 가로 화면]
  view: { work: [[0.14, 0.6, 1], [0.16, 0.5, 1]], done: [[0.42, 0.34, 1], [0.42, 0.3, 1]], room: [[-1.62, 0, -0.75], [1.62, 1, 1.14]] },
  fx,
};
