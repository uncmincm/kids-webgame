import Phaser from 'phaser';
import { SoundSynth } from '../services/SoundSynth';

export class Pit {
  private scene: Phaser.Scene;
  public container: Phaser.GameObjects.Container;
  private pitSprite: Phaser.GameObjects.Sprite;
  private fillGraphics: Phaser.GameObjects.Graphics;
  private flowers: Phaser.GameObjects.Sprite[] = [];

  private x: number;
  private y: number;
  private radius: number = 60;
  private sandCount: number = 0;
  private maxSand: number = 8;
  private isBloomed: boolean = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    this.x = x;
    this.y = y;

    this.container = scene.add.container(x, y);
    this.container.setDepth(4);

    this.pitSprite = scene.add.sprite(0, 0, 'pit');
    this.container.add(this.pitSprite);

    this.fillGraphics = scene.add.graphics();
    this.container.add(this.fillGraphics);
  }

  public checkSandParticle(px: number, py: number): boolean {
    if (this.isBloomed) return false;

    const dist = Phaser.Math.Distance.Between(this.x, this.y, px, py);
    if (dist < this.radius * 0.75) {
      this.addSand();
      return true;
    }
    return false;
  }

  private addSand(): void {
    if (this.isBloomed) return;
    this.sandCount++;

    const ratio = Math.min(1, this.sandCount / this.maxSand);
    this.fillGraphics.clear();
    this.fillGraphics.fillStyle(0x8D6E63, 0.85);
    this.fillGraphics.beginPath();
    this.fillGraphics.arc(0, 0, this.radius * 0.7 * ratio, 0, Math.PI * 2);
    this.fillGraphics.fill();

    if (this.sandCount >= this.maxSand) {
      this.bloom();
    }
  }

  private bloom(): void {
    this.isBloomed = true;
    SoundSynth.getInstance().playFlowerBloom();

    // Fill completely with grassy ground
    this.fillGraphics.clear();
    this.fillGraphics.fillStyle(0x81C784, 0.95);
    this.fillGraphics.beginPath();
    this.fillGraphics.arc(0, 0, this.radius * 0.75, 0, Math.PI * 2);
    this.fillGraphics.fill();

    // Spawn 5 blooming flowers in cute formation
    const offsets = [
      { x: 0, y: 0, f: 0 },
      { x: -22, y: -15, f: 1 },
      { x: 22, y: -12, f: 2 },
      { x: -16, y: 18, f: 2 },
      { x: 18, y: 16, f: 1 },
    ];

    offsets.forEach((off, idx) => {
      const flower = this.scene.add.sprite(off.x, off.y, `flower_${off.f}`);
      flower.setScale(0);
      this.container.add(flower);
      this.flowers.push(flower);

      this.scene.tweens.add({
        targets: flower,
        scale: 1,
        duration: 450,
        delay: idx * 100,
        ease: 'Back.easeOut',
      });
    });

    // Magic sparkle burst around the bloomed flowers
    for (let i = 0; i < 8; i++) {
      const angle = (i * 45) * (Math.PI / 180);
      const sx = this.x + Math.cos(angle) * 35;
      const sy = this.y + Math.sin(angle) * 35;
      const star = this.scene.add.image(sx, sy, 'sparkle');
      star.setDepth(15);
      star.setScale(0);

      this.scene.tweens.add({
        targets: star,
        scale: 1.2,
        alpha: 0,
        y: sy - 30,
        duration: 800,
        delay: i * 50,
        onComplete: () => star.destroy(),
      });
    }
  }

  public reset(): void {
    this.isBloomed = false;
    this.sandCount = 0;
    this.fillGraphics.clear();
    this.flowers.forEach(f => f.destroy());
    this.flowers = [];
  }

  public destroy(): void {
    this.container.destroy();
  }
}
