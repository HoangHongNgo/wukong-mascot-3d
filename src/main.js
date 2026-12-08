import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildMascot } from './mascot/buildMascot.js';
import { MascotAnimator, ACTIVITIES, EXPRESSIONS } from './mascot/animator.js';

// ============================================================================
// 1. THREE.JS RENDERER, SCENE, CAMERA & WARM STUDIO LIGHTING
// ============================================================================
const container = document.getElementById('canvas-container');

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.1,
  60
);
camera.position.set(1.85, 1.75, 5.45);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0.36, 1.02, 0);
controls.minDistance = 2.6;
controls.maxDistance = 9.5;
controls.maxPolarAngle = Math.PI * 0.62;
controls.autoRotateSpeed = 1.6;

// Warm Kawaii Toon Studio Light Rig (soft & rich, never washed-out white!)
const hemiLight = new THREE.HemisphereLight(0xfff9f0, 0xf2d9b8, 1.2);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfffcf5, 1.15);
keyLight.position.set(3.5, 6.0, 4.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
const d = 3.0;
keyLight.shadow.camera.left = -d;
keyLight.shadow.camera.right = d;
keyLight.shadow.camera.top = d;
keyLight.shadow.camera.bottom = -d;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xffdfa8, 0.9);
rimLight.position.set(-4.2, 3.8, -3.5);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0xffe6d0, 0.5);
fillLight.position.set(-3.0, 1.6, 3.2);
scene.add(fillLight);

// Soft ground contact shadow plane
const shadowPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14),
  new THREE.ShadowMaterial({ opacity: 0.14 })
);
shadowPlane.rotation.x = -Math.PI / 2;
shadowPlane.position.y = -0.072;
shadowPlane.receiveShadow = true;
scene.add(shadowPlane);

// Ambient soft floating sparkles
const moteCount = 36;
const moteGeo = new THREE.BufferGeometry();
const motePositions = new Float32Array(moteCount * 3);
for (let i = 0; i < moteCount; i++) {
  motePositions[i * 3] = (Math.random() - 0.5) * 8.0;
  motePositions[i * 3 + 1] = Math.random() * 3.8 + 0.1;
  motePositions[i * 3 + 2] = (Math.random() - 0.5) * 6.0;
}
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
const moteMat = new THREE.PointsMaterial({
  color: 0xe6a145,
  size: 0.052,
  transparent: true,
  opacity: 0.48
});
const ambientMotes = new THREE.Points(moteGeo, moteMat);
scene.add(ambientMotes);

// ============================================================================
// 2. BUILD MASCOT & ANIMATOR
// ============================================================================
const mascot = buildMascot();
scene.add(mascot.root);

const animator = new MascotAnimator(mascot);

// Smooth Camera Preset Transitions (framed cleanly in open left-center stage)
const CAMERA_PRESETS = {
  threeQuarter: { pos: new THREE.Vector3(1.85, 1.75, 5.45), target: new THREE.Vector3(0.36, 1.02, 0) },
  front: { pos: new THREE.Vector3(0.38, 1.52, 5.55), target: new THREE.Vector3(0.38, 1.02, 0) },
  side: { pos: new THREE.Vector3(-5.45, 1.52, 0.25), target: new THREE.Vector3(0, 1.02, 0.35) },
  back: { pos: new THREE.Vector3(-0.38, 1.62, -5.55), target: new THREE.Vector3(-0.38, 1.02, 0) }
};

let cameraTransition = null;
function goToCameraPreset(key) {
  const preset = CAMERA_PRESETS[key];
  if (!preset) return;
  cameraTransition = {
    startPos: camera.position.clone(),
    endPos: preset.pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: preset.target.clone(),
    progress: 0
  };
  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cam === key);
  });
}

controls.addEventListener('start', () => {
  cameraTransition = null;
});

// ============================================================================
// 3. INTERACTIVE UI WIRING
// ============================================================================
const ACTIVITY_ICONS = {
  ready: '🐵',
  wave: '👋',
  search: '🔍',
  work: '💻',
  ticket: '📋',
  think: '💡',
  celebrate: '🎉'
};

const activityGrid = document.getElementById('activity-grid');
const expressionGrid = document.getElementById('expression-grid');
const statusSubtitle = document.getElementById('status-subtitle');

const activityOrder = ['ready', 'wave', 'search', 'work', 'ticket', 'think', 'celebrate'];

function renderUI() {
  activityGrid.innerHTML = '';
  activityOrder.forEach((id, idx) => {
    const act = ACTIVITIES[id];
    const btn = document.createElement('button');
    btn.className = `activity-card${animator.activity === id ? ' active' : ''}${id === 'celebrate' ? ' full-width' : ''}`;
    btn.dataset.act = id;
    btn.innerHTML = `
      <div class="act-top">
        <span>${ACTIVITY_ICONS[id]}</span>
        <span class="act-key">${idx + 1}</span>
      </div>
      <div class="act-name">${act.label}</div>
    `;
    btn.addEventListener('click', () => {
      animator.setActivity(id, true);
      updateActiveUI();
    });
    activityGrid.appendChild(btn);
  });

  expressionGrid.innerHTML = '';
  EXPRESSIONS.forEach((ex) => {
    const btn = document.createElement('button');
    btn.className = `expr-btn${animator.expression === ex.id ? ' active' : ''}`;
    btn.dataset.expr = ex.id;
    btn.innerHTML = `<span>${ex.emoji}</span><span>${ex.label}</span>`;
    btn.addEventListener('click', () => {
      animator.setExpression(ex.id);
      updateActiveUI();
    });
    expressionGrid.appendChild(btn);
  });
}

function updateActiveUI() {
  const act = ACTIVITIES[animator.activity];
  statusSubtitle.textContent = act ? act.subtitle : '';

  document.querySelectorAll('.activity-card').forEach((el) => {
    el.classList.toggle('active', el.dataset.act === animator.activity);
  });
  document.querySelectorAll('.expr-btn').forEach((el) => {
    el.classList.toggle('active', el.dataset.expr === animator.expression);
  });
}

renderUI();

document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => goToCameraPreset(btn.dataset.cam));
});

const btnPlay = document.getElementById('btn-play');
btnPlay.addEventListener('click', () => {
  animator.isPlaying = !animator.isPlaying;
  btnPlay.classList.toggle('active', animator.isPlaying);
  btnPlay.textContent = animator.isPlaying ? '⏸️ Đang chạy' : '▶️ Tạm dừng';
});

const btnAutoRotate = document.getElementById('btn-autorotate');
btnAutoRotate.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  btnAutoRotate.classList.toggle('active', controls.autoRotate);
});

const btnBounce = document.getElementById('btn-bounce');
btnBounce.addEventListener('click', () => {
  animator.idleBounceEnabled = !animator.idleBounceEnabled;
  btnBounce.classList.toggle('active', animator.idleBounceEnabled);
});

const btnGlow = document.getElementById('btn-glow');
btnGlow.addEventListener('click', () => {
  animator.propsGlowEnabled = !animator.propsGlowEnabled;
  btnGlow.classList.toggle('active', animator.propsGlowEnabled);
});

document.querySelectorAll('.theme-dot').forEach((dot) => {
  dot.addEventListener('click', () => {
    const theme = dot.dataset.theme;
    document.body.dataset.theme = theme;
    document.querySelectorAll('.theme-dot').forEach((d) => d.classList.toggle('active', d === dot));

    if (theme === 'night') {
      hemiLight.intensity = 0.78;
      keyLight.intensity = 1.65;
      rimLight.color.setHex(0xffc966);
      rimLight.intensity = 1.35;
      moteMat.color.setHex(0xffe56b);
      moteMat.opacity = 0.8;
    } else if (theme === 'mint') {
      hemiLight.intensity = 1.05;
      keyLight.intensity = 1.8;
      rimLight.color.setHex(0xb8f5c4);
      rimLight.intensity = 0.9;
      moteMat.color.setHex(0x6ec97a);
      moteMat.opacity = 0.5;
    } else {
      hemiLight.intensity = 1.1;
      keyLight.intensity = 1.85;
      rimLight.color.setHex(0xffdfa8);
      rimLight.intensity = 0.9;
      moteMat.color.setHex(0xe6a145);
      moteMat.opacity = 0.48;
    }
  });
});

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  const idx = parseInt(e.key, 10) - 1;
  if (idx >= 0 && idx < activityOrder.length) {
    animator.setActivity(activityOrder[idx], true);
    updateActiveUI();
  } else if (e.code === 'Space') {
    e.preventDefault();
    btnPlay.click();
  }
});

window.addEventListener('pointermove', (e) => {
  const nx = (e.clientX / window.innerWidth) * 2 - 1;
  const ny = (e.clientY / window.innerHeight) * 2 - 1;
  animator.setPointer(nx, ny);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ============================================================================
// 4. ANIMATION LOOP
// ============================================================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();

  animator.update(dt);

  if (cameraTransition) {
    cameraTransition.progress = Math.min(1, cameraTransition.progress + dt * 2.8);
    const ease = 1 - Math.pow(1 - cameraTransition.progress, 3);
    camera.position.lerpVectors(cameraTransition.startPos, cameraTransition.endPos, ease);
    controls.target.lerpVectors(cameraTransition.startTarget, cameraTransition.endTarget, ease);
    if (cameraTransition.progress >= 1) {
      cameraTransition = null;
    }
  }

  ambientMotes.rotation.y += dt * 0.04;

  controls.update();
  renderer.render(scene, camera);
}

animate();
