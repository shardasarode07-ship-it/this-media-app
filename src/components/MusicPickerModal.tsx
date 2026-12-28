import React, { useEffect, useMemo, useState } from 'react';
import { Check, Music, Pause, Play, Search, X } from 'lucide-react';
import type { MusicTrack, NoteMusicAttachment } from '../types/hub';
import { searchMusicCatalog } from '../data/musicCatalog';
import { NOTE_CLIP_DURATION_SEC, clampMusicClipStart } from '../utils/hubLogic';
import { playMusicPreview, stopMusicPreview } from '../utils/musicPreview';

interface MusicPickerModalProps {
  initialSelection?: NoteMusicAttachment;
  onClose: () => void;
  onSelectTrack: (attachment: NoteMusicAttachment) => void;
  onRemoveTrack?: () => void;
}

function formatSeconds(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const MusicPickerModal: React.FC<MusicPickerModalProps> = ({
  initialSelection,
  onClose,
  onSelectTrack,
  onRemoveTrack,
}) => {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelection?.trackId ?? null);
  const [clipStartSec, setClipStartSec] = useState<number>(initialSelection?.clipStartSec ?? 0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progressSec, setProgressSec] = useState<number>(0);

  const tracks = useMemo(() => searchMusicCatalog(search), [search]);
  const selectedTrack = useMemo(
    () => tracks.find((t) => t.id === selectedId) ?? searchMusicCatalog('').find((t) => t.id === selectedId) ?? null,
    [tracks, selectedId],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        stopMusicPreview();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopMusicPreview();
    };
  }, [onClose]);

  const handleTogglePreview = (track: MusicTrack, startOverride?: number) => {
    if (playingId === track.id) {
      stopMusicPreview();
      setPlayingId(null);
      setProgressSec(0);
      return;
    }
    const startAt =
      startOverride !== undefined
        ? startOverride
        : track.id === selectedId
          ? clipStartSec
          : 0;
    const clampedStart = clampMusicClipStart(startAt, track.durationSec, NOTE_CLIP_DURATION_SEC);
    setPlayingId(track.id);
    setProgressSec(0);
    playMusicPreview(track, {
      startSec: clampedStart,
      durationSec: NOTE_CLIP_DURATION_SEC,
      onProgress: (elapsed) => setProgressSec(elapsed),
      onStop: () => {
        setPlayingId((curr) => (curr === track.id ? null : curr));
        setProgressSec(0);
      },
    });
  };

  const handlePickRow = (track: MusicTrack) => {
    if (selectedId !== track.id) {
      setSelectedId(track.id);
      setClipStartSec(0);
    }
  };

  const handleAttach = () => {
    if (!selectedTrack) return;
    const safeStart = clampMusicClipStart(clipStartSec, selectedTrack.durationSec, NOTE_CLIP_DURATION_SEC);
    stopMusicPreview();
    onSelectTrack({
      trackId: selectedTrack.id,
      title: selectedTrack.title,
      artist: selectedTrack.artist,
      clipStartSec: safeStart,
      clipDurationSec: NOTE_CLIP_DURATION_SEC,
    });
  };

  const maxStart = selectedTrack
    ? Math.max(0, selectedTrack.durationSec - NOTE_CLIP_DURATION_SEC)
    : 0;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#02060f]/75 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Choose music for note"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopMusicPreview();
          onClose();
        }
      }}
    >
      <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-md max-h-[88dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] overflow-hidden">
        {/* Header */}
        <div className="px-5 pt-5 pb-3 border-b border-white/[0.08] space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-9 w-9 rounded-full bg-[var(--hub-accent)]/12 border border-[var(--hub-accent)]/30 flex items-center justify-center text-[var(--hub-accent)]">
                <Music className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-[var(--font-display)] text-base font-semibold text-white leading-tight">
                  Add music
                </h2>
                <p className="text-[11px] text-[var(--hub-muted)]">
                  Royalty-free preview catalog · Original ambient clips
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                stopMusicPreview();
                onClose();
              }}
              aria-label="Close music picker"
              className="h-9 w-9 rounded-full ice-orb-btn flex items-center justify-center text-slate-300 hover:text-white shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="relative">
            <Search className="h-4 w-4 text-[var(--hub-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search songs, artists, or moods..."
              aria-label="Search music tracks"
              className="w-full glass-input rounded-full pl-10 pr-4 py-2 text-sm text-white placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Track List */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {tracks.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--hub-muted)]">
              No tracks matched &ldquo;{search}&rdquo;.
            </div>
          ) : (
            tracks.map((track) => {
              const isSelected = track.id === selectedId;
              const isPlaying = track.id === playingId;
              return (
                <div
                  key={track.id}
                  className={`flex items-center gap-3 p-2.5 rounded-2xl transition border ${
                    isSelected
                      ? 'bg-[var(--hub-accent)]/[0.11] border-[var(--hub-accent)]/35'
                      : 'border-transparent hover:bg-white/[0.05]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handlePickRow(track)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left"
                  >
                    {/* Original abstract album artwork tile */}
                    <div
                      className={`relative h-11 w-11 rounded-xl bg-gradient-to-br ${track.palette} border border-white/20 shrink-0 flex items-center justify-center overflow-hidden shadow-inner`}
                    >
                      <span className="h-4 w-4 rounded-full bg-[#080b12]/72 border border-white/30" />
                      {isPlaying && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                          <span className="flex items-end gap-[2px] h-3.5">
                            <span className="w-[2.5px] h-2 bg-white rounded-full animate-pulse" />
                            <span className="w-[2.5px] h-3.5 bg-[var(--hub-accent)] rounded-full animate-pulse" />
                            <span className="w-[2.5px] h-1.5 bg-white rounded-full animate-pulse" />
                          </span>
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{track.title}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-[var(--hub-accent)] shrink-0" />}
                      </p>
                      <p className="text-xs text-[var(--hub-muted)] truncate">
                        {track.artist} · {track.mood} · {formatSeconds(track.durationSec)}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handlePickRow(track);
                      handleTogglePreview(track);
                    }}
                    aria-label={isPlaying ? `Pause ${track.title}` : `Preview ${track.title}`}
                    className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 transition border ${
                      isPlaying
                        ? 'bg-[var(--hub-accent)]/20 border-[var(--hub-accent)]/50 text-[var(--hub-accent)]'
                        : 'glass-control text-slate-200 hover:text-white'
                    }`}
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Clip Selector & Actions */}
        <div className="p-4 border-t border-white/[0.08] bg-[#111016]/88 space-y-3 shrink-0">
          {selectedTrack && (
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-white truncate">
                  Clip: {selectedTrack.title}
                </span>
                <span className="font-mono text-[11px] text-[var(--hub-accent)] tabular-nums shrink-0">
                  {formatSeconds(clipStartSec)} – {formatSeconds(clipStartSec + NOTE_CLIP_DURATION_SEC)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0, maxStart)}
                step={1}
                value={clampMusicClipStart(clipStartSec, selectedTrack.durationSec, NOTE_CLIP_DURATION_SEC)}
                aria-label="Select 15-second clip start time"
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setClipStartSec(next);
                }}
                onPointerUp={() => {
                  if (playingId === selectedTrack.id) {
                    handleTogglePreview(selectedTrack, clipStartSec);
                  }
                }}
                className="w-full accent-[var(--hub-accent)] cursor-pointer"
              />
              {playingId === selectedTrack.id && (
                <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[var(--hub-accent)] transition-all duration-150"
                    style={{ width: `${Math.min(100, (progressSec / NOTE_CLIP_DURATION_SEC) * 100)}%` }}
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div>
              {initialSelection && onRemoveTrack && (
                <button
                  type="button"
                  onClick={() => {
                    stopMusicPreview();
                    onRemoveTrack();
                  }}
                  className="rounded-full px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/15 transition"
                >
                  Remove song
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  stopMusicPreview();
                  onClose();
                }}
                className="glass-control px-4 py-2 text-xs font-medium text-[#D8D4DF] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedTrack}
                onClick={handleAttach}
                className="hub-primary-btn px-5 py-2 text-xs disabled:opacity-40 whitespace-nowrap"
              >
                Attach clip
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
