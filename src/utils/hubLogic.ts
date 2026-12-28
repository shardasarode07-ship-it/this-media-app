import type {
  CollegeHub,
  MembershipStatus,
  MessagePermission,
  PostItem,
  RepostRecord,
  UserProfile,
} from '../types/hub';

export const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export const FIELD_LIMITS = {
  usernameMin: 3,
  usernameMax: 30,
  displayNameMax: 60,
  bioMax: 240,
  websiteMax: 120,
  captionMax: 1200,
  commentMax: 400,
  noteMax: 60,
  repostNoteMax: 140,
  storyCaptionMax: 180,
  reelCaptionMax: 400,
  messageMax: 1000,
  reportReasonMin: 3,
  reportReasonMax: 500,
} as const;

export function sanitizeText(input: string, maxLength: number): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function isValidUsername(username: string): boolean {
  const cleaned = username.trim().toLowerCase();
  return (
    cleaned.length >= FIELD_LIMITS.usernameMin &&
    cleaned.length <= FIELD_LIMITS.usernameMax &&
    /^[a-z0-9._]+$/.test(cleaned)
  );
}

export function isExpired24h(createdAtMs: number, nowMs: number = Date.now()): boolean {
  if (!Number.isFinite(createdAtMs) || !Number.isFinite(nowMs)) return true;
  return nowMs - createdAtMs >= TWENTY_FOUR_HOURS_MS;
}

export function filterActiveEphemeral<T extends { createdAtMs: number; expiresAtMs?: number }>(
  items: T[],
  nowMs: number = Date.now(),
): T[] {
  return items.filter((item) => {
    if (typeof item.expiresAtMs === 'number') {
      return item.expiresAtMs > nowMs;
    }
    return !isExpired24h(item.createdAtMs, nowMs);
  });
}

export function verifyInstitutionalEmail(email: string, allowedDomain: string): boolean {
  const cleanedEmail = email.trim().toLowerCase();
  const cleanedDomain = allowedDomain.trim().toLowerCase().replace(/^@/, '');
  if (!cleanedEmail || !cleanedDomain) return false;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) return false;
  const emailDomain = cleanedEmail.split('@')[1];
  return emailDomain === cleanedDomain || emailDomain.endsWith(`.${cleanedDomain}`);
}

export function verifyInviteCode(code: string, expectedCode: string): boolean {
  const cleanedCode = code.trim().toUpperCase();
  const cleanedExpected = expectedCode.trim().toUpperCase();
  return cleanedCode.length >= 4 && cleanedCode === cleanedExpected;
}

export function canAccessHubContent(status: MembershipStatus): boolean {
  return status === 'verified';
}

export type DirectMessageRoute = 'direct' | 'request' | 'blocked';

export function resolveMessageRoute(params: {
  isBlocked: boolean;
  isFollowing: boolean;
  sharesVerifiedHub: boolean;
  recipientPermission: MessagePermission;
  minorSafeDefaults: boolean;
}): DirectMessageRoute {
  if (params.isBlocked) return 'blocked';
  if (params.isFollowing) return 'direct';
  if (params.minorSafeDefaults) return 'request';
  if (params.recipientPermission === 'hub_members' && params.sharesVerifiedHub) {
    return 'direct';
  }
  return 'request';
}

export function isSafeMediaUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (trimmed.startsWith('blob:')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface SearchResults {
  users: UserProfile[];
  posts: PostItem[];
  colleges: CollegeHub[];
}

export function searchEntities(
  rawQuery: string,
  users: UserProfile[],
  posts: PostItem[],
  colleges: CollegeHub[],
  blockedIds: string[] = [],
): SearchResults {
  const q = rawQuery.trim().toLowerCase();
  const blockedSet = new Set(blockedIds);
  const visibleUsers = users.filter((u) => !blockedSet.has(u.uid));
  const visiblePosts = posts.filter((p) => !blockedSet.has(p.authorId));

  if (!q) {
    return {
      users: visibleUsers,
      posts: visiblePosts,
      colleges,
    };
  }

  return {
    users: visibleUsers.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        (u.collegeName && u.collegeName.toLowerCase().includes(q)),
    ),
    posts: visiblePosts.filter(
      (p) =>
        p.caption.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        (p.hubName && p.hubName.toLowerCase().includes(q)),
    ),
    colleges: colleges.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.shortName.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q),
    ),
  };
}

export function formatRelativeTime(timestampMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return 'now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return new Date(timestampMs).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatCompactCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(value);
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

/** Deterministic repost ID guarantees at most one repost per user per post. */
export function makeRepostId(userId: string, originalPostId: string): string {
  const cleanUser = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  const cleanPost = originalPostId.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${cleanUser}_${cleanPost}`;
}

export function normalizeWebsiteUrl(raw: string | undefined): { href: string; label: string } | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    const cleanPath = parsed.pathname === '/' ? '' : parsed.pathname;
    return {
      href: parsed.toString(),
      label: `${parsed.hostname.replace(/^www\./i, '')}${cleanPath}`.slice(0, 48),
    };
  } catch {
    return null;
  }
}

export interface RepostViewEntry {
  repost: RepostRecord;
  post: PostItem;
  reposter?: UserProfile;
}

export function canViewPost(params: {
  post: PostItem;
  viewerId: string;
  usersById: Map<string, UserProfile>;
  followingIds: Set<string>;
  blockedIds: Set<string>;
  verifiedHubIds: Set<string>;
}): boolean {
  const { post, viewerId, usersById, followingIds, blockedIds, verifiedHubIds } = params;
  if (blockedIds.has(post.authorId)) return false;
  if (post.hubId && !verifiedHubIds.has(post.hubId)) return false;
  const author = usersById.get(post.authorId);
  if (author?.isPrivate && author.uid !== viewerId && !followingIds.has(author.uid)) {
    return false;
  }
  return true;
}

export function hasUserReposted(
  userId: string,
  originalPostId: string,
  reposts: RepostRecord[],
): boolean {
  return reposts.some((r) => r.userId === userId && r.originalPostId === originalPostId);
}

export function countPostReposts(originalPostId: string, reposts: RepostRecord[]): number {
  return reposts.filter((r) => r.originalPostId === originalPostId).length;
}

export function getUserRepostEntries(params: {
  targetUserId: string;
  viewerId: string;
  reposts: RepostRecord[];
  allPosts: PostItem[];
  users: UserProfile[];
  followingIds: string[];
  blockedIds: string[];
  verifiedHubIds: string[];
}): RepostViewEntry[] {
  const {
    targetUserId,
    viewerId,
    reposts,
    allPosts,
    users,
    followingIds,
    blockedIds,
    verifiedHubIds,
  } = params;
  const blockedSet = new Set(blockedIds);
  if (blockedSet.has(targetUserId)) return [];

  const postsById = new Map(allPosts.map((p) => [p.id, p]));
  const usersById = new Map(users.map((u) => [u.uid, u]));
  const followingSet = new Set(followingIds);
  const verifiedHubSet = new Set(verifiedHubIds);

  return reposts
    .filter((r) => r.userId === targetUserId)
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .flatMap((repost) => {
      const post = postsById.get(repost.originalPostId);
      if (!post) return [];
      if (
        !canViewPost({
          post,
          viewerId,
          usersById,
          followingIds: followingSet,
          blockedIds: blockedSet,
          verifiedHubIds: verifiedHubSet,
        })
      ) {
        return [];
      }
      return [
        {
          repost,
          post,
          reposter: usersById.get(repost.userId),
        },
      ];
    });
}

export const NOTE_CLIP_DURATION_SEC = 15;

export function clampMusicClipStart(
  startSec: number,
  trackDurationSec: number,
  clipDurationSec: number = NOTE_CLIP_DURATION_SEC,
): number {
  const maxStart = Math.max(0, Math.floor(trackDurationSec - clipDurationSec));
  if (!Number.isFinite(startSec)) return 0;
  return Math.max(0, Math.min(maxStart, Math.floor(startSec)));
}

export function formatRemainingExpiry(expiresAtMs: number, nowMs: number = Date.now()): string {
  const remainingMs = Math.max(0, expiresAtMs - nowMs);
  if (remainingMs <= 0) return 'Expired';
  const mins = Math.ceil(remainingMs / 60_000);
  if (mins < 60) return `${mins}m left`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h left`;
}

export function canViewNote(params: {
  note: { authorId: string; audience?: 'mutual_followers' | 'close_friends'; createdAtMs: number; expiresAtMs?: number };
  viewerId: string;
  mutualFollowerIds: Set<string>;
  closeFriendAuthorIds: Set<string>;
  blockedIds: Set<string>;
  nowMs?: number;
}): boolean {
  const {
    note,
    viewerId,
    mutualFollowerIds,
    closeFriendAuthorIds,
    blockedIds,
    nowMs = Date.now(),
  } = params;
  if (blockedIds.has(note.authorId)) return false;
  const isExpired =
    typeof note.expiresAtMs === 'number'
      ? note.expiresAtMs <= nowMs
      : isExpired24h(note.createdAtMs, nowMs);
  if (isExpired) return false;
  if (note.authorId === viewerId) return true;

  const audience = note.audience ?? 'mutual_followers';
  if (audience === 'close_friends') {
    return closeFriendAuthorIds.has(note.authorId);
  }
  return mutualFollowerIds.has(note.authorId);
}

export function getVisibleNotes<
  T extends { authorId: string; audience?: 'mutual_followers' | 'close_friends'; createdAtMs: number; expiresAtMs?: number },
>(params: {
  notes: T[];
  viewerId: string;
  mutualFollowerIds: string[];
  closeFriendAuthorIds: string[];
  blockedIds: string[];
  nowMs?: number;
}): T[] {
  const mutualSet = new Set(params.mutualFollowerIds);
  const closeSet = new Set(params.closeFriendAuthorIds);
  const blockedSet = new Set(params.blockedIds);
  const nowMs = params.nowMs ?? Date.now();
  return params.notes
    .filter((note) =>
      canViewNote({
        note,
        viewerId: params.viewerId,
        mutualFollowerIds: mutualSet,
        closeFriendAuthorIds: closeSet,
        blockedIds: blockedSet,
        nowMs,
      }),
    )
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export const CHAT_REACTIONS = ['❤️', '😂', '😮', '🔥', '👍'] as const;

export function formatFileSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace(/\.0$/, '')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
}

export function formatAudioDuration(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return '0:00';
  const clamped = Math.max(0, Math.round(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatChatTime(timestampMs: number): string {
  return new Date(timestampMs).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatChatDateSeparator(timestampMs: number, nowMs: number = Date.now()): string {
  const date = new Date(timestampMs);
  const now = new Date(nowMs);
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDiff = Math.round((startOfDay(now) - startOfDay(date)) / TWENTY_FOUR_HOURS_MS);
  const timePart = formatChatTime(timestampMs);
  if (dayDiff === 0) return `Today, ${timePart}`;
  if (dayDiff === 1) return `Yesterday, ${timePart}`;
  const datePart = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
  return `${datePart}, ${timePart}`;
}

export function shouldShowDateSeparator(
  prevTimestampMs: number | null | undefined,
  currTimestampMs: number,
  gapThresholdMs: number = 45 * 60 * 1000,
): boolean {
  if (prevTimestampMs == null) return true;
  const prevDate = new Date(prevTimestampMs);
  const currDate = new Date(currTimestampMs);
  if (
    prevDate.getFullYear() !== currDate.getFullYear() ||
    prevDate.getMonth() !== currDate.getMonth() ||
    prevDate.getDate() !== currDate.getDate()
  ) {
    return true;
  }
  return currTimestampMs - prevTimestampMs >= gapThresholdMs;
}

export function toggleMessageReaction<E extends string>(
  reactions: Array<{ emoji: E; userIds: string[] }> | undefined,
  emoji: E,
  userId: string,
): Array<{ emoji: E; userIds: string[] }> {
  const list = reactions ? reactions.map((r) => ({ emoji: r.emoji, userIds: [...r.userIds] })) : [];
  const existing = list.find((r) => r.emoji === emoji);
  if (!existing) {
    list.push({ emoji, userIds: [userId] });
    return list;
  }
  if (existing.userIds.includes(userId)) {
    const nextIds = existing.userIds.filter((id) => id !== userId);
    if (nextIds.length === 0) {
      return list.filter((r) => r.emoji !== emoji);
    }
    return list.map((r) => (r.emoji === emoji ? { emoji: r.emoji, userIds: nextIds } : r));
  }
  existing.userIds.push(userId);
  return list;
}

export function generateWaveformSamples(seed: number = 1, bars: number = 28): number[] {
  const samples: number[] = [];
  for (let i = 0; i < bars; i++) {
    const wave =
      Math.abs(Math.sin(i * 0.55 + seed * 1.7)) * 0.58 +
      Math.abs(Math.cos(i * 1.15 - seed * 0.9)) * 0.3 +
      0.16;
    samples.push(Number(Math.min(1, Math.max(0.18, wave)).toFixed(2)));
  }
  return samples;
}

/** Extract unique lowercase #hashtags from captions (ordered by count then tag). */
export function extractHashtags(
  texts: string[],
): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  const re = /#([a-zA-Z0-9_]{2,32})/g;
  for (const text of texts) {
    if (!text) continue;
    let match: RegExpExecArray | null;
    re.lastIndex = 0;
    const seenInText = new Set<string>();
    while ((match = re.exec(text)) !== null) {
      const tag = match[1].toLowerCase();
      if (seenInText.has(tag)) continue;
      seenInText.add(tag);
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/** Compute bounded story progress percentage [0, 100] from elapsed milliseconds. */
export function computeStoryProgressPct(elapsedMs: number, durationMs: number): number {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(durationMs) || durationMs <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, (elapsedMs / durationMs) * 100));
}

/** Toggle membership of an id inside a deduplicated string array. */
export function toggleIdInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

/** Drive video story progress directly from actual video playback position/duration. */
export function syncVideoStoryProgress(currentTimeSec: number, durationSec: number): number {
  if (!Number.isFinite(currentTimeSec) || !Number.isFinite(durationSec) || durationSec <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, (currentTimeSec / durationSec) * 100));
}

export const MAX_IMAGE_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_UPLOAD_BYTES = 50 * 1024 * 1024;

/** Validate selected media MIME type and size before preview/publishing. */
export function validateCreateMediaFile(
  file: { type: string; size: number },
  mode: 'post' | 'story' | 'reel' | 'note',
): { ok: boolean; kind?: 'image' | 'video'; error?: string } {
  if (mode === 'note') return { ok: false, error: 'Notes do not support media uploads.' };
  const isVideo = file.type.startsWith('video/');
  const isImage = file.type.startsWith('image/');
  if (!isVideo && !isImage) {
    return { ok: false, error: 'Select a valid image or video file.' };
  }
  if (isImage && file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return { ok: false, error: 'Image must be 15 MB or smaller.' };
  }
  if (isVideo && file.size > MAX_VIDEO_UPLOAD_BYTES) {
    return { ok: false, error: 'Video must be 50 MB or smaller.' };
  }
  return { ok: true, kind: isVideo ? 'video' : 'image' };
}

/** Filter stories respecting 24h expiry, archive state, blocked users, hidden users, and close-friends audience. */
export function filterStoriesForViewer<
  T extends { authorId: string; expiresAtMs: number; archived?: boolean; audience?: 'everyone' | 'close_friends' },
>(
  stories: T[],
  viewerId: string,
  blockedIds: string[],
  hiddenFromIds: string[] = [],
  nowMs: number = Date.now(),
  closeFriendAuthorIds: string[] = [],
): T[] {
  const blockedSet = new Set(blockedIds);
  const hiddenSet = new Set(hiddenFromIds);
  const closeFriendSet = new Set(closeFriendAuthorIds);
  return stories.filter((s) => {
    if (s.archived) return false;
    if (s.expiresAtMs <= nowMs) return false;
    if (s.authorId !== viewerId && blockedSet.has(s.authorId)) return false;
    if (s.authorId !== viewerId && hiddenSet.has(s.authorId)) return false;
    if (
      s.authorId !== viewerId &&
      s.audience === 'close_friends' &&
      !closeFriendSet.has(s.authorId)
    ) {
      return false;
    }
    return true;
  });
}
