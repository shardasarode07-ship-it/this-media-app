import React, { useState } from 'react';
import {
  Flag,
  Heart,
  MessageCircle,
  Repeat2,
  Send,
  Share2,
} from 'lucide-react';
import type { PostItem, UserProfile } from '../types/hub';
import { FIELD_LIMITS, formatCompactCount, formatRelativeTime, sanitizeText } from '../utils/hubLogic';
import { Avatar, ResilientImage } from './GlassUI';

export interface RepostAttribution {
  repostId: string;
  reposter: UserProfile;
  optionalNote?: string;
  createdAtMs: number;
  isMe: boolean;
}

interface PostCardProps {
  post: PostItem;
  variant?: 'featured' | 'standard' | 'text';
  repostsCount?: number;
  repostedByMe?: boolean;
  repostAttribution?: RepostAttribution;
  onToggleLike: (postId: string, hubId?: string) => void;
  onAddComment: (postId: string, text: string, hubId?: string) => void;
  onOpenRepost?: (post: PostItem) => void;
  onShare: (post: PostItem) => void;
  onOpenAuthor: (userId: string) => void;
  onReportPost?: (post: PostItem) => void;
  onReportRepost?: (repostId: string, reposterUsername: string) => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  variant = 'standard',
  repostsCount = 0,
  repostedByMe = false,
  repostAttribution,
  onToggleLike,
  onAddComment,
  onOpenRepost,
  onShare,
  onOpenAuthor,
  onReportPost,
  onReportRepost,
}) => {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeText(commentDraft, FIELD_LIMITS.commentMax);
    if (!cleaned) return;
    onAddComment(post.id, cleaned, post.hubId);
    setCommentDraft('');
  };

  const isFeatured = variant === 'featured' && post.mediaType === 'image' && Boolean(post.mediaUrl);
  const isTextOnly = variant === 'text' || post.mediaType === 'none';

  const containerClass = isFeatured
    ? 'glass-panel rounded-[26px] overflow-hidden'
    : isTextOnly
      ? 'hub-solid-card rounded-[24px] overflow-hidden'
      : 'glass-panel rounded-[24px] overflow-hidden';

  return (
    <article className={containerClass}>
      {/* Repost attribution strip (never duplicates the original post) */}
      {repostAttribution && (
        <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-white/[0.07] bg-white/[0.02] flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <button
              type="button"
              onClick={() => onOpenAuthor(repostAttribution.reposter.uid)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--hub-accent)] hover:text-white transition truncate max-w-full"
            >
              <Repeat2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {repostAttribution.isMe
                  ? 'You reposted'
                  : `${repostAttribution.reposter.displayName} reposted`}
              </span>
              <span className="text-[var(--hub-muted)] font-normal tabular-nums shrink-0">
                · {formatRelativeTime(repostAttribution.createdAtMs)}
              </span>
            </button>
            {repostAttribution.optionalNote && (
              <p className="text-xs text-slate-300 leading-snug pl-5 line-clamp-2">
                &ldquo;{repostAttribution.optionalNote}&rdquo;
              </p>
            )}
          </div>
          {!repostAttribution.isMe && onReportRepost && (
            <button
              type="button"
              onClick={() =>
                onReportRepost(repostAttribution.repostId, repostAttribution.reposter.username)
              }
              aria-label={`Report repost by ${repostAttribution.reposter.displayName}`}
              className="h-7 w-7 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.08] transition shrink-0"
            >
              <Flag className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {/* Author Row */}
      <div className={`flex items-center justify-between gap-3 ${isFeatured ? 'px-5 py-3.5' : 'px-4 py-3 sm:px-5'}`}>
        <button
          type="button"
          onClick={() => onOpenAuthor(post.authorId)}
          className="flex items-center gap-3 text-left min-w-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-xl"
        >
          <Avatar
            initials={post.authorInitials}
            tone={post.authorTone}
            alt={post.authorName}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm leading-tight">
              <span className="font-semibold text-white group-hover:text-[var(--hub-accent)] transition-colors truncate">
                {post.authorName}
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-xs text-[var(--hub-muted)] tabular-nums shrink-0">
                {formatRelativeTime(post.createdAtMs)}
              </span>
            </div>
            <div className="text-xs text-[var(--hub-muted)] truncate">
              @{post.authorUsername}
              {post.hubName ? ` · ${post.hubName}` : ''}
            </div>
          </div>
        </button>

        {onReportPost && (
          <button
            type="button"
            onClick={() => onReportPost(post)}
            aria-label={`Report post by ${post.authorName}`}
            className="h-9 w-9 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.08] transition"
          >
            <Flag className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Media Frame — Full-bleed edge-to-edge for Featured, inset frame for Standard */}
      {post.mediaType === 'image' && post.mediaUrl && (
        isFeatured ? (
          <div className="relative overflow-hidden bg-slate-950/60">
            <ResilientImage
              src={post.mediaUrl}
              alt={post.caption || `Post by ${post.authorName}`}
              aspectClass="aspect-[16/10]"
              fallbackLabel={post.authorName}
              className="transition-transform duration-500 ease-out hover:scale-[1.015]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent" />
          </div>
        ) : (
          <div className="px-3">
            <div className="overflow-hidden rounded-[20px] bg-slate-950/60 border border-white/10">
              <ResilientImage
                src={post.mediaUrl}
                alt={post.caption || `Post by ${post.authorName}`}
                aspectClass="aspect-[4/3]"
                fallbackLabel={post.authorName}
                className="transition-transform duration-500 ease-out hover:scale-[1.015]"
              />
            </div>
          </div>
        )
      )}

      {post.mediaType === 'video' && post.mediaUrl && (
        <div className="px-3">
          <div className="overflow-hidden rounded-[20px] bg-slate-950 border border-white/10">
            <video
              src={post.mediaUrl}
              controls
              playsInline
              className="w-full aspect-[4/3] object-cover"
            />
          </div>
        </div>
      )}

      {/* Caption & Actions */}
      <div className={`${isFeatured ? 'px-5 py-4 space-y-3.5' : 'px-4 py-3.5 sm:px-5 space-y-3'}`}>
        {post.isLocalPreviewOnly && (
          <p className="text-xs text-amber-300">
            Local media preview only — not uploaded to cloud storage.
          </p>
        )}

        <p
          className={
            isTextOnly
              ? 'font-[var(--font-display)] text-lg sm:text-[19px] leading-relaxed text-white font-medium py-1 whitespace-pre-wrap'
              : isFeatured
                ? 'text-[15.5px] leading-relaxed text-slate-100 whitespace-pre-wrap'
                : 'text-[15px] leading-relaxed text-slate-200 whitespace-pre-wrap'
          }
        >
          {post.caption}
        </p>

        <div className="flex items-center justify-between pt-3 border-t border-white/[0.08]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleLike(post.id, post.hubId)}
              aria-label={post.likedByMe ? `Unlike post by ${post.authorName}` : `Like post by ${post.authorName}`}
              aria-pressed={post.likedByMe}
              className={`min-h-[36px] px-3 rounded-full flex items-center gap-1.5 text-[13px] font-medium transition active:scale-95 ${
                post.likedByMe
                  ? 'text-rose-200 bg-rose-500/15 border border-rose-300/30'
                  : 'text-slate-200 hover:bg-white/[0.07] border border-transparent'
              }`}
            >
              <Heart className={`h-4 w-4 ${post.likedByMe ? 'fill-rose-400 text-rose-400' : 'text-[var(--hub-muted)]'}`} />
              <span className="tabular-nums">{formatCompactCount(post.likesCount)}</span>
            </button>

            <button
              type="button"
              onClick={() => setCommentsOpen((prev) => !prev)}
              aria-label={`Comments for post by ${post.authorName}`}
              aria-expanded={commentsOpen}
              className="min-h-[36px] px-3 rounded-full flex items-center gap-1.5 text-[13px] font-medium text-slate-200 hover:bg-white/[0.07] border border-transparent transition active:scale-95"
            >
              <MessageCircle className="h-4 w-4 text-[var(--hub-muted)]" />
              <span className="tabular-nums">{post.comments.length}</span>
            </button>

            {onOpenRepost && (
              <button
                type="button"
                onClick={() => onOpenRepost(post)}
                aria-label={repostedByMe ? `Manage repost of ${post.authorName}'s post` : `Repost post by ${post.authorName}`}
                aria-pressed={repostedByMe}
                className={`min-h-[36px] px-3 rounded-full flex items-center gap-1.5 text-[13px] font-medium transition active:scale-95 ${
                  repostedByMe
                    ? 'text-[var(--hub-accent)] bg-[var(--hub-accent)]/14 border border-[var(--hub-accent)]/35 shadow-[0_0_12px_rgba(var(--hub-accent-rgb),0.14)]'
                    : 'text-slate-200 hover:bg-white/[0.07] border border-transparent'
                }`}
              >
                <Repeat2 className={`h-4 w-4 ${repostedByMe ? 'text-[var(--hub-accent)]' : 'text-[var(--hub-muted)]'}`} />
                <span className="tabular-nums">{formatCompactCount(repostsCount)}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onShare(post)}
            aria-label={`Share post by ${post.authorName}`}
            className="min-h-[36px] px-3.5 rounded-full glass-control flex items-center gap-1.5 text-[13px] font-medium text-slate-100"
          >
            <Share2 className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
            <span className="hidden sm:inline">Share</span>
          </button>
        </div>

        {commentsOpen && (
          <div className="pt-3 border-t border-white/[0.08] space-y-3 hub-msg-in">
            {post.comments.length === 0 ? (
              <p className="text-xs text-[var(--hub-muted)]">No comments yet. Start the conversation.</p>
            ) : (
              <ul className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {post.comments.map((comment) => (
                  <li key={comment.id} className="text-sm leading-snug text-slate-200">
                    <span className="font-semibold text-white mr-1.5">
                      @{comment.authorUsername}
                    </span>
                    <span>{comment.text}</span>
                    <span className="ml-2 text-xs text-[var(--hub-muted)] tabular-nums">
                      {formatRelativeTime(comment.createdAtMs)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleSubmitComment} className="flex items-center gap-2">
              <label htmlFor={`comment-${post.id}`} className="sr-only">
                Add a comment
              </label>
              <input
                id={`comment-${post.id}`}
                type="text"
                maxLength={FIELD_LIMITS.commentMax}
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 glass-input rounded-full px-4 py-2 text-sm text-white placeholder:text-slate-400"
              />
              <button
                type="submit"
                aria-label="Send comment"
                disabled={!commentDraft.trim()}
                className="h-10 w-10 rounded-full hub-primary-btn flex items-center justify-center disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
};
