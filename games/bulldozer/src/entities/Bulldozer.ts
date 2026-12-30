import Phaser from 'phaser';
import { SoundSynth } from '../services/SoundSynth';

export class Bulldozer {
  public scene: Phaser.Scene;
  public container: Phaser.GameObjects.Container;
  public sprite: Phaser.GameObjects.Sprite;
  public matterBody: MatterJS.BodyType;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };

  private maxSpeed: number = 4.4;
  private turnSpeed: number = 0.12; // Snappier steering
  private currentSpeed: number = 0;
  private isMoving: boolean = false;
  private bounceTimer: number = 0;
  private lastTrackTime: number = 0;
  private dustEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private isTouchingPointer: boolean = false;

  private minX: number = 65;
  private maxX: number = 1920 - 65;
  private minY: number = 65;
  private maxY: number = 1080 - 65;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;

    // 1. Create Matter physics composite body
    const Bodies = scene.matter.bodies;
    const chassis = Bodies.rectangle(0, 0, 56, 48, {
      chamfer: { radius: 8 },
      density: 0.05,
      friction: 0.8,
      frictionAir: 0.12,
    });

    const blade = Bodies.rectangle(38, 0, 20, 72, {
      chamfer: { radius: 6 },
      density: 0.15,
      friction: 0.9,
      frictionAir: 0.12,
      label: 'bulldozer_blade',
    });

    const compoundBody = scene.matter.body.create({
      parts: [chassis, blade],
      friction: 0.7,
      frictionAir: 0.12,
      restitution: 0.05,
      inertia: Infinity, // Prevent rotation locking against static bodies
      label: 'bulldozer',
    });

    this.matterBody = compoundBody;
    scene.matter.body.setPosition(this.matterBody, { x, y });
    scene.matter.world.add(this.matterBody);

    // 2. Visual Container & Sprite
    this.container = scene.add.container(x, y);
    this.container.setDepth(15);

    this.sprite = scene.add.sprite(0, 0, 'bulldozer');
    this.sprite.setOrigin(0.5, 0.5);
    this.container.add(this.sprite);

    // 3. Setup dust particle emitter
    this.setupDust();

    // 4. Setup Keyboard Controls
    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.wasd = {
        up: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        down: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        left: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        right: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }

    // 5. Setup pointer input
    scene.input.on('pointerdown', () => {
      this.isTouchingPointer = true;
      SoundSynth.getInstance().init();
    });
    scene.input.on('pointerup', () => {
      this.isTouchingPointer = false;
    });

    // Start engine idle hum
    SoundSynth.getInstance().startEngine();
  }

  private setupDust(): void {
    const dustParticles = this.scene.add.particles(0, 0, 'dust', {
      speed: { min: 10, max: 35 },
      scale: { start: 0.6, end: 1.4 },
      alpha: { start: 0.7, end: 0 },
      lifespan: 450,
      frequency: -1,
      blendMode: 'NORMAL',
    });
    dustParticles.setDepth(5);
    this.dustEmitter = dustParticles;
  }

  public update(time: number, delta: number): void {
    if (!this.matterBody) return;

    let moveForward = false;
    let targetRotation: number | null = null;

    // Check pointer (Touch / Mouse drag)
    const pointer = this.scene.input.activePointer;
    if (pointer.isDown && pointer.x > 0 && pointer.y > 0) {
      // Don't steer if tapping UI button areas
      const isOverHomeUI = pointer.x < 130 && pointer.y < 130;
      const isOverHornUI = pointer.x > this.scene.cameras.main.width - 130 && pointer.y > this.scene.cameras.main.height - 130;
      const isOverTopUI = pointer.y < 110 && pointer.x > 500 && pointer.x < 780;

      if (!isOverHomeUI && !isOverHornUI && !isOverTopUI) {
        const worldX = pointer.worldX;
        const worldY = pointer.worldY;
        const dx = worldX - this.matterBody.position.x;
        const dy = worldY - this.matterBody.position.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 25) {
          targetRotation = Math.atan2(dy, dx);
          moveForward = true;
        }
      }
    }

    // Check keyboard controls (WASD & Arrows)
    if (this.cursors || this.wasd) {
      const up = this.cursors?.up?.isDown || this.wasd?.up?.isDown;
      const down = this.cursors?.down?.isDown || this.wasd?.down?.isDown;
      const left = this.cursors?.left?.isDown || this.wasd?.left?.isDown;
      const right = this.cursors?.right?.isDown || this.wasd?.right?.isDown;

      if (up || down || left || right) {
        let kdx = 0;
        let kdy = 0;
        if (up) kdy -= 1;
        if (down) kdy += 1;
        if (left) kdx -= 1;
        if (right) kdx += 1;

        if (kdx !== 0 || kdy !== 0) {
          targetRotation = Math.atan2(kdy, kdx);
          moveForward = true;
        }
      }
    }

    const curAngle = this.matterBody.angle;

    // Smooth rotation towards target angle
    if (targetRotation !== null) {
      const diff = Phaser.Math.Angle.Wrap(targetRotation - curAngle);
      // Adaptive turn speed: turns faster when facing opposite direction
      const adaptiveTurnSpeed = Math.abs(diff) > 1.2 ? this.turnSpeed * 1.6 : this.turnSpeed;
      const step = Math.sign(diff) * Math.min(Math.abs(diff), adaptiveTurnSpeed);
      this.scene.matter.body.setAngle(this.matterBody, curAngle + step);
    }

    // Speed acceleration / deceleration
    if (moveForward) {
      this.currentSpeed = Phaser.Math.Linear(this.currentSpeed, this.maxSpeed, 0.09);
      this.isMoving = true;
    } else {
      this.currentSpeed = Phaser.Math.Linear(this.currentSpeed, 0, 0.14);
      if (this.currentSpeed < 0.05) {
        this.currentSpeed = 0;
        this.isMoving = false;
      }
    }

    // Apply forward velocity in the direction of current bulldozer angle
    const angle = this.matterBody.angle;
    let vx = Math.cos(angle) * this.currentSpeed;
    let vy = Math.sin(angle) * this.currentSpeed;

    // Wall repulsion & boundary buffer safety
    const curX = this.matterBody.position.x;
    const curY = this.matterBody.position.y;
    const margin = 80;

    if (curX < margin) {
      vx = Math.max(vx, 0.8); // Nudge right
    } else if (curX > this.maxX - margin + 65) {
      vx = Math.min(vx, -0.8); // Nudge left
    }

    if (curY < margin) {
      vy = Math.max(vy, 0.8); // Nudge down
    } else if (curY > this.maxY - margin + 65) {
      vy = Math.min(vy, -0.8); // Nudge up
    }

    this.scene.matter.body.setVelocity(this.matterBody, { x: vx, y: vy });

    // Enforce safety boundary clamp so it NEVER jams into physical wall boundaries
    const clampedX = Phaser.Math.Clamp(this.matterBody.position.x, this.minX, this.maxX);
    const clampedY = Phaser.Math.Clamp(this.matterBody.position.y, this.minY, this.maxY);
    if (clampedX !== this.matterBody.position.x || clampedY !== this.matterBody.position.y) {
      this.scene.matter.body.setPosition(this.matterBody, { x: clampedX, y: clampedY });
    }

    // Sync visual container position and rotation
    this.container.setPosition(this.matterBody.position.x, this.matterBody.position.y);
    this.container.setRotation(this.matterBody.angle);

    // Cute bouncing wobble while moving
    if (this.isMoving) {
      this.bounceTimer += delta * 0.015;
      const bounce = Math.sin(this.bounceTimer) * 2;
      this.sprite.setScale(1 + Math.sin(this.bounceTimer * 2) * 0.03, 1 - Math.sin(this.bounceTimer * 2) * 0.03);
      this.sprite.setY(bounce);

      // Tire tracks stamp
      if (time - this.lastTrackTime > 220) {
        this.leaveTireTrack();
        this.lastTrackTime = time;
      }

      // Dust particles emission
      if (this.dustEmitter && Math.random() < 0.45) {
        const backX = this.matterBody.position.x - Math.cos(angle) * 35;
        const backY = this.matterBody.position.y - Math.sin(angle) * 35;
        this.dustEmitter.emitParticleAt(backX, backY, 1);
      }
    } else {
      this.sprite.setScale(1, 1);
      this.sprite.setY(0);
    }

    // Sound engine modulation
    const speedRatio = this.currentSpeed / this.maxSpeed;
    SoundSynth.getInstance().updateEngine(speedRatio);
  }

  // Stamp fading tire track on the ground
  private leaveTireTrack(): void {
    const track = this.scene.add.image(
      this.matterBody.position.x - Math.cos(this.matterBody.angle) * 15,
      this.matterBody.position.y - Math.sin(this.matterBody.angle) * 15,
      'tire_track'
    );
    track.setRotation(this.matterBody.angle + Math.PI / 2);
    track.setDepth(2);
    track.setAlpha(0.4);

    this.scene.tweens.add({
      targets: track,
      alpha: 0,
      duration: 7000,
      onComplete: () => {
        track.destroy();
      },
    });
  }

  // Horn animation: hop/bounce + horn sound
  public playHornAction(): void {
    SoundSynth.getInstance().playHorn();

    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: 1.25,
      scaleY: 1.25,
      y: -14,
      yoyo: true,
      duration: 180,
      ease: 'Back.easeOut',
    });

    if (this.dustEmitter) {
      for (let i = 0; i < 6; i++) {
        const a = (i * 60) * (Math.PI / 180);
        const px = this.matterBody.position.x + Math.cos(a) * 25;
        const py = this.matterBody.position.y + Math.sin(a) * 25;
        this.dustEmitter.emitParticleAt(px, py, 1);
      }
    }
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.matterBody.position.x, y: this.matterBody.position.y };
  }

  public destroy(): void {
    SoundSynth.getInstance().stopEngine();
    if (this.dustEmitter) this.dustEmitter.destroy();
    this.container.destroy();
    if (this.scene.matter && this.scene.matter.world && this.matterBody) {
      this.scene.matter.world.remove(this.matterBody);
    }
  }
}
