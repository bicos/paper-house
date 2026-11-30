import * as THREE from 'three';

// 캔버스로 종이 결을 그려서 텍스처를 만듭니다. 외부 이미지가 필요 없습니다.
function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

// 결정적인 난수 (매번 같은 무늬)
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function paperTexture({ base = '#f7f6f2', fiber = 'rgba(120,110,90,0.05)', seed = 7 } = {}) {
  const size = 512;
  const [c, g] = makeCanvas(size);
  const r = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);

  // 미세한 얼룩(펄프 밀도 차이)
  for (let i = 0; i < 900; i++) {
    const x = r() * size, y = r() * size, rad = 4 + r() * 22;
    const a = 0.012 + r() * 0.02;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() > 0.5;
    grd.addColorStop(0, dark ? `rgba(90,80,60,${a})` : `rgba(255,255,255,${a * 2})`);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // 섬유 결
  g.strokeStyle = fiber;
  g.lineWidth = 0.7;
  for (let i = 0; i < 1400; i++) {
    const x = r() * size, y = r() * size, len = 3 + r() * 10, ang = r() * Math.PI;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(ang) * len * 0.5 + (r() - 0.5) * 3, y + Math.sin(ang) * len * 0.5 + (r() - 0.5) * 3,
      x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// 재단 매트(커팅 매트): 1칸 = 1cm 라는 설정, 종이 패널 한 변 = 5cm
export function cuttingMatTexture() {
  const size = 1024;
  const cells = 25; // 텍스처 한 장 = 25칸 = 5 단위
  const [c, g] = makeCanvas(size);
  g.fillStyle = '#2d5a4c';
  g.fillRect(0, 0, size, size);
  const step = size / cells;
  for (let i = 0; i <= cells; i++) {
    const p = Math.round(i * step) + 0.5;
    const major = i % 5 === 0;
    g.strokeStyle = major ? 'rgba(214,236,222,0.42)' : 'rgba(214,236,222,0.16)';
    g.lineWidth = major ? 2 : 1;
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, size); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(size, p); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
