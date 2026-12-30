import {
  COLORS,
  DEFAULT_DURATION,
  GAME_STATES,
  ROAD_CONFIG,
  SCORE_CONFIG,
  SPAWN_CONFIG,
  TRUCK_CONFIG,
} from './config.js';
import { InputHandler } from './input.js';
import { SoundFX } from './audio.js';
import { MonsterTruck } from './entities/truck.js';
import { Obstacle } from './entities/obstacle.js';
import { ParticleSystem } from './entities/particle.js';
import { UIController } from './ui.js';

class MonsterTruckGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.input = new InputHandler();
    this.sound = new SoundFX();
    this.particles = new ParticleSystem();
    this.truck = new MonsterTruck('flame');
    this.ui = new UIController();

    this.state = GAME_STATES.TITLE;
    this.durationSec = DEFAULT_DURATION;
    this.remainingSec = DEFAULT_DURATION;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = 1;
    this.roadLeft = 0;
    this.roadRight = 0;
    this.roadWidth = 0;

    this.scrollOffset = 0;
    this.timeSec = 0;
    this.spawnAccum = 0;
    this.nextSpawnDist = 190;
    this.smokeTimer = 0;
    this.shakeTimer = 0;
    this.shakePower = 0;
    this.lastUrgentSecond = -1;

    this.countdownTimer = 0;
    this.countdownStep = 3;
    this.finishTimer = 0;
    this.confettiTimer = 0;

    this.stats = {
      crushed: 0,
      jumps: 0,
      stars: 0,
      score: 0,
    };

    this.obstacles = [];
    this.scenery = [];
    this.finishLine = null;

    this.lastFrameTime = performance.now();
    this.rafId = null;

    this.bindEvents();
    this.resize();
    this.initScenery();
    this.truck.reset(this.width / 2, this.getTruckBaseY());
    this.ui.showTitle();

    this.loop = this.loop.bind(this);
    this.rafId = requestAnimationFrame(this.loop);
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize());

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.COUNTDOWN)) {
        this.pauseGame('화면을 벗어나서 잠시 멈췄어요!');
      }
    });

    this.ui.bindHandlers({
      onTruckSelect: (truckId) => {
        this.truck.setSkin(truckId);
        this.sound.unlock();
        this.sound.playTick();
      },
      onTimeSelect: (seconds) => {
        this.durationSec = seconds;
        this.remainingSec = seconds;
        this.sound.unlock();
        this.sound.playTick();
      },
      onStart: () => this.startGame(),
      onToggleSound: () => {
        this.sound.unlock();
        const enabled = this.sound.toggle();
        this.ui.setSoundEnabled(enabled);
        if (enabled && this.state === GAME_STATES.PLAYING) {
          this.sound.startEngine();
        }
      },
      onPauseToggle: () => {
        if (this.state === GAME_STATES.PLAYING) {
          this.pauseGame();
        } else if (this.state === GAME_STATES.PAUSED) {
          this.resumeGame();
        }
      },
      onResume: () => this.resumeGame(),
      onHome: () => this.goHome(),
      onRetry: () => this.startGame(),
    });

    this.input.onPause(() => {
      if (this.state === GAME_STATES.PLAYING) {
        this.pauseGame();
      } else if (this.state === GAME_STATES.PAUSED) {
        this.resumeGame();
      }
    });

    this.input.onStart(() => {
      if (this.state === GAME_STATES.TITLE) {
        this.startGame();
        return true;
      }
      if (this.state === GAME_STATES.RESULT) {
        this.startGame();
        return true;
      }
      return false;
    });
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const maxAllowed = Math.min(ROAD_CONFIG.maxWidth, this.width * 0.78);
    this.roadWidth = Math.max(Math.min(ROAD_CONFIG.minWidth, this.width - 28), maxAllowed);
    this.roadLeft = (this.width - this.roadWidth) / 2;
    this.roadRight = this.roadLeft + this.roadWidth;

    const baseY = this.getTruckBaseY();
    this.truck.baseY = baseY;
    if (this.state === GAME_STATES.TITLE) {
      this.truck.x = this.width / 2;
      this.truck.y = baseY;
    } else {
      const halfW = this.truck.width * 0.52;
      this.truck.x = Math.max(this.roadLeft + halfW, Math.min(this.roadRight - halfW, this.truck.x));
    }
  }

  getTruckBaseY() {
    return Math.min(this.height - 135, this.height * 0.78);
  }

  initScenery() {
    this.scenery = [];
    for (let i = 0; i < 24; i++) {
      this.scenery.push(this.makeSceneryItem(Math.random() * this.height));
    }
  }

  makeSceneryItem(y) {
    const side = Math.random() < 0.5 ? 'left' : 'right';
    const margin = Math.max(24, this.roadLeft - ROAD_CONFIG.shoulderWidth);
    const kindRoll = Math.random();
    const kind = kindRoll < 0.55 ? 'tree' : kindRoll < 0.8 ? 'flower' : 'bush';
    return {
      side,
      offsetRatio: 0.15 + Math.random() * 0.75,
      marginFallback: margin,
      y,
      kind,
      scale: 0.75 + Math.random() * 0.55,
      color: ['#ff6b6b', '#ffd43b', '#ff8787', '#ffffff'][Math.floor(Math.random() * 4)],
    };
  }

  resetStats() {
    this.stats = {
      crushed: 0,
      jumps: 0,
      stars: 0,
      score: 0,
    };
  }

  startGame() {
    this.sound.unlock();
    this.resetStats();
    this.obstacles = [];
    this.particles.clear();
    this.finishLine = null;
    this.remainingSec = this.durationSec;
    this.spawnAccum = 0;
    this.nextSpawnDist = 180;
    this.lastUrgentSecond = -1;
    this.shakeTimer = 0;
    this.input.clearJump();

    this.truck.reset(this.width / 2, this.getTruckBaseY());
    this.ui.showPlaying();
    this.ui.updateHud({
      ...this.stats,
      remainingSec: this.remainingSec,
      totalSec: this.durationSec,
      speedRatio: this.getSpeedRatio(),
    });

    this.state = GAME_STATES.COUNTDOWN;
    this.countdownStep = 3;
    this.countdownTimer = 0.78;
    this.ui.showCountdown('3');
    this.sound.playCountdown(false);
  }

  pauseGame(reason) {
    if (this.state !== GAME_STATES.PLAYING && this.state !== GAME_STATES.COUNTDOWN) return;
    this.prevStateBeforePause = this.state;
    this.state = GAME_STATES.PAUSED;
    this.sound.stopEngine();
    this.ui.showPause(reason);
  }

  resumeGame() {
    if (this.state !== GAME_STATES.PAUSED) return;
    this.ui.hidePause();
    this.state = this.prevStateBeforePause || GAME_STATES.PLAYING;
    if (this.state === GAME_STATES.PLAYING) {
      this.sound.startEngine();
    }
    this.lastFrameTime = performance.now();
  }

  goHome() {
    this.state = GAME_STATES.TITLE;
    this.sound.stopEngine();
    this.obstacles = [];
    this.finishLine = null;
    this.particles.clear();
    this.truck.reset(this.width / 2, this.getTruckBaseY());
    this.ui.showTitle();
  }

  getSpeedRatio() {
    const min = TRUCK_CONFIG.minSpeed;
    const max = TRUCK_CONFIG.maxSpeed + TRUCK_CONFIG.boostBonus * 0.5;
    return Math.max(0, Math.min(1, (this.truck.effectiveSpeed - min) / (max - min)));
  }

  triggerShake(power, duration) {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  loop(now) {
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  }

  update(dt) {
    this.timeSec += dt;

    if (this.state === GAME_STATES.PAUSED) {
      return;
    }

    if (this.state === GAME_STATES.TITLE) {
      this.scrollOffset += 150 * dt;
      this.updateScenery(dt, 150);
      this.truck.wheelPhase += 150 * dt * 0.05;
      this.truck.bouncePhase += dt * 7;
      return;
    }

    if (this.state === GAME_STATES.COUNTDOWN) {
      this.scrollOffset += 120 * dt;
      this.updateScenery(dt, 120);
      this.truck.bouncePhase += dt * 10;
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.countdownStep -= 1;
        if (this.countdownStep > 0) {
          this.ui.showCountdown(String(this.countdownStep));
          this.sound.playCountdown(false);
          this.countdownTimer = 0.78;
        } else if (this.countdownStep === 0) {
          this.ui.showCountdown('출발!');
          this.sound.playCountdown(true);
          this.countdownTimer = 0.55;
        } else {
          this.ui.hideCountdown();
          this.state = GAME_STATES.PLAYING;
          this.sound.startEngine();
        }
      }
      return;
    }

    if (this.state === GAME_STATES.RESULT) {
      this.particles.update(dt);
      this.confettiTimer -= dt;
      if (this.confettiTimer <= 0) {
        this.particles.emitConfettiBurst(this.width, 16);
        this.confettiTimer = 1.6;
      }
      return;
    }

    // PLAYING or FINISHING
    if (this.input.consumeJump()) {
      if (this.truck.triggerJump()) {
        this.sound.playJump();
      }
    }

    this.truck.update(dt, this.input, this.roadLeft, this.roadRight);
    const scrollSpeed = this.truck.effectiveSpeed;
    this.scrollOffset += scrollSpeed * dt;
    this.updateScenery(dt, scrollSpeed);
    this.sound.updateEngine(this.getSpeedRatio(), this.truck.isBoosting);

    // 배기 연기 & 부스트 불꽃 파티클
    this.smokeTimer -= dt;
    if (this.smokeTimer <= 0 && !this.truck.isJumping) {
      this.smokeTimer = this.truck.isBoosting ? 0.04 : 0.11;
      const rearY = this.truck.y + this.truck.height * 0.44;
      this.particles.emitSmoke(this.truck.x - 20, rearY, this.truck.isBoosting);
      this.particles.emitSmoke(this.truck.x + 20, rearY, this.truck.isBoosting);
    }

    // 화면 흔들림 감소
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakePower = 0;
    }

    // 타이머 처리
    if (this.state === GAME_STATES.PLAYING) {
      this.remainingSec = Math.max(0, this.remainingSec - dt);

      const ceilSec = Math.ceil(this.remainingSec);
      if (ceilSec > 0 && ceilSec <= 10 && ceilSec !== this.lastUrgentSecond) {
        this.lastUrgentSecond = ceilSec;
        this.sound.playTick();
      }

      if (this.remainingSec <= 0) {
        this.beginFinish();
      } else {
        // 남은 시간이 충분할 때만 신규 장애물 생성
        if (this.remainingSec > 1.8) {
          this.spawnAccum += scrollSpeed * dt;
          if (this.spawnAccum >= this.nextSpawnDist) {
            this.spawnAccum = 0;
            this.spawnRow();
            const speedBonus = (scrollSpeed - TRUCK_CONFIG.baseSpeed) * 0.28;
            this.nextSpawnDist =
              SPAWN_CONFIG.minGapY +
              Math.random() * (SPAWN_CONFIG.maxGapY - SPAWN_CONFIG.minGapY) +
              Math.max(0, speedBonus);
          }
        }
      }
    } else if (this.state === GAME_STATES.FINISHING) {
      if (this.finishLine) {
        this.finishLine.y += scrollSpeed * dt;
        if (this.finishLine.y >= this.truck.y) {
          this.completeRace();
        }
      }
    }

    // 오브젝트 이동 & 충돌 검사
    this.updateObstacles(dt, scrollSpeed);
    this.particles.update(dt);

    this.ui.updateHud({
      ...this.stats,
      remainingSec: this.remainingSec,
      totalSec: this.durationSec,
      speedRatio: this.getSpeedRatio(),
    });
  }

  beginFinish() {
    this.state = GAME_STATES.FINISHING;
    this.finishLine = Obstacle.createFinish(this.width / 2, -60, this.roadWidth);
    this.finishTimer = 0;
  }

  completeRace() {
    this.state = GAME_STATES.RESULT;
    this.sound.stopEngine();
    this.sound.playFanfare();
    this.particles.emitConfettiBurst(this.width, 65);
    this.confettiTimer = 1.4;
    this.ui.showResult(this.stats);
  }

  updateScenery(dt, speed) {
    for (let i = 0; i < this.scenery.length; i++) {
      const item = this.scenery[i];
      item.y += speed * dt;
      if (item.y > this.height + 60) {
        this.scenery[i] = this.makeSceneryItem(-40 - Math.random() * 60);
      }
    }
  }

  laneCenterX(laneIndex) {
    const laneW = this.roadWidth / ROAD_CONFIG.lanes;
    return this.roadLeft + laneW * (laneIndex + 0.5);
  }

  spawnRow() {
    const laneCount = ROAD_CONFIG.lanes;
    const elapsedRatio = 1 - this.remainingSec / this.durationSec;
    const isEarly = elapsedRatio < SPAWN_CONFIG.earlyPhaseRatio;
    const y = -70;

    // 가끔 도로를 가로막는 낮은 통나무 (점프 힌트 표시!)
    if (!isEarly && Math.random() < SPAWN_CONFIG.logBarrierChance) {
      const barWidth = Math.min(this.roadWidth * 0.72, 460);
      const x = this.width / 2;
      this.obstacles.push(Obstacle.createBig(x, y, 'log', barWidth, true));
      return;
    }

    const freeLanes = [0, 1, 2, 3, 4];
    const pickRandomLane = () => {
      const idx = Math.floor(Math.random() * freeLanes.length);
      return freeLanes.splice(idx, 1)[0];
    };

    // 큰 장애물 배치: 항상 최소 2차선 이상 빈 공간 보장
    const spawnBig = !isEarly && Math.random() > SPAWN_CONFIG.crushableChanceAfterEarly;
    if (spawnBig) {
      const bigCount = Math.random() < 0.35 ? 2 : 1;
      for (let i = 0; i < bigCount; i++) {
        if (freeLanes.length <= 2) break;
        const lane = pickRandomLane();
        this.obstacles.push(Obstacle.createBig(this.laneCenterX(lane), y + (Math.random() - 0.5) * 20));
      }
    }

    // 작은 장애물 (부수는 재미!)
    const crushCount = isEarly
      ? 1 + (Math.random() < 0.65 ? 1 : 0)
      : Math.random() < 0.72
      ? 1
      : 0;

    for (let i = 0; i < crushCount; i++) {
      if (freeLanes.length === 0) break;
      const lane = pickRandomLane();
      this.obstacles.push(Obstacle.createCrushable(this.laneCenterX(lane), y + (Math.random() - 0.5) * 24));
    }

    // 보너스 별
    if (freeLanes.length > 0 && Math.random() < SPAWN_CONFIG.starChance) {
      const lane = pickRandomLane();
      this.obstacles.push(Obstacle.createStar(this.laneCenterX(lane), y - 8));
    }

    // 부스트 발판
    if (freeLanes.length > 0 && Math.random() < SPAWN_CONFIG.boostChance) {
      const lane = pickRandomLane();
      this.obstacles.push(Obstacle.createBoost(this.laneCenterX(lane), y + 10));
    }
  }

  rectsOverlap(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  updateObstacles(dt, scrollSpeed) {
    const truckCrushBox = this.truck.getHitbox('crush');
    const truckBigBox = this.truck.getHitbox('big');
    const truckNormalBox = this.truck.getHitbox('normal');

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const ob = this.obstacles[i];
      ob.y += scrollSpeed * dt;

      if (ob.y > this.height + 120) {
        this.obstacles.splice(i, 1);
        continue;
      }

      if (ob.resolved) continue;
      const obBox = ob.getHitbox();

      if (ob.kind === 'star') {
        if (this.rectsOverlap(truckNormalBox, obBox)) {
          ob.resolved = true;
          this.stats.stars += 1;
          this.stats.score += SCORE_CONFIG.star;
          this.sound.playStar();
          this.particles.emitSparkles(ob.x, ob.y, '#ffd43b', 9);
          this.particles.addPopup(ob.x, ob.y - 12, `⭐ +${SCORE_CONFIG.star}`, '#f08c00');
          this.obstacles.splice(i, 1);
        }
        continue;
      }

      if (ob.kind === 'boost') {
        if (!this.truck.isAirborne && this.rectsOverlap(truckNormalBox, obBox)) {
          ob.resolved = true;
          this.truck.triggerBoost();
          this.stats.score += SCORE_CONFIG.boost;
          this.sound.playBoost();
          this.particles.emitSparkles(this.truck.x, this.truck.y, '#4cc9f0', 12);
          this.particles.addPopup(this.truck.x, this.truck.y - 54, '부스트! 🚀', '#1982c4');
        }
        continue;
      }

      if (ob.kind === 'crush') {
        // 공중에 떠 있으면 부수지 않고 그냥 통과
        if (this.truck.isAirborne) continue;
        if (this.rectsOverlap(truckCrushBox, obBox)) {
          ob.resolved = true;
          this.stats.crushed += 1;
          this.stats.score += SCORE_CONFIG.crush;
          this.sound.playCrush();
          this.triggerShake(6, 0.14);
          this.particles.emitCrush(ob.x, ob.y, ob.getDebrisColors());
          this.particles.addPopup(ob.x, ob.y - 18, `콰직! +${SCORE_CONFIG.crush}`, '#ff595e');
          this.obstacles.splice(i, 1);
        }
        continue;
      }

      if (ob.kind === 'mud') {
        if (this.truck.isAirborne) continue;
        if (this.rectsOverlap(truckNormalBox, obBox)) {
          if (this.truck.triggerMud()) {
            this.sound.playMud();
            this.particles.emitMudSplash(this.truck.x, this.truck.y + 18);
            this.particles.addPopup(this.truck.x, this.truck.y - 45, '철퍽!', '#6f4518');
          }
        }
        continue;
      }

      if (ob.kind === 'big') {
        const overlapping = this.rectsOverlap(truckBigBox, obBox);
        if (overlapping) {
          if (this.truck.isAirborne) {
            if (!ob.jumpedOver) {
              ob.jumpedOver = true;
              this.stats.jumps += 1;
              this.stats.score += SCORE_CONFIG.jumpOver;
              this.sound.playJumpSuccess();
              this.particles.emitSparkles(this.truck.x, this.truck.y - 30, '#4cc9f0', 12);
              this.particles.addPopup(
                this.truck.x,
                this.truck.y - 68,
                `멋진 점프! +${SCORE_CONFIG.jumpOver}`,
                '#1982c4'
              );
            }
          } else if (this.truck.isBoosting) {
            // 부스트 중에는 큰 장애물도 관대하게 밀어내고 보너스!
            ob.resolved = true;
            this.sound.playCrush();
            this.triggerShake(5, 0.12);
            this.particles.emitCrush(ob.x, ob.y, ['#ff922b', '#ffd43b', '#868e96']);
            this.particles.addPopup(ob.x, ob.y - 20, '붕붕! 통과!', '#ff6b00');
            this.obstacles.splice(i, 1);
          } else if (this.truck.triggerBump()) {
            ob.resolved = true;
            this.sound.playBump();
            this.triggerShake(10, 0.24);
            this.particles.emitSparkles(this.truck.x, this.truck.y - 20, '#ffca3a', 8);
            this.particles.addPopup(this.truck.x, this.truck.y - 54, '띠용!', '#e8590c');
          }
        }
      }
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * this.shakePower * 2;
      const sy = (Math.random() - 0.5) * this.shakePower * 2;
      ctx.translate(sx, sy);
    }

    this.drawEnvironment(ctx);

    // 바닥 레이어 오브젝트 (결승선, 부스트, 진흙)
    if (this.finishLine) {
      this.finishLine.draw(ctx, this.timeSec);
    }
    for (const ob of this.obstacles) {
      if (ob.kind === 'boost' || ob.kind === 'mud') {
        ob.draw(ctx, this.timeSec);
      }
    }

    // 일반 장애물 및 별
    for (const ob of this.obstacles) {
      if (ob.kind !== 'boost' && ob.kind !== 'mud') {
        ob.draw(ctx, this.timeSec);
      }
    }

    // 몬스터 트럭
    this.truck.draw(ctx, this.timeSec);

    // 파티클 & 팝업
    this.particles.draw(ctx);

    ctx.restore();
  }

  drawEnvironment(ctx) {
    // 1. 밝고 상쾌한 잔디 줄무늬
    const stripeH = 90;
    const offset = this.scrollOffset % (stripeH * 2);
    ctx.fillStyle = COLORS.grassA;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.fillStyle = COLORS.grassB;
    for (let y = offset - stripeH * 2; y < this.height + stripeH; y += stripeH * 2) {
      ctx.fillRect(0, y, this.width, stripeH);
    }

    // 2. 도로 갓길 (빨강/흰색 경계석)
    const sh = ROAD_CONFIG.shoulderWidth;
    const segH = 48;
    const segOffset = this.scrollOffset % (segH * 2);
    for (let y = segOffset - segH * 2; y < this.height + segH; y += segH) {
      const idx = Math.floor((y - segOffset) / segH);
      ctx.fillStyle = Math.abs(idx) % 2 === 0 ? COLORS.shoulderA : COLORS.shoulderB;
      ctx.fillRect(this.roadLeft - sh, y, sh, segH + 1);
      ctx.fillRect(this.roadRight, y, sh, segH + 1);
    }

    // 3. 도로 본체
    ctx.fillStyle = COLORS.road;
    ctx.fillRect(this.roadLeft, 0, this.roadWidth, this.height);

    // 도로 가장자리 노란 실선
    ctx.fillStyle = COLORS.roadEdge;
    ctx.fillRect(this.roadLeft + 5, 0, 5, this.height);
    ctx.fillRect(this.roadRight - 10, 0, 5, this.height);

    // 차선 점선
    const laneW = this.roadWidth / ROAD_CONFIG.lanes;
    const dashPeriod = ROAD_CONFIG.dashLength + ROAD_CONFIG.dashGap;
    const dashOff = this.scrollOffset % dashPeriod;
    ctx.fillStyle = COLORS.laneLine;
    for (let lane = 1; lane < ROAD_CONFIG.lanes; lane++) {
      const lx = this.roadLeft + lane * laneW - 3;
      for (let y = dashOff - dashPeriod; y < this.height + dashPeriod; y += dashPeriod) {
        ctx.fillRect(lx, y, 6, ROAD_CONFIG.dashLength);
      }
    }

    // 4. 도로 양옆 배경 나무/꽃
    for (const item of this.scenery) {
      let x = 0;
      const sideSpace = this.roadLeft - sh;
      if (sideSpace < 28) continue;

      if (item.side === 'left') {
        x = Math.max(16, Math.min(sideSpace - 22, sideSpace * item.offsetRatio));
      } else {
        x = this.roadRight + sh + Math.max(22, Math.min(sideSpace - 16, sideSpace * item.offsetRatio));
      }
      this.drawSceneryItem(ctx, x, item);
    }
  }

  drawSceneryItem(ctx, x, item) {
    ctx.save();
    ctx.translate(x, item.y);
    ctx.scale(item.scale, item.scale);

    if (item.kind === 'tree') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(6, 12, 24, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2b8a3e';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#40c057';
      ctx.beginPath();
      ctx.arc(-5, -5, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#8ce99a';
      ctx.beginPath();
      ctx.arc(-10, -10, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'bush') {
      ctx.fillStyle = '#37b24d';
      ctx.beginPath();
      ctx.arc(-8, 2, 13, 0, Math.PI * 2);
      ctx.arc(8, 2, 13, 0, Math.PI * 2);
      ctx.arc(0, -6, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'flower') {
      ctx.fillStyle = item.color;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 6, Math.sin(a) * 6, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fcc419';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new MonsterTruckGame();
});
