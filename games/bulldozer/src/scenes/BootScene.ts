import Phaser from 'phaser';
import { TextureFactory } from '../graphics/TextureFactory';
import { StorageManager } from '../services/StorageManager';
import { SoundSynth } from '../services/SoundSynth';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public create(): void {
    // 1. Initialize storage and settings
    StorageManager.getInstance();

    // 2. Generate all procedural textures
    TextureFactory.generateAll(this);

    // 3. Setup first user interaction to resume Web Audio context
    const resumeAudio = () => {
      SoundSynth.getInstance().init();
      window.removeEventListener('pointerdown', resumeAudio);
      window.removeEventListener('keydown', resumeAudio);
      window.removeEventListener('touchstart', resumeAudio);
    };
    window.addEventListener('pointerdown', resumeAudio);
    window.addEventListener('keydown', resumeAudio);
    window.addEventListener('touchstart', resumeAudio);

    // 4. Transition to TitleScene smoothly
    this.scene.start('TitleScene');
  }
}
