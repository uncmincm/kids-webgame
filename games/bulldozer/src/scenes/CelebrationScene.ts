import Phaser from 'phaser';
import { TreasureItem, ThemeType } from '../types';
import { SoundSynth } from '../services/SoundSynth';
import { VoiceManager } from '../services/VoiceManager';

export class CelebrationScene extends Phaser.Scene {
  private foundTreasures: TreasureItem[] = [];
  private theme: ThemeType = 'desert';

  constructor() {
    super('CelebrationScene');
  }

  public init(data: { treasures: TreasureItem[]; theme: ThemeType }): void {
    this.foundTreasures = data.treasures || [];
    this.theme = data.theme || 'desert';
  }

  public create(): void {
    const { width, height } = this.scale;

    // 1. Festive Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0xFFF9C4, 0xFFE082, 0xFFD54F, 0xFFCA28, 1);
    bg.fillRect(0, 0, width, height);

    // 2. Play Victory Fanfare & Voice Praise
    SoundSynth.getInstance().playVictoryFanfare();
    this.time.delayedCall(400, () => {
      VoiceManager.getInstance().speak('보물을 다 찾았어! 최고야!', true);
    });

    // 3. Fireworks & Confetti
    this.createConfettiEmitters(width, height);

    // 4. Celebration Title Banner
    this.createVictoryBanner(width);

    // 5. Display Collected Treasure Cards
    this.createTreasureCards(width, height);

    // 6. Action Buttons: [▶️ 한 판 더] [🏠 처음으로] [📖 도감]
    this.createButtons(width, height);
  }

  private createConfettiEmitters(w: number, h: number): void {
    const colors = [0, 1, 2, 3, 4];
    colors.forEach((idx) => {
      const emitter = this.add.particles(0, 0, `confetti_${idx}`, {
        x: { min: 50, max: w - 50 },
        y: -20,
        lifespan: 3500,
        speedY: { min: 120, max: 280 },
        speedX: { min: -60, max: 60 },
        angle: { min: 0, max: 360 },
        rotate: { start: 0, end: 720 },
        scale: { start: 1.4, end: 0.8 },
        frequency: 220,
      });
      emitter.setDepth(5);
    });

    // Sparkle fireworks
    for (let i = 0; i < 6; i++) {
      this.time.delayedCall(i * 600, () => {
        const fx = 150 + Math.random() * (w - 300);
        const fy = 100 + Math.random() * (h * 0.4);
        for (let j = 0; j < 12; j++) {
          const a = (j * 30) * (Math.PI / 180);
          const star = this.add.image(fx, fy, 'sparkle');
          star.setDepth(6);
          this.tweens.add({
            targets: star,
            x: fx + Math.cos(a) * 80,
            y: fy + Math.sin(a) * 80,
            scale: 1.6,
            alpha: 0,
            duration: 900,
            onComplete: () => star.destroy(),
          });
        }
      });
    }
  }

  private createVictoryBanner(w: number): void {
    const container = this.add.container(w / 2, 100);
    container.setDepth(10);

    const banner = this.add.graphics();
    banner.fillStyle(0xFFFFFF, 0.95);
    banner.fillRoundedRect(-320, -45, 640, 90, 45);
    banner.lineStyle(6, 0xFF6F00, 1);
    banner.strokeRoundedRect(-320, -45, 640, 90, 45);
    container.add(banner);

    const text = this.add.text(0, -2, '🎉 보물을 다 찾았어! 🎉', {
      fontSize: '44px',
      color: '#E65100',
      fontStyle: '900',
    }).setOrigin(0.5);
    container.add(text);

    container.setScale(0);
    this.tweens.add({
      targets: container,
      scaleX: 1,
      scaleY: 1,
      duration: 500,
      ease: 'Back.easeOut',
    });
  }

  private createTreasureCards(w: number, h: number): void {
    const count = this.foundTreasures.length;
    const startX = w / 2 - ((count - 1) * 160) / 2;
    const cardY = h * 0.46;

    this.foundTreasures.forEach((item, idx) => {
      const card = this.add.container(startX + idx * 160, cardY);
      card.setDepth(15);
      card.setScale(0);

      // Card plate
      const bg = this.add.graphics();
      bg.fillStyle(0xFFFFFF, 0.95);
      bg.fillRoundedRect(-65, -85, 130, 170, 24);
      bg.lineStyle(4, 0xFFA000, 1);
      bg.strokeRoundedRect(-65, -85, 130, 170, 24);
      card.add(bg);

      // Treasure Sprite
      const sprite = this.add.sprite(0, -25, `treasure_${item.id}`);
      sprite.setDisplaySize(70, 70);
      card.add(sprite);

      // Name Label
      const nameText = this.add.text(0, 42, item.name, {
        fontSize: '16px',
        color: '#5D4037',
        fontStyle: 'bold',
        wordWrap: { width: 115 },
        align: 'center',
      }).setOrigin(0.5);
      card.add(nameText);

      // Pop in cards sequentially
      this.tweens.add({
        targets: card,
        scaleX: 1,
        scaleY: 1,
        duration: 450,
        delay: 300 + idx * 180,
        ease: 'Back.easeOut',
      });
    });
  }

  private createButtons(w: number, h: number): void {
    const btnY = h * 0.82;

    // 1. 한 판 더 (Play Again)
    this.createActionButton(
      w * 0.3,
      btnY,
      '▶️',
      '한 판 더!',
      0x4CAF50,
      0x2E7D32,
      () => {
        VoiceManager.getInstance().speak('한 판 더!', true);
        this.scene.start('TreasureScene');
      },
      1.1
    );

    // 2. 처음으로 (Home)
    this.createActionButton(
      w * 0.52,
      btnY,
      '🏠',
      '처음으로',
      0xFF9800,
      0xE65100,
      () => {
        VoiceManager.getInstance().speak('처음으로!', true);
        this.scene.start('TitleScene');
      },
      1.0
    );

    // 3. 도감 보기 (Sticker Book)
    this.createActionButton(
      w * 0.72,
      btnY,
      '📖',
      '도감 보기',
      0xAB47BC,
      0x6A1B9A,
      () => {
        VoiceManager.getInstance().speak('도감 보기!', true);
        this.scene.start('BookScene');
      },
      1.0
    );
  }

  private createActionButton(
    x: number,
    y: number,
    icon: string,
    label: string,
    bgColor: number,
    strokeColor: number,
    onClick: () => void,
    scale: number = 1.0
  ): void {
    const container = this.add.container(x, y);
    container.setDepth(20);
    container.setScale(scale);

    const btnWidth = 170;
    const btnHeight = 90;

    const bg = this.add.graphics();
    bg.fillStyle(bgColor, 1);
    bg.fillRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 22);
    bg.lineStyle(4, strokeColor, 1);
    bg.strokeRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 22);
    container.add(bg);

    const text = this.add.text(0, 0, `${icon} ${label}`, {
      fontSize: '22px',
      color: '#FFFFFF',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 2.5,
    }).setOrigin(0.5);
    container.add(text);

    const hit = this.add.rectangle(0, 0, btnWidth, btnHeight, 0, 0);
    hit.setInteractive({ useHandCursor: true });
    container.add(hit);

    hit.on('pointerdown', () => {
      SoundSynth.getInstance().playButton();
      container.setScale(scale * 0.9);
    });

    hit.on('pointerup', () => {
      this.tweens.add({
        targets: container,
        scaleX: scale,
        scaleY: scale,
        duration: 150,
        ease: 'Back.easeOut',
        onComplete: onClick,
      });
    });

    hit.on('pointerout', () => {
      container.setScale(scale);
    });
  }
}
