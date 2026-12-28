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
import { ChamferButton, MicroLabel } from './GeometricControls';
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
          <MicroLabel className="block">
            {todayLabel} · {posts.length} updates
          </MicroLabel>
          <h1
            className="mt-1 font-[var(--font-display)] text-[30px] sm:text-[38px] font-bold tracking-[-0.02em] leading-[1.04] text-[#F3F6FC]"
            style={{ textWrap: 'balance' }}
          >
            {greeting}
          </h1>
        </div>

        <ChamferButton
          variant="primary"
          size="sm"
          onClick={() => onOpenCreate('post')}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          New post
        </ChamferButton>
      </header>

      {/* Open Floating Stories Strip — Precision Neon Rings with Acid-Lime Add Tile */}
      <section aria-label="Stories" className="pb-6 border-b border-white/[0.08]">
        <div className="flex items-baseline justify-between px-1 mb-4">
          <h2 className="font-[var(--font-display)] text-[15px] font-semibold text-[#F3F6FC] tracking-[-0.02em]">
            Stories
          </h2>
          <MicroLabel>24h live</MicroLabel>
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
            className="flex flex-col items-center gap-2 shrink-0 w-[72px] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF]/55 rounded-xl"
          >
            <div className="relative p-[2.5px] rounded-full border border-dashed border-white/20 group-hover:border-[#00F0FF] transition-colors bg-[#060913]">
              <Avatar
                initials={me.avatarInitials}
                tone={me.avatarTone}
                alt="Your story"
                size="story"
              />
              <span
                className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-[5px_2px_5px_5px] text-[#060913] border-2 border-[#060913] flex items-center justify-center transition-transform group-hover:scale-110"
                style={{ backgroundColor: '#C8FF00' }}
              >
                <Plus className="h-3 w-3 stroke-[2.75]" />
              </span>
            </div>
            <span className="text-[11.5px] font-medium text-[#F3F6FC] truncate w-full text-center">
              Your story
            </span>
          </button>

          {stories.map((story, idx) => (
            <button
              key={story.id}
              type="button"
              onClick={() => onOpenStory(idx)}
              className="flex flex-col items-center gap-2 shrink-0 w-[72px] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF]/55 rounded-xl transition-transform hover:-translate-y-0.5"
            >
              <Avatar
                initials={story.authorInitials}
                tone={story.authorTone}
                alt={`View ${story.authorName}'s story`}
                size="story"
                ring={story.viewed ? 'viewed' : 'active'}
              />
              <span
                className={`text-[11.5px] transition-colors truncate w-full text-center ${
                  story.viewed
                    ? 'text-[#8E9BB0] group-hover:text-[#F3F6FC]'
                    : 'text-[#F3F6FC] font-medium group-hover:text-[#00F0FF]'
                }`}
              >
                {story.authorName.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Asymmetrical Editorial Feed */}
      <section aria-label="Posts feed" className="space-y-6">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="font-[var(--font-display)] text-[15px] font-semibold text-[#F3F6FC] tracking-[-0.02em]">
            Following
          </h2>
          <MicroLabel tone="violet">editorial stream</MicroLabel>
        </div>

        {feedEntries.length === 0 ? (
          <div className="bg-[#0E1422] border border-white/[0.08] rounded-[16px] p-10 text-center space-y-3">
            <p className="font-[var(--font-display)] text-lg font-semibold tracking-[-0.02em] text-[#F3F6FC]">
              Quiet feed right now
            </p>
            <p className="text-sm text-[#8E9BB0] max-w-xs mx-auto">
              Share a photo, thought, or campus update to get things moving.
            </p>
            <div className="pt-2 flex justify-center">
              <ChamferButton
                variant="primary"
                size="md"
                onClick={() => onOpenCreate('post')}
              >
                Create your first post
              </ChamferButton>
            </div>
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
