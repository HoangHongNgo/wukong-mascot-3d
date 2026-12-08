import * as THREE from 'three';
import {
  createMascotMaterials,
  createTicketTexture,
  createLaptopScreenTexture
} from './materials.js';
import { FaceExpressionRenderer } from './faceCanvas.js';

/**
 * Creates a smooth tapered tube along a 3D curve using a custom radius function.
 */
function createTaperedTube(curve, tubularSegments, radialSegments, radiusFn, closed = false) {
  const frames = curve.computeFrenetFrames(tubularSegments, closed);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    const normal = frames.normals[i];
    const binormal = frames.binormals[i];
    const r = radiusFn(u);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      N.x = cos * normal.x + sin * binormal.x;
      N.y = cos * normal.y + sin * binormal.y;
      N.z = cos * normal.z + sin * binormal.z;
      N.normalize();

      vertex.x = P.x + r * N.x;
      vertex.y = P.y + r * N.y;
      vertex.z = P.z + r * N.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(u, j / radialSegments);
    }
  }

  for (let j = 1; j <= tubularSegments; j++) {
    for (let i = 1; i <= radialSegments; i++) {
      const a = (radialSegments + 1) * (j - 1) + (i - 1);
      const b = (radialSegments + 1) * j + (i - 1);
      const c = (radialSegments + 1) * j + i;
      const d = (radialSegments + 1) * (j - 1) + i;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper to create a 4-pointed stylized star geometry for celebration VFX.
 */
function createStarMesh(radius, thickness, material) {
  const shape = new THREE.Shape();
  const inner = radius * 0.3;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? radius : inner;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.4,
    bevelSize: thickness * 0.35,
    bevelSegments: 2
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

/**
 * Evaluates the exact sculpted kawaii baby-monkey head surface for a unit direction.
 */
function evaluateKawaiiHeadPoint(nx, ny, nz, baseRadius = 0.59) {
  let x = nx * baseRadius * 1.09;
  let y = ny * baseRadius * 0.96;
  let z = nz * baseRadius * 0.97;

  // Soft chubby lower cheeks on front lower face
  if (nz > -0.1) {
    const frontFactor = Math.max(0, nz);
    const cheekY = Math.exp(-Math.pow((ny + 0.24) / 0.36, 2));
    const cheekX = Math.exp(-Math.pow((Math.abs(nx) - 0.54) / 0.36, 2));
    x += Math.sign(nx) * frontFactor * cheekY * cheekX * 0.04;
    z += frontFactor * cheekY * Math.exp(-Math.pow(nx / 0.72, 2)) * 0.025;
  }

  return new THREE.Vector3(x, y, z);
}

/**
 * Builds a single seamless one-piece plush limb geometry (ZERO notches/segments!)
 * Profile runs strictly BOTTOM-to-TOP so Three.js LatheGeometry winding & normals point OUTWARD.
 */
function createSeamlessLimbGeo(topR, midR, botR, length) {
  const pts = [];
  const steps = 20;
  // 1. Rounded bottom paw cap (from bottom pole up to y = -length)
  for (let i = 0; i <= 8; i++) {
    const ang = (i / 8) * (Math.PI / 2);
    const r = Math.max(0.001, Math.sin(ang) * botR);
    const y = -length - Math.cos(ang) * botR * 0.85;
    pts.push(new THREE.Vector2(r, y));
  }
  // 2. Smooth continuous shaft from bottom (-length) up to pivot (y = 0)
  for (let i = 1; i <= steps; i++) {
    const t = 1 - i / steps; // 1 at bottom -> 0 at top
    const y = -t * length;
    const r = (1 - t) * (1 - t) * topR + 2 * (1 - t) * t * midR + t * t * botR;
    pts.push(new THREE.Vector2(r, y));
  }
  // 3. Rounded top shoulder/hip hemisphere cap (from y = 0 up to top pole)
  for (let i = 1; i <= 8; i++) {
    const ang = (i / 8) * (Math.PI / 2);
    const r = Math.max(0.001, Math.cos(ang) * topR);
    const y = Math.sin(ang) * topR;
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a uniform-thickness inverted-hull 3D cartoon outline mesh by offsetting
 * every vertex outward along its smooth normal (exact kawaii sticker line art!).
 */
function createOutlineMesh(sourceGeo, thickness, outlineMat) {
  const geo = sourceGeo.clone();
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      pos.getX(i) + norm.getX(i) * thickness,
      pos.getY(i) + norm.getY(i) * thickness,
      pos.getZ(i) + norm.getZ(i) * thickness
    );
  }
  const outline = new THREE.Mesh(geo, outlineMat);
  outline.castShadow = false;
  outline.receiveShadow = false;
  return outline;
}

/**
 * Builds the 3D Kawaii Brown Monkey Mascot (seamless toon-sticker style) and all props.
 */
export function buildMascot() {
  const mats = createMascotMaterials();
  const faceRenderer = new FaceExpressionRenderer();

  const root = new THREE.Group();
  root.name = 'MascotRoot';

  // =========================================================================
  // 1. SOFT STUDIO FLOOR PAD
  // =========================================================================
  const stageGroup = new THREE.Group();
  stageGroup.name = 'StageGroup';
  root.add(stageGroup);

  const stagePad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.02, 0.06, 48),
    mats.stagePad
  );
  stagePad.position.y = -0.03;
  stagePad.receiveShadow = true;
  stageGroup.add(stagePad);

  // =========================================================================
  // 2. CHARACTER ROOT (Feet rest cleanly on studio floor at y = 0.0)
  // =========================================================================
  const characterRoot = new THREE.Group();
  characterRoot.position.y = 0.026;
  root.add(characterRoot);

  const bodyGroup = new THREE.Group();
  characterRoot.add(bodyGroup);

  // -------------------------------------------------------------------------
  // ONE-PIECE SEAMLESS CHUBBY LEGS WITH KAWAII COCOA OUTLINE
  // -------------------------------------------------------------------------
  const legGeo = createSeamlessLimbGeo(0.122, 0.118, 0.112, 0.17);
  const legOutlineGeo = createOutlineMesh(legGeo, 0.022, mats.outlineCocoa).geometry;

  function createLeg(isLeft) {
    const xSign = isLeft ? 1 : -1;
    const hipPivot = new THREE.Group();
    hipPivot.position.set(xSign * 0.165, 0.26, 0.01);

    const legMesh = new THREE.Mesh(legGeo, mats.furBrown);
    legMesh.scale.set(1.02, 1.0, 1.12);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    hipPivot.add(legMesh);

    const legOutline = new THREE.Mesh(legOutlineGeo, mats.outlineCocoa);
    legOutline.scale.copy(legMesh.scale);
    hipPivot.add(legOutline);

    return { hipPivot };
  }

  const leftLeg = createLeg(true);
  const rightLeg = createLeg(false);
  bodyGroup.add(leftLeg.hipPivot, rightLeg.hipPivot);

  // -------------------------------------------------------------------------
  // SEAMLESS PEAR-SHAPED PLUSH TORSO WITH RAZOR-CLEAN UV-PAINTED BELLY OVAL
  // -------------------------------------------------------------------------
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.28, 0);
  bodyGroup.add(torsoGroup);

  // Sculpted SphereGeometry (phiStart = -PI/2 -> u=0.5 is dead-center +Z!)
  const torsoGeo = new THREE.SphereGeometry(0.36, 48, 36, -Math.PI / 2, Math.PI * 2);
  const tPos = torsoGeo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < tPos.count; i++) {
    v.set(tPos.getX(i), tPos.getY(i), tPos.getZ(i));
    const ny = v.y / 0.36; // -1 (bottom) to +1 (top)
    // Soft pear-shaped kawaii baby-monkey silhouette (plumper bottom, narrower shoulders)
    const widthProfile = 1.06 - ny * 0.16 - ny * ny * 0.04;
    const depthProfile = 0.92 - ny * 0.10;
    tPos.setXYZ(i, v.x * widthProfile, v.y * 0.96, v.z * depthProfile);
  }
  torsoGeo.computeVertexNormals();

  const torsoMesh = new THREE.Mesh(torsoGeo, mats.torsoMat);
  torsoMesh.position.set(0, 0.24, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  const torsoOutline = createOutlineMesh(torsoGeo, 0.024, mats.outlineCocoa);
  torsoOutline.position.copy(torsoMesh.position);
  torsoGroup.add(torsoOutline);

  // -------------------------------------------------------------------------
  // PLAYFUL CURLY BROWN MONKEY TAIL (Matching reference J/S-curl!)
  // -------------------------------------------------------------------------
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.07, -0.26);
  torsoGroup.add(tailGroup);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.24, -0.04, -0.16),
    new THREE.Vector3(0.52, 0.08, -0.14),
    new THREE.Vector3(0.56, 0.38, -0.09),
    new THREE.Vector3(0.68, 0.56, -0.05),
    new THREE.Vector3(0.84, 0.48, -0.04),
    new THREE.Vector3(0.81, 0.36, -0.04)
  ]);
  const tailGeo = createTaperedTube(tailCurve, 44, 16, (u) => {
    return 0.062 - u * 0.006 + Math.sin(u * Math.PI) * 0.008;
  });
  const tailMesh = new THREE.Mesh(tailGeo, mats.furBrown);
  tailMesh.castShadow = true;
  tailGroup.add(tailMesh);
  tailGroup.add(createOutlineMesh(tailGeo, 0.020, mats.outlineCocoa));

  const tailTipGeo = new THREE.SphereGeometry(0.056, 16, 14);
  const tailTip = new THREE.Mesh(tailTipGeo, mats.furBrown);
  tailTip.position.set(0.81, 0.36, -0.04);
  tailTip.castShadow = true;
  tailGroup.add(tailTip);

  const tailTipOutline = createOutlineMesh(tailTipGeo, 0.020, mats.outlineCocoa);
  tailTipOutline.position.copy(tailTip.position);
  tailGroup.add(tailTipOutline);

  // -------------------------------------------------------------------------
  // ONE-PIECE SEAMLESS PLUSH ARMS WITH KAWAII COCOA OUTLINE
  // -------------------------------------------------------------------------
  const armGeo = createSeamlessLimbGeo(0.114, 0.102, 0.096, 0.26);
  const armOutlineGeo = createOutlineMesh(armGeo, 0.022, mats.outlineCocoa).geometry;

  function createArm(isLeft) {
    const xSign = isLeft ? 1 : -1;
    const armPivot = new THREE.Group();
    // Soft low kawaii shoulder placement (no high boxy pegs, cleanly clear of belly!)
    armPivot.position.set(xSign * 0.295, 0.39, 0.03);

    const armMesh = new THREE.Mesh(armGeo, mats.furBrown);
    armMesh.castShadow = true;
    armMesh.receiveShadow = true;
    armPivot.add(armMesh);

    const armOutline = new THREE.Mesh(armOutlineGeo, mats.outlineCocoa);
    armPivot.add(armOutline);

    // Exact grip socket at the rounded paw tip for Magnifying Glass, Pen, or Clipboard
    const propSocket = new THREE.Group();
    propSocket.position.set(0, -0.30, 0.055);
    armPivot.add(propSocket);

    return { armPivot, propSocket };
  }

  const leftArm = createArm(true);
  const rightArm = createArm(false);
  torsoGroup.add(leftArm.armPivot, rightArm.armPivot);

  // -------------------------------------------------------------------------
  // BIG ADORABLE KAWAII HEAD, SOFT TWIN HAIR TUFTS & LARGE ROUND EARS
  // -------------------------------------------------------------------------
  const headGroup = new THREE.Group();
  // Cozy lower chibi head placement matching the huggable sticker silhouette
  headGroup.position.set(0, 0.52, 0.02);
  torsoGroup.add(headGroup);

  const headCenterY = 0.52;

  const headGeo = new THREE.SphereGeometry(0.59, 64, 48, -Math.PI / 2, Math.PI * 2);
  const headPos = headGeo.attributes.position;
  const dir = new THREE.Vector3();
  for (let i = 0; i < headPos.count; i++) {
    dir.set(headPos.getX(i), headPos.getY(i), headPos.getZ(i)).normalize();
    const pt = evaluateKawaiiHeadPoint(dir.x, dir.y, dir.z, 0.59);
    headPos.setXYZ(i, pt.x, pt.y, pt.z);
  }
  headGeo.computeVertexNormals();

  const headMat = new THREE.MeshToonMaterial({
    map: faceRenderer.texture,
    gradientMap: mats.toonGradient
  });

  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.position.set(0, headCenterY, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  const headOutline = createOutlineMesh(headGeo, 0.026, mats.outlineCocoa);
  headOutline.position.copy(headMesh.position);
  headGroup.add(headOutline);

  // Tiny glossy dark-cocoa button nose tucked tightly between the lower eyes
  const noseDir = new THREE.Vector3(0, -0.175, 0.985).normalize();
  const noseSurface = evaluateKawaiiHeadPoint(noseDir.x, noseDir.y, noseDir.z, 0.59);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 18, 14), mats.noseDark);
  nose.position.set(0, headCenterY + noseSurface.y, noseSurface.z + 0.008);
  nose.scale.set(1.26, 0.84, 0.66);
  headGroup.add(nose);

  // Two plump, soft-tipped cute brown hair tufts with crisp cocoa outline!
  const mainTuftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.01, headCenterY + 0.45, 0.01),
    new THREE.Vector3(0.0, headCenterY + 0.58, 0.02),
    new THREE.Vector3(0.03, headCenterY + 0.67, 0.02)
  ]);
  const mainTuftGeo = createTaperedTube(
    mainTuftCurve,
    22,
    14,
    (u) => 0.105 * Math.pow(1 - u * 0.82, 1.15) + 0.018
  );
  const mainTuft = new THREE.Mesh(mainTuftGeo, mats.furBrown);
  const mainTuftOutline = createOutlineMesh(mainTuftGeo, 0.020, mats.outlineCocoa);

  const mainTuftCapGeo = new THREE.SphereGeometry(0.032, 12, 12);
  const mainTuftCap = new THREE.Mesh(mainTuftCapGeo, mats.furBrown);
  mainTuftCap.position.set(0.03, headCenterY + 0.67, 0.02);
  const mainTuftCapOutline = createOutlineMesh(mainTuftCapGeo, 0.020, mats.outlineCocoa);
  mainTuftCapOutline.position.copy(mainTuftCap.position);

  const sideTuftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.07, headCenterY + 0.45, 0.02),
    new THREE.Vector3(-0.11, headCenterY + 0.55, 0.02),
    new THREE.Vector3(-0.14, headCenterY + 0.61, 0.02)
  ]);
  const sideTuftGeo = createTaperedTube(
    sideTuftCurve,
    18,
    14,
    (u) => 0.082 * Math.pow(1 - u * 0.80, 1.15) + 0.016
  );
  const sideTuft = new THREE.Mesh(sideTuftGeo, mats.furBrown);
  const sideTuftOutline = createOutlineMesh(sideTuftGeo, 0.018, mats.outlineCocoa);

  const sideTuftCapGeo = new THREE.SphereGeometry(0.028, 12, 12);
  const sideTuftCap = new THREE.Mesh(sideTuftCapGeo, mats.furBrown);
  sideTuftCap.position.set(-0.14, headCenterY + 0.61, 0.02);
  const sideTuftCapOutline = createOutlineMesh(sideTuftCapGeo, 0.018, mats.outlineCocoa);
  sideTuftCapOutline.position.copy(sideTuftCap.position);

  mainTuft.castShadow = true;
  sideTuft.castShadow = true;
  headGroup.add(
    mainTuft,
    mainTuftOutline,
    mainTuftCap,
    mainTuftCapOutline,
    sideTuft,
    sideTuftOutline,
    sideTuftCap,
    sideTuftCapOutline
  );

  // Large adorable round ears with crisp cocoa outer outline & inner-ear border (matching sticker!)
  const outerEarGeo = new THREE.SphereGeometry(0.255, 28, 22);
  const outerEarOutlineGeo = createOutlineMesh(outerEarGeo, 0.024, mats.outlineCocoa).geometry;
  const innerEarBorderGeo = new THREE.SphereGeometry(0.168, 24, 18);
  const innerEarGeo = new THREE.SphereGeometry(0.146, 24, 18);

  function createEar(isLeft) {
    const xSign = isLeft ? 1 : -1;
    const earGroup = new THREE.Group();
    earGroup.position.set(xSign * 0.63, headCenterY + 0.02, -0.02);
    earGroup.rotation.y = xSign * 0.16;
    earGroup.rotation.z = -xSign * 0.06;

    const outerEar = new THREE.Mesh(outerEarGeo, mats.furBrown);
    outerEar.scale.set(0.94, 1.0, 0.42);
    outerEar.castShadow = true;
    outerEar.receiveShadow = true;
    earGroup.add(outerEar);

    const outerOutline = new THREE.Mesh(outerEarOutlineGeo, mats.outlineCocoa);
    outerOutline.scale.copy(outerEar.scale);
    earGroup.add(outerOutline);

    // Bold cocoa inner-ear border ring (iconic sticker detail!)
    const innerBorder = new THREE.Mesh(innerEarBorderGeo, mats.cocoaSolid);
    innerBorder.position.set(0, -0.004, 0.068);
    innerBorder.scale.set(0.88, 0.94, 0.24);
    earGroup.add(innerBorder);

    const innerEar = new THREE.Mesh(innerEarGeo, mats.skinCream);
    innerEar.position.set(0, -0.004, 0.078);
    innerEar.scale.set(0.88, 0.94, 0.24);
    earGroup.add(innerEar);

    return earGroup;
  }
  headGroup.add(createEar(true), createEar(false));

  // =========================================================================
  // 3. INTERACTIVE 3D ACTIVITY PROPS
  // =========================================================================

  // 3a. MAGNIFYING GLASS (For "Tìm kiếm")
  const magnifierGroup = new THREE.Group();
  magnifierGroup.scale.setScalar(0.0001);
  bodyGroup.add(magnifierGroup);

  const magHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.044, 0.34, 16),
    mats.magnifierHandle
  );
  magHandle.position.y = -0.11;
  magHandle.castShadow = true;
  magnifierGroup.add(magHandle);

  const magCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.046, 0.06, 16),
    mats.magnifierFrame
  );
  magCollar.position.y = 0.07;
  magnifierGroup.add(magCollar);

  const magRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.20, 0.034, 16, 36),
    mats.magnifierFrame
  );
  magRim.position.y = 0.29;
  magRim.castShadow = true;
  magnifierGroup.add(magRim);

  const magLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.185, 0.02, 32),
    mats.magnifierGlass
  );
  magLens.rotation.x = Math.PI / 2;
  magLens.position.y = 0.29;
  magnifierGroup.add(magLens);

  // 3b. MINI PASTEL 3D LAPTOP (For "Làm việc")
  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(0, 0.44, 0.62);
  laptopGroup.scale.setScalar(0.0001);
  bodyGroup.add(laptopGroup);

  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.036, 0.44), mats.laptopBody);
  laptopBase.castShadow = true;
  laptopBase.receiveShadow = true;
  laptopGroup.add(laptopBase);

  const keyboardPad = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.012, 0.24), mats.laptopKeys);
  keyboardPad.position.set(0, 0.022, -0.02);
  laptopGroup.add(keyboardPad);

  const laptopLidGroup = new THREE.Group();
  laptopLidGroup.position.set(0, 0.018, 0.21);
  laptopLidGroup.rotation.x = -0.26;
  laptopGroup.add(laptopLidGroup);

  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.028), mats.laptopBody);
  lidBack.position.set(0, 0.22, 0);
  lidBack.castShadow = true;
  laptopLidGroup.add(lidBack);

  const screenMat = new THREE.MeshBasicMaterial({ map: createLaptopScreenTexture() });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.37), screenMat);
  screenMesh.position.set(0, 0.22, -0.016);
  screenMesh.rotation.y = Math.PI;
  laptopLidGroup.add(screenMesh);

  const lidLogo = new THREE.Mesh(new THREE.CircleGeometry(0.055, 20), mats.magnifierFrame);
  lidLogo.position.set(0, 0.22, 0.016);
  laptopLidGroup.add(lidLogo);

  // 3c. TICKET CLIPBOARD & GREEN PEN (For "Kiểm tra phiếu")
  const ticketGroup = new THREE.Group();
  ticketGroup.rotation.set(-0.08, -0.28, -0.04);
  ticketGroup.scale.setScalar(0.0001);
  bodyGroup.add(ticketGroup);

  const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.026), mats.clipboardWood);
  boardMesh.castShadow = true;
  ticketGroup.add(boardMesh);

  const ticketPaperMat = new THREE.MeshStandardMaterial({
    map: createTicketTexture(),
    roughness: 0.72,
    metalness: 0.0
  });
  const ticketPaper = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 0.59), ticketPaperMat);
  ticketPaper.position.set(0, -0.01, 0.015);
  ticketGroup.add(ticketPaper);

  const metalClip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.042), mats.metalSilver);
  metalClip.position.set(0, 0.31, 0.012);
  ticketGroup.add(metalClip);

  const penGroup = new THREE.Group();
  penGroup.scale.setScalar(0.0001);
  bodyGroup.add(penGroup);

  const penBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 16), mats.penBody);
  penBarrel.castShadow = true;
  penGroup.add(penBarrel);

  const penCone = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 16), mats.penTip);
  penCone.position.y = 0.255;
  penGroup.add(penCone);

  const penNib = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.032, 12), mats.noseDark);
  penNib.position.y = 0.305;
  penGroup.add(penNib);

  // 3d. GLOWING IDEA LIGHTBULB (For "Suy nghĩ")
  const ideaGroup = new THREE.Group();
  ideaGroup.position.set(0.38, 1.98, 0.14);
  ideaGroup.scale.setScalar(0.0001);
  bodyGroup.add(ideaGroup);

  const bulbSphere = new THREE.Mesh(new THREE.SphereGeometry(0.15, 22, 18), mats.bulbGlass);
  bulbSphere.position.y = 0.08;
  ideaGroup.add(bulbSphere);

  const bulbNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.065, 0.11, 16), mats.bulbGlass);
  bulbNeck.position.y = -0.04;
  ideaGroup.add(bulbNeck);

  const bulbBase = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.08, 16), mats.metalSilver);
  bulbBase.position.y = -0.12;
  ideaGroup.add(bulbBase);

  const bulbHalo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), mats.bulbGlow);
  bulbHalo.position.y = 0.08;
  ideaGroup.add(bulbHalo);

  // 3e. CELEBRATION SPARKLE STARS (For "Ăn mừng")
  const celebrateVfxGroup = new THREE.Group();
  celebrateVfxGroup.visible = false;
  root.add(celebrateVfxGroup);

  const starGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffd233,
    emissive: 0xffa800,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.5
  });
  const starCoralMat = new THREE.MeshStandardMaterial({
    color: 0xff7b73,
    emissive: 0xf45b52,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.2
  });

  const celebrateStars = [];
  const starConfigs = [
    { pos: [-1.10, 1.85, 0.15], r: 0.16, mat: starGoldMat },
    { pos: [-1.25, 1.32, 0.22], r: 0.12, mat: starCoralMat },
    { pos: [-0.82, 2.22, -0.08], r: 0.10, mat: starCoralMat },
    { pos: [1.12, 1.82, 0.16], r: 0.16, mat: starCoralMat },
    { pos: [1.26, 1.30, 0.20], r: 0.13, mat: starGoldMat },
    { pos: [0.85, 2.24, -0.05], r: 0.11, mat: starGoldMat }
  ];
  starConfigs.forEach((cfg, idx) => {
    const s = createStarMesh(cfg.r, 0.026, cfg.mat);
    s.position.set(...cfg.pos);
    s.userData = { basePos: new THREE.Vector3(...cfg.pos), phase: idx * 1.1 };
    celebrateVfxGroup.add(s);
    celebrateStars.push(s);
  });

  return {
    root,
    stageGroup,
    characterRoot,
    bodyGroup,
    torsoGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    tailGroup,
    props: {
      magnifierGroup,
      laptopGroup,
      ticketGroup,
      penGroup,
      ideaGroup,
      bulbHalo
    },
    vfx: {
      celebrateVfxGroup,
      celebrateStars
    },
    faceRenderer,
    materials: mats
  };
}
