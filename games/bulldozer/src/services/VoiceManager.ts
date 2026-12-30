// Web Speech API Voice Narration Manager

export class VoiceManager {
  private static instance: VoiceManager;
  private enabled: boolean = true;
  private queue: string[] = [];
  private isSpeaking: boolean = false;
  private lastSpokenText: string = '';
  private lastSpokenTime: number = 0;
  private koreanVoice: SpeechSynthesisVoice | null = null;

  private constructor() {
    this.initVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        this.initVoices();
      };
    }
  }

  public static getInstance(): VoiceManager {
    if (!VoiceManager.instance) {
      VoiceManager.instance = new VoiceManager();
    }
    return VoiceManager.instance;
  }

  private initVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    this.koreanVoice = voices.find(v => v.lang.startsWith('ko') || v.lang === 'ko-KR') || null;
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    if (!val) {
      this.cancel();
    }
  }

  public isVoiceEnabled(): boolean {
    return this.enabled;
  }

  public speak(text: string, force: boolean = false): void {
    if (!this.enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const now = Date.now();
    // Prevent immediate repeated phrases unless forced
    if (!force && text === this.lastSpokenText && now - this.lastSpokenTime < 3000) {
      return;
    }

    if (force) {
      this.cancel();
      this.queue = [text];
    } else {
      // Keep queue manageable (max 2 queued)
      if (this.queue.length > 2) {
        this.queue.pop();
      }
      this.queue.push(text);
    }

    this.processQueue();
  }

  private processQueue(): void {
    if (this.isSpeaking || this.queue.length === 0 || !this.enabled) return;

    const text = this.queue.shift();
    if (!text) return;

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ko-KR';
      utterance.pitch = 1.15; // Friendly higher pitch for kids
      utterance.rate = 1.0;

      if (this.koreanVoice) {
        utterance.voice = this.koreanVoice;
      }

      utterance.onstart = () => {
        this.isSpeaking = true;
        this.lastSpokenText = text;
        this.lastSpokenTime = Date.now();
      };

      utterance.onend = () => {
        this.isSpeaking = false;
        setTimeout(() => this.processQueue(), 150);
      };

      utterance.onerror = () => {
        this.isSpeaking = false;
        setTimeout(() => this.processQueue(), 100);
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      this.isSpeaking = false;
    }
  }

  public cancel(): void {
    this.queue = [];
    this.isSpeaking = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  // Praise phrases generator
  public getRandomPraise(): string {
    const praises = ['우와!', '대단해!', '최고야!', '멋지다!', '정말 잘했어!'];
    return praises[Math.floor(Math.random() * praises.length)];
  }
}
