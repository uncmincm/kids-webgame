import Phaser from 'phaser';
import { SoundSynth } from '../services/SoundSynth';

export class DumpTruck {
  private scene: Phaser.Scene;
  public container: Phaser.GameObjects.Container;
  private sprite: Phaser.GameObjects.Sprite;
  private cargoFillBar: Phaser.GameObjects.Graphics;
  private cargoCount: number = 0;
  private maxCargo: number = 10;
  private isDelivering: boolean = false;
  private homePos: { x: number; y: number };
  private onDumpCallback: (x: number, y: number, count: number) => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    onDump: (x: number, y: number, count: number) => void
  ) {
    this.scene = scene;
    this.homePos = { x, y };
    this.onDumpCallback = onDump;

    this.container = scene.add.container(x, y);
    this.container.setDepth(12);

    this.sprite = scene.add.sprite(0, 0, 'dump_truck');
    this.container.add(this.sprite);

    // Visual cargo load indicator inside truck bed
    this.cargoFillBar = scene.add.graphics();
    this.container.add(this.cargoFillBar);

    this.updateCargoVisual();
  }

  public checkSandParticle(px: number, py: number): boolean {
    if (this.isDelivering) return false;

    // Cargo area relative to container: x: -50..10, y: -20..20 in truck local space
    const localX = px - this.container.x;
    const localY = py - this.container.y;

    if (localX >= -55 && localX <= 15 && localY >= -25 && localY <= 25) {
      this.addCargo();
      return true; // Caught particle
    }
    return false;
  }

  private addCargo(): void {
    if (this.isDelivering) return;
    this.cargoCount++;
    this.updateCargoVisual();

    // Small bounce on receiving dirt
    this.scene.tweens.add({
      targets: this.sprite,
      scaleY: 1.08,
      duration: 80,
      yoyo: true,
    });

    if (this.cargoCount >= this.maxCargo) {
      this.startDelivery();
    }
  }

  private updateCargoVisual(): void {
    this.cargoFillBar.clear();
    if (this.cargoCount > 0) {
      const fillRatio = Math.min(1, this.cargoCount / this.maxCargo);
      this.cargoFillBar.fillStyle(0x795548, 0.9);
      // Fill truck bed: left -50, top -18, width 55, height 36
      const h = 36 * fillRatio;
      this.cargoFillBar.fillRoundedRect(-50, 18 - h, 55, h, 4);
    }
  }

  private startDelivery(): void {
    this.isDelivering = true;
    SoundSynth.getInstance().playDumpTruckHorn();

    // 1. Hop / Wiggle
    this.scene.tweens.add({
      targets: this.container,
      scaleX: 1.1,
      scaleY: 1.1,
      duration: 200,
      yoyo: true,
      onComplete: () => {
        // 2. Drive off to the right (dump site)
        const dumpX = this.homePos.x + 850;
        const dumpY = this.homePos.y + 150;

        this.scene.tweens.add({
          targets: this.container,
          x: dumpX,
          y: dumpY,
          duration: 2200,
          ease: 'Sine.easeInOut',
          onComplete: () => {
            // 3. Dump sand!
            SoundSynth.getInstance().playSandRain();
            this.onDumpCallback(dumpX, dumpY, this.cargoCount);
            this.cargoCount = 0;
            this.updateCargoVisual();

            // 4. Turn around and drive back
            this.container.setScale(-1, 1); // Face left
            this.scene.tweens.add({
              targets: this.container,
              x: this.homePos.x,
              y: this.homePos.y,
              duration: 2200,
              delay: 400,
              ease: 'Sine.easeInOut',
              onComplete: () => {
                this.container.setScale(1, 1); // Face right
                this.isDelivering = false;
                SoundSynth.getInstance().playDumpTruckHorn();
              },
            });
          },
        });
      },
    });
  }

  public getCargoBounds(): { x: number; y: number; radius: number } {
    return {
      x: this.container.x - 20,
      y: this.container.y,
      radius: 40,
    };
  }

  public destroy(): void {
    this.container.destroy();
  }
}
