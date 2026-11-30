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
controls.minDistance = 2;
controls.maxDistance = 18;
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
function placeCamera(snap) {
  fitPose(KIT_BOX, kitPose);
  fitPose(ROOM_BOX, roomPose);
  roomPose.pos.sub(roomPose.target).multiplyScalar(0.95).add(roomPose.target);
  const a = model.lastEnd * 0.72;
  let b = THREE.MathUtils.clamp((state.time - a) / (model.duration - a), 0, 1);
  b = b * b * (3 - 2 * b);
  camTarget.lerpVectors(kitPose.target, roomPose.target, b);
  camPos.lerpVectors(kitPose.pos, roomPose.pos, b);
  if (snap) { controls.target.copy(camTarget); camera.position.copy(camPos); return; }
  controls.target.lerp(camTarget, 0.06);
  camera.position.lerp(camPos, 0.06);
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

// ── UI ───────────────────────────────────────────────────────
const ui = {
  toggle: document.getElementById('toggle'),
  replay: document.getElementById('replay'),
  scrub: document.getElementById('scrub'),
  speed: document.getElementById('speed'),
  spin: document.getElementById('spin'),
  readout: document.getElementById('readout'),
  netName: document.getElementById('net-name'),
  now: document.getElementById('now'),
};
ui.netName.textContent = `${kit.code} · 부품 ${kit.parts.length}개`;

const state = { time: 0, dir: 1, playing: false, speed: 1 };
function syncUI() {
  const forward = state.dir > 0;
  ui.toggle.textContent = forward ? '분해' : '조립';
  const k = state.time / model.duration;
  ui.scrub.value = String(Math.round(k * 1000));
  ui.readout.textContent = `${Math.round(k * 100)}%`;
  const label = model.activeLabel(state.time);
  ui.now.textContent = label ? `지금 끼우는 부품 · ${label}` : state.time >= model.lastEnd ? '완성! 메리 크리스마스' : '키트 판에서 부품을 떼어 내는 중';
}
function play(dir) { state.dir = dir; state.playing = true; syncUI(); }
ui.toggle.addEventListener('click', () => play(state.dir > 0 ? -1 : 1));
ui.replay.addEventListener('click', () => { state.time = 0; model.setTime(0); autoCam.on = !controls.autoRotate; play(1); });
ui.scrub.addEventListener('input', () => {
  state.playing = false;
  state.time = (Number(ui.scrub.value) / 1000) * model.duration;
  model.setTime(state.time);
  ui.readout.textContent = `${Math.round((state.time / model.duration) * 100)}%`;
  syncUI();
});
ui.speed.addEventListener('change', () => { state.speed = Number(ui.speed.value); });
ui.spin.addEventListener('change', () => { controls.autoRotate = ui.spin.checked; if (ui.spin.checked) autoCam.on = false; });

// ── 루프 ─────────────────────────────────────────────────────
function resize() {
  const { clientWidth: w, clientHeight: h } = stage;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 58 : 36;
  camera.updateProjectionMatrix();
  if (typeof placeCamera === 'function' && autoCam.on) placeCamera(true);
}
new ResizeObserver(resize).observe(stage);
resize();

const clock = new THREE.Clock();
let elapsed = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  if (state.playing) {
    state.time += dt * state.speed * state.dir;
    if (state.time >= model.duration || state.time <= 0) {
      state.time = THREE.MathUtils.clamp(state.time, 0, model.duration);
      state.playing = false;
    }
    model.setTime(state.time);
    syncUI();
  }

  // 완성 연출: 바깥은 어두워지고, 트리와 전구가 켜지고, 창밖에 눈
  const g = model.glow(state.time);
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

  if (autoCam.on) placeCamera(false);
  controls.update();
  composer.render();
});

// 처음엔 키트 판 상태로 잠깐 보여 준 뒤 조립 시작
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  state.time = model.duration;
  model.setTime(state.time);
  syncUI();
} else {
  syncUI();
  ui.toggle.textContent = '조립';
  setTimeout(() => play(1), 1000);
}

window.kit = { model, state, camera, controls, placeCamera };
