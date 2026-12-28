import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Clock,
  FolderPlus,
  Image as ImageIcon,
  Lock,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { PostItem, ReelItem, StoryItem, UserProfile } from '../../types/hub';
import type { HubEvent, HubRoom, SharedAlbum } from '../../types/v3';
import { computeAchievements } from '../../utils/v3Logic';
import { ResilientImage } from '../GlassUI';

interface MemoriesPanelProps {
  posts: PostItem[];
  stories: StoryItem[];
  currentUserId: string;
}

export const MemoriesPanel: React.FC<MemoriesPanelProps> = ({ posts, stories, currentUserId }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'posts' | 'stories'>('all');

  const entries = useMemo(() => {
    const myPosts = posts
      .filter((p) => p.authorId === currentUserId)
      .map((p) => ({
        id: `p_${p.id}`,
        kind: 'post' as const,
        caption: p.caption,
        mediaUrl: p.mediaType === 'image' ? p.mediaUrl : undefined,
        createdAtMs: p.createdAtMs,
        meta: p.location || p.hubName || 'Post',
      }));
    const myArchivedStories = stories
      .filter((s) => s.authorId === currentUserId && s.archived)
      .map((s) => ({
        id: `s_${s.id}`,
        kind: 'story' as const,
        caption: s.caption,
        mediaUrl: s.mediaUrl,
        createdAtMs: s.createdAtMs,
        meta: 'Archived story',
      }));

    const q = query.trim().toLowerCase();
    return [...myPosts, ...myArchivedStories]
      .filter((item) => (filter === 'all' ? true : filter === 'posts' ? item.kind === 'post' : item.kind === 'story'))
      .filter((item) => (!q ? true : item.caption.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q)))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [posts, stories, currentUserId, query, filter]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof entries>();
    for (const entry of entries) {
      const d = new Date(entry.createdAtMs);
      const label = d.toLocaleString('en-US', { month: 'long', year: 'numeric' });
      const list = map.get(label) ?? [];
      list.push(entry);
      map.set(label, list);
    }
    return Array.from(map.entries());
  }, [entries]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-[var(--font-display)] text-lg font-bold text-white">HUB Memories</h2>
        <p className="text-xs text-[var(--hub-muted)]">
          Timeline built strictly from your actual posts and archived stories. Private items never auto-publish.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="h-3.5 w-3.5 text-[var(--hub-accent)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by caption or location..."
            className="w-full glass-input rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500"
          />
        </div>
        <div className="inline-flex items-center gap-1 p-1 hub-seg-track">
          {(['all', 'posts', 'stories'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilter(mode)}
              className={`px-2.5 py-1 text-xs font-semibold capitalize transition-[transform,filter] duration-100 ${
                filter === mode ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {grouped.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center space-y-2">
          <Clock className="h-6 w-6 text-[var(--hub-accent)] mx-auto" />
          <p className="text-sm font-semibold text-white">No memories to show yet</p>
          <p className="text-xs text-[var(--hub-muted)] max-w-xs mx-auto">
            Your published posts and archived stories will automatically organize here by month and year.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([monthLabel, items]) => (
            <section key={monthLabel} className="space-y-2.5">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[var(--hub-accent)] px-0.5">
                {monthLabel}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {items.map((item) => (
                  <article key={item.id} className="rounded-[18px] bg-[#0e1119]/95 border border-white/[0.08] overflow-hidden">
                    {item.mediaUrl && (
                      <ResilientImage
                        src={item.mediaUrl}
                        alt={item.caption}
                        aspectClass="aspect-[16/10]"
                        fallbackLabel={item.meta}
                      />
                    )}
                    <div className="p-3.5 space-y-1">
                      <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-muted)]">
                        {item.meta}
                      </span>
                      <p className="text-xs text-[#E8E6EE] line-clamp-3 leading-relaxed">
                        {item.caption || 'Untitled memory'}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

interface SharedAlbumsPanelProps {
  albums: SharedAlbum[];
  currentUser: UserProfile;
  onCreateAlbum: (title: string, description: string, isPrivate: boolean) => void;
  onAddAlbumItem: (albumId: string, caption: string, tone: string) => void;
  onDeleteAlbumItem: (albumId: string, itemId: string) => void;
  onDeleteAlbum: (albumId: string) => void;
}

const ALBUM_TONES = [
  'from-cyan-500/30 to-indigo-950',
  'from-violet-500/30 to-fuchsia-950',
  'from-emerald-500/30 to-slate-950',
  'from-amber-500/30 to-rose-950',
];

export const SharedAlbumsPanel: React.FC<SharedAlbumsPanelProps> = ({
  albums,
  currentUser,
  onCreateAlbum,
  onAddAlbumItem,
  onDeleteAlbumItem,
  onDeleteAlbum,
}) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(true);
  const [captionDrafts, setCaptionDrafts] = useState<Record<string, string>>({});
  const [albumError, setAlbumError] = useState('');
  const [confirmDeleteAlbumId, setConfirmDeleteAlbumId] = useState<string | null>(null);

  useEffect(() => {
    if (!createOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreateOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-bold text-white">Shared Albums</h2>
          <p className="text-xs text-[var(--hub-muted)]">
            Collaborative memory collections. Private albums stay private to owner and contributors.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-3.5 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <FolderPlus className="h-3.5 w-3.5" />
          New album
        </button>
      </div>

      {albums.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center space-y-2.5">
          <ImageIcon className="h-6 w-6 text-[var(--hub-accent)] mx-auto" />
          <p className="text-sm font-semibold text-white">No shared albums yet</p>
          <p className="text-xs text-[var(--hub-muted)] max-w-xs mx-auto">
            Create an album for a campus trip, fest, or project team.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {albums.map((album) => {
            const isOwner = album.ownerId === currentUser.uid;
            return (
              <section key={album.id} className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {album.isPrivate && <Lock className="h-3 w-3 text-violet-300" />}
                      <h3 className="font-[var(--font-display)] text-base font-bold text-white">{album.title}</h3>
                    </div>
                    {album.description && (
                      <p className="text-xs text-[var(--hub-muted)] mt-0.5">{album.description}</p>
                    )}
                  </div>
                  {isOwner && (
                    confirmDeleteAlbumId === album.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteAlbum(album.id);
                            setConfirmDeleteAlbumId(null);
                          }}
                          className="text-[11px] font-semibold text-rose-300 hover:text-rose-200"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAlbumId(null)}
                          className="text-[11px] text-[var(--hub-muted)] hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAlbumId(album.id)}
                        aria-label={`Delete album ${album.title}`}
                        className="h-8 w-8 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )
                  )}
                </div>

                {album.items.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {album.items.map((item) => (
                      <div key={item.id} className={`relative rounded-xl p-3 bg-gradient-to-br ${item.tone} border border-white/[0.08] min-h-[88px] flex flex-col justify-between`}>
                        <p className="text-xs text-white leading-snug line-clamp-3">{item.caption}</p>
                        <div className="flex items-center justify-between gap-1 pt-2">
                          <span className="text-[10px] font-mono text-slate-300 truncate">{item.contributorName}</span>
                          {(isOwner || item.contributorId === currentUser.uid) && (
                            <button
                              type="button"
                              onClick={() => onDeleteAlbumItem(album.id, item.id)}
                              aria-label="Remove album entry"
                              className="text-slate-300 hover:text-rose-300"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = (captionDrafts[album.id] || '').trim();
                    if (!text) return;
                    const tone = ALBUM_TONES[album.items.length % ALBUM_TONES.length];
                    onAddAlbumItem(album.id, text, tone);
                    setCaptionDrafts((prev) => ({ ...prev, [album.id]: '' }));
                  }}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={captionDrafts[album.id] || ''}
                    onChange={(e) => setCaptionDrafts((prev) => ({ ...prev, [album.id]: e.target.value }))}
                    placeholder="Add a captioned memory note..."
                    className="flex-1 glass-input rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                  <button type="submit" className="px-3 py-2 glass-control text-xs font-semibold text-white inline-flex items-center gap-1">
                    <Plus className="h-3 w-3" />
                    Add
                  </button>
                </form>
              </section>
            );
          })}
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030710]/75 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create shared album"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full max-w-md rounded-[26px] p-5 space-y-4 max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-[var(--font-display)] text-lg font-bold text-white">Create album</h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close create album" className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim()) {
                  setAlbumError('Enter an album title.');
                  return;
                }
                onCreateAlbum(title.trim().slice(0, 60), description.trim().slice(0, 200), isPrivate);
                setTitle('');
                setDescription('');
                setAlbumError('');
                setCreateOpen(false);
              }}
              className="space-y-3"
            >
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Album title"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description (optional)"
                className="w-full glass-input rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500"
              />
              <label className="flex items-center gap-2 text-xs text-[#D8D5E0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="accent-[var(--hub-accent)]"
                />
                Private album (contributors only)
              </label>
              {albumError && <p role="alert" className="text-xs font-medium text-rose-300">{albumError}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 glass-control text-xs font-semibold text-[#D8D5E0]">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 hub-primary-btn text-xs font-semibold">
                  Create album
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface InsightsPanelProps {
  currentUser: UserProfile;
  posts: PostItem[];
  reels: ReelItem[];
  stories: StoryItem[];
  events: HubEvent[];
  rooms: HubRoom[];
  albums: SharedAlbum[];
  savedPostCount: number;
}

export const InsightsPanel: React.FC<InsightsPanelProps> = ({
  currentUser,
  posts,
  reels,
  stories,
  events,
  rooms,
  albums,
  savedPostCount,
}) => {
  const myPosts = posts.filter((p) => p.authorId === currentUser.uid);
  const myReels = reels.filter((r) => r.authorId === currentUser.uid);
  const totalLikes = myPosts.reduce((sum, p) => sum + p.likesCount, 0) + myReels.reduce((sum, r) => sum + r.likesCount, 0);
  const totalComments = myPosts.reduce((sum, p) => sum + p.comments.length, 0) + myReels.reduce((sum, r) => sum + r.comments.length, 0);
  const myCommentsWritten =
    posts.reduce(
      (sum, p) => sum + p.comments.filter((c) => c.authorId === currentUser.uid).length,
      0,
    ) +
    reels.reduce(
      (sum, r) => sum + r.comments.filter((c) => c.authorId === currentUser.uid).length,
      0,
    );
  const myEventsCreated = events.filter((e) => e.organizerId === currentUser.uid).length;
  const myEventsAttending = events.filter((e) => e.goingIds.includes(currentUser.uid)).length;
  const myRoomsJoined = rooms.filter((r) => r.memberIds.includes(currentUser.uid)).length;
  const myStoriesShared = stories.filter((s) => s.authorId === currentUser.uid).length;
  const myAlbumsCreated = albums.filter((a) => a.ownerId === currentUser.uid).length;

  const achievements = computeAchievements({
    postsCreated: myPosts.length,
    commentsWritten: myCommentsWritten,
    eventsCreated: myEventsCreated,
    eventsAttending: myEventsAttending,
    roomsJoined: myRoomsJoined,
    storiesShared: myStoriesShared,
    albumsCreated: myAlbumsCreated,
  });

  const realStats = [
    { label: 'Your posts', value: String(myPosts.length) },
    { label: 'Your reels', value: String(myReels.length) },
    { label: 'Likes on your content', value: String(totalLikes) },
    { label: 'Comments received', value: String(totalComments) },
    { label: 'Saved posts', value: String(savedPostCount) },
    { label: 'Events attending', value: String(myEventsAttending) },
  ];

  const unavailableMetrics = [
    { label: 'Impressions & reach', reason: 'Requires server-side event tracking' },
    { label: 'Follower growth history', reason: 'Requires daily server snapshots' },
    { label: 'Shares & external clicks', reason: 'Not recorded by current backend' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-[var(--font-display)] text-lg font-bold text-white">HUB Insights &amp; Achievements</h2>
        <p className="text-xs text-[var(--hub-muted)]">
          Computed strictly from your real account activity. Unavailable server metrics are labeled honestly.
        </p>
      </div>

      <section className="space-y-2.5">
        <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--hub-accent)] inline-flex items-center gap-1.5">
          <BarChart3 className="h-3.5 w-3.5" />
          Real counts
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {realStats.map((stat) => (
            <div key={stat.label} className="rounded-[18px] bg-[#0e1119]/95 border border-white/[0.08] p-4">
              <div className="font-[var(--font-display)] text-2xl font-bold text-white tabular-nums">
                {stat.value}
              </div>
              <div className="text-[11.5px] text-[var(--hub-muted)] mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="rounded-[18px] bg-[#0e1119]/92 border border-white/[0.07] p-4 space-y-2">
          <p className="text-xs font-semibold text-white">Unavailable server metrics</p>
          <div className="divide-y divide-white/[0.06]">
            {unavailableMetrics.map((m) => (
              <div key={m.label} className="py-2 flex items-center justify-between gap-3 text-xs">
                <span className="text-[#C5C1CE]">{m.label}</span>
                <span className="font-mono text-[11px] text-amber-300/90 shrink-0">Unavailable</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-2.5">
        <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--hub-accent)] inline-flex items-center gap-1.5">
          <Award className="h-3.5 w-3.5" />
          Participation achievements
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {achievements.map((ach) => {
            const pct = Math.min(100, Math.round((ach.current / ach.target) * 100));
            return (
              <div key={ach.id} className="rounded-[18px] bg-[#0e1119]/95 border border-white/[0.08] p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-white">{ach.title}</p>
                    <p className="text-[11.5px] text-[var(--hub-muted)] mt-0.5">{ach.description}</p>
                  </div>
                  <span
                    className={`font-mono text-[10.5px] uppercase tracking-wider shrink-0 ${
                      ach.unlocked ? 'text-emerald-300' : 'text-[var(--hub-muted)]'
                    }`}
                  >
                    {ach.unlocked ? 'Unlocked' : `${Math.min(ach.current, ach.target)}/${ach.target}`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      ach.unlocked ? 'bg-emerald-400' : 'bg-[var(--hub-accent)]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
