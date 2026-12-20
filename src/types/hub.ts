export type PrimaryNavTab = 'home' | 'hubs' | 'reels' | 'search' | 'profile';

export type OverlayScreen = 'notifications' | 'messages' | 'settings' | null;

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
}

export interface PostComment {
  id: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  text: string;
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
}

export interface NoteItem {
  id: string;
  authorId: string;
  authorUsername: string;
  authorName: string;
  authorInitials: string;
  authorTone: string;
  text: string;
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
  type: 'like' | 'comment' | 'follow' | 'hub' | 'message' | 'request' | 'repost';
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

export interface MessageItem {
  id: string;
  senderId: string;
  text: string;
  createdAtMs: number;
}

export interface ConversationItem {
  id: string;
  peerId: string;
  peerName: string;
  peerUsername: string;
  peerInitials: string;
  peerTone: string;
  peerCollege?: string;
  status: 'active' | 'request' | 'declined';
  unreadCount: number;
  lastMessage: string;
  updatedAtMs: number;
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

export interface AppearanceSettings {
  theme: HubThemeId;
  glassIntensity: GlassIntensity;
  ambientLighting: boolean;
  motionEffects: boolean;
}

