import Phaser from 'phaser';
import { Bulldozer } from '../entities/Bulldozer';
import { DumpTruck } from '../entities/DumpTruck';
import { Pit } from '../entities/Pit';
import { HUD } from '../ui/HUD';
import { SoundSynth } from '../services/SoundSynth';
import { VoiceManager } from '../services/VoiceManager';

interface SandParticleData {
  body: MatterJS.BodyType;
  image: Phaser.GameObjects.Image;
}

export class SandPlayScene extends Phaser.Scene {
  private bulldozer!: Bulldozer;
  private dumpTruck!: DumpTruck;
  private pit!: Pit;
  private hud!: HUD;
  private worldWidth: number = 1920;
  private worldHeight: number = 1080;

  private sandParticles: SandParticleData[] = [];

  constructor() {
    super('SandPlayScene');
  }

  public create(): void {
    // 1. Matter Physics Bounds
    this.matter.world.setBounds(0, 0, this.worldWidth, this.worldHeight, 40, true, true, true, true);

    // 2. Render Playground Background
    this.createWorldGround();

    // 3. Spawn Interactive Pit (Center-Right: 1300, 450)
    this.pit = new Pit(this, 1300, 450);

    // 4. Spawn Interactive Dump Truck (Left: 250, 800)
    this.dumpTruck = new DumpTruck(this, 250, 800, (dumpX, dumpY, count) => {
      this.spawnSandCluster(dumpX, dumpY, count + 4);
    });

    // 5. Spawn 3~4 Large Sand Piles
    this.spawnLargeSandPiles();

    // 6. Scatter Toys (Logs, Beach balls, Cones, Rocks)
    this.spawnPlaygroundToys();

    // 7. Spawn Bulldozer
    this.bulldozer = new Bulldozer(this, 750, 550);

    // 8. Camera Setup
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.cameras.main.startFollow(this.bulldozer.container, true, 0.08, 0.08);

    // 9. HUD with Rain Sand button
    this.hud = new HUD(this, {
      showTreasures: false,
      bulldozer: this.bulldozer,
      onHome: () => {
        this.cleanUp();
        this.scene.start('TitleScene');
      },
      onRainSand: () => {
        this.rainSandShower();
      },
    });

    // 10. Push Sound Listener
    this.matter.world.on('collisionstart', (event: Phaser.Physics.Matter.Events.CollisionStartEvent) => {
      event.pairs.forEach((pair) => {
        const isBlade = pair.bodyA.label === 'bulldozer_blade' || pair.bodyB.label === 'bulldozer_blade';
        const isSand = pair.bodyA.label === 'sand' || pair.bodyB.label === 'sand';
        if (isBlade && isSand) {
          SoundSynth.getInstance().playPushSand();
        }
      });
    });

    // 11. Initial Greeting Voice
    this.time.delayedCall(400, () => {
      VoiceManager.getInstance().speak('마음껏 놀아보자!', true);
    });
  }

  private createWorldGround(): void {
    const bg = this.add.graphics();
    bg.fillStyle(0xF7E1B5, 1);
    bg.fillRect(0, 0, this.worldWidth, this.worldHeight);

    // Decorative grass patches along edges
    bg.fillStyle(0x9CCC65, 0.7);
    bg.fillCircle(150, 150, 100);
    bg.fillCircle(1800, 150, 120);
    bg.fillCircle(1800, 950, 110);
    bg.fillCircle(150, 950, 100);

    // Border fence line
    bg.lineStyle(16, 0x8D6E63, 0.6);
    bg.strokeRect(10, 10, this.worldWidth - 20, this.worldHeight - 20);
  }

  private spawnLargeSandPiles(): void {
    const piles = [
      { x: 500, y: 350, count: 65 },
      { x: 1000, y: 320, count: 70 },
      { x: 750, y: 800, count: 65 },
      { x: 1550, y: 780, count: 60 },
      { x: 1450, y: 350, count: 50 },
    ];

    piles.forEach((p) => {
      this.spawnSandCluster(p.x, p.y, p.count);
    });
  }

  private spawnSandCluster(cx: number, cy: number, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.sandParticles.length >= 500) break;

      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * 85;
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist;

      const toneIdx = Math.floor(Math.random() * 3);
      const image = this.add.image(px, py, `sand_${toneIdx}`);
      image.setDisplaySize(22, 22);
      image.setDepth(8);

      const body = this.matter.add.circle(px, py, 11, {
        friction: 0.85,
        frictionAir: 0.18,
        density: 0.008,
        restitution: 0.05,
        label: 'sand',
      });

      this.sandParticles.push({ body, image });
    }
  }

  private spawnPlaygroundToys(): void {
    // 1. Pushable Log
    const log = this.add.image(950, 600, 'prop_log');
    log.setDepth(10);
    const logBody = this.matter.add.rectangle(950, 600, 82, 28, {
      chamfer: { radius: 10 },
      friction: 0.8,
      frictionAir: 0.1,
      density: 0.04,
      restitution: 0.1,
    });
    this.sandParticles.push({ body: logBody, image: log });

    // 2. Beach Balls (Light and bouncy)
    const ballLocs = [{ x: 620, y: 620 }, { x: 1400, y: 250 }];
    ballLocs.forEach((loc) => {
      const ball = this.add.image(loc.x, loc.y, 'prop_ball');
      ball.setDepth(10);
      const ballBody = this.matter.add.circle(loc.x, loc.y, 22, {
        friction: 0.2,
        frictionAir: 0.02,
        density: 0.005,
        restitution: 0.8,
      });
      this.sandParticles.push({ body: ballBody, image: ball });
    });

    // 3. Cones & Rocks
    const cones = [{ x: 380, y: 600 }, { x: 1200, y: 700 }, { x: 1650, y: 400 }];
    cones.forEach((c) => {
      const cone = this.add.image(c.x, c.y, 'prop_cone');
      cone.setDepth(9);
      const body = this.matter.add.circle(c.x, c.y, 16, {
        friction: 0.7,
        frictionAir: 0.1,
        density: 0.02,
        restitution: 0.2,
      });
      this.sandParticles.push({ body, image: cone });
    });
  }

  private rainSandShower(): void {
    SoundSynth.getInstance().playSandRain();
    VoiceManager.getInstance().speak('모래가 우르르 쏟아져요!');

    const bPos = this.bulldozer.getPosition();
    const spawnX = bPos.x + (Math.random() * 200 - 100);
    const spawnY = Math.max(100, bPos.y - 150);

    for (let i = 0; i < 28; i++) {
      this.time.delayedCall(i * 35, () => {
        if (this.sandParticles.length >= 350) {
          // Recycle oldest particle if capped
          const old = this.sandParticles.shift();
          if (old) {
            this.matter.world.remove(old.body);
            old.image.destroy();
          }
        }

        const px = spawnX + (Math.random() * 120 - 60);
        const py = spawnY + (Math.random() * 60 - 30);
        const toneIdx = Math.floor(Math.random() * 3);

        const image = this.add.image(px, py, `sand_${toneIdx}`);
        image.setDisplaySize(22, 22);
        image.setDepth(8);

        const body = this.matter.add.circle(px, py, 11, {
          friction: 0.85,
          frictionAir: 0.18,
          density: 0.008,
          restitution: 0.05,
          label: 'sand',
        });

        // Downward pop impulse
        this.matter.body.setVelocity(body, {
          x: (Math.random() - 0.5) * 4,
          y: 3 + Math.random() * 4,
        });

        this.sandParticles.push({ body, image });
      });
    }
  }

  public override update(time: number, delta: number): void {
    // 1. Update Bulldozer
    if (this.bulldozer) {
      this.bulldozer.update(time, delta);
    }

    // 2. Sync Particles & Check Truck / Pit
    for (let i = this.sandParticles.length - 1; i >= 0; i--) {
      const p = this.sandParticles[i];
      p.image.setPosition(p.body.position.x, p.body.position.y);
      p.image.setRotation(p.body.angle);

      // Only check sand particles for truck & pit
      if (p.body.label === 'sand') {
        // Check Dump Truck
        if (this.dumpTruck && this.dumpTruck.checkSandParticle(p.body.position.x, p.body.position.y)) {
          this.matter.world.remove(p.body);
          p.image.destroy();
          this.sandParticles.splice(i, 1);
          continue;
        }

        // Check Pit
        if (this.pit && this.pit.checkSandParticle(p.body.position.x, p.body.position.y)) {
          this.matter.world.remove(p.body);
          p.image.destroy();
          this.sandParticles.splice(i, 1);
          continue;
        }
      }
    }

    // 3. Update HUD
    if (this.hud) {
      this.hud.update(delta);
    }
  }

  private cleanUp(): void {
    if (this.bulldozer) {
      this.bulldozer.destroy();
    }
    if (this.dumpTruck) {
      this.dumpTruck.destroy();
    }
    if (this.pit) {
      this.pit.destroy();
    }
    if (this.hud) {
      this.hud.destroy();
    }
  }
}
