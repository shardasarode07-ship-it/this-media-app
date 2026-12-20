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

