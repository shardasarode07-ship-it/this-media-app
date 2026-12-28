import React from 'react';
import { Plus } from 'lucide-react';
import type {
  CreateContentMode,
  PostItem,
  RepostRecord,
  SavedCollection,
  StoryItem,
  UserProfile,
} from '../types/hub';
import { countPostReposts, hasUserReposted } from '../utils/hubLogic';
import { Avatar } from './GlassUI';
import { PostCard, type RepostAttribution } from './PostCard';

interface HomeViewProps {
  me: UserProfile;
  stories: StoryItem[];
  posts: PostItem[];
  reposts: RepostRecord[];
  savedPostIds?: string[];
  followingIds?: string[];
  collections?: SavedCollection[];
  feedEntries: {
    key: string;
    post: PostItem;
    repostAttribution?: RepostAttribution;
  }[];
  onOpenStory: (index: number) => void;
  onOpenCreate: (mode: CreateContentMode) => void;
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
  onToggleSave?: (postId: string) => void;
  onAddToCollection?: (collectionId: string, postId: string) => void;
  onToggleFollow?: (userId: string) => void;
  onHidePost?: (postId: string) => void;
  onDeletePost?: (postId: string, hubId?: string) => void;
  onOpenRepost: (post: PostItem) => void;
  onShare: (post: PostItem) => void;
  onOpenAuthor: (userId: string) => void;
  onReportPost: (post: PostItem) => void;
  onReportRepost: (repostId: string, reposterUsername: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  me,
  stories,
  posts,
  reposts,
  savedPostIds = [],
  followingIds = [],
  collections = [],
  feedEntries,
  onOpenStory,
  onOpenCreate,
  onToggleLike,
  onAddComment,
  onToggleCommentLike,
  onEditComment,
  onDeleteComment,
  onToggleSave,
  onAddToCollection,
  onToggleFollow,
  onHidePost,
  onDeletePost,
  onOpenRepost,
  onShare,
  onOpenAuthor,
  onReportPost,
  onReportRepost,
}) => {

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Morning stream' : hour < 18 ? 'Afternoon stream' : 'Tonight on hub';
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  // Pick first image post as editorial feature for asymmetric feed rhythm
  const featuredPostId = posts.find((p) => p.mediaType === 'image' && p.mediaUrl)?.id ?? null;

  return (
    <div className="space-y-8 pb-8 hub-view-enter">
      {/* Editorial Header */}
      <header className="flex items-end justify-between gap-4 px-1 pt-1">
        <div>
          <p className="font-mono text-[11px] font-medium tracking-wide text-[var(--hub-muted)] tabular-nums">
            {todayLabel} · {posts.length} updates
          </p>
          <h1
            className="mt-1 font-[var(--font-display)] text-[30px] sm:text-[38px] font-bold tracking-[-0.04em] leading-[1.02] text-[#F2F4F8]"
            style={{ textWrap: 'balance' }}
          >
            {greeting}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onOpenCreate('post')}
          className="hub-primary-btn px-4 py-2.5 text-xs sm:text-[13px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          New post
        </button>
      </header>

      {/* Open Floating Stories Strip — Editorial Rings with Acid-Lime Add Affordance */}
      <section aria-label="Stories" className="pb-6 border-b border-white/[0.08]">
        <div className="flex items-baseline justify-between px-1 mb-4">
          <h2 className="font-[var(--font-display)] text-[15px] font-semibold text-[#F2F0F5] tracking-tight">
            Stories
          </h2>
          <span className="font-mono text-[11px] text-[var(--hub-muted)] tabular-nums">24h</span>
        </div>

        <div
          className="flex items-start gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-1 pr-6 pl-1"
          style={{
            maskImage: 'linear-gradient(to right, black 92%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to right, black 92%, transparent 100%)',
          }}
        >
          <button
            type="button"
            onClick={() => onOpenCreate('story')}
            className="flex flex-col items-center gap-2 shrink-0 w-[72px] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/50 rounded-xl"
          >
            <div className="relative p-[2.5px] rounded-full border border-dashed border-white/25 group-hover:border-[var(--hub-accent)] transition-colors">
              <Avatar
                initials={me.avatarInitials}
                tone={me.avatarTone}
                alt="Your story"
                size="story"
              />
              <span
                className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-[6px_2px_6px_6px] text-[#05080f] border-2 border-[#080b12] flex items-center justify-center transition-transform group-hover:scale-110"
                style={{ backgroundColor: 'var(--hub-accent-3)' }}
              >
                <Plus className="h-3 w-3 stroke-[2.75]" />
              </span>
            </div>
            <span className="text-[11.5px] font-medium text-[#E0DDE7] truncate w-full text-center">
              Your story
            </span>
          </button>

          {stories.map((story, idx) => (
            <button
              key={story.id}
              type="button"
              onClick={() => onOpenStory(idx)}
              className="flex flex-col items-center gap-2 shrink-0 w-[72px] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/50 rounded-xl transition-transform hover:-translate-y-0.5"
            >
              <Avatar
                initials={story.authorInitials}
                tone={story.authorTone}
                alt={`View ${story.authorName}'s story`}
                size="story"
                ring={story.viewed ? 'viewed' : 'active'}
              />
              <span className="text-[11.5px] text-[#C5C1CE] group-hover:text-white transition-colors truncate w-full text-center">
                {story.authorName.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Asymmetrical Editorial Feed */}
      <section aria-label="Posts feed" className="space-y-6">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="font-[var(--font-display)] text-[15px] font-semibold text-[#F2F4F8] tracking-tight">
            Following
          </h2>
          <span className="font-mono text-[11px] text-[var(--hub-accent-2)]">editorial stream</span>
        </div>

        {feedEntries.length === 0 ? (
          <div className="glass-panel rounded-[20px] p-10 text-center space-y-3">
            <p className="font-[var(--font-display)] text-lg font-semibold text-white">
              Quiet feed right now
            </p>
            <p className="text-sm text-[var(--hub-muted)] max-w-xs mx-auto">
              Share a photo, thought, or campus update to get things moving.
            </p>
            <button
              type="button"
              onClick={() => onOpenCreate('post')}
              className="mt-2 hub-primary-btn px-5 py-2.5 text-sm"
            >
              Create your first post
            </button>
          </div>
        ) : (
          feedEntries.map(({ key, post, repostAttribution }) => {
            const variant =
              !repostAttribution && post.id === featuredPostId
                ? 'featured'
                : post.mediaType === 'none'
                  ? 'text'
                  : 'standard';
            return (
              <PostCard
                key={key}
                post={post}
                currentUserId={me.uid}
                variant={variant}
                repostsCount={countPostReposts(post.id, reposts)}
                repostedByMe={hasUserReposted(me.uid, post.id, reposts)}
                isSaved={savedPostIds.includes(post.id)}
                isFollowingAuthor={followingIds.includes(post.authorId)}
                collections={collections}
                repostAttribution={repostAttribution}
                onToggleLike={onToggleLike}
                onAddComment={onAddComment}
                onToggleCommentLike={onToggleCommentLike}
                onEditComment={onEditComment}
                onDeleteComment={onDeleteComment}
                onToggleSave={onToggleSave}
                onAddToCollection={onAddToCollection}
                onToggleFollow={onToggleFollow}
                onHidePost={onHidePost}
                onDeletePost={onDeletePost}
                onOpenRepost={onOpenRepost}
                onShare={onShare}
                onOpenAuthor={onOpenAuthor}
                onReportPost={onReportPost}
                onReportRepost={onReportRepost}
              />
            );
          })
        )}
      </section>
    </div>
  );
};
