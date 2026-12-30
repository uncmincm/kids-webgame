export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.popups = [];
  }

  clear() {
    this.particles = [];
    this.popups = [];
  }

  emitCrush(x, y, colors) {
    const count = 12;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 110 + Math.random() * 240;
      this.particles.push({
        type: 'debris',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 7 + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 0.45 + Math.random() * 0.28,
        gravity: 460,
      });
    }
  }

  emitSmoke(x, y, isBoost = false) {
    this.particles.push({
      type: 'smoke',
      x: x + (Math.random() - 0.5) * 10,
      y,
      vx: (Math.random() - 0.5) * 28,
      vy: 60 + Math.random() * 45,
      size: isBoost ? 10 + Math.random() * 8 : 7 + Math.random() * 6,
      rot: 0,
      vrot: 0,
      color: isBoost ? (Math.random() > 0.5 ? '#ff922b' : '#ffe066') : 'rgba(255,255,255,0.72)',
      life: 0,
      maxLife: isBoost ? 0.28 : 0.42,
      gravity: -30,
    });
  }

  emitSparkles(x, y, color = '#ffd43b', count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 90 + Math.random() * 140;
      this.particles.push({
        type: 'spark',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 6 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vrot: 6,
        color,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.2,
        gravity: 80,
      });
    }
  }

  emitMudSplash(x, y) {
    for (let i = 0; i < 9; i++) {
      const ang = Math.PI + (Math.random() - 0.5) * 2.1;
      const spd = 90 + Math.random() * 130;
      this.particles.push({
        type: 'debris',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 6 + Math.random() * 6,
        rot: 0,
        vrot: 0,
        color: i % 2 === 0 ? '#6f4518' : '#8b5a2b',
        life: 0,
        maxLife: 0.4,
        gravity: 400,
      });
    }
  }

  emitConfettiBurst(width, count = 45) {
    const colors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#ff924c', '#c77dff'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        type: 'confetti',
        x: Math.random() * width,
        y: -20 - Math.random() * 180,
        vx: (Math.random() - 0.5) * 140,
        vy: 150 + Math.random() * 200,
        size: 9 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 2.2 + Math.random() * 1.4,
        gravity: 110,
      });
    }
  }

  addPopup(x, y, text, color = '#ffca3a') {
    this.popups.push({
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: 0.9,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.rot += p.vrot * dt;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life += dt;
      pop.y -= 58 * dt;
      if (pop.life >= pop.maxLife) {
        this.popups.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;

      if (p.type === 'smoke') {
        const s = p.size * (1 + (p.life / p.maxLife) * 0.8);
        ctx.beginPath();
        ctx.arc(0, 0, s, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'debris') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.8);
      } else if (p.type === 'confetti') {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.55);
      } else if (p.type === 'spark') {
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * p.size, Math.sin(a) * p.size);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * p.size * 0.35, Math.sin(a + Math.PI / 4) * p.size * 0.35);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    for (const pop of this.popups) {
      const progress = pop.life / pop.maxLife;
      const alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;
      const scale = progress < 0.18 ? 0.6 + (progress / 0.18) * 0.55 : 1.05;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(pop.x, pop.y);
      ctx.scale(scale, scale);
      ctx.font = '900 26px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
  }
}
