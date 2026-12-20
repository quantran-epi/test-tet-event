/**
 * Procedural Vietnamese Tết Nguyên Đán instrumental & firecracker (đốt pháo) synthesizer using Web Audio API.
 * Zero external audio files (no 404s, no copyright risk).
 * Voices: Đàn Tranh (plucked zither + rải dây), Sáo Trúc (bamboo flute), Đàn Bầu bass,
 *         Trống Hội (tùng / cắc), Chũm Chọe (festival cymbals), Chiêng đồng (gong), and Bánh Pháo Tết.
 */

export type TetTrackId = 'don-xuan' | 'trong-com' | 'dem-giao-thua';

export interface TetTrackMeta {
  id: TetTrackId;
  label: string;
}

export const TET_TRACKS: TetTrackMeta[] = [
  { id: 'don-xuan', label: 'Đón Xuân' },
  { id: 'trong-com', label: 'Trống Cơm' },
  { id: 'dem-giao-thua', label: 'Đêm Giao Thừa' },
];

export interface TetAudioEngine {
  start: () => Promise<void>;
  stop: () => void;
  setTrack: (track: TetTrackId) => void;
  setVolume: (v: number) => void;
  triggerFirecrackers: (mode?: 'short' | 'full') => Promise<void>;
  setAmbientFirecrackers: (enabled: boolean) => void;
  isPlaying: () => boolean;
  getTrack: () => TetTrackId;
  dispose: () => void;
}

// Vietnamese pentatonic scale (Ngũ cung Bắc & Xuân): D, E, G, A, B (+ F# accent for festive Xuân mode)
export const NOTE_FREQ: Record<string, number> = {
  D2: 73.42,
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  D3: 146.83,
  E3: 164.81,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  D6: 1174.66,
};

export interface NoteEvent {
  step: number; // in 8th-note steps
  note: string;
  dur: number; // in 8th-note steps
  vel?: number;
  bend?: number; // pitch bend / nhấn nhá in semitones
}

export interface TrackSequence {
  bpm: number;
  length: number;
  flute: NoteEvent[];
  zither: Array<[number, string, number]>;
  bass: Array<[number, string]>;
  cymbalSteps: number[];
  gongSteps: number[];
  strumSteps: number[];
}

// Track 1: Đón Xuân (Lưu Thủy Kim Tiền — rộn ràng nhạc xuân dân tộc Việt Nam, 122 BPM, 64 steps)
const DON_XUAN_FLUTE: NoteEvent[] = [
  // Câu 1: Rộn ràng Lưu Thủy đón xuân về
  { step: 0, note: 'D5', dur: 1, vel: 0.86, bend: -0.3 },
  { step: 1, note: 'D5', dur: 1, vel: 0.82 },
  { step: 2, note: 'E5', dur: 2, vel: 0.9, bend: -0.2 },
  { step: 4, note: 'G5', dur: 2, vel: 0.94, bend: -0.25 },
  { step: 6, note: 'E5', dur: 1, vel: 0.84 },
  { step: 7, note: 'D5', dur: 1, vel: 0.8 },
  { step: 8, note: 'B4', dur: 2, vel: 0.86, bend: 0.15 },
  { step: 10, note: 'D5', dur: 2, vel: 0.88 },
  { step: 12, note: 'A4', dur: 2, vel: 0.82 },
  { step: 14, note: 'G4', dur: 2, vel: 0.84, bend: -0.2 },
  // Câu 2: Trẩy hội làng quê xuân sang
  { step: 16, note: 'G4', dur: 1, vel: 0.82 },
  { step: 17, note: 'A4', dur: 1, vel: 0.84 },
  { step: 18, note: 'B4', dur: 2, vel: 0.88 },
  { step: 20, note: 'D5', dur: 2, vel: 0.92, bend: -0.25 },
  { step: 22, note: 'E5', dur: 2, vel: 0.9 },
  { step: 24, note: 'G5', dur: 2, vel: 0.94 },
  { step: 26, note: 'E5', dur: 2, vel: 0.86 },
  { step: 28, note: 'D5', dur: 4, vel: 0.9, bend: -0.3 },
  // Câu 3: Chúc Tết an khang thịnh vượng
  { step: 32, note: 'E5', dur: 2, vel: 0.9, bend: -0.2 },
  { step: 34, note: 'G5', dur: 2, vel: 0.94 },
  { step: 36, note: 'A5', dur: 2, vel: 0.96, bend: -0.3 },
  { step: 38, note: 'G5', dur: 2, vel: 0.88 },
  { step: 40, note: 'E5', dur: 2, vel: 0.86 },
  { step: 42, note: 'D5', dur: 2, vel: 0.84 },
  { step: 44, note: 'B4', dur: 2, vel: 0.84, bend: 0.2 },
  { step: 46, note: 'A4', dur: 2, vel: 0.8 },
  // Câu 4: Sum vầy bên cành đào mai
  { step: 48, note: 'B4', dur: 1, vel: 0.84 },
  { step: 49, note: 'D5', dur: 1, vel: 0.88 },
  { step: 50, note: 'E5', dur: 2, vel: 0.9 },
  { step: 52, note: 'D5', dur: 2, vel: 0.86 },
  { step: 54, note: 'B4', dur: 2, vel: 0.84 },
  { step: 56, note: 'A4', dur: 2, vel: 0.82 },
  { step: 58, note: 'G4', dur: 2, vel: 0.84 },
  { step: 60, note: 'D5', dur: 4, vel: 0.94, bend: -0.25 },
];

const DON_XUAN_ZITHER: Array<[number, string, number]> = [
  [0, 'G3', 0.5], [2, 'D4', 0.36], [4, 'G4', 0.44], [6, 'B4', 0.36],
  [8, 'B3', 0.46], [10, 'D4', 0.38], [12, 'A4', 0.42], [14, 'G4', 0.38],
  [16, 'G3', 0.48], [18, 'B4', 0.38], [20, 'D5', 0.44], [22, 'E5', 0.36],
  [24, 'G4', 0.46], [26, 'E5', 0.36], [28, 'D4', 0.48], [30, 'A4', 0.34],
  [32, 'E4', 0.48], [34, 'G4', 0.38], [36, 'A4', 0.46], [38, 'G5', 0.38],
  [40, 'E4', 0.44], [42, 'D5', 0.38], [44, 'B4', 0.4], [46, 'A4', 0.34],
  [48, 'G3', 0.48], [50, 'E4', 0.38], [52, 'D5', 0.42], [54, 'B4', 0.36],
  [56, 'A3', 0.46], [58, 'G4', 0.38], [60, 'D4', 0.52], [62, 'G4', 0.38],
];

const DON_XUAN_BASS: Array<[number, string]> = [
  [0, 'G2'], [4, 'D3'], [8, 'B2'], [12, 'G2'],
  [16, 'G2'], [20, 'D3'], [24, 'E3'], [28, 'D3'],
  [32, 'E3'], [36, 'A2'], [40, 'E3'], [44, 'B2'],
  [48, 'G2'], [52, 'D3'], [56, 'A2'], [60, 'D3'],
];

// Track 2: Trống Cơm — authentic Dân ca Quan họ Bắc Ninh folk melody (106 BPM, 64 steps)
const TRONG_COM_FLUTE: NoteEvent[] = [
  // "Tình bằng có cái trống cơm"
  { step: 0, note: 'D5', dur: 1, vel: 0.84, bend: -0.2 },
  { step: 1, note: 'D5', dur: 1, vel: 0.82 },
  { step: 2, note: 'B4', dur: 2, vel: 0.86 },
  { step: 4, note: 'A4', dur: 1, vel: 0.8 },
  { step: 5, note: 'G4', dur: 1, vel: 0.78 },
  { step: 6, note: 'B4', dur: 2, vel: 0.88, bend: 0.18 },
  // "Khen ai khéo vỗ"
  { step: 8, note: 'A4', dur: 2, vel: 0.84 },
  { step: 10, note: 'G4', dur: 1, vel: 0.8 },
  { step: 11, note: 'E4', dur: 1, vel: 0.76 },
  { step: 12, note: 'G4', dur: 4, vel: 0.86, bend: -0.2 },
  // "Ấy mấy bông mà nên bông"
  { step: 16, note: 'D4', dur: 1, vel: 0.76 },
  { step: 17, note: 'E4', dur: 1, vel: 0.78 },
  { step: 18, note: 'G4', dur: 2, vel: 0.84 },
  { step: 20, note: 'A4', dur: 2, vel: 0.86 },
  { step: 22, note: 'G4', dur: 1, vel: 0.8 },
  { step: 23, note: 'E4', dur: 1, vel: 0.76 },
  { step: 24, note: 'D4', dur: 2, vel: 0.78 },
  { step: 26, note: 'G4', dur: 6, vel: 0.86, bend: -0.25 },
  // "Một bầy tang tình con xít"
  { step: 32, note: 'D5', dur: 1, vel: 0.86 },
  { step: 33, note: 'D5', dur: 1, vel: 0.84 },
  { step: 34, note: 'B4', dur: 2, vel: 0.88 },
  { step: 36, note: 'A4', dur: 1, vel: 0.82 },
  { step: 37, note: 'G4', dur: 1, vel: 0.8 },
  { step: 38, note: 'B4', dur: 2, vel: 0.88 },
  // "Một bầy tang tình con nhện"
  { step: 40, note: 'D5', dur: 1, vel: 0.86 },
  { step: 41, note: 'D5', dur: 1, vel: 0.84 },
  { step: 42, note: 'B4', dur: 2, vel: 0.88 },
  { step: 44, note: 'A4', dur: 1, vel: 0.82 },
  { step: 45, note: 'G4', dur: 1, vel: 0.8 },
  { step: 46, note: 'A4', dur: 2, vel: 0.86, bend: 0.2 },
  // "Ôi chà chà mấy con nhện giăng tơ / Ấy mấy đi tìm..."
  { step: 48, note: 'E5', dur: 1, vel: 0.9 },
  { step: 49, note: 'E5', dur: 1, vel: 0.88 },
  { step: 50, note: 'D5', dur: 2, vel: 0.9, bend: -0.25 },
  { step: 52, note: 'B4', dur: 2, vel: 0.86 },
  { step: 54, note: 'A4', dur: 2, vel: 0.84 },
  { step: 56, note: 'G4', dur: 2, vel: 0.82 },
  { step: 58, note: 'A4', dur: 2, vel: 0.84 },
  { step: 60, note: 'G4', dur: 4, vel: 0.9, bend: -0.2 },
];

const TRONG_COM_ZITHER: Array<[number, string, number]> = [
  [0, 'D4', 0.48], [2, 'B4', 0.38], [4, 'A4', 0.36], [6, 'G4', 0.38],
  [8, 'A3', 0.44], [10, 'E4', 0.36], [12, 'G3', 0.48], [14, 'D4', 0.36],
  [16, 'D4', 0.44], [18, 'G4', 0.38], [20, 'A4', 0.4], [22, 'E4', 0.34],
  [24, 'D4', 0.42], [26, 'G3', 0.48], [28, 'D4', 0.36], [30, 'G4', 0.34],
  [32, 'D4', 0.48], [34, 'B4', 0.38], [36, 'A4', 0.38], [38, 'B4', 0.36],
  [40, 'D4', 0.48], [42, 'B4', 0.38], [44, 'A4', 0.38], [46, 'E4', 0.36],
  [48, 'E4', 0.48], [50, 'D5', 0.4], [52, 'B4', 0.38], [54, 'A4', 0.36],
  [56, 'G3', 0.46], [58, 'D4', 0.38], [60, 'G3', 0.52], [62, 'D4', 0.36],
];

const TRONG_COM_BASS: Array<[number, string]> = [
  [0, 'G2'], [8, 'D3'], [16, 'D3'], [24, 'G2'],
  [32, 'G2'], [40, 'D3'], [48, 'E3'], [56, 'G2'],
];

// Track 3: Đêm Giao Thừa Quê Hương — lyrical, warm Eve ambiance with bronze temple gong (84 BPM, 64 steps)
const DEM_GIAO_THUA_FLUTE: NoteEvent[] = [
  { step: 0, note: 'A4', dur: 4, vel: 0.74, bend: -0.35 },
  { step: 4, note: 'B4', dur: 2, vel: 0.68 },
  { step: 6, note: 'D5', dur: 2, vel: 0.78 },
  { step: 8, note: 'E5', dur: 5, vel: 0.86, bend: -0.25 },
  { step: 14, note: 'D5', dur: 2, vel: 0.7 },
  { step: 16, note: 'B4', dur: 3, vel: 0.76 },
  { step: 19, note: 'A4', dur: 1, vel: 0.62 },
  { step: 20, note: 'G4', dur: 4, vel: 0.74, bend: 0.2 },
  { step: 24, note: 'A4', dur: 6, vel: 0.82, bend: -0.3 },
  { step: 32, note: 'D5', dur: 3, vel: 0.82, bend: -0.2 },
  { step: 35, note: 'E5', dur: 1, vel: 0.7 },
  { step: 36, note: 'G5', dur: 4, vel: 0.88, bend: -0.35 },
  { step: 40, note: 'E5', dur: 3, vel: 0.78 },
  { step: 43, note: 'D5', dur: 1, vel: 0.66 },
  { step: 44, note: 'B4', dur: 4, vel: 0.76 },
  { step: 48, note: 'A4', dur: 3, vel: 0.74 },
  { step: 51, note: 'G4', dur: 1, vel: 0.62 },
  { step: 52, note: 'E4', dur: 4, vel: 0.7, bend: 0.2 },
  { step: 56, note: 'D4', dur: 6, vel: 0.78, bend: -0.25 },
];

const DEM_GIAO_THUA_ZITHER: Array<[number, string, number]> = [
  [0, 'D4', 0.48], [2, 'A4', 0.36], [4, 'D5', 0.34], [6, 'A4', 0.3],
  [8, 'E4', 0.46], [10, 'B4', 0.36], [12, 'E5', 0.32], [14, 'B4', 0.3],
  [16, 'G3', 0.48], [18, 'D4', 0.38], [20, 'G4', 0.36], [22, 'B4', 0.3],
  [24, 'A3', 0.46], [26, 'E4', 0.36], [28, 'A4', 0.38], [30, 'D5', 0.3],
  [32, 'D4', 0.48], [34, 'A4', 0.38], [36, 'G4', 0.36], [38, 'B4', 0.34],
  [40, 'E4', 0.46], [42, 'B4', 0.36], [44, 'G4', 0.36], [46, 'D5', 0.32],
  [48, 'A3', 0.45], [50, 'E4', 0.36], [52, 'A4', 0.36], [54, 'E4', 0.3],
  [56, 'D3', 0.52], [58, 'A3', 0.4], [60, 'D4', 0.38], [62, 'A4', 0.3],
];

const DEM_GIAO_THUA_BASS: Array<[number, string]> = [
  [0, 'D3'], [8, 'E3'], [16, 'G2'], [24, 'A2'],
  [32, 'D3'], [40, 'E3'], [48, 'A2'], [56, 'D3'],
];

export const TET_TRACK_SEQUENCES: Record<TetTrackId, TrackSequence> = {
  'don-xuan': {
    bpm: 122,
    length: 64,
    flute: DON_XUAN_FLUTE,
    zither: DON_XUAN_ZITHER,
    bass: DON_XUAN_BASS,
    cymbalSteps: [0, 16, 32, 48, 60],
    gongSteps: [0, 32],
    strumSteps: [0, 32],
  },
  'trong-com': {
    bpm: 106,
    length: 64,
    flute: TRONG_COM_FLUTE,
    zither: TRONG_COM_ZITHER,
    bass: TRONG_COM_BASS,
    cymbalSteps: [0, 32],
    gongSteps: [0, 32],
    strumSteps: [0, 32],
  },
  'dem-giao-thua': {
    bpm: 84,
    length: 64,
    flute: DEM_GIAO_THUA_FLUTE,
    zither: DEM_GIAO_THUA_ZITHER,
    bass: DEM_GIAO_THUA_BASS,
    cymbalSteps: [],
    gongSteps: [0, 32],
    strumSteps: [0, 32],
  },
};

function createWarmReverbBuffer(ctx: AudioContext, seconds = 2.4): AudioBuffer {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const buffer = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.35);
      data[i] = (Math.random() * 2 - 1) * env * 0.42;
    }
  }
  return buffer;
}

export function createTetAudioEngine(): TetAudioEngine {
  let ctx: AudioContext | null = null;
  let musicGain: GainNode | null = null;
  let sfxGain: GainNode | null = null;
  let dryGain: GainNode | null = null;
  let wetGain: GainNode | null = null;
  let timerId: number | null = null;
  let ambientFwTimer: number | null = null;
  let playing = false;
  let ambientFirecrackers = false;
  let track: TetTrackId = 'don-xuan';
  let volume = 0.58;
  let currentStep = 0;
  let nextStepTime = 0;
  let noiseBuf: AudioBuffer | null = null;

  const ensureContext = () => {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AudioCtx();

    musicGain = ctx.createGain();
    musicGain.gain.value = 0.0001;
    musicGain.connect(ctx.destination);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.85;
    sfxGain.connect(ctx.destination);

    dryGain = ctx.createGain();
    dryGain.gain.value = 0.8;
    dryGain.connect(musicGain);

    const convolver = ctx.createConvolver();
    convolver.buffer = createWarmReverbBuffer(ctx, 2.3);
    wetGain = ctx.createGain();
    wetGain.gain.value = 0.36;
    convolver.connect(wetGain);
    wetGain.connect(musicGain);

    // Connect music dry bus & SFX firecracker bus into village reverb gently
    const send = ctx.createGain();
    send.gain.value = 0.45;
    dryGain.connect(send);
    send.connect(convolver);

    const sfxReverbGain = ctx.createGain();
    sfxReverbGain.gain.value = 0.24;
    convolver.connect(sfxReverbGain);
    sfxReverbGain.connect(sfxGain);

    const sfxSend = ctx.createGain();
    sfxSend.gain.value = 0.32;
    sfxGain.connect(sfxSend);
    sfxSend.connect(convolver);

    // Reusable 0.6s noise buffer for bamboo flute breath & firecracker pops
    const nLen = Math.floor(ctx.sampleRate * 0.6);
    noiseBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      nd[i] = Math.random() * 2 - 1;
    }

    return ctx;
  };

  /** Warm plucked Đàn Tranh (Vietnamese zither) voice */
  const playZither = (time: number, freq: number, vel: number) => {
    if (!ctx || !dryGain) return;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 2.0, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 7.2, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.65), time + 1.15);

    const peak = 0.24 * vel;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(peak * 0.25, time + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.75);

    const g2 = ctx.createGain();
    g2.gain.value = 0.3;

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(dryGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 1.82);
    osc2.stop(time + 1.82);
  };

  /** Signature Vietnamese Đàn Tranh rải dây (pentatonic cascade sweep) */
  const playDanTranhStrum = (time: number, vel = 0.34) => {
    const strings = ['D4', 'E4', 'G4', 'A4', 'B4', 'D5', 'E5', 'G5'];
    for (let i = 0; i < strings.length; i++) {
      const f = NOTE_FREQ[strings[i]];
      if (f) playZither(time + i * 0.032, f, vel * (0.72 + i * 0.04));
    }
  };

  /** Expressive Sáo Trúc (bamboo flute) voice with gentle breath & vibrato */
  const playFlute = (time: number, freq: number, durSec: number, vel: number, bendSemitones = 0) => {
    if (!ctx || !dryGain) return;
    const osc = ctx.createOscillator();
    const oscSub = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    oscSub.type = 'triangle';
    const startFreq = bendSemitones !== 0 ? freq * Math.pow(2, bendSemitones / 12) : freq;
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + Math.min(0.14, durSec * 0.35));
    oscSub.frequency.setValueAtTime(startFreq, time);
    oscSub.frequency.exponentialRampToValueAtTime(freq, time + Math.min(0.14, durSec * 0.35));

    lfo.frequency.value = 5.4;
    lfoGain.gain.setValueAtTime(0.0, time);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.011, time + Math.min(0.28, durSec * 0.5));
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.value = 2650;

    const peak = 0.2 * vel;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.075);
    gain.gain.setValueAtTime(peak * 0.88, time + Math.max(0.1, durSec - 0.12));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.2);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.18;

    osc.connect(filter);
    oscSub.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(dryGain);

    if (noiseBuf) {
      const breath = ctx.createBufferSource();
      breath.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(3400, freq * 1.9);
      bp.Q.value = 3.2;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, time);
      bg.gain.linearRampToValueAtTime(0.032 * vel, time + 0.045);
      bg.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(0.3, durSec));
      breath.connect(bp);
      bp.connect(bg);
      bg.connect(dryGain);
      breath.start(time);
      breath.stop(time + Math.min(0.34, durSec));
    }

    lfo.start(time);
    osc.start(time);
    oscSub.start(time);
    const stopT = time + durSec + 0.24;
    lfo.stop(stopT);
    osc.stop(stopT);
    oscSub.stop(stopT);
  };

  /** Warm Đàn Bầu / low bass pedal note */
  const playBass = (time: number, freq: number, vel = 0.5) => {
    if (!ctx || !dryGain) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const peak = 0.22 * vel;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 2.1);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dryGain);
    osc.start(time);
    osc.stop(time + 2.2);
  };

  /** Traditional Tết festival drum (Trống hội) */
  const playDrum = (time: number, vel = 0.45) => {
    if (!ctx || !dryGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, time);
    osc.frequency.exponentialRampToValueAtTime(50, time + 0.24);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.26 * vel, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.36);
    osc.connect(gain);
    gain.connect(dryGain);
    osc.start(time);
    osc.stop(time + 0.38);
  };

  /** Crisp wooden drum-rim / Song Loan clapper (Tiếng "cắc" & Phách) */
  const playWoodblock = (time: number, vel = 0.35, pitch = 1160) => {
    if (!ctx || !dryGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, time);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, time + 0.045);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.12 * vel, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);
    osc.connect(gain);
    gain.connect(dryGain);
    osc.start(time);
    osc.stop(time + 0.08);
  };

  /** Festival brass cymbals (Chũm chọe — bright "xèng" accent) */
  const playCymbal = (time: number, vel = 0.26) => {
    if (!ctx || !dryGain || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4600;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.11 * vel, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(dryGain);
    src.start(time);
    src.stop(time + 0.36);
  };

  /** Resonant bronze village gong (Chiêng đồng) */
  const playGong = (time: number, vel = 0.22) => {
    if (!ctx || !dryGain) return;
    [196, 294, 415].forEach((freq, idx) => {
      if (!ctx || !dryGain) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      const amp = (0.09 / (idx + 1)) * vel;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(amp, time + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 2.4 - idx * 0.4);
      osc.connect(g);
      g.connect(dryGain);
      osc.start(time);
      osc.stop(time + 2.5);
    });
  };

  /** Single realistic firecracker pop (Tiếng nổ đanh + bùi nhùi giấy pháo) */
  const playFirecrackerPop = (time: number, vel: number, pan: number, bigBoom = false) => {
    if (!ctx || !sfxGain || !noiseBuf) return;

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    // Random offset inside noise buffer so consecutive firecrackers sound distinct
    const offset = Math.random() * 0.25;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = bigBoom ? 260 : 750 + Math.random() * 900;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = bigBoom ? 620 : 1850 + Math.random() * 1400;
    bp.Q.value = bigBoom ? 0.7 : 1.1;

    const gain = ctx.createGain();
    const peak = (bigBoom ? 0.72 : 0.44) * vel;
    const dur = bigBoom ? 0.22 : 0.055 + Math.random() * 0.035;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.0025);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    // Punchy low snap body
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(bigBoom ? 165 : 270 + Math.random() * 90, time);
    sub.frequency.exponentialRampToValueAtTime(bigBoom ? 38 : 65, time + (bigBoom ? 0.14 : 0.032));
    subGain.gain.setValueAtTime(0.0001, time);
    subGain.gain.linearRampToValueAtTime((bigBoom ? 0.55 : 0.22) * vel, time + 0.002);
    subGain.gain.exponentialRampToValueAtTime(0.0001, time + (bigBoom ? 0.16 : 0.04));

    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, time);
      src.connect(hp);
      hp.connect(bp);
      bp.connect(gain);
      gain.connect(panner);
      sub.connect(subGain);
      subGain.connect(panner);
      panner.connect(sfxGain);
    } else {
      src.connect(hp);
      hp.connect(bp);
      bp.connect(gain);
      gain.connect(sfxGain);
      sub.connect(subGain);
      subGain.connect(sfxGain);
    }

    src.start(time, offset, dur + 0.02);
    sub.start(time);
    sub.stop(time + (bigBoom ? 0.18 : 0.05));
  };

  /** Ignite a Vietnamese bánh pháo string (fuse hiss -> rapid irregular pops -> big finale) */
  const triggerFirecrackers = async (mode: 'short' | 'full' = 'full') => {
    const audioCtx = ensureContext();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }
    if (!sfxGain || !noiseBuf) return;

    const now = audioCtx.currentTime + 0.02;

    // 1. Fuse ignition hiss
    const fuse = audioCtx.createBufferSource();
    fuse.buffer = noiseBuf;
    const fuseBp = audioCtx.createBiquadFilter();
    fuseBp.type = 'bandpass';
    fuseBp.frequency.value = 4200;
    fuseBp.Q.value = 2.0;
    const fuseGain = audioCtx.createGain();
    fuseGain.gain.setValueAtTime(0.0001, now);
    fuseGain.gain.linearRampToValueAtTime(0.09, now + 0.04);
    fuseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    fuse.connect(fuseBp);
    fuseBp.connect(fuseGain);
    fuseGain.connect(sfxGain);
    fuse.start(now, 0, 0.26);

    // 2. Rapid crackling bánh pháo sequence
    const count = mode === 'short' ? 14 : 44;
    let cursor = now + 0.14;
    for (let i = 0; i < count; i++) {
      const gap = (mode === 'short' ? 0.045 : 0.036) + Math.random() * 0.048;
      const pan = (Math.random() - 0.5) * 0.85;
      const vel = (mode === 'short' ? 0.55 : 0.82) * (0.68 + Math.random() * 0.35);
      playFirecrackerPop(cursor, vel, pan, false);
      // Occasional twin overlap pop for thick bánh pháo density
      if (i % 4 === 2) {
        playFirecrackerPop(cursor + 0.014, vel * 0.78, -pan * 0.6, false);
      }
      cursor += gap;
    }

    // 3. Final pháo đùng celebration bangs
    playFirecrackerPop(cursor + 0.06, mode === 'short' ? 0.7 : 1.0, 0.05, true);
    if (mode === 'full') {
      playFirecrackerPop(cursor + 0.28, 0.95, -0.08, true);
    }
  };

  const scheduleStep = (step: number, time: number) => {
    const seq = TET_TRACK_SEQUENCES[track];
    const stepDur = 60 / seq.bpm / 2;

    for (const ev of seq.flute) {
      if (ev.step === step) {
        const f = NOTE_FREQ[ev.note];
        if (f) playFlute(time, f, ev.dur * stepDur, ev.vel ?? 0.82, ev.bend ?? 0);
      }
    }
    for (const [s, note, vel] of seq.zither) {
      if (s === step) {
        const f = NOTE_FREQ[note];
        if (f) playZither(time, f, vel);
      }
    }
    for (const [s, note] of seq.bass) {
      if (s === step) {
        const f = NOTE_FREQ[note];
        if (f) playBass(time, f, track === 'don-xuan' ? 0.58 : 0.48);
      }
    }

    // Authentic Vietnamese festival percussion patterns
    if (track === 'don-xuan') {
      // Múa lân / Đón xuân drum groove: Tùng - Cắc - Tùng - Tùng - Cắc
      if (step % 8 === 0) playDrum(time, 0.65);
      if (step % 8 === 3) playDrum(time, 0.42);
      if (step % 8 === 4) playDrum(time, 0.52);
      if (step % 4 === 2) playWoodblock(time, 0.46, 1220);
      if (step % 8 === 6) playWoodblock(time, 0.34, 1480);
    } else if (track === 'trong-com') {
      // Trống cơm & Song Loan rhythmic pulse
      if (step % 8 === 0) playDrum(time, 0.54);
      if (step % 8 === 4) playDrum(time, 0.36);
      if (step % 4 === 2) playWoodblock(time, 0.38, 1080);
    } else {
      // Đêm Giao Thừa tranquil drum & phách
      if (step % 16 === 0) playDrum(time, 0.34);
      if (step % 8 === 4) playWoodblock(time, 0.18, 980);
    }

    if (seq.cymbalSteps.includes(step)) {
      playCymbal(time, track === 'don-xuan' ? 0.42 : 0.28);
    }
    if (seq.gongSteps.includes(step)) {
      playGong(time, track === 'dem-giao-thua' ? 0.36 : 0.24);
    }
    if (seq.strumSteps.includes(step)) {
      playDanTranhStrum(time, track === 'dem-giao-thua' ? 0.24 : 0.32);
    }
  };

  const scheduler = () => {
    if (!playing || !ctx) return;
    const seq = TET_TRACK_SEQUENCES[track];
    const stepDur = 60 / seq.bpm / 2;
    const lookAhead = 0.14;

    while (nextStepTime < ctx.currentTime + lookAhead) {
      scheduleStep(currentStep, nextStepTime);
      nextStepTime += stepDur;
      currentStep = (currentStep + 1) % seq.length;
    }
  };

  const syncAmbientLoop = () => {
    if (ambientFwTimer !== null) {
      window.clearInterval(ambientFwTimer);
      ambientFwTimer = null;
    }
    if (playing && ambientFirecrackers) {
      ambientFwTimer = window.setInterval(() => {
        if (playing && ambientFirecrackers && ctx && ctx.state === 'running') {
          void triggerFirecrackers('short');
        }
      }, 14500);
    }
  };

  const start = async () => {
    const audioCtx = ensureContext();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }
    if (!playing) {
      playing = true;
      currentStep = 0;
      nextStepTime = audioCtx.currentTime + 0.08;
      if (musicGain) {
        musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
        musicGain.gain.setValueAtTime(Math.max(0.0001, musicGain.gain.value), audioCtx.currentTime);
        musicGain.gain.linearRampToValueAtTime(volume, audioCtx.currentTime + 0.6);
      }
      if (timerId !== null) window.clearInterval(timerId);
      timerId = window.setInterval(scheduler, 35);
      syncAmbientLoop();
    }
  };

  const stop = () => {
    playing = false;
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    syncAmbientLoop();
    if (ctx && musicGain) {
      musicGain.gain.cancelScheduledValues(ctx.currentTime);
      musicGain.gain.setValueAtTime(Math.max(0.0001, musicGain.gain.value), ctx.currentTime);
      musicGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
    }
  };

  const setTrack = (next: TetTrackId) => {
    if (track === next) return;
    track = next;
    currentStep = 0;
    if (ctx && playing) {
      nextStepTime = ctx.currentTime + 0.08;
    }
  };

  const setVolume = (v: number) => {
    volume = Math.min(1, Math.max(0, v));
    if (ctx && musicGain && playing) {
      musicGain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.15);
    }
  };

  const setAmbientFirecrackers = (enabled: boolean) => {
    ambientFirecrackers = enabled;
    syncAmbientLoop();
  };

  const dispose = () => {
    stop();
    if (ambientFwTimer !== null) {
      window.clearInterval(ambientFwTimer);
      ambientFwTimer = null;
    }
    if (ctx) {
      void ctx.close();
      ctx = null;
      musicGain = null;
      sfxGain = null;
      dryGain = null;
      wetGain = null;
      noiseBuf = null;
    }
  };

  return {
    start,
    stop,
    setTrack,
    setVolume,
    triggerFirecrackers,
    setAmbientFirecrackers,
    isPlaying: () => playing,
    getTrack: () => track,
    dispose,
  };
}
