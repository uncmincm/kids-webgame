import { TRUCK_CONFIG, TRUCK_SKINS } from '../config.js';

export class MonsterTruck {
  constructor(skinId = 'flame') {
    this.skinId = skinId;
    this.x = 0;
    this.y = 0;
    this.baseY = 0;
    this.width = TRUCK_CONFIG.width;
    this.height = TRUCK_CONFIG.height;

    this.speed = TRUCK_CONFIG.baseSpeed;
    this.vx = 0;
    this.tilt = 0;
    this.wheelPhase = 0;
    this.bouncePhase = 0;

    this.isJumping = false;
    this.jumpTimer = 0;
    this.jumpHeight = 0; // 0..1 normalized arc

    this.invulnTimer = 0;
    this.bumpTimer = 0;
    this.boostTimer = 0;
    this.mudTimer = 0;
  }

  get skin() {
    return TRUCK_SKINS[this.skinId] || TRUCK_SKINS.flame;
  }

  setSkin(skinId) {
    if (TRUCK_SKINS[skinId]) {
      this.skinId = skinId;
    }
  }

  reset(centerX, baseY) {
    this.x = centerX;
    this.baseY = baseY;
    this.y = baseY;
    this.speed = TRUCK_CONFIG.baseSpeed;
    this.vx = 0;
    this.tilt = 0;
    this.isJumping = false;
    this.jumpTimer = 0;
    this.jumpHeight = 0;
    this.invulnTimer = 0;
    this.bumpTimer = 0;
    this.boostTimer = 0;
    this.mudTimer = 0;
  }

  get effectiveSpeed() {
    let s = this.speed;
    if (this.boostTimer > 0) {
      s = Math.min(TRUCK_CONFIG.maxSpeed + TRUCK_CONFIG.boostBonus, s + TRUCK_CONFIG.boostBonus);
    }
    if (this.mudTimer > 0) {
      s *= TRUCK_CONFIG.mudPenalty;
    }
    return s;
  }

  get isAirborne() {
    return this.isJumping && this.jumpHeight > 0.14;
  }

  get isBoosting() {
    return this.boostTimer > 0;
  }

  get isInvulnerable() {
    return this.invulnTimer > 0;
  }

  triggerJump() {
    if (this.isJumping) return false;
    this.isJumping = true;
    this.jumpTimer = 0;
    this.jumpHeight = 0;
    return true;
  }

  triggerBump() {
    if (this.invulnTimer > 0) return false;
    this.invulnTimer = TRUCK_CONFIG.invulnDuration;
    this.bumpTimer = TRUCK_CONFIG.bounceDuration;
    this.speed = Math.max(TRUCK_CONFIG.minSpeed, TRUCK_CONFIG.baseSpeed * 0.85);
    this.boostTimer = 0;
    return true;
  }

  triggerBoost() {
    this.boostTimer = TRUCK_CONFIG.boostDuration;
    this.mudTimer = 0;
  }

  triggerMud() {
    if (this.boostTimer > 0) return false;
    const newlyMudded = this.mudTimer <= 0.1;
    this.mudTimer = TRUCK_CONFIG.mudDuration;
    return newlyMudded;
  }

  update(dt, input, roadLeft, roadRight) {
    // 속도 조절 (아무 키도 안 누르면 기본 순항 속도로 부드럽게 복귀)
    if (input.up) {
      this.speed = Math.min(TRUCK_CONFIG.maxSpeed, this.speed + TRUCK_CONFIG.accelRate * dt);
    } else if (input.down) {
      this.speed = Math.max(TRUCK_CONFIG.minSpeed, this.speed - TRUCK_CONFIG.decelRate * dt);
    } else {
      const diff = TRUCK_CONFIG.baseSpeed - this.speed;
      if (Math.abs(diff) > 2) {
        this.speed += Math.sign(diff) * Math.min(Math.abs(diff), TRUCK_CONFIG.naturalReturnRate * dt);
      } else {
        this.speed = TRUCK_CONFIG.baseSpeed;
      }
    }

    // 좌우 방향 이동 (점프 중에도 미세 조절 가능)
    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    const airControl = this.isJumping ? 0.88 : 1;
    const targetVx = moveDir * TRUCK_CONFIG.lateralSpeed * airControl;
    this.vx += (targetVx - this.vx) * Math.min(1, dt * 13);
    this.x += this.vx * dt;

    const halfW = this.width * 0.52;
    if (this.x < roadLeft + halfW) {
      this.x = roadLeft + halfW;
      this.vx = 0;
    } else if (this.x > roadRight - halfW) {
      this.x = roadRight - halfW;
      this.vx = 0;
    }

    // 기울기 연출
    const targetTilt = (this.vx / TRUCK_CONFIG.lateralSpeed) * 0.14;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 12);

    // 바퀴 애니메이션 & 차체 흔들림
    this.wheelPhase += this.effectiveSpeed * dt * 0.05;
    this.bouncePhase += dt * (this.isBoosting ? 18 : 11);

    // 타이머 감소
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.bumpTimer > 0) this.bumpTimer = Math.max(0, this.bumpTimer - dt);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.mudTimer > 0) this.mudTimer = Math.max(0, this.mudTimer - dt);

    // 점프 포물선
    if (this.isJumping) {
      this.jumpTimer += dt;
      const p = Math.min(1, this.jumpTimer / TRUCK_CONFIG.jumpDuration);
      this.jumpHeight = Math.sin(p * Math.PI);
      if (p >= 1) {
        this.isJumping = false;
        this.jumpTimer = 0;
        this.jumpHeight = 0;
      }
    }

    // 튕김 연출 (살짝 아래로 밀렸다가 복귀)
    const bumpOffset = this.bumpTimer > 0
      ? Math.sin((this.bumpTimer / TRUCK_CONFIG.bounceDuration) * Math.PI) * 34
      : 0;
    this.y = this.baseY + bumpOffset;
  }

  getHitbox(mode = 'normal') {
    const scale = mode === 'big' ? 0.72 : mode === 'crush' ? 1.05 : 0.85;
    const w = this.width * scale;
    const h = this.height * (mode === 'big' ? 0.68 : 0.88);
    return {
      left: this.x - w / 2,
      right: this.x + w / 2,
      top: this.y - h / 2,
      bottom: this.y + h / 2,
    };
  }

  draw(ctx, timeSec) {
    const skin = this.skin;
    const scale = 1 + this.jumpHeight * TRUCK_CONFIG.jumpPeakScale;
    const shadowOffsetY = 12 + this.jumpHeight * 38;
    const shadowScale = 1 - this.jumpHeight * 0.24;
    const idleBob = this.isJumping ? 0 : Math.sin(this.bouncePhase) * 2.2;

    // 1. 바닥 그림자 (점프 높이가 직관적으로 보이도록 분리)
    ctx.save();
    ctx.translate(this.x, this.y + shadowOffsetY);
    ctx.scale(shadowScale, shadowScale * 0.55);
    ctx.fillStyle = `rgba(18, 28, 36, ${0.38 - this.jumpHeight * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.width * 0.64, this.height * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 무적 시 부드러운 깜빡임
    if (this.invulnTimer > 0 && Math.floor(timeSec * 14) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.6;
    } else {
      ctx.save();
    }

    ctx.translate(this.x, this.y - this.jumpHeight * 42 + idleBob);
    ctx.rotate(this.tilt);
    ctx.scale(scale, scale);

    // 부스트 아우라 불꽃
    if (this.isBoosting) {
      const flicker = 0.85 + Math.sin(timeSec * 40) * 0.2;
      ctx.fillStyle = '#ff922b';
      this.drawFlame(ctx, -20, this.height * 0.45, 16, 46 * flicker);
      this.drawFlame(ctx, 20, this.height * 0.45, 16, 46 * flicker);
      ctx.fillStyle = '#ffe066';
      this.drawFlame(ctx, -20, this.height * 0.45, 9, 28 * flicker);
      this.drawFlame(ctx, 20, this.height * 0.45, 9, 28 * flicker);
    }

    // 2. 커다란 몬스터 트럭 바퀴 4개
    const wheelOffsets = [
      { x: -38, y: -28 },
      { x: 38, y: -28 },
      { x: -38, y: 28 },
      { x: 38, y: 28 },
    ];
    for (const w of wheelOffsets) {
      this.drawWheel(ctx, w.x, w.y, 24, 34);
    }

    // 차축
    ctx.fillStyle = '#343a40';
    ctx.fillRect(-36, -32, 72, 10);
    ctx.fillRect(-36, 22, 72, 10);

    // 3. 차체 메인
    const bw = 64;
    const bh = 98;
    ctx.fillStyle = skin.bodyDark;
    this.roundRect(ctx, -bw / 2, -bh / 2 + 4, bw, bh, 18);
    ctx.fill();

    ctx.fillStyle = skin.body;
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = 3.5;
    this.roundRect(ctx, -bw / 2, -bh / 2, bw, bh - 4, 18);
    ctx.fill();
    ctx.stroke();

    // 테마별 데칼
    if (this.skinId === 'flame') {
      ctx.fillStyle = skin.stripe;
      ctx.beginPath();
      ctx.moveTo(-18, -42);
      ctx.lineTo(-8, -14);
      ctx.lineTo(-2, -26);
      ctx.lineTo(6, -12);
      ctx.lineTo(18, -42);
      ctx.closePath();
      ctx.fill();
    } else if (this.skinId === 'shark') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-22, -40);
      ctx.lineTo(-14, -28);
      ctx.lineTo(-6, -40);
      ctx.lineTo(2, -28);
      ctx.lineTo(10, -40);
      ctx.lineTo(18, -28);
      ctx.lineTo(22, -40);
      ctx.closePath();
      ctx.fill();
      // 상어 등지느러미
      ctx.fillStyle = '#1864ab';
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(9, 32);
      ctx.lineTo(-9, 32);
      ctx.closePath();
      ctx.fill();
    } else if (this.skinId === 'dino') {
      ctx.fillStyle = skin.accent;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(i === 1 ? 12 : -12, -28 + i * 24, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // 공룡 등돌기
      ctx.fillStyle = '#f76707';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 6 + i * 11);
        ctx.lineTo(-7, 15 + i * 11);
        ctx.lineTo(7, 15 + i * 11);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 앞 유리창
    ctx.fillStyle = skin.window;
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = 2.5;
    this.roundRect(ctx, -23, -18, 46, 20, 8);
    ctx.fill();
    ctx.stroke();

    // 유리창 반짝임
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.moveTo(-16, -15);
    ctx.lineTo(-6, -15);
    ctx.lineTo(-14, -1);
    ctx.lineTo(-20, -1);
    ctx.closePath();
    ctx.fill();

    // 지붕 캡
    ctx.fillStyle = skin.cab;
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = 3;
    this.roundRect(ctx, -22, 0, 44, 24, 9);
    ctx.fill();
    ctx.stroke();

    // 전조등
    ctx.fillStyle = '#fff3bf';
    ctx.beginPath();
    ctx.ellipse(-18, -46, 8, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(18, -46, 8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 범퍼
    ctx.fillStyle = '#ced4da';
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = 2.5;
    this.roundRect(ctx, -28, -53, 56, 9, 4);
    ctx.fill();
    ctx.stroke();

    // 배기구
    ctx.fillStyle = '#495057';
    ctx.fillRect(-24, 42, 8, 9);
    ctx.fillRect(16, 42, 8, 9);

    // 튕겼을 때 머리 위 별 빙글빙글
    if (this.bumpTimer > 0) {
      for (let i = 0; i < 3; i++) {
        const ang = timeSec * 10 + (i * Math.PI * 2) / 3;
        const sx = Math.cos(ang) * 28;
        const sy = -42 + Math.sin(ang) * 10;
        this.drawMiniStar(ctx, sx, sy, 7, '#ffe066');
      }
    }

    ctx.restore();
  }

  drawWheel(ctx, x, y, w, h) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#212529';
    ctx.strokeStyle = '#111417';
    ctx.lineWidth = 2.5;
    this.roundRect(ctx, -w / 2, -h / 2, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // 타이어 트레드 무늬
    ctx.fillStyle = '#495057';
    const offset = (this.wheelPhase % 10) - 5;
    for (let ty = -h / 2 + 4; ty < h / 2 - 4; ty += 9) {
      const yy = ty + offset * 0.45;
      if (yy > -h / 2 + 3 && yy < h / 2 - 6) {
        ctx.fillRect(-w / 2 + 2, yy, w - 4, 3.5);
      }
    }

    // 바퀴 림 포인트
    ctx.fillStyle = this.skin.rim;
    ctx.fillRect(-w / 2 + 3, -3, 4, 6);
    ctx.fillRect(w / 2 - 7, -3, 4, 6);
    ctx.restore();
  }

  drawFlame(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y + h * 1.15, x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }

  drawMiniStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#e67700';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a1 = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const a2 = a1 + Math.PI / 5;
      if (i === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
      else ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
      ctx.lineTo(Math.cos(a2) * r * 0.45, Math.sin(a2) * r * 0.45);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
