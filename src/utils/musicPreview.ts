import type { MusicTrack } from '../types/hub';

interface ActivePreview {
  trackId: string;
  stopTimer: number;
  intervalId: number;
  gain: GainNode;
  ctx: AudioContext;
  onStop?: () => void;
}

let activePreview: ActivePreview | null = null;

function createAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    return new AudioCtx();
  } catch {
    return null;
  }
}

export function stopMusicPreview(): void {
  if (!activePreview) return;
  const current = activePreview;
  activePreview = null;
  window.clearTimeout(current.stopTimer);
  window.clearInterval(current.intervalId);
  try {
    const now = current.ctx.currentTime;
    current.gain.gain.cancelScheduledValues(now);
    current.gain.gain.setTargetAtTime(0.0001, now, 0.08);
    window.setTimeout(() => {
      void current.ctx.close().catch(() => {});
    }, 260);
  } catch {
    // Ignore audio context close errors
  }
  current.onStop?.();
}

/**
 * Plays a gentle synthesized instrumental preview clip for an original
 * royalty-free catalog track starting from the requested clip offset.
 */
export function playMusicPreview(
  track: MusicTrack,
  options: {
    startSec?: number;
    durationSec?: number;
    onProgress?: (elapsedSec: number) => void;
    onStop?: () => void;
  } = {},
): boolean {
  stopMusicPreview();
  const ctx = createAudioContext();
  if (!ctx) {
    options.onStop?.();
    return false;
  }

  const startSec = Math.max(0, options.startSec ?? 0);
  const durationSec = Math.max(3, Math.min(15, options.durationSec ?? 15));
  const beatDuration = 60 / Math.max(60, track.bpm);
  const chordDuration = beatDuration * 2;
  const chordOffset = Math.floor(startSec / Math.max(1, chordDuration)) % track.chordFreqs.length;

  const master = ctx.createGain();
  master.gain.value = 0.001;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1150;
  filter.Q.value = 0.8;

  filter.connect(master);
  master.connect(ctx.destination);

  const startTime = ctx.currentTime + 0.03;
  master.gain.linearRampToValueAtTime(0.11, startTime + 0.35);
  master.gain.setValueAtTime(0.11, startTime + durationSec - 0.55);
  master.gain.linearRampToValueAtTime(0.0001, startTime + durationSec);

  const scheduleChord = (stepIndex: number) => {
    const chordStart = startTime + stepIndex * chordDuration;
    if (chordStart >= startTime + durationSec - 0.1) return;
    const freqs = track.chordFreqs[(chordOffset + stepIndex) % track.chordFreqs.length];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : track.waveform;
      osc.frequency.value = freq * (idx === 0 ? 0.5 : 1);

      const noteAt = chordStart + idx * 0.04;
      noteGain.gain.setValueAtTime(0.0001, noteAt);
      noteGain.gain.linearRampToValueAtTime(idx === 0 ? 0.24 : 0.12, noteAt + 0.09);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, Math.min(startTime + durationSec, noteAt + chordDuration + 0.35));

      osc.connect(noteGain);
      noteGain.connect(filter);
      osc.start(noteAt);
      osc.stop(Math.min(startTime + durationSec + 0.1, noteAt + chordDuration + 0.4));
    });
  };

  const totalSteps = Math.ceil(durationSec / chordDuration);
  for (let i = 0; i < totalSteps; i += 1) {
    scheduleChord(i);
  }

  void ctx.resume().catch(() => {});

  const startedAtMs = Date.now();
  const intervalId = window.setInterval(() => {
    const elapsed = (Date.now() - startedAtMs) / 1000;
    if (elapsed >= durationSec) {
      options.onProgress?.(durationSec);
      stopMusicPreview();
      return;
    }
    options.onProgress?.(elapsed);
  }, 150);

  const stopTimer = window.setTimeout(() => {
    stopMusicPreview();
  }, durationSec * 1000 + 80);

  activePreview = {
    trackId: track.id,
    stopTimer,
    intervalId,
    gain: master,
    ctx,
    onStop: options.onStop,
  };
  return true;
}

export function getActivePreviewTrackId(): string | null {
  return activePreview?.trackId ?? null;
}
