import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { KitAssembly } from './assembly.js';
import { christmasRoom as kit } from './christmasRoom.js';
import { cuttingMatTexture, paperTexture } from '../cube/paperTextures.js';
import { floorTexture, plyTexture, rugTexture, checkTexture, printTexture, nightTexture, snowflakeTexture } from './textures.js';

// ── 렌더러 / 씬 ──────────────────────────────────────────────
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
stage.appendChild(renderer.domElement);

const DAY = new THREE.Color('#1f3f35');
const NIGHT = new THREE.Color('#0f1f1c');
const scene = new THREE.Scene();
scene.background = DAY.clone();
scene.fog = new THREE.Fog(DAY.clone(), 14, 30);

const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 100);
camera.position.set(5.6, 5.4, 8.4);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.75, 1.2);
controls.enableDamping = true;
controls.minDistance = 1.1;
controls.maxDistance = 30;
controls.maxPolarAngle = Math.PI * 0.48;
controls.autoRotateSpeed = 0.5;

// ── 조명 ─────────────────────────────────────────────────────
const hemi = new THREE.HemisphereLight('#fff6ea', '#29473d', 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1dc', 2.3);
sun.position.set(4.5, 7, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 25 });
sun.shadow.radius = 5;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun);

// 완성되면 켜지는 따뜻한 빛
const treeLight = new THREE.PointLight('#ffb35c', 0, 4, 1.6);
treeLight.position.fromArray(kit.glow.tree);
treeLight.castShadow = true;
treeLight.shadow.mapSize.set(512, 512);
treeLight.shadow.bias = -0.002;
scene.add(treeLight);
const roomLight = new THREE.PointLight('#ffd6a0', 0, 5, 1.5);
roomLight.position.fromArray(kit.glow.room);
scene.add(roomLight);

// ── 커팅 매트 ────────────────────────────────────────────────
const matTex = cuttingMatTexture();
matTex.repeat.set(8, 8);
const mat = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.92 }));
mat.rotation.x = -Math.PI / 2;
mat.receiveShadow = true;
scene.add(mat);

// ── 재질 ─────────────────────────────────────────────────────
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
const materials = {
  floor: std({ map: floorTexture(), roughness: 0.6 }),
  wall: std({ map: paperTexture({ base: '#f3eee4', seed: 21 }), roughness: 0.95 }),
  wainscot: std({ color: '#2f5a46', roughness: 0.7 }),
  trim: std({ color: '#f6f3ec', roughness: 0.6 }),
  white: std({ color: '#f4f1ea', roughness: 0.65 }),
  whiteWarm: std({ color: '#ebe5d9', roughness: 0.65 }),
  oak: std({ color: '#c99b62', roughness: 0.7 }),
  oakDark: std({ color: '#7a5434', roughness: 0.7 }),
  cream: std({ color: '#efe6d3', roughness: 0.95 }),
  velvet: std({ color: '#a8302c', roughness: 0.85 }),
  velvetLight: std({ color: '#b73a33', roughness: 0.9 }),
  check: std({ map: checkTexture(), roughness: 0.95 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#dfefff', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.18 }),
  night: new THREE.MeshBasicMaterial({ map: nightTexture() }),
  leaf: std({ color: '#2f6b47', roughness: 0.85 }),
  leafDark: std({ color: '#24543a', roughness: 0.85 }),
  gold: std({ color: '#d2a447', roughness: 0.35, metalness: 0.7 }),
  red: std({ color: '#b8312f', roughness: 0.35, metalness: 0.2 }),
  berry: std({ color: '#c0322c', roughness: 0.4 }),
  cocoa: std({ color: '#5a3a26', roughness: 0.4 }),
  wire: std({ color: '#2a3a30', roughness: 0.6 }),
  rug: std({ map: rugTexture(), roughness: 1 }),
  print: std({ map: printTexture(), roughness: 0.9 }),
  star: std({ color: '#f2c14e', emissive: '#f2b23a', emissiveIntensity: 0.1, roughness: 0.3, metalness: 0.5 }),
  ply: std({ map: plyTexture(), roughness: 0.8 }),
  slot: new THREE.MeshStandardMaterial({ color: '#6e5537', roughness: 1, transparent: true, opacity: 0.55 }),
  book0: std({ color: '#a8302c' }), book1: std({ color: '#2f5a46' }), book2: std({ color: '#e8dcc2' }),
  book3: std({ color: '#26364f' }), book4: std({ color: '#c79a3b' }),
};
// 전구: 색 4가지 × 깜빡이는 박자 3가지
const BULBS = { bulbWarm: '#ffcf86', bulbRed: '#ff5a4a', bulbGreen: '#6fe08a', bulbGold: '#ffd24a' };
const bulbMats = [];
for (const [name, color] of Object.entries(BULBS)) {
  for (let phase = 0; phase < 3; phase++) {
    const m = std({ color, emissive: color, emissiveIntensity: 0.05, roughness: 0.3 });
    m.userData.phase = phase * 2.1 + name.length;
    materials[`${name}${phase}`] = m;
    bulbMats.push(m);
  }
}

const model = new KitAssembly(kit, materials);
scene.add(model.group);

// ── 자동 카메라: 처음엔 키트 판과 방을 같이, 완성될수록 방으로 다가감 ──
const ROOM_BOX = new THREE.Box3(new THREE.Vector3(-1.6, 0, -1.2), new THREE.Vector3(1.6, 2.3, 1.2));
const KIT_BOX = ROOM_BOX.clone().union(model.sheetBox);
const VIEW_DIR = new THREE.Vector3(0.42, 0.62, 1).normalize();
const autoCam = { on: true };
controls.addEventListener('start', () => { autoCam.on = false; });
function fitPose(box, out) {
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const vFov = (camera.fov * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const dist = sphere.radius / Math.sin(Math.min(vFov, hFov) / 2) * 0.92;
  out.target.copy(sphere.center);
  out.target.y = Math.min(out.target.y, 1.0);
  out.pos.copy(out.target).addScaledVector(VIEW_DIR, dist);
  return out;
}
const kitPose = { target: new THREE.Vector3(), pos: new THREE.Vector3() };
const roomPose = { target: new THREE.Vector3(), pos: new THREE.Vector3() };
const camPos = new THREE.Vector3(), camTarget = new THREE.Vector3();
function placeCamera(snap, dt = 1 / 60) {
  fitPose(KIT_BOX, kitPose);
  fitPose(ROOM_BOX, roomPose);
  roomPose.pos.sub(roomPose.target).multiplyScalar(0.95).add(roomPose.target);
  const b = camBlend();
  camTarget.lerpVectors(kitPose.target, roomPose.target, b);
  camPos.lerpVectors(kitPose.pos, roomPose.pos, b);
  if (snap) { controls.target.copy(camTarget); camera.position.copy(camPos); return; }
  const f = 1 - Math.exp(-dt * 3.5);
  controls.target.lerp(camTarget, f);
  camera.position.lerp(camPos, f);
}

// ── 창밖 눈 ──────────────────────────────────────────────────
const SNOW = 260;
const snowGeo = new THREE.BufferGeometry();
const snowPos = new Float32Array(SNOW * 3);
const { x: sx, y: sy, z: sz } = kit.snow;
for (let i = 0; i < SNOW; i++) {
  snowPos[i * 3] = sx[0] + Math.random() * (sx[1] - sx[0]);
  snowPos[i * 3 + 1] = sy[0] + Math.random() * (sy[1] - sy[0]);
  snowPos[i * 3 + 2] = sz[0] + Math.random() * (sz[1] - sz[0]);
}
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snowMat = new THREE.PointsMaterial({ size: 0.03, map: snowflakeTexture(), transparent: true, opacity: 0, depthWrite: false });
const snow = new THREE.Points(snowGeo, snowMat);
scene.add(snow);

// ── 후처리: 전구가 은은하게 번지도록 ──────────────────────────
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.0, 0.5, 0.85);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ── 상태 ─────────────────────────────────────────────────────
const canvas = renderer.domElement;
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
ui.netName.textContent = `${kit.code} · 부품 ${kit.parts.length}개`;

let msgTimer = 0;
function say(text, warn = false, hold = 0) {
  ui.now.textContent = text;
  ui.now.classList.toggle('warn', warn);
  msgTimer = hold ? elapsed + hold : 0;
}
const IDLE_MSG = '통통 튀는 부품을 끌어서 방 안 자리에 놓아 보세요';

function syncUI() {
  if (state.mode === 'manual') {
    ui.count.textContent = `${model.placedCount} / ${model.parts.length}`;
    return;
  }
  ui.toggle.textContent = state.dir > 0 ? '분해' : '조립';
  const k = state.time / model.duration;
  ui.scrub.value = String(Math.round(k * 1000));
  ui.readout.textContent = `${Math.round(k * 100)}%`;
  const label = model.activeLabel(state.time);
  say(label ? `지금 끼우는 부품 · ${label}` : state.time >= model.lastEnd ? '완성! 메리 크리스마스' : '키트 판에서 부품을 떼어 내는 중');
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
  if (mode === 'manual') {
    state.playing = false;
    resetManual();
  } else {
    state.time = 0;
    model.setTime(0);
    state.dir = 1;
    state.playing = true;
  }
  syncUI();
}
function resetManual() {
  model.resetManual();
  state.finishedAt = null;
  say(IDLE_MSG);
  syncUI();
}
ui.modeManual.addEventListener('click', () => setMode('manual'));
ui.modeAuto.addEventListener('click', () => setMode('auto'));
ui.reset.addEventListener('click', () => { tweens.length = 0; clearGhosts(); autoCam.on = !controls.autoRotate; resetManual(); });
ui.hint.addEventListener('click', () => {
  clearGhosts();
  const ready = model.parts.filter((p) => model.isReady(p));
  for (const p of ready) showGhost(p, 2.4);
  if (ready.length) say(`지금 끼울 수 있는 부품 · ${ready.map((p) => p.p.label).filter((v, i, a) => a.indexOf(v) === i).join(', ')}`, false, 3);
});
ui.toggle.addEventListener('click', () => { state.dir = state.dir > 0 ? -1 : 1; state.playing = true; syncUI(); });
ui.replay.addEventListener('click', () => { state.time = 0; model.setTime(0); state.dir = 1; state.playing = true; autoCam.on = !controls.autoRotate; syncUI(); });
ui.scrub.addEventListener('input', () => {
  state.playing = false;
  state.time = (Number(ui.scrub.value) / 1000) * model.duration;
  model.setTime(state.time);
  syncUI();
});
ui.speed.addEventListener('change', () => { state.speed = Number(ui.speed.value); });
ui.spin.addEventListener('change', () => { controls.autoRotate = ui.spin.checked; if (ui.spin.checked) autoCam.on = false; });

// ── 완성 위치 미리보기(고스트) ───────────────────────────────
const ghostMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false });
const ghostOkMat = new THREE.MeshBasicMaterial({ color: '#9ff0b8', transparent: true, opacity: 0.5, depthWrite: false });
const ghosts = new Map(); // part → { obj, until }
function showGhost(part, seconds = Infinity) {
  if (ghosts.has(part)) { ghosts.get(part).until = elapsed + seconds; return ghosts.get(part); }
  const g = part.obj.clone(true);
  g.traverse((o) => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; o.receiveShadow = false; } });
  g.position.copy(part.endPos);
  g.quaternion.copy(part.endQuat);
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
function removeGhost(part) {
  const e = ghosts.get(part);
  if (e) { scene.remove(e.obj); ghosts.delete(part); }
}
function clearGhosts() { for (const p of [...ghosts.keys()]) removeGhost(p); }

// ── 짧은 이동 애니메이션 ─────────────────────────────────────
const tweens = [];
function tweenTo(part, pos, quat, dur, onDone) {
  tweens.push({ part, fromPos: part.obj.position.clone(), fromQuat: part.obj.quaternion.clone(), pos, quat, t: 0, dur, onDone });
}
const busy = (part) => tweens.some((t) => t.part === part);

// ── 드래그 앤 드롭 ───────────────────────────────────────────
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let hold = null; // { part, pointerId, near, ghost, px, py }
const SNAP_PX = () => Math.max(46, Math.min(canvas.clientWidth, canvas.clientHeight) * 0.07);

function pointerToNdc(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  return r;
}
function pickPart(e) {
  pointerToNdc(e);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(model.parts.map((p) => p.obj), true);
  for (const h of hits) {
    const part = model.parts[h.object.userData.partIndex];
    if (part && !part.placed) return part;
    if (part && part.placed) return null; // 이미 끼운 부품이 앞을 가리면 무시
  }
  return null;
}

stage.addEventListener('pointerdown', (e) => {
  if (state.mode !== 'manual' || hold || e.button > 0) return;
  const part = pickPart(e);
  if (!part || busy(part)) return;
  if (!model.isReady(part)) {
    const miss = model.missing(part).map((m) => `'${m.p.label}'`).join(', ');
    say(`'${part.p.label}'은(는) ${miss}을(를) 먼저 끼워야 해요`, true, 2.5);
    e.stopPropagation();
    return;
  }
  e.stopPropagation(); // OrbitControls로 안 넘어가게
  canvas.setPointerCapture?.(e.pointerId);
  hold = { part, pointerId: e.pointerId, near: 0, ghost: showGhost(part), px: e.clientX, py: e.clientY };
  canvas.classList.add('grabbing');
  say(`'${part.p.label}' · 반투명한 자리로 가져가세요`);
}, { capture: true });

const tmpV = new THREE.Vector3();
function updateHold() {
  if (!hold) return;
  const { part } = hold;
  const r = canvas.getBoundingClientRect();
  const endC = model.endCenter(part);
  // 화면에서 목표 위치까지 거리(px)
  tmpV.copy(endC).project(camera);
  const gx = r.left + (tmpV.x + 1) / 2 * r.width, gy = r.top + (1 - tmpV.y) / 2 * r.height;
  const dpx = Math.hypot(hold.px - gx, hold.py - gy);
  const nearTarget = THREE.MathUtils.clamp(1 - (dpx - SNAP_PX()) / (r.height * 0.32), 0, 1);
  hold.near += (nearTarget - hold.near) * 0.25;
  const near = hold.near * hold.near * (3 - 2 * hold.near);
  hold.ok = dpx < SNAP_PX() * 1.3;
  setGhostOk(hold.ghost, hold.ok);

  // 들고 있는 높이: 키트 판 위 → 목표 높이로 점점
  const liftY = THREE.MathUtils.lerp(0.3 + part.laySize.y / 2 + 0.25, endC.y + 0.08, near);
  plane.constant = -liftY;
  ndc.set(((hold.px - r.left) / r.width) * 2 - 1, -((hold.py - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const p = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
  if (!p) return;
  // 가까워지면 자석처럼 살짝 끌려감
  p.lerp(endC, near * 0.35);
  p.y = liftY;
  const q = new THREE.Quaternion().slerpQuaternions(part.layQuat, part.endQuat, near);
  part.obj.quaternion.copy(q);
  part.obj.position.copy(model.posForCenter(part, p, q));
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
  if (!cancel && ok) {
    tweenTo(part, part.endPos.clone(), part.endQuat.clone(), 0.28, () => {
      part.placed = true;
      syncUI();
      if (model.placedCount === model.parts.length) {
        state.finishedAt = elapsed;
        say('완성! 메리 크리스마스');
      } else {
        say(`딸깍! '${part.p.label}' 완성`, false, 1.6);
      }
    });
  } else if (!cancel) {
    tweenTo(part, part.startPos.clone(), part.layQuat.clone(), 0.45);
    say('조금 더 가까이 놓아 보세요. 막히면 힌트를 눌러 보세요', true, 2.5);
  } else {
    part.obj.position.copy(part.startPos);
    part.obj.quaternion.copy(part.layQuat);
  }
}
const endDrag = (e) => { if (hold && e.pointerId === hold.pointerId) dropHold(e.type === 'pointercancel'); };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// ── 확대/축소 ────────────────────────────────────────────────
// OrbitControls 기본 휠 확대는 휠 값을 100×픽셀배율로 나눠서, 맥 트랙패드(작은 값이 여러 번)와
// 레티나 화면에서는 거의 움직이지 않습니다. 그래서 휠/핀치는 직접 처리하고, 커서 쪽으로 다가가게 합니다.
const zoomPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6);
function zoomBy(factor, clientX, clientY) {
  autoCam.on = false;
  const offset = camera.position.clone().sub(controls.target);
  const dist = offset.length();
  const next = THREE.MathUtils.clamp(dist * factor, controls.minDistance, controls.maxDistance);
  const applied = next / dist;
  // 커서 아래 지점 쪽으로 목표를 살짝 옮겨서 "보는 곳으로" 확대
  if (clientX != null) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.ray.intersectPlane(zoomPlane, new THREE.Vector3());
    if (hit) {
      const shift = hit.sub(controls.target).multiplyScalar(1 - applied);
      controls.target.add(shift);
      camera.position.add(shift);
    }
  }
  camera.position.copy(controls.target).addScaledVector(offset.normalize(), next);
}
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  e.stopPropagation(); // OrbitControls의 약한 기본 확대 대신
  let dy = e.deltaY;
  if (e.deltaMode === 1) dy *= 16; // 줄 단위 휠
  // 트랙패드 핀치(ctrlKey)는 값이 작아서 더 민감하게
  const k = e.ctrlKey ? 0.012 : 0.0022;
  zoomBy(Math.exp(THREE.MathUtils.clamp(dy, -120, 120) * k), e.clientX, e.clientY);
}, { capture: true, passive: false });
// 사파리 트랙패드 핀치
let gestureScale = 1;
stage.addEventListener('gesturestart', (e) => { e.preventDefault(); gestureScale = 1; });
stage.addEventListener('gesturechange', (e) => {
  e.preventDefault();
  zoomBy(gestureScale / e.scale, e.clientX, e.clientY);
  gestureScale = e.scale;
});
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

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  if (state.mode === 'auto' && state.playing) {
    state.time += dt * state.speed * state.dir;
    if (state.time >= model.duration || state.time <= 0) {
      state.time = THREE.MathUtils.clamp(state.time, 0, model.duration);
      state.playing = false;
    }
    model.setTime(state.time);
    syncUI();
  }

  if (state.mode === 'manual') {
    // 지금 집을 수 있는 부품은 키트 판 위에서 통통
    model.parts.forEach((p, i) => {
      if (model.isReady(p) && (!hold || hold.part !== p) && !busy(p)) {
        p.obj.position.y = p.startPos.y + 0.035 * (0.5 + 0.5 * Math.sin(elapsed * 4 + i));
      }
    });
    updateHold();
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt / tw.dur;
      const k = Math.min(1, tw.t);
      const e = 1 - Math.pow(1 - k, 3);
      tw.part.obj.position.lerpVectors(tw.fromPos, tw.pos, e);
      tw.part.obj.quaternion.slerpQuaternions(tw.fromQuat, tw.quat, e);
      if (k >= 1) { tweens.splice(i, 1); tw.onDone?.(); }
    }
    for (const [part, g] of ghosts) {
      if (elapsed > g.until && (!hold || hold.part !== part)) removeGhost(part);
    }
    ghostMat.opacity = 0.22 + 0.12 * Math.sin(elapsed * 5);
    if (msgTimer && elapsed > msgTimer) say(state.finishedAt != null ? '완성! 메리 크리스마스' : IDLE_MSG);
  }

  // 완성 연출: 바깥은 어두워지고, 트리와 전구가 켜지고, 창밖에 눈
  const g = glowAmount();
  const ge = g * g * (3 - 2 * g);
  sun.intensity = THREE.MathUtils.lerp(2.3, 0.75, ge);
  hemi.intensity = THREE.MathUtils.lerp(1.1, 0.45, ge);
  scene.background.lerpColors(DAY, NIGHT, ge);
  scene.fog.color.copy(scene.background);
  treeLight.intensity = 3.2 * ge;
  roomLight.intensity = 1.6 * ge;
  bloom.strength = 0.75 * ge;
  materials.star.emissiveIntensity = 0.1 + 2.2 * ge;
  for (const m of bulbMats) {
    const tw = 0.65 + 0.35 * Math.sin(elapsed * 2.4 + m.userData.phase);
    m.emissiveIntensity = 0.05 + ge * 2.6 * tw;
  }
  snowMat.opacity = 0.9 * ge;
  if (ge > 0) {
    const p = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW; i++) {
      p[i * 3 + 1] -= dt * (0.12 + (i % 7) * 0.02);
      p[i * 3 + 2] += Math.sin(elapsed + i) * dt * 0.03;
      if (p[i * 3 + 1] < sy[0]) p[i * 3 + 1] = sy[1];
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  if (autoCam.on) placeCamera(false, dt);
  controls.update();
  composer.render();
});

resize();
setMode('manual');

// 디버그/테스트용
window.kit = {
  model, state, camera, controls, placeCamera, setMode,
  hits(x, y) { pointerToNdc({ clientX: x, clientY: y }); raycaster.setFromCamera(ndc, camera); return raycaster.intersectObjects(model.parts.map((p) => p.obj), true).slice(0, 4).map((h) => model.parts[h.object.userData.partIndex].p.id + ':' + h.distance.toFixed(2) + (model.parts[h.object.userData.partIndex].placed ? '*' : '')); },
  pick(x, y) { const p = pickPart({ clientX: x, clientY: y }); return p ? p.p.id + (model.isReady(p) ? '' : ' (locked)') : null; },
  /** 부품 하나를 바로 끼움 (테스트용) */
  placeNext() {
    const p = model.parts.find((x) => model.isReady(x));
    if (!p) return null;
    p.obj.position.copy(p.endPos); p.obj.quaternion.copy(p.endQuat); p.placed = true;
    if (model.placedCount === model.parts.length) state.finishedAt = elapsed;
    syncUI();
    return p.p.id;
  },
  /** 화면 좌표: 부품의 키트 판 위치, 완성 위치 */
  screenOf(id) {
    const p = model.parts.find((x) => x.p.id === id);
    const r = canvas.getBoundingClientRect();
    const toPx = (v) => { const s = v.clone().project(camera); return [r.left + (s.x + 1) / 2 * r.width, r.top + (1 - s.y) / 2 * r.height]; };
    const start = p.obj.children[0].getWorldPosition(new THREE.Vector3());
    return { start: toPx(start), end: toPx(model.endCenter(p)) };
  },
};
