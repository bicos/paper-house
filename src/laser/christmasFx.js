// KIT-02 완성 연출: 창밖 밤하늘과 눈, 벽난로 불꽃, 흔들의자
import * as THREE from 'three';
import { nightTexture, snowflakeTexture } from '../room/textures.js';

function flameTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 96, 4, 64, 80, 60);
  grd.addColorStop(0, 'rgba(255,240,170,1)'); grd.addColorStop(0.35, 'rgba(255,170,60,0.9)'); grd.addColorStop(1, 'rgba(255,90,20,0)');
  g.fillStyle = grd; g.beginPath(); g.moveTo(20, 120); g.quadraticCurveTo(30, 40, 64, 6); g.quadraticCurveTo(98, 40, 108, 120); g.fill();
  return new THREE.CanvasTexture(c);
}

/** ctx: { scene, kit, model, settled(part), swayPart(part, pivot, axis, ang) } */
export function christmasFx({ scene, kit, model, settled, swayPart }) {
  // ── 창밖 밤하늘 + 눈 ──
  const nightMat = new THREE.MeshBasicMaterial({ map: nightTexture() });
  const snowMat = new THREE.PointsMaterial({ size: 0.03, map: snowflakeTexture(), transparent: true, opacity: 0, depthWrite: false });
  const snowSystems = [];
  for (const w of kit.windows) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w.size[0], w.size[1]), nightMat);
    plane.position.fromArray(w.center);
    if (w.normal === 'x') plane.rotation.y = Math.PI / 2;
    plane.visible = false;
    scene.add(plane);
    const N = 120, pos = new Float32Array(N * 3);
    const [cx, cy, cz] = w.center;
    const box = w.normal === 'z'
      ? { x: [cx - w.size[0] / 2, cx + w.size[0] / 2], y: [cy - w.size[1] / 2, cy + w.size[1] / 2], z: [cz + 0.02, cz + 0.1] }
      : { x: [cx + 0.02, cx + 0.1], y: [cy - w.size[1] / 2, cy + w.size[1] / 2], z: [cz - w.size[0] / 2, cz + w.size[0] / 2] };
    for (let i = 0; i < N; i++) {
      pos[i * 3] = box.x[0] + Math.random() * (box.x[1] - box.x[0]);
      pos[i * 3 + 1] = box.y[0] + Math.random() * (box.y[1] - box.y[0]);
      pos[i * 3 + 2] = box.z[0] + Math.random() * (box.z[1] - box.z[0]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(geo, snowMat));
    snowSystems.push({ plane, geo, box, N });
  }

  // ── 벽난로 불꽃 ──
  const flameMat = new THREE.MeshBasicMaterial({ map: flameTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const flames = [];
  for (const [dx, s] of [[-0.09, 0.8], [0.0, 1.0], [0.09, 0.75]]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.22 * s, 0.3 * s), flameMat);
    f.position.set(kit.glow.fire[0] + dx, kit.glow.fire[1] - 0.04 + 0.15 * s * 0.5 - 0.03, kit.glow.fire[2] - 0.05);
    f.userData.base = f.position.y; f.userData.ph = dx * 30;
    scene.add(f); flames.push(f);
  }

  const chairPart = model.parts.find((p) => p.p.id === 'chair');
  const chairFrame = kit.frames.chair;

  return {
    update(dt, ge, elapsed) {
      flameMat.opacity = 0.7 * ge;
      for (const f of flames) {
        f.scale.y = 1 + 0.15 * Math.sin(elapsed * 9 + f.userData.ph);
        f.position.y = f.userData.base + 0.01 * Math.sin(elapsed * 11 + f.userData.ph);
      }
      for (const s of snowSystems) s.plane.visible = ge > 0.01 || model.parts.every((p) => p.placed);
      snowMat.opacity = 0.9 * ge;
      if (ge > 0) {
        for (const s of snowSystems) {
          const p = s.geo.attributes.position.array;
          for (let i = 0; i < s.N; i++) {
            p[i * 3 + 1] -= dt * (0.1 + (i % 7) * 0.02);
            if (p[i * 3 + 1] < s.box.y[0]) p[i * 3 + 1] = s.box.y[1];
          }
          s.geo.attributes.position.needsUpdate = true;
        }
      }
      // 완성 후 흔들의자가 살랑살랑
      if (chairPart && ge > 0 && settled(chairPart)) {
        const axis = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), (chairFrame.rotY * Math.PI) / 180);
        swayPart(chairPart, new THREE.Vector3().fromArray(chairFrame.pos), axis, Math.sin(elapsed * 1.6) * 0.07 * ge);
      }
    },
  };
}
