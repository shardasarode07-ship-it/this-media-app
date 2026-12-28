import type { CollegeHub, PostItem, ReelItem, UserProfile } from '../types/hub';
import type {
  CirclePoll,
  DailyDropPrompt,
  InterestKey,
  LegacyEntry,
  TimeCapsule,
} from '../types/v4';

export const DAILY_DROP_PROMPTS: DailyDropPrompt[] = [
  { id: 'dd-1', prompt: 'What corner of campus feels like the best place to reset between classes?', tag: 'Campus' },
  { id: 'dd-2', prompt: 'One song or sound that sums up your week so far?', tag: 'Audio' },
  { id: 'dd-3', prompt: 'A small project or idea you would love to build with classmates this semester?', tag: 'Build' },
  { id: 'dd-4', prompt: 'What advice would you leave for next year’s incoming batch?', tag: 'Legacy' },
  { id: 'dd-5', prompt: 'Favorite unexpected highlight from this month?', tag: 'Memory' },
  { id: 'dd-6', prompt: 'If your college Hub hosted one low-stress evening meetup, what should it be?', tag: 'IRL' },
  { id: 'dd-7', prompt: 'Share a creative habit that keeps you going during busy weeks.', tag: 'Create' },
];

export const INTEREST_OPTIONS: { key: InterestKey; label: string; keywords: string[] }[] = [
  { key: 'design', label: 'Design', keywords: ['design', 'ui', 'studio', 'model', 'acrylic', 'draft'] },
  { key: 'architecture', label: 'Architecture', keywords: ['architecture', 'urban', 'pavilion', 'skylight', 'terrace', 'courtyard'] },
  { key: 'photography', label: 'Photography', keywords: ['photo', 'hour', 'light', 'reflection', 'shadow', 'sunset'] },
  { key: 'coding', label: 'Coding', keywords: ['code', 'dev', 'tech', 'react', 'build', 'app', 'computer'] },
  { key: 'music', label: 'Music', keywords: ['music', 'audio', 'song', 'playlist', 'sound', 'jam'] },
  { key: 'sports', label: 'Sports', keywords: ['sport', 'track', 'run', 'match', 'club', 'team'] },
  { key: 'gaming', label: 'Gaming', keywords: ['game', 'gaming', 'esports', 'console'] },
  { key: 'writing', label: 'Writing', keywords: ['write', 'essay', 'journal', 'book', 'library', 'oak'] },
  { key: 'film', label: 'Film', keywords: ['film', 'cinema', 'video', 'reel', 'director'] },
  { key: 'exam_prep', label: 'Exam Prep', keywords: ['exam', 'study', 'finals', 'prep', 'jee', 'notes'] },
];

/** Pick a deterministic daily prompt by date without streak pressure. */
export function getDailyDropPrompt(nowMs: number = Date.now()): DailyDropPrompt {
  const dayIndex = Math.floor(nowMs / 86_400_000);
  const idx = Math.abs(dayIndex) % DAILY_DROP_PROMPTS.length;
  return DAILY_DROP_PROMPTS[idx];
}

/** Validate voluntary HUB Legacy submissions before entering moderation. */
export function validateLegacySubmission(input: {
  title: string;
  story: string;
  year: string;
  consentConfirmed: boolean;
}): { ok: boolean; error?: string } {
  if (!input.title.trim() || input.title.trim().length < 3) {
    return { ok: false, error: 'Add a short title (at least 3 characters).' };
  }
  if (!input.story.trim() || input.story.trim().length < 10) {
    return { ok: false, error: 'Share a bit more context (at least 10 characters).' };
  }
  const trimmedYear = input.year.trim();
  if (!/^\d{4}$/.test(trimmedYear)) {
    return { ok: false, error: 'Enter a valid 4-digit batch/year between 1950 and 2035.' };
  }
  const yr = Number(trimmedYear);
  if (!Number.isFinite(yr) || yr < 1950 || yr > 2035) {
    return { ok: false, error: 'Enter a valid batch/year between 1950 and 2035.' };
  }
  if (!input.consentConfirmed) {
    return {
      ok: false,
      error: 'Confirm consent from contributors/people shown before submitting to Legacy.',
    };
  }
  return { ok: true };
}

/** Group approved Legacy entries chronologically by year descending for Digital Yearbooks. */
export function groupLegacyByYear(entries: LegacyEntry[]): Array<{ year: string; entries: LegacyEntry[] }> {
  const map = new Map<string, LegacyEntry[]>();
  for (const entry of entries) {
    if (entry.status !== 'approved') continue;
    const list = map.get(entry.year) ?? [];
    list.push(entry);
    map.set(entry.year, list);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([year, list]) => ({
      year,
      entries: list.sort((a, b) => b.createdAtMs - a.createdAtMs),
    }));
}

/** Return local calendar date formatted as YYYY-MM-DD. */
export function getLocalDateISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Enforce time lock on HUB Time Capsules based on valid local YYYY-MM-DD unlock date. */
export function isCapsuleUnlocked(capsule: TimeCapsule, todayISO?: string): boolean {
  const unlockISO = capsule.unlockDateISO?.trim() ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(unlockISO)) return false;
  const parsed = new Date(`${unlockISO}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  const today = todayISO ?? getLocalDateISO();
  return unlockISO <= today;
}

/** Strictly enforce one vote per user in a Circle poll (allows switching vote). */
export function toggleCirclePollVote(
  poll: CirclePoll,
  optionId: string,
  userId: string,
): CirclePoll {
  if (!poll.options.some((o) => o.id === optionId)) return poll;
  const alreadySame = poll.options.some((o) => o.id === optionId && o.voterIds.includes(userId));
  return {
    ...poll,
    options: poll.options.map((opt) => {
      const cleaned = opt.voterIds.filter((id) => id !== userId);
      if (opt.id === optionId && !alreadySame) {
        return { ...opt, voterIds: [...cleaned, userId] };
      }
      return { ...opt, voterIds: cleaned };
    }),
  };
}

/** Extract real Pulse topics strictly from actual posts and reels, excluding hidden topics. */
export function computeRealPulseTopics(
  posts: PostItem[],
  reels: ReelItem[],
  hiddenTopics: string[],
): Array<{ topic: string; count: number }> {
  const hiddenSet = new Set(hiddenTopics.map((t) => t.toLowerCase()));
  const counts = new Map<string, number>();

  const collect = (text: string) => {
    const matches = text.toLowerCase().match(/#[a-z0-9_]{2,32}/g) ?? [];
    for (const raw of matches) {
      const tag = raw.slice(1);
      if (hiddenSet.has(tag)) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  };

  posts.forEach((p) => collect(p.caption));
  reels.forEach((r) => collect(r.caption));

  return Array.from(counts.entries())
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic))
    .slice(0, 10);
}

function matchesKeywordWordBoundary(haystack: string, keyword: string): boolean {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9_])${escaped}([^a-z0-9_]|$)`, 'i').test(haystack);
}

/** Recommend real users & Hubs transparently based on user-selected interests, respecting opt-in and blocks. */
export function computeInterestMatches(input: {
  optIn: boolean;
  selectedInterests: InterestKey[];
  currentUserId: string;
  users: UserProfile[];
  hubs: CollegeHub[];
  blockedIds: string[];
}): {
  people: Array<{ user: UserProfile; shared: string[] }>;
  hubs: Array<{ hub: CollegeHub; shared: string[] }>;
} {
  if (!input.optIn || input.selectedInterests.length === 0) {
    return { people: [], hubs: [] };
  }
  const blocked = new Set(input.blockedIds);
  const chosenSpecs = INTEREST_OPTIONS.filter((opt) => input.selectedInterests.includes(opt.key));

  const people = input.users
    .filter((u) => u.uid !== input.currentUserId && !blocked.has(u.uid))
    .map((user) => {
      const haystack = `${user.bio} ${user.major ?? ''} ${user.collegeName ?? ''}`.toLowerCase();
      const shared = chosenSpecs
        .filter((spec) => spec.keywords.some((kw) => matchesKeywordWordBoundary(haystack, kw)))
        .map((spec) => spec.label);
      return { user, shared };
    })
    .filter((item) => item.shared.length > 0)
    .sort((a, b) => b.shared.length - a.shared.length);

  const hubs = input.hubs
    .map((hub) => {
      const haystack = `${hub.name} ${hub.description} ${hub.posts.map((p) => p.caption).join(' ')}`.toLowerCase();
      const shared = chosenSpecs
        .filter((spec) => spec.keywords.some((kw) => matchesKeywordWordBoundary(haystack, kw)))
        .map((spec) => spec.label);
      return { hub, shared };
    })
    .filter((item) => item.shared.length > 0)
    .sort((a, b) => b.shared.length - a.shared.length);

  return { people, hubs };
}
