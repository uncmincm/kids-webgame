import Phaser from 'phaser';
import { StorageManager } from '../services/StorageManager';
import { SoundSynth } from '../services/SoundSynth';
import { VoiceManager } from '../services/VoiceManager';
import { TREASURE_LIST, TreasureItem } from '../types';
import { HUD } from '../ui/HUD';

export class BookScene extends Phaser.Scene {
  private hud!: HUD;
  private modalContainer: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('BookScene');
  }

  public create(): void {
    const { width, height } = this.scale;

    // 1. Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0xFFF3E0, 0xFFE0B2, 0xFFCC80, 0xFFB74D, 1);
    bg.fillRect(0, 0, width, height);

    // 2. Sticker Book Page Binder
    this.createBookBinder(width, height);

    // 3. Header Banner & Progress
    this.createHeader(width);

    // 4. 24 Sticker Grid (6 columns x 4 rows)
    this.createStickerGrid(width, height);

    // 5. HUD with 1s hold Home Button
    this.hud = new HUD(this, {
      showTreasures: false,
      onHome: () => {
        this.scene.start('TitleScene');
      },
    });

    // Voice greeting
    this.time.delayedCall(400, () => {
      VoiceManager.getInstance().speak('보물 도감이에요! 찾은 보물을 눌러보세요.');
    });
  }

  private createBookBinder(w: number, h: number): void {
    const margin = 28;
    const bookBg = this.add.graphics();

    bookBg.fillStyle(0x000000, 0.15);
    bookBg.fillRoundedRect(margin + 6, margin + 8, w - (margin * 2), h - (margin * 2), 24);

    bookBg.fillStyle(0xFFFFFF, 0.97);
    bookBg.fillRoundedRect(margin, margin, w - (margin * 2), h - (margin * 2), 24);
    bookBg.lineStyle(4, 0xBCAAA4, 1);
    bookBg.strokeRoundedRect(margin, margin, w - (margin * 2), h - (margin * 2), 24);

    bookBg.lineStyle(2, 0xD7CCC8, 0.8);
    bookBg.lineBetween(w / 2, margin + 15, w / 2, h - margin - 15);
  }

  private createHeader(w: number): void {
    const collected = StorageManager.getInstance().getCollected();
    const count = collected.length;
    const total = TREASURE_LIST.length;

    const header = this.add.container(w / 2, 58);

    const badge = this.add.graphics();
    badge.fillStyle(0xFFE082, 1);
    badge.fillRoundedRect(-240, -22, 480, 44, 22);
    badge.lineStyle(3, 0xFFA000, 1);
    badge.strokeRoundedRect(-240, -22, 480, 44, 22);
    header.add(badge);

    const titleText = this.add.text(0, 0, `📖 보물 도감  (${count} / ${total})`, {
      fontSize: '24px',
      color: '#5D4037',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    header.add(titleText);
  }

  private createStickerGrid(_w: number, _h: number): void {
    const storage = StorageManager.getInstance();
    const cols = 6;
    const startX = 175;
    const startY = 150;
    const gapX = 185;
    const gapY = 135;

    TREASURE_LIST.forEach((item, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = startX + col * gapX;
      const y = startY + row * gapY;

      const isUnlocked = storage.isUnlocked(item.id);
      this.createStickerSlot(x, y, item, isUnlocked);
    });
  }

  private createStickerSlot(x: number, y: number, item: TreasureItem, isUnlocked: boolean): void {
    const container = this.add.container(x, y);
    container.setDepth(10);

    const slotW = 150;
    const slotH = 118;

    const bg = this.add.graphics();
    if (isUnlocked) {
      bg.fillStyle(0xFFFDE7, 1);
      bg.fillRoundedRect(-slotW / 2, -slotH / 2, slotW, slotH, 14);
      bg.lineStyle(3, 0xFFD54F, 1);
      bg.strokeRoundedRect(-slotW / 2, -slotH / 2, slotW, slotH, 14);
    } else {
      bg.fillStyle(0xECEFF1, 0.9);
      bg.fillRoundedRect(-slotW / 2, -slotH / 2, slotW, slotH, 14);
      bg.lineStyle(2, 0xCFD8DC, 1);
      bg.strokeRoundedRect(-slotW / 2, -slotH / 2, slotW, slotH, 14);
    }
    container.add(bg);

    const texKey = isUnlocked ? `treasure_${item.id}` : `sil_treasure_${item.id}`;
    const sprite = this.add.sprite(0, -18, texKey);
    sprite.setDisplaySize(54, 54);
    container.add(sprite);

    const labelText = this.add.text(0, 32, isUnlocked ? item.name : '???', {
      fontSize: '13px',
      color: isUnlocked ? '#3E2723' : '#90A4AE',
      fontStyle: 'bold',
      wordWrap: { width: 140 },
      align: 'center',
    }).setOrigin(0.5);
    container.add(labelText);

    const hitArea = this.add.rectangle(0, 0, slotW, slotH, 0, 0);
    hitArea.setInteractive({ useHandCursor: true });
    container.add(hitArea);

    hitArea.on('pointerdown', () => {
      SoundSynth.getInstance().playButton();
      if (isUnlocked) {
        this.tweens.add({
          targets: container,
          scaleX: 1.15,
          scaleY: 1.15,
          yoyo: true,
          duration: 150,
          onComplete: () => {
            this.showDetailModal(item);
          },
        });
      } else {
        this.tweens.add({
          targets: container,
          x: x + 6,
          yoyo: true,
          repeat: 3,
          duration: 60,
          onComplete: () => {
            container.x = x;
          },
        });
        VoiceManager.getInstance().speak('아직 찾지 못한 보물이에요!');
      }
    });
  }

  private showDetailModal(item: TreasureItem): void {
    if (this.modalContainer) {
      this.modalContainer.destroy();
    }

    const { width, height } = this.scale;
    this.modalContainer = this.add.container(width / 2, height / 2);
    this.modalContainer.setDepth(200);

    const backdrop = this.add.rectangle(0, 0, width, height, 0x000000, 0.45);
    backdrop.setInteractive();
    this.modalContainer.add(backdrop);

    const card = this.add.graphics();
    card.fillStyle(0xFFFFFF, 1);
    card.fillRoundedRect(-230, -190, 460, 380, 28);
    card.lineStyle(5, 0xFFA000, 1);
    card.strokeRoundedRect(-230, -190, 460, 380, 28);
    this.modalContainer.add(card);

    const bigSprite = this.add.sprite(0, -65, `treasure_${item.id}`);
    bigSprite.setDisplaySize(140, 140);
    this.modalContainer.add(bigSprite);

    this.tweens.add({
      targets: bigSprite,
      y: -78,
      yoyo: true,
      repeat: -1,
      duration: 800,
      ease: 'Sine.easeInOut',
    });

    const nameText = this.add.text(0, 35, item.name, {
      fontSize: '32px',
      color: '#E65100',
      fontStyle: '900',
    }).setOrigin(0.5);
    this.modalContainer.add(nameText);

    const descText = this.add.text(0, 88, item.description, {
      fontSize: '20px',
      color: '#5D4037',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: 400 },
    }).setOrigin(0.5);
    this.modalContainer.add(descText);

    // Close button (X)
    const closeBg = this.add.circle(195, -155, 28, 0xFF5252);
    closeBg.setStrokeStyle(3, 0xD32F2F);
    closeBg.setInteractive({ useHandCursor: true });
    this.modalContainer.add(closeBg);

    const closeText = this.add.text(195, -155, '✕', {
      fontSize: '24px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.modalContainer.add(closeText);

    const closeModal = () => {
      SoundSynth.getInstance().playButton();
      if (this.modalContainer) {
        this.tweens.add({
          targets: this.modalContainer,
          scale: 0,
          duration: 200,
          ease: 'Back.easeIn',
          onComplete: () => {
            this.modalContainer?.destroy();
            this.modalContainer = null;
          },
        });
      }
    };

    closeBg.on('pointerdown', closeModal);
    backdrop.on('pointerdown', closeModal);

    VoiceManager.getInstance().speak(item.name + '!', true);

    this.modalContainer.setScale(0);
    this.tweens.add({
      targets: this.modalContainer,
      scaleX: 1,
      scaleY: 1,
      duration: 300,
      ease: 'Back.easeOut',
    });
  }

  public override update(_time: number, delta: number): void {
    if (this.hud) {
      this.hud.update(delta);
    }
  }
}
