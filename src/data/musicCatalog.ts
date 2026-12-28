import type { MusicTrack } from '../types/hub';

/**
 * Curated catalog of original, royalty-free instrumental/ambient tracks
 * synthesized locally via the Web Audio API — no copyrighted recordings
 * or external downloads required.
 */
export const MUSIC_CATALOG: MusicTrack[] = [
  {
    id: 'track-midnight-glass',
    title: 'Midnight Glass',
    artist: 'Quiet Harbor',
    album: 'Blue Hour Studies',
    durationSec: 36,
    bpm: 78,
    mood: 'Chill',
    palette: 'from-sky-500/80 via-cyan-600/70 to-slate-900',
    accentHex: '#63d2f8',
    chordFreqs: [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [164.81, 196.0, 246.94, 329.63], // Em7
    ],
    waveform: 'sine',
  },
  {
    id: 'track-north-window',
    title: 'North Window Rain',
    artist: 'Maya & Co.',
    album: 'Studio Tape 04',
    durationSec: 42,
    bpm: 84,
    mood: 'Lo-fi',
    palette: 'from-indigo-500/80 via-blue-700/75 to-slate-950',
    accentHex: '#8bb8e8',
    chordFreqs: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [196.0, 246.94, 293.66, 349.23], // G7
    ],
    waveform: 'triangle',
  },
  {
    id: 'track-courtyard-drift',
    title: 'Courtyard Drift',
    artist: 'Solis Ensemble',
    album: 'Open Air Sketches',
    durationSec: 30,
    bpm: 92,
    mood: 'Focus',
    palette: 'from-teal-500/75 via-sky-700/70 to-slate-900',
    accentHex: '#5eead4',
    chordFreqs: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
    ],
    waveform: 'sine',
  },
  {
    id: 'track-late-espresso',
    title: 'Late Espresso',
    artist: 'Devon Loops',
    album: '3F Library Sessions',
    durationSec: 45,
    bpm: 96,
    mood: 'Groove',
    palette: 'from-violet-500/75 via-indigo-700/75 to-slate-950',
    accentHex: '#a78bfa',
    chordFreqs: [
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [220.0, 277.18, 329.63, 392.0], // A7
    ],
    waveform: 'triangle',
  },
  {
    id: 'track-after-finals',
    title: 'After Finals',
    artist: 'Kaito Mori',
    album: 'Sunset Walk',
    durationSec: 38,
    bpm: 108,
    mood: 'Upbeat',
    palette: 'from-cyan-400/75 via-blue-600/75 to-slate-900',
    accentHex: '#38bdf8',
    chordFreqs: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [164.81, 196.0, 246.94, 329.63], // Em7
      [220.0, 261.63, 329.63, 392.0], // Am7
    ],
    waveform: 'sine',
  },
  {
    id: 'track-frost-bloom',
    title: 'Frost Bloom',
    artist: 'Lina & The Tides',
    album: 'Winter Glass EP',
    durationSec: 34,
    bpm: 72,
    mood: 'Ambient',
    palette: 'from-sky-300/70 via-cyan-700/75 to-slate-950',
    accentHex: '#a5d8ff',
    chordFreqs: [
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [293.66, 369.99, 440.0, 554.37], // Dmaj7
      [220.0, 277.18, 329.63, 415.3], // Amaj7
    ],
    waveform: 'sine',
  },
  {
    id: 'track-rooftop-glow',
    title: 'Rooftop Glow',
    artist: 'Atlas Transit',
    album: 'Night Bus Home',
    durationSec: 40,
    bpm: 102,
    mood: 'Indie',
    palette: 'from-rose-500/65 via-indigo-700/75 to-slate-950',
    accentHex: '#93c5fd',
    chordFreqs: [
      [261.63, 329.63, 392.0, 440.0], // C6
      [196.0, 246.94, 293.66, 392.0], // G6
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj
    ],
    waveform: 'triangle',
  },
  {
    id: 'track-silk-horizon',
    title: 'Silk Horizon',
    artist: 'Sora Takahashi',
    album: 'Waterline',
    durationSec: 32,
    bpm: 80,
    mood: 'Chill',
    palette: 'from-blue-400/75 via-sky-800/80 to-slate-950',
    accentHex: '#7dd3fc',
    chordFreqs: [
      [207.65, 246.94, 311.13, 392.0], // Abmaj7? -> Ebmaj-ish warm pad
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [174.61, 207.65, 261.63, 311.13], // Fm7
      [233.08, 293.66, 349.23, 415.3], // Bb7
    ],
    waveform: 'sine',
  },
];

export function getMusicTrackById(trackId?: string): MusicTrack | undefined {
  if (!trackId) return undefined;
  return MUSIC_CATALOG.find((t) => t.id === trackId);
}

export function searchMusicCatalog(query: string): MusicTrack[] {
  const q = query.trim().toLowerCase();
  if (!q) return MUSIC_CATALOG;
  return MUSIC_CATALOG.filter(
    (track) =>
      track.title.toLowerCase().includes(q) ||
      track.artist.toLowerCase().includes(q) ||
      track.album.toLowerCase().includes(q) ||
      track.mood.toLowerCase().includes(q),
  );
}
