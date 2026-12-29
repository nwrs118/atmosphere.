/**
 * Hybrid Ambient Sound Engine
 * 1. Primary source: local Pixabay Sound Effects MP3 files placed in /public/sounds/
 *    (rain.mp3, wind.mp3, thunder.mp3, crickets.mp3, birds.mp3)
 * 2. Automatic fallback: Pure Web Audio API generative soundscapes (offline-ready)
 */

import { assetUrl } from './assetUrl';

declare const __LOCAL_SOUNDS__: string[] | undefined;

export type SoundType = 'rain' | 'wind' | 'thunder' | 'crickets' | 'birds';

export const PIXABAY_SOUND_FILES: Record<SoundType, string> = {
  rain: assetUrl('sounds/rain.mp3'),
  wind: assetUrl('sounds/wind.mp3'),
  thunder: assetUrl('sounds/thunder.mp3'),
  crickets: assetUrl('sounds/crickets.mp3'),
  birds: assetUrl('sounds/birds.mp3'),
};

export function mapSceneToSound(scene: string): SoundType {
  switch (scene) {
    case 'storm':
      return 'thunder';
    case 'rain':
      return 'rain';
    case 'night':
      return 'crickets';
    case 'sunny':
    case 'partly':
      return 'birds';
    default:
      return 'wind';
  }
}

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private currentType: SoundType | null = null;
  private currentVolume: number = 0.5;
  private gainNode: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private isPlaying: boolean = false;
  private timerIds: number[] = [];
  private activeNodes: (AudioNode | OscillatorNode | AudioBufferSourceNode)[] = [];
  private availabilityCache = new Map<SoundType, boolean>();
  private sessionId = 0;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public getStatus() {
    return {
      isPlaying: this.isPlaying,
      currentType: this.currentType,
    };
  }

  public setVolume(val: number) {
    const clamped = Math.max(0, Math.min(1, val));
    this.currentVolume = clamped;

    if (this.audioEl) {
      this.audioEl.volume = clamped;
    }

    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.05);
    }
  }

  private stopSynth() {
    this.timerIds.forEach((id) => clearInterval(id));
    this.timerIds = [];

    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as AudioBufferSourceNode).stop === 'function') {
          (node as AudioBufferSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // node already stopped or disconnected
      }
    });
    this.activeNodes = [];

    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  private stopAudioElement() {
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
        this.audioEl.src = '';
      } catch {
        // ignore
      }
      this.audioEl = null;
    }
  }

  public stop() {
    this.sessionId += 1;
    this.stopAudioElement();
    this.stopSynth();
    this.isPlaying = false;
    this.currentType = null;
  }

  private async hasLocalAudioFile(type: SoundType): Promise<boolean> {
    if (this.availabilityCache.has(type)) {
      return this.availabilityCache.get(type)!;
    }
    const bundledList = typeof __LOCAL_SOUNDS__ !== 'undefined' ? __LOCAL_SOUNDS__ : null;
    if (Array.isArray(bundledList) && !bundledList.includes(type)) {
      this.availabilityCache.set(type, false);
      return false;
    }
    try {
      const res = await fetch(PIXABAY_SOUND_FILES[type], { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      const ok = res.ok && contentType.toLowerCase().startsWith('audio/');
      this.availabilityCache.set(type, ok);
      return ok;
    } catch {
      this.availabilityCache.set(type, false);
      return false;
    }
  }

  public play(type: SoundType, volume: number = 0.5) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.currentVolume = clamped;

    if (this.isPlaying && this.currentType === type) {
      this.stop();
      return;
    }

    this.stop();
    const mySession = this.sessionId;
    this.currentType = type;
    this.isPlaying = true;

    // Try local Pixabay MP3 first, fallback cleanly to Web Audio API synthesis
    this.hasLocalAudioFile(type).then((available) => {
      if (this.sessionId !== mySession || !this.isPlaying) return;

      if (available) {
        this.playLocalFile(type, mySession);
      } else {
        this.playSynthesized(type);
      }
    });
  }

  private playLocalFile(type: SoundType, mySession: number) {
    const audio = new Audio(PIXABAY_SOUND_FILES[type]);
    audio.loop = true;
    audio.volume = this.currentVolume;
    this.audioEl = audio;

    audio.onerror = () => {
      if (this.sessionId !== mySession || !this.isPlaying) return;
      this.availabilityCache.set(type, false);
      this.stopAudioElement();
      this.playSynthesized(type);
    };

    audio.play().catch(() => {
      if (this.sessionId !== mySession || !this.isPlaying) return;
      this.stopAudioElement();
      this.playSynthesized(type);
    });
  }

  private playSynthesized(type: SoundType) {
    this.initContext();
    if (!this.ctx) return;

    const masterGain = this.ctx.createGain();
    masterGain.gain.setValueAtTime(0.01, this.ctx.currentTime);
    masterGain.gain.setTargetAtTime(this.currentVolume, this.ctx.currentTime + 0.05, 0.1);
    masterGain.connect(this.ctx.destination);
    this.gainNode = masterGain;

    switch (type) {
      case 'rain':
        this.startRain(masterGain);
        break;
      case 'wind':
        this.startWind(masterGain);
        break;
      case 'thunder':
        this.startThunder(masterGain);
        break;
      case 'crickets':
        this.startCrickets(masterGain);
        break;
      case 'birds':
        this.startBirds(masterGain);
        break;
    }
  }

  private startRain(dest: GainNode) {
    if (!this.ctx) return;
    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 3.5;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'lowpass';
    bandpass.frequency.setValueAtTime(1000, this.ctx.currentTime);

    const highpass = this.ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(280, this.ctx.currentTime);

    whiteNoise.connect(highpass);
    highpass.connect(bandpass);
    bandpass.connect(dest);

    whiteNoise.start();
    this.activeNodes.push(whiteNoise, bandpass, highpass);
  }

  private startWind(dest: GainNode) {
    if (!this.ctx) return;
    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(400, this.ctx.currentTime);
    filter.Q.setValueAtTime(4.0, this.ctx.currentTime);

    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.18, this.ctx.currentTime);

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(250, this.ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    noise.connect(filter);
    filter.connect(dest);

    noise.start();
    lfo.start();
    this.activeNodes.push(noise, filter, lfo, lfoGain);
  }

  private startThunder(dest: GainNode) {
    if (!this.ctx) return;
    this.startRain(dest);

    const triggerRumble = () => {
      if (!this.ctx || !this.isPlaying) return;
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(75, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(35, this.ctx.currentTime + 2.5);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(160, this.ctx.currentTime);

      oscGain.gain.setValueAtTime(0.01, this.ctx.currentTime);
      oscGain.gain.linearRampToValueAtTime(0.7, this.ctx.currentTime + 0.3);
      oscGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 3.0);

      osc.connect(filter);
      filter.connect(oscGain);
      oscGain.connect(dest);

      osc.start();
      osc.stop(this.ctx.currentTime + 3.2);
    };

    triggerRumble();
    const timer = window.setInterval(() => {
      if (Math.random() > 0.3) triggerRumble();
    }, 6000);
    this.timerIds.push(timer);
  }

  private startCrickets(dest: GainNode) {
    if (!this.ctx) return;

    const playChirp = () => {
      if (!this.ctx || !this.isPlaying) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(4600 + Math.random() * 300, this.ctx.currentTime);

      gain.gain.setValueAtTime(0, this.ctx.currentTime);
      const now = this.ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.06;
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.setValueAtTime(0.001, t + 0.04);
      }

      osc.connect(gain);
      gain.connect(dest);

      osc.start(now);
      osc.stop(now + 0.25);
    };

    const interval = window.setInterval(playChirp, 750);
    this.timerIds.push(interval);
  }

  private startBirds(dest: GainNode) {
    if (!this.ctx) return;

    const playBirdChirp = () => {
      if (!this.ctx || !this.isPlaying) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      const baseFreq = 2200 + Math.random() * 800;
      const now = this.ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.linearRampToValueAtTime(baseFreq + 700, now + 0.08);
      osc.frequency.linearRampToValueAtTime(baseFreq + 200, now + 0.16);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(now);
      osc.stop(now + 0.25);
    };

    const timer = window.setInterval(() => {
      playBirdChirp();
      if (Math.random() > 0.4) {
        setTimeout(playBirdChirp, 140);
      }
    }, 1800);
    this.timerIds.push(timer);
  }
}

export const audioEngine = new AmbientSoundEngine();
