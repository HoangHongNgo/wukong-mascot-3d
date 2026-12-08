import * as THREE from 'three';

const lerp = THREE.MathUtils.lerp;

export const ACTIVITIES = {
  ready: {
    id: 'ready',
    label: 'Sẵn sàng',
    subtitle: 'Tươi cười rạng rỡ, sẵn sàng hỗ trợ',
    defaultExpression: 'happy'
  },
  wave: {
    id: 'wave',
    label: 'Vẫy tay chào',
    subtitle: 'Giơ tay vẫy chào thân thiện cực dễ thương',
    defaultExpression: 'happy'
  },
  search: {
    id: 'search',
    label: 'Tìm kiếm',
    subtitle: 'Cầm kính lúp soi tìm thông tin chi tiết',
    defaultExpression: 'curious'
  },
  work: {
    id: 'work',
    label: 'Làm việc',
    subtitle: 'Gõ máy tính chăm chỉ xử lý công việc',
    defaultExpression: 'focused'
  },
  ticket: {
    id: 'ticket',
    label: 'Kiểm tra phiếu',
    subtitle: 'Rà soát & đánh dấu từng mục trên phiếu',
    defaultExpression: 'curious'
  },
  think: {
    id: 'think',
    label: 'Suy nghĩ',
    subtitle: 'Đang tư duy tìm ra ý tưởng tuyệt vời',
    defaultExpression: 'thinking'
  },
  celebrate: {
    id: 'celebrate',
    label: 'Ăn mừng',
    subtitle: 'Nhảy cao hân hoan hoàn thành xuất sắc!',
    defaultExpression: 'celebrate'
  }
};

export const EXPRESSIONS = [
  { id: 'happy', label: 'Vui vẻ', emoji: '😄' },
  { id: 'focused', label: 'Tập trung', emoji: '🧐' },
  { id: 'curious', label: 'Tò mò', emoji: '😮' },
  { id: 'thinking', label: 'Suy tư', emoji: '🤔' },
  { id: 'celebrate', label: 'Hân hoan', emoji: '🤩' },
  { id: 'confident', label: 'Tự tin', emoji: '😊' },
  { id: 'wink', label: 'Nháy mắt', emoji: '😉' }
];

const UP_AXIS = new THREE.Vector3(0, 1, 0);

export class MascotAnimator {
  constructor(mascot) {
    this.m = mascot;
    this.activity = 'wave';
    this.expression = 'happy';
    this.isPlaying = true;
    this.idleBounceEnabled = true;
    this.propsGlowEnabled = true;

    this.time = 0;
    this.blinkTimer = 2.6;
    this.blinkValue = 0;
    this.pointerX = 0;
    this.pointerY = 0;

    this._vRight = new THREE.Vector3();
    this._vLeft = new THREE.Vector3();
    this._vDir = new THREE.Vector3();
    this._qTarget = new THREE.Quaternion();
  }

  setActivity(activityId, syncExpression = true) {
    if (!ACTIVITIES[activityId]) return;
    this.activity = activityId;
    if (syncExpression) {
      this.expression = ACTIVITIES[activityId].defaultExpression;
    }
  }

  setExpression(expressionId) {
    this.expression = expressionId;
  }

  setPointer(nx, ny) {
    this.pointerX = THREE.MathUtils.clamp(nx, -1, 1);
    this.pointerY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  update(dt) {
    const safeDt = Math.min(dt, 0.05);
    if (this.isPlaying) {
      this.time += safeDt;
    }

    const t = this.time;
    const damp = 1 - Math.exp(-9.5 * safeDt);
    const fastDamp = 1 - Math.exp(-16.0 * safeDt);

    // 1. Natural Blinking
    this.blinkTimer -= safeDt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.6 + Math.random() * 2.5;
    }
    this.blinkValue = this.blinkTimer < 0.14 ? 1 : 0;

    // 2. Eye look tracking
    let lookX = this.pointerX * 0.5;
    let lookY = -this.pointerY * 0.35;
    if (this.activity === 'search') {
      lookX = Math.sin(t * 2.4) * 0.72 - 0.15;
      lookY = 0.14;
    } else if (this.activity === 'work') {
      lookX = Math.sin(t * 5.0) * 0.25;
      lookY = 0.42;
    } else if (this.activity === 'ticket') {
      lookX = 0.62;
      lookY = 0.18;
    } else if (this.activity === 'think') {
      lookX = 0.45;
      lookY = -0.42;
    }
    this.m.faceRenderer.setState(this.expression, this.blinkValue, lookX, lookY);

    // 3. Compute Pose Targets
    const target = this._computePoseTargets(this.activity, t);

    const {
      bodyGroup,
      torsoGroup,
      headGroup,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      tailGroup,
      props,
      vfx
    } = this.m;

    const bounce = this.idleBounceEnabled && this.activity !== 'celebrate'
      ? Math.abs(Math.sin(t * 2.6)) * 0.022
      : 0;

    bodyGroup.position.x = lerp(bodyGroup.position.x, target.bodyX, damp);
    bodyGroup.position.y = lerp(bodyGroup.position.y, target.bodyY + bounce, damp);
    bodyGroup.position.z = lerp(bodyGroup.position.z, target.bodyZ, damp);
    bodyGroup.rotation.x = lerp(bodyGroup.rotation.x, target.bodyRotX, damp);
    bodyGroup.rotation.y = lerp(bodyGroup.rotation.y, target.bodyRotY, damp);
    bodyGroup.rotation.z = lerp(bodyGroup.rotation.z, target.bodyRotZ, damp);

    torsoGroup.rotation.x = lerp(torsoGroup.rotation.x, target.torsoRotX, damp);
    torsoGroup.rotation.y = lerp(torsoGroup.rotation.y, target.torsoRotY, damp);
    torsoGroup.rotation.z = lerp(torsoGroup.rotation.z, target.torsoRotZ, damp);

    headGroup.rotation.x = lerp(headGroup.rotation.x, target.headRotX, damp);
    headGroup.rotation.y = lerp(headGroup.rotation.y, target.headRotY, damp);
    headGroup.rotation.z = lerp(headGroup.rotation.z, target.headRotZ, damp);

    // Seamless One-Piece Arms
    leftArm.armPivot.rotation.x = lerp(leftArm.armPivot.rotation.x, target.lArmX, damp);
    leftArm.armPivot.rotation.y = lerp(leftArm.armPivot.rotation.y, target.lArmY, damp);
    leftArm.armPivot.rotation.z = lerp(leftArm.armPivot.rotation.z, target.lArmZ, damp);

    rightArm.armPivot.rotation.x = lerp(rightArm.armPivot.rotation.x, target.rArmX, damp);
    rightArm.armPivot.rotation.y = lerp(rightArm.armPivot.rotation.y, target.rArmY, damp);
    rightArm.armPivot.rotation.z = lerp(rightArm.armPivot.rotation.z, target.rArmZ, damp);

    // Seamless One-Piece Legs
    leftLeg.hipPivot.rotation.x = lerp(leftLeg.hipPivot.rotation.x, target.lHipX, damp);
    leftLeg.hipPivot.rotation.z = lerp(leftLeg.hipPivot.rotation.z, target.lHipZ, damp);

    rightLeg.hipPivot.rotation.x = lerp(rightLeg.hipPivot.rotation.x, target.rHipX, damp);
    rightLeg.hipPivot.rotation.z = lerp(rightLeg.hipPivot.rotation.z, target.rHipZ, damp);

    // Curly Tail wag
    tailGroup.rotation.x = lerp(tailGroup.rotation.x, target.tailX, damp);
    tailGroup.rotation.y = lerp(tailGroup.rotation.y, target.tailY, damp);
    tailGroup.rotation.z = lerp(tailGroup.rotation.z, target.tailZ, damp);

    // 4. Update World Matrices & Lock Props Cleanly to Paw Sockets
    bodyGroup.updateMatrixWorld(true);

    rightArm.propSocket.getWorldPosition(this._vRight);
    bodyGroup.worldToLocal(this._vRight);

    leftArm.propSocket.getWorldPosition(this._vLeft);
    bodyGroup.worldToLocal(this._vLeft);

    // 4a. Magnifying Glass ("Tìm kiếm")
    const magScaleTarget = target.showMagnifier ? 1.0 : 0.0001;
    const nextMagScale = lerp(props.magnifierGroup.scale.x, magScaleTarget, damp);
    props.magnifierGroup.scale.setScalar(nextMagScale);
    props.magnifierGroup.visible = nextMagScale > 0.01;
    if (props.magnifierGroup.visible) {
      this._vDir.set(-0.22 + Math.sin(t * 2.4) * 0.22, 0.78, 0.58).normalize();
      this._qTarget.setFromUnitVectors(UP_AXIS, this._vDir);
      props.magnifierGroup.position.lerp(
        this._vRight.clone().addScaledVector(this._vDir, 0.14),
        fastDamp
      );
      props.magnifierGroup.quaternion.slerp(this._qTarget, fastDamp);
    }

    // 4b. Mini Laptop ("Làm việc")
    const lapScaleTarget = target.showLaptop ? 1.0 : 0.0001;
    const nextLapScale = lerp(props.laptopGroup.scale.x, lapScaleTarget, damp);
    props.laptopGroup.scale.setScalar(nextLapScale);
    props.laptopGroup.visible = nextLapScale > 0.01;
    if (props.laptopGroup.visible) {
      props.laptopGroup.position.y = 0.44 + Math.sin(t * 3.0) * 0.012;
    }

    // 4c. Ticket Clipboard & Green Pen ("Kiểm tra phiếu")
    const tickScaleTarget = target.showTicket ? 1.0 : 0.0001;
    const nextTickScale = lerp(props.ticketGroup.scale.x, tickScaleTarget, damp);
    props.ticketGroup.scale.setScalar(nextTickScale);
    props.ticketGroup.visible = nextTickScale > 0.01;
    props.penGroup.scale.setScalar(nextTickScale);
    props.penGroup.visible = nextTickScale > 0.01;

    if (props.ticketGroup.visible) {
      props.ticketGroup.position.set(
        this._vLeft.x + 0.14,
        this._vLeft.y + 0.10 + Math.sin(t * 2.8) * 0.018,
        this._vLeft.z + 0.18
      );
      const tickMotion = Math.sin(t * 5.2) * 0.12;
      this._vDir.set(0.84, 0.18 + tickMotion, 0.50).normalize();
      this._qTarget.setFromUnitVectors(UP_AXIS, this._vDir);
      props.penGroup.position.lerp(
        this._vRight.clone().addScaledVector(this._vDir, 0.12),
        fastDamp
      );
      props.penGroup.quaternion.slerp(this._qTarget, fastDamp);
    }

    // 4d. Idea Lightbulb ("Suy nghĩ")
    const ideaScaleTarget = target.showIdea ? 1.0 : 0.0001;
    const nextIdeaScale = lerp(props.ideaGroup.scale.x, ideaScaleTarget, damp);
    props.ideaGroup.scale.setScalar(nextIdeaScale);
    props.ideaGroup.visible = nextIdeaScale > 0.01;
    if (props.ideaGroup.visible) {
      props.ideaGroup.position.y = 1.98 + Math.sin(t * 3.6) * 0.06;
      props.ideaGroup.rotation.y = Math.sin(t * 2.0) * 0.35;
      props.bulbHalo.visible = this.propsGlowEnabled;
      props.bulbHalo.scale.setScalar(0.92 + Math.sin(t * 6.5) * 0.16);
    }

    // 5. Celebration Sparkle Stars ("Ăn mừng")
    vfx.celebrateVfxGroup.visible = this.activity === 'celebrate' && this.propsGlowEnabled;
    if (vfx.celebrateVfxGroup.visible) {
      vfx.celebrateStars.forEach((star) => {
        const ph = star.userData.phase;
        star.position.y = star.userData.basePos.y + Math.sin(t * 4.4 + ph) * 0.14;
        star.rotation.y = t * 2.8 + ph;
        star.rotation.z = Math.sin(t * 3.0 + ph) * 0.25;
        star.scale.setScalar(0.85 + Math.sin(t * 5.5 + ph) * 0.22);
      });
    }
  }

  _computePoseTargets(act, t) {
    // Base Pose: "Sẵn sàng" (Ready — standing cute & alert, both arms softly relaxed!)
    const p = {
      bodyX: 0,
      bodyY: 0,
      bodyZ: 0,
      bodyRotX: 0,
      bodyRotY: 0,
      bodyRotZ: 0,
      torsoRotX: Math.sin(t * 2.4) * 0.02,
      torsoRotY: 0,
      torsoRotZ: 0,
      headRotX: Math.sin(t * 2.4 - 0.3) * 0.025,
      headRotY: this.pointerX * 0.16,
      headRotZ: Math.sin(t * 1.8) * 0.035,
      // Both arms relaxed cleanly outward clear of the chubby belly
      lArmX: -0.08,
      lArmY: 0,
      lArmZ: 0.52 + Math.sin(t * 2.4) * 0.04,
      rArmX: -0.08,
      rArmY: 0,
      rArmZ: -0.52 - Math.sin(t * 2.4) * 0.04,
      // Cute stable stance
      lHipX: 0,
      lHipZ: 0.04,
      rHipX: 0,
      rHipZ: -0.04,
      tailX: 0,
      tailY: Math.sin(t * 3.4) * 0.20,
      tailZ: Math.cos(t * 2.6) * 0.07,
      showMagnifier: false,
      showLaptop: false,
      showTicket: false,
      showIdea: false
    };

    if (act === 'wave') {
      // "Vẫy tay chào" — Exact adorable waving pose from the reference image!
      const wave = Math.sin(t * 7.2) * 0.24;
      p.headRotZ = -0.06 + Math.sin(t * 3.6) * 0.05;
      p.rArmX = -0.20;
      p.rArmZ = -1.92 + wave; // raised cheerfully waving, cleanly clear of big round ear!
      p.lArmX = -0.06;
      p.lArmZ = 0.48;
      p.tailY = Math.sin(t * 5.4) * 0.28;
    } else if (act === 'search') {
      // "Tìm kiếm" — Sweeping magnifying glass forward cleanly clear of cheek!
      const sweep = Math.sin(t * 2.4);
      p.torsoRotX = 0.09;
      p.torsoRotY = sweep * 0.12;
      p.headRotX = 0.08;
      p.headRotY = sweep * 0.22;
      p.headRotZ = -sweep * 0.06;
      p.rArmX = -1.24;
      p.rArmY = 0.12 + sweep * 0.22;
      p.rArmZ = -0.34;
      p.lArmX = 0.14;
      p.lArmZ = 0.52;
      p.tailY = Math.sin(t * 5.2) * 0.26;
      p.showMagnifier = true;
    } else if (act === 'work') {
      // "Làm việc" — Typing energetically on the mini 3D laptop!
      const tapL = Math.sin(t * 14.0) * 0.14;
      const tapR = Math.sin(t * 14.0 + Math.PI) * 0.14;
      p.torsoRotX = 0.08;
      p.headRotX = 0.16 + Math.sin(t * 3.5) * 0.03;
      p.headRotY = Math.sin(t * 2.0) * 0.08;
      p.headRotZ = 0;
      p.lArmX = -1.16 + tapL;
      p.lArmY = -0.18;
      p.lArmZ = 0.16;
      p.rArmX = -1.16 + tapR;
      p.rArmY = 0.18;
      p.rArmZ = -0.16;
      p.tailY = Math.sin(t * 3.0) * 0.14;
      p.showLaptop = true;
    } else if (act === 'ticket') {
      // "Kiểm tra phiếu" — Left hand holds clipboard, right hand checks items with green pen!
      const checkOsc = Math.sin(t * 5.2) * 0.09;
      p.headRotY = 0.20;
      p.headRotZ = -0.05;
      p.headRotX = 0.06;
      p.lArmX = -1.06;
      p.lArmY = -0.12;
      p.lArmZ = 0.38;
      p.rArmX = -1.28 + checkOsc;
      p.rArmY = 0.18;
      p.rArmZ = -0.18;
      p.tailY = Math.sin(t * 2.8) * 0.14;
      p.showTicket = true;
    } else if (act === 'think') {
      // "Suy nghĩ" — Cute tilted head, right paw lifted thoughtfully, lightbulb glowing overhead!
      p.headRotZ = 0.14 + Math.sin(t * 1.8) * 0.03;
      p.headRotY = -0.10;
      p.headRotX = -0.08;
      p.rArmX = -1.45;
      p.rArmY = 0.28;
      p.rArmZ = -0.36;
      p.lArmX = 0.04;
      p.lArmZ = 0.48;
      p.tailY = Math.sin(t * 2.0) * 0.12;
      p.showIdea = true;
    } else if (act === 'celebrate') {
      // "Ăn mừng" — Joyful high jump with wide-V arms clearing the big round ears!
      const jump = Math.abs(Math.sin(t * 4.4)) * 0.40;
      p.bodyY = 0.14 + jump;
      p.bodyRotZ = Math.sin(t * 4.4) * 0.08;
      p.headRotX = -0.08;
      p.headRotZ = Math.sin(t * 4.4) * 0.09;
      p.rArmX = -0.16;
      p.rArmZ = -2.02 + Math.sin(t * 8.8) * 0.14;
      p.lArmX = -0.16;
      p.lArmZ = 2.02 - Math.sin(t * 8.8) * 0.14;
      p.rHipX = -0.34;
      p.rHipZ = -0.24;
      p.lHipX = 0.28;
      p.lHipZ = 0.22;
      p.tailY = Math.sin(t * 9.5) * 0.36;
    }

    return p;
  }
}
