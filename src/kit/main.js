import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { KITS } from '../kits.js';
import { loadKit, clamp01 } from './assembly.js';
import { makePost } from './post.js';
import { rng } from './ply.js';
import { buildUI } from './ui.js';
import christmas from './christmas.js';
import greenhouse from './greenhouse.js';
import house from './house.js';

// <body data-kit="..."> 로 어떤 키트를 띄울지 고릅니다
const THEMES = { christmas, greenhouse, house };
const info = KITS.find((k) => k.id === document.body.dataset.kit) ?? KITS[0];
const theme = THEMES[info.id];
const ui = buildUI(info, KITS);
const lerp = THREE.MathUtils.lerp, smooth = (g) => g * g * (3 - 2 * g);
const small = Math.min(window.innerWidth, window.innerHeight) < 600;

// ── 렌더러 / 씬 / 조명 ───────────────────────────────────────
const stage = ui.stage;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
stage.appendChild(renderer.domElement);
const canvas = renderer.domElement;

const DAY = new THREE.Color(theme.bg[0]), NIGHT = new THREE.Color(theme.bg[1]);
const scene = new THREE.Scene();
scene.background = DAY.clone();
scene.fog = new THREE.Fog(DAY.clone(), 13, 26);
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 1.2;
controls.maxDistance = 22;
controls.maxPolarAngle = Math.PI * 0.49;
controls.autoRotateSpeed = 0.6;

const hemi = new THREE.HemisphereLight('#fffaf0', '#c9a27a', 1.75);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1dc', 2.5);
sun.position.set(4.2, 7.2, 5);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(small ? 1536 : 2048);
sun.shadow.camera.near = 1; sun.shadow.camera.far = 20;
sun.shadow.radius = 4;
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.012;
scene.add(sun, sun.target);
const SUN_DAY = sun.color.clone(), SUN_END = new THREE.Color(theme.finale.sunColor);
const lamps = theme.lights.map((l) => {
  const p = new THREE.PointLight(l.color, 0, l.distance ?? 3.5, l.decay ?? 1.6);
  p.position.fromArray(l.pos); p.userData = l; scene.add(p);
  return p;
});

// ── 작업대 ──────────────────────────────────────────────────
function deskTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d'), r = rng(3), rows = 5, rh = 1024 / rows, [h, s, l] = theme.desk;
  for (let i = 0; i < rows; i++) {
    g.fillStyle = `hsl(${h + r() * 4}, ${s + r() * 5}%, ${l + r() * 4}%)`; g.fillRect(0, i * rh, 1024, rh);
    for (let k = 0; k < 60; k++) {
      const y = i * rh + r() * rh, w = Math.round(1 + r() * 3) / 163; // 이음매 없이 반복되게
      g.strokeStyle = `hsla(${h - 6}, ${s}%, ${l - 26}%, ${0.04 + r() * 0.08})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin(x * w + k) * 3 * Math.sin((x / 1024) * Math.PI));
      g.stroke();
    }
    g.fillStyle = `hsla(${h - 8}, ${s}%, ${l - 34}%, 0.45)`; g.fillRect(0, i * rh, 1024, 2.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const desk = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: deskTexture(), roughness: 0.85 }));
desk.rotation.x = -Math.PI / 2; desk.position.y = -0.001; desk.receiveShadow = true;
scene.add(desk);

const { composer, bloom } = makePost(renderer, scene, camera);

// ── 키트 불러오기 ───────────────────────────────────────────
const kit = await loadKit(info.id, { small, onProgress: (p) => ui.loading(p) }).catch((e) => { ui.failed(); throw e; });
scene.add(kit.group);
kit.group.updateMatrixWorld(true);

const state = { mode: 'manual', time: 0, playing: false, finishedAt: null, sheet: 0 };
let elapsed = 0, dirty = 3; // dirty: 그림자를 다시 그릴 프레임 수
const touchShadow = (n = 2) => { dirty = Math.max(dirty, n); };

// ── 판 자리: 넓은 화면은 방 오른쪽, 세로 화면은 방 앞 ────────
const VIEW = { work: [[0.2, 1.25, 1], [0.12, 0.92, 1]], done: [[0.55, 0.62, 1], [0.55, 0.52, 1]], room: [[-1.62, 0, -1.22], [1.62, 1, 1.22]], ...theme.view }; // [세로 화면, 가로 화면]
const ROOM = new THREE.Box3(...VIEW.room.map((v) => new THREE.Vector3(...v))).union(kit.box);
const portrait = () => stage.clientWidth / stage.clientHeight < 0.95;
function trayPos(s) {
  return portrait() ? new THREE.Vector3(0, 0.02, ROOM.max.z + 0.24 + s.d / 2) : new THREE.Vector3(ROOM.max.x + 0.3 + s.w / 2, 0.02, Math.max(-1.2 + s.d / 2, 0.1));
}
const awayPos = (s) => trayPos(s).add(portrait() ? new THREE.Vector3(5.5, 0, 0) : new THREE.Vector3(0, 0, 5.5));
const trayBox = (w, d) => (portrait()
  ? new THREE.Box3(new THREE.Vector3(-w / 2, 0, ROOM.max.z + 0.24), new THREE.Vector3(w / 2, 0.1, ROOM.max.z + 0.24 + d))
  : new THREE.Box3(new THREE.Vector3(ROOM.max.x + 0.3, 0, -1.2), new THREE.Vector3(ROOM.max.x + 0.3 + w, 0.1, Math.max(-1.2 + d, 0.1 + d / 2))));
const bigTray = () => trayBox(Math.max(...kit.sheets.map((s) => s.w)), Math.max(...kit.sheets.map((s) => s.d)));

function moveSheets(dt, snap) {
  kit.sheets.forEach((s) => {
    const on = s.i === state.sheet && state.finishedAt == null && !(state.mode === 'auto' && state.time >= kit.lastEnd);
    const want = on ? 1 : 0;
    if (s.show !== want) { s.show = snap ? want : clamp01(s.show + Math.sign(want - s.show) * dt * 2.6); touchShadow(); }
    s.mesh.visible = s.show > 0.001;
    if (s.mesh.visible) {
      const e = 1 - Math.pow(1 - s.show, 3);
      s.pos.lerpVectors(awayPos(s), trayPos(s), e);
      s.mesh.position.copy(s.pos); s.mesh.quaternion.copy(s.quat);
    } else s.pos.copy(awayPos(s));
  });
}
function showSheet(i) {
  state.sheet = (i + kit.sheets.length) % kit.sheets.length;
  touchShadow(); syncUI();
}
/** 이 판을 다 썼으면 부품이 남은 다음 판으로 */
function nextSheet() {
  if (kit.left(kit.sheets[state.sheet]).length) return;
  for (let k = 1; k <= kit.sheets.length; k++) {
    const i = (state.sheet + k) % kit.sheets.length;
    if (kit.left(kit.sheets[i]).length) { showSheet(i); return; }
  }
}

// ── 카메라: 화면에 꼭 맞게 ──────────────────────────────────
const autoCam = { on: true };
controls.addEventListener('start', () => { autoCam.on = false; ui.recenter(true); });
const corners = (b) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
function fit(boxes, dir) {
  const pts = boxes.flatMap(corners), w = stage.clientWidth, h = stage.clientHeight;
  const { top, bottom, side } = ui.insets();
  const f = dir.clone().normalize(), right = new THREE.Vector3(0, 1, 0).cross(f).normalize(), up = f.clone().cross(right);
  const target = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length), ty = Math.tan((camera.fov * Math.PI) / 360), tx = ty * camera.aspect;
  // 쓸 수 있는 네모 (정규 좌표)
  const x0 = -1 + (2 * side) / w, x1 = 1 - (2 * side) / w, y1 = 1 - (2 * top) / h, y0 = -1 + (2 * bottom) / h;
  let dist = 8;
  const v = new THREE.Vector3();
  for (let it = 0; it < 14; it++) {
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const p of pts) { v.copy(p).sub(target); const z = dist - v.dot(f), x = v.dot(right) / (z * tx), y = v.dot(up) / (z * ty); a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
    const k = Math.max((a1 - a0) / (x1 - x0), (b1 - b0) / (y1 - y0));
    target.addScaledVector(right, ((a0 + a1) / 2 - (x0 + x1) / 2) * dist * tx).addScaledVector(up, ((b0 + b1) / 2 - (y0 + y1) / 2) * dist * ty);
    dist *= lerp(1, k, 0.85);
  }
  return { target, pos: target.clone().addScaledVector(f, dist) };
}
let poseWork, poseDone, workKey = '';
/** 지금 높이까지 지은 집과 지금 판이 화면에 차게. 아직 없는 위층 자리는 비워 두지 않음 */
function fitWork(force) {
  const s = kit.sheets[state.sheet], top = Math.max(0.9, ...kit.parts.filter((p) => p.placed || p.sheet === s || (state.mode === 'auto' && state.time > p.start)).map((p) => p.box.max.y)), key = `${s.i} ${top.toFixed(1)}`;
  if (!force && (key === workKey || held)) return;
  workKey = key;
  const room = ROOM.clone(); room.max.y = Math.min(ROOM.max.y, top + 0.15);
  poseWork = fit([room, trayBox(s.w, s.d)], new THREE.Vector3(...VIEW.work[portrait() ? 0 : 1]));
}
function computePoses() {
  const i = portrait() ? 0 : 1;
  fitWork(true);
  poseDone = fit([kit.box], new THREE.Vector3(...VIEW.done[i]));
}
const cP = new THREE.Vector3(), cT = new THREE.Vector3();
function placeCamera(snap, dt = 1 / 60) {
  const b = camBlend();
  cT.lerpVectors(poseWork.target, poseDone.target, b); cP.lerpVectors(poseWork.pos, poseDone.pos, b);
  if (snap) { controls.target.copy(cT); camera.position.copy(cP); return; }
  const f = 1 - Math.exp(-dt * 3.2);
  controls.target.lerp(cT, f); camera.position.lerp(cP, f);
}
const glowAmount = () => (state.mode === 'auto' ? clamp01((state.time - kit.lastEnd) / kit.finale) : state.finishedAt == null ? 0 : clamp01((elapsed - state.finishedAt) / kit.finale));
function camBlend() {
  if (state.mode === 'manual') return smooth(glowAmount());
  return smooth(clamp01((state.time - kit.lastEnd * 0.92) / (kit.duration - kit.lastEnd * 0.92)));
}

// ── 화면 글과 버튼 ──────────────────────────────────────────
let msgUntil = 0;
const say = (t, warn = false, hold = 0) => { ui.say(t, warn); msgUntil = hold ? elapsed + hold : 0; };
const idle = () => {
  const s = kit.sheets[state.sheet], can = kit.partsOn(s).filter((p) => kit.isReady(p));
  if (kit.placedCount === 0) return theme.text.first;
  if (can.length) return `다음 부품 · ${can.map((p) => p.label).join(', ')}`;
  return '이 판의 부품은 다 썼어요. 다음 판으로 넘겨 보세요';
};
function syncUI() {
  ui.sync({ mode: state.mode, placed: kit.placedCount, total: kit.parts.length, sheet: state.sheet, sheets: kit.sheets.length, left: kit.left(kit.sheets[state.sheet]).length, done: state.finishedAt != null, k: state.time / kit.duration, playing: state.playing });
}
const tweens = [];
function reset() {
  tweens.length = 0; clearGhosts(); drop(true);
  for (const p of kit.parts) p.placed = false;
  state.finishedAt = null; state.time = 0; state.sheet = 0;
  recenter(); say(theme.text.first); touchShadow(4); syncUI(); firstGhost();
}
function recenter() { autoCam.on = true; controls.autoRotate = false; ui.spin(false); ui.recenter(false); }
function setMode(mode) {
  state.mode = mode; reset();
  state.playing = mode === 'auto';
  syncUI();
}
ui.on('mode', setMode);
ui.on('reset', () => (state.mode === 'auto' ? setMode('auto') : reset()));
ui.on('prev', () => showSheet(state.sheet - 1));
ui.on('next', () => showSheet(state.sheet + 1));
ui.on('recenter', recenter);
ui.on('spin', (on) => { controls.autoRotate = on; if (on) { autoCam.on = false; ui.recenter(true); } });
ui.on('play', () => { if (state.time >= kit.duration) state.time = 0; state.playing = !state.playing; syncUI(); });
ui.on('scrub', (k) => { state.playing = false; state.time = k * kit.duration; syncUI(); });
ui.on('hint', () => {
  clearGhosts();
  let can = kit.partsOn(kit.sheets[state.sheet]).filter((p) => kit.isReady(p));
  if (!can.length) { const p = kit.parts.find((q) => kit.isReady(q)); if (!p) return; showSheet(p.sheet.i); can = [p]; }
  can.forEach((p) => showGhost(p, 3));
  say(`지금 끼울 수 있어요 · ${can.map((p) => p.label).join(', ')}`, false, 3.4);
});

// ── 놓을 자리 (반투명) ──────────────────────────────────────
const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
const ghostMat = new THREE.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.4, depthWrite: false });
const ghostOk = new THREE.MeshBasicMaterial({ color: '#8fe3a6', transparent: true, opacity: 0.62, depthWrite: false });
const ghosts = new Map();
function showGhost(p, seconds = Infinity) {
  const had = ghosts.get(p);
  if (had) { had.until = elapsed + seconds; return had; }
  const g = new THREE.Group(), looks = [];
  for (const q of p.pieces) for (const [mat, order] of [[depthOnly, 5], [ghostMat, 6]]) {
    const m = new THREE.Mesh(q.mesh.geometry, mat);
    m.position.copy(q.endPos); m.quaternion.copy(q.endQuat); m.renderOrder = order;
    if (order === 6) looks.push(m);
    g.add(m);
  }
  scene.add(g);
  const e = { g, looks, until: elapsed + seconds, ok: false };
  ghosts.set(p, e);
  return e;
}
function ghostState(e, ok) { if (e.ok !== ok) { e.ok = ok; for (const m of e.looks) m.material = ok ? ghostOk : ghostMat; } }
function removeGhost(p) { const e = ghosts.get(p); if (e) { scene.remove(e.g); ghosts.delete(p); } }
/** 맨 처음엔 어디에 놓는지 보이게 첫 부품 자리를 띄워 둠 */
function firstGhost() { if (state.mode === 'manual' && kit.placedCount === 0) showGhost(kit.parts[0]); }
function clearGhosts() { for (const p of [...ghosts.keys()]) removeGhost(p); }

// ── 끌어서 끼우기 ───────────────────────────────────────────
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), V = new THREE.Vector3();
let held = null;
const rect = () => canvas.getBoundingClientRect();
const setNdc = (x, y) => { const r = rect(); ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); };
const toScreen = (v) => { const r = rect(); V.copy(v).project(camera); return [r.left + ((V.x + 1) / 2) * r.width, r.top + ((1 - V.y) / 2) * r.height]; };
const loose = () => kit.partsOn(kit.sheets[state.sheet]).filter((p) => !p.placed);
const busy = (p) => tweens.some((t) => t.part === p);
function pick(x, y, slack) {
  setNdc(x, y); ray.setFromCamera(ndc, camera);
  const list = loose(), hits = ray.intersectObjects(list.map((p) => p.obj), true);
  if (hits.length) return kit.parts[hits[0].object.userData.partIndex];
  // 손가락은 굵으니 가까운 조각도 잡아 줌
  let best = null, bd = slack;
  for (const p of list) for (const q of p.pieces) {
    const b = q.mesh.geometry.boundingBox, pts = [[b.min.x, b.min.y], [b.max.x, b.min.y], [b.max.x, b.max.y], [b.min.x, b.max.y]].map(([u, v]) => toScreen(q.mesh.localToWorld(new THREE.Vector3(u, v, 0))));
    const xs = pts.map((s) => s[0]), ys = pts.map((s) => s[1]);
    const dx = Math.max(Math.min(...xs) - x, 0, x - Math.max(...xs)), dy = Math.max(Math.min(...ys) - y, 0, y - Math.max(...ys)), d = Math.hypot(dx, dy);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
const snapPx = () => Math.max(48, Math.min(stage.clientWidth, stage.clientHeight) * 0.085);
stage.addEventListener('pointerdown', (e) => {
  if (state.mode !== 'manual' || state.finishedAt != null) return;
  if (held) { e.stopPropagation(); return; }
  if (e.button > 0 || !e.isPrimary) return;
  const touch = e.pointerType !== 'mouse', p = pick(e.clientX, e.clientY, touch ? 22 : 6);
  if (!p || busy(p)) return;
  e.stopPropagation();
  if (!kit.isReady(p)) { say(`먼저 끼울 부품이 있어요 · ${kit.missing(p).map((m) => m.label).join(', ')}`, true, 2.6); return; }
  canvas.setPointerCapture?.(e.pointerId);
  clearGhosts();
  held = { part: p, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: elapsed, touch, lift: 0, near: 0, ghost: showGhost(p), ok: false, c: kit.startCenter(p) };
  // 잡은 곳과 부품 가운데 사이의 어긋남을 천천히 없앰
  const [sx, sy] = toScreen(held.c); held.dx = sx - e.clientX; held.dy = sy - e.clientY;
  canvas.classList.add('grabbing');
  say(`${p.label} · 반투명한 자리로 가져가세요`);
}, { capture: true });
function updateHeld(dt) {
  if (!held) return;
  const { part } = held;
  held.lift = Math.min(1, held.lift + dt * 5);
  const keep = 1 - held.lift, x = held.x + held.dx * keep, y = held.y + held.dy * keep - (held.touch ? 62 * held.lift : 0); // 손가락에 안 가리게 위로
  const [gx, gy] = toScreen(part.endCenter), d = Math.hypot(x - gx, y - gy);
  const want = clamp01(1 - (d - snapPx()) / (stage.clientHeight * 0.3));
  held.near += (want - held.near) * (1 - Math.exp(-dt * 14));
  const near = smooth(held.near);
  held.ok = d < snapPx() * 1.25;
  ghostState(held.ghost, held.ok);
  const h = lerp(lerp(0.05, 0.4, held.lift), part.endCenter.y + 0.06, near);
  ground.constant = -h;
  setNdc(x, y); ray.setFromCamera(ndc, camera);
  const p = ray.ray.intersectPlane(ground, V.clone());
  if (!p) return;
  p.lerp(part.endCenter, near * (held.ok ? 0.6 : 0.3)); p.y = h;
  kit.hold(part, p, near);
  touchShadow();
}
canvas.addEventListener('pointermove', (e) => {
  if (held) { if (e.pointerId === held.id) { held.x = e.clientX; held.y = e.clientY; } return; }
  if (state.mode !== 'manual' || e.pointerType !== 'mouse' || e.buttons) return;
  const p = pick(e.clientX, e.clientY, 4);
  canvas.classList.toggle('can-grab', !!p && kit.isReady(p));
});
function drop(cancel = false) {
  if (!held) return;
  const { part, ok, x, y, x0, y0, t0 } = held;
  held = null;
  canvas.classList.remove('grabbing');
  if (cancel) { removeGhost(part); firstGhost(); return; }
  if (ok) {
    removeGhost(part);
    tweens.push({ part, from: kit.now(part), end: true, t: 0, dur: 0.28, done: () => {
      part.placed = true;
      if (kit.placedCount === kit.parts.length) { state.finishedAt = elapsed; if (!autoCam.on) recenter(); say(theme.text.done); }
      else { nextSheet(); say(`딸깍! ${part.label}`, false, 1.5); }
      syncUI(); touchShadow(4);
    } });
    return;
  }
  tweens.push({ part, from: kit.now(part), end: false, t: 0, dur: 0.4 });
  if (Math.hypot(x - x0, y - y0) < 8 && elapsed - t0 < 0.4) { showGhost(part, 2.6); say(`${part.label} · 누른 채 반투명한 자리로 끌어 주세요`, false, 2.8); }
  else { removeGhost(part); firstGhost(); say('반투명한 자리에 조금 더 가까이 놓아 보세요', true, 2.4); }
}
const endDrag = (e) => { if (held && e.pointerId === held.id) { held.x = e.clientX || held.x; held.y = e.clientY || held.y; if (e.type === 'pointercancel') held.ok = false; drop(); } };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// ── 확대 (맥 트랙패드 핀치와 휠. 터치 핀치는 OrbitControls가 맡음) ──
const zoomPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4);
function zoomBy(k, x, y) {
  autoCam.on = false; ui.recenter(true);
  const off = camera.position.clone().sub(controls.target), d = off.length(), nd = THREE.MathUtils.clamp(d * k, controls.minDistance, controls.maxDistance);
  if (x != null) { setNdc(x, y); ray.setFromCamera(ndc, camera); const hit = ray.ray.intersectPlane(zoomPlane, new THREE.Vector3()); if (hit) controls.target.add(hit.sub(controls.target).multiplyScalar(1 - nd / d)); }
  camera.position.copy(controls.target).addScaledVector(off.normalize(), nd);
}
stage.addEventListener('wheel', (e) => {
  e.preventDefault(); e.stopPropagation();
  const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
  zoomBy(Math.exp(THREE.MathUtils.clamp(dy, -120, 120) * (e.ctrlKey ? 0.012 : 0.0022)), e.clientX, e.clientY);
}, { capture: true, passive: false });
let gs = 1;
stage.addEventListener('gesturestart', (e) => { e.preventDefault(); gs = 1; });
stage.addEventListener('gesturechange', (e) => { e.preventDefault(); if (navigator.maxTouchPoints > 0) return; zoomBy(gs / e.scale, e.clientX, e.clientY); gs = e.scale; });

// ── 완성 연출 ───────────────────────────────────────────────
const settled = (p) => (state.mode === 'auto' ? state.time >= p.start + p.duration : p.placed);
const Q = new THREE.Quaternion();
/** 부품을 pivot을 지나는 축으로 기울임 (흔들의자, 식물) */
function sway(p, pivot, axis, ang) {
  Q.setFromAxisAngle(axis, ang);
  for (const q of p.pieces) { q.mesh.position.copy(q.endPos).sub(pivot).applyQuaternion(Q).add(pivot); q.mesh.quaternion.copy(Q).multiply(q.endQuat); }
}
const fx = theme.fx({ scene, kit, settled, sway, renderer });

// ── 크기, 루프 ──────────────────────────────────────────────
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = portrait() ? 38 : 30;
  camera.updateProjectionMatrix();
  computePoses();
  const all = ROOM.clone().union(bigTray()), sp = all.getBoundingSphere(new THREE.Sphere()), sc = sun.shadow.camera;
  sun.target.position.copy(sp.center); sun.position.copy(sp.center).add(new THREE.Vector3(4.2, 7.2, 5));
  Object.assign(sc, { left: -sp.radius, right: sp.radius, top: sp.radius, bottom: -sp.radius }); sc.updateProjectionMatrix();
  moveSheets(0, false); touchShadow(4);
  if (autoCam.on) placeCamera(true);
}
new ResizeObserver(resize).observe(stage);

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  moveSheets(dt);
  if (state.mode === 'auto') {
    if (state.playing) { state.time = Math.min(kit.duration, state.time + dt); if (state.time >= kit.duration) state.playing = false; syncUI(); touchShadow(); }
    const a = kit.active(state.time + 0.35);
    if (a && a.sheet.i !== state.sheet) state.sheet = a.sheet.i;
    kit.setTime(state.time);
    for (const p of kit.parts) p.obj.visible = p.sheet.show > 0.001 || state.time > p.start;
    ui.say(state.time >= kit.lastEnd ? theme.text.done : a ? `지금 끼우는 부품 · ${a.label}` : '판에서 부품을 떼어 내는 중');
    touchShadow(state.playing ? 2 : 1);
  } else {
    const moving = new Set(tweens.map((t) => t.part)); if (held) moving.add(held.part);
    kit.parts.forEach((p, i) => {
      if (moving.has(p)) { p.obj.visible = true; return; }
      if (p.placed) { p.obj.visible = true; kit.pose(p, 1); return; }
      p.obj.visible = p.sheet.show > 0.001;
      if (!p.obj.visible) return;
      const up = kit.isReady(p) && p.sheet.show === 1 ? 0.02 + 0.02 * Math.sin(elapsed * 3.2 + i) : 0;
      kit.pose(p, 0, up);
      if (up) touchShadow(1);
    });
    updateHeld(dt);
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i]; t.t += dt / t.dur;
      const k = Math.min(1, t.t), e = 1 - Math.pow(1 - k, 3), s = new THREE.Vector3();
      t.part.pieces.forEach((q, j) => {
        q.mesh.position.lerpVectors(t.from[j].pos, t.end ? q.endPos : kit.startOf(q, s), e);
        q.mesh.quaternion.slerpQuaternions(t.from[j].quat, t.end ? q.endQuat : q.sheet.quat, e);
      });
      touchShadow();
      if (k >= 1) { tweens.splice(i, 1); t.done?.(); }
    }
    for (const [p, g] of ghosts) if (elapsed > g.until && held?.part !== p) removeGhost(p);
    ghostMat.opacity = 0.36 + 0.12 * Math.sin(elapsed * 5);
    if (msgUntil && elapsed > msgUntil) say(state.finishedAt != null ? theme.text.done : idle());
  }
  const ge = smooth(glowAmount());
  scene.background.lerpColors(DAY, NIGHT, ge); scene.fog.color.copy(scene.background);
  sun.intensity = lerp(2.5, theme.finale.sun, ge); sun.color.lerpColors(SUN_DAY, SUN_END, ge);
  hemi.intensity = lerp(1.75, theme.finale.hemi, ge);
  const flick = 0.88 + 0.12 * Math.sin(elapsed * 13) * Math.sin(elapsed * 7.3);
  for (const l of lamps) l.intensity = l.userData.intensity * ge * (l.userData.flicker ? flick : 1);
  ui.night(ge > 0.35);
  bloom.strength = lerp(0.06, theme.finale.bloom, ge);
  fx.update(dt, ge, elapsed);
  if (ge > 0) touchShadow(1);
  if (state.finishedAt == null) fitWork();
  if (autoCam.on) placeCamera(false, dt);
  controls.update();
  if (dirty > 0) { renderer.shadowMap.needsUpdate = true; dirty--; }
  composer.render(dt);
}
resize();
setMode('manual');
moveSheets(0, true);
ui.ready();
renderer.setAnimationLoop(frame);

// 콘솔과 자동 점검용
window.kit = {
  kit, state, camera, controls, setMode, showSheet, toScreen, recenter,
  info: () => renderer.info.render, glow: glowAmount,
  where(id) { const p = kit.part(id), q = p.pieces.reduce((a, b) => (b.mesh.geometry.boundingSphere.radius > a.mesh.geometry.boundingSphere.radius ? b : a)); return { grab: toScreen(q.mesh.position), center: toScreen(kit.startCenter(p)), end: toScreen(p.endCenter), sheet: p.sheet.i, ready: kit.isReady(p), placed: p.placed }; },
  finish(n = kit.parts.length) { clearGhosts(); for (const p of kit.parts.slice(0, n)) p.placed = true; if (n >= kit.parts.length) state.finishedAt = elapsed; nextSheet(); say(n >= kit.parts.length ? theme.text.done : idle()); syncUI(); touchShadow(6); },
};
