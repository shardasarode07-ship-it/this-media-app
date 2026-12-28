import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Bookmark,
  CheckCircle2,
  Clapperboard,
  Copy,
  Flag,
  Grid3X3,
  Link2,
  Lock,
  MessageCircle,
  Play,
  Plus,
  Repeat2,
  Settings,
  Share2,
  X,
} from 'lucide-react';
import type { PostItem, ReelItem, StoryHighlight, UserProfile } from '../types/hub';
import type { ProfileMoodState } from '../types/v3';
import {
  FIELD_LIMITS,
  formatCompactCount,
  isValidUsername,
  normalizeWebsiteUrl,
  sanitizeText,
  type RepostViewEntry,
} from '../utils/hubLogic';
import { Avatar, ResilientImage } from './GlassUI';
import { ProfileMoodBar } from './v3/ProfileMoodBar';

type ProfileContentTab = 'posts' | 'reels' | 'reposts';

interface ProfileViewProps {
  profile: UserProfile;
  isMe: boolean;
  isFollowing: boolean;
  isBlocked: boolean;
  isHubVerified?: boolean;
  hideCollegePublicly: boolean;
  posts: PostItem[];
  reels: ReelItem[];
  repostEntries: RepostViewEntry[];
  allUsers?: UserProfile[];
  followingIds?: string[];
  highlights?: StoryHighlight[];
  mood?: ProfileMoodState | null;
  onSaveMood?: (mood: ProfileMoodState) => void;
  onClearMood?: () => void;
  onOpenHighlights?: (highlightId?: string) => void;
  onOpenSaved?: () => void;
  onRemoveFollower?: (userId: string) => void;
  onBack?: () => void;
  onToggleFollow: (userId: string) => void;
  onMessageUser: (user: UserProfile) => void;
  onShareProfile: (user: UserProfile) => void;
  onUpdateProfile: (updates: {
    displayName: string;
    username: string;
    bio: string;
    website: string;
  }) => void;
  onOpenSettings: () => void;
  onToggleBlock: (userId: string) => void;
  onReportUser: (user: UserProfile) => void;
  onSelectPost: (post: PostItem) => void;
  onSelectReel: (reel: ReelItem) => void;
  onOpenAuthor: (userId: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  isMe,
  isFollowing,
  isBlocked,
  isHubVerified = false,
  hideCollegePublicly,
  posts,
  reels,
  repostEntries,
  allUsers = [],
  followingIds = [],
  highlights = [],
  mood = null,
  onSaveMood,
  onClearMood,
  onOpenHighlights,
  onOpenSaved,
  onRemoveFollower,
  onBack,
  onToggleFollow,
  onMessageUser,
  onShareProfile,
  onUpdateProfile,
  onOpenSettings,
  onToggleBlock,
  onReportUser,
  onSelectPost,
  onSelectReel,
  onOpenAuthor,
}) => {
  const [contentTab, setContentTab] = useState<ProfileContentTab>('posts');
  const [editOpen, setEditOpen] = useState(false);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [website, setWebsite] = useState(profile.website || '');
  const [editError, setEditError] = useState('');
  const [listModal, setListModal] = useState<'followers' | 'following' | null>(null);

  // Reset tab smoothly when switching to another profile
  useEffect(() => {
    setContentTab('posts');
  }, [profile.uid]);

  useEffect(() => {
    if (!editOpen && !listModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditOpen(false);
        setListModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editOpen, listModal]);

  const openEdit = () => {
    setDisplayName(profile.displayName);
    setUsername(profile.username);
    setBio(profile.bio);
    setWebsite(profile.website || '');
    setEditError('');
    setEditOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = sanitizeText(displayName, FIELD_LIMITS.displayNameMax);
    const cleanedUser = username.trim().toLowerCase();
    const cleanedBio = sanitizeText(bio, FIELD_LIMITS.bioMax);
    const cleanedWebsite = sanitizeText(website, FIELD_LIMITS.websiteMax);

    if (!cleanedName) {
      setEditError('Display name is required.');
      return;
    }
    if (!isValidUsername(cleanedUser)) {
      setEditError('Username must be 3–30 chars (lowercase letters, numbers, dots, underscores).');
      return;
    }
    if (cleanedWebsite && !normalizeWebsiteUrl(cleanedWebsite)) {
      setEditError('Please enter a valid link (for example, example.com).');
      return;
    }
    onUpdateProfile({
      displayName: cleanedName,
      username: cleanedUser,
      bio: cleanedBio,
      website: cleanedWebsite,
    });
    setEditOpen(false);
  };

  const showCollege = Boolean(profile.collegeName && (!isMe || !hideCollegePublicly));
  const safeWebsite = normalizeWebsiteUrl(profile.website);
  const canViewContent = !isBlocked && (isMe || !profile.isPrivate || isFollowing);

  const tabs: {
    id: ProfileContentTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'posts', label: 'Posts', icon: Grid3X3 },
    { id: 'reels', label: 'Reels', icon: Clapperboard },
    { id: 'reposts', label: 'Reposts', icon: Repeat2 },
  ];

  return (
    <div className="space-y-5 pb-8 hub-view-enter">
      {/* Top Bar — Instagram-style username + settings/actions */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="h-9 w-9 ice-orb-btn flex items-center justify-center text-[#E8E6EE] hover:text-white shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="flex items-center gap-1.5 min-w-0">
            {profile.isPrivate && (
              <Lock className="h-3.5 w-3.5 text-[var(--hub-muted)] shrink-0" aria-label="Private account" />
            )}
            <h1 className="font-[var(--font-display)] text-xl sm:text-2xl font-bold tracking-[-0.03em] text-[#F2F0F5] truncate">
              {profile.username}
            </h1>
            {isHubVerified && (
              <CheckCircle2
                className="h-4 w-4 text-[var(--hub-accent)] shrink-0"
                aria-label="Verified hub member"
              />
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isMe ? (
            <>
              {onOpenSaved && (
                <button
                  type="button"
                  onClick={onOpenSaved}
                  aria-label="Open saved posts and collections"
                  className="h-9 w-9 ice-orb-btn flex items-center justify-center text-[#F2F0F5] hover:text-[var(--hub-accent)]"
                >
                  <Bookmark className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Open settings"
                className="h-9 w-9 ice-orb-btn flex items-center justify-center text-[#F2F0F5] hover:text-[var(--hub-accent)]"
              >
                <Settings className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onToggleBlock(profile.uid)}
                aria-label={isBlocked ? `Unblock ${profile.displayName}` : `Block ${profile.displayName}`}
                className={`h-9 w-9 ice-orb-btn flex items-center justify-center transition ${
                  isBlocked ? 'text-rose-300 border-rose-400/35' : 'text-[#C5C1CE] hover:text-rose-300'
                }`}
              >
                <Ban className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onReportUser(profile)}
                aria-label={`Report ${profile.displayName}`}
                className="h-9 w-9 ice-orb-btn flex items-center justify-center text-[#C5C1CE] hover:text-rose-300 transition"
              >
                <Flag className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Profile Header Section — Clean Ice Glass */}
      <section className="space-y-5 px-1">
        {/* Desktop layout matches calm reference: Avatar | Bio & Link | Stats triplet
            Mobile layout matches Instagram: Row 1 (Avatar + Stats), Row 2 (Name + Bio + Link) */}
        <div className="flex items-center gap-5 sm:gap-7">
          <Avatar
            initials={profile.avatarInitials}
            tone={profile.avatarTone}
            src={profile.avatarUrl}
            alt={profile.displayName}
            size="xl"
            ring="ice"
          />

          {/* Desktop center bio + right stats */}
          <div className="hidden sm:flex flex-1 min-w-0 items-center justify-between gap-6">
            <div className="min-w-0 space-y-1.5 max-w-md">
              <div className="flex items-center gap-2">
                <p className="font-[var(--font-display)] text-xl font-bold text-white truncate">
                  {profile.displayName}
                </p>
              </div>
              {profile.bio && (
                <p className="text-sm text-slate-200/90 leading-relaxed whitespace-pre-wrap">
                  {profile.bio}
                </p>
              )}
              {showCollege && (
                <p className="text-xs text-[var(--hub-muted)]">
                  {profile.collegeName}
                  {profile.major ? ` · ${profile.major}` : ''}
                  {profile.year ? ` · ${profile.year}` : ''}
                </p>
              )}
              {safeWebsite && (
                <a
                  href={safeWebsite.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--hub-accent)] hover:underline max-w-full truncate pt-0.5"
                >
                  <Link2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{safeWebsite.label}</span>
                </a>
              )}
            </div>

            <div className="flex items-center gap-7 lg:gap-9 shrink-0 tabular-nums text-center">
              <div>
                <div className="font-[var(--font-display)] text-xl font-bold text-[#F2F4F8] leading-tight">
                  {formatCompactCount(posts.length)}
                </div>
                <div className="font-mono text-[11px] text-[var(--hub-muted)] mt-0.5">Posts</div>
              </div>
              <button
                type="button"
                onClick={() => setListModal('followers')}
                className="hover:opacity-80 transition rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/50"
              >
                <div className="font-[var(--font-display)] text-xl font-bold text-[#F2F4F8] leading-tight">
                  {formatCompactCount(profile.followersCount)}
                </div>
                <div className="font-mono text-[11px] text-[var(--hub-muted)] mt-0.5">Followers</div>
              </button>
              <button
                type="button"
                onClick={() => setListModal('following')}
                className="hover:opacity-80 transition rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/50"
              >
                <div className="font-[var(--font-display)] text-xl font-bold text-[#F2F4F8] leading-tight">
                  {formatCompactCount(profile.followingCount)}
                </div>
                <div className="font-mono text-[11px] text-[var(--hub-muted)] mt-0.5">Following</div>
              </button>
            </div>
          </div>

          {/* Mobile compact stats triplet */}
          <div className="flex sm:hidden flex-1 items-center justify-around tabular-nums text-center">
            <div>
              <div className="font-[var(--font-display)] text-lg font-bold text-[#F2F4F8] leading-tight">
                {formatCompactCount(posts.length)}
              </div>
              <div className="font-mono text-[10.5px] text-[var(--hub-muted)] mt-0.5">Posts</div>
            </div>
            <button type="button" onClick={() => setListModal('followers')}>
              <div className="font-[var(--font-display)] text-lg font-bold text-[#F2F4F8] leading-tight">
                {formatCompactCount(profile.followersCount)}
              </div>
              <div className="font-mono text-[10.5px] text-[var(--hub-muted)] mt-0.5">Followers</div>
            </button>
            <button type="button" onClick={() => setListModal('following')}>
              <div className="font-[var(--font-display)] text-lg font-bold text-[#F2F4F8] leading-tight">
                {formatCompactCount(profile.followingCount)}
              </div>
              <div className="font-mono text-[10.5px] text-[var(--hub-muted)] mt-0.5">Following</div>
            </button>
          </div>
        </div>

        {/* Mobile Bio Block */}
        <div className="sm:hidden space-y-1">
          <p className="text-sm font-semibold text-white">{profile.displayName}</p>
          {profile.bio && (
            <p className="text-xs text-slate-200/90 leading-relaxed whitespace-pre-wrap">
              {profile.bio}
            </p>
          )}
          {showCollege && (
            <p className="text-[11px] text-[var(--hub-muted)]">
              {profile.collegeName}
              {profile.major ? ` · ${profile.major}` : ''}
              {profile.year ? ` · ${profile.year}` : ''}
            </p>
          )}
          {safeWebsite && (
            <a
              href={safeWebsite.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--hub-accent)] hover:underline pt-0.5"
            >
              <Link2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{safeWebsite.label}</span>
            </a>
          )}
        </div>

        {/* Profile Action Buttons — Asymmetric Gen-Z Editorial Controls */}
        {isMe ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={openEdit}
              className="min-h-[42px] glass-control px-4 text-xs sm:text-[13px] font-semibold text-[#F2F0F5] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              Edit Profile
            </button>
            <button
              type="button"
              onClick={() => onShareProfile(profile)}
              className="min-h-[42px] hub-primary-btn px-4 text-xs sm:text-[13px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5 stroke-[2.25]" />
              Share Profile
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2.5">
            <button
              type="button"
              onClick={() => onToggleFollow(profile.uid)}
              className={`min-h-[42px] px-4 text-xs sm:text-[13px] font-bold inline-flex items-center justify-center transition whitespace-nowrap ${
                isFollowing ? 'glass-control text-[#F2F0F5]' : 'hub-primary-btn'
              }`}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </button>
            <button
              type="button"
              disabled={isBlocked}
              onClick={() => onMessageUser(profile)}
              className="min-h-[42px] glass-control px-4 text-xs sm:text-[13px] font-semibold text-[#F2F0F5] inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-40"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[var(--hub-accent-3)]" />
              Message
            </button>
            <button
              type="button"
              onClick={() => onShareProfile(profile)}
              aria-label={`Share ${profile.displayName}'s profile`}
              className="h-[42px] w-[42px] ice-orb-btn flex items-center justify-center text-[#F2F0F5] shrink-0"
            >
              <Share2 className="h-3.5 w-3.5 text-[var(--hub-accent-3)]" />
            </button>
          </div>
        )}
      </section>

      {/* Optional Temporary Profile Mood */}
      {(mood || (isMe && onSaveMood)) && (
        <ProfileMoodBar
          mood={mood}
          isMe={isMe}
          onSaveMood={(next) => onSaveMood?.(next)}
          onClearMood={() => onClearMood?.()}
        />
      )}

      {/* Story Highlights Row */}
      {(isMe || highlights.length > 0) && (
        <section aria-label="Story highlights" className="px-1">
          <div className="flex items-start gap-4 overflow-x-auto no-scrollbar pb-1">
            {isMe && onOpenHighlights && (
              <button
                type="button"
                onClick={() => onOpenHighlights()}
                className="flex flex-col items-center gap-1.5 shrink-0 group focus-visible:outline-none"
              >
                <span className="h-[60px] w-[60px] rounded-full border border-dashed border-white/25 bg-white/[0.03] flex items-center justify-center text-[var(--hub-accent)] group-hover:border-[var(--hub-accent)]/70 transition">
                  <Plus className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-medium text-[var(--hub-muted)] group-hover:text-white">
                  Highlight
                </span>
              </button>
            )}
            {highlights.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onOpenHighlights?.(h.id)}
                className="flex flex-col items-center gap-1.5 shrink-0 max-w-[70px] group focus-visible:outline-none"
              >
                <span
                  className={`h-[60px] w-[60px] rounded-full p-[2px] bg-gradient-to-br ${h.coverTone} border border-white/25 flex items-center justify-center`}
                >
                  <span className="h-full w-full rounded-full bg-[#0c1018]/80 flex items-center justify-center text-xs font-mono font-bold text-white">
                    {h.storyIds.length}
                  </span>
                </span>
                <span className="text-[11px] font-medium text-[#D6D3DE] truncate w-full text-center">
                  {h.title}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Editorial 3-Tab Bar: Posts | Reels | Reposts (AEVUM-inspired razor underline) */}
      <section aria-label="Profile content">
        <div
          role="tablist"
          aria-label="Profile tabs"
          className="grid grid-cols-3 border-b border-white/[0.1]"
        >
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = contentTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={label}
                onClick={() => setContentTab(id)}
                className={`hub-tab-editorial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--hub-accent)]/50 ${
                  active ? 'text-[#F2F0F5] font-semibold' : 'text-[var(--hub-muted)] hover:text-white font-medium'
                }`}
              >
                <Icon className={`h-[17px] w-[17px] ${active ? 'text-[var(--hub-accent)]' : ''}`} />
                <span className="hidden sm:inline">{label}</span>
                {active && (
                  <span className="hub-tab-editorial-bar" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        <div className="pt-3 hub-view-enter" key={contentTab}>
          {isBlocked ? (
            <div className="glass-panel rounded-2xl p-10 text-center space-y-2">
              <Ban className="h-6 w-6 text-[var(--hub-muted)] mx-auto" />
              <p className="text-sm font-medium text-white">Account blocked</p>
              <p className="text-xs text-[var(--hub-muted)]">
                Unblock @{profile.username} to view their posts, reels, and reposts.
              </p>
            </div>
          ) : !canViewContent ? (
            <div className="glass-panel rounded-2xl p-10 text-center space-y-2">
              <div className="h-12 w-12 rounded-full border border-white/15 bg-white/[0.04] flex items-center justify-center mx-auto">
                <Lock className="h-5 w-5 text-[var(--hub-accent)]" />
              </div>
              <p className="text-sm font-semibold text-white">This account is private</p>
              <p className="text-xs text-[var(--hub-muted)]">
                Follow @{profile.username} to see their posts, reels, and reposts.
              </p>
            </div>
          ) : contentTab === 'posts' ? (
            posts.length === 0 ? (
              <div className="glass-panel rounded-2xl p-10 text-center space-y-1.5">
                <Grid3X3 className="h-6 w-6 text-[var(--hub-muted)] mx-auto" />
                <p className="text-sm font-medium text-white">No posts yet</p>
                <p className="text-xs text-[var(--hub-muted)]">
                  {isMe ? 'Photos and updates you share will appear here.' : `@${profile.username} hasn’t shared any posts yet.`}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1 sm:gap-2">
                {posts.map((post) => {
                  const hasMulti = (post.mediaCount ?? 1) > 1;
                  const isVideo = post.mediaType === 'video';
                  return (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => onSelectPost(post)}
                      aria-label={`Open post by ${post.authorName}`}
                      className="group relative aspect-square overflow-hidden rounded-[6px] sm:rounded-[10px] bg-[#111016] border border-white/[0.06] hover:border-[var(--hub-accent)]/45 transition-all text-left"
                    >
                      {post.mediaType === 'image' && post.mediaUrl ? (
                        <ResilientImage
                          src={post.mediaUrl}
                          alt={post.caption}
                          aspectClass="aspect-square"
                          fallbackLabel={post.authorName}
                          className="transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : isVideo && post.mediaUrl ? (
                        <video
                          src={post.mediaUrl}
                          muted
                          playsInline
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full p-2.5 sm:p-4 flex items-center justify-center bg-gradient-to-br from-[#16141d] to-[#0e0d12] text-[11px] sm:text-xs text-[#E4E1EB] text-center leading-snug">
                          <span className="line-clamp-4">{post.caption}</span>
                        </div>
                      )}

                      {(hasMulti || isVideo) && (
                        <span
                          className="absolute top-2 right-2 h-6 w-6 rounded-[6px_2px_6px_6px] bg-black/55 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white"
                          aria-hidden="true"
                        >
                          {isVideo ? <Play className="h-3 w-3 fill-current" /> : <Copy className="h-3 w-3" />}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )
          ) : contentTab === 'reels' ? (
            reels.length === 0 ? (
              <div className="glass-panel rounded-2xl p-10 text-center space-y-1.5">
                <Clapperboard className="h-6 w-6 text-[var(--hub-muted)] mx-auto" />
                <p className="text-sm font-medium text-white">No reels yet</p>
                <p className="text-xs text-[var(--hub-muted)]">
                  {isMe ? 'Vertical videos you upload will appear here.' : `@${profile.username} hasn’t uploaded any reels yet.`}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1 sm:gap-2">
                {reels.map((reel) => (
                  <button
                    key={reel.id}
                    type="button"
                    onClick={() => onSelectReel(reel)}
                    aria-label={`Play reel by ${reel.authorName}`}
                    className="group relative aspect-[9/16] overflow-hidden rounded-[6px] sm:rounded-[10px] bg-[#111016] border border-white/[0.06] hover:border-[var(--hub-accent)]/45 transition-all text-left"
                  >
                    {reel.isVideoFile && reel.mediaUrl ? (
                      <video
                        src={reel.mediaUrl}
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ResilientImage
                        src={reel.mediaUrl}
                        alt={reel.caption}
                        aspectClass="aspect-[9/16]"
                        fallbackLabel={reel.authorName}
                        className="transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15" />
                    <div className="absolute bottom-2 left-2 right-2 flex items-center gap-1 text-white text-[11px] font-mono tabular-nums">
                      <Play className="h-3 w-3 fill-current shrink-0 text-[var(--hub-accent)]" />
                      <span>{formatCompactCount(reel.viewsCount ?? reel.likesCount)}</span>
                    </div>
                  </button>
                ))}
              </div>
            )
          ) : repostEntries.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center space-y-1.5">
              <Repeat2 className="h-6 w-6 text-[var(--hub-muted)] mx-auto" />
              <p className="text-sm font-medium text-white">No reposts yet</p>
              <p className="text-xs text-[var(--hub-muted)]">
                {isMe
                  ? 'Posts you repost from your feed will be saved here.'
                  : `@${profile.username} hasn’t reposted anything yet.`}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1 sm:gap-2">
              {repostEntries.map(({ repost, post }) => (
                <div
                  key={repost.id}
                  className="group relative aspect-square overflow-hidden rounded-[6px] sm:rounded-[10px] bg-[#111016] border border-white/[0.06] hover:border-[var(--hub-accent)]/45 transition-all"
                >
                  <button
                    type="button"
                    onClick={() => onSelectPost(post)}
                    aria-label={`Open reposted post by ${post.authorName}`}
                    className="h-full w-full block text-left"
                  >
                    {post.mediaType === 'image' && post.mediaUrl ? (
                      <ResilientImage
                        src={post.mediaUrl}
                        alt={post.caption}
                        aspectClass="aspect-square"
                        fallbackLabel={post.authorName}
                        className="transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : post.mediaType === 'video' && post.mediaUrl ? (
                      <video
                        src={post.mediaUrl}
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full p-2.5 sm:p-4 flex items-center justify-center bg-gradient-to-br from-[#16141d] to-[#0e0d12] text-[11px] sm:text-xs text-[#E4E1EB] text-center leading-snug">
                        <span className="line-clamp-3">{post.caption}</span>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30" />
                  </button>

                  {/* Top-right repost indicator */}
                  <span
                    className="pointer-events-none absolute top-1.5 right-1.5 h-6 w-6 rounded-[6px_2px_6px_6px] bg-black/55 backdrop-blur-sm border border-[var(--hub-accent)]/45 flex items-center justify-center text-[var(--hub-accent)]"
                    aria-hidden="true"
                  >
                    <Repeat2 className="h-3 w-3" />
                  </span>

                  {/* Original creator attribution */}
                  <button
                    type="button"
                    onClick={() => onOpenAuthor(post.authorId)}
                    className="absolute bottom-1.5 left-1.5 right-1.5 text-left truncate text-[11px] font-medium text-white hover:text-[var(--hub-accent)] transition"
                  >
                    @{post.authorUsername}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030710]/70 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit profile"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditOpen(false);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-[26px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
                Edit profile
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close edit profile"
                className="h-9 w-9 rounded-full ice-orb-btn flex items-center justify-center text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label htmlFor="edit-display-name" className="block text-xs font-medium text-slate-300 mb-1">
                  Display name
                </label>
                <input
                  id="edit-display-name"
                  type="text"
                  maxLength={FIELD_LIMITS.displayNameMax}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="edit-username" className="block text-xs font-medium text-slate-300 mb-1">
                  Username
                </label>
                <input
                  id="edit-username"
                  type="text"
                  maxLength={FIELD_LIMITS.usernameMax}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="edit-bio" className="block text-xs font-medium text-slate-300 mb-1">
                  Bio
                </label>
                <textarea
                  id="edit-bio"
                  rows={3}
                  maxLength={FIELD_LIMITS.bioMax}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 resize-none"
                />
              </div>

              <div>
                <label htmlFor="edit-website" className="block text-xs font-medium text-slate-300 mb-1">
                  Website or link
                </label>
                <input
                  id="edit-website"
                  type="text"
                  maxLength={FIELD_LIMITS.websiteMax}
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="example.com"
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
                />
              </div>

              {editError && (
                <p role="alert" className="text-xs font-medium text-rose-300">
                  {editError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="px-4 py-2 glass-control text-sm font-medium text-[#D8D5E0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 hub-primary-btn text-sm"
                >
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Followers / Following Directory Modal */}
      {listModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#030710]/72 backdrop-blur-md p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={listModal === 'followers' ? 'Followers' : 'Following'}
          onClick={(e) => {
            if (e.target === e.currentTarget) setListModal(null);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-md rounded-t-[26px] sm:rounded-[26px] p-5 space-y-4 max-h-[75vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="font-[var(--font-display)] text-base font-bold text-white capitalize">
                {listModal}
              </h2>
              <button
                type="button"
                onClick={() => setListModal(null)}
                aria-label={`Close ${listModal} list`}
                className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-white/[0.08] pr-1">
              {listModal === 'followers' ? (
                <p className="py-8 px-3 text-center text-xs text-[var(--hub-muted)] leading-relaxed">
                  Individual follower records are not synced yet in this session, so HUB doesn&rsquo;t list unverified accounts as followers.
                </p>
              ) : !isMe ? (
                <p className="py-8 px-3 text-center text-xs text-[var(--hub-muted)] leading-relaxed">
                  Following list is only available for your own account in this preview.
                </p>
              ) : allUsers.filter((u) => followingIds.includes(u.uid)).length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--hub-muted)]">
                  Not following anyone yet.
                </p>
              ) : (
                allUsers
                  .filter((u) => followingIds.includes(u.uid))
                  .map((user) => {
                    const isF = followingIds.includes(user.uid);
                    return (
                      <div key={user.uid} className="py-2.5 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setListModal(null);
                            onOpenAuthor(user.uid);
                          }}
                          className="flex items-center gap-3 min-w-0 text-left flex-1"
                        >
                          <Avatar
                            initials={user.avatarInitials}
                            tone={user.avatarTone}
                            alt={user.displayName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white truncate">{user.displayName}</p>
                            <p className="text-xs text-[var(--hub-muted)] truncate">@{user.username}</p>
                          </div>
                        </button>
                        {user.uid !== profile.uid && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onToggleFollow(user.uid)}
                              className={`px-3 py-1.5 text-xs font-semibold shrink-0 ${
                                isF ? 'glass-control text-slate-200' : 'hub-primary-btn'
                              }`}
                            >
                              {isF ? 'Following' : 'Follow'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
