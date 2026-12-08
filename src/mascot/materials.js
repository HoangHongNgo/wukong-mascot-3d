import * as THREE from 'three';

/**
 * Creates a smooth 3-band kawaii toon gradient map so shadows stay warm,
 * bright, and creamy (never dark or muddy!).
 */
function createKawaiiToonGradient() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');

  // Soft cel-shading ramp: warm shadow (0.76) -> main midtone (0.94) -> soft highlight (1.0)
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0.0, '#c2b2a4');
  grad.addColorStop(0.38, '#ccbcb0');
  grad.addColorStop(0.46, '#f0eae4');
  grad.addColorStop(0.84, '#f7f3ef');
  grad.addColorStop(0.90, '#ffffff');
  grad.addColorStop(1.0, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

/**
 * Generates a crisp torso texture with the exact creamy oval belly patch
 * framed generously by warm chestnut brown (matching the sticker proportions!).
 */
export function createTorsoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const cx = canvas.width * 0.5;

  // Exact warm caramel-brown from reference sticker (#9e5e2e)
  ctx.fillStyle = '#9e5e2e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Crisp, perfectly symmetrical buttercream oval belly (#fddba7)
  ctx.fillStyle = '#fddba7';
  ctx.beginPath();
  ctx.ellipse(cx, 268, 96, 114, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Creates a crisp Vietnamese ticket / form checklist texture (Phiếu kiểm tra).
 */
export function createTicketTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 640);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#fff9f0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 640);

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 512, 92);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(120, 32, 272, 28, 14);
  ctx.fill();

  ctx.strokeStyle = '#ecdcc4';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 632);

  const rows = [195, 345, 495];
  rows.forEach((y, i) => {
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 9;
    ctx.lineJoin = 'round';
    ctx.strokeRect(56, y - 34, 66, 66);

    ctx.beginPath();
    ctx.strokeStyle = i < 2 ? '#22c55e' : '#f59e0b';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.moveTo(68, y - 2);
    ctx.lineTo(88, y + 18);
    ctx.lineTo(132, y - 28);
    ctx.stroke();

    ctx.strokeStyle = '#6e4a2a';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(158, y - 12);
    ctx.lineTo(436, y - 12);
    ctx.stroke();

    ctx.strokeStyle = '#c4a484';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(158, y + 22);
    ctx.lineTo(340, y + 22);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Creates a cute pastel laptop screen UI texture for "Làm việc".
 */
export function createLaptopScreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  ['#f87171', '#fbbf24', '#4ade80'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(32 + i * 24, 28, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  const lineColors = ['#38bdf8', '#fbbf24', '#4ade80', '#f472b6', '#94a3b8'];
  const lineWidths = [160, 120, 190, 140, 110];
  lineWidths.forEach((w, i) => {
    ctx.fillStyle = lineColors[i];
    ctx.beginPath();
    ctx.roundRect(36, 68 + i * 40, w, 16, 8);
    ctx.fill();
  });

  const barHeights = [72, 115, 92, 148];
  const barColors = ['#60a5fa', '#34d399', '#fbbf24', '#fb923c'];
  barHeights.forEach((h, i) => {
    ctx.fillStyle = barColors[i];
    ctx.beginPath();
    ctx.roundRect(290 + i * 46, 260 - h, 30, h, 8);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createMascotMaterials() {
  const toonGradient = createKawaiiToonGradient();
  const torsoTex = createTorsoTexture();

  return {
    toonGradient,

    // Warm deep-cocoa cartoon outline material (matches the sticker's iconic bold outline!)
    outlineCocoa: new THREE.MeshBasicMaterial({
      color: 0x43200e,
      side: THREE.BackSide
    }),

    // Solid dark-cocoa ring for inner ear border
    cocoaSolid: new THREE.MeshBasicMaterial({
      color: 0x43200e
    }),

    // Warm caramel-brown cel-shaded fur matching the sticker (#9e5e2e)
    furBrown: new THREE.MeshToonMaterial({
      color: 0xa46230,
      gradientMap: toonGradient
    }),

    // Seamless UV-mapped cel-shaded torso with buttercream belly oval
    torsoMat: new THREE.MeshToonMaterial({
      map: torsoTex,
      gradientMap: toonGradient
    }),

    // Warm buttercream-peach inner ears (#fddba7 — never washed-out white!)
    skinCream: new THREE.MeshToonMaterial({
      color: 0xfddba7,
      gradientMap: toonGradient
    }),

    // Glossy dark-cocoa button nose
    noseDark: new THREE.MeshStandardMaterial({
      color: 0x3b1c0c,
      roughness: 0.22,
      metalness: 0.05
    }),

    // Soft warm studio floor pad
    stagePad: new THREE.MeshStandardMaterial({
      color: 0xf7e7ce,
      roughness: 0.92,
      metalness: 0.0
    }),

    // Prop: Magnifying glass
    magnifierFrame: new THREE.MeshStandardMaterial({
      color: 0xeb9b28,
      roughness: 0.28,
      metalness: 0.52
    }),
    magnifierHandle: new THREE.MeshStandardMaterial({
      color: 0x5c3317,
      roughness: 0.42,
      metalness: 0.08
    }),
    magnifierGlass: new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      roughness: 0.08,
      metalness: 0.0,
      transmission: 0.62,
      transparent: true,
      opacity: 0.72
    }),

    // Prop: Laptop
    laptopBody: new THREE.MeshStandardMaterial({
      color: 0xf3eee6,
      roughness: 0.34,
      metalness: 0.32
    }),
    laptopKeys: new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.6,
      metalness: 0.1
    }),

    // Prop: Clipboard & Green Pen
    clipboardWood: new THREE.MeshStandardMaterial({
      color: 0xc68246,
      roughness: 0.62,
      metalness: 0.04
    }),
    metalSilver: new THREE.MeshStandardMaterial({
      color: 0xdbe3ec,
      roughness: 0.25,
      metalness: 0.85
    }),
    penBody: new THREE.MeshStandardMaterial({
      color: 0x22a854,
      roughness: 0.32,
      metalness: 0.18
    }),
    penTip: new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.4,
      metalness: 0.1
    }),

    // Prop: Idea lightbulb
    bulbGlass: new THREE.MeshStandardMaterial({
      color: 0xffe45c,
      emissive: 0xffb800,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.1
    }),
    bulbGlow: new THREE.MeshBasicMaterial({
      color: 0xfff3a1,
      transparent: true,
      opacity: 0.42
    })
  };
}
