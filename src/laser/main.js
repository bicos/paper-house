import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LaserKit, rng } from './ply.js';
import { christmasKit as kit } from './christmasKit.js';
import { nightTexture, snowflakeTexture } from '../room/textures.js';

// ── 렌더러 / 씬 ──────────────────────────────────────────────
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
stage.appendChild(renderer.domElement);
const canvas = renderer.domElement;

const DAY = new THREE.Color('#3a2a1e');
const NIGHT = new THREE.Color('#1a120c');
const scene = new THREE.Scene();
scene.background = DAY.clone();
scene.fog = new THREE.Fog(DAY.clone(), 16, 34);

const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 100);
camera.position.set(6, 6, 9);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 1.1;
controls.maxDistance = 30;
controls.maxPolarAngle = Math.PI * 0.48;
controls.autoRotateSpeed = 0.5;

// ── 조명: 창가 오후 햇살 + 따뜻한 실내등 ──────────────────────
const hemi = new THREE.HemisphereLight('#fff4e4', '#4a3322', 1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe9cc', 2.2);
sun.position.set(5, 8, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
sun.shadow.radius = 5;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun);
const fireLight = new THREE.PointLight('#ff8a3a', 0, 3.5, 1.6);
fireLight.position.fromArray(kit.glow.fire);
scene.add(fireLight);
const treeLight = new THREE.PointLight('#ffc070', 0, 3.5, 1.6);
treeLight.position.fromArray(kit.glow.tree);
scene.add(treeLight);
const roomLight = new THREE.PointLight('#ffd6a0', 0, 5, 1.5);
roomLight.position.fromArray(kit.glow.room);
scene.add(roomLight);

// ── 나무 작업대 ──────────────────────────────────────────────
function deskTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  const r = rng(3);
  const rows = 6, rh = 1024 / rows;
  for (let i = 0; i < rows; i++) {
    g.fillStyle = `hsl(${30 + r() * 5}, ${38 + r() * 8}%, ${58 + r() * 6}%)`;
    g.fillRect(0, i * rh, 1024, rh);
    for (let k = 0; k < 40; k++) {
      const y = i * rh + r() * rh;
      g.strokeStyle = `rgba(110,70,35,${0.05 + r() * 0.08})`;
      g.lineWidth = 1 + r() * 2;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x / 90 + k) * 4);
      g.stroke();
    }
    g.fillStyle = 'rgba(70,40,20,0.5)';
    g.fillRect(0, i * rh, 1024, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const deskTex = deskTexture();
deskTex.repeat.set(6, 6);
const desk = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: deskTex, roughness: 0.75 }));
desk.rotation.x = -Math.PI / 2;
desk.receiveShadow = true;
scene.add(desk);

const model = new LaserKit(kit);
scene.add(model.group);

// 작업대 소품: 사포, 목공풀, 핀셋, 꼬마전구 줄
const props = new THREE.Group();
scene.add(props);
{
  const sb = model.sheetBox;
  const sand = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.01, 0.9), new THREE.MeshStandardMaterial({ color: '#5a2f22', roughness: 1 }));
  sand.position.set(-2.4, 0.005, 1.6); sand.rotation.y = 0.3; sand.castShadow = sand.receiveShadow = true; props.add(sand);
  const sand2 = sand.clone(); sand2.material = new THREE.MeshStandardMaterial({ color: '#7b5a3c', roughness: 1 });
  sand2.position.set(-2.2, 0.015, 1.9); sand2.rotation.y = -0.2; props.add(sand2);
  const glue = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.13, 0.03], [0.13, 0.32], [0.08, 0.4], [0.03, 0.44], [0.015, 0.58], [0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 24), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.4 }));
  glue.position.set(sb.max.x + 0.5, 0, sb.min.z + 0.4); glue.castShadow = true; props.add(glue);
  const tw = new THREE.Group();
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.012, 1.0), new THREE.MeshStandardMaterial({ color: '#2b2b2e', metalness: 0.7, roughness: 0.35 }));
    arm.position.set(s * 0.03, 0.01, 0); arm.rotation.y = s * 0.03; arm.castShadow = true; tw.add(arm);
  }
  tw.position.set(sb.max.x + 0.55, 0, sb.max.z - 0.8); tw.rotation.y = 0.5; props.add(tw);
}
// 꼬마전구 줄 (항상 은은하게)
const fairyMats = [];
{
  const sb = model.sheetBox;
  const pts = [];
  const x0 = -3.2, x1 = sb.max.x + 1.2, zf = sb.max.z + 0.9, zb = -2.2;
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x0, 0.02, zb), new THREE.Vector3(x0 + 0.4, 0.02, 0.5), new THREE.Vector3(x0 + 1.2, 0.02, zf - 0.4),
    new THREE.Vector3((x0 + x1) / 2, 0.02, zf), new THREE.Vector3(x1 - 0.6, 0.02, zf - 0.5), new THREE.Vector3(x1, 0.02, sb.min.z),
  ]);
  const wire = new THREE.Mesh(new THREE.TubeGeometry(path, 200, 0.006, 6), new THREE.MeshStandardMaterial({ color: '#c9b48a', metalness: 0.6, roughness: 0.4 }));
  props.add(wire);
  for (let p = 0; p < 3; p++) {
    const m = new THREE.MeshStandardMaterial({ color: '#fff1c8', emissive: '#ffcf7a', emissiveIntensity: 1.2 });
    m.userData.phase = p * 2.1;
    fairyMats.push(m);
  }
  const geo = new THREE.SphereGeometry(0.03, 10, 8);
  for (let i = 0; i <= 46; i++) {
    const b = new THREE.Mesh(geo, fairyMats[i % 3]);
    b.position.copy(path.getPoint(i / 46)).add(new THREE.Vector3(0, 0.03, 0));
    props.add(b);
  }
}

// ── 창밖 밤하늘 + 눈 ─────────────────────────────────────────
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
  const pts = new THREE.Points(geo, snowMat);
  scene.add(pts);
  snowSystems.push({ plane, geo, box, N });
}

// ── 벽난로 불꽃 ──────────────────────────────────────────────
function flameTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 96, 4, 64, 80, 60);
  grd.addColorStop(0, 'rgba(255,240,170,1)'); grd.addColorStop(0.35, 'rgba(255,170,60,0.9)'); grd.addColorStop(1, 'rgba(255,90,20,0)');
  g.fillStyle = grd; g.beginPath(); g.moveTo(20, 120); g.quadraticCurveTo(30, 40, 64, 6); g.quadraticCurveTo(98, 40, 108, 120); g.fill();
  return new THREE.CanvasTexture(c);
}
const flameMat = new THREE.MeshBasicMaterial({ map: flameTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffffff' });
const flames = [];
for (const [dx, s] of [[-0.09, 0.8], [0.0, 1.0], [0.09, 0.75]]) {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.22 * s, 0.3 * s), flameMat);
  f.position.set(kit.glow.fire[0] + dx, kit.glow.fire[1] - 0.04 + 0.15 * s * 0.5 - 0.03, kit.glow.fire[2] - 0.05);
  f.userData.base = f.position.y; f.userData.s = s; f.userData.ph = dx * 30;
  scene.add(f); flames.push(f);
}

// ── 후처리 ───────────────────────────────────────────────────
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.25, 0.5, 0.85);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ── 자동 카메라 ──────────────────────────────────────────────
const ROOM_BOX = new THREE.Box3(new THREE.Vector3(-1.6, 0, -1.2), new THREE.Vector3(1.6, 2.2, 1.2));
const KIT_BOX = ROOM_BOX.clone().union(model.sheetBox);
const VIEW_DIR = new THREE.Vector3(0.42, 0.7, 1).normalize();
const autoCam = { on: true };
controls.addEventListener('start', () => { autoCam.on = false; });
function fitPose(box, out, tight = 0.92) {
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const vFov = (camera.fov * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const dist = (sphere.radius / Math.sin(Math.min(vFov, hFov) / 2)) * tight;
  out.target.copy(sphere.center);
  out.target.y = Math.min(out.target.y, 0.9);
  out.pos.copy(out.target).addScaledVector(VIEW_DIR, dist);
  return out;
}
const kitPose = { target: new THREE.Vector3(), pos: new THREE.Vector3() };
const roomPose = { target: new THREE.Vector3(), pos: new THREE.Vector3() };
const camPos = new THREE.Vector3(), camTarget = new THREE.Vector3();
function placeCamera(snap, dt = 1 / 60) {
  fitPose(KIT_BOX, kitPose, 0.8);
  fitPose(ROOM_BOX, roomPose, 0.88);
  const b = camBlend();
  camTarget.lerpVectors(kitPose.target, roomPose.target, b);
  camPos.lerpVectors(kitPose.pos, roomPose.pos, b);
  if (snap) { controls.target.copy(camTarget); camera.position.copy(camPos); return; }
  const f = 1 - Math.exp(-dt * 3.5);
  controls.target.lerp(camTarget, f);
  camera.position.lerp(camPos, f);
}

// ── 상태 ─────────────────────────────────────────────────────
const state = { mode: 'manual', time: 0, dir: 1, playing: false, speed: 1, finishedAt: null };
let elapsed = 0;
function glowAmount() {
  if (state.mode === 'auto') return model.glow(state.time);
  return state.finishedAt == null ? 0 : THREE.MathUtils.clamp((elapsed - state.finishedAt) / model.finale, 0, 1);
}
function camBlend() {
  if (state.mode === 'manual') { const g = glowAmount(); return g * g * (3 - 2 * g); }
  const a = model.lastEnd * 0.72;
  const b = THREE.MathUtils.clamp((state.time - a) / (model.duration - a), 0, 1);
  return b * b * (3 - 2 * b);
}

// ── UI ───────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);
const ui = {
  modeManual: $('mode-manual'), modeAuto: $('mode-auto'),
  manual: $('manual-ctrls'), auto: $('auto-ctrls'),
  count: $('count'), hint: $('hint'), reset: $('reset'),
  toggle: $('toggle'), replay: $('replay'), scrub: $('scrub'), speed: $('speed'), readout: $('readout'),
  spin: $('spin'), netName: $('net-name'), now: $('now'),
};
ui.netName.textContent = `${kit.code} · 부품 ${kit.parts.length}개 · 합판 ${model.sheetBoxes.length}장`;
const IDLE_MSG = '통통 튀는 부품을 판에서 떼어 방 안 자리에 놓아 보세요';
let msgTimer = 0;
function say(text, warn = false, hold = 0) {
  ui.now.textContent = text;
  ui.now.classList.toggle('warn', warn);
  msgTimer = hold ? elapsed + hold : 0;
}
function syncUI() {
  if (state.mode === 'manual') { ui.count.textContent = `${model.placedCount} / ${model.parts.length}`; return; }
  ui.toggle.textContent = state.dir > 0 ? '분해' : '조립';
  const k = state.time / model.duration;
  ui.scrub.value = String(Math.round(k * 1000));
  ui.readout.textContent = `${Math.round(k * 100)}%`;
  const label = model.activeLabel(state.time);
  say(label ? `지금 끼우는 부품 · ${label}` : state.time >= model.lastEnd ? '완성! 메리 크리스마스' : '합판에서 부품을 떼어 내는 중');
}
function setMode(mode) {
  state.mode = mode;
  ui.modeManual.setAttribute('aria-pressed', String(mode === 'manual'));
  ui.modeAuto.setAttribute('aria-pressed', String(mode === 'auto'));
  ui.manual.hidden = mode !== 'manual';
  ui.auto.hidden = mode !== 'auto';
  dropHold(true);
  tweens.length = 0;
  clearGhosts();
  autoCam.on = !controls.autoRotate;
  if (mode === 'manual') { state.playing = false; resetManual(); }
  else { state.time = 0; model.setTime(0); state.dir = 1; state.playing = true; }
  syncUI();
}
function resetManual() { model.resetManual(); state.finishedAt = null; say(IDLE_MSG); syncUI(); }
ui.modeManual.addEventListener('click', () => setMode('manual'));
ui.modeAuto.addEventListener('click', () => setMode('auto'));
ui.reset.addEventListener('click', () => { tweens.length = 0; clearGhosts(); autoCam.on = !controls.autoRotate; resetManual(); });
ui.hint.addEventListener('click', () => {
  clearGhosts();
  const ready = model.parts.filter((p) => model.isReady(p));
  for (const p of ready) showGhost(p, 2.4);
  if (ready.length) say(`지금 끼울 수 있는 부품 · ${ready.map((p) => p.p.label).join(', ')}`, false, 3);
});
ui.toggle.addEventListener('click', () => { state.dir = state.dir > 0 ? -1 : 1; state.playing = true; syncUI(); });
ui.replay.addEventListener('click', () => { state.time = 0; model.setTime(0); state.dir = 1; state.playing = true; autoCam.on = !controls.autoRotate; syncUI(); });
ui.scrub.addEventListener('input', () => { state.playing = false; state.time = (Number(ui.scrub.value) / 1000) * model.duration; model.setTime(state.time); syncUI(); });
ui.speed.addEventListener('change', () => { state.speed = Number(ui.speed.value); });
ui.spin.addEventListener('change', () => { controls.autoRotate = ui.spin.checked; if (ui.spin.checked) autoCam.on = false; });

// ── 고스트 ───────────────────────────────────────────────────
const ghostMat = new THREE.MeshBasicMaterial({ color: '#fff6e0', transparent: true, opacity: 0.3, depthWrite: false });
const ghostOkMat = new THREE.MeshBasicMaterial({ color: '#9ff0b8', transparent: true, opacity: 0.5, depthWrite: false });
const ghosts = new Map();
function showGhost(part, seconds = Infinity) {
  if (ghosts.has(part)) { ghosts.get(part).until = elapsed + seconds; return ghosts.get(part); }
  const g = new THREE.Group();
  for (const e of model.pieceEnds(part)) {
    const c = e.piece.clone(true);
    c.traverse((o) => { if (o.isMesh) { o.material = ghostMat; o.castShadow = o.receiveShadow = false; } });
    c.position.copy(e.pos); c.quaternion.copy(e.q);
    g.add(c);
  }
  scene.add(g);
  const entry = { obj: g, until: elapsed + seconds, ok: false };
  ghosts.set(part, entry);
  return entry;
}
function setGhostOk(entry, ok) {
  if (entry.ok === ok) return;
  entry.ok = ok;
  entry.obj.traverse((o) => { if (o.isMesh) o.material = ok ? ghostOkMat : ghostMat; });
}
function removeGhost(part) { const e = ghosts.get(part); if (e) { scene.remove(e.obj); ghosts.delete(part); } }
function clearGhosts() { for (const p of [...ghosts.keys()]) removeGhost(p); }

// ── 조각 트윈 ────────────────────────────────────────────────
const tweens = [];
function tweenPieces(part, targets, dur, onDone) {
  tweens.push({ part, from: model.pieceNow(part), to: targets, t: 0, dur, onDone });
}
const busy = (part) => tweens.some((t) => t.part === part);

// ── 드래그 앤 드롭 ───────────────────────────────────────────
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let hold = null;
const SNAP_PX = () => Math.max(46, Math.min(canvas.clientWidth, canvas.clientHeight) * 0.07);
function pointerToNdc(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
}
function pickPart(e) {
  pointerToNdc(e);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(model.parts.map((p) => p.obj), true);
  for (const h of hits) {
    const part = model.parts[h.object.userData.partIndex];
    if (part && !part.placed) return part;
    if (part && part.placed) return null;
  }
  return null;
}
stage.addEventListener('pointerdown', (e) => {
  if (state.mode !== 'manual' || hold || e.button > 0) return;
  const part = pickPart(e);
  if (!part || busy(part)) return;
  e.stopPropagation();
  if (!model.isReady(part)) {
    say(`'${part.p.label}'은(는) ${model.missing(part).map((m) => `'${m.p.label}'`).join(', ')}을(를) 먼저 끼워야 해요`, true, 2.5);
    return;
  }
  canvas.setPointerCapture?.(e.pointerId);
  hold = { part, pointerId: e.pointerId, near: 0, ghost: showGhost(part), px: e.clientX, py: e.clientY, ok: false };
  canvas.classList.add('grabbing');
  say(`'${part.p.label}' · 반투명한 자리로 가져가세요`);
}, { capture: true });

const tmpV = new THREE.Vector3();
function updateHold() {
  if (!hold) return;
  const { part } = hold;
  const r = canvas.getBoundingClientRect();
  const endC = model.endCenter(part);
  tmpV.copy(endC).project(camera);
  const gx = r.left + ((tmpV.x + 1) / 2) * r.width, gy = r.top + ((1 - tmpV.y) / 2) * r.height;
  const dpx = Math.hypot(hold.px - gx, hold.py - gy);
  const nearTarget = THREE.MathUtils.clamp(1 - (dpx - SNAP_PX()) / (r.height * 0.32), 0, 1);
  hold.near += (nearTarget - hold.near) * 0.25;
  const near = hold.near * hold.near * (3 - 2 * hold.near);
  hold.ok = dpx < SNAP_PX() * 1.3;
  setGhostOk(hold.ghost, hold.ok);
  const liftY = THREE.MathUtils.lerp(0.45, endC.y + 0.08, near);
  plane.constant = -liftY;
  ndc.set(((hold.px - r.left) / r.width) * 2 - 1, -((hold.py - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const p = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
  if (!p) return;
  p.lerp(endC, near * 0.35);
  p.y = liftY;
  model.holdAt(part, p, near);
}
canvas.addEventListener('pointermove', (e) => {
  if (hold && e.pointerId === hold.pointerId) { hold.px = e.clientX; hold.py = e.clientY; return; }
  if (state.mode !== 'manual' || e.pointerType !== 'mouse') return;
  const part = pickPart(e);
  canvas.classList.toggle('can-grab', !!part && model.isReady(part));
});
function dropHold(cancel = false) {
  if (!hold) return;
  const { part, ok } = hold;
  hold = null;
  canvas.classList.remove('grabbing');
  removeGhost(part);
  if (cancel) { model.pose(part, 0); return; }
  if (ok) {
    tweenPieces(part, model.pieceEnds(part), 0.3, () => {
      part.placed = true;
      syncUI();
      if (model.placedCount === model.parts.length) { state.finishedAt = elapsed; say('완성! 메리 크리스마스'); }
      else say(`딸깍! '${part.p.label}' 완성`, false, 1.6);
    });
  } else {
    tweenPieces(part, model.pieceStartsOf(part), 0.45);
    say('조금 더 가까이 놓아 보세요. 막히면 힌트를 눌러 보세요', true, 2.5);
  }
}
const endDrag = (e) => { if (hold && e.pointerId === hold.pointerId) dropHold(e.type === 'pointercancel'); };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// ── 확대/축소 (맥 트랙패드, 사파리 핀치 포함) ─────────────────
const zoomPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6);
function zoomBy(factor, clientX, clientY) {
  autoCam.on = false;
  const offset = camera.position.clone().sub(controls.target);
  const dist = offset.length();
  const next = THREE.MathUtils.clamp(dist * factor, controls.minDistance, controls.maxDistance);
  if (clientX != null) {
    pointerToNdc({ clientX, clientY });
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.ray.intersectPlane(zoomPlane, new THREE.Vector3());
    if (hit) { const shift = hit.sub(controls.target).multiplyScalar(1 - next / dist); controls.target.add(shift); }
  }
  camera.position.copy(controls.target).addScaledVector(offset.normalize(), next);
}
stage.addEventListener('wheel', (e) => {
  e.preventDefault(); e.stopPropagation();
  let dy = e.deltaY; if (e.deltaMode === 1) dy *= 16;
  zoomBy(Math.exp(THREE.MathUtils.clamp(dy, -120, 120) * (e.ctrlKey ? 0.012 : 0.0022)), e.clientX, e.clientY);
}, { capture: true, passive: false });
let gestureScale = 1;
stage.addEventListener('gesturestart', (e) => { e.preventDefault(); gestureScale = 1; });
stage.addEventListener('gesturechange', (e) => { e.preventDefault(); zoomBy(gestureScale / e.scale, e.clientX, e.clientY); gestureScale = e.scale; });
stage.addEventListener('gestureend', (e) => e.preventDefault());

// ── 루프 ─────────────────────────────────────────────────────
function resize() {
  const { clientWidth: w, clientHeight: h } = stage;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 58 : 36;
  camera.updateProjectionMatrix();
  if (autoCam.on) placeCamera(true);
}
new ResizeObserver(resize).observe(stage);

const chairPart = model.parts.find((p) => p.p.id === 'chair');
const chairFrame = kit.frames.chair;
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  if (state.mode === 'auto' && state.playing) {
    state.time += dt * state.speed * state.dir;
    if (state.time >= model.duration || state.time <= 0) { state.time = THREE.MathUtils.clamp(state.time, 0, model.duration); state.playing = false; }
    model.setTime(state.time);
    syncUI();
  }
  if (state.mode === 'manual') {
    model.parts.forEach((p, i) => {
      if (model.isReady(p) && (!hold || hold.part !== p) && !busy(p)) {
        model.pose(p, 0, 0.035 * (0.5 + 0.5 * Math.sin(elapsed * 4 + i)));
      }
    });
    updateHold();
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt / tw.dur;
      const k = Math.min(1, tw.t), e = 1 - Math.pow(1 - k, 3);
      tw.to.forEach((to, j) => {
        to.piece.position.lerpVectors(tw.from[j].pos, to.pos, e);
        to.piece.quaternion.slerpQuaternions(tw.from[j].q, to.q, e);
      });
      if (k >= 1) { tweens.splice(i, 1); tw.onDone?.(); }
    }
    for (const [part, g] of ghosts) if (elapsed > g.until && (!hold || hold.part !== part)) removeGhost(part);
    ghostMat.opacity = 0.22 + 0.12 * Math.sin(elapsed * 5);
    if (msgTimer && elapsed > msgTimer) say(state.finishedAt != null ? '완성! 메리 크리스마스' : IDLE_MSG);
  }

  // 완성 연출
  const g = glowAmount();
  const ge = g * g * (3 - 2 * g);
  sun.intensity = THREE.MathUtils.lerp(2.2, 0.7, ge);
  hemi.intensity = THREE.MathUtils.lerp(1.05, 0.4, ge);
  scene.background.lerpColors(DAY, NIGHT, ge);
  scene.fog.color.copy(scene.background);
  const flick = 0.85 + 0.15 * Math.sin(elapsed * 13) * Math.sin(elapsed * 7.3);
  fireLight.intensity = 2.0 * ge * flick;
  treeLight.intensity = 1.8 * ge;
  roomLight.intensity = 1.3 * ge;
  bloom.strength = 0.25 + 0.5 * ge;
  flameMat.opacity = 0.7 * ge;
  for (const f of flames) {
    f.scale.y = 1 + 0.15 * Math.sin(elapsed * 9 + f.userData.ph);
    f.position.y = f.userData.base + 0.01 * Math.sin(elapsed * 11 + f.userData.ph);
  }
  for (const m of fairyMats) m.emissiveIntensity = (0.9 + 0.6 * ge) * (0.7 + 0.3 * Math.sin(elapsed * 2.2 + m.userData.phase));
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
  if (chairPart && ge > 0 && (state.mode === 'auto' ? state.time >= model.lastEnd : chairPart.placed) && !busy(chairPart)) {
    const ang = Math.sin(elapsed * 1.6) * 0.07 * ge;
    const pivot = new THREE.Vector3().fromArray(chairFrame.pos);
    const axis = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), (chairFrame.rotY * Math.PI) / 180);
    const R = new THREE.Quaternion().setFromAxisAngle(axis, ang);
    for (const e of model.pieceEnds(chairPart)) {
      e.piece.position.copy(e.pos.clone().sub(pivot).applyQuaternion(R).add(pivot));
      e.piece.quaternion.copy(R).multiply(e.q);
    }
  }

  if (autoCam.on) placeCamera(false, dt);
  controls.update();
  composer.render();
});

resize();
setMode('manual');

window.kit = {
  model, state, camera, controls, placeCamera, setMode,
  placeNext() {
    const p = model.parts.find((x) => model.isReady(x));
    if (!p) return null;
    model.pose(p, 1); p.placed = true;
    if (model.placedCount === model.parts.length) state.finishedAt = elapsed;
    syncUI();
    return p.p.id;
  },
  screenOf(id) {
    const p = model.parts.find((x) => x.p.id === id);
    const r = canvas.getBoundingClientRect();
    const toPx = (v) => { const s = v.clone().project(camera); return [r.left + ((s.x + 1) / 2) * r.width, r.top + ((1 - s.y) / 2) * r.height]; };
    return { start: toPx(p.flat[0].piece.getWorldPosition(new THREE.Vector3())), end: toPx(model.endCenter(p)) };
  },
};
