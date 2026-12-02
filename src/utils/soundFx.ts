export type SoundEffectKind =
  | 'win'
  | 'deposit'
  | 'spin'
  | 'deal'
  | 'diamond'
  | 'boom'
  | 'cashout';

let audioCtx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || muted) return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  return muted;
}

export function setSoundMuted(next: boolean): void {
  muted = next;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + startOffset;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playSoundFx(kind: SoundEffectKind): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    switch (kind) {
      case 'win':
        playTone(ctx, 523.25, 0, 0.14, 'triangle', 0.09);
        playTone(ctx, 659.25, 0.09, 0.14, 'triangle', 0.09);
        playTone(ctx, 783.99, 0.18, 0.24, 'triangle', 0.1);
        break;
      case 'deposit':
        playTone(ctx, 587.33, 0, 0.12, 'sine', 0.08);
        playTone(ctx, 880, 0.1, 0.22, 'sine', 0.09);
        break;
      case 'cashout':
        playTone(ctx, 493.88, 0, 0.1, 'triangle', 0.08);
        playTone(ctx, 739.99, 0.08, 0.18, 'triangle', 0.09);
        break;
      case 'diamond':
        playTone(ctx, 740, 0, 0.11, 'sine', 0.07);
        playTone(ctx, 987.77, 0.06, 0.14, 'sine', 0.07);
        break;
      case 'boom':
        playTone(ctx, 140, 0, 0.25, 'sawtooth', 0.09);
        playTone(ctx, 85, 0.05, 0.3, 'sawtooth', 0.08);
        break;
      case 'spin':
        playTone(ctx, 320, 0, 0.06, 'square', 0.04);
        break;
      case 'deal':
        playTone(ctx, 440, 0, 0.05, 'triangle', 0.05);
        break;
    }
  } catch {
    // Ignore audio context restrictions
  }
}
