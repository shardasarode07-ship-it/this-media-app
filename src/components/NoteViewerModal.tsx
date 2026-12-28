import React, { useEffect, useState } from 'react';
import {
  Music,
  Pause,
  Pencil,
  Play,
  Send,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { NoteItem } from '../types/hub';
import { getMusicTrackById } from '../data/musicCatalog';
import {
  FIELD_LIMITS,
  formatRemainingExpiry,
  formatRelativeTime,
  sanitizeText,
} from '../utils/hubLogic';
import { playMusicPreview, stopMusicPreview } from '../utils/musicPreview';
import { Avatar } from './GlassUI';

interface NoteViewerModalProps {
  note: NoteItem;
  isMine: boolean;
  onClose: () => void;
  onReply?: (note: NoteItem, replyText: string) => void;
  onEdit?: (note: NoteItem) => void;
  onDelete?: (noteId: string) => void;
}

export const NoteViewerModal: React.FC<NoteViewerModalProps> = ({
  note,
  isMine,
  onClose,
  onReply,
  onEdit,
  onDelete,
}) => {
  const [replyDraft, setReplyDraft] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressSec, setProgressSec] = useState(0);

  const track = note.music ? getMusicTrackById(note.music.trackId) : undefined;
  const clipDuration = note.music?.clipDurationSec ?? 15;

  useEffect(() => {
    setReplyDraft('');
    setIsPlaying(false);
    setProgressSec(0);
    return () => {
      stopMusicPreview();
    };
  }, [note.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopMusicPreview();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleTogglePlay = () => {
    if (!track || !note.music) return;
    if (isPlaying) {
      stopMusicPreview();
      setIsPlaying(false);
      setProgressSec(0);
      return;
    }
    setIsPlaying(true);
    setProgressSec(0);
    playMusicPreview(track, {
      startSec: note.music.clipStartSec,
      durationSec: clipDuration,
      onProgress: (elapsed) => setProgressSec(elapsed),
      onStop: () => {
        setIsPlaying(false);
        setProgressSec(0);
      },
    });
  };

  const handleSubmitReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onReply) return;
    const cleaned = sanitizeText(replyDraft, FIELD_LIMITS.messageMax);
    if (!cleaned) return;
    stopMusicPreview();
    onReply(note, cleaned);
    setReplyDraft('');
    onClose();
  };

  const isCloseFriends = note.audience === 'close_friends';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#030710]/72 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Note from ${note.authorName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopMusicPreview();
          onClose();
        }
      }}
    >
      <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-sm rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 space-y-5 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              initials={note.authorInitials}
              tone={note.authorTone}
              alt={note.authorName}
              size="sm"
              ring={isCloseFriends ? 'active' : 'ice'}
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {isMine ? 'Your note' : note.authorName}
              </p>
              <p className="text-[11px] text-[var(--hub-muted)] truncate tabular-nums">
                @{note.authorUsername} · {formatRelativeTime(note.createdAtMs)} ·{' '}
                {formatRemainingExpiry(note.expiresAtMs)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopMusicPreview();
              onClose();
            }}
            aria-label="Close note"
            className="h-9 w-9 rounded-full ice-orb-btn flex items-center justify-center text-slate-300 hover:text-white shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Floating Glass Note Bubble */}
        <div
          className={`rounded-[24px] p-4 border space-y-3 ${
            isCloseFriends
              ? 'bg-emerald-500/[0.10] border-emerald-400/30'
              : 'bg-[var(--hub-accent)]/[0.08] border-[var(--hub-accent)]/25'
          }`}
        >
          <div className="flex items-center gap-1.5 text-[11px] font-medium">
            {isCloseFriends ? (
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Sparkles className="h-3 w-3" />
                Close Friends
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[var(--hub-accent)]">
                <Users className="h-3 w-3" />
                Followers you follow back
              </span>
            )}
          </div>

          {note.text && (
            <p className="font-[var(--font-display)] text-lg font-medium text-white leading-snug">
              &ldquo;{note.text}&rdquo;
            </p>
          )}

          {/* Attached Music Preview Card */}
          {note.music && (
            <div className="rounded-2xl bg-[#040a16]/60 border border-white/10 p-2.5 space-y-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`h-10 w-10 rounded-xl bg-gradient-to-br ${track?.palette || 'from-sky-600 to-slate-900'} border border-white/20 flex items-center justify-center shrink-0`}
                >
                  <Music className="h-4 w-4 text-white/90" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white truncate">
                    {note.music.title}
                  </p>
                  <p className="text-[11px] text-[var(--hub-muted)] truncate">
                    {note.music.artist}
                  </p>
                </div>
                {track && (
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? `Pause ${note.music.title}` : `Play ${note.music.title}`}
                    className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 transition border ${
                      isPlaying
                        ? 'bg-[var(--hub-accent)]/20 border-[var(--hub-accent)]/50 text-[var(--hub-accent)]'
                        : 'glass-control text-white'
                    }`}
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />}
                  </button>
                )}
              </div>
              {isPlaying && (
                <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[var(--hub-accent)] transition-all duration-150"
                    style={{ width: `${Math.min(100, (progressSec / clipDuration) * 100)}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions: Own Note (Edit/Delete) OR Others' Note (Reply via DM) */}
        {isMine ? (
          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  stopMusicPreview();
                  onEdit(note);
                }}
                className="flex-1 min-h-[40px] rounded-full glass-control text-xs font-medium text-white inline-flex items-center justify-center gap-1.5"
              >
                <Pencil className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
                Leave a new note
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  stopMusicPreview();
                  onDelete(note.id);
                  onClose();
                }}
                className="min-h-[40px] rounded-full px-4 text-xs font-medium text-rose-200 bg-rose-500/12 border border-rose-400/25 hover:bg-rose-500/20 transition inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}
          </div>
        ) : (
          onReply && (
            <form onSubmit={handleSubmitReply} className="flex items-center gap-2">
              <label htmlFor="note-reply-input" className="sr-only">
                Reply to {note.authorName}&rsquo;s note
              </label>
              <input
                id="note-reply-input"
                type="text"
                maxLength={FIELD_LIMITS.messageMax}
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                placeholder={`Reply to ${note.authorName.split(' ')[0]}...`}
                className="flex-1 glass-input rounded-[14px_6px_14px_14px] px-4 py-2.5 text-sm text-[#F2F0F5] placeholder:text-[#7E7A8B]"
              />
              <button
                type="submit"
                disabled={!replyDraft.trim()}
                aria-label="Send note reply"
                className="h-10 w-10 hub-primary-btn flex items-center justify-center disabled:opacity-40 shrink-0"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          )
        )}
      </div>
    </div>
  );
};
