import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Flag,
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
  currentUserId?: string;
  followingIds?: string[];
  savedReelIds?: string[];
  initialReelId?: string | null;
  onToggleLike: (reelId: string) => void;
  onAddComment: (reelId: string, text: string) => void;
  onToggleSave?: (reelId: string) => void;
  onToggleFollow?: (userId: string) => void;
  onReportReel?: (reel: ReelItem) => void;
  onShare: (reel: ReelItem) => void;
  onOpenAuthor: (userId: string) => void;
  onOpenUpload: () => void;
}

export const ReelsView: React.FC<ReelsViewProps> = ({
  reels,
  currentUserId,
  followingIds = [],
  savedReelIds = [],
  initialReelId,
  onToggleLike,
  onAddComment,
  onToggleSave,
  onToggleFollow,
  onReportReel,
  onShare,
  onOpenAuthor,
  onOpenUpload,
}) => {
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [failedMedia, setFailedMedia] = useState<Record<string, boolean>>({});
  const [likeBurstId, setLikeBurstId] = useState<string | null>(null);
  const [activeReelId, setActiveReelId] = useState<string | null>(reels[0]?.id ?? null);
  const [muted, setMuted] = useState(true);
  const [activeCommentReelId, setActiveCommentReelId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const lastTapRef = useRef<{ reelId: string; at: number }>({ reelId: '', at: 0 });
  const singleTapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!activeCommentReelId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveCommentReelId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCommentReelId]);

  useEffect(() => {
    if (!initialReelId) return;
    const el = sectionRefs.current[initialReelId];
    if (el) {
      el.scrollIntoView({ behavior: 'auto', block: 'start' });
      setActiveReelId(initialReelId);
    }
  }, [initialReelId]);

  // Ensure ONLY the currently visible Reel plays video; pause off-screen Reels immediately
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const rid = entry.target.getAttribute('data-reel-id');
          if (!rid) return;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            setActiveReelId(rid);
          }
        });
      },
      { threshold: [0.6] },
    );

    reels.forEach((reel) => {
      const el = sectionRefs.current[reel.id];
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [reels]);

  useEffect(() => {
    reels.forEach((reel) => {
      const vid = videoRefs.current[reel.id];
      if (!vid) return;
      const shouldPlay = activeReelId === reel.id && !pausedMap[reel.id];
      if (shouldPlay) vid.play().catch(() => {});
      else vid.pause();
    });
  }, [activeReelId, pausedMap, reels]);

  const handleStageTap = (reel: ReelItem) => {
    const now = Date.now();
    if (lastTapRef.current.reelId === reel.id && now - lastTapRef.current.at < 280) {
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      if (!reel.likedByMe) onToggleLike(reel.id);
      setLikeBurstId(reel.id);
      window.setTimeout(() => setLikeBurstId((curr) => (curr === reel.id ? null : curr)), 650);
      lastTapRef.current = { reelId: '', at: 0 };
      return;
    }
    lastTapRef.current = { reelId: reel.id, at: now };
    if (singleTapTimerRef.current !== null) {
      window.clearTimeout(singleTapTimerRef.current);
    }
    singleTapTimerRef.current = window.setTimeout(() => {
      singleTapTimerRef.current = null;
      togglePlay(reel);
    }, 260);
  };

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
    <div className="relative h-[calc(100dvh-10.25rem)] lg:h-[calc(100dvh-3.5rem)] w-full max-w-[460px] mx-auto hub-view-enter">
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
            className="h-9 w-9 ice-orb-btn text-white flex items-center justify-center"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[var(--hub-accent)]" />}
          </button>
          <button
            type="button"
            onClick={onOpenUpload}
            className="h-9 px-3.5 hub-fab text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Upload
          </button>
        </div>
      </div>

      {/* Snap-scrolling vertical cinema reel feed */}
      <div className="h-full overflow-y-auto snap-y snap-mandatory no-scrollbar rounded-[22px] border border-white/[0.12] shadow-[0_24px_60px_rgba(0,0,0,0.7)]">
        {reels.map((reel) => {
          const isPaused = Boolean(pausedMap[reel.id]);
          return (
            <section
              key={reel.id}
              data-reel-id={reel.id}
              ref={(el) => {
                sectionRefs.current[reel.id] = el;
              }}
              aria-label={`Reel by ${reel.authorName}`}
              className="relative h-full w-full snap-start shrink-0 overflow-hidden bg-slate-950 select-none"
            >
              {reel.isVideoFile && reel.mediaUrl && !failedMedia[reel.id] ? (
                <video
                  ref={(el) => {
                    videoRefs.current[reel.id] = el;
                  }}
                  src={reel.mediaUrl}
                  autoPlay={activeReelId === reel.id}
                  loop
                  muted={muted}
                  playsInline
                  onError={() => setFailedMedia((prev) => ({ ...prev, [reel.id]: true }))}
                  className="h-full w-full object-cover"
                />
              ) : reel.mediaUrl && !failedMedia[reel.id] ? (
                <img
                  src={reel.mediaUrl}
                  alt={reel.caption}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedMedia((prev) => ({ ...prev, [reel.id]: true }))}
                  className={`h-full w-full object-cover transition-transform duration-[4500ms] ease-out ${
                    isPaused ? 'scale-100' : 'scale-105'
                  }`}
                />
              ) : (
                <div className={`h-full w-full bg-gradient-to-br ${reel.backdropTone} flex items-center justify-center p-6 text-center`}>
                  {failedMedia[reel.id] && (
                    <div className="relative z-20 flex flex-col items-center gap-3">
                      <p className="text-xs font-medium text-white/85 bg-black/50 px-3.5 py-2 rounded-full">
                        Media unavailable — check your connection or retry.
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setFailedMedia((prev) => {
                            const next = { ...prev };
                            delete next[reel.id];
                            return next;
                          })
                        }
                        className="px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold text-white transition"
                      >
                        Retry
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Play/Pause & double-tap-to-like target */}
              <button
                type="button"
                onClick={() => handleStageTap(reel)}
                aria-label={`Toggle playback for ${reel.authorName}'s reel`}
                className="absolute inset-0 z-10 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60"
              >
                {likeBurstId === reel.id && (
                  <Heart className="h-24 w-24 fill-rose-400 text-rose-400 drop-shadow-[0_0_24px_rgba(251,113,133,0.75)] animate-ping" />
                )}
                {isPaused && likeBurstId !== reel.id && (
                  <span className="h-16 w-16 rounded-full bg-black/45 backdrop-blur-md border border-white/25 text-white flex items-center justify-center liquid-modal-in">
                    <Play className="h-7 w-7 fill-current ml-1" />
                  </span>
                )}
              </button>

              {/* Balanced readability scrim */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/82 via-transparent to-black/38" />

              {/* Right floating minimal action rail */}
              <div className="absolute right-3 bottom-5 z-20 flex flex-col items-center gap-2.5 sm:gap-3 text-white">
                <button
                  type="button"
                  onClick={() => onToggleLike(reel.id)}
                  aria-label={reel.likedByMe ? `Unlike reel by ${reel.authorName}` : `Like reel by ${reel.authorName}`}
                  aria-pressed={reel.likedByMe}
                  className="flex flex-col items-center gap-1 min-w-[44px]"
                >
                  <span className={`h-11 w-11 ice-orb-btn flex items-center justify-center ${reel.likedByMe ? 'border-rose-300/50 bg-rose-500/20' : ''}`}>
                    <Heart className={`h-5 w-5 ${reel.likedByMe ? 'fill-rose-400 text-rose-400' : 'text-white'}`} />
                  </span>
                  <span className="text-xs font-mono font-medium tabular-nums">
                    {formatCompactCount(reel.likesCount)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveCommentReelId(reel.id)}
                  aria-label={`Comments on reel by ${reel.authorName}`}
                  className="flex flex-col items-center gap-1 min-w-[44px]"
                >
                  <span className="h-11 w-11 ice-orb-btn flex items-center justify-center">
                    <MessageCircle className="h-5 w-5 text-white" />
                  </span>
                  <span className="text-xs font-mono font-medium tabular-nums">
                    {reel.comments.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onShare(reel)}
                  aria-label={`Share reel by ${reel.authorName}`}
                  className="flex flex-col items-center gap-1 min-w-[44px]"
                >
                  <span className="h-11 w-11 ice-orb-btn flex items-center justify-center">
                    <Share2 className="h-5 w-5 text-[var(--hub-accent)]" />
                  </span>
                  <span className="text-xs font-medium">Share</span>
                </button>

                {onToggleSave && (
                  <button
                    type="button"
                    onClick={() => onToggleSave(reel.id)}
                    aria-label={savedReelIds.includes(reel.id) ? 'Unsave reel' : 'Save reel'}
                    aria-pressed={savedReelIds.includes(reel.id)}
                    className="flex flex-col items-center gap-1 min-w-[44px]"
                  >
                    <span className="h-10 w-10 ice-orb-btn flex items-center justify-center">
                      <Bookmark
                        className={`h-4 w-4 ${
                          savedReelIds.includes(reel.id)
                            ? 'fill-[var(--hub-accent)] text-[var(--hub-accent)]'
                            : 'text-white'
                        }`}
                      />
                    </span>
                  </button>
                )}

                {onReportReel && currentUserId !== reel.authorId && (
                  <button
                    type="button"
                    onClick={() => onReportReel(reel)}
                    aria-label={`Report reel by ${reel.authorName}`}
                    className="h-10 w-10 ice-orb-btn flex items-center justify-center text-white/80 hover:text-rose-300"
                  >
                    <Flag className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => togglePlay(reel)}
                  aria-label={isPaused ? 'Resume reel' : 'Pause reel'}
                  className="h-10 w-10 ice-orb-btn flex items-center justify-center"
                >
                  {isPaused ? <Play className="h-4 w-4 text-[var(--hub-accent)]" /> : <Pause className="h-4 w-4" />}
                </button>
              </div>

              {/* Creator info & caption */}
              <div className="absolute left-4 right-20 bottom-5 z-20 text-white space-y-2.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onOpenAuthor(reel.authorId)}
                    className="flex items-center gap-2.5 text-left min-w-0"
                  >
                    <Avatar
                      initials={reel.authorInitials}
                      tone={reel.authorTone}
                      alt={reel.authorName}
                      size="sm"
                      ring="active"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-tight truncate">{reel.authorName}</p>
                      <p className="text-xs text-white/75 truncate">@{reel.authorUsername}</p>
                    </div>
                  </button>
                  {onToggleFollow && currentUserId && reel.authorId !== currentUserId && (
                    <button
                      type="button"
                      onClick={() => onToggleFollow(reel.authorId)}
                      className={`px-2.5 py-1 text-[11px] font-semibold transition ${
                        followingIds.includes(reel.authorId)
                          ? 'rounded-[8px_3px_8px_3px] bg-white/15 border border-white/25 text-white'
                          : 'hub-primary-btn'
                      }`}
                    >
                      {followingIds.includes(reel.authorId) ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>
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
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveCommentReelId(null);
          }}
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
                className="h-9 w-9 ice-orb-btn flex items-center justify-center text-[#dce4f0] hover:text-white"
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
                className="flex-1 glass-input rounded-[14px_6px_14px_14px] px-4 py-2.5 text-sm text-[#F2F0F5] placeholder:text-[#7E7A8B]"
              />
              <button
                type="submit"
                disabled={!commentDraft.trim()}
                aria-label="Send reel comment"
                className="h-10 w-10 hub-primary-btn flex items-center justify-center disabled:opacity-40"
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
