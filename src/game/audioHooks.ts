import type { EnemyType, TowerType } from "./gameTypes";

type AudioSettings = {
  musicEnabled: boolean;
  sfxEnabled: boolean;
};

const towerFrequencies: Record<TowerType, number> = {
  cpu: 520,
  gpu: 740,
  qpu: 180,
  validator: 440,
  canary: 980,
};

const enemyFrequencies: Record<EnemyType, number> = {
  hashGrinder: 150,
  entropySwarm: 230,
  quantumRaider: 260,
  rewindPhantom: 360,
  bridgeExploit: 190,
  overclockedRaider: 310,
  armoredGrinder: 120,
  chargedPhantom: 420,
  rewindCaptain: 280,
  bridgeCore: 160,
  qDayHerald: 96,
  qDayBreaker: 72,
};

let context: AudioContext | null = null;
let masterGain: GainNode | null = null;
let musicGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let musicTimer: number | null = null;
let musicStep = 0;
let settings: AudioSettings = {
  musicEnabled: true,
  sfxEnabled: true,
};

function getContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  if (!context) {
    context = new AudioContext();
    masterGain = context.createGain();
    musicGain = context.createGain();
    sfxGain = context.createGain();

    masterGain.gain.value = 0.72;
    musicGain.gain.value = settings.musicEnabled ? 0.16 : 0;
    sfxGain.gain.value = settings.sfxEnabled ? 0.34 : 0;

    musicGain.connect(masterGain);
    sfxGain.connect(masterGain);
    masterGain.connect(context.destination);
  }

  if (context.state === "suspended") {
    void context.resume();
  }

  return context;
}

function ramp(gain: AudioParam, start: number, peak: number, end: number, startTime: number, duration: number): void {
  gain.cancelScheduledValues(startTime);
  gain.setValueAtTime(start, startTime);
  gain.linearRampToValueAtTime(peak, startTime + duration * 0.18);
  gain.exponentialRampToValueAtTime(Math.max(0.0001, end), startTime + duration);
}

function tone(
  frequency: number,
  duration: number,
  options: {
    type?: OscillatorType;
    gain?: number;
    destination?: AudioNode | null;
    detune?: number;
    slideTo?: number;
    startAt?: number;
  } = {},
): void {
  const audio = getContext();
  const destination = options.destination ?? sfxGain;
  if (!audio || !destination) {
    return;
  }

  const startAt = options.startAt ?? audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();

  oscillator.type = options.type ?? "sine";
  oscillator.frequency.setValueAtTime(frequency, startAt);
  if (options.slideTo) {
    oscillator.frequency.exponentialRampToValueAtTime(options.slideTo, startAt + duration);
  }
  oscillator.detune.value = options.detune ?? 0;

  ramp(gain.gain, 0.0001, options.gain ?? 0.12, 0.0001, startAt, duration);
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.03);
}

function noise(duration: number, gainAmount = 0.08, frequency = 1100): void {
  const audio = getContext();
  if (!audio || !sfxGain) {
    return;
  }

  const sampleRate = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / data.length);
  }

  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  const startAt = audio.currentTime;

  filter.type = "bandpass";
  filter.frequency.value = frequency;
  filter.Q.value = 0.9;
  ramp(gain.gain, 0.0001, gainAmount, 0.0001, startAt, duration);

  source.buffer = buffer;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(sfxGain);
  source.start(startAt);
}

function musicTick(): void {
  const audio = getContext();
  if (!audio || !musicGain || !settings.musicEnabled) {
    return;
  }

  const bass = [82.41, 98, 110, 73.42];
  const lead = [329.63, 392, 493.88, 587.33, 493.88, 392, 369.99, 293.66];
  const step = musicStep % 16;
  const now = audio.currentTime;

  if (step % 4 === 0) {
    tone(bass[Math.floor(step / 4)], 0.72, {
      type: "triangle",
      gain: 0.075,
      destination: musicGain,
      startAt: now,
    });
  }

  if (step % 2 === 0) {
    tone(lead[(musicStep / 2) % lead.length], 0.34, {
      type: "sine",
      gain: 0.045,
      destination: musicGain,
      startAt: now + 0.02,
    });
    tone(lead[(musicStep / 2) % lead.length] * 2, 0.18, {
      type: "sine",
      gain: 0.02,
      destination: musicGain,
      startAt: now + 0.08,
    });
  }

  if (step === 6 || step === 14) {
    tone(146.83, 0.12, {
      type: "square",
      gain: 0.025,
      destination: musicGain,
      startAt: now,
    });
  }

  musicStep += 1;
}

export function configureAudio(nextSettings: AudioSettings): void {
  settings = nextSettings;
  const audio = getContext();
  if (!audio || !musicGain || !sfxGain) {
    return;
  }

  const now = audio.currentTime;
  musicGain.gain.cancelScheduledValues(now);
  sfxGain.gain.cancelScheduledValues(now);
  musicGain.gain.linearRampToValueAtTime(settings.musicEnabled ? 0.16 : 0.0001, now + 0.18);
  sfxGain.gain.linearRampToValueAtTime(settings.sfxEnabled ? 0.34 : 0.0001, now + 0.08);

  if (!settings.musicEnabled) {
    stopGameMusic();
  }
}

export function startGameMusic(): void {
  if (!settings.musicEnabled || musicTimer !== null) {
    return;
  }

  musicTick();
  musicTimer = window.setInterval(musicTick, 360);
}

export function stopGameMusic(): void {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function playUiClick(): void {
  if (!settings.sfxEnabled) {
    return;
  }
  tone(660, 0.075, { type: "triangle", gain: 0.04, slideTo: 880 });
}

export function playTowerPlaced(): void {
  if (!settings.sfxEnabled) {
    return;
  }
  tone(220, 0.12, { type: "triangle", gain: 0.07, slideTo: 440 });
  tone(660, 0.18, { type: "sine", gain: 0.045, startAt: (getContext()?.currentTime ?? 0) + 0.04 });
}

export function playTowerFire(towerType: TowerType): void {
  if (!settings.sfxEnabled) {
    return;
  }

  const base = towerFrequencies[towerType];
  const type: OscillatorType = towerType === "qpu" ? "sawtooth" : towerType === "gpu" ? "square" : "triangle";
  tone(base, towerType === "qpu" ? 0.22 : 0.09, {
    type,
    gain: towerType === "qpu" ? 0.08 : 0.035,
    slideTo: towerType === "qpu" ? base * 0.5 : base * 1.35,
  });
}

export function playEnemyHit(enemyType: EnemyType): void {
  if (!settings.sfxEnabled) {
    return;
  }
  tone(enemyFrequencies[enemyType], 0.075, { type: "square", gain: 0.03, slideTo: enemyFrequencies[enemyType] * 0.7 });
  noise(0.055, 0.035, 1400);
}

export function playEnemyDefeated(enemyType: EnemyType): void {
  if (!settings.sfxEnabled) {
    return;
  }
  const base = enemyFrequencies[enemyType];
  tone(base * 1.8, 0.12, { type: "triangle", gain: 0.055, slideTo: base * 0.9 });
  noise(0.12, 0.055, 900);
}

export function playWaveStart(): void {
  if (!settings.sfxEnabled) {
    return;
  }
  const audio = getContext();
  const now = audio?.currentTime ?? 0;
  tone(196, 0.18, { type: "triangle", gain: 0.07, startAt: now });
  tone(293.66, 0.18, { type: "triangle", gain: 0.065, startAt: now + 0.09 });
  tone(440, 0.26, { type: "triangle", gain: 0.06, startAt: now + 0.18 });
}

export function playWaveClear(): void {
  if (!settings.sfxEnabled) {
    return;
  }
  const audio = getContext();
  const now = audio?.currentTime ?? 0;
  tone(392, 0.16, { type: "sine", gain: 0.06, startAt: now });
  tone(493.88, 0.16, { type: "sine", gain: 0.06, startAt: now + 0.1 });
  tone(659.25, 0.3, { type: "sine", gain: 0.055, startAt: now + 0.2 });
}

export function playBossWarning(): void {
  if (!settings.sfxEnabled) {
    return;
  }
  const audio = getContext();
  const now = audio?.currentTime ?? 0;
  tone(92, 0.42, { type: "sawtooth", gain: 0.1, slideTo: 68, startAt: now });
  tone(138, 0.28, { type: "square", gain: 0.055, startAt: now + 0.2 });
  noise(0.22, 0.07, 360);
}

export function playVaultDamage(): void {
  if (!settings.sfxEnabled) {
    return;
  }
  tone(110, 0.24, { type: "sawtooth", gain: 0.08, slideTo: 62 });
  noise(0.16, 0.06, 420);
}

export function playShieldActivate(): void {
  if (!settings.sfxEnabled) {
    return;
  }
  const audio = getContext();
  const now = audio?.currentTime ?? 0;
  tone(174.61, 0.34, { type: "sine", gain: 0.065, slideTo: 349.23, startAt: now });
  tone(523.25, 0.48, { type: "triangle", gain: 0.055, startAt: now + 0.08 });
  tone(1046.5, 0.32, { type: "sine", gain: 0.035, startAt: now + 0.18 });
}

export function playVictory(): void {
  if (!settings.sfxEnabled) {
    return;
  }
  const audio = getContext();
  const now = audio?.currentTime ?? 0;
  [392, 493.88, 587.33, 783.99].forEach((frequency, index) => {
    tone(frequency, 0.34, { type: "triangle", gain: 0.065, startAt: now + index * 0.12 });
  });
}

export function playGameOver(): void {
  if (!settings.sfxEnabled) {
    return;
  }
  const audio = getContext();
  const now = audio?.currentTime ?? 0;
  tone(220, 0.32, { type: "sawtooth", gain: 0.08, slideTo: 146.83, startAt: now });
  tone(138.59, 0.42, { type: "sawtooth", gain: 0.075, slideTo: 73.42, startAt: now + 0.24 });
  noise(0.28, 0.075, 260);
}
