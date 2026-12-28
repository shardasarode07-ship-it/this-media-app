import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  Calendar,
  Clock,
  Compass,
  FolderOpen,
  Hash,
  History,
  Images,
  MessageSquare,
  Play,
  Search as SearchIcon,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { CollegeHub, PostItem, ReelItem, UserProfile } from '../types/hub';
import type { DiscoverSectionId } from '../types/v4';
import { extractHashtags, searchEntities } from '../utils/hubLogic';
import { Avatar, ResilientImage } from './GlassUI';

type SearchFilter = 'all' | 'users' | 'colleges' | 'posts' | 'reels' | 'hashtags';

const RECENT_SEARCHES_KEY = 'hub_recent_searches_v1';

interface SearchViewProps {
  users: UserProfile[];
  posts: PostItem[];
  reels: ReelItem[];
  colleges: CollegeHub[];
  blockedIds: string[];
  onOpenUser: (userId: string) => void;
  onOpenHub: (hubId: string) => void;
  onOpenPost: (post: PostItem) => void;
  onOpenReel: (reel: ReelItem) => void;
  onOpenV3?: (section: DiscoverSectionId) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  users,
  posts,
  reels,
  colleges,
  blockedIds,
  onOpenUser,
  onOpenHub,
  onOpenPost,
  onOpenReel,
  onOpenV3,
}) => {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string').slice(0, 6) : [];
    } catch {
      return [];
    }
  });

  // Lightweight debounce for snappy responsive filtering
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query), 140);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(recentSearches));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentSearches]);

  const recordRecent = (raw: string) => {
    const clean = raw.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => [clean, ...prev.filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 6));
  };

  const results = useMemo(
    () => searchEntities(debouncedQuery, users, posts, colleges, blockedIds),
    [debouncedQuery, users, posts, colleges, blockedIds],
  );

  const visibleReels = useMemo(() => {
    const blockedSet = new Set(blockedIds);
    const q = debouncedQuery.trim().toLowerCase();
    return reels.filter((r) => {
      if (blockedSet.has(r.authorId)) return false;
      if (!q) return true;
      return (
        r.caption.toLowerCase().includes(q) ||
        r.authorUsername.toLowerCase().includes(q) ||
        r.authorName.toLowerCase().includes(q)
      );
    });
  }, [reels, blockedIds, debouncedQuery]);

  const hashtags = useMemo(() => {
    const blockedSet = new Set(blockedIds);
    const allTags = extractHashtags([
      ...posts.filter((p) => !blockedSet.has(p.authorId)).map((p) => p.caption),
      ...reels.filter((r) => !blockedSet.has(r.authorId)).map((r) => r.caption),
    ]);
    const q = debouncedQuery.trim().toLowerCase().replace(/^#/, '');
    if (!q) return allTags;
    return allTags.filter((t) => t.tag.includes(q));
  }, [posts, reels, blockedIds, debouncedQuery]);

  const showUsers = filter === 'all' || filter === 'users';
  const showColleges = filter === 'all' || filter === 'colleges';
  const showPosts = filter === 'all' || filter === 'posts';
  const showReels = filter === 'all' || filter === 'reels';
  const showHashtags = filter === 'hashtags' || (filter === 'all' && hashtags.length > 0 && Boolean(debouncedQuery.trim()));

  const totalCount =
    (showUsers ? results.users.length : 0) +
    (showColleges ? results.colleges.length : 0) +
    (showPosts ? results.posts.length : 0) +
    (showReels ? visibleReels.length : 0) +
    (showHashtags ? hashtags.length : 0);

  return (
    <div className="space-y-5 pb-8 hub-view-enter">
      <div className="space-y-3.5">
        <div className="px-1">
          <p className="text-xs font-medium tracking-wide text-[var(--hub-muted)]">
            Discover people, campuses, reels &amp; tags
          </p>
          <h1 className="mt-0.5 font-[var(--font-display)] text-[28px] font-bold tracking-[-0.03em] text-white">
            Search
          </h1>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            recordRecent(query);
          }}
          className="relative"
        >
          <SearchIcon className="h-4 w-4 text-[var(--hub-accent)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
          <label htmlFor="hub-search-input" className="sr-only">
            Search users, posts, reels, hashtags, and college hubs
          </label>
          <input
            id="hub-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, hubs, reels, #tags..."
            className="w-full glass-input rounded-[14px_6px_14px_14px] pl-11 pr-11 py-3 text-sm text-[#F2F0F5] placeholder:text-[#8E8A98]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 ice-orb-btn flex items-center justify-center text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </form>

        {/* Recent searches */}
        {!query.trim() && recentSearches.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap px-0.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--hub-muted)] mr-1">
              <Clock className="h-3 w-3" />
              Recent
            </span>
            {recentSearches.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setQuery(item)}
                className="px-2.5 py-1 rounded-[8px_3px_8px_3px] bg-white/[0.05] border border-white/10 text-xs text-slate-200 hover:border-[var(--hub-accent)]/40 transition"
              >
                {item}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setRecentSearches([])}
              aria-label="Clear recent searches"
              className="ml-auto inline-flex items-center gap-1 text-[11px] text-[var(--hub-muted)] hover:text-rose-300 transition"
            >
              <Trash2 className="h-3 w-3" />
              Clear
            </button>
          </div>
        )}

        <div className="flex items-center gap-1 p-1 hub-seg-track overflow-x-auto no-scrollbar max-w-full">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'users', label: 'People' },
              { id: 'colleges', label: 'Colleges' },
              { id: 'posts', label: 'Posts' },
              { id: 'reels', label: 'Reels' },
              { id: 'hashtags', label: 'Hashtags' },
            ] as { id: SearchFilter; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-2 sm:px-3 py-1.5 text-[11.5px] sm:text-[13px] font-semibold transition-[transform,filter] duration-100 whitespace-nowrap shrink-0 ${
                filter === item.id ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {onOpenV3 && !debouncedQuery.trim() && (
        <section aria-label="Explore HUB Ecosystem" className="space-y-2 px-0.5">
          <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-accent)]">
            HUB Generation Ecosystem
          </p>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: 'pulse', label: 'Pulse', icon: Zap },
                { id: 'legacy', label: 'Legacy', icon: History },
                { id: 'circle', label: 'Circle', icon: Users },
                { id: 'daily_drop', label: 'Daily Drop', icon: Sparkles },
                { id: 'spotlight', label: 'Spotlight', icon: Star },
                { id: 'time_capsule', label: 'Capsule', icon: Clock },
                { id: 'match', label: 'Match', icon: Users },
                { id: 'radar', label: 'Radar', icon: Compass },
                { id: 'events', label: 'Events', icon: Calendar },
                { id: 'rooms', label: 'Rooms', icon: MessageSquare },
                { id: 'confessions', label: 'Confessions', icon: Shield },
                { id: 'battles', label: 'Battles', icon: Trophy },
                { id: 'memories', label: 'Memories', icon: Images },
                { id: 'albums', label: 'Albums', icon: FolderOpen },
                { id: 'insights', label: 'Insights', icon: BarChart3 },
              ] as { id: DiscoverSectionId; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onOpenV3(id)}
                className="glass-control px-3 py-1.5 text-xs font-semibold text-[#E8E6EE] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Icon className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
                {label}
              </button>
            ))}
          </div>
        </section>
      )}

      {totalCount === 0 ? (
        <div className="glass-panel rounded-[20px] p-8 text-center">
          <p className="text-sm text-[#C5C1CE]">
            No matching results{debouncedQuery ? ` for “${debouncedQuery}”` : ''}. Try another username, caption keyword, #tag, or college name.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {showHashtags && hashtags.length > 0 && (
            <section className="glass-panel rounded-[20px] p-4 sm:p-5 space-y-2.5">
              <h2 className="font-[var(--font-display)] text-sm font-semibold text-[#F2F0F5]">
                Hashtags
              </h2>
              <div className="flex flex-wrap gap-2">
                {hashtags.map(({ tag, count }) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setQuery(`#${tag}`);
                      recordRecent(`#${tag}`);
                    }}
                    className="glass-control px-3 py-1.5 text-xs font-medium text-white inline-flex items-center gap-1.5"
                  >
                    <Hash className="h-3 w-3 text-[var(--hub-accent)]" />
                    <span>{tag}</span>
                    <span className="font-mono text-[10.5px] text-[var(--hub-muted)]">{count}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {showColleges && results.colleges.length > 0 && (
            <section className="glass-panel rounded-[20px] p-4 sm:p-5 space-y-2.5 overflow-hidden">
              <h2 className="font-[var(--font-display)] text-sm font-semibold text-[#F2F0F5]">College Hubs</h2>
              <div className="divide-y divide-white/[0.08]">
                {results.colleges.map((hub) => (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => {
                      recordRecent(query || hub.shortName);
                      onOpenHub(hub.id);
                    }}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-85 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 ice-orb-btn flex items-center justify-center shrink-0 text-[var(--hub-accent)]">
                        <Building2 className="h-[18px] w-[18px]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F2F0F5] truncate">{hub.name}</p>
                        <p className="text-xs text-[var(--hub-muted)] truncate">
                          {hub.city} · {hub.verifiedCountLabel}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[var(--hub-accent)] shrink-0">Open</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {showUsers && results.users.length > 0 && (
            <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-2.5">
              <h2 className="text-sm font-semibold text-white">People</h2>
              <div className="divide-y divide-white/10">
                {results.users.map((user) => (
                  <button
                    key={user.uid}
                    type="button"
                    onClick={() => {
                      recordRecent(query || user.displayName);
                      onOpenUser(user.uid);
                    }}
                    className="w-full py-3 flex items-center gap-3 text-left hover:opacity-85 transition"
                  >
                    <Avatar
                      initials={user.avatarInitials}
                      tone={user.avatarTone}
                      alt={user.displayName}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {user.displayName}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        @{user.username}
                        {user.collegeName ? ` · ${user.collegeName}` : ''}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {showReels && visibleReels.length > 0 && (
            <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white">Reels</h2>
              <div className="grid grid-cols-3 gap-2">
                {visibleReels.slice(0, filter === 'reels' ? 24 : 6).map((reel) => (
                  <button
                    key={reel.id}
                    type="button"
                    onClick={() => onOpenReel(reel)}
                    className="relative aspect-[9/16] rounded-xl overflow-hidden bg-[#0c1018] border border-white/10 text-left group"
                  >
                    <ResilientImage
                      src={reel.mediaUrl}
                      alt={reel.caption}
                      aspectClass="aspect-[9/16]"
                      fallbackLabel={reel.authorName}
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <span className="absolute bottom-2 left-2 right-2 flex items-center gap-1 text-[11px] font-medium text-white truncate">
                      <Play className="h-3 w-3 fill-current text-[var(--hub-accent)] shrink-0" />
                      <span className="truncate">@{reel.authorUsername}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {showPosts && results.posts.length > 0 && (
            <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white">Posts</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {results.posts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => onOpenPost(post)}
                    className="rounded-2xl overflow-hidden glass-control text-left"
                  >
                    {post.mediaType === 'image' && post.mediaUrl && (
                      <ResilientImage
                        src={post.mediaUrl}
                        alt={post.caption}
                        aspectClass="aspect-[16/10]"
                        fallbackLabel={post.authorName}
                      />
                    )}
                    <div className="p-3 space-y-1">
                      <p className="text-xs font-semibold text-[var(--hub-accent)]">
                        @{post.authorUsername}
                      </p>
                      <p className="text-xs text-slate-300 line-clamp-2">{post.caption}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
