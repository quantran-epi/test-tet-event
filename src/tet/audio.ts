/**
 * Procedural Vietnamese Tết Nguyên Đán instrumental synthesizer using Web Audio API.
 * Zero external audio files (no 404s, no copyright risk).
 * Voices: Đàn Tranh (plucked zither), Sáo Trúc (bamboo flute), Đàn Bầu bass, Phách & Trống xuân.
 */

export type TetTrackId = 'dem-xuan' | 'cho-tet';

export interface TetTrackMeta {
  id: TetTrackId;
  label: string;
}

export const TET_TRACKS: TetTrackMeta[] = [
  { id: 'dem-xuan', label: 'Đêm Xuân' },
  { id: 'cho-tet', label: 'Chợ Tết' },
];

export interface TetAudioEngine {
  start: () => Promise<void>;
  stop: () => void;
  setTrack: (track: TetTrackId) => void;
  setVolume: (v: number) => void;
  isPlaying: () => boolean;
  getTrack: () => TetTrackId;
  dispose: () => void;
}

// Vietnamese pentatonic scale (Ngũ cung) anchored in D major / B minor folk color:
// D, E, F#/G, A, B — specifically classic Northern folk Bắc / Xuân: D, E, G, A, B
const NOTE_FREQ: Record<string, number> = {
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
};

interface NoteEvent {
  step: number; // in 8th-note steps
  note: string;
  dur: number; // beats (in 8th steps)
  vel?: number;
  bend?: number; // subtle Vietnamese đàn tranh pitch scoop in semitones
}

// Track 1: Đêm Xuân Quê Hương — nostalgic, warm, lyrical night ballad (88 BPM, 64 8th-note steps = 8 bars)
const DEM_XUAN_BPM = 88;
const DEM_XUAN_LENGTH = 64;
const DEM_XUAN_FLUTE: NoteEvent[] = [
  { step: 0, note: 'A4', dur: 4, vel: 0.72, bend: -0.35 },
  { step: 4, note: 'B4', dur: 2, vel: 0.65 },
  { step: 6, note: 'D5', dur: 2, vel: 0.76 },
  { step: 8, note: 'E5', dur: 5, vel: 0.85, bend: -0.25 },
  { step: 14, note: 'D5', dur: 2, vel: 0.68 },
  { step: 16, note: 'B4', dur: 3, vel: 0.75 },
  { step: 19, note: 'A4', dur: 1, vel: 0.6 },
  { step: 20, note: 'G4', dur: 4, vel: 0.72, bend: 0.2 },
  { step: 24, note: 'A4', dur: 6, vel: 0.82, bend: -0.3 },
  { step: 32, note: 'D5', dur: 3, vel: 0.82, bend: -0.2 },
  { step: 35, note: 'E5', dur: 1, vel: 0.68 },
  { step: 36, note: 'G5', dur: 4, vel: 0.88, bend: -0.35 },
  { step: 40, note: 'E5', dur: 3, vel: 0.78 },
  { step: 43, note: 'D5', dur: 1, vel: 0.65 },
  { step: 44, note: 'B4', dur: 4, vel: 0.75 },
  { step: 48, note: 'A4', dur: 3, vel: 0.74 },
  { step: 51, note: 'G4', dur: 1, vel: 0.62 },
  { step: 52, note: 'E4', dur: 4, vel: 0.7, bend: 0.2 },
  { step: 56, note: 'D4', dur: 6, vel: 0.76, bend: -0.25 },
];
const DEM_XUAN_ZITHER: Array<[number, string, number]> = [
  [0, 'D4', 0.48], [2, 'A4', 0.36], [4, 'D5', 0.34], [6, 'A4', 0.3],
  [8, 'E4', 0.46], [10, 'B4', 0.36], [12, 'E5', 0.32], [14, 'B4', 0.3],
  [16, 'G3', 0.48], [18, 'D4', 0.38], [20, 'G4', 0.36], [22, 'B4', 0.3],
  [24, 'A3', 0.46], [26, 'E4', 0.36], [28, 'A4', 0.38], [30, 'D5', 0.3],
  [32, 'D4', 0.48], [34, 'A4', 0.38], [36, 'G4', 0.36], [38, 'B4', 0.34],
  [40, 'E4', 0.46], [42, 'B4', 0.36], [44, 'G4', 0.36], [46, 'D5', 0.32],
  [48, 'A3', 0.45], [50, 'E4', 0.36], [52, 'A4', 0.36], [54, 'E4', 0.3],
  [56, 'D3', 0.52], [58, 'A3', 0.4], [60, 'D4', 0.38], [62, 'A4', 0.3],
];
const DEM_XUAN_BASS: Array<[number, string]> = [
  [0, 'D3'], [8, 'E3'], [16, 'G2'], [24, 'A2'],
  [32, 'D3'], [40, 'E3'], [48, 'A2'], [56, 'D3'],
];

// Track 2: Rộn Ràng Chợ Tết — joyful, bouncy spring festival market tune (116 BPM, 64 8th-note steps)
const CHO_TET_BPM = 116;
const CHO_TET_LENGTH = 64;
const CHO_TET_FLUTE: NoteEvent[] = [
  { step: 0, note: 'D5', dur: 2, vel: 0.8 },
  { step: 2, note: 'E5', dur: 2, vel: 0.78 },
  { step: 4, note: 'G5', dur: 2, vel: 0.88 },
  { step: 6, note: 'E5', dur: 2, vel: 0.76 },
  { step: 8, note: 'D5', dur: 2, vel: 0.82 },
  { step: 10, note: 'B4', dur: 2, vel: 0.75 },
  { step: 12, note: 'A4', dur: 4, vel: 0.8, bend: -0.25 },
  { step: 16, note: 'G4', dur: 2, vel: 0.78 },
  { step: 18, note: 'A4', dur: 2, vel: 0.8 },
  { step: 20, note: 'B4', dur: 2, vel: 0.84 },
  { step: 22, note: 'D5', dur: 2, vel: 0.82 },
  { step: 24, note: 'E5', dur: 3, vel: 0.9 },
  { step: 27, note: 'D5', dur: 1, vel: 0.65 },
  { step: 28, note: 'B4', dur: 4, vel: 0.78 },
  { step: 32, note: 'G5', dur: 2, vel: 0.9, bend: -0.2 },
  { step: 34, note: 'A5', dur: 2, vel: 0.86 },
  { step: 36, note: 'G5', dur: 2, vel: 0.82 },
  { step: 38, note: 'E5', dur: 2, vel: 0.76 },
  { step: 40, note: 'D5', dur: 2, vel: 0.84 },
  { step: 42, note: 'E5', dur: 2, vel: 0.82 },
  { step: 44, note: 'G5', dur: 4, vel: 0.88, bend: -0.3 },
  { step: 48, note: 'E5', dur: 2, vel: 0.82 },
  { step: 50, note: 'D5', dur: 2, vel: 0.78 },
  { step: 52, note: 'B4', dur: 2, vel: 0.76 },
  { step: 54, note: 'A4', dur: 2, vel: 0.74 },
  { step: 56, note: 'G4', dur: 3, vel: 0.82 },
  { step: 59, note: 'A4', dur: 1, vel: 0.68 },
  { step: 60, note: 'D5', dur: 4, vel: 0.86, bend: -0.25 },
];
const CHO_TET_ZITHER: Array<[number, string, number]> = [
  [0, 'D4', 0.48], [1, 'A4', 0.25], [2, 'G4', 0.38], [4, 'B4', 0.42], [6, 'D5', 0.34],
  [8, 'D4', 0.46], [10, 'A4', 0.38], [12, 'E4', 0.42], [14, 'A4', 0.32],
  [16, 'G3', 0.48], [18, 'D4', 0.38], [20, 'G4', 0.42], [22, 'B4', 0.36],
  [24, 'A3', 0.46], [26, 'E4', 0.38], [28, 'B4', 0.4], [30, 'A4', 0.32],
  [32, 'G4', 0.48], [34, 'D5', 0.4], [36, 'E5', 0.42], [38, 'B4', 0.34],
  [40, 'D4', 0.46], [42, 'A4', 0.38], [44, 'G4', 0.44], [46, 'D5', 0.34],
  [48, 'E4', 0.46], [50, 'B4', 0.38], [52, 'A4', 0.38], [54, 'E4', 0.34],
  [56, 'G3', 0.48], [58, 'A3', 0.42], [60, 'D4', 0.5], [62, 'A4', 0.34],
];
const CHO_TET_BASS: Array<[number, string]> = [
  [0, 'D3'], [4, 'G2'], [8, 'D3'], [12, 'A2'],
  [16, 'G2'], [20, 'B2'], [24, 'A2'], [28, 'E3'],
  [32, 'G2'], [36, 'E3'], [40, 'D3'], [44, 'G2'],
  [48, 'E3'], [52, 'A2'], [56, 'G2'], [60, 'D3'],
];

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
  let masterGain: GainNode | null = null;
  let dryGain: GainNode | null = null;
  let wetGain: GainNode | null = null;
  let timerId: number | null = null;
  let playing = false;
  let track: TetTrackId = 'dem-xuan';
  let volume = 0.55;
  let currentStep = 0;
  let nextStepTime = 0;
  let noiseBuf: AudioBuffer | null = null;

  const ensureContext = () => {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);

    dryGain = ctx.createGain();
    dryGain.gain.value = 0.78;
    dryGain.connect(masterGain);

    const convolver = ctx.createConvolver();
    convolver.buffer = createWarmReverbBuffer(ctx, 2.3);
    wetGain = ctx.createGain();
    wetGain.gain.value = 0.36;
    convolver.connect(wetGain);
    wetGain.connect(masterGain);

    // Connect dry bus into reverb send gently
    const send = ctx.createGain();
    send.gain.value = 0.45;
    dryGain.connect(send);
    send.connect(convolver);

    // Reusable short noise buffer for bamboo flute breath & phách/trống transients
    const nLen = Math.floor(ctx.sampleRate * 0.5);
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
    filter.frequency.setValueAtTime(freq * 6.5, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.6), time + 1.15);

    const peak = 0.24 * vel;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(peak * 0.25, time + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.75);

    const g2 = ctx.createGain();
    g2.gain.value = 0.28;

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

    // Gentle singing vibrato arriving slightly after attack
    lfo.frequency.value = 5.4;
    lfoGain.gain.setValueAtTime(0.0, time);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.011, time + Math.min(0.28, durSec * 0.5));
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.value = 2600;

    const peak = 0.2 * vel;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.085);
    gain.gain.setValueAtTime(peak * 0.88, time + Math.max(0.12, durSec - 0.14));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durSec + 0.22);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.18;

    osc.connect(filter);
    oscSub.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(dryGain);

    // Subtle airy bamboo flute breath noise at onset
    if (noiseBuf) {
      const breath = ctx.createBufferSource();
      breath.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(3400, freq * 1.9);
      bp.Q.value = 3.2;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, time);
      bg.gain.linearRampToValueAtTime(0.032 * vel, time + 0.05);
      bg.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(0.32, durSec));
      breath.connect(bp);
      bp.connect(bg);
      bg.connect(dryGain);
      breath.start(time);
      breath.stop(time + Math.min(0.35, durSec));
    }

    lfo.start(time);
    osc.start(time);
    oscSub.start(time);
    const stopT = time + durSec + 0.26;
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
    gain.gain.linearRampToValueAtTime(peak, time + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 2.2);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dryGain);
    osc.start(time);
    osc.stop(time + 2.3);
  };

  /** Traditional festival drum (Trống xuân) */
  const playDrum = (time: number, vel = 0.45) => {
    if (!ctx || !dryGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, time);
    osc.frequency.exponentialRampToValueAtTime(52, time + 0.22);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.24 * vel, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);
    osc.connect(gain);
    gain.connect(dryGain);
    osc.start(time);
    osc.stop(time + 0.36);
  };

  /** Wooden clapper (Phách / Song Loan) crisp accent */
  const playWoodblock = (time: number, vel = 0.35, pitch = 1120) => {
    if (!ctx || !dryGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, time);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, time + 0.045);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.11 * vel, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);
    osc.connect(gain);
    gain.connect(dryGain);
    osc.start(time);
    osc.stop(time + 0.08);
  };

  const scheduleStep = (step: number, time: number) => {
    const isChoTet = track === 'cho-tet';
    const bpm = isChoTet ? CHO_TET_BPM : DEM_XUAN_BPM;
    const stepDur = 60 / bpm / 2; // 8th note duration in seconds

    const fluteSeq = isChoTet ? CHO_TET_FLUTE : DEM_XUAN_FLUTE;
    const zitherSeq = isChoTet ? CHO_TET_ZITHER : DEM_XUAN_ZITHER;
    const bassSeq = isChoTet ? CHO_TET_BASS : DEM_XUAN_BASS;

    for (const ev of fluteSeq) {
      if (ev.step === step) {
        const f = NOTE_FREQ[ev.note];
        if (f) playFlute(time, f, ev.dur * stepDur, ev.vel ?? 0.78, ev.bend ?? 0);
      }
    }
    for (const [s, note, vel] of zitherSeq) {
      if (s === step) {
        const f = NOTE_FREQ[note];
        if (f) playZither(time, f, vel);
      }
    }
    for (const [s, note] of bassSeq) {
      if (s === step) {
        const f = NOTE_FREQ[note];
        if (f) playBass(time, f, isChoTet ? 0.55 : 0.45);
      }
    }

    // Subtle festive percussion
    if (isChoTet) {
      if (step % 8 === 0) playDrum(time, 0.58);
      if (step % 8 === 4) playDrum(time, 0.34);
      if (step % 4 === 2) playWoodblock(time, 0.42, 1180);
      if (step % 8 === 7) playWoodblock(time, 0.25, 1460);
    } else {
      if (step % 16 === 0) playDrum(time, 0.32);
      if (step % 8 === 4) playWoodblock(time, 0.16, 980);
    }
  };

  const scheduler = () => {
    if (!playing || !ctx) return;
    const isChoTet = track === 'cho-tet';
    const bpm = isChoTet ? CHO_TET_BPM : DEM_XUAN_BPM;
    const len = isChoTet ? CHO_TET_LENGTH : DEM_XUAN_LENGTH;
    const stepDur = 60 / bpm / 2;
    const lookAhead = 0.14;

    while (nextStepTime < ctx.currentTime + lookAhead) {
      scheduleStep(currentStep, nextStepTime);
      nextStepTime += stepDur;
      currentStep = (currentStep + 1) % len;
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
      if (masterGain) {
        masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), audioCtx.currentTime);
        masterGain.gain.linearRampToValueAtTime(volume, audioCtx.currentTime + 0.65);
      }
      if (timerId !== null) window.clearInterval(timerId);
      timerId = window.setInterval(scheduler, 35);
    }
  };

  const stop = () => {
    playing = false;
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    if (ctx && masterGain) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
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
    if (ctx && masterGain && playing) {
      masterGain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.15);
    }
  };

  const dispose = () => {
    stop();
    if (ctx) {
      void ctx.close();
      ctx = null;
      masterGain = null;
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
    isPlaying: () => playing,
    getTrack: () => track,
    dispose,
  };
}
