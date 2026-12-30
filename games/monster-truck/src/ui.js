import { DEFAULT_DURATION } from './config.js';

export class UIController {
  constructor() {
    this.titleScreen = document.getElementById('title-screen');
    this.hud = document.getElementById('hud');
    this.miniHint = document.getElementById('mini-controls-hint');
    this.countdownOverlay = document.getElementById('countdown-overlay');
    this.countdownText = document.getElementById('countdown-text');
    this.pauseScreen = document.getElementById('pause-screen');
    this.pauseReason = document.getElementById('pause-reason');
    this.resultScreen = document.getElementById('result-screen');

    this.hudCrushed = document.getElementById('hud-crushed');
    this.hudStars = document.getElementById('hud-stars');
    this.hudScore = document.getElementById('hud-score');
    this.hudTimer = document.getElementById('hud-timer');
    this.hudTimerBar = document.getElementById('hud-timer-bar');
    this.timerBox = document.getElementById('timer-box');
    this.hudSpeedBar = document.getElementById('hud-speed-bar');

    this.btnStart = document.getElementById('btn-start');
    this.btnSound = document.getElementById('btn-sound');
    this.btnPause = document.getElementById('btn-pause');
    this.btnResume = document.getElementById('btn-resume');
    this.btnPauseHome = document.getElementById('btn-pause-home');
    this.btnRetry = document.getElementById('btn-retry');
    this.btnHome = document.getElementById('btn-home');

    this.resStarsIcon = document.getElementById('result-stars');
    this.resPraise = document.getElementById('result-praise');
    this.resCrushed = document.getElementById('res-crushed');
    this.resJumps = document.getElementById('res-jumps');
    this.resStars = document.getElementById('res-stars');
    this.resScore = document.getElementById('res-score');

    this.truckCards = Array.from(document.querySelectorAll('.truck-card'));
    this.timeButtons = Array.from(document.querySelectorAll('.time-btn'));

    this.selectedTruck = 'flame';
    this.selectedDuration = DEFAULT_DURATION;
  }

  bindHandlers({ onTruckSelect, onTimeSelect, onStart, onToggleSound, onPauseToggle, onResume, onHome, onRetry }) {
    this.truckCards.forEach((card) => {
      card.addEventListener('click', () => {
        const truckId = card.dataset.truck;
        this.selectedTruck = truckId;
        this.truckCards.forEach((c) => c.classList.toggle('selected', c === card));
        if (onTruckSelect) onTruckSelect(truckId);
      });
    });

    this.timeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const seconds = Number(btn.dataset.seconds);
        this.selectedDuration = seconds;
        this.timeButtons.forEach((b) => b.classList.toggle('selected', b === btn));
        if (onTimeSelect) onTimeSelect(seconds);
      });
    });

    this.btnStart.addEventListener('click', () => onStart());
    this.btnSound.addEventListener('click', () => onToggleSound());
    this.btnPause.addEventListener('click', () => onPauseToggle());
    this.btnResume.addEventListener('click', () => onResume());
    this.btnPauseHome.addEventListener('click', () => onHome());
    this.btnRetry.addEventListener('click', () => onRetry());
    this.btnHome.addEventListener('click', () => onHome());
  }

  setSoundEnabled(enabled) {
    this.btnSound.textContent = enabled ? '🔊' : '🔇';
  }

  showTitle() {
    this.titleScreen.classList.remove('hidden');
    this.hud.classList.add('hidden');
    this.miniHint.classList.add('hidden');
    this.countdownOverlay.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.resultScreen.classList.add('hidden');
  }

  showPlaying() {
    this.titleScreen.classList.add('hidden');
    this.hud.classList.remove('hidden');
    this.miniHint.classList.remove('hidden');
    this.pauseScreen.classList.add('hidden');
    this.resultScreen.classList.add('hidden');
  }

  showCountdown(text) {
    this.countdownOverlay.classList.remove('hidden');
    this.countdownText.textContent = text;
    // 애니메이션 리트리거
    this.countdownText.style.animation = 'none';
    void this.countdownText.offsetWidth;
    this.countdownText.style.animation = '';
  }

  hideCountdown() {
    this.countdownOverlay.classList.add('hidden');
  }

  showPause(reason = '준비되면 다시 달려볼까요?') {
    this.pauseReason.textContent = reason;
    this.pauseScreen.classList.remove('hidden');
  }

  hidePause() {
    this.pauseScreen.classList.add('hidden');
  }

  updateHud({ crushed, stars, score, remainingSec, totalSec, speedRatio }) {
    this.hudCrushed.textContent = String(crushed);
    this.hudStars.textContent = String(stars);
    this.hudScore.textContent = String(score);

    const clamped = Math.max(0, remainingSec);
    const totalSeconds = Math.ceil(clamped);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const ratio = totalSec > 0 ? Math.max(0, Math.min(1, clamped / totalSec)) : 0;
    this.hudTimerBar.style.width = `${(ratio * 100).toFixed(1)}%`;

    if (ratio > 0.5) {
      this.hudTimerBar.style.backgroundColor = '#2ec4b6';
    } else if (ratio > 0.2) {
      this.hudTimerBar.style.backgroundColor = '#ffca3a';
    } else {
      this.hudTimerBar.style.backgroundColor = '#ff595e';
    }

    this.timerBox.classList.toggle('urgent', clamped > 0 && clamped <= 10);

    const speedPct = Math.max(12, Math.min(100, speedRatio * 100));
    this.hudSpeedBar.style.width = `${speedPct.toFixed(0)}%`;
  }

  showResult({ crushed, jumps, stars, score }) {
    this.hud.classList.add('hidden');
    this.miniHint.classList.add('hidden');
    this.countdownOverlay.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');

    // 모든 완주자에게 최소 별 1개 이상 지급
    let starCount = 1;
    let praise = '끝까지 완주했어요! 정말 자랑스러워요!';
    if (score >= 450) {
      starCount = 3;
      praise = '와! 최고예요! 진짜 몬스터 트럭 챔피언!';
    } else if (score >= 180) {
      starCount = 2;
      praise = '우와! 정말 멋지게 달렸어요!';
    }

    this.resStarsIcon.textContent = '⭐'.repeat(starCount) + '☆'.repeat(3 - starCount);
    this.resPraise.textContent = praise;
    this.resCrushed.textContent = String(crushed);
    this.resJumps.textContent = String(jumps);
    this.resStars.textContent = String(stars);
    this.resScore.textContent = String(score);

    this.resultScreen.classList.remove('hidden');
  }
}
