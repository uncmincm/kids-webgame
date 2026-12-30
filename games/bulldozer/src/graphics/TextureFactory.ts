import Phaser from 'phaser';
import { TREASURE_LIST } from '../types';

export class TextureFactory {
  public static generateAll(scene: Phaser.Scene): void {
    TextureFactory.createBulldozer(scene);
    TextureFactory.createTreasures(scene);
    TextureFactory.createSandParticles(scene);
    TextureFactory.createTireTrack(scene);
    TextureFactory.createParticles(scene);
    TextureFactory.createProps(scene);
    TextureFactory.createDumpTruck(scene);
    TextureFactory.createPitAndFlowers(scene);
    TextureFactory.createTrophy(scene);
    TextureFactory.createUIElements(scene);
  }

  // 1. Cute Bulldozer Sprite (120 x 90)
  private static createBulldozer(scene: Phaser.Scene): void {
    if (scene.textures.exists('bulldozer')) return;

    const canvas = document.createElement('canvas');
    canvas.width = 120;
    canvas.height = 90;
    const ctx = canvas.getContext('2d')!;

    // 1. Black Tread Tracks (Top and Bottom)
    ctx.fillStyle = '#37474F';
    ctx.beginPath();
    ctx.roundRect(20, 6, 60, 16, 6);
    ctx.roundRect(20, 68, 60, 16, 6);
    ctx.fill();

    // Track grooves
    ctx.fillStyle = '#263238';
    for (let i = 26; i <= 72; i += 8) {
      ctx.fillRect(i, 6, 3, 16);
      ctx.fillRect(i, 68, 3, 16);
    }

    // 2. Yellow Main Body Chassis
    ctx.fillStyle = '#FBC02D';
    ctx.strokeStyle = '#F57F17';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(22, 18, 56, 54, 10);
    ctx.fill();
    ctx.stroke();

    // 3. Cabin Roof
    ctx.fillStyle = '#FFF9C4';
    ctx.beginPath();
    ctx.roundRect(28, 24, 34, 42, 6);
    ctx.fill();

    // 4. Exhaust Pipe
    ctx.fillStyle = '#78909C';
    ctx.beginPath();
    ctx.arc(28, 30, 4, 0, Math.PI * 2);
    ctx.fill();

    // 5. Cute Eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(52, 34, 7, 0, Math.PI * 2);
    ctx.arc(52, 56, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#212121';
    ctx.beginPath();
    ctx.arc(54, 34, 4, 0, Math.PI * 2);
    ctx.arc(54, 56, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(55, 32, 1.8, 0, Math.PI * 2);
    ctx.arc(55, 54, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Blush
    ctx.fillStyle = 'rgba(255, 138, 128, 0.6)';
    ctx.beginPath();
    ctx.arc(50, 24, 4, 0, Math.PI * 2);
    ctx.arc(50, 66, 4, 0, Math.PI * 2);
    ctx.fill();

    // 6. Blade Support Arms
    ctx.fillStyle = '#F57F17';
    ctx.fillRect(70, 20, 20, 6);
    ctx.fillRect(70, 64, 20, 6);

    // 7. Front Blade
    ctx.fillStyle = '#FBC02D';
    ctx.strokeStyle = '#D84315';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(86, 10);
    ctx.quadraticCurveTo(108, 45, 86, 80);
    ctx.lineTo(96, 82);
    ctx.quadraticCurveTo(116, 45, 96, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    scene.textures.addCanvas('bulldozer', canvas);
  }

  // 2. 24 Treasures (80 x 80 each)
  private static createTreasures(scene: Phaser.Scene): void {
    TREASURE_LIST.forEach((t) => {
      const key = `treasure_${t.id}`;
      if (scene.textures.exists(key)) return;

      const canvas = document.createElement('canvas');
      canvas.width = 80;
      canvas.height = 80;
      const ctx = canvas.getContext('2d')!;
      const cx = 40;
      const cy = 40;

      // Soft glow backing
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 38);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      grad.addColorStop(0.7, 'rgba(255, 243, 224, 0.45)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);

      switch (t.id) {
        case 'trex_bone': {
          ctx.fillStyle = '#F5EBE0';
          ctx.strokeStyle = '#D5BDAF';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-22, -8, 44, 16, 4);
          ctx.fill();
          ctx.stroke();
          const drawKnob = (kx: number, ky: number) => {
            ctx.beginPath();
            ctx.arc(kx, ky, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          };
          drawKnob(-22, -10);
          drawKnob(-22, 10);
          drawKnob(22, -10);
          drawKnob(22, 10);
          break;
        }

        case 'tricera_horn': {
          ctx.fillStyle = '#E3D5CA';
          ctx.strokeStyle = '#B79CED';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-20, 20);
          ctx.quadraticCurveTo(5, -15, 25, -22);
          ctx.quadraticCurveTo(5, 5, -10, 25);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#C9ADA7';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-15, 12);
          ctx.lineTo(-6, 22);
          ctx.moveTo(-6, 2);
          ctx.lineTo(4, 12);
          ctx.stroke();
          break;
        }

        case 'ammonite': {
          ctx.fillStyle = '#D6CCC2';
          ctx.strokeStyle = '#8D7B68';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 1.5);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI);
          ctx.stroke();
          break;
        }

        case 'dino_foot': {
          ctx.fillStyle = '#8D6E63';
          ctx.strokeStyle = '#5D4037';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-24, -24, 48, 48, 12);
          ctx.fill();
          ctx.stroke();
          // 3 Claws
          ctx.fillStyle = '#D7CCC8';
          ctx.beginPath();
          ctx.arc(-12, -8, 7, 0, Math.PI * 2);
          ctx.arc(0, -14, 8, 0, Math.PI * 2);
          ctx.arc(12, -8, 7, 0, Math.PI * 2);
          ctx.arc(0, 8, 12, 0, Math.PI * 2);
          ctx.fill();
          break;
        }

        case 'dino_egg': {
          ctx.fillStyle = '#FFE082';
          ctx.strokeStyle = '#FFA000';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 2, 20, 26, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Spots
          ctx.fillStyle = '#FFB300';
          ctx.beginPath();
          ctx.arc(-6, -8, 4, 0, Math.PI * 2);
          ctx.arc(8, 2, 5, 0, Math.PI * 2);
          ctx.arc(-4, 12, 4, 0, Math.PI * 2);
          ctx.fill();
          break;
        }

        case 'red_gem': {
          ctx.fillStyle = '#FF1744';
          ctx.strokeStyle = '#FF8A80';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.lineTo(24, -6);
          ctx.lineTo(0, 24);
          ctx.lineTo(-24, -6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.7)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.lineTo(0, 24);
          ctx.moveTo(-24, -6);
          ctx.lineTo(24, -6);
          ctx.stroke();
          break;
        }

        case 'blue_gem': {
          ctx.fillStyle = '#00B0FF';
          ctx.strokeStyle = '#E1F5FE';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, -25);
          ctx.lineTo(22, -10);
          ctx.lineTo(14, 22);
          ctx.lineTo(-14, 22);
          ctx.lineTo(-22, -10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }

        case 'green_gem': {
          ctx.fillStyle = '#00E676';
          ctx.strokeStyle = '#B9F6CA';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-16, -22);
          ctx.lineTo(16, -22);
          ctx.lineTo(24, 0);
          ctx.lineTo(0, 25);
          ctx.lineTo(-24, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }

        case 'purple_gem': {
          ctx.fillStyle = '#D500F9';
          ctx.strokeStyle = '#EA80FC';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, -26);
          ctx.lineTo(22, -12);
          ctx.lineTo(22, 12);
          ctx.lineTo(0, 26);
          ctx.lineTo(-22, 12);
          ctx.lineTo(-22, -12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Shimmer
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.beginPath();
          ctx.moveTo(0, -26);
          ctx.lineTo(14, -8);
          ctx.lineTo(0, 0);
          ctx.lineTo(-14, -8);
          ctx.fill();
          break;
        }

        case 'yellow_gem': {
          ctx.fillStyle = '#FFEA00';
          ctx.strokeStyle = '#FFF59D';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Facets
          ctx.strokeStyle = '#FF8F00';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-14, -14);
          ctx.lineTo(14, -14);
          ctx.lineTo(14, 14);
          ctx.lineTo(-14, 14);
          ctx.closePath();
          ctx.stroke();
          break;
        }

        case 'pink_diamond': {
          ctx.fillStyle = '#FF4081';
          ctx.strokeStyle = '#FF80AB';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-20, -12);
          ctx.lineTo(20, -12);
          ctx.lineTo(0, 24);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Crown top
          ctx.beginPath();
          ctx.moveTo(-20, -12);
          ctx.lineTo(-10, -22);
          ctx.lineTo(10, -22);
          ctx.lineTo(20, -12);
          ctx.fill();
          ctx.stroke();
          break;
        }

        case 'rainbow_crystal': {
          ctx.fillStyle = '#00E5FF';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, -26);
          ctx.lineTo(18, -4);
          ctx.lineTo(12, 24);
          ctx.lineTo(-12, 24);
          ctx.lineTo(-18, -4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Prism facet lines
          ctx.strokeStyle = '#E040FB';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -26);
          ctx.lineTo(0, 24);
          ctx.moveTo(-18, -4);
          ctx.lineTo(18, -4);
          ctx.stroke();
          break;
        }

        case 'gold_crown': {
          ctx.fillStyle = '#FFC107';
          ctx.strokeStyle = '#FF6F00';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-24, 16);
          ctx.lineTo(24, 16);
          ctx.lineTo(22, -12);
          ctx.lineTo(11, 2);
          ctx.lineTo(0, -18);
          ctx.lineTo(-11, 2);
          ctx.lineTo(-22, -12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Jewels on peaks
          ctx.fillStyle = '#FF1744';
          ctx.beginPath();
          ctx.arc(0, -18, 4, 0, Math.PI * 2);
          ctx.arc(-22, -12, 3.5, 0, Math.PI * 2);
          ctx.arc(22, -12, 3.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        }

        case 'pearl': {
          ctx.fillStyle = '#F5F5F5';
          ctx.strokeStyle = '#E0E0E0';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Pearl iridescent shine
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-7, -7, 6, 0, Math.PI * 2);
          ctx.fill();
          break;
        }

        case 'gold_coin': {
          ctx.fillStyle = '#FFD600';
          ctx.strokeStyle = '#FF6D00';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFF59D';
          ctx.beginPath();
          for (let i = 0; i < 5; i++) {
            const a1 = (i * 72 - 90) * (Math.PI / 180);
            const a2 = (i * 72 + 36 - 90) * (Math.PI / 180);
            const r1 = 14;
            const r2 = 7;
            if (i === 0) ctx.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
            else ctx.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
            ctx.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2);
          }
          ctx.closePath();
          ctx.fill();
          break;
        }

        case 'gold_star': {
          ctx.fillStyle = '#FFEE58';
          ctx.strokeStyle = '#F57F17';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          for (let i = 0; i < 5; i++) {
            const a1 = (i * 72 - 90) * (Math.PI / 180);
            const a2 = (i * 72 + 36 - 90) * (Math.PI / 180);
            const r1 = 25;
            const r2 = 12;
            if (i === 0) ctx.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
            else ctx.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
            ctx.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }

        case 'old_key': {
          ctx.fillStyle = '#FF9800';
          ctx.strokeStyle = '#E65100';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, -14, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFF';
          ctx.beginPath();
          ctx.arc(0, -14, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FF9800';
          ctx.fillRect(-3, -2, 6, 26);
          ctx.strokeRect(-3, -2, 6, 26);
          ctx.fillRect(3, 14, 8, 4);
          ctx.fillRect(3, 20, 6, 4);
          break;
        }

        case 'toy_robot': {
          ctx.fillStyle = '#29B6F6';
          ctx.strokeStyle = '#0277BD';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-18, -14, 36, 32, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFCA28';
          ctx.beginPath();
          ctx.arc(0, -22, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(-2, -18, 4, 5);
          ctx.fillStyle = '#FFF';
          ctx.beginPath();
          ctx.arc(-7, -2, 5, 0, Math.PI * 2);
          ctx.arc(7, -2, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#212121';
          ctx.beginPath();
          ctx.arc(-7, -2, 2.5, 0, Math.PI * 2);
          ctx.arc(7, -2, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#E91E63';
          ctx.fillRect(-8, 9, 16, 3);
          break;
        }

        case 'magic_wand': {
          ctx.save();
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#FFD54F';
          ctx.fillRect(-3, -8, 6, 34);
          // Star head
          ctx.fillStyle = '#EA80FC';
          ctx.strokeStyle = '#AA00FF';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, -14, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          break;
        }

        case 'gold_bell': {
          ctx.fillStyle = '#FFD54F';
          ctx.strokeStyle = '#FF8F00';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-16, 14);
          ctx.quadraticCurveTo(-14, -18, 0, -20);
          ctx.quadraticCurveTo(14, -18, 16, 14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Clapper
          ctx.fillStyle = '#FF6F00';
          ctx.beginPath();
          ctx.arc(0, 16, 5, 0, Math.PI * 2);
          ctx.fill();
          break;
        }

        case 'mini_spaceship': {
          ctx.fillStyle = '#7C4DFF';
          ctx.strokeStyle = '#B388FF';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, 24, 14, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Glass dome
          ctx.fillStyle = '#80D8FF';
          ctx.beginPath();
          ctx.arc(0, -4, 10, Math.PI, 0);
          ctx.fill();
          break;
        }

        case 'pirate_chest': {
          ctx.fillStyle = '#8D6E63';
          ctx.strokeStyle = '#4E342E';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-22, -16, 44, 34, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFCA28';
          ctx.fillRect(-22, -7, 44, 6);
          ctx.fillRect(-4, -16, 8, 34);
          ctx.fillStyle = '#FFD54F';
          ctx.beginPath();
          ctx.arc(0, -2, 4, 0, Math.PI * 2);
          ctx.fill();
          break;
        }

        case 'golden_shovel': {
          ctx.save();
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#FFD700';
          ctx.strokeStyle = '#FF8F00';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(-12, -24, 24, 20, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFE082';
          ctx.fillRect(-3, -4, 6, 26);
          ctx.fillStyle = '#FFD700';
          ctx.beginPath();
          ctx.arc(0, 24, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          break;
        }

        case 'rainbow_egg': {
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(0, 0, 18, 25, 0, 0, Math.PI * 2);
          ctx.clip();
          const colors = ['#FF8A80', '#FFD180', '#FFFF8D', '#CCFF90', '#A7FFEB', '#80D8FF', '#EA80FC'];
          const stripeH = 50 / colors.length;
          colors.forEach((c, idx) => {
            ctx.fillStyle = c;
            ctx.fillRect(-20, -25 + idx * stripeH, 40, stripeH + 1);
          });
          ctx.restore();
          ctx.strokeStyle = '#AB47BC';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, 18, 25, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
      }

      ctx.restore();
      scene.textures.addCanvas(key, canvas);

      // Silhouette version
      const silKey = `sil_${key}`;
      if (!scene.textures.exists(silKey)) {
        const silCanvas = document.createElement('canvas');
        silCanvas.width = 80;
        silCanvas.height = 80;
        const silCtx = silCanvas.getContext('2d')!;

        silCtx.fillStyle = '#B0BEC5';
        silCtx.beginPath();
        silCtx.arc(40, 40, 32, 0, Math.PI * 2);
        silCtx.fill();

        silCtx.fillStyle = '#FFFFFF';
        silCtx.font = 'bold 34px sans-serif';
        silCtx.textAlign = 'center';
        silCtx.textBaseline = 'middle';
        silCtx.fillText('?', 40, 42);

        scene.textures.addCanvas(silKey, silCanvas);
      }
    });
  }

  // 3. Sand Particles (Multi-tone grains)
  private static createSandParticles(scene: Phaser.Scene): void {
    const tones = [
      { key: 'sand_0', color: '#E5BA73' },
      { key: 'sand_1', color: '#D4A056' },
      { key: 'sand_2', color: '#F7D08A' },
      // Snow
      { key: 'snow_0', color: '#FFFFFF' },
      { key: 'snow_1', color: '#E2EAFC' },
      { key: 'snow_2', color: '#D7E3FC' },
      // Beach
      { key: 'beach_0', color: '#F4D06F' },
      { key: 'beach_1', color: '#E9B848' },
      { key: 'beach_2', color: '#FFE494' },
    ];

    tones.forEach(({ key, color }) => {
      if (scene.textures.exists(key)) return;
      const canvas = document.createElement('canvas');
      canvas.width = 24;
      canvas.height = 24;
      const ctx = canvas.getContext('2d')!;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(12, 12, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.arc(9, 9, 4, 0, Math.PI * 2);
      ctx.fill();

      scene.textures.addCanvas(key, canvas);
    });
  }

  // 4. Tire Track
  private static createTireTrack(scene: Phaser.Scene): void {
    if (scene.textures.exists('tire_track')) return;
    const canvas = document.createElement('canvas');
    canvas.width = 28;
    canvas.height = 54;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = 'rgba(120, 80, 40, 0.25)';
    for (let y = 4; y < 50; y += 8) {
      ctx.fillRect(2, y, 8, 4);
      ctx.fillRect(18, y, 8, 4);
    }

    scene.textures.addCanvas('tire_track', canvas);
  }

  // 5. Particles (Dust, Sparkles, Confetti)
  private static createParticles(scene: Phaser.Scene): void {
    if (!scene.textures.exists('dust')) {
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      const ctx = canvas.getContext('2d')!;
      const grad = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
      grad.addColorStop(0, 'rgba(229, 186, 115, 0.9)');
      grad.addColorStop(1, 'rgba(229, 186, 115, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(8, 8, 8, 0, Math.PI * 2);
      ctx.fill();
      scene.textures.addCanvas('dust', canvas);
    }

    if (!scene.textures.exists('sparkle')) {
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FFF176';
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a1 = (i * 90) * (Math.PI / 180);
        const a2 = (i * 90 + 45) * (Math.PI / 180);
        if (i === 0) ctx.moveTo(16 + Math.cos(a1) * 14, 16 + Math.sin(a1) * 14);
        else ctx.lineTo(16 + Math.cos(a1) * 14, 16 + Math.sin(a1) * 14);
        ctx.lineTo(16 + Math.cos(a2) * 4, 16 + Math.sin(a2) * 4);
      }
      ctx.closePath();
      ctx.fill();
      scene.textures.addCanvas('sparkle', canvas);
    }

    const confettiColors = ['#FF5252', '#FFD740', '#69F0AE', '#40C4FF', '#E040FB'];
    confettiColors.forEach((color, i) => {
      const key = `confetti_${i}`;
      if (scene.textures.exists(key)) return;
      const canvas = document.createElement('canvas');
      canvas.width = 14;
      canvas.height = 10;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 14, 10);
      scene.textures.addCanvas(key, canvas);
    });
  }

  // 6. Interactive Playground Props
  private static createProps(scene: Phaser.Scene): void {
    if (!scene.textures.exists('prop_cone')) {
      const canvas = document.createElement('canvas');
      canvas.width = 44;
      canvas.height = 44;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FF6D00';
      ctx.beginPath();
      ctx.arc(22, 22, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(22, 22, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF6D00';
      ctx.beginPath();
      ctx.arc(22, 22, 5, 0, Math.PI * 2);
      ctx.fill();
      scene.textures.addCanvas('prop_cone', canvas);
    }

    if (!scene.textures.exists('prop_rock')) {
      const canvas = document.createElement('canvas');
      canvas.width = 40;
      canvas.height = 36;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#78909C';
      ctx.strokeStyle = '#546E7A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(20, 18, 16, 13, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      scene.textures.addCanvas('prop_rock', canvas);
    }

    if (!scene.textures.exists('prop_ball')) {
      const canvas = document.createElement('canvas');
      canvas.width = 48;
      canvas.height = 48;
      const ctx = canvas.getContext('2d')!;
      const colors = ['#FF5252', '#FFD740', '#448AFF', '#69F0AE'];
      ctx.save();
      ctx.beginPath();
      ctx.arc(24, 24, 22, 0, Math.PI * 2);
      ctx.clip();
      colors.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(24, 24);
        ctx.arc(24, 24, 24, (idx * Math.PI) / 2, ((idx + 1) * Math.PI) / 2);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
      ctx.strokeStyle = '#37474F';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(24, 24, 22, 0, Math.PI * 2);
      ctx.stroke();
      scene.textures.addCanvas('prop_ball', canvas);
    }

    if (!scene.textures.exists('prop_log')) {
      const canvas = document.createElement('canvas');
      canvas.width = 90;
      canvas.height = 36;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#8D6E63';
      ctx.strokeStyle = '#5D4037';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(4, 4, 82, 28, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#A1887F';
      ctx.beginPath();
      ctx.ellipse(74, 18, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      scene.textures.addCanvas('prop_log', canvas);
    }
  }

  // 7. Dump Truck Sprite
  private static createDumpTruck(scene: Phaser.Scene): void {
    if (scene.textures.exists('dump_truck')) return;

    const canvas = document.createElement('canvas');
    canvas.width = 140;
    canvas.height = 90;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#37474F';
    ctx.beginPath();
    ctx.roundRect(14, 6, 26, 12, 4);
    ctx.roundRect(70, 6, 26, 12, 4);
    ctx.roundRect(14, 72, 26, 12, 4);
    ctx.roundRect(70, 72, 26, 12, 4);
    ctx.fill();

    ctx.fillStyle = '#FF9800';
    ctx.strokeStyle = '#E65100';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(10, 16, 75, 58, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFE082';
    ctx.fillRect(16, 22, 63, 46);

    ctx.fillStyle = '#00BCD4';
    ctx.strokeStyle = '#00838F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(85, 18, 45, 54, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E0F7FA';
    ctx.fillRect(100, 24, 24, 42);

    ctx.fillStyle = '#212121';
    ctx.beginPath();
    ctx.arc(114, 34, 3.5, 0, Math.PI * 2);
    ctx.arc(114, 56, 3.5, 0, Math.PI * 2);
    ctx.fill();

    scene.textures.addCanvas('dump_truck', canvas);
  }

  // 8. Pit & Flowers
  private static createPitAndFlowers(scene: Phaser.Scene): void {
    if (!scene.textures.exists('pit')) {
      const canvas = document.createElement('canvas');
      canvas.width = 140;
      canvas.height = 140;
      const ctx = canvas.getContext('2d')!;
      const grad = ctx.createRadialGradient(70, 70, 20, 70, 70, 65);
      grad.addColorStop(0, '#5D4037');
      grad.addColorStop(0.7, '#795548');
      grad.addColorStop(1, 'rgba(121, 85, 72, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(70, 70, 65, 0, Math.PI * 2);
      ctx.fill();
      scene.textures.addCanvas('pit', canvas);
    }

    const flowerColors = ['#FF4081', '#FFEA00', '#7C4DFF'];
    flowerColors.forEach((col, idx) => {
      const key = `flower_${idx}`;
      if (scene.textures.exists(key)) return;
      const canvas = document.createElement('canvas');
      canvas.width = 36;
      canvas.height = 36;
      const ctx = canvas.getContext('2d')!;
      const cx = 18;
      const cy = 18;

      ctx.fillStyle = col;
      for (let i = 0; i < 5; i++) {
        const angle = (i * 72) * (Math.PI / 180);
        const px = cx + Math.cos(angle) * 9;
        const py = cy + Math.sin(angle) * 9;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#FFE082';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();

      scene.textures.addCanvas(key, canvas);
    });
  }

  // 9. Master Trophy
  private static createTrophy(scene: Phaser.Scene): void {
    if (scene.textures.exists('trophy')) return;
    const canvas = document.createElement('canvas');
    canvas.width = 80;
    canvas.height = 80;
    const ctx = canvas.getContext('2d')!;
    const cx = 40;
    const cy = 36;

    ctx.fillStyle = '#FFD700';
    ctx.strokeStyle = '#FF8F00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 8, 20, 0, Math.PI);
    ctx.lineTo(cx + 8, cy + 18);
    ctx.lineTo(cx - 8, cy + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx - 20, cy - 8, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 20, cy - 8, 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#5D4037';
    ctx.fillRect(cx - 16, cy + 18, 32, 14);

    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', cx, cy - 8);

    scene.textures.addCanvas('trophy', canvas);
  }

  // 10. UI Elements
  private static createUIElements(scene: Phaser.Scene): void {
    if (!scene.textures.exists('icon_home')) {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(32, 12);
      ctx.lineTo(52, 28);
      ctx.lineTo(44, 28);
      ctx.lineTo(44, 52);
      ctx.lineTo(20, 52);
      ctx.lineTo(20, 28);
      ctx.lineTo(12, 28);
      ctx.closePath();
      ctx.fill();
      scene.textures.addCanvas('icon_home', canvas);
    }

    if (!scene.textures.exists('icon_horn')) {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '36px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('📯', 32, 34);
      scene.textures.addCanvas('icon_horn', canvas);
    }

    if (!scene.textures.exists('icon_gear')) {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#78909C';
      ctx.font = '36px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚙️', 32, 34);
      scene.textures.addCanvas('icon_gear', canvas);
    }

    if (!scene.textures.exists('icon_arrow')) {
      const canvas = document.createElement('canvas');
      canvas.width = 60;
      canvas.height = 60;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FF3D00';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(30, 50);
      ctx.lineTo(50, 25);
      ctx.lineTo(38, 25);
      ctx.lineTo(38, 10);
      ctx.lineTo(22, 10);
      ctx.lineTo(22, 25);
      ctx.lineTo(10, 25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      scene.textures.addCanvas('icon_arrow', canvas);
    }
  }
}
