import React, { useMemo, useState } from 'react';
import { Building2, Search as SearchIcon, X } from 'lucide-react';
import type { CollegeHub, PostItem, UserProfile } from '../types/hub';
import { searchEntities } from '../utils/hubLogic';
import { Avatar, ResilientImage } from './GlassUI';

type SearchFilter = 'all' | 'users' | 'posts' | 'colleges';

interface SearchViewProps {
  users: UserProfile[];
  posts: PostItem[];
  colleges: CollegeHub[];
  blockedIds: string[];
  onOpenUser: (userId: string) => void;
  onOpenHub: (hubId: string) => void;
  onOpenPost: (post: PostItem) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  users,
  posts,
  colleges,
  blockedIds,
  onOpenUser,
  onOpenHub,
  onOpenPost,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');

  const results = useMemo(
    () => searchEntities(query, users, posts, colleges, blockedIds),
    [query, users, posts, colleges, blockedIds],
  );

  const showUsers = filter === 'all' || filter === 'users';
  const showColleges = filter === 'all' || filter === 'colleges';
  const showPosts = filter === 'all' || filter === 'posts';

  const totalCount =
    (showUsers ? results.users.length : 0) +
    (showColleges ? results.colleges.length : 0) +
    (showPosts ? results.posts.length : 0);

  return (
    <div className="space-y-5 pb-8 hub-view-enter">
      <div className="space-y-3.5">
        <div className="px-1">
          <p className="text-xs font-medium tracking-wide text-[var(--hub-muted)]">
            Discover people &amp; campuses
          </p>
          <h1 className="mt-0.5 font-[var(--font-display)] text-[28px] font-bold tracking-[-0.03em] text-white">
            Search
          </h1>
        </div>

        <div className="relative">
          <SearchIcon className="h-4 w-4 text-[var(--hub-accent)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
          <label htmlFor="hub-search-input" className="sr-only">
            Search users, posts, and college hubs
          </label>
          <input
            id="hub-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, usernames, posts, or colleges..."
            className="w-full glass-input rounded-full pl-11 pr-11 py-3 text-sm text-white placeholder:text-slate-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full ice-orb-btn flex items-center justify-center text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-full glass-input w-fit overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'users', label: 'Users' },
              { id: 'colleges', label: 'Colleges' },
              { id: 'posts', label: 'Posts' },
            ] as { id: SearchFilter; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                filter === item.id ? 'hub-primary-btn' : 'text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {totalCount === 0 ? (
        <div className="glass-panel rounded-3xl p-8 text-center">
          <p className="text-sm text-slate-300">
            No matching results for &ldquo;{query}&rdquo;. Try another username, caption keyword, or college name.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {showColleges && results.colleges.length > 0 && (
            <section className="glass-panel rounded-[28px] p-4 sm:p-5 space-y-2.5 overflow-hidden">
              <h2 className="text-sm font-semibold text-white">College Hubs</h2>
              <div className="divide-y divide-white/10">
                {results.colleges.map((hub) => (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => onOpenHub(hub.id)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-85 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl hub-primary-btn flex items-center justify-center shrink-0">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{hub.name}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {hub.city} · {hub.verifiedCountLabel}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-sky-300 shrink-0">Open</span>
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
                    onClick={() => onOpenUser(user.uid)}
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
                      <p className="text-xs font-semibold text-sky-200">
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
