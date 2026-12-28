import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFESSION_COOLDOWN_MS,
  castBattleVote,
  checkConfessionRateLimit,
  computeAchievements,
  getActiveMood,
  toggleEventRsvp,
  toggleRoomMembership,
} from './v3Logic';
import type { HubBattle, HubEvent, HubRoom } from '../types/v3';

test('confession rate limit enforces cooldown cleanly', () => {
  assert.deepEqual(checkConfessionRateLimit(null, 10000), { allowed: true, waitSec: 0 });
  const blocked = checkConfessionRateLimit(10_000, 25_000, CONFESSION_COOLDOWN_MS);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.waitSec, 45);
  assert.deepEqual(checkConfessionRateLimit(10_000, 80_000, CONFESSION_COOLDOWN_MS), {
    allowed: true,
    waitSec: 0,
  });
});

test('event RSVP respects capacity, exclusivity, and cancelled status', () => {
  const base: HubEvent = {
    id: 'ev1',
    title: 'Design Jam',
    description: 'Studio jam',
    category: 'workshop',
    organizerId: 'u1',
    organizerName: 'Alex',
    dateISO: '2026-12-30',
    startTime: '17:00',
    endTime: '19:00',
    venue: 'Lab 2',
    isOnline: false,
    capacity: 1,
    visibility: 'public',
    status: 'active',
    goingIds: [],
    interestedIds: ['u2'],
    savedIds: [],
    coverTone: 'from-cyan-500/30 to-violet-600/30',
    createdAtMs: 1,
  };

  const r1 = toggleEventRsvp(base, 'u2', 'going');
  assert.deepEqual(r1.event.goingIds, ['u2']);
  assert.deepEqual(r1.event.interestedIds, []);

  const full = toggleEventRsvp(r1.event, 'u3', 'going');
  assert.ok(full.error);
  assert.deepEqual(full.event.goingIds, ['u2']);

  const cancel = toggleEventRsvp(r1.event, 'u2', 'going');
  assert.deepEqual(cancel.event.goingIds, []);

  const cancelledEvent = { ...base, status: 'cancelled' as const };
  assert.ok(toggleEventRsvp(cancelledEvent, 'u2', 'going').error);
});

test('room membership enforces owner lock, maxMembers, and archive state', () => {
  const room: HubRoom = {
    id: 'r1',
    name: 'Tech Lab',
    description: 'Tech talk',
    rules: 'Be respectful',
    category: 'technology',
    ownerId: 'owner',
    isPrivate: false,
    maxMembers: 2,
    status: 'open',
    memberIds: ['owner'],
    mutedByIds: [],
    messages: [],
    createdAtMs: 1,
  };

  assert.ok(toggleRoomMembership(room, 'owner').error);
  const joined = toggleRoomMembership(room, 'u2');
  assert.equal(joined.joined, true);
  assert.deepEqual(joined.room.memberIds, ['owner', 'u2']);

  const capHit = toggleRoomMembership(joined.room, 'u3');
  assert.equal(capHit.joined, false);
  assert.ok(capHit.error);

  const left = toggleRoomMembership(joined.room, 'u2');
  assert.equal(left.joined, false);
  assert.deepEqual(left.room.memberIds, ['owner']);

  assert.ok(toggleRoomMembership({ ...room, status: 'archived' }, 'u3').error);
});

test('battle voting enforces single vote per user and closing time', () => {
  const battle: HubBattle = {
    id: 'b1',
    title: 'Sunset Spot',
    prompt: 'Best campus golden hour',
    format: 'photo',
    creatorId: 'u1',
    creatorName: 'Alex',
    options: [
      { id: 'o1', label: 'Library Roof', submittedBy: 'Maya', voterIds: [] },
      { id: 'o2', label: 'Atrium Court', submittedBy: 'Devon', voterIds: [] },
    ],
    resultsVisible: 'always',
    status: 'open',
    closesAtMs: 100_000,
    createdAtMs: 1,
  };

  const v1 = castBattleVote(battle, 'o1', 'me', 50_000);
  assert.deepEqual(v1.battle.options[0].voterIds, ['me']);

  const dup = castBattleVote(v1.battle, 'o1', 'me', 50_000);
  assert.ok(dup.error);

  const switchVote = castBattleVote(v1.battle, 'o2', 'me', 50_000);
  assert.deepEqual(switchVote.battle.options[0].voterIds, []);
  assert.deepEqual(switchVote.battle.options[1].voterIds, ['me']);

  assert.ok(castBattleVote(battle, 'o1', 'me', 120_000).error);
});

test('profile mood expiry and honest achievements compute accurately', () => {
  assert.equal(
    getActiveMood(
      { mood: 'studying', message: 'Finals', accentHex: '#29E3FF', expiresAtMs: 1000, visible: true, updatedAtMs: 1 },
      2000,
    ),
    null,
  );
  assert.ok(
    getActiveMood(
      { mood: 'studying', message: 'Finals', accentHex: '#29E3FF', expiresAtMs: 5000, visible: true, updatedAtMs: 1 },
      2000,
    ),
  );

  const ach = computeAchievements({
    postsCreated: 3,
    commentsWritten: 2,
    eventsCreated: 1,
    eventsAttending: 0,
    roomsJoined: 1,
    storiesShared: 0,
    albumsCreated: 1,
  });
  assert.equal(ach.find((a) => a.id === 'contributor')?.unlocked, true);
  assert.equal(ach.find((a) => a.id === 'organizer')?.unlocked, true);
  assert.equal(ach.find((a) => a.id === 'discussion')?.unlocked, true);
  assert.equal(ach.find((a) => a.id === 'explorer')?.unlocked, false);
  assert.equal(ach.find((a) => a.id === 'storyteller')?.unlocked, false);
});
