import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TWENTY_FOUR_HOURS_MS,
  canAccessHubContent,
  filterActiveEphemeral,
  formatCompactCount,
  isExpired24h,
  isSafeMediaUrl,
  isValidUsername,
  resolveMessageRoute,
  sanitizeText,
  searchEntities,
  verifyInstitutionalEmail,
  verifyInviteCode,
} from './hubLogic';

test('24-hour expiry filters expired stories and notes accurately', () => {
  const now = 1_700_000_000_000;
  assert.equal(isExpired24h(now - 1000, now), false);
  assert.equal(isExpired24h(now - TWENTY_FOUR_HOURS_MS, now), true);

  const active = filterActiveEphemeral(
    [
      { id: 'fresh', createdAtMs: now - 3600_000, expiresAtMs: now + 3600_000 },
      { id: 'stale', createdAtMs: now - TWENTY_FOUR_HOURS_MS - 1000, expiresAtMs: now - 1000 },
    ],
    now,
  );
  assert.deepEqual(
    active.map((x) => x.id),
    ['fresh'],
  );
});

test('college hub verification validates institutional email and invite code', () => {
  assert.equal(verifyInstitutionalEmail('maya@northbridge.edu', 'northbridge.edu'), true);
  assert.equal(verifyInstitutionalEmail('maya@cs.northbridge.edu', 'northbridge.edu'), true);
  assert.equal(verifyInstitutionalEmail('maya@gmail.com', 'northbridge.edu'), false);
  assert.equal(verifyInstitutionalEmail('not-an-email', 'northbridge.edu'), false);

  assert.equal(verifyInviteCode(' aw-2026 ', 'AW-2026'), true);
  assert.equal(verifyInviteCode('WRONG', 'AW-2026'), false);

  assert.equal(canAccessHubContent('verified'), true);
  assert.equal(canAccessHubContent('pending'), false);
  assert.equal(canAccessHubContent('none'), false);
});

test('message routing enforces privacy defaults and blocks', () => {
  assert.equal(
    resolveMessageRoute({
      isBlocked: true,
      isFollowing: true,
      sharesVerifiedHub: true,
      recipientPermission: 'requests',
      minorSafeDefaults: false,
    }),
    'blocked',
  );
  assert.equal(
    resolveMessageRoute({
      isBlocked: false,
      isFollowing: false,
      sharesVerifiedHub: true,
      recipientPermission: 'hub_members',
      minorSafeDefaults: true,
    }),
    'request',
  );
  assert.equal(
    resolveMessageRoute({
      isBlocked: false,
      isFollowing: false,
      sharesVerifiedHub: true,
      recipientPermission: 'hub_members',
      minorSafeDefaults: false,
    }),
    'direct',
  );
  assert.equal(
    resolveMessageRoute({
      isBlocked: false,
      isFollowing: true,
      sharesVerifiedHub: false,
      recipientPermission: 'following',
      minorSafeDefaults: true,
    }),
    'direct',
  );
});

test('safe URL and text sanitization guard against unsafe schemes and overflows', () => {
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeMediaUrl('/src/assets/images/post.jpg'), true);
  assert.equal(isSafeMediaUrl('https://example.com/photo.jpg'), true);
  assert.equal(sanitizeText('  hello\u0007world  ', 5), 'hello');
  assert.equal(isValidUsername('maya.lin_01'), true);
  assert.equal(isValidUsername('Bad Name!'), false);
  assert.equal(formatCompactCount(1420), '1.4k');
});

test('searchEntities hides blocked users and matches across entities', () => {
  const users = [
    {
      uid: 'u1',
      username: 'maya.lin',
      displayName: 'Maya Lin',
      bio: '',
      avatarUrl: '',
      avatarInitials: 'ML',
      avatarTone: 'bg-sky-700',
      collegeName: 'Northbridge College',
      isPrivate: false,
      followersCount: 10,
      followingCount: 5,
      postsCount: 2,
    },
    {
      uid: 'u2',
      username: 'blocked.user',
      displayName: 'Blocked Person',
      bio: '',
      avatarUrl: '',
      avatarInitials: 'BP',
      avatarTone: 'bg-slate-700',
      isPrivate: false,
      followersCount: 1,
      followingCount: 1,
      postsCount: 0,
    },
  ];
  const posts = [
    {
      id: 'p1',
      authorId: 'u1',
      authorUsername: 'maya.lin',
      authorName: 'Maya Lin',
      authorInitials: 'ML',
      authorTone: 'bg-sky-700',
      caption: 'Morning light at Northbridge library',
      mediaType: 'none' as const,
      likesCount: 3,
      likedByMe: false,
      comments: [],
      createdAtMs: Date.now(),
    },
  ];
  const colleges = [
    {
      id: 'northbridge',
      name: 'Northbridge College Hub',
      shortName: 'Northbridge',
      city: 'Seattle',
      description: 'Architecture and CS',
      bannerTone: 'from-sky-900 to-slate-800',
      domain: 'northbridge.edu',
      inviteCode: 'NB-2026',
      membersCount: 412,
      verifiedCountLabel: '412 verified',
      myStatus: 'verified' as const,
      members: [],
      posts: [],
    },
  ];

  const results = searchEntities('northbridge', users, posts, colleges, ['u2']);
  assert.equal(results.users.length, 1);
  assert.equal(results.posts.length, 1);
  assert.equal(results.colleges.length, 1);

  const blockedSearch = searchEntities('blocked', users, posts, colleges, ['u2']);
  assert.equal(blockedSearch.users.length, 0);
});

test('repost helpers enforce uniqueness, privacy, blocks, and deleted-post safety', async () => {
  const {
    countPostReposts,
    getUserRepostEntries,
    hasUserReposted,
    makeRepostId,
    normalizeWebsiteUrl,
  } = await import('./hubLogic');

  assert.equal(makeRepostId('user-me', 'post-1'), 'user-me_post-1');

  const users = [
    {
      uid: 'user-me',
      username: 'alex',
      displayName: 'Alex',
      bio: '',
      avatarUrl: '',
      avatarInitials: 'AX',
      avatarTone: 'from-sky-700 to-cyan-700',
      isPrivate: false,
      followersCount: 10,
      followingCount: 5,
      postsCount: 1,
    },
    {
      uid: 'user-private',
      username: 'secret',
      displayName: 'Secret User',
      bio: '',
      avatarUrl: '',
      avatarInitials: 'SU',
      avatarTone: 'from-slate-700 to-slate-800',
      isPrivate: true,
      followersCount: 2,
      followingCount: 2,
      postsCount: 1,
    },
    {
      uid: 'user-blocked',
      username: 'blocked',
      displayName: 'Blocked',
      bio: '',
      avatarUrl: '',
      avatarInitials: 'BL',
      avatarTone: 'from-slate-700 to-slate-800',
      isPrivate: false,
      followersCount: 1,
      followingCount: 1,
      postsCount: 1,
    },
    {
      uid: 'user-maya',
      username: 'maya',
      displayName: 'Maya',
      bio: '',
      avatarUrl: '',
      avatarInitials: 'MY',
      avatarTone: 'from-sky-700 to-cyan-700',
      isPrivate: false,
      followersCount: 20,
      followingCount: 8,
      postsCount: 1,
    },
  ];

  const allPosts = [
    {
      id: 'post-public',
      authorId: 'user-maya',
      authorUsername: 'maya',
      authorName: 'Maya',
      authorInitials: 'MY',
      authorTone: 'from-sky-700 to-cyan-700',
      caption: 'Public photo',
      mediaType: 'none' as const,
      likesCount: 5,
      likedByMe: false,
      comments: [],
      createdAtMs: 1000,
    },
    {
      id: 'post-private',
      authorId: 'user-private',
      authorUsername: 'secret',
      authorName: 'Secret User',
      authorInitials: 'SU',
      authorTone: 'from-slate-700 to-slate-800',
      caption: 'Private post',
      mediaType: 'none' as const,
      likesCount: 1,
      likedByMe: false,
      comments: [],
      createdAtMs: 1500,
    },
    {
      id: 'post-blocked',
      authorId: 'user-blocked',
      authorUsername: 'blocked',
      authorName: 'Blocked',
      authorInitials: 'BL',
      authorTone: 'from-slate-700 to-slate-800',
      caption: 'Blocked post',
      mediaType: 'none' as const,
      likesCount: 0,
      likedByMe: false,
      comments: [],
      createdAtMs: 1600,
    },
    {
      id: 'post-hub-gated',
      authorId: 'user-maya',
      authorUsername: 'maya',
      authorName: 'Maya',
      authorInitials: 'MY',
      authorTone: 'from-sky-700 to-cyan-700',
      caption: 'Hub only post',
      hubId: 'alderwood',
      mediaType: 'none' as const,
      likesCount: 2,
      likedByMe: false,
      comments: [],
      createdAtMs: 1700,
    },
  ];

  const reposts = [
    { id: 'user-maya_post-public', userId: 'user-maya', originalPostId: 'post-public', createdAtMs: 2000 },
    { id: 'user-maya_post-private', userId: 'user-maya', originalPostId: 'post-private', createdAtMs: 3000 },
    { id: 'user-maya_post-blocked', userId: 'user-maya', originalPostId: 'post-blocked', createdAtMs: 3500 },
    { id: 'user-maya_post-deleted', userId: 'user-maya', originalPostId: 'deleted-id', createdAtMs: 4000 },
    { id: 'user-maya_post-hub-gated', userId: 'user-maya', originalPostId: 'post-hub-gated', createdAtMs: 4500 },
    { id: 'user-me_post-public', userId: 'user-me', originalPostId: 'post-public', optionalNote: 'Love this', createdAtMs: 5000 },
  ];

  assert.equal(hasUserReposted('user-me', 'post-public', reposts), true);
  assert.equal(hasUserReposted('user-me', 'post-private', reposts), false);
  assert.equal(countPostReposts('post-public', reposts), 2);

  const visibleMayaReposts = getUserRepostEntries({
    targetUserId: 'user-maya',
    viewerId: 'user-me',
    reposts,
    allPosts,
    users,
    followingIds: [],
    blockedIds: ['user-blocked'],
    verifiedHubIds: ['northbridge'],
  });

  // Private, blocked, deleted, and unverified-hub reposts must all be hidden
  assert.deepEqual(
    visibleMayaReposts.map((entry) => entry.post.id),
    ['post-public'],
  );

  // Safe external website normalization
  assert.deepEqual(normalizeWebsiteUrl('alexchen.design'), {
    href: 'https://alexchen.design/',
    label: 'alexchen.design',
  });
  assert.equal(normalizeWebsiteUrl('javascript:alert(1)'), null);
  assert.equal(normalizeWebsiteUrl('not a url'), null);
});

