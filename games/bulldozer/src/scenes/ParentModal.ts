import Phaser from 'phaser';
import { StorageManager } from '../services/StorageManager';
import { SoundSynth } from '../services/SoundSynth';
import { VoiceManager } from '../services/VoiceManager';

export class ParentModal extends Phaser.Scene {
  constructor() {
    super('ParentModal');
  }

  public create(): void {
    const { width, height } = this.scale;
    const storage = StorageManager.getInstance();
    const settings = storage.getSettings();

    // 1. Semi-transparent overlay backdrop
    const backdrop = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6);
    backdrop.setInteractive();

    // 2. Dialog Card
    const dialogW = 560;
    const dialogH = 460;
    const card = this.add.container(width / 2, height / 2);

    const cardBg = this.add.graphics();
    cardBg.fillStyle(0xFFFFFF, 1);
    cardBg.fillRoundedRect(-dialogW / 2, -dialogH / 2, dialogW, dialogH, 24);
    cardBg.lineStyle(5, 0x0288D1, 1);
    cardBg.strokeRoundedRect(-dialogW / 2, -dialogH / 2, dialogW, dialogH, 24);
    card.add(cardBg);

    // Title
    const title = this.add.text(0, -dialogH / 2 + 45, '⚙️ 부모 설정', {
      fontSize: '32px',
      color: '#01579B',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    card.add(title);

    // 1. Volume Section
    const volLabel = this.add.text(-dialogW / 2 + 50, -90, '🔊 소리 크기', {
      fontSize: '22px',
      color: '#37474F',
      fontStyle: 'bold',
    });
    card.add(volLabel);

    const volLevels = [
      { label: '음소거', val: 0 },
      { label: '중간 (50%)', val: 0.5 },
      { label: '크게 (100%)', val: 1.0 },
    ];

    const volButtons: Phaser.GameObjects.Container[] = [];
    volLevels.forEach((vl, idx) => {
      const bx = -dialogW / 2 + 100 + idx * 140;
      const by = -40;
      const isSelected = Math.abs(settings.volume - vl.val) < 0.2;

      const btn = this.createSettingOptionButton(bx, by, vl.label, isSelected, () => {
        SoundSynth.getInstance().playButton();
        storage.updateSettings({ volume: vl.val });
        volButtons.forEach((b, i) => {
          this.updateOptionButtonState(b, i === idx);
        });
      });
      card.add(btn);
      volButtons.push(btn);
    });

    // 2. Voice Section
    const voiceLabel = this.add.text(-dialogW / 2 + 50, 30, '🗣️ 음성 안내', {
      fontSize: '22px',
      color: '#37474F',
      fontStyle: 'bold',
    });
    card.add(voiceLabel);

    const voiceOptions = [
      { label: '켜기', val: true },
      { label: '끄기', val: false },
    ];

    const voiceButtons: Phaser.GameObjects.Container[] = [];
    voiceOptions.forEach((vo, idx) => {
      const bx = -dialogW / 2 + 100 + idx * 160;
      const by = 80;
      const isSelected = settings.voice === vo.val;

      const btn = this.createSettingOptionButton(bx, by, vo.label, isSelected, () => {
        SoundSynth.getInstance().playButton();
        storage.updateSettings({ voice: vo.val });
        voiceButtons.forEach((b, i) => {
          this.updateOptionButtonState(b, i === idx);
        });
      });
      card.add(btn);
      voiceButtons.push(btn);
    });

    // 3. Reset Data Section
    const resetBtn = this.add.container(0, 160);
    const resetBg = this.add.graphics();
    resetBg.fillStyle(0xFFEBEE, 1);
    resetBg.fillRoundedRect(-140, -22, 280, 44, 12);
    resetBg.lineStyle(2, 0xEF5350, 1);
    resetBg.strokeRoundedRect(-140, -22, 280, 44, 12);
    resetBtn.add(resetBg);

    const resetText = this.add.text(0, 0, '🗑️ 도감 및 진행상황 초기화', {
      fontSize: '16px',
      color: '#C62828',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    resetBtn.add(resetText);

    const resetHit = this.add.rectangle(0, 0, 280, 44, 0, 0);
    resetHit.setInteractive({ useHandCursor: true });
    resetBtn.add(resetHit);

    resetHit.on('pointerdown', () => {
      SoundSynth.getInstance().playButton();
      if (confirm('도감 기록을 정말 초기화할까요?')) {
        storage.resetProgress();
        alert('도감이 초기화되었습니다.');
      }
    });
    card.add(resetBtn);

    // 4. Close Button (닫기)
    const closeBtn = this.add.container(0, dialogH / 2 - 40);
    const closeBg = this.add.graphics();
    closeBg.fillStyle(0x0288D1, 1);
    closeBg.fillRoundedRect(-90, -22, 180, 44, 22);
    closeBtn.add(closeBg);

    const closeText = this.add.text(0, 0, '닫기', {
      fontSize: '20px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    closeBtn.add(closeText);

    const closeHit = this.add.rectangle(0, 0, 180, 44, 0, 0);
    closeHit.setInteractive({ useHandCursor: true });
    closeBtn.add(closeHit);

    const closeAction = () => {
      SoundSynth.getInstance().playButton();
      this.tweens.add({
        targets: card,
        scale: 0,
        duration: 200,
        ease: 'Back.easeIn',
        onComplete: () => {
          this.scene.stop();
        },
      });
    };

    closeHit.on('pointerdown', closeAction);
    backdrop.on('pointerdown', closeAction);

    // Animate opening
    card.setScale(0);
    this.tweens.add({
      targets: card,
      scaleX: 1,
      scaleY: 1,
      duration: 280,
      ease: 'Back.easeOut',
    });
  }

  private createSettingOptionButton(
    x: number,
    y: number,
    label: string,
    isSelected: boolean,
    onClick: () => void
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    const bg = this.add.graphics();
    container.add(bg);

    const text = this.add.text(0, 0, label, {
      fontSize: '16px',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    container.add(text);

    const hit = this.add.rectangle(0, 0, 120, 38, 0, 0);
    hit.setInteractive({ useHandCursor: true });
    container.add(hit);

    hit.on('pointerdown', onClick);

    this.renderOptionButton(bg, text, isSelected);
    return container;
  }

  private updateOptionButtonState(container: Phaser.GameObjects.Container, isSelected: boolean): void {
    const bg = container.getAt(0) as Phaser.GameObjects.Graphics;
    const text = container.getAt(1) as Phaser.GameObjects.Text;
    this.renderOptionButton(bg, text, isSelected);
  }

  private renderOptionButton(bg: Phaser.GameObjects.Graphics, text: Phaser.GameObjects.Text, isSelected: boolean): void {
    bg.clear();
    if (isSelected) {
      bg.fillStyle(0x0288D1, 1);
      bg.fillRoundedRect(-58, -18, 116, 36, 18);
      text.setColor('#FFFFFF');
    } else {
      bg.fillStyle(0xECEFF1, 1);
      bg.fillRoundedRect(-58, -18, 116, 36, 18);
      bg.lineStyle(2, 0xCFD8DC, 1);
      bg.strokeRoundedRect(-58, -18, 116, 36, 18);
      text.setColor('#546E7A');
    }
  }
}
