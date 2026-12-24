// 크리스마스 방: 글, 조명, 완성 연출(창밖 밤하늘과 눈, 벽난로 불꽃, 트리와 가랜드 전구, 흔들의자)
import * as THREE from 'three';
import { nightTexture, snowflakeTexture } from '../room/textures.js';
import { beadLights } from './glow.js';

const WINDOWS = [
  { center: [0.98, 1.3, -1.25], size: [0.9, 0.92], axis: 'z' },
  { center: [-1.65, 1.27, 0.01], size: [1.08, 0.94], axis: 'x' },
];
const FIRE = [0.02, 0.13, -1.0];

function flameTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grd = g.createRadialGradient(64, 96, 4, 64, 80, 60);
  grd.addColorStop(0, 'rgba(255,240,170,1)'); grd.addColorStop(0.35, 'rgba(255,170,60,0.9)'); grd.addColorStop(1, 'rgba(255,90,20,0)');
  g.fillStyle = grd; g.beginPath(); g.moveTo(20, 120); g.quadraticCurveTo(30, 40, 64, 6); g.quadraticCurveTo(98, 40, 108, 120); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function fx({ scene, kit, settled, sway }) {
  // ── 창밖 밤하늘 + 눈 ──
  const nightMat = new THREE.MeshBasicMaterial({ map: nightTexture(), transparent: true, opacity: 0, fog: false });
  const snowMat = new THREE.PointsMaterial({ size: 0.035, map: snowflakeTexture(), transparent: true, opacity: 0, depthWrite: false });
  const snow = WINDOWS.map((w) => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(...w.size), nightMat);
    plane.position.fromArray(w.center); if (w.axis === 'x') plane.rotation.y = Math.PI / 2;
    const N = 110, pos = new Float32Array(N * 3), [cx, cy, cz] = w.center, [sw, sh] = w.size, x = w.axis === 'x';
    for (let i = 0; i < N; i++) {
      const u = (Math.random() - 0.5) * sw, d = 0.02 + Math.random() * 0.06;
      pos[i * 3] = x ? cx + d : cx + u; pos[i * 3 + 1] = cy + (Math.random() - 0.5) * sh; pos[i * 3 + 2] = x ? cz + u : cz + d;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, snowMat); plane.visible = pts.visible = false; pts.renderOrder = 2;
    scene.add(plane, pts);
    return { plane, pts, geo, pos, N, y0: cy - sh / 2, y1: cy + sh / 2 };
  });
  // ── 벽난로 불꽃 ──
  const flameMat = new THREE.MeshBasicMaterial({ map: flameTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const flames = [[-0.1, 0.78, 0], [0, 1, 0.012], [0.1, 0.72, 0.006], [0.045, 0.6, 0.02]].map(([dx, s, dz], i) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.2 * s, 0.3 * s).translate(0, 0.15 * s, 0), flameMat);
    f.position.set(FIRE[0] + dx, FIRE[1], FIRE[2] + dz); f.userData.ph = i * 1.7; f.visible = false; scene.add(f);
    return f;
  });
  const beads = beadLights(scene, kit);
  const chair = kit.part('chair'), pivot = new THREE.Vector3(0.88, 0.04, 0.3), axis = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), (-128 * Math.PI) / 180);

  return {
    update(dt, ge, t) {
      const on = ge > 0.01;
      nightMat.opacity = ge; snowMat.opacity = 0.9 * ge; flameMat.opacity = 0.85 * ge;
      beads(ge, t);
      for (const s of snow) {
        s.plane.visible = s.pts.visible = on;
        if (!on) continue;
        for (let i = 0; i < s.N; i++) { s.pos[i * 3 + 1] -= dt * (0.09 + (i % 7) * 0.018); if (s.pos[i * 3 + 1] < s.y0) s.pos[i * 3 + 1] = s.y1; }
        s.geo.attributes.position.needsUpdate = true;
      }
      for (const f of flames) { f.visible = on; f.scale.set(1 + 0.08 * Math.sin(t * 7 + f.userData.ph), 1 + 0.18 * Math.sin(t * 9 + f.userData.ph) * Math.sin(t * 5.3), 1); }
      if (on && settled(chair)) sway(chair, pivot, axis, Math.sin(t * 1.6) * 0.06 * ge);
    },
  };
}

export default {
  bg: ['#e9dcc9', '#20161a'],
  desk: [31, 42, 66],
  text: { first: '판에 있는 바닥을 끌어 반투명한 자리에 놓아 보세요', done: '완성! 메리 크리스마스' },
  finale: { sun: 0.42, sunColor: '#8fa4d8', hemi: 0.42, bloom: 0.5 },
  lights: [
    { pos: [0.02, 0.32, -0.78], color: '#ff8636', intensity: 3.2, distance: 3.2, flicker: true },
    { pos: [-0.75, 1.0, -0.2], color: '#ffc070', intensity: 1.7, distance: 3 },
    { pos: [0.2, 1.75, 0.5], color: '#ffd09a', intensity: 2.2, distance: 4.5 },
  ],
  fx,
};
