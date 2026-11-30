import * as THREE from 'three';

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function tex(c, repeat = [1, 1]) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// 나무 마루: 판 폭이 조금씩 다른 오크 판
export function floorTexture() {
  const [c, g] = canvas(1024);
  const r = rng(5);
  const rows = 10, rowH = 1024 / rows;
  for (let i = 0; i < rows; i++) {
    let x = -r() * 300;
    while (x < 1024) {
      const len = 260 + r() * 260;
      const l = 62 + r() * 10;
      g.fillStyle = `hsl(${30 + r() * 6}, ${42 + r() * 10}%, ${l}%)`;
      g.fillRect(x, i * rowH, len, rowH);
      // 결
      g.strokeStyle = 'rgba(110,70,30,0.12)';
      for (let k = 0; k < 7; k++) {
        const y = i * rowH + 6 + r() * (rowH - 12);
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + len * 0.3, y + (r() - 0.5) * 8, x + len * 0.7, y + (r() - 0.5) * 8, x + len, y);
        g.stroke();
      }
      g.fillStyle = 'rgba(80,50,25,0.45)';
      g.fillRect(x, i * rowH, 2, rowH);
      x += len;
    }
    g.fillStyle = 'rgba(80,50,25,0.4)';
    g.fillRect(0, i * rowH, 1024, 2);
  }
  return tex(c, [1, 1]);
}

// 키트 합판 (자작나무)
export function plyTexture() {
  const [c, g] = canvas(1024);
  const r = rng(9);
  g.fillStyle = '#d9c39b';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    const y = r() * 1024;
    g.strokeStyle = `rgba(${140 + r() * 30},${100 + r() * 20},60,${0.05 + r() * 0.08})`;
    g.lineWidth = 1 + r() * 2.5;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x / 140 + i) * 6 + (r() - 0.5) * 3);
    g.stroke();
  }
  return tex(c, [2, 2]);
}

// 러그: 크림 바탕 + 빨강/초록 테두리 + 눈꽃 무늬
export function rugTexture() {
  const [c, g] = canvas(1024, 720);
  g.fillStyle = '#efe6d6';
  g.fillRect(0, 0, 1024, 720);
  const band = (inset, w, color) => { g.strokeStyle = color; g.lineWidth = w; g.strokeRect(inset, inset, 1024 - inset * 2, 720 - inset * 2); };
  band(26, 22, '#a8302c');
  band(58, 8, '#2f5a46');
  band(80, 4, '#a8302c');
  g.strokeStyle = 'rgba(47,90,70,0.55)';
  g.lineWidth = 4;
  for (let y = 170; y < 600; y += 130) {
    for (let x = 170; x < 900; x += 150) {
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        g.beginPath();
        g.moveTo(x - Math.cos(a) * 26, y - Math.sin(a) * 26);
        g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26);
        g.stroke();
      }
    }
  }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// 체크(타탄) 무늬
export function checkTexture() {
  const [c, g] = canvas(256);
  g.fillStyle = '#a8302c';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(30,60,45,0.75)';
  for (let i = 0; i < 4; i++) { g.fillRect(i * 64 + 12, 0, 22, 256); g.fillRect(0, i * 64 + 12, 256, 22); }
  g.fillStyle = 'rgba(240,220,170,0.6)';
  for (let i = 0; i < 4; i++) { g.fillRect(i * 64 + 46, 0, 3, 256); g.fillRect(0, i * 64 + 46, 256, 3); }
  return tex(c, [2, 2]);
}

// 액자 그림: 겨울 숲 판화 느낌
export function printTexture() {
  const [c, g] = canvas(330, 430);
  const r = rng(4);
  g.fillStyle = '#f4efe4';
  g.fillRect(0, 0, 330, 430);
  g.fillStyle = '#e4ddcf';
  g.fillRect(0, 300, 330, 130);
  for (let i = 0; i < 7; i++) {
    const x = 30 + i * 45 + (r() - 0.5) * 16;
    const h = 120 + r() * 120;
    g.fillStyle = i % 2 ? '#2f5a46' : '#3c6b55';
    g.beginPath();
    g.moveTo(x, 300 - h);
    g.lineTo(x - 28, 305);
    g.lineTo(x + 28, 305);
    g.closePath();
    g.fill();
  }
  g.fillStyle = '#a8302c';
  g.beginPath(); g.arc(255, 80, 22, 0, Math.PI * 2); g.fill();
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// 창밖: 깊은 밤하늘 + 눈 쌓인 언덕 + 먼 불빛
export function nightTexture() {
  const [c, g] = canvas(512);
  const r = rng(12);
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#0d1a33');
  grd.addColorStop(0.65, '#29406b');
  grd.addColorStop(1, '#4b6390');
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`;
    g.fillRect(r() * 512, r() * 300, 1.5, 1.5);
  }
  g.fillStyle = '#c9d6ea';
  g.beginPath();
  g.moveTo(0, 400);
  g.quadraticCurveTo(140, 340, 280, 390);
  g.quadraticCurveTo(400, 430, 512, 370);
  g.lineTo(512, 512); g.lineTo(0, 512);
  g.fill();
  g.fillStyle = '#1f3a32';
  for (let i = 0; i < 9; i++) {
    const x = 20 + i * 58 + r() * 20, base = 395 + Math.sin(i) * 14, h = 40 + r() * 40;
    g.beginPath(); g.moveTo(x, base - h); g.lineTo(x - 14, base); g.lineTo(x + 14, base); g.fill();
  }
  g.fillStyle = '#ffd27a';
  for (let i = 0; i < 6; i++) g.fillRect(60 + r() * 400, 410 + r() * 60, 3, 3);
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// 부드러운 원형 눈송이 스프라이트
export function snowflakeTexture() {
  const [c, g] = canvas(64);
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.5, 'rgba(255,255,255,0.6)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
