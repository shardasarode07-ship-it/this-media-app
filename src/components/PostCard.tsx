import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Copy,
  EyeOff,
  Flag,
  FolderPlus,
  Heart,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Repeat2,
  Send,
  Share2,
  Trash2,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import type { PostComment, PostItem, SavedCollection, UserProfile } from '../types/hub';
import {
  FIELD_LIMITS,
  formatCompactCount,
  formatRelativeTime,
  sanitizeText,
} from '../utils/hubLogic';
import { Avatar, ResilientImage } from './GlassUI';
import { ChamferButton, MicroLabel, PrecisionTileButton } from './GeometricControls';

export interface RepostAttribution {
  repostId: string;
  reposter: UserProfile;
  optionalNote?: string;
  createdAtMs: number;
  isMe: boolean;
}

interface PostCardProps {
  post: PostItem;
  currentUserId?: string;
  variant?: 'featured' | 'standard' | 'text';
  repostsCount?: number;
  repostedByMe?: boolean;
  isSaved?: boolean;
  isFollowingAuthor?: boolean;
  collections?: SavedCollection[];
  repostAttribution?: RepostAttribution;
  onToggleLike: (postId: string, hubId?: string) => void;
  onAddComment: (
    postId: string,
    text: string,
    hubId?: string,
    parentCommentId?: string,
  ) => void;
  onToggleCommentLike?: (postId: string, commentId: string, hubId?: string) => void;
  onEditComment?: (postId: string, commentId: string, text: string, hubId?: string) => void;
  onDeleteComment?: (postId: string, commentId: string, hubId?: string) => void;
  onOpenRepost?: (post: PostItem) => void;
  onToggleSave?: (postId: string) => void;
  onAddToCollection?: (collectionId: string, postId: string) => void;
  onToggleFollow?: (userId: string) => void;
  onHidePost?: (postId: string) => void;
  onDeletePost?: (postId: string, hubId?: string) => void;
  onShare: (post: PostItem) => void;
  onOpenAuthor: (userId: string) => void;
  onReportPost?: (post: PostItem) => void;
  onReportRepost?: (repostId: string, reposterUsername: string) => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  currentUserId,
  variant = 'standard',
  repostsCount = 0,
  repostedByMe = false,
  isSaved = false,
  isFollowingAuthor = false,
  collections = [],
  repostAttribution,
  onToggleLike,
  onAddComment,
  onToggleCommentLike,
  onEditComment,
  onDeleteComment,
  onOpenRepost,
  onToggleSave,
  onAddToCollection,
  onToggleFollow,
  onHidePost,
  onDeletePost,
  onShare,
  onOpenAuthor,
  onReportPost,
  onReportRepost,
}) => {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [replyingTo, setReplyingTo] = useState<PostComment | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentDraft, setEditCommentDraft] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [collectionMenuOpen, setCollectionMenuOpen] = useState(false);
  const [likeBurst, setLikeBurst] = useState(false);
  const lastTapRef = useRef(0);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const colMenuWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen && !collectionMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (menuOpen && menuWrapRef.current && !menuWrapRef.current.contains(target)) {
        setMenuOpen(false);
      }
      if (collectionMenuOpen && colMenuWrapRef.current && !colMenuWrapRef.current.contains(target)) {
        setCollectionMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setCollectionMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, collectionMenuOpen]);

  const isMine = Boolean(currentUserId && post.authorId === currentUserId);

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeText(commentDraft, FIELD_LIMITS.commentMax);
    if (!cleaned) return;
    onAddComment(post.id, cleaned, post.hubId, replyingTo?.id);
    setCommentDraft('');
    setReplyingTo(null);
  };

  const triggerLikeBurst = () => {
    setLikeBurst(true);
    window.setTimeout(() => setLikeBurst(false), 650);
  };

  const handleMediaTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      if (!post.likedByMe) {
        onToggleLike(post.id, post.hubId);
      }
      triggerLikeBurst();
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  const isFeatured =
    variant === 'featured' && post.mediaType === 'image' && Boolean(post.mediaUrl);
  const isTextOnly = variant === 'text' || post.mediaType === 'none';

  const containerClass = isFeatured
    ? 'bg-[#0E1422] border border-white/[0.08] rounded-[16px] overflow-visible transition-colors hover:border-white/[0.14]'
    : isTextOnly
      ? 'bg-[#0E1422] border border-white/[0.08] rounded-[16px] overflow-visible transition-colors hover:border-white/[0.14]'
      : 'bg-[#0E1422] border border-white/[0.08] rounded-[16px] overflow-visible transition-colors hover:border-white/[0.14]';

  const topLevelComments = post.comments.filter((c) => !c.parentCommentId);
  const repliesByParent = new Map<string, PostComment[]>();
  post.comments.forEach((c) => {
    if (!c.parentCommentId) return;
    const arr = repliesByParent.get(c.parentCommentId) ?? [];
    arr.push(c);
    repliesByParent.set(c.parentCommentId, arr);
  });

  return (
    <article className={containerClass}>
      {/* Repost attribution strip */}
      {repostAttribution && (
        <div className="px-4 sm:px-5 pt-3 pb-2 rounded-t-[16px] border-b border-white/[0.08] bg-[#151D30]/60 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <button
              type="button"
              onClick={() => onOpenAuthor(repostAttribution.reposter.uid)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B5CF6] hover:text-[#F3F6FC] transition truncate max-w-full"
            >
              <Repeat2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {repostAttribution.isMe
                  ? 'You reposted'
                  : `${repostAttribution.reposter.displayName} reposted`}
              </span>
              <MicroLabel className="shrink-0">
                · {formatRelativeTime(repostAttribution.createdAtMs)}
              </MicroLabel>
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
                onReportRepost(
                  repostAttribution.repostId,
                  repostAttribution.reposter.username,
                )
              }
              aria-label={`Report repost by ${repostAttribution.reposter.displayName}`}
              className="h-7 w-7 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.08] transition shrink-0"
            >
              <Flag className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {/* Author Row + Contextual More Options Menu */}
      <div
        className={`relative flex items-center justify-between gap-3 ${
          isFeatured ? 'px-5 py-3.5' : 'px-4 py-3 sm:px-5'
        }`}
      >
        <button
          type="button"
          onClick={() => onOpenAuthor(post.authorId)}
          className="flex items-center gap-3 text-left min-w-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF]/50 rounded-xl"
        >
          <Avatar
            initials={post.authorInitials}
            tone={post.authorTone}
            alt={post.authorName}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm leading-tight">
              <span className="font-semibold text-[#F3F6FC] group-hover:text-[#00F0FF] transition-colors truncate tracking-[-0.01em]">
                {post.authorName}
              </span>
              <span className="text-[#8E9BB0]/60" aria-hidden="true">
                ·
              </span>
              <MicroLabel className="shrink-0">
                {formatRelativeTime(post.createdAtMs)}
              </MicroLabel>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#8E9BB0] truncate">
              <span className="truncate">@{post.authorUsername}</span>
              {post.hubName && (
                <>
                  <span className="text-[#8E9BB0]/50" aria-hidden="true">·</span>
                  <MicroLabel tone="violet" className="truncate">
                    {post.hubName}
                  </MicroLabel>
                </>
              )}
            </div>
          </div>
        </button>

        <div ref={menuWrapRef} className="relative flex items-center gap-1.5 shrink-0">
          {onToggleFollow && !isMine && (
            <PrecisionTileButton
              compact
              active={!isFollowingAuthor}
              tone={isFollowingAuthor ? 'neutral' : 'cyan'}
              onClick={() => onToggleFollow(post.authorId)}
              className={`hidden sm:inline-flex px-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] ${
                isFollowingAuthor ? 'text-[#8E9BB0]' : 'text-[#00F0FF]'
              }`}
            >
              {isFollowingAuthor ? 'Following' : 'Follow'}
            </PrecisionTileButton>
          )}
          <PrecisionTileButton
            compact
            tone="neutral"
            shape="square"
            onClick={() => {
              setCollectionMenuOpen(false);
              setMenuOpen((v) => !v);
            }}
            aria-label={`More options for post by ${post.authorName}`}
            aria-expanded={menuOpen}
            className="text-[#8E9BB0] hover:text-[#F3F6FC]"
          >
            <MoreHorizontal className="h-4 w-4" />
          </PrecisionTileButton>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-[calc(100%+6px)] z-30 glass-panel-strong rounded-[12px] p-1.5 min-w-[192px] liquid-modal-in shadow-2xl"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onShare(post);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/[0.08] text-left"
              >
                <Copy className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
                Copy link
              </button>
              {onToggleSave && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleSave(post.id);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/[0.08] text-left"
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${isSaved ? 'fill-[var(--hub-accent)] text-[var(--hub-accent)]' : 'text-slate-300'}`}
                  />
                  {isSaved ? 'Remove from saved' : 'Save post'}
                </button>
              )}
              {onToggleFollow && !isMine && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleFollow(post.authorId);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/[0.08] text-left"
                >
                  {isFollowingAuthor ? (
                    <UserMinus className="h-3.5 w-3.5 text-slate-300" />
                  ) : (
                    <UserPlus className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
                  )}
                  {isFollowingAuthor ? `Unfollow @${post.authorUsername}` : `Follow @${post.authorUsername}`}
                </button>
              )}
              {isMine && onDeletePost && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeletePost(post.id, post.hubId);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-rose-300 hover:bg-rose-500/15 text-left"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete post
                </button>
              )}
              {!isMine && onHidePost && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onHidePost(post.id);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/[0.08] text-left"
                >
                  <EyeOff className="h-3.5 w-3.5 text-slate-300" />
                  Hide post
                </button>
              )}
              {!isMine && onReportPost && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onReportPost(post);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-rose-300 hover:bg-rose-500/15 text-left"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report post
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Edge-to-Edge Media Frame with Double-Tap-to-Like Heart Burst */}
      {post.mediaType === 'image' && post.mediaUrl && (
        <div
          className="relative overflow-hidden bg-[#060913] border-y border-white/[0.08] cursor-pointer select-none"
          onClick={handleMediaTap}
        >
          <ResilientImage
            src={post.mediaUrl}
            alt={post.caption || `Post by ${post.authorName}`}
            aspectClass={isFeatured ? 'aspect-[16/10]' : 'aspect-[4/3]'}
            fallbackLabel={post.authorName}
            className="transition-transform duration-500 ease-out hover:scale-[1.015]"
          />
          {likeBurst && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20"
            >
              <Heart className="h-20 w-20 fill-rose-400 text-rose-400 drop-shadow-[0_0_24px_rgba(251,113,133,0.75)] animate-ping" />
            </div>
          )}
          {isFeatured && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#060913]/65 to-transparent" />
          )}
        </div>
      )}

      {post.mediaType === 'video' && post.mediaUrl && (
        <div className="overflow-hidden bg-[#060913] border-y border-white/[0.08]">
          <video
            src={post.mediaUrl}
            controls
            playsInline
            className="w-full aspect-[4/3] object-cover"
          />
        </div>
      )}

      {/* Caption & Actions */}
      <div
        className={`${
          isFeatured ? 'px-5 py-4 space-y-3.5' : 'px-4 py-3.5 sm:px-5 space-y-3'
        }`}
      >
        {post.isLocalPreviewOnly && (
          <p className="text-xs text-amber-300">
            Local media preview only — not uploaded to cloud storage.
          </p>
        )}

        {post.location && (
          <p className="inline-flex items-center gap-1 text-xs font-medium text-[#8E9BB0]">
            <MapPin className="h-3 w-3 text-[#00F0FF]" />
            {post.location}
          </p>
        )}

        <p
          className={
            isTextOnly
              ? 'font-[var(--font-display)] text-lg sm:text-[19px] leading-relaxed text-[#F3F6FC] tracking-[-0.015em] font-medium py-1 whitespace-pre-wrap'
              : isFeatured
                ? 'text-[15.5px] leading-relaxed text-[#F3F6FC] whitespace-pre-wrap'
                : 'text-[15px] leading-relaxed text-[#F3F6FC]/90 whitespace-pre-wrap'
          }
        >
          {post.caption}
        </p>

        <div className="relative flex items-center justify-between pt-3 border-t border-white/[0.08] gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onToggleLike(post.id, post.hubId)}
              aria-label={
                post.likedByMe
                  ? `Unlike post by ${post.authorName}`
                  : `Like post by ${post.authorName}`
              }
              aria-pressed={post.likedByMe}
              className="hub-act-like min-h-[44px] sm:min-h-[38px] px-3 flex items-center gap-1.5 text-[13px] font-medium text-[#F3F6FC]"
            >
              <Heart
                className={`h-4 w-4 transition-transform ${
                  post.likedByMe
                    ? 'fill-rose-400 text-rose-400 scale-110'
                    : 'text-[#8E9BB0]'
                }`}
              />
              <span className="font-mono text-xs tabular-nums">
                {formatCompactCount(post.likesCount)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCommentsOpen((prev) => !prev)}
              aria-label={`Comments for post by ${post.authorName}`}
              aria-expanded={commentsOpen}
              className="hub-act-comment min-h-[44px] sm:min-h-[38px] px-3 flex items-center gap-1.5 text-[13px] font-medium text-[#F3F6FC]"
            >
              <MessageCircle
                className={`h-4 w-4 ${commentsOpen ? 'text-[#00F0FF]' : 'text-[#8E9BB0]'}`}
              />
              <span className="font-mono text-xs tabular-nums">
                {post.comments.length}
              </span>
            </button>

            {onOpenRepost && (
              <button
                type="button"
                onClick={() => onOpenRepost(post)}
                aria-label={
                  repostedByMe
                    ? `Manage repost of ${post.authorName}'s post`
                    : `Repost post by ${post.authorName}`
                }
                aria-pressed={repostedByMe}
                className="hub-act-repost min-h-[44px] sm:min-h-[38px] px-3 flex items-center gap-1.5 text-[13px] font-medium text-[#F3F6FC]"
              >
                <Repeat2
                  className={`h-4 w-4 ${
                    repostedByMe ? 'text-[#00F0FF]' : 'text-[#8E9BB0]'
                  }`}
                />
                <span className="font-mono text-xs tabular-nums">
                  {formatCompactCount(repostsCount)}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {onToggleSave && (
              <div ref={colMenuWrapRef} className="relative">
                <PrecisionTileButton
                  compact
                  active={isSaved}
                  tone="cyan"
                  shape="square"
                  onClick={() => {
                    if (isSaved && collections.length > 0 && onAddToCollection) {
                      setMenuOpen(false);
                      setCollectionMenuOpen((v) => !v);
                    } else {
                      onToggleSave(post.id);
                    }
                  }}
                  aria-label={isSaved ? 'Saved post options' : 'Save post'}
                  aria-pressed={isSaved}
                >
                  <Bookmark
                    className={`h-4 w-4 ${
                      isSaved
                        ? 'fill-[#00F0FF] text-[#00F0FF]'
                        : 'text-[#8E9BB0]'
                    }`}
                  />
                </PrecisionTileButton>
                {collectionMenuOpen && (
                  <div className="absolute right-0 bottom-[calc(100%+6px)] z-30 glass-panel-strong rounded-[12px] p-1.5 min-w-[186px] liquid-modal-in shadow-2xl">
                    <div className="px-2.5 py-1">
                      <MicroLabel>Collections</MicroLabel>
                    </div>
                    {collections.map((col) => {
                      const inCol = col.postIds.includes(post.id);
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => {
                            onAddToCollection?.(col.id, post.id);
                            setCollectionMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-[#F3F6FC] hover:bg-white/[0.08] text-left"
                        >
                          <span className="truncate flex items-center gap-1.5">
                            <FolderPlus className="h-3 w-3 text-[#8B5CF6] shrink-0" />
                            {col.name}
                          </span>
                          {inCol && (
                            <MicroLabel tone="cyan">Saved</MicroLabel>
                          )}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        onToggleSave(post.id);
                        setCollectionMenuOpen(false);
                      }}
                      className="w-full mt-1 border-t border-white/10 px-2.5 pt-2 pb-1 text-xs text-rose-300 hover:text-rose-200 text-left"
                    >
                      Unsave post
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => onShare(post)}
              aria-label={`Share post by ${post.authorName}`}
              className="hub-act-share min-h-[44px] sm:min-h-[38px] px-3.5 flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#F3F6FC]"
            >
              <Share2 className="h-3.5 w-3.5 text-[#00F0FF]" />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        </div>

        {commentsOpen && (
          <div className="pt-3 border-t border-white/[0.08] space-y-3 hub-msg-in">
            {topLevelComments.length === 0 ? (
              <p className="text-xs text-[var(--hub-muted)]">
                No comments yet. Start the conversation.
              </p>
            ) : (
              <ul className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {topLevelComments.map((comment) => {
                  const replies = repliesByParent.get(comment.id) ?? [];
                  return (
                    <li key={comment.id} className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2 text-sm leading-snug text-slate-200">
                        <div className="min-w-0 flex-1">
                          {editingCommentId === comment.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                maxLength={FIELD_LIMITS.commentMax}
                                value={editCommentDraft}
                                onChange={(e) => setEditCommentDraft(e.target.value)}
                                className="flex-1 glass-input rounded-lg px-2.5 py-1 text-xs text-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const cleaned = sanitizeText(editCommentDraft, FIELD_LIMITS.commentMax);
                                  if (cleaned && onEditComment) {
                                    onEditComment(post.id, comment.id, cleaned, post.hubId);
                                  }
                                  setEditingCommentId(null);
                                  setEditCommentDraft('');
                                }}
                                className="text-xs font-semibold text-[var(--hub-accent)]"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCommentId(null)}
                                className="text-xs text-[var(--hub-muted)]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <span className="font-semibold text-white mr-1.5">
                                @{comment.authorUsername}
                              </span>
                              <span>{comment.text}</span>
                            </>
                          )}
                          <div className="mt-1 flex items-center gap-3 text-[11px] text-[var(--hub-muted)] flex-wrap">
                            <span className="tabular-nums">
                              {formatRelativeTime(comment.createdAtMs)}
                            </span>
                            {onToggleCommentLike && (
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleCommentLike(post.id, comment.id, post.hubId)
                                }
                                className={`hover:text-white transition ${
                                  comment.likedByMe ? 'text-rose-400 font-semibold' : ''
                                }`}
                              >
                                {comment.likedByMe ? 'Liked' : 'Like'}
                                {(comment.likesCount ?? 0) > 0
                                  ? ` (${comment.likesCount})`
                                  : ''}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setReplyingTo(comment)}
                              className="hover:text-[var(--hub-accent)] transition"
                            >
                              Reply
                            </button>
                            {currentUserId === comment.authorId && onEditComment && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCommentId(comment.id);
                                  setEditCommentDraft(comment.text);
                                }}
                                className="hover:text-white inline-flex items-center gap-0.5 transition"
                              >
                                <Pencil className="h-2.5 w-2.5" />
                                Edit
                              </button>
                            )}
                            {currentUserId === comment.authorId && onDeleteComment && (
                              <button
                                type="button"
                                onClick={() => onDeleteComment(post.id, comment.id, post.hubId)}
                                className="hover:text-rose-300 inline-flex items-center gap-0.5 transition"
                              >
                                <Trash2 className="h-2.5 w-2.5" />
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {replies.length > 0 && (
                        <ul className="pl-4 border-l border-white/10 space-y-1.5">
                          {replies.map((reply) => (
                            <li key={reply.id} className="text-xs leading-snug text-slate-300">
                              <span className="font-semibold text-white mr-1.5">
                                @{reply.authorUsername}
                              </span>
                              <span>{reply.text}</span>
                              <span className="ml-2 text-[10.5px] text-[var(--hub-muted)] tabular-nums">
                                {formatRelativeTime(reply.createdAtMs)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {replyingTo && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/[0.05] text-xs text-[var(--hub-accent)]">
                <span>Replying to @{replyingTo.authorUsername}</span>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  className="text-[var(--hub-muted)] hover:text-white"
                >
                  Cancel
                </button>
              </div>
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
                placeholder={
                  replyingTo
                    ? `Reply to @${replyingTo.authorUsername}...`
                    : 'Write a comment...'
                }
                className="flex-1 bg-[#141B2D] border border-white/[0.08] focus:border-[#00F0FF]/50 focus:outline-none rounded-[10px] px-4 py-2.5 text-sm text-[#F3F6FC] placeholder:text-[#8E9BB0]"
              />
              <ChamferButton
                type="submit"
                size="icon"
                variant="primary"
                aria-label="Send comment"
                disabled={!commentDraft.trim()}
              >
                <Send className="h-4 w-4" />
              </ChamferButton>
            </form>
          </div>
        )}
      </div>
    </article>
  );
};
