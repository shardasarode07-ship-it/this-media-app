import React, { useEffect, useState } from 'react';
import { Flag, Repeat2, Trash2, X } from 'lucide-react';
import type { PostItem, RepostRecord } from '../types/hub';
import { FIELD_LIMITS, sanitizeText } from '../utils/hubLogic';
import { Avatar } from './GlassUI';

interface RepostModalProps {
  post: PostItem;
  existingRepost: RepostRecord | null;
  onClose: () => void;
  onConfirmRepost: (post: PostItem, optionalNote: string) => void;
  onUnrepost: (post: PostItem) => void;
  onReportPost?: (post: PostItem) => void;
}

export const RepostModal: React.FC<RepostModalProps> = ({
  post,
  existingRepost,
  onClose,
  onConfirmRepost,
  onUnrepost,
  onReportPost,
}) => {
  const [note, setNote] = useState(existingRepost?.optionalNote || '');

  useEffect(() => {
    setNote(existingRepost?.optionalNote || '');
  }, [existingRepost, post.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeText(note, FIELD_LIMITS.repostNoteMax);
    onConfirmRepost(post, cleaned);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#030710]/70 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={existingRepost ? 'Manage repost' : 'Repost to your profile'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-full bg-[var(--hub-accent)]/12 border border-[var(--hub-accent)]/30 flex items-center justify-center text-[var(--hub-accent)]">
              <Repeat2 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-[var(--font-display)] text-base font-semibold text-white leading-tight">
                {existingRepost ? 'You reposted this' : 'Repost'}
              </h2>
              <p className="text-xs text-[var(--hub-muted)]">
                {existingRepost
                  ? 'Update your note or remove from your profile.'
                  : 'Share to your Reposts tab and followers’ feeds.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close repost dialog"
            className="h-9 w-9 rounded-full ice-orb-btn flex items-center justify-center text-slate-300 hover:text-white shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Original post preview — never duplicates media */}
        <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 flex items-start gap-3">
          <Avatar
            initials={post.authorInitials}
            tone={post.authorTone}
            alt={post.authorName}
            size="sm"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold text-white truncate">{post.authorName}</span>
              <span className="text-[var(--hub-muted)] truncate">@{post.authorUsername}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
              {post.caption}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="repost-note-input" className="text-xs font-medium text-slate-300">
                Add a note <span className="text-[var(--hub-muted)] font-normal">(optional)</span>
              </label>
              <span className="text-[11px] text-[var(--hub-muted)] tabular-nums">
                {note.length}/{FIELD_LIMITS.repostNoteMax}
              </span>
            </div>
            <textarea
              id="repost-note-input"
              rows={2}
              maxLength={FIELD_LIMITS.repostNoteMax}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Say something about this post..."
              className="w-full glass-input rounded-2xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 resize-none"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              {existingRepost && (
                <button
                  type="button"
                  onClick={() => {
                    onUnrepost(post);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-rose-200 bg-rose-500/12 border border-rose-400/25 hover:bg-rose-500/20 transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Unrepost
                </button>
              )}
              {onReportPost && (
                <button
                  type="button"
                  onClick={() => {
                    onReportPost(post);
                    onClose();
                  }}
                  aria-label="Report post"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report
                </button>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-4 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-full hub-primary-btn px-5 py-2 text-xs font-semibold whitespace-nowrap"
              >
                <Repeat2 className="h-3.5 w-3.5" />
                {existingRepost ? 'Save note' : 'Repost'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
