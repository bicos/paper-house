// KIT-01 · 크리스마스 작은 방
// ─────────────────────────────────────────────────────────────
// 부품(part) 하나 = 키트 판에서 떼어 내는 조각 하나.
//   id, label   이름
//   geo         단일 도형  또는  children: [도형, ...] (여러 도형을 한 부품으로)
//   pos, rot    완성됐을 때 위치(m 단위 비슷하게)와 회전(도)
//   frame       같은 기준 좌표계를 쓰는 부품 묶음 (예: 의자 전체를 돌려 놓기)
//   stack       같은 이름끼리 키트 판 위에 한 무더기로 쌓아 둠 (큰 판재)
//   gap         앞 부품이 출발한 뒤 몇 초 뒤에 출발할지 (기본 0.25)
//
// 도형: { box:[x,y,z] } { cyl:[위반지름, 아래반지름, 높이] } { cone:[반지름, 높이] }
//       { sphere: r } { torus:[반지름, 굵기] } { oct: r }   + pos, rot, mat
//
// 방 안쪽: x -1.5 ~ 1.5, z -1.1 ~ 1.1, 바닥 윗면 y = F

const F = 0.08;

// 결정적인 난수
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const r = rng(2026);

const g = (shape, pos = [0, 0, 0], mat = 'white', rot) => ({ ...shape, pos, mat, rot });

// ── 책 한 줄 ───────────────────────────────────────────────
function bookRow(x0, x1, y, depth, colors) {
  const out = [];
  let x = x0;
  while (x < x1) {
    const t = 0.03 + r() * 0.03;
    const h = 0.2 + r() * 0.12;
    if (x + t > x1) break;
    const lean = x + t > x1 - 0.06 ? -8 : 0;
    out.push(g({ rbox: [t, h, depth, 0.005] }, [x + t / 2, y + h / 2, 0], colors[Math.floor(r() * colors.length)], [0, 0, lean]));
    x += t + 0.004;
  }
  return out;
}

// ── 트리 실루엣 (전구, 장식 위치 계산용) ─────────────────────
const CONES = [
  { r: 0.5, h: 0.62, y: 0.62 },
  { r: 0.39, h: 0.52, y: 0.96 },
  { r: 0.27, h: 0.44, y: 1.27 },
];
function treeRadius(y) {
  let best = 0;
  for (const c of CONES) {
    const b = c.y - c.h / 2, t = c.y + c.h / 2;
    if (y >= b && y <= t) best = Math.max(best, c.r * (1 - (y - b) / c.h));
  }
  return best;
}

function ornaments() {
  const mats = ['red', 'gold', 'cream', 'red', 'gold'];
  const out = [];
  CONES.forEach((c, ci) => {
    const n = [9, 7, 5][ci];
    for (let i = 0; i < n; i++) {
      const y = c.y - c.h / 2 + c.h * (0.12 + 0.35 * r());
      const a = (i / n) * Math.PI * 2 + r() * 0.5 + ci;
      const rad = treeRadius(y) + 0.02;
      const s = 0.028 + r() * 0.012;
      out.push(g({ sphere: s }, [Math.cos(a) * rad, y - s * 0.4, Math.sin(a) * rad], mats[(i + ci) % mats.length]));
    }
  });
  return out;
}

function treeLights() {
  const cols = ['bulbWarm', 'bulbRed', 'bulbWarm', 'bulbGreen', 'bulbGold'];
  const out = [];
  const n = 64;
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1);
    const y = 0.36 + s * 1.04;
    const a = s * Math.PI * 2 * 5.5;
    const rad = treeRadius(y) + 0.012;
    out.push(g({ sphere: 0.017 }, [Math.cos(a) * rad, y, Math.sin(a) * rad], `${cols[i % cols.length]}${i % 3}`));
  }
  return out;
}

// ── 벽에 늘어진 전구 줄 ──────────────────────────────────────
function wallLights() {
  const cols = ['bulbWarm', 'bulbRed', 'bulbGold', 'bulbGreen'];
  const out = [];
  const n = 30, x0 = -1.42, x1 = 1.42, scallops = 3;
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1);
    const x = x0 + (x1 - x0) * s;
    const sag = Math.sin(s * Math.PI * scallops) ** 2 * 0.12;
    out.push(g({ sphere: 0.022 }, [x, -sag, 0], `${cols[i % cols.length]}${(i * 2) % 3}`));
    // 전선
    if (i < n - 1) {
      const s2 = (i + 1) / (n - 1);
      const x2 = x0 + (x1 - x0) * s2;
      const sag2 = Math.sin(s2 * Math.PI * scallops) ** 2 * 0.12;
      const len = Math.hypot(x2 - x, sag2 - sag);
      const ang = Math.atan2(-(sag2 - sag), x2 - x) * 180 / Math.PI;
      out.push(g({ box: [len, 0.006, 0.006] }, [(x + x2) / 2, -(sag + sag2) / 2 + 0.02, 0], 'wire', [0, 0, ang]));
    }
  }
  return out;
}

// ── 선물 상자 ───────────────────────────────────────────────
function gift([x, y, z], body, ribbon) {
  const [w, h, d] = [x, y, z];
  return [
    g({ rbox: [w, h, d, 0.014] }, [0, h / 2, 0], body),
    g({ rbox: [w + 0.006, h + 0.006, 0.03, 0.006] }, [0, h / 2, 0], ribbon),
    g({ rbox: [0.03, h + 0.006, d + 0.006, 0.006] }, [0, h / 2, 0], ribbon),
    g({ torus: [0.026, 0.009] }, [-0.024, h + 0.024, 0], ribbon, [0, 20, 35]),
    g({ torus: [0.026, 0.009] }, [0.024, h + 0.024, 0], ribbon, [0, -20, -35]),
    g({ sphere: 0.014 }, [0, h + 0.01, 0], ribbon),
  ];
}

const garland = () => {
  const out = [];
  for (let i = 0; i < 22; i++) {
    const x = -0.34 + (0.68 * i) / 21;
    out.push(g({ sphere: 0.03 + r() * 0.01 }, [x, 0.02 * Math.sin(i), (r() - 0.5) * 0.04], r() > 0.5 ? 'leaf' : 'leafDark'));
    if (i % 4 === 2) out.push(g({ sphere: 0.016 }, [x, 0.03, 0.03], 'berry'));
  }
  return out;
};

const BOOKS = ['book0', 'book1', 'book2', 'book3', 'book4'];

export const christmasRoom = {
  code: 'KIT-01',
  name: '크리스마스 작은 방',
  frames: {
    shelf: { pos: [-1.05, F, -0.94] },
    tree: { pos: [1.08, F, -0.6] },
    chair: { pos: [-0.12, F, 0.28], rotY: 48 },
  },
  // 완성 순간 켜지는 빛 (방 좌표)
  glow: {
    tree: [1.08, F + 0.9, -0.35],
    room: [0, F + 1.9, 0.2],
  },
  // 직접 조립할 때 먼저 끼워져 있어야 하는 부품 (적지 않으면 바닥만 있으면 됨)
  needs: {
    'wall-back': ['floor'], 'wall-left': ['floor'],
    night: ['wall-left'], window: ['wall-left'], 'wainscot-left': ['wall-left'],
    'wainscot-back': ['wall-back'], frame: ['wall-back'], wreath: ['wall-back'], 'wall-lights': ['wall-back'],
    cushion: ['bench'], 'pillow-red': ['cushion'], 'pillow-check': ['cushion'],
    'shelf-boards': ['shelf-frame'], 'shelf-drawer': ['shelf-frame'], garland: ['shelf-frame'],
    'books-1': ['shelf-boards'], 'books-2': ['shelf-boards'], 'snow-globe': ['shelf-boards'],
    'chair-legs': ['rug'], 'chair-base': ['chair-legs'], 'chair-arms': ['chair-base'], 'chair-seat': ['chair-base'],
    'chair-pillow': ['chair-seat'], blanket: ['chair-arms'],
    'side-table': ['rug'], mug: ['side-table'],
    'tree-trunk': ['tree-crate'], 'tree-1': ['tree-trunk'], 'tree-2': ['tree-1'], 'tree-3': ['tree-2'],
    'tree-ornaments': ['tree-3'], 'tree-lights': ['tree-3'], 'tree-star': ['tree-3'],
    'gift-1': ['tree-crate'], 'gift-2': ['tree-crate'], 'gift-3': ['tree-crate'],
  },
  snow: { x: [-1.62, -1.565], y: [F + 0.62, F + 1.85], z: [-0.55, 0.55] },
  parts: [
    // 큰 판재: 키트 판 한쪽에 쌓여 있다가 제일 먼저 자리 잡음
    { id: 'floor', label: '바닥', stack: 'boards', gap: 0, geo: g({ box: [3.12, 0.08, 2.26] }, [0, 0, 0], 'floor'), pos: [0, 0.04, 0] },
    { id: 'wall-back', label: '뒷벽', stack: 'boards', gap: 0.55, geo: g({ box: [3.12, 2.2, 0.06] }, [0, 0, 0], 'wall'), pos: [0, F + 1.1, -1.13] },
    {
      id: 'wall-left', label: '왼쪽 벽(창)', stack: 'boards', gap: 0.55, pos: [-1.53, F + 1.1, 0],
      children: [
        g({ box: [0.06, 0.6, 2.26] }, [0, -0.8, 0], 'wall'),
        g({ box: [0.06, 0.35, 2.26] }, [0, 0.925, 0], 'wall'),
        g({ box: [0.06, 1.25, 0.58] }, [0, 0.125, 0.84], 'wall'),
        g({ box: [0.06, 1.25, 0.58] }, [0, 0.125, -0.84], 'wall'),
      ],
    },
    { id: 'night', label: '창밖 밤하늘', gap: 0.45, geo: g({ box: [0.01, 1.4, 1.26] }, [0, 0, 0], 'night'), pos: [-1.63, F + 1.225, 0] },
    {
      id: 'wainscot-back', label: '뒷벽 징두리 판', gap: 0.4, pos: [0, F, -1.09],
      children: [
        g({ box: [3.0, 0.7, 0.02] }, [0, 0.35, 0], 'wainscot'),
        g({ box: [3.0, 0.035, 0.035] }, [0, 0.715, 0.005], 'trim'),
      ],
    },
    {
      id: 'wainscot-left', label: '옆벽 징두리 판', gap: 0.3, pos: [-1.49, F, 0],
      children: [
        g({ box: [0.02, 0.56, 2.18] }, [0, 0.28, 0], 'wainscot'),
        g({ box: [0.035, 0.035, 2.18] }, [0.005, 0.575, 0], 'trim'),
      ],
    },
    {
      id: 'window', label: '창틀', gap: 0.35, pos: [-1.485, F + 1.225, 0],
      children: [
        g({ box: [0.06, 0.06, 1.2] }, [0, 0.65, 0], 'trim'),
        g({ box: [0.09, 0.06, 1.24] }, [0.015, -0.65, 0], 'trim'),
        g({ box: [0.06, 1.3, 0.06] }, [0, 0, 0.6], 'trim'),
        g({ box: [0.06, 1.3, 0.06] }, [0, 0, -0.6], 'trim'),
        g({ box: [0.04, 1.25, 0.035] }, [-0.01, 0, 0], 'trim'),
        g({ box: [0.04, 0.035, 1.14] }, [-0.01, 0.18, 0], 'trim'),
        g({ box: [0.006, 1.25, 1.14] }, [-0.03, 0, 0], 'glass'),
      ],
    },

    // 창가 벤치
    {
      id: 'bench', label: '창가 벤치', gap: 0.35, pos: [-1.225, F, 0],
      children: [
        g({ rbox: [0.55, 0.42, 1.5, 0.02] }, [0, 0.21, 0], 'white'),
        g({ rbox: [0.014, 0.27, 0.66, 0.006] }, [0.278, 0.2, -0.36], 'whiteWarm'),
        g({ rbox: [0.014, 0.27, 0.66, 0.006] }, [0.278, 0.2, 0.36], 'whiteWarm'),
        g({ sphere: 0.018 }, [0.29, 0.29, -0.36], 'gold'),
        g({ sphere: 0.018 }, [0.29, 0.29, 0.36], 'gold'),
      ],
    },
    { id: 'cushion', label: '방석', gap: 0.25, geo: g({ rbox: [0.5, 0.1, 1.44, 0.045] }, [0, 0, 0], 'cream'), pos: [-1.235, F + 0.465, 0] },
    { id: 'pillow-red', label: '빨간 쿠션', gap: 0.2, geo: g({ rbox: [0.14, 0.34, 0.34, 0.065] }, [0, 0, 0], 'velvet'), pos: [-1.405, F + 0.68, -0.5], rot: [0, 6, -14] },
    { id: 'pillow-check', label: '체크 쿠션', gap: 0.2, geo: g({ rbox: [0.13, 0.3, 0.3, 0.06] }, [0, 0, 0], 'check'), pos: [-1.41, F + 0.66, 0.42], rot: [0, -10, -12] },

    // 책장
    {
      id: 'shelf-frame', label: '책장 틀', frame: 'shelf', gap: 0.4,
      children: [
        g({ box: [0.04, 1.8, 0.3] }, [-0.33, 0.9, 0], 'oak'),
        g({ box: [0.04, 1.8, 0.3] }, [0.33, 0.9, 0], 'oak'),
        g({ box: [0.7, 0.03, 0.3] }, [0, 1.785, 0], 'oak'),
        g({ box: [0.62, 0.03, 0.3] }, [0, 0.05, 0], 'oak'),
      ],
    },
    {
      id: 'shelf-boards', label: '책장 선반', frame: 'shelf', gap: 0.3,
      children: [0.48, 0.9, 1.32].map((y) => g({ rbox: [0.62, 0.026, 0.28, 0.008] }, [0, y, 0], 'oak')),
    },
    {
      id: 'shelf-drawer', label: '서랍', frame: 'shelf', gap: 0.25,
      children: [
        g({ box: [0.62, 0.38, 0.02] }, [0, 0.25, 0.14], 'white'),
        g({ capsule: [0.01, 0.07] }, [0, 0.3, 0.16], 'gold', [0, 0, 90]),
      ],
    },
    { id: 'books-1', label: '책 한 줄', frame: 'shelf', gap: 0.22, pos: [0, 0, -0.02], children: bookRow(-0.3, 0.12, 0.9125, 0.2, BOOKS) },
    { id: 'books-2', label: '책 한 줄', frame: 'shelf', gap: 0.18, pos: [0, 0, -0.02], children: bookRow(0.02, 0.3, 0.4925, 0.2, BOOKS) },
    {
      id: 'snow-globe', label: '스노우볼', frame: 'shelf', gap: 0.18, pos: [-0.12, 1.3325, 0],
      children: [
        g({ cyl: [0.06, 0.07, 0.05] }, [0, 0.025, 0], 'oakDark'),
        g({ sphere: 0.075 }, [0, 0.12, 0], 'glass'),
        g({ cone: [0.035, 0.08] }, [0, 0.1, 0], 'leaf'),
      ],
    },
    { id: 'garland', label: '가랜드', frame: 'shelf', gap: 0.2, pos: [0, 1.83, 0.08], children: garland() },

    // 벽 장식
    {
      id: 'frame', label: '액자', gap: 0.25, pos: [0.3, F + 1.42, -1.085],
      children: [
        g({ box: [0.4, 0.5, 0.03] }, [0, 0, 0], 'oak'),
        g({ box: [0.33, 0.43, 0.004] }, [0, 0, 0.016], 'print'),
      ],
    },
    {
      id: 'wreath', label: '리스', gap: 0.25, pos: [-0.28, F + 1.45, -1.06],
      children: [
        g({ torus: [0.17, 0.055] }, [0, 0, 0], 'leaf'),
        g({ torus: [0.17, 0.035] }, [0, 0, 0.02], 'leafDark', [0, 0, 20]),
        g({ box: [0.09, 0.05, 0.02] }, [-0.04, -0.17, 0.06], 'velvet', [0, 0, 25]),
        g({ box: [0.09, 0.05, 0.02] }, [0.04, -0.17, 0.06], 'velvet', [0, 0, -25]),
        g({ box: [0.025, 0.1, 0.02] }, [-0.02, -0.23, 0.055], 'velvet', [0, 0, -15]),
        g({ box: [0.025, 0.1, 0.02] }, [0.02, -0.23, 0.055], 'velvet', [0, 0, 15]),
        ...[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2 + 0.6;
          return g({ sphere: 0.018 }, [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.05], 'berry');
        }),
      ],
    },
    { id: 'wall-lights', label: '전구 줄', gap: 0.3, pos: [0, F + 2.08, -1.07], children: wallLights() },

    // 러그와 의자
    { id: 'rug', label: '러그', gap: 0.3, geo: g({ box: [1.5, 0.012, 1.05] }, [0, 0, 0], 'rug'), pos: [0.12, F + 0.006, 0.32] },
    {
      id: 'chair-legs', label: '의자 다리', frame: 'chair', gap: 0.3,
      children: [-1, 1].flatMap((sx) => [-1, 1].map((sz) =>
        g({ cyl: [0.022, 0.013, 0.2] }, [sx * 0.24, 0.1, sz * 0.2], 'oakDark', [sz * 9, 0, -sx * 9]))),
    },
    {
      id: 'chair-base', label: '의자 몸통', frame: 'chair', gap: 0.22,
      children: [
        g({ rbox: [0.64, 0.14, 0.56, 0.05] }, [0, 0.25, 0], 'velvet'),
        g({ rbox: [0.66, 0.5, 0.17, 0.08] }, [0, 0.52, -0.21], 'velvet', [-6, 0, 0]),
        g({ capsule: [0.085, 0.5] }, [0, 0.78, -0.24], 'velvet', [0, 0, 90]),
      ],
    },
    {
      id: 'chair-arms', label: '의자 팔걸이', frame: 'chair', gap: 0.22,
      children: [-1, 1].flatMap((sx) => [
        g({ rbox: [0.12, 0.22, 0.52, 0.05] }, [sx * 0.31, 0.4, 0.02], 'velvet'),
        g({ capsule: [0.075, 0.42] }, [sx * 0.33, 0.52, 0.03], 'velvet', [90, 0, 0]),
      ]),
    },
    { id: 'chair-seat', label: '의자 방석', frame: 'chair', gap: 0.22, geo: g({ rbox: [0.5, 0.12, 0.46, 0.055] }, [0, 0.36, 0.04], 'velvetLight') },
    { id: 'chair-pillow', label: '작은 쿠션', frame: 'chair', gap: 0.2, geo: g({ rbox: [0.3, 0.26, 0.11, 0.05] }, [0, 0.56, -0.045], 'cream'), rot: [-14, 0, 0] },
    {
      id: 'blanket', label: '담요', frame: 'chair', gap: 0.2,
      children: [
        g({ rbox: [0.2, 0.016, 0.42, 0.006] }, [0.33, 0.605, 0.03], 'check'),
        g({ rbox: [0.016, 0.24, 0.42, 0.006] }, [0.43, 0.49, 0.03], 'check', [0, 0, -8]),
      ],
    },

    // 사이드 테이블 + 머그
    {
      id: 'side-table', label: '사이드 테이블', gap: 0.28, pos: [0.62, F, 0.72],
      children: [
        g({ lathe: [[0, 0], [0.13, 0], [0.135, 0.008], [0.12, 0.022], [0.03, 0.03], [0, 0.03]] }, [0, 0, 0], 'oakDark'),
        g({ lathe: [[0.022, 0], [0.03, 0.06], [0.02, 0.14], [0.016, 0.3], [0.024, 0.38], [0.03, 0.42]] }, [0, 0.02, 0], 'oakDark'),
        g({ lathe: [[0, 0], [0.17, 0], [0.19, 0.012], [0.192, 0.022], [0.18, 0.03], [0, 0.03]] }, [0, 0.44, 0], 'oak'),
      ],
    },
    {
      id: 'mug', label: '코코아', gap: 0.2, pos: [0.6, F + 0.47, 0.7],
      children: [
        g({ lathe: [[0, 0], [0.032, 0], [0.036, 0.006], [0.04, 0.05], [0.042, 0.09], [0.038, 0.09], [0.035, 0.012], [0, 0.012]] }, [0, 0, 0], 'velvet'),
        g({ cyl: [0.036, 0.036, 0.004] }, [0, 0.078, 0], 'cocoa'),
        g({ sphere: 0.012 }, [0.012, 0.085, 0.006], 'cream'),
        g({ sphere: 0.01 }, [-0.008, 0.085, -0.01], 'cream'),
        g({ torus: [0.022, 0.007] }, [0.046, 0.048, 0], 'velvet'),
      ],
    },

    // 트리
    { id: 'tree-crate', label: '트리 화분', frame: 'tree', gap: 0.35, geo: g({ lathe: [[0, 0], [0.13, 0], [0.15, 0.02], [0.18, 0.2], [0.195, 0.21], [0.2, 0.24], [0.17, 0.24], [0.16, 0.22], [0, 0.22]] }, [0, 0, 0], 'oak') },
    { id: 'tree-trunk', label: '트리 기둥', frame: 'tree', gap: 0.22, geo: g({ cyl: [0.045, 0.05, 0.22] }, [0, 0.33, 0], 'oakDark') },
    ...CONES.map((c, i) => ({
      id: `tree-${i + 1}`, label: `트리 ${i + 1}단`, frame: 'tree', gap: 0.25,
      geo: g({ cone: [c.r, c.h] }, [0, c.y, 0], i === 1 ? 'leafDark' : 'leaf'),
    })),
    { id: 'tree-ornaments', label: '오너먼트', frame: 'tree', gap: 0.25, children: ornaments() },
    { id: 'tree-lights', label: '트리 전구', frame: 'tree', gap: 0.25, children: treeLights() },
    { id: 'tree-star', label: '별', frame: 'tree', gap: 0.3, geo: g({ oct: 0.085 }, [0, 1.56, 0], 'star'), rot: [0, 45, 0] },

    // 선물
    { id: 'gift-1', label: '선물 상자', gap: 0.22, pos: [0.72, F, -0.3], rot: [0, -12, 0], children: gift([0.26, 0.2, 0.22], 'velvet', 'gold') },
    { id: 'gift-2', label: '선물 상자', gap: 0.2, pos: [1.02, F, -0.12], rot: [0, 18, 0], children: gift([0.19, 0.26, 0.19], 'leaf', 'velvet') },
    { id: 'gift-3', label: '선물 상자', gap: 0.2, pos: [1.36, F, -0.2], rot: [0, 30, 0], children: gift([0.3, 0.13, 0.24], 'cream', 'velvet') },
  ],
};
