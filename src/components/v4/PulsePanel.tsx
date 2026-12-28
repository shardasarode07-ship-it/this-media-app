import React, { useMemo, useState } from 'react';
import { Calendar, EyeOff, Hash, RotateCcw, Sparkles, Zap } from 'lucide-react';
import type { CollegeHub, PostItem, ReelItem, UserProfile } from '../../types/hub';
import type { HubEvent } from '../../types/v3';
import { computeRealPulseTopics } from '../../utils/v4Logic';

type PulseFilter = 'for_you' | 'following' | 'my_college' | 'events' | 'topics';

interface PulsePanelProps {
  currentUser: UserProfile;
  posts: PostItem[];
  reels: ReelItem[];
  hubs: CollegeHub[];
  events: HubEvent[];
  followingIds: string[];
  hiddenTopics: string[];
  onHideTopic: (topic: string) => void;
  onResetHiddenTopics: () => void;
  onOpenPost: (post: PostItem) => void;
  onOpenEvents: () => void;
}

export const PulsePanel: React.FC<PulsePanelProps> = ({
  currentUser,
  posts,
  reels,
  hubs,
  events,
  followingIds,
  hiddenTopics,
  onHideTopic,
  onResetHiddenTopics,
  onOpenPost,
  onOpenEvents,
}) => {
  const [filter, setFilter] = useState<PulseFilter>('for_you');

  const topics = useMemo(
    () => computeRealPulseTopics(posts, reels, hiddenTopics),
    [posts, reels, hiddenTopics],
  );

  const feedItems = useMemo(() => {
    const hiddenSet = new Set(hiddenTopics.map((t) => t.toLowerCase()));
    const hasHiddenHashtag = (text: string) => {
      if (hiddenSet.size === 0) return false;
      const matches = text.toLowerCase().matchAll(/#([a-z0-9_]{2,32})/g);
      for (const m of matches) {
        if (hiddenSet.has(m[1])) return true;
      }
      return false;
    };
    const visible = posts.filter((p) => !hasHiddenHashtag(p.caption));
    if (filter === 'following') {
      const followSet = new Set(followingIds);
      return visible.filter((p) => followSet.has(p.authorId) || p.authorId === currentUser.uid);
    }
    if (filter === 'my_college') {
      const myCollegeIds = new Set(
        hubs
          .filter(
            (h) =>
              h.name === currentUser.collegeName ||
              h.myStatus === 'verified' ||
              h.members.some((m) => m.userId === currentUser.uid && m.status === 'verified'),
          )
          .map((h) => h.id),
      );
      return visible.filter((p) => p.hubId && myCollegeIds.has(p.hubId));
    }
    return [...visible].sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [posts, hiddenTopics, filter, followingIds, currentUser, hubs]);

  const activeEvents = useMemo(() => events.filter((e) => e.status === 'active'), [events]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-bold text-white flex items-center gap-2">
            <Zap className="h-4 w-4 text-[var(--hub-accent)]" />
            HUB Pulse
          </h2>
          <p className="text-xs text-[var(--hub-muted)]">
            What’s happening now — powered strictly by real posts, events &amp; topics. Zero fabricated rankings.
          </p>
        </div>
        {hiddenTopics.length > 0 && (
          <button
            type="button"
            onClick={onResetHiddenTopics}
            className="glass-control px-3 py-1.5 text-[11px] font-semibold text-[#D8D5E0] inline-flex items-center gap-1"
          >
            <RotateCcw className="h-3 w-3" />
            Restore {hiddenTopics.length} hidden
          </button>
        )}
      </div>

      <div className="flex items-center gap-1 p-1 hub-seg-track overflow-x-auto no-scrollbar max-w-full">
        {(
          [
            { id: 'for_you', label: 'For You' },
            { id: 'following', label: 'Following' },
            { id: 'my_college', label: 'My College' },
            { id: 'events', label: 'Events' },
            { id: 'topics', label: 'Topics' },
          ] as { id: PulseFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-[transform,filter] duration-100 whitespace-nowrap shrink-0 ${
              filter === tab.id ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filter === 'topics' ? (
        topics.length === 0 ? (
          <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center text-xs text-[var(--hub-muted)]">
            No public #hashtags in active posts yet (or all are hidden).
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {topics.map((t) => (
              <div key={t.topic} className="rounded-[18px] bg-[#0e1119]/95 border border-white/[0.08] px-4 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Hash className="h-4 w-4 text-[var(--hub-accent)] shrink-0" />
                  <span className="text-sm font-semibold text-white truncate">{t.topic}</span>
                  <span className="font-mono text-[11px] text-[var(--hub-muted)] tabular-nums">
                    {t.count} {t.count === 1 ? 'post' : 'posts'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onHideTopic(t.topic)}
                  aria-label={`Hide topic ${t.topic}`}
                  className="h-7 w-7 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-white"
                >
                  <EyeOff className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )
      ) : filter === 'events' ? (
        activeEvents.length === 0 ? (
          <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center space-y-2.5">
            <Calendar className="h-6 w-6 text-[var(--hub-accent)] mx-auto" />
            <p className="text-sm font-semibold text-white">No upcoming campus events listed yet</p>
            <button type="button" onClick={onOpenEvents} className="px-4 py-2 hub-primary-btn text-xs font-semibold">
              Open HUB Events
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={onOpenEvents}
                className="w-full rounded-[18px] bg-[#0e1119]/95 border border-white/[0.08] p-4 text-left flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-accent)]">{ev.category}</p>
                  <p className="text-sm font-semibold text-white truncate">{ev.title}</p>
                  <p className="text-xs text-[var(--hub-muted)]">{ev.dateISO} · {ev.venue}</p>
                </div>
                <span className="font-mono text-xs text-[var(--hub-accent)] shrink-0 tabular-nums">{ev.goingIds.length} going</span>
              </button>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-3">
          {topics.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {topics.slice(0, 5).map((t) => (
                <span
                  key={t.topic}
                  className="inline-flex items-center gap-1 rounded-[10px_4px_10px_4px] bg-white/[0.04] border border-white/[0.08] px-2.5 py-1 text-[11px] text-slate-200 shrink-0"
                >
                  <Hash className="h-3 w-3 text-[var(--hub-accent)]" />
                  {t.topic}
                  <button
                    type="button"
                    onClick={() => onHideTopic(t.topic)}
                    aria-label={`Hide #${t.topic}`}
                    className="ml-0.5 text-[#8E8A98] hover:text-white"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {feedItems.length === 0 ? (
            <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center space-y-1.5">
              <Sparkles className="h-5 w-5 text-[var(--hub-accent)] mx-auto" />
              <p className="text-sm font-medium text-white">Quiet here right now</p>
              <p className="text-xs text-[var(--hub-muted)]">No real posts match this Pulse filter yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {feedItems.slice(0, 8).map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onOpenPost(post)}
                  className="rounded-[18px] bg-[#0e1119]/95 border border-white/[0.08] hover:border-[var(--hub-accent)]/40 p-3.5 text-left space-y-1.5 transition"
                >
                  <p className="text-[11px] font-semibold text-[var(--hub-accent)]">
                    @{post.authorUsername}
                    {post.hubName ? ` · ${post.hubName}` : ''}
                  </p>
                  <p className="text-xs text-[#E8E6EE] line-clamp-2 leading-relaxed">{post.caption}</p>
                  <p className="text-[10.5px] font-mono text-[var(--hub-muted)] tabular-nums">
                    {post.likesCount} {post.likesCount === 1 ? 'like' : 'likes'} · {post.comments.length} {post.comments.length === 1 ? 'comment' : 'comments'}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
