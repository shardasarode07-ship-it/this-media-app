import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clapperboard,
  Copy,
  Flag,
  Grid3X3,
  Link2,
  Lock,
  MessageCircle,
  Play,
  Repeat2,
  Settings,
  Share2,
  X,
} from 'lucide-react';
import type { PostItem, ReelItem, UserProfile } from '../types/hub';
import {
  FIELD_LIMITS,
  formatCompactCount,
  isValidUsername,
  normalizeWebsiteUrl,
  sanitizeText,
  type RepostViewEntry,
} from '../utils/hubLogic';
import { Avatar, ResilientImage } from './GlassUI';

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

  // Reset tab smoothly when switching to another profile
  useEffect(() => {
    setContentTab('posts');
  }, [profile.uid]);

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
              className="h-9 w-9 rounded-full ice-orb-btn flex items-center justify-center text-slate-200 hover:text-white shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="flex items-center gap-1.5 min-w-0">
            {profile.isPrivate && (
              <Lock className="h-3.5 w-3.5 text-[var(--hub-muted)] shrink-0" aria-label="Private account" />
            )}
            <h1 className="font-[var(--font-display)] text-lg sm:text-xl font-bold tracking-[-0.02em] text-white truncate">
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
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open settings"
              className="h-9 w-9 rounded-full ice-orb-btn flex items-center justify-center text-slate-100 hover:text-[var(--hub-accent)]"
            >
              <Settings className="h-4 w-4" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onToggleBlock(profile.uid)}
                aria-label={isBlocked ? `Unblock ${profile.displayName}` : `Block ${profile.displayName}`}
                className={`h-9 w-9 rounded-full glass-control flex items-center justify-center transition ${
                  isBlocked ? 'text-rose-300 border-rose-400/35' : 'text-slate-300 hover:text-rose-300'
                }`}
              >
                <Ban className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onReportUser(profile)}
                aria-label={`Report ${profile.displayName}`}
                className="h-9 w-9 rounded-full glass-control flex items-center justify-center text-slate-300 hover:text-rose-300 transition"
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
                <div className="text-lg font-bold text-white leading-tight">
                  {formatCompactCount(posts.length)}
                </div>
                <div className="text-xs text-[var(--hub-muted)] mt-0.5">Posts</div>
              </div>
              <div>
                <div className="text-lg font-bold text-white leading-tight">
                  {formatCompactCount(profile.followersCount)}
                </div>
                <div className="text-xs text-[var(--hub-muted)] mt-0.5">Followers</div>
              </div>
              <div>
                <div className="text-lg font-bold text-white leading-tight">
                  {formatCompactCount(profile.followingCount)}
                </div>
                <div className="text-xs text-[var(--hub-muted)] mt-0.5">Following</div>
              </div>
            </div>
          </div>

          {/* Mobile compact stats triplet */}
          <div className="flex sm:hidden flex-1 items-center justify-around tabular-nums text-center">
            <div>
              <div className="text-base font-bold text-white leading-tight">
                {formatCompactCount(posts.length)}
              </div>
              <div className="text-[11px] text-[var(--hub-muted)] mt-0.5">Posts</div>
            </div>
            <div>
              <div className="text-base font-bold text-white leading-tight">
                {formatCompactCount(profile.followersCount)}
              </div>
              <div className="text-[11px] text-[var(--hub-muted)] mt-0.5">Followers</div>
            </div>
            <div>
              <div className="text-base font-bold text-white leading-tight">
                {formatCompactCount(profile.followingCount)}
              </div>
              <div className="text-[11px] text-[var(--hub-muted)] mt-0.5">Following</div>
            </div>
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

        {/* Profile Action Buttons — Full-width equal pill glass buttons */}
        {isMe ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={openEdit}
              className="min-h-[40px] rounded-full glass-control px-4 text-xs sm:text-sm font-medium text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              Edit Profile
            </button>
            <button
              type="button"
              onClick={() => onShareProfile(profile)}
              className="min-h-[40px] rounded-full glass-control px-4 text-xs sm:text-sm font-medium text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
              Share Profile
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2.5">
            <button
              type="button"
              onClick={() => onToggleFollow(profile.uid)}
              className={`min-h-[40px] rounded-full px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition whitespace-nowrap ${
                isFollowing ? 'glass-control text-slate-100' : 'hub-primary-btn'
              }`}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </button>
            <button
              type="button"
              disabled={isBlocked}
              onClick={() => onMessageUser(profile)}
              className="min-h-[40px] rounded-full glass-control px-4 text-xs sm:text-sm font-medium text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-40"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
              Message
            </button>
            <button
              type="button"
              onClick={() => onShareProfile(profile)}
              aria-label={`Share ${profile.displayName}'s profile`}
              className="h-[40px] w-[40px] rounded-full glass-control flex items-center justify-center text-white shrink-0"
            >
              <Share2 className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
            </button>
          </div>
        )}
      </section>

      {/* Instagram-Style 3-Tab Navigation Bar: Posts | Reels | Reposts */}
      <section aria-label="Profile content">
        <div
          role="tablist"
          aria-label="Profile tabs"
          className="grid grid-cols-3 border-b border-white/12"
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
                className={`relative h-12 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--hub-accent)]/50 ${
                  active ? 'text-[var(--hub-accent)]' : 'text-[var(--hub-muted)] hover:text-white'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" />
                {active && (
                  <span
                    className="absolute bottom-0 inset-x-4 sm:inset-x-10 h-[2px] rounded-full bg-[var(--hub-accent)] shadow-[0_0_10px_rgba(var(--hub-accent-rgb),0.55)]"
                    aria-hidden="true"
                  />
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
                      className="group relative aspect-square overflow-hidden rounded-lg sm:rounded-xl bg-[#071121] border border-white/[0.08] hover:border-[var(--hub-accent)]/40 transition-all text-left"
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
                        <div className="h-full w-full p-2.5 sm:p-4 flex items-center justify-center bg-gradient-to-br from-[#0b1930] to-[#081224] text-[11px] sm:text-xs text-slate-200 text-center leading-snug">
                          <span className="line-clamp-4">{post.caption}</span>
                        </div>
                      )}

                      {(hasMulti || isVideo) && (
                        <span
                          className="absolute top-2 right-2 h-6 w-6 rounded-full bg-black/45 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white"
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
                    className="group relative aspect-[9/16] overflow-hidden rounded-lg sm:rounded-xl bg-[#071121] border border-white/[0.08] hover:border-[var(--hub-accent)]/40 transition-all text-left"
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
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/15" />
                    <div className="absolute bottom-2 left-2 right-2 flex items-center gap-1 text-white text-[11px] font-medium tabular-nums">
                      <Play className="h-3 w-3 fill-current shrink-0" />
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
                  className="group relative aspect-square overflow-hidden rounded-lg sm:rounded-xl bg-[#071121] border border-white/[0.08] hover:border-[var(--hub-accent)]/40 transition-all"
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
                      <div className="h-full w-full p-2.5 sm:p-4 flex items-center justify-center bg-gradient-to-br from-[#0b1930] to-[#081224] text-[11px] sm:text-xs text-slate-200 text-center leading-snug">
                        <span className="line-clamp-3">{post.caption}</span>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30" />
                  </button>

                  {/* Top-left repost icon */}
                  <span
                    className="pointer-events-none absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/50 backdrop-blur-sm border border-[var(--hub-accent)]/40 flex items-center justify-center text-[var(--hub-accent)]"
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
        >
          <div className="glass-panel-strong liquid-modal-in w-full max-w-md rounded-[26px] p-6 space-y-4">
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
                  className="px-4 py-2 rounded-full text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full hub-primary-btn text-sm font-semibold"
                >
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
