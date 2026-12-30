import Phaser from 'phaser';
import { StorageManager } from '../services/StorageManager';
import { SoundSynth } from '../services/SoundSynth';
import { VoiceManager } from '../services/VoiceManager';

export class TitleScene extends Phaser.Scene {
  private bgBulldozer!: Phaser.GameObjects.Container;
  private bgBulldozerSprite!: Phaser.GameObjects.Sprite;
  private bgDir: number = 1;
  private gearHoldTimer: number = 0;
  private isHoldingGear: boolean = false;
  private gearGauge!: Phaser.GameObjects.Graphics;
  private gearBtnBg!: Phaser.GameObjects.Arc;
  private timeSelectModal: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('TitleScene');
  }

  public create(): void {
    const { width, height } = this.scale;

    // 1. Warm pastel background
    this.createBackground(width, height);

    // 2. Animated Bulldozer in background
    this.createAnimatedBulldozer();

    // 3. Title Logo & "보물 박사" Trophy
    this.createTitle(width);

    // 4. Three Big Picture Buttons
    this.createMenuButtons(width, height);

    // 5. Parent Settings Button (Top Right: 2s Long Press)
    this.createParentSettingsButton(width);
  }

  private createBackground(w: number, h: number): void {
    // Sky
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x81D4FA, 0x81D4FA, 0xB3E5FC, 0xE1F5FE, 1);
    sky.fillRect(0, 0, w, h);

    // Sun
    const sun = this.add.circle(w - 120, 100, 48, 0xFFEE58);
    sun.setStrokeStyle(4, 0xFDD835);
    this.tweens.add({
      targets: sun,
      scale: 1.08,
      yoyo: true,
      repeat: -1,
      duration: 2000,
      ease: 'Sine.easeInOut',
    });

    // Clouds
    const createCloud = (x: number, y: number, scale: number) => {
      const cloud = this.add.container(x, y);
      const c1 = this.add.circle(0, 0, 24 * scale, 0xFFFFFF, 0.9);
      const c2 = this.add.circle(20 * scale, -8 * scale, 28 * scale, 0xFFFFFF, 0.9);
      const c3 = this.add.circle(44 * scale, 0, 22 * scale, 0xFFFFFF, 0.9);
      const c4 = this.add.rectangle(20 * scale, 8 * scale, 50 * scale, 20 * scale, 0xFFFFFF, 0.9);
      cloud.add([c1, c2, c3, c4]);

      this.tweens.add({
        targets: cloud,
        x: x + 60,
        yoyo: true,
        repeat: -1,
        duration: 5000 + Math.random() * 2000,
        ease: 'Sine.easeInOut',
      });
    };

    createCloud(180, 90, 1);
    createCloud(650, 130, 0.8);
    createCloud(1000, 80, 1.1);

    // Back Sand Hills
    const hillBack = this.add.graphics();
    hillBack.fillStyle(0xE5BA73, 1);
    hillBack.beginPath();
    hillBack.moveTo(0, h * 0.55);
    for (let x = 0; x <= w; x += 20) {
      const y = h * 0.52 + Math.sin(x * 0.005) * 40;
      hillBack.lineTo(x, y);
    }
    hillBack.lineTo(w, h);
    hillBack.lineTo(0, h);
    hillBack.closePath();
    hillBack.fill();

    // Front Ground Sand
    const ground = this.add.graphics();
    ground.fillStyle(0xF4D06F, 1);
    ground.beginPath();
    ground.moveTo(0, h * 0.65);
    for (let x = 0; x <= w; x += 20) {
      const y = h * 0.62 + Math.cos(x * 0.004) * 35;
      ground.lineTo(x, y);
    }
    ground.lineTo(w, h);
    ground.lineTo(0, h);
    ground.closePath();
    ground.fill();
  }

  private createAnimatedBulldozer(): void {
    this.bgBulldozer = this.add.container(200, 410);
    this.bgBulldozer.setDepth(5);

    this.bgBulldozerSprite = this.add.sprite(0, 0, 'bulldozer');
    this.bgBulldozerSprite.setScale(0.85);
    this.bgBulldozer.add(this.bgBulldozerSprite);

    this.tweens.add({
      targets: this.bgBulldozerSprite,
      y: -6,
      scaleX: 0.88,
      scaleY: 0.82,
      yoyo: true,
      repeat: -1,
      duration: 220,
      ease: 'Sine.easeInOut',
    });
  }

  private createTitle(w: number): void {
    const titleContainer = this.add.container(w / 2, 110);
    titleContainer.setDepth(10);

    const bannerBg = this.add.graphics();
    bannerBg.fillStyle(0xFFFFFF, 0.9);
    bannerBg.fillRoundedRect(-320, -45, 640, 90, 45);
    bannerBg.lineStyle(6, 0xFF9800, 1);
    bannerBg.strokeRoundedRect(-320, -45, 640, 90, 45);
    titleContainer.add(bannerBg);

    const titleText = this.add.text(0, -2, '부릉부릉 보물 공사장', {
      fontSize: '46px',
      color: '#E65100',
      fontStyle: '900',
      stroke: '#FFF9C4',
      strokeThickness: 4,
    }).setOrigin(0.5);
    titleContainer.add(titleText);

    this.tweens.add({
      targets: titleContainer,
      y: 118,
      yoyo: true,
      repeat: -1,
      duration: 1800,
      ease: 'Sine.easeInOut',
    });

    if (StorageManager.getInstance().isAllCollected()) {
      const trophyContainer = this.add.container(w / 2 + 270, 110);
      const trophy = this.add.image(0, 0, 'trophy').setDisplaySize(64, 64);
      const badge = this.add.text(0, 32, '보물 박사!', {
        fontSize: '16px',
        color: '#D84315',
        fontStyle: 'bold',
        backgroundColor: '#FFF8E1',
        padding: { x: 6, y: 2 },
      }).setOrigin(0.5);

      trophyContainer.add([trophy, badge]);
      this.tweens.add({
        targets: trophyContainer,
        scale: 1.15,
        yoyo: true,
        repeat: -1,
        duration: 1200,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private createMenuButtons(w: number, h: number): void {
    const btnY = h * 0.76;

    // 1. 보물찾기 (Treasure Hunt - opens time chooser modal)
    this.createBigButton(
      w * 0.26,
      btnY,
      '🏆',
      '보물찾기',
      0xFF9800,
      0xE65100,
      () => {
        SoundSynth.getInstance().playButton();
        this.openTimeSelectModal();
      },
      1.15
    );

    // 2. 모래놀이 (Sand Play)
    this.createBigButton(
      w * 0.54,
      btnY,
      '🏖️',
      '모래놀이',
      0x26A69A,
      0x00695C,
      () => {
        VoiceManager.getInstance().speak('모래놀이!', true);
        this.cameras.main.fadeOut(300, 255, 255, 255);
        this.time.delayedCall(300, () => {
          this.scene.start('SandPlayScene');
        });
      },
      1.05
    );

    // 3. 도감 (Sticker Book)
    this.createBigButton(
      w * 0.78,
      btnY,
      '📖',
      '보물 도감',
      0xAB47BC,
      0x6A1B9A,
      () => {
        VoiceManager.getInstance().speak('보물 도감!', true);
        this.cameras.main.fadeOut(300, 255, 255, 255);
        this.time.delayedCall(300, () => {
          this.scene.start('BookScene');
        });
      },
      0.95
    );
  }

  // Time Selection Modal (1분, 2분, 3분, 무제한)
  private openTimeSelectModal(): void {
    if (this.timeSelectModal) return;

    const { width, height } = this.scale;
    this.timeSelectModal = this.add.container(width / 2, height / 2);
    this.timeSelectModal.setDepth(150);

    // Backdrop blocker
    const backdrop = this.add.rectangle(0, 0, width, height, 0x000000, 0.45);
    backdrop.setInteractive();
    this.timeSelectModal.add(backdrop);

    // Modal Card
    const cardW = 600;
    const cardH = 380;
    const card = this.add.graphics();
    card.fillStyle(0xFFFFFF, 1);
    card.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 28);
    card.lineStyle(6, 0xFFA000, 1);
    card.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 28);
    this.timeSelectModal.add(card);

    // Title
    const title = this.add.text(0, -cardH / 2 + 50, '⏱️ 놀이 시간을 골라보세요!', {
      fontSize: '30px',
      color: '#E65100',
      fontStyle: '900',
    }).setOrigin(0.5);
    this.timeSelectModal.add(title);

    // 4 Time Options: [1분] [2분] [3분] [무제한]
    const options = [
      { label: '⏰ 1분', seconds: 60, voice: '1분!', color: 0x4CAF50, stroke: 0x2E7D32 },
      { label: '⏰ 2분', seconds: 120, voice: '2분!', color: 0x29B6F6, stroke: 0x0288D1 },
      { label: '⏰ 3분', seconds: 180, voice: '3분!', color: 0xAB47BC, stroke: 0x6A1B9A },
      { label: '♾️ 무제한', seconds: 0, voice: '시간 제한 없이!', color: 0xFF9800, stroke: 0xE65100 },
    ];

    const btnStartX = -195;
    const btnGapX = 130;
    const btnY = 30;

    options.forEach((opt, idx) => {
      const bx = btnStartX + idx * btnGapX;
      const btn = this.add.container(bx, btnY);

      const bg = this.add.graphics();
      bg.fillStyle(opt.color, 1);
      bg.fillRoundedRect(-55, -55, 110, 110, 20);
      bg.lineStyle(4, opt.stroke, 1);
      bg.strokeRoundedRect(-55, -55, 110, 110, 20);
      btn.add(bg);

      // Icon & Label Text
      const text = this.add.text(0, 0, opt.label, {
        fontSize: '22px',
        color: '#FFFFFF',
        fontStyle: 'bold',
        align: 'center',
        stroke: '#000000',
        strokeThickness: 2,
        wordWrap: { width: 90 },
      }).setOrigin(0.5);
      btn.add(text);

      const hit = this.add.rectangle(0, 0, 110, 110, 0, 0);
      hit.setInteractive({ useHandCursor: true });
      btn.add(hit);

      hit.on('pointerdown', () => {
        SoundSynth.getInstance().playButton();
        VoiceManager.getInstance().speak(opt.voice, true);
        this.timeSelectModal?.destroy();
        this.timeSelectModal = null;

        this.cameras.main.fadeOut(300, 255, 255, 255);
        this.time.delayedCall(300, () => {
          this.scene.start('TreasureScene', { timeLimitSeconds: opt.seconds });
        });
      });

      this.timeSelectModal?.add(btn);
    });

    // Close button (X)
    const closeBtn = this.add.circle(cardW / 2 - 35, -cardH / 2 + 35, 24, 0xEF5350);
    closeBtn.setStrokeStyle(3, 0xC62828);
    closeBtn.setInteractive({ useHandCursor: true });
    this.timeSelectModal.add(closeBtn);

    const closeText = this.add.text(cardW / 2 - 35, -cardH / 2 + 35, '✕', {
      fontSize: '20px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.timeSelectModal.add(closeText);

    const closeModal = () => {
      SoundSynth.getInstance().playButton();
      this.timeSelectModal?.destroy();
      this.timeSelectModal = null;
    };

    closeBtn.on('pointerdown', closeModal);
    backdrop.on('pointerdown', closeModal);

    // Voice cue
    VoiceManager.getInstance().speak('놀이 시간을 골라보세요!');

    // Animate modal pop-in
    this.timeSelectModal.setScale(0);
    this.tweens.add({
      targets: this.timeSelectModal,
      scaleX: 1,
      scaleY: 1,
      duration: 250,
      ease: 'Back.easeOut',
    });
  }

  private createBigButton(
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

    const btnWidth = 190;
    const btnHeight = 130;

    const shadow = this.add.graphics();
    shadow.fillStyle(0x000000, 0.2);
    shadow.fillRoundedRect(-btnWidth / 2 + 4, -btnHeight / 2 + 6, btnWidth, btnHeight, 28);
    container.add(shadow);

    const bg = this.add.graphics();
    bg.fillStyle(bgColor, 1);
    bg.fillRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 28);
    bg.lineStyle(5, strokeColor, 1);
    bg.strokeRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 28);
    container.add(bg);

    const shine = this.add.graphics();
    shine.fillStyle(0xFFFFFF, 0.28);
    shine.fillRoundedRect(-btnWidth / 2 + 8, -btnHeight / 2 + 6, btnWidth - 16, 44, 18);
    container.add(shine);

    const iconText = this.add.text(0, -18, icon, {
      fontSize: '46px',
    }).setOrigin(0.5);
    container.add(iconText);

    const labelText = this.add.text(0, 32, label, {
      fontSize: '26px',
      color: '#FFFFFF',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);
    container.add(labelText);

    const hitArea = this.add.rectangle(0, 0, btnWidth, btnHeight, 0x000000, 0);
    hitArea.setInteractive({ useHandCursor: true });
    container.add(hitArea);

    hitArea.on('pointerdown', () => {
      container.setScale(scale * 0.9);
    });

    hitArea.on('pointerup', () => {
      this.tweens.add({
        targets: container,
        scaleX: scale,
        scaleY: scale,
        duration: 150,
        ease: 'Back.easeOut',
        onComplete: onClick,
      });
    });

    hitArea.on('pointerout', () => {
      container.setScale(scale);
    });
  }

  private createParentSettingsButton(w: number): void {
    const x = w - 64;
    const y = 64;

    this.gearGauge = this.add.graphics();
    this.gearGauge.setDepth(29);

    this.gearBtnBg = this.add.circle(x, y, 36, 0xFFFFFF, 0.85);
    this.gearBtnBg.setStrokeStyle(3, 0x90A4AE);
    this.gearBtnBg.setInteractive({ useHandCursor: true });
    this.gearBtnBg.setDepth(30);

    const gearIcon = this.add.image(x, y, 'icon_gear');
    gearIcon.setDisplaySize(38, 38);
    gearIcon.setDepth(31);

    this.gearBtnBg.on('pointerdown', () => {
      SoundSynth.getInstance().init();
      this.isHoldingGear = true;
    });

    this.gearBtnBg.on('pointerup', () => {
      this.isHoldingGear = false;
    });

    this.gearBtnBg.on('pointerout', () => {
      this.isHoldingGear = false;
    });
  }

  public override update(_time: number, delta: number): void {
    if (this.bgBulldozer) {
      this.bgBulldozer.x += this.bgDir * 1.8;
      if (this.bgDir === 1 && this.bgBulldozer.x > 1150) {
        this.bgDir = -1;
        this.bgBulldozer.setScale(-1, 1);
      } else if (this.bgDir === -1 && this.bgBulldozer.x < 130) {
        this.bgDir = 1;
        this.bgBulldozer.setScale(1, 1);
      }
    }

    if (this.isHoldingGear) {
      this.gearHoldTimer = Math.min(2000, this.gearHoldTimer + delta);
      if (this.gearHoldTimer >= 2000) {
        this.isHoldingGear = false;
        this.gearHoldTimer = 0;
        SoundSynth.getInstance().playButton();
        this.scene.launch('ParentModal');
      }
    } else {
      this.gearHoldTimer = Math.max(0, this.gearHoldTimer - delta * 3);
    }

    this.gearGauge.clear();
    if (this.gearHoldTimer > 0) {
      const ratio = this.gearHoldTimer / 2000;
      this.gearGauge.lineStyle(6, 0x0288D1, 1);
      this.gearGauge.beginPath();
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + ratio * Math.PI * 2;
      this.gearGauge.arc(1280 - 64, 64, 44, startAngle, endAngle, false);
      this.gearGauge.strokePath();
    }
  }
}
