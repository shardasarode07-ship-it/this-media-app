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

test('notes enforce audience privacy, close friends, blocks, expiry, and clip bounds', async () => {
  const {
    canViewNote,
    clampMusicClipStart,
    formatRemainingExpiry,
    getVisibleNotes,
  } = await import('./hubLogic');

  const now = 1_800_000_000_000;
  const baseNotes = [
    {
      id: 'n-me',
      authorId: 'user-me',
      audience: 'close_friends' as const,
      createdAtMs: now - 10_000,
      expiresAtMs: now + TWENTY_FOUR_HOURS_MS,
    },
    {
      id: 'n-mutual',
      authorId: 'user-devon',
      audience: 'mutual_followers' as const,
      createdAtMs: now - 20_000,
      expiresAtMs: now + 3600_000,
    },
    {
      id: 'n-nonmutual',
      authorId: 'user-stranger',
      audience: 'mutual_followers' as const,
      createdAtMs: now - 25_000,
      expiresAtMs: now + 3600_000,
    },
    {
      id: 'n-cf-allowed',
      authorId: 'user-maya',
      audience: 'close_friends' as const,
      createdAtMs: now - 30_000,
      expiresAtMs: now + 3600_000,
    },
    {
      id: 'n-cf-denied',
      authorId: 'user-devon',
      audience: 'close_friends' as const,
      createdAtMs: now - 35_000,
      expiresAtMs: now + 3600_000,
    },
    {
      id: 'n-blocked',
      authorId: 'user-blocked',
      audience: 'mutual_followers' as const,
      createdAtMs: now - 40_000,
      expiresAtMs: now + 3600_000,
    },
    {
      id: 'n-expired',
      authorId: 'user-maya',
      audience: 'mutual_followers' as const,
      createdAtMs: now - TWENTY_FOUR_HOURS_MS - 1000,
      expiresAtMs: now - 1000,
    },
  ];

  const visible = getVisibleNotes({
    notes: baseNotes,
    viewerId: 'user-me',
    mutualFollowerIds: ['user-maya', 'user-devon', 'user-blocked'],
    closeFriendAuthorIds: ['user-maya'],
    blockedIds: ['user-blocked'],
    nowMs: now,
  });

  assert.deepEqual(
    visible.map((n) => n.id),
    ['n-me', 'n-mutual', 'n-cf-allowed'],
  );

  assert.equal(
    canViewNote({
      note: baseNotes[4],
      viewerId: 'user-me',
      mutualFollowerIds: new Set(['user-devon']),
      closeFriendAuthorIds: new Set(['user-maya']),
      blockedIds: new Set(),
      nowMs: now,
    }),
    false,
  );

  assert.equal(clampMusicClipStart(-5, 36, 15), 0);
  assert.equal(clampMusicClipStart(12, 36, 15), 12);
  assert.equal(clampMusicClipStart(99, 36, 15), 21);
  assert.equal(formatRemainingExpiry(now + 2 * 3600_000 + 5_000, now), '2h left');
  assert.equal(formatRemainingExpiry(now + 25 * 60_000, now), '25m left');
  assert.equal(formatRemainingExpiry(now - 1000, now), 'Expired');
});

test('chat helpers format dates, sizes, durations, waveforms, and toggle reactions', async () => {
  const {
    formatAudioDuration,
    formatChatDateSeparator,
    formatFileSize,
    generateWaveformSamples,
    shouldShowDateSeparator,
    toggleMessageReaction,
  } = await import('./hubLogic');

  assert.equal(formatFileSize(0), '');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2 KB');
  assert.equal(formatFileSize(2.5 * 1024 * 1024), '2.5 MB');

  assert.equal(formatAudioDuration(0), '0:00');
  assert.equal(formatAudioDuration(9), '0:09');
  assert.equal(formatAudioDuration(75), '1:15');

  const todayNoon = new Date(2026, 11, 25, 12, 0, 0).getTime();
  const todayMorning = new Date(2026, 11, 25, 10, 30, 0).getTime();
  const yesterdayEvening = new Date(2026, 11, 24, 18, 15, 0).getTime();
  assert.match(formatChatDateSeparator(todayMorning, todayNoon), /^Today, 10:30 AM$/);
  assert.match(formatChatDateSeparator(yesterdayEvening, todayNoon), /^Yesterday, 6:15 PM$/);

  assert.equal(shouldShowDateSeparator(null, todayNoon), true);
  assert.equal(shouldShowDateSeparator(todayMorning, todayMorning + 5 * 60_000), false);
  assert.equal(shouldShowDateSeparator(todayMorning, todayNoon), true);
  assert.equal(shouldShowDateSeparator(yesterdayEvening, todayMorning), true);

  let reactions: Array<{ emoji: string; userIds: string[] }> = toggleMessageReaction(undefined, '❤️', 'user-me');
  assert.deepEqual(reactions, [{ emoji: '❤️', userIds: ['user-me'] }]);
  reactions = toggleMessageReaction(reactions, '❤️', 'user-maya');
  assert.deepEqual(reactions, [{ emoji: '❤️', userIds: ['user-me', 'user-maya'] }]);
  reactions = toggleMessageReaction(reactions, '✨', 'user-me');
  assert.equal(reactions.length, 2);
  reactions = toggleMessageReaction(reactions, '❤️', 'user-me');
  assert.deepEqual(reactions[0], { emoji: '❤️', userIds: ['user-maya'] });
  reactions = toggleMessageReaction(reactions, '❤️', 'user-maya');
  assert.deepEqual(reactions, [{ emoji: '✨', userIds: ['user-me'] }]);

  const wave = generateWaveformSamples(3, 24);
  assert.equal(wave.length, 24);
  assert.ok(wave.every((v) => v >= 0.15 && v <= 1));
});

test('hashtag extraction, story progress clamping, and ID toggling behave deterministically', async () => {
  const { computeStoryProgressPct, extractHashtags, toggleIdInList } = await import('./hubLogic');

  const tags = extractHashtags([
    'Golden hour #campus #Campus #architecture_101',
    'Studio night #architecture_101 #design',
    'No tags here #a',
  ]);
  assert.deepEqual(tags, [
    { tag: 'architecture_101', count: 2 },
    { tag: 'campus', count: 1 },
    { tag: 'design', count: 1 },
  ]);

  assert.equal(computeStoryProgressPct(0, 6000), 0);
  assert.equal(computeStoryProgressPct(3000, 6000), 50);
  assert.equal(computeStoryProgressPct(9000, 6000), 100);
  assert.equal(computeStoryProgressPct(-200, 6000), 0);
  assert.equal(computeStoryProgressPct(1000, 0), 0);

  assert.deepEqual(toggleIdInList(['p1'], 'p2'), ['p1', 'p2']);
  assert.deepEqual(toggleIdInList(['p1', 'p2'], 'p1'), ['p2']);
});

test('V2 video story sync, media validation, and story filtering behave safely', async () => {
  const {
    MAX_IMAGE_UPLOAD_BYTES,
    MAX_VIDEO_UPLOAD_BYTES,
    filterStoriesForViewer,
    syncVideoStoryProgress,
    validateCreateMediaFile,
  } = await import('./hubLogic');

  assert.equal(syncVideoStoryProgress(2.5, 10), 25);
  assert.equal(syncVideoStoryProgress(15, 10), 100);
  assert.equal(syncVideoStoryProgress(2, 0), 0);
  assert.equal(syncVideoStoryProgress(-1, 10), 0);

  assert.deepEqual(validateCreateMediaFile({ type: 'image/png', size: 1024 }, 'post'), {
    ok: true,
    kind: 'image',
  });
  assert.equal(
    validateCreateMediaFile({ type: 'image/png', size: MAX_IMAGE_UPLOAD_BYTES + 1 }, 'story').ok,
    false,
  );
  assert.equal(
    validateCreateMediaFile({ type: 'video/mp4', size: MAX_VIDEO_UPLOAD_BYTES + 1 }, 'reel').ok,
    false,
  );
  assert.equal(validateCreateMediaFile({ type: 'application/pdf', size: 512 }, 'post').ok, false);
  assert.equal(validateCreateMediaFile({ type: 'image/png', size: 512 }, 'note').ok, false);

  const now = 1_000_000;
  const items = [
    { id: 's1', authorId: 'me', expiresAtMs: now + 5000 },
    { id: 's2', authorId: 'me', expiresAtMs: now + 5000, archived: true },
    { id: 's3', authorId: 'u2', expiresAtMs: now - 10 },
    { id: 's4', authorId: 'blocked', expiresAtMs: now + 5000 },
    { id: 's5', authorId: 'muted_author', expiresAtMs: now + 5000 },
    { id: 's6', authorId: 'friend', expiresAtMs: now + 5000 },
  ];
  const visible = filterStoriesForViewer(items, 'me', ['blocked'], ['muted_author'], now);
  assert.deepEqual(
    visible.map((s) => s.id),
    ['s1', 's6'],
  );

  const audienceItems = [
    { id: 'cf-mine', authorId: 'me', expiresAtMs: now + 5000, audience: 'close_friends' as const },
    { id: 'cf-allowed', authorId: 'bestie', expiresAtMs: now + 5000, audience: 'close_friends' as const },
    { id: 'cf-denied', authorId: 'acquaintance', expiresAtMs: now + 5000, audience: 'close_friends' as const },
    { id: 'pub', authorId: 'acquaintance', expiresAtMs: now + 5000, audience: 'everyone' as const },
  ];
  const audienceVisible = filterStoriesForViewer(
    audienceItems,
    'me',
    [],
    [],
    now,
    ['bestie'],
  );
  assert.deepEqual(
    audienceVisible.map((s) => s.id),
    ['cf-mine', 'cf-allowed', 'pub'],
  );
});
