// 합판 재질: 텍스처 한 장에 "나뭇결"(위)과 "레이저에 그을린 옆면"(아래)을 함께 담아
// 조각마다 재질 하나, 그리기 한 번으로 끝냅니다. 색은 3D Builds에서 온 꼭짓점 색.
import * as THREE from 'three';

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const SPAN = 4; // 텍스처 한 장이 덮는 길이(단위)
const EDGE0 = 0.83, EDGE1 = 0.99; // 옆면 띠의 v 범위

function plyTexture(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d'), r = rng(11), k = size / 2048;
  g.fillStyle = '#fbf8f3';
  g.fillRect(0, 0, size, size);
  // 나뭇결: 가로로 흐르는 가는 줄
  for (let i = 0; i < 2600; i++) {
    const y = r() * size, x = r() * size, len = (120 + r() * 900) * k, a = 0.03 + r() * 0.1;
    g.strokeStyle = r() < 0.75 ? `rgba(110,72,38,${a})` : `rgba(255,255,255,${a * 1.6})`;
    g.lineWidth = (0.6 + r() * 1.8) * k;
    for (const dx of [0, -size]) { g.beginPath(); g.moveTo(x + dx, y); g.bezierCurveTo(x + dx + len * 0.3, y + (r() - 0.5) * 7 * k, x + dx + len * 0.7, y + (r() - 0.5) * 7 * k, x + dx + len, y + (r() - 0.5) * 4 * k); g.stroke(); }
  }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(90,58,30,${0.04 + r() * 0.08})`; g.fillRect(r() * size, r() * size, (3 + r() * 9) * k, k); }
  // 옆면: 엇갈려 붙은 얇은 층 셋, 레이저에 그을림 (캔버스는 위가 v=1)
  const y0 = (1 - EDGE1 - 0.008) * size, h = (EDGE1 - EDGE0 + 0.016) * size;
  const bands = ['#7d5230', '#a87646', '#6d4526', '#a26f41', '#7a4f2d'];
  bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, y0 + (h * i) / 5, size, h / 5 + 1); });
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.6 ? '40,22,10' : '205,160,105'},${0.05 + r() * 0.16})`; g.fillRect(r() * size, y0 + r() * h, (4 + r() * 22) * k, (1 + r() * 3) * k); }
  const burn = g.createLinearGradient(0, y0, 0, y0 + h);
  burn.addColorStop(0, 'rgba(45,24,10,0.5)'); burn.addColorStop(0.25, 'rgba(45,24,10,0.08)'); burn.addColorStop(0.75, 'rgba(45,24,10,0.12)'); burn.addColorStop(1, 'rgba(45,24,10,0.55)');
  g.fillStyle = burn; g.fillRect(0, y0, size, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export function plyMaterial(small) {
  return new THREE.MeshStandardMaterial({ map: plyTexture(small ? 1024 : 2048), vertexColors: true, roughness: 0.78, metalness: 0 });
}

/** GLB에서 온 양자화된 기하를 풀고, 색의 알파(0 = 옆면)로 텍스처 좌표를 정함 */
export function prepareGeometry(src, scale, seed) {
  const P = src.attributes.position, C = src.attributes.color, n = P.count;
  const pos = new Float32Array(n * 3), col = new Uint8Array(n * 3), uv = new Float32Array(n * 2);
  let hz = 0.02;
  for (let i = 0; i < n; i++) {
    pos[i * 3] = P.getX(i) * scale; pos[i * 3 + 1] = P.getY(i) * scale; pos[i * 3 + 2] = P.getZ(i) * scale;
    if (C.getW(i) < 0.5) hz = Math.max(hz === 0.02 ? 0 : hz, Math.abs(pos[i * 3 + 2]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', src.attributes.normal);
  g.setIndex(src.index);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox, tall = max.y - min.y > (max.x - min.x) * 1.25;
  const r = rng(seed + 3), du = r(), dv = r() * 0.12 + 0.02;
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    if (C.getW(i) < 0.5) { // 그을린 옆면: 색은 텍스처가 가짐
      uv[i * 2] = (x + y) / SPAN + du; uv[i * 2 + 1] = EDGE0 + ((z / hz + 1) / 2) * (EDGE1 - EDGE0);
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 255;
    } else {
      const a = tall ? y : x, b = tall ? x - min.x : y - min.y;
      uv[i * 2] = a / SPAN + du; uv[i * 2 + 1] = dv + (b + z * 0.5) / SPAN;
      col[i * 3] = C.getX(i) * 255; col[i * 3 + 1] = C.getY(i) * 255; col[i * 3 + 2] = C.getZ(i) * 255;
    }
  }
  // 꼭짓점 색은 sRGB로 저장돼 있으므로 선형으로
  const lin = new Uint16Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) { c.setRGB(col[i * 3] / 255, col[i * 3 + 1] / 255, col[i * 3 + 2] / 255, THREE.SRGBColorSpace); lin[i * 3] = c.r * 65535; lin[i * 3 + 1] = c.g * 65535; lin[i * 3 + 2] = c.b * 65535; }
  g.setAttribute('color', new THREE.BufferAttribute(lin, 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeBoundingSphere();
  return g;
}
