import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { StoryItem } from '../types/hub';
import { formatRelativeTime } from '../utils/hubLogic';
import { Avatar } from './GlassUI';

interface StoryViewerProps {
  stories: StoryItem[];
  initialIndex: number;
  onClose: () => void;
  onMarkViewed: (storyId: string) => void;
}

export const StoryViewer: React.FC<StoryViewerProps> = ({
  stories,
  initialIndex,
  onClose,
  onMarkViewed,
}) => {
  const [index, setIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const current = stories[index];

  useEffect(() => {
    if (!current) return;
    onMarkViewed(current.id);
    setProgress(0);

    const startedAt = Date.now();
    const duration = 6000;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setProgress(pct);
      if (pct >= 100) {
        if (index < stories.length - 1) {
          setIndex((i) => i + 1);
        } else {
          onClose();
        }
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [index, current?.id, stories.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && index < stories.length - 1) setIndex(index + 1);
      if (e.key === 'ArrowLeft' && index > 0) setIndex(index - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [index, stories.length, onClose]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Story by ${current.authorName}`}
    >
      <div className="relative w-full h-full sm:h-[82vh] sm:max-w-[420px] sm:rounded-3xl overflow-hidden bg-slate-900 shadow-2xl flex flex-col">
        {/* Background media */}
        {current.mediaType === 'video' && current.mediaUrl ? (
          <video
            src={current.mediaUrl}
            autoPlay
            playsInline
            muted
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : current.mediaUrl ? (
          <img
            src={current.mediaUrl}
            alt={current.caption || current.authorName}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className={`absolute inset-0 bg-gradient-to-br ${current.backdropTone}`} />
        )}

        {/* Scrim */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/75 pointer-events-none" />

        {/* Progress bars + Header */}
        <div className="relative z-10 p-4 space-y-3">
          <div className="flex gap-1.5">
            {stories.map((story, i) => (
              <div key={story.id} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
                <div
                  className="h-full bg-white transition-all duration-100"
                  style={{
                    width: i < index ? '100%' : i === index ? `${progress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Avatar
                initials={current.authorInitials}
                tone={current.authorTone}
                alt={current.authorName}
                size="sm"
              />
              <div className="text-white">
                <p className="text-sm font-semibold leading-tight">{current.authorName}</p>
                <p className="text-xs text-white/80 tabular-nums">
                  @{current.authorUsername} · {formatRelativeTime(current.createdAtMs)} · expires in 24h
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close story viewer"
              className="min-h-[40px] min-w-[40px] rounded-full bg-white/15 backdrop-blur-md text-white flex items-center justify-center hover:bg-white/25 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation controls */}
        <div className="relative z-10 flex-1 flex items-center justify-between px-2">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            aria-label="Previous story"
            className="min-h-[44px] min-w-[44px] rounded-full bg-black/25 text-white flex items-center justify-center disabled:opacity-0 hover:bg-black/45 transition"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (index < stories.length - 1) setIndex(index + 1);
              else onClose();
            }}
            aria-label="Next story"
            className="min-h-[44px] min-w-[44px] rounded-full bg-black/25 text-white flex items-center justify-center hover:bg-black/45 transition"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Caption footer */}
        <div className="relative z-10 p-5 text-white">
          <p className="text-[15px] leading-relaxed">{current.caption}</p>
          {current.isLocalPreviewOnly && (
            <p className="mt-2 text-xs text-amber-200">
              Temporary local preview — not saved to cloud storage.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
