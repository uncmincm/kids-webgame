/**
 * Web Audio API 기반 유아용 효과음 신디사이저
 * 외부 파일 로드 없이 즉각적이고 안정적인 통통 튀는 음향 재생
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

    // 마우스/키보드 클릭 효과음 (통통 튀는 팝 사운드)
    playClickSound() {
        try {
            this.initCtx();
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(400, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.08);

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

    // 지우기 버튼 효과음
    playClearSound() {
        try {
            this.initCtx();
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(600, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(250, this.ctx.currentTime + 0.12);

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

    // 정답 맞출 시 기쁜 팡파르 (도-미-솔-도!)
    playSuccessFanfare() {
        try {
            this.initCtx();
            const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
            const startTime = this.ctx.currentTime;

            notes.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, startTime + idx * 0.09);

                gain.gain.setValueAtTime(0.3, startTime + idx * 0.09);
                gain.gain.exponentialRampToValueAtTime(0.001, startTime + idx * 0.09 + 0.25);

                osc.connect(gain);
                gain.connect(this.ctx.destination);

                osc.start(startTime + idx * 0.09);
                osc.stop(startTime + idx * 0.09 + 0.25);
            });
        } catch (e) {
            console.warn('Audio play error:', e);
        }
    }

    // 오답 시 귀여운 아쉬운 음 (뿅~)
    playErrorSound() {
        try {
            this.initCtx();
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(320, this.ctx.currentTime);
            osc.frequency.linearRampToValueAtTime(180, this.ctx.currentTime + 0.2);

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
