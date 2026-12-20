import React, { useEffect, useRef, useState } from 'react';
import {
  Heart,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Send,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ReelItem } from '../types/hub';
import { FIELD_LIMITS, formatCompactCount, formatRelativeTime, sanitizeText } from '../utils/hubLogic';
import { Avatar } from './GlassUI';

interface ReelsViewProps {
  reels: ReelItem[];
  initialReelId?: string | null;
  onToggleLike: (reelId: string) => void;
  onAddComment: (reelId: string, text: string) => void;
  onShare: (reel: ReelItem) => void;
  onOpenAuthor: (userId: string) => void;
  onOpenUpload: () => void;
}

export const ReelsView: React.FC<ReelsViewProps> = ({
  reels,
  initialReelId,
  onToggleLike,
  onAddComment,
  onShare,
  onOpenAuthor,
  onOpenUpload,
}) => {
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [muted, setMuted] = useState(true);
  const [activeCommentReelId, setActiveCommentReelId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (!initialReelId) return;
    const el = sectionRefs.current[initialReelId];
    if (el) {
      el.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  }, [initialReelId]);

  const activeReel = reels.find((r) => r.id === activeCommentReelId) || null;

  const togglePlay = (reel: ReelItem) => {
    const nextPaused = !pausedMap[reel.id];
    setPausedMap((prev) => ({ ...prev, [reel.id]: nextPaused }));
    const videoEl = videoRefs.current[reel.id];
    if (videoEl) {
      if (nextPaused) videoEl.pause();
      else videoEl.play().catch(() => {});
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReel) return;
    const cleaned = sanitizeText(commentDraft, FIELD_LIMITS.commentMax);
    if (!cleaned) return;
    onAddComment(activeReel.id, cleaned);
    setCommentDraft('');
  };

  return (
    <div className="relative h-[calc(100dvh-7.5rem)] lg:h-[calc(100dvh-3.5rem)] w-full max-w-[460px] mx-auto hub-view-enter">
      {/* Minimal floating top controls */}
      <div className="absolute top-3.5 left-4 right-3.5 z-20 flex items-center justify-between">
        <span className="font-[var(--font-display)] text-base font-bold tracking-tight text-white drop-shadow">
          Reels
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute reels' : 'Mute reels'}
            className="h-9 w-9 rounded-full ice-orb-btn text-white flex items-center justify-center"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[var(--hub-accent)]" />}
          </button>
          <button
            type="button"
            onClick={onOpenUpload}
            className="h-9 px-3.5 rounded-full ice-orb-btn text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
            Upload
          </button>
        </div>
      </div>

      {/* Snap-scrolling vertical cinema reel feed */}
      <div className="h-full overflow-y-auto snap-y snap-mandatory no-scrollbar rounded-[32px] border border-white/15 shadow-[0_24px_60px_rgba(2,5,14,0.65)]">
        {reels.map((reel) => {
          const isPaused = Boolean(pausedMap[reel.id]);
          return (
            <section
              key={reel.id}
              ref={(el) => {
                sectionRefs.current[reel.id] = el;
              }}
              aria-label={`Reel by ${reel.authorName}`}
              className="relative h-full w-full snap-start shrink-0 overflow-hidden bg-slate-950 select-none"
            >
              {reel.isVideoFile && reel.mediaUrl ? (
                <video
                  ref={(el) => {
                    videoRefs.current[reel.id] = el;
                  }}
                  src={reel.mediaUrl}
                  autoPlay
                  loop
                  muted={muted}
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : reel.mediaUrl ? (
                <img
                  src={reel.mediaUrl}
                  alt={reel.caption}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover transition-transform duration-[4500ms] ease-out ${
                    isPaused ? 'scale-100' : 'scale-105'
                  }`}
                />
              ) : (
                <div className={`h-full w-full bg-gradient-to-br ${reel.backdropTone}`} />
              )}

              {/* Play/Pause tap target */}
              <button
                type="button"
                onClick={() => togglePlay(reel)}
                aria-label={`Toggle playback for ${reel.authorName}'s reel`}
                className="absolute inset-0 z-10 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60"
              >
                {isPaused && (
                  <span className="h-16 w-16 rounded-full bg-black/45 backdrop-blur-md border border-white/25 text-white flex items-center justify-center liquid-modal-in">
                    <Play className="h-7 w-7 fill-current ml-1" />
                  </span>
                )}
              </button>

              {/* Balanced readability scrim */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/82 via-transparent to-black/38" />

              {/* Right floating minimal action rail */}
              <div className="absolute right-3 bottom-20 z-20 flex flex-col items-center gap-3.5 text-white">
                <button
                  type="button"
                  onClick={() => onToggleLike(reel.id)}
                  aria-label={reel.likedByMe ? `Unlike reel by ${reel.authorName}` : `Like reel by ${reel.authorName}`}
                  aria-pressed={reel.likedByMe}
                  className="flex flex-col items-center gap-1 min-w-[44px]"
                >
                  <span className={`h-11 w-11 rounded-full ice-orb-btn flex items-center justify-center ${reel.likedByMe ? 'border-rose-300/50 bg-rose-500/20' : ''}`}>
                    <Heart className={`h-5 w-5 ${reel.likedByMe ? 'fill-rose-400 text-rose-400' : 'text-white'}`} />
                  </span>
                  <span className="text-xs font-medium tabular-nums">
                    {formatCompactCount(reel.likesCount)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveCommentReelId(reel.id)}
                  aria-label={`Comments on reel by ${reel.authorName}`}
                  className="flex flex-col items-center gap-1 min-w-[44px]"
                >
                  <span className="h-11 w-11 rounded-full ice-orb-btn flex items-center justify-center">
                    <MessageCircle className="h-5 w-5 text-white" />
                  </span>
                  <span className="text-xs font-medium tabular-nums">
                    {reel.comments.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onShare(reel)}
                  aria-label={`Share reel by ${reel.authorName}`}
                  className="flex flex-col items-center gap-1 min-w-[44px]"
                >
                  <span className="h-11 w-11 rounded-full ice-orb-btn flex items-center justify-center">
                    <Share2 className="h-5 w-5 text-white" />
                  </span>
                  <span className="text-xs font-medium">Share</span>
                </button>

                <button
                  type="button"
                  onClick={() => togglePlay(reel)}
                  aria-label={isPaused ? 'Resume reel' : 'Pause reel'}
                  className="h-10 w-10 rounded-full ice-orb-btn flex items-center justify-center"
                >
                  {isPaused ? <Play className="h-4 w-4 text-[var(--hub-accent)]" /> : <Pause className="h-4 w-4" />}
                </button>
              </div>

              {/* Creator info & caption */}
              <div className="absolute left-4 right-20 bottom-5 z-20 text-white space-y-2.5">
                <button
                  type="button"
                  onClick={() => onOpenAuthor(reel.authorId)}
                  className="flex items-center gap-2.5 text-left"
                >
                  <Avatar
                    initials={reel.authorInitials}
                    tone={reel.authorTone}
                    alt={reel.authorName}
                    size="sm"
                    ring="active"
                  />
                  <div>
                    <p className="text-sm font-semibold leading-tight">{reel.authorName}</p>
                    <p className="text-xs text-white/75">@{reel.authorUsername}</p>
                  </div>
                </button>
                <p className="text-sm leading-snug text-white/95 line-clamp-3">
                  {reel.caption}
                </p>
                <p className="text-xs text-white/70">
                  {reel.audioLabel}
                  {reel.isLocalPreviewOnly ? ' · Local preview only' : ''}
                </p>
              </div>
            </section>
          );
        })}
      </div>

      {/* Reel Comments Sheet */}
      {activeReel && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#04060d]/70 backdrop-blur-md p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reel comments"
        >
          <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] p-5 max-h-[75vh] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-[var(--font-display)] text-base font-semibold text-white">
                Comments ({activeReel.comments.length})
              </h2>
              <button
                type="button"
                onClick={() => setActiveCommentReelId(null)}
                aria-label="Close reel comments"
                className="h-9 w-9 rounded-full ice-orb-btn flex items-center justify-center text-slate-200 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {activeReel.comments.length === 0 ? (
                <p className="text-sm text-[var(--hub-muted)] py-4 text-center">
                  No comments yet. Add the first one.
                </p>
              ) : (
                activeReel.comments.map((c) => (
                  <div key={c.id} className="text-sm text-slate-200">
                    <span className="font-semibold text-white mr-1.5">@{c.authorUsername}</span>
                    <span>{c.text}</span>
                    <span className="ml-2 text-xs text-[var(--hub-muted)] tabular-nums">
                      {formatRelativeTime(c.createdAtMs)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleCommentSubmit} className="flex items-center gap-2 pt-2 border-t border-white/10">
              <label htmlFor="reel-comment-input" className="sr-only">
                Comment on reel
              </label>
              <input
                id="reel-comment-input"
                type="text"
                maxLength={FIELD_LIMITS.commentMax}
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 glass-input rounded-full px-4 py-2.5 text-sm text-white placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={!commentDraft.trim()}
                aria-label="Send reel comment"
                className="h-10 w-10 rounded-full hub-primary-btn flex items-center justify-center disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
