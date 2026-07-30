/**
 * 신나는 포물선 대포 놀이 전용 Web Audio API 기반 오디오 신디사이저
 */
class KidsCannonAudio {
    constructor() {
        this.ctx = null;
    }

    initCtx() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    // 슝~ 대포 발사 소리 (주파수가 상승했다 하강하는 Sweep 톤)
    playShootSound() {
        this.initCtx();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = 'triangle';
        const now = this.ctx.currentTime;

        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.15);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.45);

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.5);

        osc.start(now);
        osc.stop(now + 0.5);
    }

    // 쿵! 바닥 착지 소리 (저주파수 드럼/폭발 톤)
    playLandSound() {
        this.initCtx();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = 'sine';
        const now = this.ctx.currentTime;

        osc.frequency.setValueAtTime(180, now);
        osc.frequency.linearRampToValueAtTime(30, now + 0.3);

        gain.gain.setValueAtTime(0.4, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.35);

        osc.start(now);
        osc.stop(now + 0.35);
    }

    // 띠링~ 조절 효과음
    playClickSound() {
        this.initCtx();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = 'sine';
        const now = this.ctx.currentTime;

        osc.frequency.setValueAtTime(440, now);

        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.1);

        osc.start(now);
        osc.stop(now + 0.1);
    }

    // 삐- 에러음
    playErrorSound() {
        this.initCtx();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = 'sawtooth';
        const now = this.ctx.currentTime;

        osc.frequency.setValueAtTime(130, now);

        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.3);

        osc.start(now);
        osc.stop(now + 0.3);
    }

    // 과녁 적중 성공 팡파르 (멜로디 톤)
    playHitSuccessFanfare() {
        this.initCtx();
        const now = this.ctx.currentTime;
        const notes = [
            { f: 523.25, d: 0.12 }, // 도 (C5)
            { f: 659.25, d: 0.12 }, // 미 (E5)
            { f: 783.99, d: 0.12 }, // 솔 (G5)
            { f: 1046.50, d: 0.35 } // 도 (C6)
        ];

        let playTime = now;
        notes.forEach(note => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(note.f, playTime);

            gain.gain.setValueAtTime(0.2, playTime);
            gain.gain.linearRampToValueAtTime(0.01, playTime + note.d);

            osc.start(playTime);
            osc.stop(playTime + note.d);

            playTime += note.d + 0.03;
        });
    }
}

// 글로벌 등록
window.cannonAudio = new KidsCannonAudio();
