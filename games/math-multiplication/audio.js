/**
 * Web Audio API 기반 유아용 효과음 신디사이저 (곱셈 놀이 전용)
 */
class KidsAudioEffects {
    constructor() {
        this.ctx = null;
    }

    initCtx() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    // 마우스/키보드 클릭 효과음 (팝!)
    playClickSound() {
        try {
            this.initCtx();
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(450, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(900, this.ctx.currentTime + 0.08);

            gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.08);
        } catch (e) {
            console.warn('Audio play error:', e);
        }
    }

    // 지우기 효과음
    playClearSound() {
        try {
            this.initCtx();
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(650, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.12);

            gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.12);
        } catch (e) {
            console.warn('Audio play error:', e);
        }
    }

    // 정답 기쁜 팡파르
    playSuccessFanfare() {
        try {
            this.initCtx();
            const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C5, E5, G5, C6, E6
            const startTime = this.ctx.currentTime;

            notes.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, startTime + idx * 0.08);

                gain.gain.setValueAtTime(0.3, startTime + idx * 0.08);
                gain.gain.exponentialRampToValueAtTime(0.001, startTime + idx * 0.08 + 0.22);

                osc.connect(gain);
                gain.connect(this.ctx.destination);

                osc.start(startTime + idx * 0.08);
                osc.stop(startTime + idx * 0.08 + 0.22);
            });
        } catch (e) {
            console.warn('Audio play error:', e);
        }
    }

    // 오답 음 (뿅~)
    playErrorSound() {
        try {
            this.initCtx();
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(340, this.ctx.currentTime);
            osc.frequency.linearRampToValueAtTime(190, this.ctx.currentTime + 0.2);

            gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.2);
        } catch (e) {
            console.warn('Audio play error:', e);
        }
    }
}

window.kidsAudio = new KidsAudioEffects();
