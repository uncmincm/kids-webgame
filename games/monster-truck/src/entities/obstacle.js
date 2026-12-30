const CRUSHABLE_TYPES = ['crate', 'cone', 'tire', 'toycar'];
const BIG_TYPES = ['rock', 'log', 'barricade', 'mud'];

export class Obstacle {
  constructor({ x, y, kind, type, width, height, hintJump = false }) {
    this.x = x;
    this.y = y;
    this.kind = kind; // 'crush' | 'big' | 'mud' | 'star' | 'boost' | 'finish'
    this.type = type;
    this.width = width;
    this.height = height;
    this.hintJump = hintJump;

    this.resolved = false;
    this.jumpedOver = false;
    this.phase = Math.random() * Math.PI * 2;
    this.toyColor = ['#ff6b6b', '#4dabf7', '#51cf66', '#ffd43b'][Math.floor(Math.random() * 4)];
  }

  static createCrushable(x, y) {
    const type = CRUSHABLE_TYPES[Math.floor(Math.random() * CRUSHABLE_TYPES.length)];
    const sizes = {
      crate: { w: 46, h: 46 },
      cone: { w: 38, h: 44 },
      tire: { w: 44, h: 44 },
      toycar: { w: 42, h: 52 },
    };
    const s = sizes[type];
    return new Obstacle({
      x,
      y,
      kind: 'crush',
      type,
      width: s.w,
      height: s.h,
    });
  }

  static createBig(x, y, forcedType = null, customWidth = null, hintJump = false) {
    const type = forcedType || BIG_TYPES[Math.floor(Math.random() * BIG_TYPES.length)];
    if (type === 'mud') {
      return new Obstacle({
        x,
        y,
        kind: 'mud',
        type: 'mud',
        width: customWidth || 96,
        height: 68,
        hintJump,
      });
    }
    const sizes = {
      rock: { w: 86, h: 74 },
      log: { w: customWidth || 128, h: 50 },
      barricade: { w: customWidth || 104, h: 56 },
    };
    const s = sizes[type];
    return new Obstacle({
      x,
      y,
      kind: 'big',
      type,
      width: s.w,
      height: s.h,
      hintJump,
    });
  }

  static createStar(x, y) {
    return new Obstacle({
      x,
      y,
      kind: 'star',
      type: 'star',
      width: 44,
      height: 44,
    });
  }

  static createBoost(x, y) {
    return new Obstacle({
      x,
      y,
      kind: 'boost',
      type: 'boost',
      width: 72,
      height: 82,
    });
  }

  static createFinish(x, y, width) {
    return new Obstacle({
      x,
      y,
      kind: 'finish',
      type: 'finish',
      width,
      height: 58,
    });
  }

  getHitbox() {
    // 큰 장애물은 그래픽보다 약간 작게(약 78%) 설정하여 억울한 충돌 방지
    const factor = this.kind === 'big' ? 0.78 : this.kind === 'mud' ? 0.82 : 1.0;
    const w = this.width * factor;
    const h = this.height * factor;
    return {
      left: this.x - w / 2,
      right: this.x + w / 2,
      top: this.y - h / 2,
      bottom: this.y + h / 2,
    };
  }

  getDebrisColors() {
    switch (this.type) {
      case 'crate':
        return ['#d9914e', '#b56e2d', '#f3c186'];
      case 'cone':
        return ['#ff6d00', '#ffffff', '#ff9e40'];
      case 'tire':
        return ['#2b2d42', '#495057', '#8d99ae'];
      case 'toycar':
        return [this.toyColor, '#ffffff', '#ffd43b'];
      default:
        return ['#ffd43b', '#ff922b'];
    }
  }

  draw(ctx, timeSec) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.kind === 'finish') {
      this.drawFinishLine(ctx);
    } else if (this.kind === 'boost') {
      this.drawBoostPad(ctx, timeSec);
    } else if (this.kind === 'star') {
      this.drawStar(ctx, timeSec);
    } else if (this.kind === 'mud') {
      this.drawMud(ctx);
    } else if (this.kind === 'crush') {
      this.drawCrushable(ctx);
    } else if (this.kind === 'big') {
      this.drawBig(ctx, timeSec);
    }

    ctx.restore();
  }

  drawCrushable(ctx) {
    // 가벼운 바닥 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, this.height * 0.42, this.width * 0.45, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.type === 'crate') {
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = '#e09f56';
      ctx.strokeStyle = '#6f4118';
      ctx.lineWidth = 3;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 4, -h / 2 + 4);
      ctx.lineTo(w / 2 - 4, h / 2 - 4);
      ctx.moveTo(w / 2 - 4, -h / 2 + 4);
      ctx.lineTo(-w / 2 + 4, h / 2 - 4);
      ctx.stroke();
      ctx.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10);
    } else if (this.type === 'cone') {
      // 받침대
      ctx.fillStyle = '#ff6d00';
      ctx.strokeStyle = '#8c3b00';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-18, 10, 36, 10);
      ctx.strokeRect(-18, 10, 36, 10);
      // 꼬깔 몸체
      ctx.beginPath();
      ctx.moveTo(-14, 10);
      ctx.lineTo(0, -21);
      ctx.lineTo(14, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 흰색 반사 줄
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-9, 1);
      ctx.lineTo(-5, -8);
      ctx.lineTo(5, -8);
      ctx.lineTo(9, 1);
      ctx.closePath();
      ctx.fill();
    } else if (this.type === 'tire') {
      ctx.fillStyle = '#2b2d42';
      ctx.strokeStyle = '#111417';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6c757d';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a5562';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'toycar') {
      // 작은 장난감 차
      ctx.fillStyle = '#222';
      ctx.fillRect(-18, -14, 7, 11);
      ctx.fillRect(11, -14, 7, 11);
      ctx.fillRect(-18, 6, 7, 11);
      ctx.fillRect(11, 6, 7, 11);
      ctx.fillStyle = this.toyColor;
      ctx.strokeStyle = '#22303c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-14, -22, 28, 44, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e7f5ff';
      ctx.beginPath();
      ctx.roundRect(-10, -8, 20, 12, 4);
      ctx.fill();
    }
  }

  drawBig(ctx, timeSec) {
    // 묵직한 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, this.height * 0.44, this.width * 0.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.type === 'rock') {
      ctx.fillStyle = '#6c757d';
      ctx.strokeStyle = '#2b3035';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-40, 14);
      ctx.lineTo(-34, -22);
      ctx.lineTo(-8, -36);
      ctx.lineTo(26, -28);
      ctx.lineTo(42, 4);
      ctx.lineTo(30, 30);
      ctx.lineTo(-22, 32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 밝은 면 하이라이트
      ctx.fillStyle = '#adb5bd';
      ctx.beginPath();
      ctx.moveTo(-26, -16);
      ctx.lineTo(-6, -28);
      ctx.lineTo(18, -20);
      ctx.lineTo(6, -2);
      ctx.lineTo(-18, 2);
      ctx.closePath();
      ctx.fill();

      // 경고 테두리 느낌의 작은 이끼
      ctx.fillStyle = '#74b816';
      ctx.beginPath();
      ctx.ellipse(-16, 18, 12, 6, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'log') {
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = '#8d5524';
      ctx.strokeStyle = '#4a2a0d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 22);
      ctx.fill();
      ctx.stroke();

      // 나무 껍질 줄무늬
      ctx.strokeStyle = '#633711';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 22, -8);
      ctx.lineTo(w / 2 - 22, -8);
      ctx.moveTo(-w / 2 + 30, 8);
      ctx.lineTo(w / 2 - 28, 8);
      ctx.stroke();

      // 양 끝 단면 (나이테)
      ctx.fillStyle = '#e0ac69';
      ctx.beginPath();
      ctx.ellipse(-w / 2 + 10, 0, 10, h / 2 - 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(w / 2 - 10, 0, 10, h / 2 - 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (this.type === 'barricade') {
      const w = this.width;
      const h = this.height;
      // 다리
      ctx.fillStyle = '#343a40';
      ctx.fillRect(-w / 2 + 10, h / 2 - 14, 10, 18);
      ctx.fillRect(w / 2 - 20, h / 2 - 14, 10, 18);

      // 노랑-검정 경고 줄무늬 판
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h - 10, 8);
      ctx.clip();

      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-w / 2, -h / 2, w, h);

      ctx.fillStyle = '#212529';
      for (let sx = -w; sx < w; sx += 26) {
        ctx.beginPath();
        ctx.moveTo(sx, -h / 2);
        ctx.lineTo(sx + 13, -h / 2);
        ctx.lineTo(sx - 5, h / 2);
        ctx.lineTo(sx - 18, h / 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      ctx.strokeStyle = '#212529';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h - 10, 8);
      ctx.stroke();

      // 상단 깜빡이 경광등
      const blink = Math.sin(timeSec * 12) > 0;
      ctx.fillStyle = blink ? '#ff595e' : '#ff924c';
      ctx.beginPath();
      ctx.arc(-w / 2 + 14, -h / 2 - 4, 8, 0, Math.PI * 2);
      ctx.arc(w / 2 - 14, -h / 2 - 4, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 점프 유도 말풍선 (넓은 통나무 등)
    if (this.hintJump) {
      const floatY = -this.height / 2 - 30 + Math.sin(timeSec * 9) * 5;
      ctx.fillStyle = '#fff9db';
      ctx.strokeStyle = '#ff922b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-58, floatY - 17, 116, 34, 17);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#d9480f';
      ctx.font = '900 15px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SPACE ⬆️ 점프!', 0, floatY + 1);
    }
  }

  drawMud(ctx) {
    ctx.fillStyle = '#6f4518';
    ctx.strokeStyle = '#4a2c0a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.width * 0.5, this.height * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(-16, -8, this.width * 0.22, this.height * 0.17, -0.2, 0, Math.PI * 2);
    ctx.ellipse(18, 10, this.width * 0.18, this.height * 0.14, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // 작은 거품
    ctx.fillStyle = '#a47148';
    ctx.beginPath();
    ctx.arc(-6, 12, 5, 0, Math.PI * 2);
    ctx.arc(20, -10, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawStar(ctx, timeSec) {
    const pulse = 1 + Math.sin(timeSec * 6 + this.phase) * 0.1;
    const rot = Math.sin(timeSec * 3.5 + this.phase) * 0.2;

    ctx.save();
    ctx.scale(pulse, pulse);
    ctx.rotate(rot);

    // 반짝임 후광
    ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#e67700';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a1 = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const a2 = a1 + Math.PI / 5;
      const outer = 20;
      const inner = 9;
      if (i === 0) ctx.moveTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
      else ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
      ctx.lineTo(Math.cos(a2) * inner, Math.sin(a2) * inner);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 가운데 반짝이 하이라이트
    ctx.fillStyle = '#fff9db';
    ctx.beginPath();
    ctx.arc(-4, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBoostPad(ctx, timeSec) {
    const w = this.width;
    const h = this.height;
    ctx.fillStyle = 'rgba(25, 130, 196, 0.38)';
    ctx.strokeStyle = '#4cc9f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 14);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const y = 20 - i * 20;
      const lit = Math.floor(timeSec * 8 - i) % 3 === 0;
      ctx.strokeStyle = lit ? '#fff3bf' : '#ffca3a';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-20, y + 8);
      ctx.lineTo(0, y - 8);
      ctx.lineTo(20, y + 8);
      ctx.stroke();
    }
  }

  drawFinishLine(ctx) {
    const w = this.width;
    const h = this.height;
    const cols = 14;
    const rows = 2;
    const cellW = w / cols;
    const cellH = h / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#1b263b';
        ctx.fillRect(-w / 2 + c * cellW, -h / 2 + r * cellH, cellW + 0.5, cellH + 0.5);
      }
    }

    ctx.strokeStyle = '#ffca3a';
    ctx.lineWidth = 5;
    ctx.strokeRect(-w / 2, -h / 2, w, h);

    // 결승선 중앙 배너
    ctx.fillStyle = '#ff595e';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-84, -22, 168, 44, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏁 결승선 🏁', 0, 1);
  }
}
