import * as THREE from 'three';

/**
 * Unified 2048x1024 Equirectangular Head Texture Renderer for the Kawaii Brown Monkey.
 * Features tight, ultra-cute "baby-face" proportions matching the reference sticker:
 * generous heart-shaped buttercream mask, lower wide-sparkle cocoa eyes, round coral
 * cheek blush, and compact :3 happy mouth tucked right beneath the button nose.
 */
export class FaceExpressionRenderer {
  constructor() {
    this.width = 2048;
    this.height = 1024;

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx = this.canvas.getContext('2d');

    this.baseCanvas = document.createElement('canvas');
    this.baseCanvas.width = this.width;
    this.baseCanvas.height = this.height;
    this._renderStaticBase();

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;

    this.expression = 'happy';
    this.blinkAmount = 0;
    this.lookX = 0;
    this.lookY = 0;

    this._lastStateKey = '';
    this.render(true);
  }

  _renderStaticBase() {
    const ctx = this.baseCanvas.getContext('2d');
    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;

    // Exact warm caramel-brown fur matching the sticker (#9e5e2e)
    ctx.fillStyle = '#9e5e2e';
    ctx.fillRect(0, 0, w, h);

    // Generous, super-cute heart/M-shaped buttercream face mask matching the reference!
    const traceMonkeyMask = (c) => {
      c.beginPath();
      // Center forehead dip
      c.moveTo(cx, 355);
      // Tall wide right forehead arch (+X)
      c.bezierCurveTo(cx + 68, 272, cx + 236, 278, cx + 286, 396);
      // Soft curve around temple
      c.bezierCurveTo(cx + 306, 444, cx + 300, 494, cx + 286, 526);
      // Full round chubby lower cheek
      c.bezierCurveTo(cx + 338, 574, cx + 320, 696, cx + 212, 746);
      // Broad soft rounded chin
      c.bezierCurveTo(cx + 132, 782, cx + 60, 788, cx, 788);
      // Mirror left side (-X)
      c.bezierCurveTo(cx - 60, 788, cx - 132, 782, cx - 212, 746);
      c.bezierCurveTo(cx - 320, 696, cx - 338, 574, cx - 286, 526);
      c.bezierCurveTo(cx - 300, 494, cx - 306, 444, cx - 286, 396);
      c.bezierCurveTo(cx - 236, 278, cx - 68, 272, cx, 355);
      c.closePath();
    };

    // Crisp warm buttercream-peach face fill matching sticker (#fddba7 — never washed-out white!)
    ctx.save();
    traceMonkeyMask(ctx);
    ctx.fillStyle = '#fddba7';
    ctx.fill();
    ctx.restore();
  }

  setState(expression, blinkAmount = 0, lookX = 0, lookY = 0) {
    this.expression = expression;
    this.blinkAmount = blinkAmount;
    this.lookX = lookX;
    this.lookY = lookY;

    const key = `${expression}_${blinkAmount.toFixed(2)}_${lookX.toFixed(2)}_${lookY.toFixed(2)}`;
    if (key !== this._lastStateKey) {
      this._lastStateKey = key;
      this.render();
    }
  }

  render() {
    const ctx = this.ctx;
    const cx = this.width * 0.5;

    ctx.drawImage(this.baseCanvas, 0, 0);

    const expr = this.expression;
    const isBlinking = this.blinkAmount > 0.65;

    // Tight, adorable lower "baby-face" eye placement matching reference sticker!
    const leftEyeX = cx - 108;
    const rightEyeX = cx + 108;
    const eyeY = 538;

    // 1. Round coral-pink cheek blush right below-outside each eye (warm & vivid like sticker!)
    const blushAlpha = expr === 'celebrate' || expr === 'happy' || expr === 'wink' ? 0.92 : 0.68;
    this._drawBlush(ctx, cx - 190, 598, blushAlpha);
    this._drawBlush(ctx, cx + 190, 598, blushAlpha);

    // 2. Eyes
    if (expr === 'celebrate') {
      this._drawHappyArcEye(ctx, leftEyeX, eyeY + 8);
      this._drawHappyArcEye(ctx, rightEyeX, eyeY + 8);
    } else if (expr === 'wink') {
      this._drawKawaiiButtonEye(ctx, leftEyeX, eyeY, isBlinking, expr);
      this._drawWinkEye(ctx, rightEyeX, eyeY + 6);
    } else {
      this._drawKawaiiButtonEye(ctx, leftEyeX, eyeY, isBlinking, expr);
      this._drawKawaiiButtonEye(ctx, rightEyeX, eyeY, isBlinking, expr);
    }

    // 3. Expressive eyebrows (hidden in default happy/celebrate/wink for pure kawaii look!)
    this._drawEyebrows(ctx, leftEyeX, rightEyeX, eyeY, expr);

    // 4. Mouth tucked right beneath the 3D button nose (nose at y ~ 566)
    this._drawMouth(ctx, cx, 618, expr);

    this.texture.needsUpdate = true;
  }

  _drawBlush(ctx, x, y, alpha) {
    ctx.save();
    ctx.fillStyle = `rgba(250, 134, 124, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 40, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawKawaiiButtonEye(ctx, cx, cy, isBlinking, expr) {
    ctx.save();
    const ox = this.lookX * 14;
    const oy = this.lookY * 10;
    ctx.translate(cx + ox, cy + oy);

    if (isBlinking) {
      ctx.strokeStyle = '#381c0e';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-40, 4);
      ctx.quadraticCurveTo(0, 20, 40, 4);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const rx = expr === 'curious' ? 46 : 44;
    const ry = expr === 'focused' ? 44 : (expr === 'curious' ? 54 : 50);

    ctx.fillStyle = '#381c0e';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big bright upper-right sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(14, -15, 14, 15, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Small lower-left sparkle
    ctx.beginPath();
    ctx.arc(-13, 16, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawHappyArcEye(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#381c0e';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 12, 40, Math.PI * 1.14, Math.PI * 1.86, false);
    ctx.stroke();
    ctx.restore();
  }

  _drawWinkEye(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#381c0e';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, 4);
    ctx.quadraticCurveTo(0, -22, 36, 6);
    ctx.stroke();
    ctx.restore();
  }

  _drawEyebrows(ctx, lx, rx, eyeY, expr) {
    if (expr === 'happy' || expr === 'celebrate' || expr === 'wink') {
      return;
    }
    ctx.save();
    ctx.strokeStyle = '#4a2612';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';

    if (expr === 'focused') {
      ctx.beginPath();
      ctx.moveTo(lx - 38, eyeY - 70);
      ctx.lineTo(lx + 34, eyeY - 56);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rx + 38, eyeY - 70);
      ctx.lineTo(rx - 34, eyeY - 56);
      ctx.stroke();
    } else if (expr === 'curious') {
      ctx.beginPath();
      ctx.moveTo(lx - 34, eyeY - 76);
      ctx.quadraticCurveTo(lx, eyeY - 98, lx + 30, eyeY - 80);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rx - 30, eyeY - 80);
      ctx.quadraticCurveTo(rx, eyeY - 98, rx + 34, eyeY - 76);
      ctx.stroke();
    } else if (expr === 'thinking') {
      ctx.beginPath();
      ctx.moveTo(lx - 34, eyeY - 68);
      ctx.quadraticCurveTo(lx, eyeY - 78, lx + 30, eyeY - 70);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rx - 30, eyeY - 88);
      ctx.quadraticCurveTo(rx + 4, eyeY - 106, rx + 36, eyeY - 82);
      ctx.stroke();
    } else if (expr === 'confident') {
      ctx.beginPath();
      ctx.moveTo(lx - 36, eyeY - 72);
      ctx.quadraticCurveTo(lx + 6, eyeY - 76, lx + 34, eyeY - 62);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rx + 36, eyeY - 72);
      ctx.quadraticCurveTo(rx - 6, eyeY - 76, rx - 34, eyeY - 62);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawMouth(ctx, cx, cy, expr) {
    ctx.save();
    ctx.translate(cx, cy);

    if (expr === 'happy' || expr === 'celebrate' || expr === 'wink') {
      const scale = expr === 'celebrate' ? 1.12 : 1.0;
      ctx.scale(scale, scale);

      ctx.beginPath();
      ctx.moveTo(-44, -12);
      ctx.quadraticCurveTo(-22, 6, 0, -8);
      ctx.quadraticCurveTo(22, 6, 44, -12);
      ctx.quadraticCurveTo(42, 64, 0, 64);
      ctx.quadraticCurveTo(-42, 64, -44, -12);
      ctx.closePath();

      ctx.fillStyle = '#6d231b';
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#eb7262';
      ctx.beginPath();
      ctx.ellipse(0, 44, 32, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#381c0e';
      ctx.lineWidth = 11;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.lineTo(0, -8);
      ctx.stroke();
    } else if (expr === 'focused' || expr === 'confident') {
      ctx.strokeStyle = '#381c0e';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(0, -6);
      ctx.moveTo(-42, -4);
      ctx.quadraticCurveTo(-20, 16, 0, -6);
      ctx.quadraticCurveTo(20, 16, 42, -4);
      ctx.stroke();
    } else if (expr === 'curious') {
      ctx.beginPath();
      ctx.ellipse(0, 12, 18, 22, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#6d231b';
      ctx.fill();
      ctx.strokeStyle = '#381c0e';
      ctx.lineWidth = 10;
      ctx.stroke();

      ctx.fillStyle = '#eb7262';
      ctx.beginPath();
      ctx.ellipse(0, 22, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expr === 'thinking') {
      ctx.strokeStyle = '#381c0e';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-30, 6);
      ctx.quadraticCurveTo(-8, -4, 4, 6);
      ctx.quadraticCurveTo(18, 16, 34, 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
