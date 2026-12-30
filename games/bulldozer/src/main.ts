import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { TreasureScene } from './scenes/TreasureScene';
import { CelebrationScene } from './scenes/CelebrationScene';
import { SandPlayScene } from './scenes/SandPlayScene';
import { BookScene } from './scenes/BookScene';
import { ParentModal } from './scenes/ParentModal';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 1280,
  height: 720,
  parent: 'game-container',
  backgroundColor: '#2b2b2b',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'matter',
    matter: {
      gravity: { x: 0, y: 0 }, // Top-down view
      debug: false,
    },
  },
  scene: [
    BootScene,
    TitleScene,
    TreasureScene,
    CelebrationScene,
    SandPlayScene,
    BookScene,
    ParentModal,
  ],
};

window.addEventListener('load', () => {
  new Phaser.Game(config);
});
