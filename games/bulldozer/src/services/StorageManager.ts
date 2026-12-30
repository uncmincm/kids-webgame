import { SaveData, GameSettings, TREASURE_LIST } from '../types';
import { SoundSynth } from './SoundSynth';
import { VoiceManager } from './VoiceManager';

const STORAGE_KEY = 'buldozer_game_data_v1';

export class StorageManager {
  private static instance: StorageManager;
  private data: SaveData;

  private constructor() {
    this.data = this.load();
    this.applySettings();
  }

  public static getInstance(): StorageManager {
    if (!StorageManager.instance) {
      StorageManager.instance = new StorageManager();
    }
    return StorageManager.instance;
  }

  private getDefaultData(): SaveData {
    return {
      version: 1,
      collected: [],
      settings: {
        volume: 0.8,
        voice: true,
      },
      gamesPlayed: 0,
    };
  }

  private load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            ...this.getDefaultData(),
            ...parsed,
            settings: {
              ...this.getDefaultData().settings,
              ...(parsed.settings || {}),
            },
          };
        }
      }
    } catch (e) {
      console.warn('Could not read from localStorage, using memory storage', e);
    }
    return this.getDefaultData();
  }

  public save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn('Could not write to localStorage', e);
    }
  }

  public applySettings(): void {
    SoundSynth.getInstance().setVolume(this.data.settings.volume);
    VoiceManager.getInstance().setEnabled(this.data.settings.voice);
  }

  public getCollected(): string[] {
    return [...this.data.collected];
  }

  public isUnlocked(id: string): boolean {
    return this.data.collected.includes(id);
  }

  public unlockTreasure(id: string): boolean {
    if (!this.data.collected.includes(id)) {
      this.data.collected.push(id);
      this.save();
      return true; // Newly unlocked
    }
    return false;
  }

  public incrementGamesPlayed(): void {
    this.data.gamesPlayed = (this.data.gamesPlayed || 0) + 1;
    this.save();
  }

  public getGamesPlayed(): number {
    return this.data.gamesPlayed || 0;
  }

  public isAllCollected(): boolean {
    return TREASURE_LIST.every(item => this.data.collected.includes(item.id));
  }

  public getSettings(): GameSettings {
    return { ...this.data.settings };
  }

  public updateSettings(settings: Partial<GameSettings>): void {
    this.data.settings = {
      ...this.data.settings,
      ...settings,
    };
    this.save();
    this.applySettings();
  }

  public resetProgress(): void {
    this.data.collected = [];
    this.data.gamesPlayed = 0;
    this.save();
  }
}
