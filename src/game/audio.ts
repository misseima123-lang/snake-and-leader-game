export type SoundEffect =
  | 'save'
  | 'roll'
  | 'step'
  | 'blocked'
  | 'ladder'
  | 'snake'
  | 'wrong'
  | 'correct'
  | 'trophy'
  | 'victory';

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  volume = 0.14,
  endFreq?: number,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime + startOffset;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSound(effect: SoundEffect, soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;

  switch (effect) {
    case 'save':
      playTone(ctx, 523.25, 0, 0.1, 'triangle', 0.13);
      playTone(ctx, 659.25, 0.08, 0.14, 'triangle', 0.14);
      break;
    case 'roll':
      for (let i = 0; i < 6; i++) {
        playTone(ctx, 220 + (i % 3) * 110 + i * 28, i * 0.085, 0.06, 'square', 0.06, 160);
      }
      break;
    case 'step':
      playTone(ctx, 420, 0, 0.09, 'sine', 0.12, 620);
      break;
    case 'blocked':
      playTone(ctx, 240, 0, 0.14, 'sawtooth', 0.09, 175);
      playTone(ctx, 185, 0.12, 0.16, 'sawtooth', 0.08, 130);
      break;
    case 'ladder':
      [392, 493.88, 587.33, 659.25, 783.99, 987.77].forEach((f, idx) => {
        playTone(ctx, f, idx * 0.065, 0.14, 'triangle', 0.13);
      });
      break;
    case 'snake':
      [620, 520, 415, 320, 235, 170].forEach((f, idx) => {
        playTone(ctx, f, idx * 0.07, 0.13, 'sawtooth', 0.085, f * 0.85);
      });
      break;
    case 'wrong':
      playTone(ctx, 260, 0, 0.15, 'square', 0.07, 210);
      playTone(ctx, 196, 0.14, 0.22, 'square', 0.07, 150);
      break;
    case 'correct':
      playTone(ctx, 523.25, 0, 0.12, 'triangle', 0.14);
      playTone(ctx, 659.25, 0.09, 0.12, 'triangle', 0.14);
      playTone(ctx, 783.99, 0.18, 0.22, 'triangle', 0.15);
      break;
    case 'trophy':
      [587.33, 783.99, 987.77, 1174.66].forEach((f, idx) => {
        playTone(ctx, f, idx * 0.08, 0.22, 'sine', 0.14);
      });
      break;
    case 'victory': {
      const melody: [number, number, number][] = [
        [523.25, 0, 0.14],
        [659.25, 0.13, 0.14],
        [783.99, 0.26, 0.14],
        [1046.5, 0.4, 0.28],
        [783.99, 0.65, 0.12],
        [1046.5, 0.78, 0.5],
      ];
      melody.forEach(([f, t, d]) => {
        playTone(ctx, f, t, d, 'triangle', 0.16);
        playTone(ctx, f * 0.5, t, d, 'sine', 0.08);
      });
      break;
    }
  }
}
