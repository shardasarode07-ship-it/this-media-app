import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type {
  CreateContentMode,
  NoteItem,
  PostItem,
  RepostRecord,
  StoryItem,
  UserProfile,
} from '../types/hub';
import { countPostReposts, formatRelativeTime, hasUserReposted } from '../utils/hubLogic';
import { Avatar } from './GlassUI';
import { PostCard, type RepostAttribution } from './PostCard';

interface HomeViewProps {
  me: UserProfile;
  stories: StoryItem[];
  notes: NoteItem[];
  posts: PostItem[];
  reposts: RepostRecord[];
  feedEntries: {
    key: string;
    post: PostItem;
    repostAttribution?: RepostAttribution;
  }[];
  onOpenStory: (index: number) => void;
  onOpenCreate: (mode: CreateContentMode) => void;
  onToggleLike: (postId: string, hubId?: string) => void;
  onAddComment: (postId: string, text: string, hubId?: string) => void;
  onOpenRepost: (post: PostItem) => void;
  onShare: (post: PostItem) => void;
  onOpenAuthor: (userId: string) => void;
  onReportPost: (post: PostItem) => void;
  onReportRepost: (repostId: string, reposterUsername: string) => void;
}

const NOTE_ACCENTS = [
  'from-[var(--hub-accent)]/15 to-transparent',
  'from-[var(--hub-accent-2)]/18 to-transparent',
  'from-[var(--hub-accent-3)]/15 to-transparent',
];

export const HomeView: React.FC<HomeViewProps> = ({
  me,
  stories,
  notes,
  posts,
  reposts,
  feedEntries,
  onOpenStory,
  onOpenCreate,
  onToggleLike,
  onAddComment,
  onOpenRepost,
  onShare,
  onOpenAuthor,
  onReportPost,
  onReportRepost,
}) => {
  const [selectedNote, setSelectedNote] = useState<NoteItem | null>(null);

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
          <p className="text-xs font-medium tracking-wide text-[var(--hub-muted)]">
            {todayLabel} · {posts.length} updates
          </p>
          <h1
            className="mt-1 font-[var(--font-display)] text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.06] text-white"
            style={{ textWrap: 'balance' }}
          >
            {greeting}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onOpenCreate('post')}
          className="glass-control rounded-full px-4 py-2 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 text-[var(--hub-accent)]" />
          New post
        </button>
      </header>

      {/* Open Floating Stories Strip — Animated Holographic Conic Rings */}
      <section aria-label="Stories" className="pb-6 border-b border-white/10">
        <div className="flex items-baseline justify-between px-1 mb-4">
          <h2 className="font-[var(--font-display)] text-[15px] font-semibold text-white tracking-tight">
            Stories
          </h2>
          <span className="text-xs text-[var(--hub-muted)]">24h moments</span>
        </div>

        <div
          className="flex items-start gap-5 overflow-x-auto no-scrollbar pb-1 pr-6 pl-1"
          style={{
            maskImage: 'linear-gradient(to right, black 92%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to right, black 92%, transparent 100%)',
          }}
        >
          <button
            type="button"
            onClick={() => onOpenCreate('story')}
            className="flex flex-col items-center gap-2 shrink-0 w-[72px] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-2xl"
          >
            <div className="relative p-[2.5px] rounded-full border border-dashed border-white/25 group-hover:border-[var(--hub-accent)] transition-colors">
              <Avatar
                initials={me.avatarInitials}
                tone={me.avatarTone}
                alt="Your story"
                size="story"
              />
              <span
                className="absolute bottom-0 right-0 h-5 w-5 rounded-full text-[var(--hub-primary-ink)] border-2 border-[#070a12] flex items-center justify-center transition-transform group-hover:scale-110"
                style={{ background: 'var(--hub-primary-grad)' }}
              >
                <Plus className="h-3 w-3" />
              </span>
            </div>
            <span className="text-xs font-medium text-slate-200 truncate w-full text-center">
              Your story
            </span>
          </button>

          {stories.map((story, idx) => (
            <button
              key={story.id}
              type="button"
              onClick={() => onOpenStory(idx)}
              className="flex flex-col items-center gap-2 shrink-0 w-[72px] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-2xl transition-transform hover:-translate-y-0.5"
            >
              <Avatar
                initials={story.authorInitials}
                tone={story.authorTone}
                alt={`View ${story.authorName}'s story`}
                size="story"
                ring={story.viewed ? 'viewed' : 'active'}
              />
              <span className="text-xs text-slate-300 group-hover:text-white transition-colors truncate w-full text-center">
                {story.authorName.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Floating Frosted Glass Notes */}
      <section aria-label="24-hour notes" className="space-y-3.5">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="font-[var(--font-display)] text-[15px] font-semibold text-white tracking-tight">
            Notes
          </h2>
          <button
            type="button"
            onClick={() => onOpenCreate('note')}
            className="text-xs font-medium text-[var(--hub-accent)] hover:text-white transition whitespace-nowrap"
          >
            Drop a note
          </button>
        </div>

        <div
          className="flex items-stretch gap-3 overflow-x-auto no-scrollbar py-1 pr-6 pl-1"
          style={{
            maskImage: 'linear-gradient(to right, black 93%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to right, black 93%, transparent 100%)',
          }}
        >
          <button
            type="button"
            onClick={() => onOpenCreate('note')}
            className="shrink-0 w-[168px] rounded-[22px] border border-dashed border-white/18 bg-white/[0.03] hover:bg-white/[0.06] hover:border-[var(--hub-accent)]/45 p-4 text-left flex flex-col justify-between gap-3 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">New note</span>
              <Plus className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
            </div>
            <p className="text-xs text-[var(--hub-muted)] leading-relaxed">
              Share what&rsquo;s on your mind for 24 hours.
            </p>
          </button>

          {notes.map((note, idx) => (
            <button
              key={note.id}
              type="button"
              onClick={() => setSelectedNote(note)}
              className={`shrink-0 w-[212px] rounded-[22px] hub-note-card bg-gradient-to-br ${NOTE_ACCENTS[idx % NOTE_ACCENTS.length]} p-4 text-left flex flex-col justify-between gap-3`}
            >
              <p className="text-[13px] font-medium text-white/95 leading-snug line-clamp-2">
                &ldquo;{note.text}&rdquo;
              </p>
              <div className="flex items-center gap-2 pt-1">
                <Avatar
                  initials={note.authorInitials}
                  tone={note.authorTone}
                  alt={note.authorName}
                  size="xs"
                />
                <span className="text-[11px] text-[var(--hub-muted)] truncate tabular-nums">
                  {note.authorName.split(' ')[0]} · {formatRelativeTime(note.createdAtMs)}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Asymmetrical Editorial Feed */}
      <section aria-label="Posts feed" className="space-y-6">
        <div className="flex items-baseline justify-between px-1 pt-2 border-t border-white/10">
          <h2 className="font-[var(--font-display)] text-[15px] font-semibold text-white tracking-tight">
            Following
          </h2>
          <span className="text-xs text-[var(--hub-muted)]">Curated feed</span>
        </div>

        {feedEntries.length === 0 ? (
          <div className="glass-panel rounded-[26px] p-10 text-center space-y-3">
            <p className="font-[var(--font-display)] text-lg font-semibold text-white">
              Quiet feed right now
            </p>
            <p className="text-sm text-[var(--hub-muted)] max-w-xs mx-auto">
              Share a photo, thought, or campus update to get things moving.
            </p>
            <button
              type="button"
              onClick={() => onOpenCreate('post')}
              className="mt-2 rounded-full hub-primary-btn px-5 py-2.5 text-sm font-semibold"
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
                variant={variant}
                repostsCount={countPostReposts(post.id, reposts)}
                repostedByMe={hasUserReposted(me.uid, post.id, reposts)}
                repostAttribution={repostAttribution}
                onToggleLike={onToggleLike}
                onAddComment={onAddComment}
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

      {selectedNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#04060d]/70 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Note from ${selectedNote.authorName}`}
        >
          <div className="glass-panel-strong liquid-modal-in w-full max-w-sm rounded-[28px] p-6 space-y-5 overflow-hidden">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar
                  initials={selectedNote.authorInitials}
                  tone={selectedNote.authorTone}
                  alt={selectedNote.authorName}
                  size="sm"
                  ring="active"
                />
                <div>
                  <p className="text-sm font-semibold text-white">{selectedNote.authorName}</p>
                  <p className="text-xs text-[var(--hub-muted)] tabular-nums">
                    @{selectedNote.authorUsername} · {formatRelativeTime(selectedNote.createdAtMs)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                aria-label="Close note"
                className="h-9 w-9 rounded-full ice-orb-btn flex items-center justify-center text-slate-200 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="font-[var(--font-display)] text-xl font-medium text-white leading-snug">
              &ldquo;{selectedNote.text}&rdquo;
            </p>
            <p className="text-xs text-[var(--hub-muted)] pt-2 border-t border-white/10">
              Automatically disappears 24 hours after posting.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
