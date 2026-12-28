export type V3SectionId =
  | 'radar'
  | 'events'
  | 'rooms'
  | 'confessions'
  | 'battles'
  | 'memories'
  | 'albums'
  | 'insights';

export type HubEventCategory =
  | 'festival'
  | 'workshop'
  | 'sports'
  | 'competition'
  | 'cultural'
  | 'meetup'
  | 'education'
  | 'community';

export interface HubEvent {
  id: string;
  title: string;
  description: string;
  category: HubEventCategory;
  hubId?: string;
  hubName?: string;
  organizerId: string;
  organizerName: string;
  dateISO: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string;
  venue: string;
  isOnline: boolean;
  capacity?: number;
  visibility: 'public' | 'hub_only';
  status: 'active' | 'cancelled';
  goingIds: string[];
  interestedIds: string[];
  savedIds: string[];
  coverTone: string;
  createdAtMs: number;
}

export type HubRoomCategory =
  | 'technology'
  | 'gaming'
  | 'education'
  | 'exam_prep'
  | 'automobiles'
  | 'photography'
  | 'music'
  | 'college'
  | 'general'
  | 'hobbies';

export interface HubRoomMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  text: string;
  replyToId?: string;
  pinned?: boolean;
  reactions: Array<{ emoji: string; userIds: string[] }>;
  createdAtMs: number;
}

export interface HubRoom {
  id: string;
  name: string;
  description: string;
  rules: string;
  category: HubRoomCategory;
  ownerId: string;
  isPrivate: boolean;
  maxMembers?: number;
  status: 'open' | 'archived';
  memberIds: string[];
  mutedByIds: string[];
  messages: HubRoomMessage[];
  createdAtMs: number;
}

export interface HubConfession {
  id: string;
  hubId: string;
  hubName: string;
  text: string;
  authorHash: string; // Never exposed publicly as real identity
  status: 'approved' | 'pending' | 'removed';
  reactions: Array<{ emoji: string; userIds: string[] }>;
  comments: Array<{ id: string; text: string; createdAtMs: number }>;
  reportsCount: number;
  createdAtMs: number;
}

export type HubBattleFormat = 'photo' | 'creative' | 'music' | 'poll' | 'club' | 'opinion';

export interface HubBattleOption {
  id: string;
  label: string;
  submittedBy: string;
  voterIds: string[]; // Never displayed publicly
}

export interface HubBattle {
  id: string;
  title: string;
  prompt: string;
  format: HubBattleFormat;
  creatorId: string;
  creatorName: string;
  options: HubBattleOption[];
  resultsVisible: 'always' | 'after_vote' | 'when_closed';
  status: 'open' | 'closed';
  closesAtMs: number;
  createdAtMs: number;
}

export type ProfileMoodKey =
  | 'studying'
  | 'available'
  | 'busy'
  | 'exploring'
  | 'listening'
  | 'event';

export interface ProfileMoodState {
  mood: ProfileMoodKey;
  message: string;
  accentHex: string;
  expiresAtMs: number;
  visible: boolean;
  updatedAtMs: number;
}

export interface SharedAlbumItem {
  id: string;
  contributorId: string;
  contributorName: string;
  caption: string;
  mediaUrl?: string;
  tone: string;
  reactions: string[];
  createdAtMs: number;
}

export interface SharedAlbum {
  id: string;
  title: string;
  description: string;
  ownerId: string;
  contributorIds: string[];
  isPrivate: boolean;
  items: SharedAlbumItem[];
  archived?: boolean;
  createdAtMs: number;
}

export interface AchievementStatus {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  unlocked: boolean;
}
