import type { V3SectionId } from './v3';

export type V4SectionId =
  | 'pulse'
  | 'legacy'
  | 'circle'
  | 'daily_drop'
  | 'spotlight'
  | 'time_capsule'
  | 'match';

export type DiscoverSectionId = V4SectionId | V3SectionId;

export type LegacyChapterCategory =
  | 'festival'
  | 'workshop'
  | 'sports'
  | 'cultural'
  | 'club'
  | 'achievement'
  | 'creative'
  | 'graduation';

export interface LegacyEntry {
  id: string;
  hubId: string;
  hubName: string;
  year: string; // e.g. '2026'
  chapter: LegacyChapterCategory;
  title: string;
  story: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  creditPublicly: boolean; // Privacy attribution choice
  consentConfirmed: boolean; // People-in-media & voluntary submission consent
  isGraduationNote: boolean;
  status: 'approved' | 'pending' | 'removed';
  reportsCount: number;
  createdAtMs: number;
}

export interface CirclePollOption {
  id: string;
  label: string;
  voterIds: string[];
}

export interface CirclePoll {
  id: string;
  question: string;
  options: CirclePollOption[];
  createdAtMs: number;
}

export interface CircleMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  pinned?: boolean;
  createdAtMs: number;
}

export interface HubCircle {
  id: string;
  name: string;
  purpose: string;
  ownerId: string;
  memberIds: string[];
  mutedByIds: string[];
  polls: CirclePoll[];
  messages: CircleMessage[];
  createdAtMs: number;
}

export interface DailyDropPrompt {
  id: string;
  prompt: string;
  tag: string;
}

export interface DailyDropResponse {
  id: string;
  promptId: string;
  promptText: string;
  authorId: string;
  authorName: string;
  text: string;
  saved: boolean;
  createdAtMs: number;
}

export type SpotlightCategory =
  | 'photography'
  | 'art'
  | 'design'
  | 'music'
  | 'coding'
  | 'sports'
  | 'writing'
  | 'fashion';

export interface SpotlightEntry {
  id: string;
  title: string;
  description: string;
  category: SpotlightCategory;
  authorId: string;
  authorName: string;
  authorUsername: string;
  status: 'approved' | 'pending' | 'removed';
  appreciatedByIds: string[];
  reportsCount: number;
  createdAtMs: number;
}

export type TimeCapsuleVisibility = 'private' | 'circle' | 'college';

export interface TimeCapsule {
  id: string;
  title: string;
  message: string;
  ownerId: string;
  ownerName: string;
  recipientsLabel: string;
  visibility: TimeCapsuleVisibility;
  unlockDateISO: string; // YYYY-MM-DD
  consentConfirmed: boolean;
  createdAtMs: number;
}

export type InterestKey =
  | 'design'
  | 'architecture'
  | 'photography'
  | 'coding'
  | 'music'
  | 'sports'
  | 'gaming'
  | 'writing'
  | 'film'
  | 'exam_prep';

export interface HubV4State {
  legacyEntries: LegacyEntry[];
  circles: HubCircle[];
  dailyDropResponses: DailyDropResponse[];
  skippedDropIds: string[];
  spotlightEntries: SpotlightEntry[];
  timeCapsules: TimeCapsule[];
  selectedInterests: InterestKey[];
  matchOptIn: boolean;
  hiddenPulseTopics: string[];
}
