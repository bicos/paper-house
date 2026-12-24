// 두 키트가 함께 쓰는 작은 빛
import * as THREE from 'three';

export function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,250,225,1)'); grd.addColorStop(0.35, 'rgba(255,215,140,0.6)'); grd.addColorStop(1, 'rgba(255,190,100,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** 3D Builds 모델에서 빛나기로 한 구슬마다 점 하나. 부품이 끼워져 있을 때만, 셋으로 나눠 반짝임 */
export function beadLights(scene, kit, { size = 0.13, color = '#ffd27a' } = {}) {
  const map = dotTexture(), v = new THREE.Vector3(), sets = [[], [], []];
  let k = 0;
  for (const p of kit.parts) for (const e of p.pieces) for (const b of kit.data.glow[e.id] ?? []) { v.fromArray(b).applyQuaternion(e.endQuat).add(e.endPos); sets[k++ % 3].push(v.x, v.y, v.z); }
  const mats = sets.map((pos, i) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    const m = new THREE.PointsMaterial({ size, map, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, m); pts.visible = false; m.userData = { pts, phase: i * 2.1 };
    scene.add(pts);
    return m;
  });
  return (ge, t) => mats.forEach((m) => { m.userData.pts.visible = ge > 0.01; m.opacity = ge * (0.62 + 0.38 * Math.sin(t * 2.1 + m.userData.phase)); });
}
