import assert from 'node:assert/strict';
import test from 'node:test';
import type { CollegeHub, PostItem, UserProfile } from '../types/hub';
import type { LegacyEntry, TimeCapsule } from '../types/v4';
import {
  computeInterestMatches,
  computeRealPulseTopics,
  getDailyDropPrompt,
  groupLegacyByYear,
  isCapsuleUnlocked,
  toggleCirclePollVote,
  validateLegacySubmission,
} from './v4Logic';

test('getDailyDropPrompt rotates deterministically by day', () => {
  const dayA = getDailyDropPrompt(86_400_000 * 10);
  const dayASame = getDailyDropPrompt(86_400_000 * 10 + 3_600_000);
  const dayB = getDailyDropPrompt(86_400_000 * 11);
  assert.equal(dayA.id, dayASame.id);
  assert.notEqual(dayA.id, dayB.id);
});

test('validateLegacySubmission requires title, story, valid year, and consent', () => {
  assert.equal(
    validateLegacySubmission({ title: 'Hi', story: 'Long enough memory story', year: '2026', consentConfirmed: true }).ok,
    false,
  );
  assert.equal(
    validateLegacySubmission({ title: 'Fest Night', story: 'Great lights on the quad', year: '2026', consentConfirmed: false }).ok,
    false,
  );
  assert.equal(
    validateLegacySubmission({ title: 'Fest Night', story: 'Great lights on the quad', year: '1800', consentConfirmed: true }).ok,
    false,
  );
  assert.equal(
    validateLegacySubmission({ title: 'Fest Night', story: 'Great lights on the quad', year: '2026x', consentConfirmed: true }).ok,
    false,
  );
  assert.equal(
    validateLegacySubmission({ title: 'Fest Night', story: 'Great lights on the quad', year: '2026.5', consentConfirmed: true }).ok,
    false,
  );
  assert.equal(
    validateLegacySubmission({ title: 'Fest Night', story: 'Great lights on the quad', year: '2026', consentConfirmed: true }).ok,
    true,
  );
});

test('groupLegacyByYear includes only approved entries sorted newest year first', () => {
  const base: LegacyEntry = {
    id: '1',
    hubId: 'h1',
    hubName: 'Northbridge',
    year: '2025',
    chapter: 'festival',
    title: 'A',
    story: 'Story A text here',
    authorId: 'u1',
    authorName: 'Alex',
    authorUsername: 'alex',
    creditPublicly: true,
    consentConfirmed: true,
    isGraduationNote: false,
    status: 'approved',
    reportsCount: 0,
    createdAtMs: 100,
  };
  const grouped = groupLegacyByYear([
    base,
    { ...base, id: '2', year: '2026', createdAtMs: 200 },
    { ...base, id: '3', year: '2024', status: 'pending' },
  ]);
  assert.deepEqual(
    grouped.map((g) => g.year),
    ['2026', '2025'],
  );
});

test('isCapsuleUnlocked enforces YYYY-MM-DD unlock date strictly', () => {
  const capsule: TimeCapsule = {
    id: 'tc1',
    title: 'Future note',
    message: 'Remember finals week',
    ownerId: 'u1',
    ownerName: 'Alex',
    recipientsLabel: 'Myself',
    visibility: 'private',
    unlockDateISO: '2027-01-01',
    consentConfirmed: true,
    createdAtMs: 1,
  };
  assert.equal(isCapsuleUnlocked(capsule, '2026-12-26'), false);
  assert.equal(isCapsuleUnlocked(capsule, '2027-01-01'), true);
  assert.equal(isCapsuleUnlocked(capsule, '2028-05-10'), true);
  assert.equal(isCapsuleUnlocked({ ...capsule, unlockDateISO: '' }, '2028-05-10'), false);
  assert.equal(isCapsuleUnlocked({ ...capsule, unlockDateISO: 'invalid' }, '2028-05-10'), false);
  assert.equal(isCapsuleUnlocked({ ...capsule, unlockDateISO: '2026-1-1' }, '2028-05-10'), false);
});

test('toggleCirclePollVote enforces single vote and allows toggling/switching', () => {
  const poll = {
    id: 'p1',
    question: 'Meetup day?',
    options: [
      { id: 'a', label: 'Friday', voterIds: [] as string[] },
      { id: 'b', label: 'Saturday', voterIds: [] as string[] },
    ],
    createdAtMs: 1,
  };
  const afterA = toggleCirclePollVote(poll, 'a', 'u1');
  assert.deepEqual(afterA.options[0].voterIds, ['u1']);
  const afterSwitch = toggleCirclePollVote(afterA, 'b', 'u1');
  assert.deepEqual(afterSwitch.options[0].voterIds, []);
  assert.deepEqual(afterSwitch.options[1].voterIds, ['u1']);
  const afterUnvote = toggleCirclePollVote(afterSwitch, 'b', 'u1');
  assert.deepEqual(afterUnvote.options[1].voterIds, []);
});

test('computeRealPulseTopics extracts real hashtags and excludes hidden topics', () => {
  const posts = [
    { id: 'p1', caption: 'Golden hour at #Studio #CampusLife' },
    { id: 'p2', caption: 'Night review #studio #finals #finals_week' },
  ] as PostItem[];
  const topics = computeRealPulseTopics(posts, [], ['finals']);
  assert.equal(topics[0].topic, 'studio');
  assert.equal(topics[0].count, 2);
  assert.equal(topics.some((t) => t.topic === 'finals'), false);
  assert.equal(topics.some((t) => t.topic === 'finals_week'), true);
});

test('computeInterestMatches respects opt-in flag and blocked users', () => {
  const users = [
    { uid: 'me', bio: 'Design', major: 'Architecture', collegeName: 'North' },
    { uid: 'u2', bio: 'Architecture and studio design', major: 'Arch', collegeName: 'North' },
    { uid: 'u3', bio: 'Architecture blocked user', major: 'Arch', collegeName: 'North' },
  ] as UserProfile[];
  const hubs = [
    { id: 'h1', name: 'Arch Hub', description: 'Urban design and architecture studio', posts: [] },
  ] as unknown as CollegeHub[];

  const off = computeInterestMatches({
    optIn: false,
    selectedInterests: ['architecture'],
    currentUserId: 'me',
    users,
    hubs,
    blockedIds: ['u3'],
  });
  assert.equal(off.people.length, 0);

  const on = computeInterestMatches({
    optIn: true,
    selectedInterests: ['architecture', 'design'],
    currentUserId: 'me',
    users,
    hubs,
    blockedIds: ['u3'],
  });
  assert.deepEqual(on.people.map((p) => p.user.uid), ['u2']);
  assert.equal(on.hubs.length, 1);

  const falsePositives = computeInterestMatches({
    optIn: true,
    selectedInterests: ['coding', 'design'],
    currentUserId: 'me',
    users: [
      { uid: 'u4', bio: 'Happy student guide building friendships', major: 'Biology', collegeName: 'North' } as UserProfile,
    ],
    hubs: [],
    blockedIds: [],
  });
  assert.equal(falsePositives.people.length, 0);
});
