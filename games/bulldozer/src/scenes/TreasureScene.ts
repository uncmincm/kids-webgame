import Phaser from 'phaser';
import { Bulldozer } from '../entities/Bulldozer';
import { HUD } from '../ui/HUD';
import { StorageManager } from '../services/StorageManager';
import { SoundSynth } from '../services/SoundSynth';
import { VoiceManager } from '../services/VoiceManager';
import { THEMES, ThemeType, TREASURE_LIST, TreasureItem } from '../types';

interface BuriedTreasure {
  item: TreasureItem;
  x: number;
  y: number;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  glintTween?: Phaser.Tweens.Tween;
  isRevealed: boolean;
  isCollected: boolean;
  initialParticleIndices: number[];
  initialCount: number;
}

interface SandParticleData {
  body: MatterJS.BodyType;
  image: Phaser.GameObjects.Image;
}

export class TreasureScene extends Phaser.Scene {
  private bulldozer!: Bulldozer;
  private hud!: HUD;
  private currentTheme: ThemeType = 'desert';
  private worldWidth: number = 2200;
  private worldHeight: number = 1300;
  private timeLimitSeconds: number = 0;

  private sandParticles: SandParticleData[] = [];
  private treasures: BuriedTreasure[] = [];
  private collectedThisStage: number = 0;
  private totalTreasuresToFind: number = 8;
  private isStageEnding: boolean = false;

  // Hint tracking
  private timeSinceLastFind: number = 0;
  private hint30Given: boolean = false;
  private hint60Given: boolean = false;
  private hintArrow: Phaser.GameObjects.Image | null = null;

  constructor() {
    super('TreasureScene');
  }

  public init(data?: { theme?: ThemeType; timeLimitSeconds?: number }): void {
    const themes: ThemeType[] = ['desert', 'snow', 'beach'];
    if (data?.theme) {
      this.currentTheme = data.theme;
    } else {
      const games = StorageManager.getInstance().getGamesPlayed();
      this.currentTheme = themes[games % themes.length];
    }
    this.timeLimitSeconds = data?.timeLimitSeconds ?? 0;
    this.isStageEnding = false;
  }

  public create(): void {
    const theme = THEMES[this.currentTheme];

    // 1. Setup World Bounds & Physics Walls
    this.matter.world.setBounds(0, 0, this.worldWidth, this.worldHeight, 40, true, true, true, true);

    // 2. Render Ground & Decorations
    this.createWorldGround();

    // 3. Select stage treasures based on time mode (5 to 10 treasures per round!)
    const stageTreasures = this.selectStageTreasures();
    this.totalTreasuresToFind = stageTreasures.length;
    this.collectedThisStage = 0;

    // 4. Spawn 14 Sand Piles & Bury Treasures (plentiful sand!)
    this.createPilesAndTreasures(stageTreasures);

    // 5. Spawn Bulldozer
    this.bulldozer = new Bulldozer(this, this.worldWidth / 2, this.worldHeight / 2 + 100);

    // 6. Camera smooth follow
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.cameras.main.startFollow(this.bulldozer.container, true, 0.08, 0.08);
    this.cameras.main.setZoom(1.0);

    // 7. Setup HUD with timer
    this.hud = new HUD(this, {
      showTreasures: true,
      totalTreasures: this.totalTreasuresToFind,
      timeLimitSeconds: this.timeLimitSeconds,
      bulldozer: this.bulldozer,
      onTimeUp: () => {
        this.handleTimeUp();
      },
      onHome: () => {
        this.cleanUp();
        this.scene.start('TitleScene');
      },
    });

    // 8. Matter Collision Listeners
    this.matter.world.on('collisionstart', (event: Phaser.Physics.Matter.Events.CollisionStartEvent) => {
      event.pairs.forEach((pair) => {
        const isBlade = pair.bodyA.label === 'bulldozer_blade' || pair.bodyB.label === 'bulldozer_blade';
        const isSand = pair.bodyA.label === 'sand' || pair.bodyB.label === 'sand';
        if (isBlade && isSand) {
          SoundSynth.getInstance().playPushSand();
        }
      });
    });

    // 9. Initial Speech Cue
    this.time.delayedCall(500, () => {
      VoiceManager.getInstance().speak(`모래 속에 보물이 ${this.totalTreasuresToFind}개 숨어 있어! 다 찾아보자!`, true);
    });

    // Reset hint timer
    this.timeSinceLastFind = 0;
    this.hint30Given = false;
    this.hint60Given = false;
  }

  private createWorldGround(): void {
    const theme = THEMES[this.currentTheme];

    const bg = this.add.graphics();
    bg.fillStyle(theme.bgGroundColor, 1);
    bg.fillRect(0, 0, this.worldWidth, this.worldHeight);

    bg.fillStyle(theme.bgGroundAlt, 0.5);
    for (let x = 120; x < this.worldWidth; x += 320) {
      for (let y = 120; y < this.worldHeight; y += 280) {
        bg.fillCircle(x + Math.sin(y) * 50, y, 110 + (x % 50));
      }
    }

    const border = this.add.graphics();
    if (theme.isWaterBorder) {
      border.fillStyle(0x00B4D8, 0.85);
      border.fillRect(0, 0, this.worldWidth, 50);
      border.fillRect(0, this.worldHeight - 50, this.worldWidth, 50);
      border.fillRect(0, 0, 50, this.worldHeight);
      border.fillRect(this.worldWidth - 50, 0, 50, this.worldHeight);
      border.lineStyle(6, 0xCAF0F8, 0.9);
      border.strokeRect(48, 48, this.worldWidth - 96, this.worldHeight - 96);
    } else {
      border.lineStyle(24, theme.borderDecorColor, 0.6);
      border.strokeRect(12, 12, this.worldWidth - 24, this.worldHeight - 24);
    }
  }

  private selectStageTreasures(): TreasureItem[] {
    const collected = StorageManager.getInstance().getCollected();
    const uncollected = TREASURE_LIST.filter(t => !collected.includes(t.id));

    // Target count based on time mode
    let targetCount = 8;
    if (this.timeLimitSeconds === 60) targetCount = 5;
    else if (this.timeLimitSeconds === 120) targetCount = 8;
    else targetCount = 10; // 3 min or unlimited

    const selected: TreasureItem[] = [];

    // Uncollected items prioritized
    const shuffledUncollected = [...uncollected].sort(() => 0.5 - Math.random());
    while (selected.length < targetCount && shuffledUncollected.length > 0) {
      selected.push(shuffledUncollected.pop()!);
    }

    // Fill remaining with random candidates
    const shuffledAll = [...TREASURE_LIST].sort(() => 0.5 - Math.random());
    while (selected.length < targetCount && shuffledAll.length > 0) {
      const candidate = shuffledAll.pop()!;
      if (!selected.includes(candidate)) {
        selected.push(candidate);
      }
    }

    return selected;
  }

  private createPilesAndTreasures(stageTreasures: TreasureItem[]): void {
    // 14 rich pile locations across 2200x1300
    const pileLocations: { x: number; y: number }[] = [
      { x: 380, y: 300 },
      { x: 820, y: 260 },
      { x: 1350, y: 280 },
      { x: 1820, y: 320 },
      { x: 320, y: 700 },
      { x: 780, y: 640 },
      { x: 1420, y: 660 },
      { x: 1880, y: 720 },
      { x: 420, y: 1080 },
      { x: 920, y: 1040 },
      { x: 1380, y: 1060 },
      { x: 1820, y: 1080 },
      { x: 1100, y: 460 },
      { x: 1100, y: 860 },
    ];

    const shuffledLocs = [...pileLocations].sort(() => 0.5 - Math.random());

    this.treasures = stageTreasures.map((item, idx) => {
      const loc = shuffledLocs[idx];
      return this.createBuriedTreasure(item, loc.x, loc.y);
    });

    shuffledLocs.forEach((loc, pileIdx) => {
      this.spawnSandPile(loc.x, loc.y, pileIdx < stageTreasures.length ? this.treasures[pileIdx] : null);
    });

    this.spawnProps();
  }

  private createBuriedTreasure(item: TreasureItem, x: number, y: number): BuriedTreasure {
    const container = this.add.container(x, y);
    container.setDepth(3);
    container.setAlpha(0.65);

    const glow = this.add.circle(0, 0, 34, 0xFFEB3B, 0.45);
    container.add(glow);

    const sprite = this.add.sprite(0, 0, `treasure_${item.id}`);
    sprite.setDisplaySize(66, 66);
    container.add(sprite);

    const glintTween = this.tweens.add({
      targets: glow,
      scaleX: 1.35,
      scaleY: 1.35,
      alpha: 0.75,
      yoyo: true,
      repeat: -1,
      duration: 1100 + Math.random() * 500,
      ease: 'Sine.easeInOut',
    });

    return {
      item,
      x,
      y,
      container,
      sprite,
      glintTween,
      isRevealed: false,
      isCollected: false,
      initialParticleIndices: [],
      initialCount: 0,
    };
  }

  private spawnSandPile(cx: number, cy: number, treasure: BuriedTreasure | null): void {
    const themePrefix = this.currentTheme === 'snow' ? 'snow' : this.currentTheme === 'beach' ? 'beach' : 'sand';
    const numParticles = 52;
    const radius = 76;

    for (let i = 0; i < numParticles; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * radius;
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist;

      const toneIdx = Math.floor(Math.random() * 3);
      const texKey = `${themePrefix}_${toneIdx}`;

      const image = this.add.image(px, py, texKey);
      image.setDisplaySize(23, 23);
      image.setDepth(8);

      const body = this.matter.add.circle(px, py, 11, {
        friction: 0.85,
        frictionAir: 0.18,
        density: 0.008,
        restitution: 0.05,
        label: 'sand',
      });

      const particleIndex = this.sandParticles.length;
      this.sandParticles.push({ body, image });

      if (treasure) {
        treasure.initialParticleIndices.push(particleIndex);
      }
    }

    if (treasure) {
      treasure.initialCount = treasure.initialParticleIndices.length;
    }
  }

  private spawnProps(): void {
    const props = [
      { key: 'prop_cone', x: 250, y: 550, r: 16 },
      { key: 'prop_cone', x: 1950, y: 550, r: 16 },
      { key: 'prop_rock', x: 650, y: 450, r: 14 },
      { key: 'prop_rock', x: 1600, y: 920, r: 14 },
      { key: 'prop_ball', x: 1550, y: 480, r: 18 },
      { key: 'prop_log', x: 1100, y: 680, r: 24 },
    ];

    props.forEach((p) => {
      const img = this.add.image(p.x, p.y, p.key);
      img.setDepth(9);
      const body = this.matter.add.circle(p.x, p.y, p.r, {
        friction: 0.7,
        frictionAir: 0.1,
        density: 0.02,
        restitution: 0.3,
      });

      this.sandParticles.push({ body, image: img });
    });
  }

  public override update(time: number, delta: number): void {
    if (this.isStageEnding) return;

    if (this.bulldozer) {
      this.bulldozer.update(time, delta);
    }

    for (let i = 0; i < this.sandParticles.length; i++) {
      const p = this.sandParticles[i];
      p.image.setPosition(p.body.position.x, p.body.position.y);
      p.image.setRotation(p.body.angle);
    }

    this.checkTreasures();

    if (this.hud) {
      this.hud.update(delta);
    }

    this.updateHints(delta);
  }

  private checkTreasures(): void {
    const bPos = this.bulldozer.getPosition();

    this.treasures.forEach((t) => {
      if (t.isCollected) return;

      if (!t.isRevealed) {
        let remaining = 0;
        for (const idx of t.initialParticleIndices) {
          const p = this.sandParticles[idx];
          if (!p) continue;
          const dist = Phaser.Math.Distance.Between(t.x, t.y, p.body.position.x, p.body.position.y);
          if (dist < 70) {
            remaining++;
          }
        }

        const clearedRatio = 1 - (remaining / Math.max(1, t.initialCount));
        if (clearedRatio >= 0.65) {
          this.revealTreasure(t);
        }
      } else {
        const distToBulldozer = Phaser.Math.Distance.Between(bPos.x, bPos.y, t.x, t.y);
        if (distToBulldozer < 58) {
          this.collectTreasure(t);
        }
      }
    });
  }

  private revealTreasure(t: BuriedTreasure): void {
    t.isRevealed = true;
    t.container.setDepth(18);
    t.container.setAlpha(1.0);

    if (t.glintTween) {
      t.glintTween.stop();
    }

    SoundSynth.getInstance().playTreasureReveal();

    t.container.setScale(0);
    this.tweens.add({
      targets: t.container,
      scaleX: 1.25,
      scaleY: 1.25,
      duration: 350,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: t.sprite,
          y: -10,
          yoyo: true,
          repeat: -1,
          duration: 700,
          ease: 'Sine.easeInOut',
        });
      },
    });

    for (let i = 0; i < 6; i++) {
      const angle = (i * 60) * (Math.PI / 180);
      const star = this.add.image(t.x + Math.cos(angle) * 30, t.y + Math.sin(angle) * 30, 'sparkle');
      star.setDepth(20);
      star.setScale(0);

      this.tweens.add({
        targets: star,
        scale: 1.3,
        alpha: 0,
        y: star.y - 25,
        duration: 700,
        delay: i * 60,
        onComplete: () => star.destroy(),
      });
    }

    this.dismissHintArrow();
  }

  private collectTreasure(t: BuriedTreasure): void {
    t.isCollected = true;
    this.collectedThisStage++;

    this.timeSinceLastFind = 0;
    this.hint30Given = false;
    this.hint60Given = false;
    this.dismissHintArrow();

    SoundSynth.getInstance().playTreasureCollect();
    const praise = VoiceManager.getInstance().getRandomPraise();
    VoiceManager.getInstance().speak(`${t.item.name}을 찾았어! ${praise}`);

    StorageManager.getInstance().unlockTreasure(t.item.id);

    const targetSlotPos = this.hud.fillNextSlot(t.item.id);

    const worldTargetX = this.cameras.main.scrollX + targetSlotPos.x;
    const worldTargetY = this.cameras.main.scrollY + targetSlotPos.y;

    this.tweens.add({
      targets: t.container,
      x: worldTargetX,
      y: worldTargetY,
      scaleX: 0.6,
      scaleY: 0.6,
      duration: 600,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        t.container.destroy();
      },
    });

    this.cameras.main.shake(180, 0.005);

    if (this.collectedThisStage >= this.totalTreasuresToFind) {
      this.isStageEnding = true;
      StorageManager.getInstance().incrementGamesPlayed();
      this.time.delayedCall(900, () => {
        this.cleanUp();
        this.scene.start('CelebrationScene', {
          treasures: this.treasures.filter(tr => tr.isCollected).map(tr => tr.item),
          theme: this.currentTheme,
        });
      });
    }
  }

  private handleTimeUp(): void {
    if (this.isStageEnding) return;
    this.isStageEnding = true;

    SoundSynth.getInstance().playVictoryFanfare();
    VoiceManager.getInstance().speak('시간이 다 되었어요! 찾은 보물을 확인해볼까요?', true);

    const collectedItems = this.treasures.filter(tr => tr.isCollected).map(tr => tr.item);
    const itemsToCelebrate = collectedItems.length > 0 ? collectedItems : [this.treasures[0].item];

    StorageManager.getInstance().incrementGamesPlayed();
    this.time.delayedCall(1200, () => {
      this.cleanUp();
      this.scene.start('CelebrationScene', {
        treasures: itemsToCelebrate,
        theme: this.currentTheme,
      });
    });
  }

  private updateHints(delta: number): void {
    if (this.collectedThisStage >= this.totalTreasuresToFind) return;

    this.timeSinceLastFind += delta;

    if (this.timeSinceLastFind >= 30000 && !this.hint30Given) {
      this.hint30Given = true;
      const unrevealed = this.treasures.find(t => !t.isRevealed);
      if (unrevealed) {
        VoiceManager.getInstance().speak('저기 반짝반짝하는 데를 밀어볼까?');
        for (let i = 0; i < 8; i++) {
          this.time.delayedCall(i * 350, () => {
            if (!unrevealed.isRevealed) {
              const sx = unrevealed.x + (Math.random() * 50 - 25);
              const sy = unrevealed.y + (Math.random() * 50 - 25);
              const star = this.add.image(sx, sy, 'sparkle');
              star.setDepth(20);
              this.tweens.add({
                targets: star,
                scale: 1.4,
                alpha: 0,
                y: sy - 30,
                duration: 600,
                onComplete: () => star.destroy(),
              });
            }
          });
        }
      }
    }

    if (this.timeSinceLastFind >= 60000 && !this.hint60Given) {
      this.hint60Given = true;
      const unrevealed = this.treasures.find(t => !t.isRevealed);
      if (unrevealed) {
        this.showHintArrow(unrevealed.x, unrevealed.y - 70);
      }
    }
  }

  private showHintArrow(x: number, y: number): void {
    this.dismissHintArrow();
    this.hintArrow = this.add.image(x, y, 'icon_arrow');
    this.hintArrow.setDepth(25);
    this.hintArrow.setDisplaySize(54, 54);

    this.tweens.add({
      targets: this.hintArrow,
      y: y + 18,
      yoyo: true,
      repeat: 6,
      duration: 400,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.dismissHintArrow();
      },
    });
  }

  private dismissHintArrow(): void {
    if (this.hintArrow) {
      this.hintArrow.destroy();
      this.hintArrow = null;
    }
  }

  private cleanUp(): void {
    if (this.bulldozer) {
      this.bulldozer.destroy();
    }
    if (this.hud) {
      this.hud.destroy();
    }
    this.treasures.forEach((t) => {
      if (t.glintTween) t.glintTween.stop();
    });
    this.dismissHintArrow();
  }
}
