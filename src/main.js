import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FoldableNet } from './foldable.js';
import { cubeNet } from './nets.js';
import { paperTexture, cuttingMatTexture } from './paperTextures.js';

// ── 렌더러 / 씬 ──────────────────────────────────────────────
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#1f3f35');
scene.fog = new THREE.Fog('#1f3f35', 9, 22);

const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 100);
camera.position.set(3.4, 3.3, 4.4);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.35, -0.3);
controls.enableDamping = true;
controls.minDistance = 2.2;
controls.maxDistance = 12;
controls.maxPolarAngle = Math.PI * 0.48; // 매트 아래로는 못 내려가게
controls.autoRotateSpeed = 0.6;

// ── 조명: 하늘빛 반사광 + 그림자를 만드는 창가 햇빛 ────────────
scene.add(new THREE.HemisphereLight('#fffaf0', '#29473d', 1.1));
const sun = new THREE.DirectionalLight('#fff4e2', 2.4);
sun.position.set(-3.5, 6, 2.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -4; sun.shadow.camera.right = 4;
sun.shadow.camera.top = 4; sun.shadow.camera.bottom = -4;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 16;
sun.shadow.radius = 6;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun);
const fill = new THREE.DirectionalLight('#dbe8ff', 0.35);
fill.position.set(4, 2, -3);
scene.add(fill);

// ── 커팅 매트 ────────────────────────────────────────────────
const matTex = cuttingMatTexture();
matTex.repeat.set(6, 6);
const mat = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.92, metalness: 0 }),
);
mat.rotation.x = -Math.PI / 2;
mat.receiveShadow = true;
scene.add(mat);

// ── 종이 재질 ────────────────────────────────────────────────
const insideTex = paperTexture({ base: '#f8f7f3', seed: 3 });
const outsideTex = paperTexture({ base: '#efe9dc', fiber: 'rgba(110,90,60,0.07)', seed: 11 });
const materials = {
  inside: new THREE.MeshStandardMaterial({ map: insideTex, roughness: 0.95, side: THREE.FrontSide }),
  outside: new THREE.MeshStandardMaterial({ map: outsideTex, roughness: 0.9, side: THREE.FrontSide }),
  edge: new THREE.MeshStandardMaterial({ color: '#e6e1d4', roughness: 1 }),
  crease: new THREE.LineDashedMaterial({ color: '#8fa6b8', dashSize: 0.035, gapSize: 0.025, transparent: true, opacity: 0.9 }),
  outline: new THREE.LineBasicMaterial({ color: '#b9b2a2', transparent: true, opacity: 0.55 }),
};

const model = new FoldableNet(cubeNet, materials);
scene.add(model.group);

// ── 타임라인 재생 ─────────────────────────────────────────────
const ui = {
  toggle: document.getElementById('toggle'),
  replay: document.getElementById('replay'),
  scrub: document.getElementById('scrub'),
  speed: document.getElementById('speed'),
  spin: document.getElementById('spin'),
  readout: document.getElementById('readout'),
  netName: document.getElementById('net-name'),
};
ui.netName.textContent = `${cubeNet.code} · ${cubeNet.name} · 패널 ${cubeNet.panels.length}장`;

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { time: 0, dir: 1, playing: false, speed: 1 };

function setPlaying(dir) {
  state.dir = dir;
  state.playing = true;
  syncUI();
}
function syncUI() {
  const folded = state.dir > 0;
  ui.toggle.textContent = folded ? '펼치기' : '접기';
  ui.toggle.setAttribute('aria-pressed', String(folded));
  const k = state.time / model.duration;
  ui.scrub.value = String(Math.round(k * 1000));
  ui.readout.textContent = `${Math.round(k * 100)}%`;
}

ui.toggle.addEventListener('click', () => setPlaying(state.dir > 0 ? -1 : 1));
ui.replay.addEventListener('click', () => {
  state.time = 0;
  model.setTime(0);
  setPlaying(1);
});
ui.scrub.addEventListener('input', () => {
  state.playing = false;
  state.time = (Number(ui.scrub.value) / 1000) * model.duration;
  model.setTime(state.time);
  ui.readout.textContent = `${Math.round((state.time / model.duration) * 100)}%`;
});
ui.speed.addEventListener('change', () => { state.speed = Number(ui.speed.value); });
ui.spin.addEventListener('change', () => { controls.autoRotate = ui.spin.checked; });

// ── 루프 ─────────────────────────────────────────────────────
function resize() {
  const { clientWidth: w, clientHeight: h } = stage;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // 세로 화면에서는 조금 물러나서 전개도 전체가 보이게
  camera.fov = w / h < 0.8 ? 52 : 38;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (state.playing) {
    state.time += dt * state.speed * state.dir;
    if (state.time >= model.duration || state.time <= 0) {
      state.time = THREE.MathUtils.clamp(state.time, 0, model.duration);
      state.playing = false;
    }
    model.setTime(state.time);
    syncUI();
  }
  controls.update();
  renderer.render(scene, camera);
});

// 처음에는 펼친 상태로 잠깐 보여 준 뒤 자동으로 접습니다.
if (reduceMotion) {
  state.time = model.duration;
  model.setTime(state.time);
  syncUI();
} else {
  syncUI();
  ui.toggle.textContent = '접기';
  setTimeout(() => setPlaying(1), 900);
}

// 디버그용: 콘솔에서 window.paper.model.setTime(1.2) 처럼 써 볼 수 있습니다.
window.paper = { model, state, camera, controls };
