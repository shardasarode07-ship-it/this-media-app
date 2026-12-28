import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Eye,
  MapPin,
  Pause,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { StoryHighlight, StoryItem, UserProfile } from '../types/hub';
import {
  computeStoryProgressPct,
  formatRelativeTime,
  sanitizeText,
  syncVideoStoryProgress,
} from '../utils/hubLogic';
import { Avatar } from './GlassUI';

interface StoryViewerProps {
  stories: StoryItem[];
  initialIndex: number;
  currentUserId: string;
  users?: UserProfile[];
  highlights?: StoryHighlight[];
  onClose: () => void;
  onMarkViewed: (storyId: string) => void;
  onReact?: (story: StoryItem, emoji: string) => void;
  onReply?: (story: StoryItem, text: string) => void;
  onDelete?: (storyId: string) => void;
  onToggleArchive?: (storyId: string) => void;
  onAddToHighlight?: (highlightId: string, storyId: string) => void;
  onCreateHighlightWithStory?: (title: string, storyId: string) => void;
}

const STORY_DURATION_MS = 6000;
const HOLD_THRESHOLD_MS = 180;
const QUICK_REACTIONS = ['❤️', '🔥', '😂', '😮', '👏'] as const;

export const StoryViewer: React.FC<StoryViewerProps> = ({
  stories,
  initialIndex,
  currentUserId,
  users = [],
  highlights = [],
  onClose,
  onMarkViewed,
  onReact,
  onReply,
  onDelete,
  onToggleArchive,
  onAddToHighlight,
  onCreateHighlightWithStory,
}) => {
  const [index, setIndex] = useState(Math.max(0, Math.min(initialIndex, stories.length - 1)));
  const [progress, setProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [isManualPause, setIsManualPause] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false,
  );
  const [showViewers, setShowViewers] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);
  const [newHighlightName, setNewHighlightName] = useState('');
  const [muted, setMuted] = useState(true);
  const [replyDraft, setReplyDraft] = useState('');
  const [reactionFlash, setReactionFlash] = useState<string | null>(null);
  const [dragY, setDragY] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const pointerDownRef = useRef<{
    id: number;
    x: number;
    y: number;
    startedAt: number;
    didHold: boolean;
  } | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const suppressNextTapRef = useRef(false);

  const current = stories[index];
  const isMine = current?.authorId === currentUserId;
  const isPaused =
    isHolding || isManualPause || isInputFocused || showViewers || showHighlightPicker || isTabHidden;

  // Keep latest paused/story values accessible cleanly inside rAF loop
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const indexRef = useRef(index);
  indexRef.current = index;
  const storiesLenRef = useRef(stories.length);
  storiesLenRef.current = stories.length;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onMarkViewedRef = useRef(onMarkViewed);
  onMarkViewedRef.current = onMarkViewed;

  // Reset elapsed progress ONLY when switching to a different story item
  useEffect(() => {
    if (!current) return;
    onMarkViewedRef.current(current.id);
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    setProgress(0);
    setShowViewers(false);
    setShowHighlightPicker(false);
    setIsManualPause(false);
    setReplyDraft('');
  }, [current?.id]);

  // Pause cleanly when app/tab goes to background and resume without drift
  useEffect(() => {
    const onVisibility = () => {
      setIsTabHidden(document.visibilityState === 'hidden');
      if (document.visibilityState === 'hidden') {
        lastFrameRef.current = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Synchronize HTML5 video playback immediately with pause state
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isPaused) {
      vid.pause();
    } else {
      vid.play().catch(() => {});
    }
  }, [isPaused, current?.id]);

  // High-precision rAF loop: sync video stories to real video.currentTime/duration, images to elapsed ms
  useEffect(() => {
    if (!current) return;
    let rafId = 0;

    const tick = (now: number) => {
      const vid = videoRef.current;
      const isLiveVideo =
        current.mediaType === 'video' &&
        Boolean(current.mediaUrl) &&
        vid &&
        Number.isFinite(vid.duration) &&
        vid.duration > 0;

      if (isPausedRef.current) {
        lastFrameRef.current = now;
      } else if (isLiveVideo && vid) {
        const pct = syncVideoStoryProgress(vid.currentTime, vid.duration);
        setProgress(pct);
        if (vid.ended || vid.currentTime >= vid.duration - 0.05) {
          if (indexRef.current < storiesLenRef.current - 1) {
            setIndex((i) => i + 1);
          } else {
            onCloseRef.current();
          }
          return;
        }
      } else {
        if (lastFrameRef.current === null) {
          lastFrameRef.current = now;
        }
        const delta = Math.max(0, Math.min(250, now - lastFrameRef.current));
        lastFrameRef.current = now;
        elapsedRef.current += delta;

        const pct = computeStoryProgressPct(elapsedRef.current, STORY_DURATION_MS);
        setProgress(pct);

        if (elapsedRef.current >= STORY_DURATION_MS) {
          if (indexRef.current < storiesLenRef.current - 1) {
            setIndex((i) => i + 1);
          } else {
            onCloseRef.current();
          }
          return;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    lastFrameRef.current = null;
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [current?.id, current?.mediaType, current?.mediaUrl]);

  // Cleanup hold timeout on unmount
  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setIndex((i) => {
      if (i < stories.length - 1) return i + 1;
      onClose();
      return i;
    });
  }, [stories.length, onClose]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === 'Escape') {
          (e.target as HTMLElement).blur();
        }
        return;
      }
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === ' ') {
        e.preventDefault();
        setIsManualPause((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, onClose]);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  // Hold-to-pause gesture handlers covering pointer, touch, and mouse on the viewing stage
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Never hijack clicks/holds on interactive controls
    if (
      (e.target as HTMLElement).closest('button, input, textarea, a, [data-story-control="true"]')
    ) {
      return;
    }
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events without capture
    }

    pointerDownRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startedAt: Date.now(),
      didHold: false,
    };

    // Immediately pause media/timer on press so hold feels instantaneous
    setIsHolding(true);
    clearHoldTimer();
    holdTimerRef.current = window.setTimeout(() => {
      if (pointerDownRef.current) {
        pointerDownRef.current.didHold = true;
      }
    }, HOLD_THRESHOLD_MS);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const down = pointerDownRef.current;
    if (!down || down.id !== e.pointerId) return;
    const dy = e.clientY - down.y;
    if (dy > 0) {
      setDragY(Math.min(180, dy));
    }
  };

  const finishStagePointer = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const down = pointerDownRef.current;
    if (!down || down.id !== e.pointerId) return;
    clearHoldTimer();

    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    const heldMs = Date.now() - down.startedAt;
    const wasHold = down.didHold || heldMs >= HOLD_THRESHOLD_MS;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);

    pointerDownRef.current = null;
    setIsHolding(false);
    setDragY(0);

    if (cancelled) return;

    // Swipe down to close
    if (dy > 95 && Math.abs(dy) > Math.abs(dx)) {
      onClose();
      return;
    }

    // Horizontal swipe navigation
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
      return;
    }

    // Hold-to-pause release: resume cleanly from exact same position without navigating
    if (wasHold || suppressNextTapRef.current) {
      suppressNextTapRef.current = false;
      return;
    }

    // Short tap left / right side navigation
    if (relX < 0.34) {
      goPrev();
    } else if (relX > 0.66) {
      goNext();
    }
  };

  const handleQuickReaction = (emoji: string) => {
    if (!current) return;
    setReactionFlash(emoji);
    window.setTimeout(() => setReactionFlash(null), 900);
    onReact?.(current, emoji);
  };

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return;
    const cleaned = sanitizeText(replyDraft, 240);
    if (!cleaned) return;
    onReply?.(current, cleaned);
    setReplyDraft('');
    setIsInputFocused(false);
  };

  if (!current) return null;

  const viewerIds = current.viewers ?? [];
  const viewerProfiles = viewerIds
    .map((id) => users.find((u) => u.uid === id))
    .filter((u): u is UserProfile => Boolean(u));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050810]/86 backdrop-blur-md p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Story by ${current.authorName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full h-full sm:h-[86vh] sm:max-w-[430px] sm:rounded-[26px] overflow-hidden bg-[#0c1018] border border-white/[0.12] shadow-2xl flex flex-col select-none touch-none liquid-modal-in"
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px) scale(${1 - dragY / 1400})` : undefined,
          transition: dragY > 0 ? 'none' : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        data-story-paused={isPaused ? 'true' : 'false'}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={(e) => finishStagePointer(e, false)}
        onPointerCancel={(e) => finishStagePointer(e, true)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Background media */}
        {current.mediaType === 'video' && current.mediaUrl ? (
          <video
            ref={videoRef}
            src={current.mediaUrl}
            autoPlay
            playsInline
            muted={muted}
            className="absolute inset-0 h-full w-full object-cover pointer-events-none"
          />
        ) : current.mediaUrl ? (
          <img
            src={current.mediaUrl}
            alt={current.caption || current.authorName}
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover pointer-events-none"
          />
        ) : (
          <div className={`absolute inset-0 bg-gradient-to-br ${current.backdropTone} pointer-events-none`} />
        )}

        {/* Readability scrim */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/68 via-transparent to-black/82 pointer-events-none" />

        {/* Reaction burst feedback */}
        {reactionFlash && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
          >
            <span className="text-7xl animate-bounce drop-shadow-2xl">{reactionFlash}</span>
          </div>
        )}

        {/* Progress bars + Header */}
        <div className="relative z-20 p-4 space-y-3">
          <div
            className="flex gap-1.5"
            role="progressbar"
            aria-label={`Story ${index + 1} of ${stories.length}`}
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {stories.map((story, i) => (
              <div key={story.id} className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: i < index ? '100%' : i === index ? `${progress}%` : '0%',
                    background:
                      'linear-gradient(90deg, var(--hub-accent) 0%, var(--hub-accent-2) 70%, var(--hub-accent-3) 100%)',
                    transition: i === index ? 'none' : 'width 150ms linear',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar
                initials={current.authorInitials}
                tone={current.authorTone}
                alt={current.authorName}
                size="sm"
              />
              <div className="text-white min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold leading-tight truncate">{current.authorName}</p>
                  {isPaused && (
                    <span
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/55 border border-white/20 text-[10px] font-mono uppercase tracking-wider text-[var(--hub-accent)]"
                      aria-live="polite"
                    >
                      <Pause className="h-2.5 w-2.5 fill-current" />
                      Paused
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-white/75 tabular-nums truncate">
                  @{current.authorUsername} · {formatRelativeTime(current.createdAtMs)}
                  {current.audience === 'close_friends' ? ' · Close Friends' : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0" data-story-control="true">
              {current.mediaType === 'video' && (
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Unmute story audio' : 'Mute story audio'}
                  className="h-9 w-9 ice-orb-btn text-white flex items-center justify-center"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[var(--hub-accent)]" />}
                </button>
              )}
              {isMine && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(current.id);
                    if (stories.length <= 1) {
                      onClose();
                    } else {
                      setIndex((i) => Math.max(0, Math.min(i, stories.length - 2)));
                    }
                  }}
                  aria-label="Delete story"
                  className="h-9 w-9 ice-orb-btn text-rose-300 hover:text-rose-200 flex items-center justify-center"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close story viewer"
                className="h-9 w-9 ice-orb-btn text-white flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Center stage with desktop Prev/Next controls (tap left/right also works anywhere) */}
        <div className="relative z-10 flex-1 flex items-center justify-between px-2.5 pointer-events-none">
          <button
            type="button"
            disabled={index === 0}
            onClick={goPrev}
            aria-label="Previous story"
            className="pointer-events-auto h-10 w-10 ice-orb-btn text-white flex items-center justify-center disabled:opacity-0"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next story"
            className="pointer-events-auto h-10 w-10 ice-orb-btn text-white flex items-center justify-center"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Caption, reactions, reply field & owner viewers list */}
        <div className="relative z-20 p-4 space-y-3 text-white" data-story-control="true">
          {current.location && (
            <p className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/50 border border-white/15 text-[11px] font-medium text-white/90">
              <MapPin className="h-3 w-3 text-[var(--hub-accent)]" />
              {current.location}
            </p>
          )}
          {current.caption && (
            <p className="text-[14.5px] leading-relaxed drop-shadow">{current.caption}</p>
          )}
          {current.isLocalPreviewOnly && (
            <p className="text-[11px] text-amber-200">
              Temporary local preview — not saved to cloud storage.
            </p>
          )}

          {isMine ? (
            <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
              <button
                type="button"
                onClick={() => setShowViewers((v) => !v)}
                className="glass-control px-3 py-2 text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                <Eye className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
                {viewerIds.length} {viewerIds.length === 1 ? 'viewer' : 'viewers'}
              </button>
              <div className="flex items-center gap-1.5">
                {(onAddToHighlight || onCreateHighlightWithStory) && (
                  <button
                    type="button"
                    onClick={() => setShowHighlightPicker((v) => !v)}
                    className="glass-control px-3 py-2 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
                    Highlight
                  </button>
                )}
                {onToggleArchive && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleArchive(current.id);
                      onClose();
                    }}
                    className="glass-control px-3 py-2 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    {current.archived ? 'Restore' : 'Archive'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Quick emoji reactions */}
              <div className="flex items-center justify-between gap-1.5">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleQuickReaction(emoji)}
                    aria-label={`React with ${emoji}`}
                    className="flex-1 h-9 rounded-[10px_4px_10px_10px] bg-white/[0.08] border border-white/15 hover:bg-white/[0.16] active:scale-95 transition text-base flex items-center justify-center"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              {/* Reply input */}
              {onReply && (
                <form onSubmit={handleReplySubmit} className="flex items-center gap-2">
                  <label htmlFor="story-reply-input" className="sr-only">
                    Reply to {current.authorName}&apos;s story
                  </label>
                  <input
                    id="story-reply-input"
                    type="text"
                    maxLength={240}
                    value={replyDraft}
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => setIsInputFocused(false)}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder={`Reply to ${current.authorName.split(' ')[0]}...`}
                    className="flex-1 glass-input rounded-[12px_4px_12px_12px] px-3.5 py-2.5 text-sm text-white placeholder:text-white/55 bg-black/45"
                  />
                  <button
                    type="submit"
                    disabled={!replyDraft.trim()}
                    aria-label="Send story reply"
                    className="h-10 w-10 hub-primary-btn flex items-center justify-center disabled:opacity-35 shrink-0"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Owner Viewers Sheet */}
        {showViewers && isMine && (
          <div
            data-story-control="true"
            className="absolute inset-x-0 bottom-0 z-30 glass-panel-strong rounded-t-[24px] p-4 space-y-3 max-h-[55%] flex flex-col liquid-modal-in"
          >
            <div className="flex items-center justify-between">
              <p className="font-[var(--font-display)] text-sm font-semibold text-white">
                Story viewers ({viewerIds.length})
              </p>
              <button
                type="button"
                onClick={() => setShowViewers(false)}
                aria-label="Close viewers list"
                className="h-8 w-8 ice-orb-btn flex items-center justify-center text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-2 pr-1">
              {viewerProfiles.length === 0 ? (
                <p className="text-xs text-[var(--hub-muted)] py-4 text-center">
                  No viewers yet. Anyone who opens this story will appear here.
                </p>
              ) : (
                viewerProfiles.map((u) => (
                  <div key={u.uid} className="flex items-center gap-2.5 py-1.5">
                    <Avatar initials={u.avatarInitials} tone={u.avatarTone} alt={u.displayName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{u.displayName}</p>
                      <p className="text-[11px] text-[var(--hub-muted)] truncate">@{u.username}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Owner Add-to-Highlight Picker */}
        {showHighlightPicker && isMine && (
          <div
            data-story-control="true"
            className="absolute inset-x-0 bottom-0 z-30 glass-panel-strong rounded-t-[24px] p-4 space-y-3 max-h-[58%] flex flex-col liquid-modal-in"
          >
            <div className="flex items-center justify-between">
              <p className="font-[var(--font-display)] text-sm font-semibold text-white">
                Add to highlight
              </p>
              <button
                type="button"
                onClick={() => setShowHighlightPicker(false)}
                aria-label="Close highlight picker"
                className="h-8 w-8 ice-orb-btn flex items-center justify-center text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {onCreateHighlightWithStory && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const cleaned = sanitizeText(newHighlightName, 28);
                  if (!cleaned) return;
                  onCreateHighlightWithStory(cleaned, current.id);
                  setNewHighlightName('');
                  setShowHighlightPicker(false);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  maxLength={28}
                  value={newHighlightName}
                  onChange={(e) => setNewHighlightName(e.target.value)}
                  placeholder="New highlight name..."
                  className="flex-1 glass-input rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/50"
                />
                <button
                  type="submit"
                  disabled={!newHighlightName.trim()}
                  className="hub-primary-btn px-3 py-2 text-xs font-bold disabled:opacity-40"
                >
                  Add
                </button>
              </form>
            )}

            <div className="overflow-y-auto space-y-1.5 pr-1">
              {highlights.map((h) => {
                const included = h.storyIds.includes(current.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      onAddToHighlight?.(h.id, current.id);
                      setShowHighlightPicker(false);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 flex items-center justify-between text-xs text-white"
                  >
                    <span className="flex items-center gap-2">
                      <span className={`h-4 w-4 rounded-full bg-gradient-to-br ${h.coverTone} border border-white/30`} />
                      {h.title}
                    </span>
                    <span className={included ? 'text-[var(--hub-accent)] font-semibold' : 'text-[var(--hub-muted)]'}>
                      {included ? 'Added' : 'Add'}
                    </span>
                  </button>
                );
              })}
              {highlights.length === 0 && (
                <p className="text-xs text-[var(--hub-muted)] text-center py-2">
                  Create your first highlight above.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
