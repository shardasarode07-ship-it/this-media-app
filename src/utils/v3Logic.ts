import type {
  AchievementStatus,
  HubBattle,
  HubEvent,
  HubRoom,
  ProfileMoodState,
} from '../types/v3';

export const CONFESSION_COOLDOWN_MS = 60_000;

/** Enforce anti-spam cooldown before submitting another anonymous confession. */
export function checkConfessionRateLimit(
  lastSubmittedAtMs: number | null | undefined,
  nowMs: number = Date.now(),
  cooldownMs: number = CONFESSION_COOLDOWN_MS,
): { allowed: boolean; waitSec: number } {
  if (!lastSubmittedAtMs || lastSubmittedAtMs <= 0) {
    return { allowed: true, waitSec: 0 };
  }
  const elapsed = nowMs - lastSubmittedAtMs;
  if (elapsed >= cooldownMs) {
    return { allowed: true, waitSec: 0 };
  }
  return {
    allowed: false,
    waitSec: Math.max(1, Math.ceil((cooldownMs - elapsed) / 1000)),
  };
}

/** Toggle Event RSVP status ('going' | 'interested' | 'none') while respecting capacity. */
export function toggleEventRsvp(
  event: HubEvent,
  userId: string,
  target: 'going' | 'interested',
): { event: HubEvent; error?: string } {
  if (event.status === 'cancelled') {
    return { event, error: 'This event has been cancelled.' };
  }
  const wasGoing = event.goingIds.includes(userId);
  const wasInterested = event.interestedIds.includes(userId);

  if (target === 'going') {
    if (wasGoing) {
      return {
        event: { ...event, goingIds: event.goingIds.filter((id) => id !== userId) },
      };
    }
    if (event.capacity && event.goingIds.length >= event.capacity) {
      return { event, error: 'Event capacity reached. Mark Interested instead.' };
    }
    return {
      event: {
        ...event,
        goingIds: [...event.goingIds, userId],
        interestedIds: event.interestedIds.filter((id) => id !== userId),
      },
    };
  }

  return {
    event: {
      ...event,
      interestedIds: wasInterested
        ? event.interestedIds.filter((id) => id !== userId)
        : [...event.interestedIds, userId],
      goingIds: wasInterested ? event.goingIds : event.goingIds.filter((id) => id !== userId),
    },
  };
}

/** Join or leave a HUB Room while respecting member caps and archived status. */
export function toggleRoomMembership(
  room: HubRoom,
  userId: string,
): { room: HubRoom; joined: boolean; error?: string } {
  const isMember = room.memberIds.includes(userId);
  if (isMember) {
    if (room.ownerId === userId) {
      return { room, joined: true, error: 'Room owner cannot leave — archive the room instead.' };
    }
    return {
      room: { ...room, memberIds: room.memberIds.filter((id) => id !== userId) },
      joined: false,
    };
  }
  if (room.status === 'archived') {
    return { room, joined: false, error: 'This room is archived.' };
  }
  if (room.maxMembers && room.memberIds.length >= room.maxMembers) {
    return { room, joined: false, error: 'This room has reached its member limit.' };
  }
  return {
    room: { ...room, memberIds: [...room.memberIds, userId] },
    joined: true,
  };
}

/** Strictly enforce single-vote-per-user inside a HUB Battle / poll. */
export function castBattleVote(
  battle: HubBattle,
  optionId: string,
  userId: string,
  nowMs: number = Date.now(),
): { battle: HubBattle; error?: string } {
  if (battle.status === 'closed' || battle.closesAtMs <= nowMs) {
    return { battle, error: 'Voting is closed for this challenge.' };
  }
  const hasOption = battle.options.some((o) => o.id === optionId);
  if (!hasOption) {
    return { battle, error: 'Option not found.' };
  }
  const alreadyVotedForSame = battle.options.some(
    (o) => o.id === optionId && o.voterIds.includes(userId),
  );
  if (alreadyVotedForSame) {
    return { battle, error: 'You already voted for this option.' };
  }

  return {
    battle: {
      ...battle,
      options: battle.options.map((opt) => {
        const cleaned = opt.voterIds.filter((id) => id !== userId);
        if (opt.id === optionId) {
          return { ...opt, voterIds: [...cleaned, userId] };
        }
        return { ...opt, voterIds: cleaned };
      }),
    },
  };
}

export function getActiveMood(
  mood: ProfileMoodState | null | undefined,
  nowMs: number = Date.now(),
): ProfileMoodState | null {
  if (!mood || !mood.visible) return null;
  if (mood.expiresAtMs <= nowMs) return null;
  return mood;
}

/** Compute honest, non-fabricated participation achievements strictly from actual user counts. */
export function computeAchievements(stats: {
  postsCreated: number;
  commentsWritten: number;
  eventsCreated: number;
  eventsAttending: number;
  roomsJoined: number;
  storiesShared: number;
  albumsCreated: number;
}): AchievementStatus[] {
  const specs = [
    {
      id: 'contributor',
      title: 'Community Contributor',
      description: 'Publish posts to share ideas with your network.',
      current: stats.postsCreated,
      target: 3,
    },
    {
      id: 'organizer',
      title: 'Event Organizer',
      description: 'Host a campus meetup, workshop, or festival.',
      current: stats.eventsCreated,
      target: 1,
    },
    {
      id: 'discussion',
      title: 'Discussion Starter',
      description: 'Contribute comments or join topic conversations.',
      current: stats.commentsWritten + stats.roomsJoined,
      target: 3,
    },
    {
      id: 'explorer',
      title: 'Campus Explorer',
      description: 'RSVP Going to campus or community events.',
      current: stats.eventsAttending,
      target: 2,
    },
    {
      id: 'storyteller',
      title: 'Storyteller',
      description: 'Share stories or create collaborative albums.',
      current: stats.storiesShared + stats.albumsCreated,
      target: 2,
    },
  ];

  return specs.map((s) => ({
    ...s,
    unlocked: s.current >= s.target,
  }));
}
