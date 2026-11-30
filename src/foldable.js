import * as THREE from 'three';

// 각 변의 바깥 방향(o)과 접는 선 방향(a), 그리고 "안쪽(+y)으로 접히는" 회전 축/부호
const EDGES = {
  E: { o: [1, 0], a: [0, 1], axis: 'z', sign: 1 },
  W: { o: [-1, 0], a: [0, 1], axis: 'z', sign: -1 },
  N: { o: [0, -1], a: [1, 0], axis: 'x', sign: 1 },
  S: { o: [0, 1], a: [1, 0], axis: 'x', sign: -1 },
};

const DEG = Math.PI / 180;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeInOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/**
 * 전개도 데이터 → three.js 객체 트리
 *
 * 패널마다 두 개의 Group을 둡니다.
 *   pivot : 부모 패널의 변(접는 선) 위에 놓인 회전축. 이걸 돌리면 접힙니다.
 *   frame : pivot 안에서 패널 중심으로 옮겨 둔 좌표계. 자식 패널의 pivot은 여기에 붙습니다.
 * 그래서 부모가 접히면 자식도 함께 따라 움직이고(연쇄), 자식은 자기 각도만 신경 쓰면 됩니다.
 */
export class FoldableNet {
  constructor(net, { inside, outside, edge, crease, outline }) {
    this.net = net;
    this.t = net.thickness ?? 0.01;
    this.group = new THREE.Group();
    this.nodes = new Map();
    this.mats = { inside, outside, edge, crease, outline };
    this.duration = 0;

    for (const p of net.panels) {
      this.duration = Math.max(this.duration, (p.start ?? 0) + (p.duration ?? 0));
      this.#addPanel(p);
    }
    this.setTime(0);
  }

  #addPanel(p) {
    const t = this.t;
    const parent = p.parent ? this.nodes.get(p.parent) : null;
    if (p.parent && !parent) throw new Error(`패널 "${p.id}"의 부모 "${p.parent}"가 먼저 정의되어야 합니다.`);

    const pivot = new THREE.Group();
    const frame = new THREE.Group();
    pivot.add(frame);
    pivot.name = `pivot:${p.id}`;

    let e, w, h, halfX, halfZ;
    if (!parent) {
      // 루트(바닥) 패널: 매트 위에 눕힘
      e = { o: [0, 1], a: [1, 0] };
      w = p.w ?? 1;
      h = p.h ?? 1;
      halfX = w / 2;
      halfZ = h / 2;
      pivot.position.y = t / 2 + 0.002;
      this.group.add(pivot);
    } else {
      e = EDGES[p.edge];
      if (!e) throw new Error(`패널 "${p.id}": edge는 N/S/E/W 중 하나여야 합니다.`);
      // 기본 폭 = 부모의 그 변 길이
      const parentEdgeLen = 2 * (e.a[0] ? parent.halfX : parent.halfZ);
      w = p.w ?? (p.shape === 'tab' ? parentEdgeLen * 0.96 : parentEdgeLen);
      h = p.h ?? 1;
      halfX = e.o[0] ? h / 2 : w / 2;
      halfZ = e.o[0] ? w / 2 : h / 2;

      const off = p.offset ?? 0;
      pivot.position.set(
        e.o[0] * parent.halfX + e.a[0] * off,
        0,
        e.o[1] * parent.halfZ + e.a[1] * off,
      );
      frame.position.set(e.o[0] * (h / 2), 0, e.o[1] * (h / 2));
      parent.frame.add(pivot);
      this.#addCrease(parent.frame, pivot.position, e, w);
    }

    // (접는선 방향 al, 바깥 방향 ou) → frame 좌표 (x, z)
    const map = (al, ou) => [e.a[0] * al + e.o[0] * ou, e.a[1] * al + e.o[1] * ou];
    const hw = w / 2, hh = h / 2;
    let outline;
    if (p.shape === 'tab') {
      const tp = Math.min(p.taper ?? 0.12, hw * 0.9);
      outline = [map(-hw, -hh), map(hw, -hh), map(hw - tp, hh), map(-hw + tp, hh)];
    } else {
      outline = [map(-hw, -hh), map(hw, -hh), map(hw, hh), map(-hw, hh)];
    }
    this.#buildMesh(frame, outline);

    this.nodes.set(p.id, { p, pivot, frame, halfX, halfZ, axis: e.axis, sign: e.sign });
  }

  #buildMesh(frame, pts) {
    const t = this.t;
    const { inside, outside, edge, outline } = this.mats;

    // 바깥 면(-y): 완성된 상자의 겉
    const sOut = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
    const gOut = new THREE.ShapeGeometry(sOut);
    gOut.rotateX(Math.PI / 2);
    gOut.translate(0, -t / 2, 0);

    // 안쪽 면(+y): 펼쳐 놓았을 때 보이는 면
    const sIn = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const gIn = new THREE.ShapeGeometry(sIn);
    gIn.rotateX(-Math.PI / 2);
    gIn.translate(0, t / 2, 0);

    // 종이 두께(옆면)
    const gSide = new THREE.ExtrudeGeometry(sOut, { depth: t, bevelEnabled: false });
    gSide.rotateX(Math.PI / 2);
    gSide.translate(0, t / 2, 0);

    const hidden = new THREE.MeshBasicMaterial({ visible: false });
    for (const [geo, mat] of [[gOut, outside], [gIn, inside], [gSide, [hidden, edge]]]) {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      m.receiveShadow = true;
      frame.add(m);
    }

    // 재단선 윤곽
    for (const y of [t / 2 + 0.0006, -t / 2 - 0.0006]) {
      const g = new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x, y, z)));
      frame.add(new THREE.LineLoop(g, outline));
    }
  }

  // 부모 안쪽 면 위에 점선(접는 선) 표시
  #addCrease(parentFrame, at, e, len) {
    const y = this.t / 2 + 0.0008;
    const inset = 0.03;
    const a = new THREE.Vector3(at.x - e.a[0] * (len / 2 - inset), y, at.z - e.a[1] * (len / 2 - inset));
    const b = new THREE.Vector3(at.x + e.a[0] * (len / 2 - inset), y, at.z + e.a[1] * (len / 2 - inset));
    // 변에서 살짝 안쪽으로 당겨서 두께 면과 겹치지 않게
    const pull = 0.004;
    a.x -= e.o[0] * pull; b.x -= e.o[0] * pull;
    a.z -= e.o[1] * pull; b.z -= e.o[1] * pull;
    const g = new THREE.BufferGeometry().setFromPoints([a, b]);
    const line = new THREE.Line(g, this.mats.crease);
    line.computeLineDistances();
    parentFrame.add(line);
  }

  /** 타임라인 시각 t(초)에 맞춰 모든 패널 각도를 설정 */
  setTime(time) {
    this.time = time;
    for (const n of this.nodes.values()) {
      if (!n.p.parent) continue;
      const k = easeInOutCubic(clamp01((time - (n.p.start ?? 0)) / (n.p.duration || 1e-6)));
      n.pivot.rotation[n.axis] = n.sign * (n.p.angle ?? 90) * DEG * k;
    }
  }
}
