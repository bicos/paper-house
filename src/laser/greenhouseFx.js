// KIT-03 연출: 유리창 밖 정원 풍경, 노을, 용마루 꼬마전구, 떠다니는 꽃가루, 살랑이는 식물과 나비
import * as THREE from 'three';
import { rng } from './ply.js';

const DEG = Math.PI / 180;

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

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,250,220,1)'); grd.addColorStop(0.4, 'rgba(255,220,150,0.6)'); grd.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function greenhouseFx({ scene, kit, model, settled, swayPart }) {
  const byId = (id) => model.parts.find((p) => p.p.id === id);

  // ── 창밖 정원 ── (벽이 제자리에 끼워지면 나타남)
  const gardenMat = new THREE.MeshBasicMaterial({ map: gardenTexture(), fog: false });
  const DAY = new THREE.Color('#ffffff'), DUSK = new THREE.Color('#ffb48a');
  const backdrops = kit.backdrops.map((b) => {
    const shape = new THREE.Shape(b.shape.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ShapeGeometry(shape);
    // 모양 크기에 맞춰 UV
    geo.computeBoundingBox();
    const bb = geo.boundingBox, pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y) * 0.9);
    const mesh = new THREE.Mesh(geo, gardenMat);
    mesh.position.fromArray(b.origin);
    mesh.rotation.y = b.rotY * DEG;
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, wall: byId(b.wall) };
  });

  // ── 용마루 꼬마전구 ──
  const lights = new THREE.Group();
  scene.add(lights);
  const { from, to, sag } = kit.ridge;
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const mid = a.clone().lerp(b, 0.5); mid.y -= sag * 2;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  lights.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.005, 5), new THREE.MeshStandardMaterial({ color: '#4a3a2a', roughness: 0.8 })));
  const bulbMats = [0, 1, 2].map((i) => {
    const m = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffc96e', emissiveIntensity: 0 });
    m.userData.phase = i * 2.1;
    return m;
  });
  const bulbGeo = new THREE.SphereGeometry(0.028, 12, 10);
  for (let i = 1; i < 14; i++) {
    const bulb = new THREE.Mesh(bulbGeo, bulbMats[i % 3]);
    bulb.position.copy(curve.getPoint(i / 14)); bulb.position.y -= 0.03;
    lights.add(bulb);
  }
  lights.visible = false;

  // ── 꽃가루/반딧불 ──
  const N = 90, ppos = new Float32Array(N * 3), seeds = [];
  const r = rng(5);
  for (let i = 0; i < N; i++) {
    ppos[i * 3] = -1.4 + r() * 2.8; ppos[i * 3 + 1] = 0.1 + r() * 2.0; ppos[i * 3 + 2] = -1 + r() * 2.1;
    seeds.push(r() * 10);
  }
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
  const pmat = new THREE.PointsMaterial({ size: 0.04, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(new THREE.Points(pgeo, pmat));

  const swayParts = kit.sway.map(byId).filter(Boolean);
  const flies = byId('butterflies');
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  const tmpQ = new THREE.Quaternion();

  return {
    update(dt, ge, elapsed) {
      const glowing = ge > 0.01;
      for (const bd of backdrops) bd.mesh.visible = !!bd.wall && settled(bd.wall);
      gardenMat.color.lerpColors(DAY, DUSK, ge);
      lights.visible = glowing;
      bulbMats.forEach((m) => { m.emissiveIntensity = 2.2 * ge * (0.75 + 0.25 * Math.sin(elapsed * 2 + m.userData.phase)); });
      pmat.opacity = 0.85 * ge;
      if (glowing) {
        const p = pgeo.attributes.position.array;
        for (let i = 0; i < N; i++) {
          p[i * 3 + 1] += dt * (0.03 + (i % 5) * 0.01);
          p[i * 3] += Math.sin(elapsed * 0.7 + seeds[i]) * dt * 0.05;
          if (p[i * 3 + 1] > 2.2) p[i * 3 + 1] = 0.1;
        }
        pgeo.attributes.position.needsUpdate = true;
      }
      // 식물은 바람에 살랑, 나비는 팔랑팔랑
      swayParts.forEach((part, i) => {
        if (!settled(part)) return;
        const amp = ge * (part.p.id === 'hanger' ? 0.05 : 0.025);
        const pivot = part.p.id === 'hanger' ? part.endPos.clone().add(new THREE.Vector3(0, 0.28, -0.015)) : part.endPos;
        swayPart(part, pivot, part.p.id === 'hanger' ? X : (i % 2 ? X : Z), Math.sin(elapsed * 1.4 + i * 1.7) * amp);
      });
      if (flies) {
        const ends = model.pieceEnds(flies);
        ends.forEach((e, i) => {
          if (!settled(flies) || !glowing) { e.piece.scale.x = 1; return; }
          const t = elapsed * 0.6 + i * Math.PI;
          e.piece.position.copy(e.pos).add(new THREE.Vector3(Math.sin(t) * 0.25 * ge, Math.sin(t * 2.3) * 0.06 * ge, Math.cos(t) * 0.18 * ge));
          tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.cos(t) * 0.6 * ge);
          e.piece.quaternion.copy(tmpQ).multiply(e.q);
          e.piece.scale.x = 1 - 0.65 * ge * Math.abs(Math.sin(elapsed * 14 + i * 2));
        });
      }
    },
  };
}
