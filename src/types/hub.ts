export type PrimaryNavTab = 'home' | 'hubs' | 'reels' | 'search' | 'profile';

export type OverlayScreen = 'notifications' | 'messages' | 'settings' | 'discover' | null;

export type VerificationMethod = 'email' | 'invite_code' | 'admin_approval';

export type MembershipStatus = 'none' | 'pending' | 'verified' | 'rejected';

export type MessagePermission = 'following' | 'hub_members' | 'requests';

export interface UserProfile {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  website?: string;
  avatarUrl: string;
  avatarInitials: string;
  avatarTone: string;
  collegeId?: string;
  collegeName?: string;
  major?: string;
  year?: string;
  isPrivate: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
}

export interface UserSettings {
  messagePermission: MessagePermission;
  minorSafeDefaults: boolean;
  hideCollegePublicly: boolean;
  notifyLikes: boolean;
  notifyComments: boolean;
  notifyFollows: boolean;
  notifyHubs: boolean;
  notifyMessages: boolean;
  notifyStories?: boolean;
  notifyReels?: boolean;
  activityStatus?: boolean;
  readReceipts?: boolean;
  storyReplies?: 'everyone' | 'followers' | 'off';
  commentPermission?: 'everyone' | 'following' | 'off';
  hiddenStoryFromIds?: string[];
  mutedIds?: string[];
  restrictedIds?: string[];
}

export interface PostComment {
  id: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  text: string;
  createdAtMs: number;
  likesCount?: number;
  likedByMe?: boolean;
  parentCommentId?: string;
}

export interface SavedCollection {
  id: string;
  name: string;
  postIds: string[];
  reelIds: string[];
  createdAtMs: number;
}

export interface PostItem {
  id: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  authorInitials: string;
  authorTone: string;
  caption: string;
  mediaUrl?: string;
  mediaType: 'image' | 'video' | 'none';
  mediaCount?: number;
  hubId?: string;
  hubName?: string;
  likesCount: number;
  likedByMe: boolean;
  repostsCount?: number;
  comments: PostComment[];
  createdAtMs: number;
  isLocalPreviewOnly?: boolean;
  location?: string;
}

export interface RepostRecord {
  id: string;
  userId: string;
  originalPostId: string;
  optionalNote?: string;
  createdAtMs: number;
}

export interface StoryItem {
  id: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  authorInitials: string;
  authorTone: string;
  caption: string;
  mediaUrl?: string;
  mediaType: 'image' | 'video';
  backdropTone: string;
  createdAtMs: number;
  expiresAtMs: number;
  viewed: boolean;
  isLocalPreviewOnly?: boolean;
  viewers?: string[];
  reactions?: { userId: string; emoji: string; createdAtMs: number }[];
  audience?: 'everyone' | 'close_friends';
  location?: string;
  archived?: boolean;
}

export interface StoryHighlight {
  id: string;
  ownerId: string;
  title: string;
  coverTone: string;
  coverUrl?: string;
  storyIds: string[];
  createdAtMs: number;
}

export interface ContentDraft {
  id: string;
  mode: CreateContentMode;
  text: string;
  location?: string;
  hubId?: string;
  audience?: 'everyone' | 'close_friends';
  updatedAtMs: number;
}

export type NoteAudience = 'mutual_followers' | 'close_friends';

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  bpm: number;
  mood: string;
  palette: string;
  accentHex: string;
  chordFreqs: number[][];
  waveform: 'sine' | 'triangle';
}

export interface NoteMusicAttachment {
  trackId: string;
  title: string;
  artist: string;
  clipStartSec: number;
  clipDurationSec: number;
}

export interface NoteItem {
  id: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  authorInitials: string;
  authorTone: string;
  text: string;
  audience: NoteAudience;
  music?: NoteMusicAttachment;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface ReelItem {
  id: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  authorInitials: string;
  authorTone: string;
  caption: string;
  audioLabel: string;
  mediaUrl?: string;
  isVideoFile?: boolean;
  viewsCount?: number;
  backdropTone: string;
  likesCount: number;
  likedByMe: boolean;
  comments: PostComment[];
  createdAtMs: number;
  isLocalPreviewOnly?: boolean;
}

export interface CollegeHubMember {
  userId: string;
  displayName: string;
  username: string;
  major: string;
  year: string;
  initials: string;
  tone: string;
  status: 'verified' | 'pending';
  verificationMethod: VerificationMethod;
}

export interface CollegeHub {
  id: string;
  name: string;
  shortName: string;
  city: string;
  description: string;
  bannerUrl?: string;
  bannerTone: string;
  domain: string;
  inviteCode: string;
  membersCount: number;
  verifiedCountLabel: string;
  myStatus: MembershipStatus;
  verificationMethod?: VerificationMethod;
  members: CollegeHubMember[];
  posts: PostItem[];
}

export interface NotificationItem {
  id: string;
  type: 'like' | 'comment' | 'follow' | 'hub' | 'message' | 'request' | 'repost' | 'story';
  actorName: string;
  actorUsername: string;
  actorInitials: string;
  actorTone: string;
  text: string;
  createdAtMs: number;
  read: boolean;
  targetTab?: PrimaryNavTab;
  targetId?: string;
}

export type MessageDeliveryStatus = 'sent' | 'delivered' | 'read';

export type ChatReactionEmoji = '❤️' | '😂' | '😮' | '🔥' | '👍';

export type ChatThemeId =
  | 'hub_default'
  | 'midnight'
  | 'violet_mist'
  | 'ice_crystal'
  | 'aurora'
  | 'minimal_black'
  | 'custom';

export type ChatBackgroundId =
  | 'default'
  | 'obsidian'
  | 'vignette'
  | 'grid'
  | 'plum_gradient'
  | 'dusk_gradient'
  | 'ocean_gradient'
  | 'rose_gradient'
  | 'frost_texture'
  | 'grain_texture'
  | 'prism_texture'
  | 'satin_texture'
  | 'custom_image';

export type ChatFontStyle = 'dm_sans' | 'bricolage' | 'system' | 'mono';

export type ChatDensity = 'compact' | 'comfortable' | 'spacious';

export type DisappearingDuration = 'off' | '24h' | '7d' | '30d';

export interface ChatNotificationSettings {
  muted: boolean;
  messages: boolean;
  calls: boolean;
  previews: boolean;
  sound: boolean;
}

export interface ChatPrivacySettings {
  readReceipts: boolean;
  onlineStatus: boolean;
  typingIndicator: boolean;
  restricted: boolean;
  disappearing: DisappearingDuration;
}

export interface ChatSettings {
  themeId: ChatThemeId;
  backgroundId: ChatBackgroundId;
  customBackgroundUrl?: string;
  outgoingColor?: string;
  incomingColor?: string;
  accentColor?: string;
  glassTransparency: number; // 0.35 - 0.98 surface alpha
  bubbleTransparency: number; // 0.40 - 0.98 bubble alpha
  blurIntensity: number; // 0 - 36 px
  borderIntensity: number; // 0 - 0.45 alpha
  glowIntensity: number; // 0 - 0.40 alpha
  ambientLighting: boolean;
  bubbleRoundness: number; // 8 - 28 px
  fontSize: number; // 12 - 18 px
  fontStyle: ChatFontStyle;
  density: ChatDensity;
  notifications: ChatNotificationSettings;
  privacy: ChatPrivacySettings;
}

export interface MessageAttachment {
  id: string;
  kind: 'image' | 'video' | 'file';
  name: string;
  url: string;
  sizeBytes?: number;
  mimeType?: string;
  durationSec?: number;
  isLocalPreviewOnly?: boolean;
}

export interface VoiceMessageData {
  url?: string;
  durationSec: number;
  waveform: number[];
  isLocalPreviewOnly?: boolean;
}

export interface MessageReaction {
  emoji: ChatReactionEmoji;
  userIds: string[];
}

export interface MessageReplyRef {
  messageId: string;
  senderName: string;
  text: string;
}

export interface MessageItem {
  id: string;
  senderId: string;
  text: string;
  createdAtMs: number;
  editedAtMs?: number;
  expiresAtMs?: number;
  status?: MessageDeliveryStatus;
  pinned?: boolean;
  saved?: boolean;
  forwardedFrom?: string;
  sharedPostId?: string;
  replyToNoteText?: string;
  replyToNoteMusic?: string;
  replyTo?: MessageReplyRef;
  attachments?: MessageAttachment[];
  voice?: VoiceMessageData;
  reactions?: MessageReaction[];
}

export interface ConversationItem {
  id: string;
  peerId: string;
  peerName: string;
  peerUsername: string;
  peerInitials: string;
  peerTone: string;
  peerCollege?: string;
  peerOnline?: boolean;
  peerActivity?: string;
  status: 'active' | 'request' | 'declined';
  unreadCount: number;
  lastMessage: string;
  updatedAtMs: number;
  pinned?: boolean;
  archived?: boolean;
  muted?: boolean;
  settings?: ChatSettings;
  messages: MessageItem[];
}

export interface ReportRecord {
  id: string;
  targetType: 'user' | 'post' | 'reel' | 'hub_post' | 'message' | 'repost';
  targetId: string;
  reason: string;
  status: 'open' | 'reviewed';
  createdAtMs: number;
}

export type CreateContentMode = 'post' | 'story' | 'reel' | 'note';

export type HubThemeId = 'midnight' | 'aurora' | 'lavender' | 'minimal';

export type GlassIntensity = 'subtle' | 'balanced' | 'crystal';

export type TextScale = 'compact' | 'standard' | 'large';

export interface AppearanceSettings {
  theme: HubThemeId;
  glassIntensity: GlassIntensity;
  ambientLighting: boolean;
  motionEffects: boolean;
  textScale?: TextScale;
  highContrast?: boolean;
}

