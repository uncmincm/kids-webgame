import Phaser from 'phaser';
import { SoundSynth } from '../services/SoundSynth';
import { Bulldozer } from '../entities/Bulldozer';

export interface HUDConfig {
  showTreasures?: boolean;
  totalTreasures?: number;
  timeLimitSeconds?: number;
  onTimeUp?: () => void;
  onHome: () => void;
  onRainSand?: () => void;
  bulldozer?: Bulldozer;
}

export class HUD {
  private scene: Phaser.Scene;
  private config: HUDConfig;
  private container: Phaser.GameObjects.Container;

  // Home button hold state
  private homeHolding: boolean = false;
  private homeHoldProgress: number = 0;
  private homeGaugeGraphics: Phaser.GameObjects.Graphics;
  private homeButtonBg: Phaser.GameObjects.Arc;

  // Treasure slots & counter
  private treasureSlots: Phaser.GameObjects.Container[] = [];
  private collectedCount: number = 0;
  private totalCount: number = 0;
  private counterText: Phaser.GameObjects.Text | null = null;
  private isCompactMode: boolean = false;

  // Timer state
  private remainingTime: number = 0;
  private timerText: Phaser.GameObjects.Text | null = null;
  private timerBadge: Phaser.GameObjects.Container | null = null;
  private isTimeUpCalled: boolean = false;

  constructor(scene: Phaser.Scene, config: HUDConfig) {
    this.scene = scene;
    this.config = config;

    this.container = scene.add.container(0, 0);
    this.container.setScrollFactor(0);
    this.container.setDepth(100);

    // 1. Home Button (Top Left: x=64, y=64)
    this.homeGaugeGraphics = scene.add.graphics();
    this.container.add(this.homeGaugeGraphics);

    this.homeButtonBg = scene.add.circle(64, 64, 44, 0xFFFFFF, 0.95);
    this.homeButtonBg.setStrokeStyle(4, 0x4CAF50);
    this.homeButtonBg.setInteractive({ useHandCursor: true });
    this.container.add(this.homeButtonBg);

    const homeIcon = scene.add.image(64, 64, 'icon_home');
    homeIcon.setDisplaySize(44, 44);
    homeIcon.setTint(0x2E7D32);
    this.container.add(homeIcon);

    this.setupHomeHoldInteractions();

    // 2. Horn Button (Bottom Right: x=width - 70, y=height - 70)
    const hornX = 1280 - 70;
    const hornY = 720 - 70;

    const hornBg = scene.add.circle(hornX, hornY, 46, 0xFFB300, 0.95);
    hornBg.setStrokeStyle(4, 0xFF6F00);
    hornBg.setInteractive({ useHandCursor: true });
    this.container.add(hornBg);

    const hornIcon = scene.add.image(hornX, hornY, 'icon_horn');
    hornIcon.setDisplaySize(48, 48);
    this.container.add(hornIcon);

    hornBg.on('pointerdown', () => {
      SoundSynth.getInstance().init();
      hornBg.setScale(0.85);
      hornIcon.setScale(0.85);
      if (this.config.bulldozer) {
        this.config.bulldozer.playHornAction();
      } else {
        SoundSynth.getInstance().playHorn();
      }
    });

    hornBg.on('pointerup', () => {
      this.scene.tweens.add({
        targets: [hornBg, hornIcon],
        scaleX: 1,
        scaleY: 1,
        duration: 150,
        ease: 'Back.easeOut',
      });
    });

    hornBg.on('pointerout', () => {
      hornBg.setScale(1);
      hornIcon.setScale(1);
    });

    // 3. Treasure Tracker (Top Center)
    if (config.showTreasures && config.totalTreasures) {
      this.totalCount = config.totalTreasures;
      this.createTreasureTracker(config.totalTreasures);
    }

    // 4. Timer Badge (Top Right)
    if (config.timeLimitSeconds && config.timeLimitSeconds > 0) {
      this.remainingTime = config.timeLimitSeconds;
      this.createTimerBadge();
    }

    // 5. Sand Play "다시 쏟기" Button
    if (config.onRainSand) {
      this.createRainSandButton(config.onRainSand);
    }
  }

  private setupHomeHoldInteractions(): void {
    this.homeButtonBg.on('pointerdown', () => {
      SoundSynth.getInstance().init();
      this.homeHolding = true;
    });

    this.homeButtonBg.on('pointerup', () => {
      this.homeHolding = false;
    });

    this.homeButtonBg.on('pointerout', () => {
      this.homeHolding = false;
    });
  }

  private createTreasureTracker(total: number): void {
    const y = 55;
    this.isCompactMode = total > 6;

    if (!this.isCompactMode) {
      // 1~6 items: Standard spacious circle slots
      const startX = 640 - ((total - 1) * 58) / 2;
      const pillBg = this.scene.add.graphics();
      pillBg.fillStyle(0x000000, 0.35);
      pillBg.fillRoundedRect(startX - 45, y - 30, (total - 1) * 58 + 90, 60, 30);
      this.container.add(pillBg);

      for (let i = 0; i < total; i++) {
        const slotContainer = this.scene.add.container(startX + i * 58, y);
        const slotBg = this.scene.add.circle(0, 0, 22, 0xFFFFFF, 0.3);
        slotBg.setStrokeStyle(3, 0xFFFFFF, 0.8);
        slotContainer.add(slotBg);

        const qText = this.scene.add.text(0, 0, '?', {
          fontSize: '22px',
          color: '#FFFFFF',
          fontStyle: 'bold',
        }).setOrigin(0.5);
        slotContainer.add(qText);

        this.container.add(slotContainer);
        this.treasureSlots.push(slotContainer);
      }
    } else {
      // 7~12+ items: Compact Counter Badge + Mini Dots
      const badgeW = 340;
      const pillBg = this.scene.add.graphics();
      pillBg.fillStyle(0x000000, 0.4);
      pillBg.fillRoundedRect(640 - badgeW / 2, y - 30, badgeW, 60, 30);
      pillBg.lineStyle(3, 0xFFD54F, 0.8);
      pillBg.strokeRoundedRect(640 - badgeW / 2, y - 30, badgeW, 60, 30);
      this.container.add(pillBg);

      // Icon & Numeric Counter text
      const icon = this.scene.add.text(640 - 110, y, '💎', { fontSize: '28px' }).setOrigin(0.5);
      this.container.add(icon);

      this.counterText = this.scene.add.text(640 - 55, y, `0 / ${total}`, {
        fontSize: '26px',
        color: '#FFF9C4',
        fontStyle: 'bold',
      }).setOrigin(0.5);
      this.container.add(this.counterText);

      // Mini progress dots on the right side
      const dotStartX = 640 + 15;
      const dotGap = Math.min(22, 120 / (total - 1));
      for (let i = 0; i < total; i++) {
        const slotContainer = this.scene.add.container(dotStartX + i * dotGap, y);
        const slotBg = this.scene.add.circle(0, 0, 8, 0xFFFFFF, 0.3);
        slotBg.setStrokeStyle(2, 0xFFFFFF, 0.8);
        slotContainer.add(slotBg);

        this.container.add(slotContainer);
        this.treasureSlots.push(slotContainer);
      }
    }
  }

  private createTimerBadge(): void {
    const tx = 1280 - 110;
    const ty = 60;

    this.timerBadge = this.scene.add.container(tx, ty);

    const bg = this.scene.add.graphics();
    bg.fillStyle(0xFFFFFF, 0.95);
    bg.fillRoundedRect(-75, -25, 150, 50, 25);
    bg.lineStyle(3.5, 0x0288D1, 1);
    bg.strokeRoundedRect(-75, -25, 150, 50, 25);
    this.timerBadge.add(bg);

    this.timerText = this.scene.add.text(0, 0, this.formatTime(this.remainingTime), {
      fontSize: '24px',
      color: '#01579B',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.timerBadge.add(this.timerText);

    this.container.add(this.timerBadge);
  }

  private formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `⏱️ ${m}:${s < 10 ? '0' : ''}${s}`;
  }

  public fillNextSlot(treasureId: string): { x: number; y: number } {
    if (this.collectedCount >= this.treasureSlots.length) {
      return { x: 640, y: 55 };
    }

    const slotContainer = this.treasureSlots[this.collectedCount];
    const targetPos = { x: slotContainer.x, y: slotContainer.y };

    slotContainer.removeAll(true);

    if (!this.isCompactMode) {
      const slotBg = this.scene.add.circle(0, 0, 25, 0xFFEB3B, 1);
      slotBg.setStrokeStyle(3, 0xFF6F00, 1);
      slotContainer.add(slotBg);

      const treasureIcon = this.scene.add.image(0, 0, `treasure_${treasureId}`);
      treasureIcon.setDisplaySize(38, 38);
      slotContainer.add(treasureIcon);
    } else {
      // Mini dot illuminated
      const slotBg = this.scene.add.circle(0, 0, 9, 0xFFEB3B, 1);
      slotBg.setStrokeStyle(2, 0xFF6F00, 1);
      slotContainer.add(slotBg);
    }

    slotContainer.setScale(0);
    this.scene.tweens.add({
      targets: slotContainer,
      scaleX: 1.3,
      scaleY: 1.3,
      duration: 250,
      yoyo: true,
      ease: 'Back.easeOut',
    });

    this.collectedCount++;
    if (this.counterText) {
      this.counterText.setText(`${this.collectedCount} / ${this.totalCount}`);
    }

    return targetPos;
  }

  private createRainSandButton(onRain: () => void): void {
    const rx = 1280 - 75;
    const ry = 64;

    const btnBg = this.scene.add.circle(rx, ry, 42, 0xFF7043, 0.95);
    btnBg.setStrokeStyle(4, 0xD84315);
    btnBg.setInteractive({ useHandCursor: true });
    this.container.add(btnBg);

    const btnIcon = this.scene.add.text(rx, ry, '🔄', {
      fontSize: '34px',
    }).setOrigin(0.5);
    this.container.add(btnIcon);

    btnBg.on('pointerdown', () => {
      SoundSynth.getInstance().playButton();
      btnBg.setScale(0.85);
      btnIcon.setScale(0.85);
      onRain();
    });

    btnBg.on('pointerup', () => {
      this.scene.tweens.add({
        targets: [btnBg, btnIcon],
        scaleX: 1,
        scaleY: 1,
        duration: 150,
        ease: 'Back.easeOut',
      });
    });

    btnBg.on('pointerout', () => {
      btnBg.setScale(1);
      btnIcon.setScale(1);
    });
  }

  public update(delta: number): void {
    if (this.homeHolding) {
      this.homeHoldProgress = Math.min(1, this.homeHoldProgress + delta / 1000);
      if (this.homeHoldProgress >= 1) {
        this.homeHolding = false;
        this.homeHoldProgress = 0;
        SoundSynth.getInstance().playButton();
        this.config.onHome();
      }
    } else {
      this.homeHoldProgress = Math.max(0, this.homeHoldProgress - (delta / 1000) * 2.5);
    }

    this.homeGaugeGraphics.clear();
    if (this.homeHoldProgress > 0) {
      this.homeGaugeGraphics.lineStyle(8, 0xFF5722, 1);
      this.homeGaugeGraphics.beginPath();
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + this.homeHoldProgress * Math.PI * 2;
      this.homeGaugeGraphics.arc(64, 64, 52, startAngle, endAngle, false);
      this.homeGaugeGraphics.strokePath();
    }

    if (this.config.timeLimitSeconds && this.config.timeLimitSeconds > 0 && !this.isTimeUpCalled) {
      this.remainingTime = Math.max(0, this.remainingTime - delta / 1000);
      if (this.timerText) {
        this.timerText.setText(this.formatTime(this.remainingTime));

        if (this.remainingTime <= 10 && this.remainingTime > 0) {
          this.timerText.setColor('#D32F2F');
          if (this.timerBadge && !this.scene.tweens.isTweening(this.timerBadge)) {
            this.scene.tweens.add({
              targets: this.timerBadge,
              scaleX: 1.1,
              scaleY: 1.1,
              yoyo: true,
              duration: 400,
            });
          }
        }
      }

      if (this.remainingTime <= 0) {
        this.isTimeUpCalled = true;
        if (this.config.onTimeUp) {
          this.config.onTimeUp();
        }
      }
    }
  }

  public destroy(): void {
    this.container.destroy();
  }
}
