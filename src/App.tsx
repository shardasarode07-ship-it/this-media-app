import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { CheckCircle2, Lock, WifiOff, X } from 'lucide-react';
import {
  HUB_MEDIA,
  INITIAL_ME,
  INITIAL_SETTINGS,
  SEED_COLLEGES,
  SEED_CONVERSATIONS,
  SEED_NOTES,
  SEED_NOTIFICATIONS,
  SEED_POSTS,
  SEED_REELS,
  SEED_REPOSTS,
  SEED_STORIES,
  SEED_USERS,
} from './data/seedData';
import { THEME_CONFIGS, THEME_ORDER, useAppearance } from './hooks/useAppearance';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import type {
  CollegeHub,
  ConversationItem,
  CreateContentMode,
  NoteItem,
  NotificationItem,
  OverlayScreen,
  PostItem,
  PrimaryNavTab,
  ReelItem,
  ReportRecord,
  RepostRecord,
  StoryItem,
  UserProfile,
  UserSettings,
  VerificationMethod,
} from './types/hub';
import {
  TWENTY_FOUR_HOURS_MS,
  canAccessHubContent,
  canViewPost,
  countPostReposts,
  filterActiveEphemeral,
  getUserRepostEntries,
  hasUserReposted,
  makeRepostId,
  makeSafeId,
  resolveMessageRoute,
} from './utils/hubLogic';
import { CreateModal } from './components/CreateModal';
import { Avatar } from './components/GlassUI';
import { LiquidIceBackdrop, LiquidRippleLayer } from './components/IceGlass';
import { HomeView } from './components/HomeView';
import { HubsView } from './components/HubsView';
import { MessagesView } from './components/MessagesView';
import {
  DesktopSidebar,
  MobileBottomNav,
  MobileTopHeader,
} from './components/Navigation';
import { NotificationsView } from './components/NotificationsView';
import { PostCard, type RepostAttribution } from './components/PostCard';
import { ProfileView } from './components/ProfileView';
import { ReelsView } from './components/ReelsView';
import { RepostModal } from './components/RepostModal';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { StoryViewer } from './components/StoryViewer';

const REPOSTS_STORAGE_KEY = 'hub_reposts_v1';

function loadStoredReposts(): RepostRecord[] {
  try {
    const raw = window.localStorage.getItem(REPOSTS_STORAGE_KEY);
    if (!raw) return SEED_REPOSTS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return SEED_REPOSTS;
    return parsed.filter(
      (item): item is RepostRecord =>
        Boolean(item) &&
        typeof (item as RepostRecord).id === 'string' &&
        typeof (item as RepostRecord).userId === 'string' &&
        typeof (item as RepostRecord).originalPostId === 'string' &&
        typeof (item as RepostRecord).createdAtMs === 'number',
    );
  } catch {
    return SEED_REPOSTS;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const { appearance, setTheme, setGlassIntensity, updateAppearance, resetAppearance } = useAppearance();

  // Firebase Auth state
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  // Navigation state
  const [activeTab, setActiveTab] = useState<PrimaryNavTab>('home');
  const [activeOverlay, setActiveOverlay] = useState<OverlayScreen>(null);
  const [selectedHubId, setSelectedHubId] = useState<string | null>(null);
  const [viewedProfileId, setViewedProfileId] = useState<string>(INITIAL_ME.uid);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [inspectedPost, setInspectedPost] = useState<PostItem | null>(null);
  const [repostModalPost, setRepostModalPost] = useState<PostItem | null>(null);
  const [focusedReelId, setFocusedReelId] = useState<string | null>(null);

  // Modals & toast
  const [createMode, setCreateMode] = useState<CreateContentMode | null>(null);
  const [storyViewerIndex, setStoryViewerIndex] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Core social state
  const [users, setUsers] = useState<UserProfile[]>(SEED_USERS);
  const [settings, setSettings] = useState<UserSettings>(INITIAL_SETTINGS);
  const [posts, setPosts] = useState<PostItem[]>(SEED_POSTS);
  const [reposts, setReposts] = useState<RepostRecord[]>(() =>
    typeof window === 'undefined' ? SEED_REPOSTS : loadStoredReposts(),
  );
  const [stories, setStories] = useState<StoryItem[]>(SEED_STORIES);
  const [notes, setNotes] = useState<NoteItem[]>(SEED_NOTES);
  const [reels, setReels] = useState<ReelItem[]>(SEED_REELS);
  const [hubs, setHubs] = useState<CollegeHub[]>(SEED_COLLEGES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(SEED_NOTIFICATIONS);
  const [conversations, setConversations] = useState<ConversationItem[]>(SEED_CONVERSATIONS);
  const [followingIds, setFollowingIds] = useState<string[]>(['user-maya', 'user-devon', 'user-priya']);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);

  // Persist reposts locally so preview sessions survive refresh / logout / login
  useEffect(() => {
    try {
      window.localStorage.setItem(REPOSTS_STORAGE_KEY, JSON.stringify(reposts));
    } catch {
      // Ignore storage quota errors
    }
  }, [reposts]);

  // Close inspected post dialog with Escape when RepostModal isn't on top
  useEffect(() => {
    if (!inspectedPost || repostModalPost) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectedPost(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectedPost, repostModalPost]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  // Boot Firebase connection check + auth listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setUsers((prev) =>
          prev.map((u) =>
            u.uid === INITIAL_ME.uid
              ? {
                  ...u,
                  displayName: user.displayName || u.displayName,
                }
              : u,
          ),
        );
        // Hydrate signed-in user's reposts from Firestore (bounded one-time query)
        void (async () => {
          try {
            const snap = await getDocs(
              query(
                collection(db, 'reposts'),
                where('userId', '==', user.uid),
                limit(50),
              ),
            );
            if (!snap.empty) {
              const remote: RepostRecord[] = [];
              snap.forEach((docSnap) => {
                const d = docSnap.data();
                if (typeof d.originalPostId === 'string' && typeof d.createdAtMs === 'number') {
                  remote.push({
                    id: makeRepostId(INITIAL_ME.uid, d.originalPostId),
                    userId: INITIAL_ME.uid,
                    originalPostId: d.originalPostId,
                    optionalNote: typeof d.optionalNote === 'string' ? d.optionalNote : undefined,
                    createdAtMs: d.createdAtMs,
                  });
                }
              });
              if (remote.length > 0) {
                setReposts((prev) => {
                  const map = new Map(prev.map((r) => [r.id, r]));
                  remote.forEach((r) => map.set(r.id, r));
                  return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
                });
              }
            }
          } catch (err) {
            console.warn('Could not load reposts from Firestore:', err);
          }
        })();
      }
    });
    return unsub;
  }, []);

  const me = useMemo(
    () => users.find((u) => u.uid === INITIAL_ME.uid) || INITIAL_ME,
    [users],
  );

  const activeStories = useMemo(
    () => filterActiveEphemeral(stories).filter((s) => !blockedIds.includes(s.authorId)),
    [stories, blockedIds],
  );

  const activeNotes = useMemo(
    () => filterActiveEphemeral(notes).filter((n) => !blockedIds.includes(n.authorId)),
    [notes, blockedIds],
  );

  const visiblePosts = useMemo(
    () => posts.filter((p) => !blockedIds.includes(p.authorId)),
    [posts, blockedIds],
  );

  const verifiedHubs = useMemo(
    () => hubs.filter((h) => canAccessHubContent(h.myStatus)),
    [hubs],
  );

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const unreadMessages = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.status === 'declined' ? 0 : c.unreadCount), 0),
    [conversations],
  );

  const handleSelectTab = (tab: PrimaryNavTab) => {
    setActiveOverlay(null);
    setActiveTab(tab);
    if (tab !== 'reels') {
      setFocusedReelId(null);
    }
    if (tab === 'profile') {
      setViewedProfileId(me.uid);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAuthor = (userId: string) => {
    setActiveOverlay(null);
    setViewedProfileId(userId);
    setActiveTab('profile');
    setInspectedPost(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenHub = (hubId: string) => {
    setActiveOverlay(null);
    setSelectedHubId(hubId);
    setActiveTab('hubs');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignInGoogle = async () => {
    setAuthLoading(true);
    try {
      const user = await signInWithGoogle();
      // Persist public profile safely (no email stored in public doc)
      const path = `users/${user.uid}`;
      try {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            username: me.username,
            displayName: user.displayName || me.displayName,
            bio: me.bio,
            collegeName: settings.hideCollegePublicly ? '' : me.collegeName || '',
            isPrivate: me.isPrivate,
            followersCount: me.followersCount,
            followingCount: me.followingCount,
            postsCount: me.postsCount,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
      // Persist PII strictly under /users/{uid}/private/settings
      const privatePath = `users/${user.uid}/private/settings`;
      try {
        await setDoc(
          doc(db, 'users', user.uid, 'private', 'settings'),
          {
            uid: user.uid,
            email: user.email || '',
            messagePermission: settings.messagePermission,
            minorSafeDefaults: settings.minorSafeDefaults,
            hideCollegePublicly: settings.hideCollegePublicly,
            notifyLikes: settings.notifyLikes,
            notifyComments: settings.notifyComments,
            notifyFollows: settings.notifyFollows,
            notifyHubs: settings.notifyHubs,
            notifyMessages: settings.notifyMessages,
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, privatePath);
      }
      showToast('Signed in with Google. Syncing enabled.');
    } catch {
      showToast('Sign-in was cancelled or blocked. Continuing in local preview.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (firebaseUser) {
        await signOutUser();
      }
    } finally {
      setActiveOverlay(null);
      setActiveTab('home');
      showToast('Signed out of your session.');
    }
  };

  const handlePublishPost = async (payload: {
    caption: string;
    mediaUrl?: string;
    mediaType: 'image' | 'video' | 'none';
    hubId?: string;
    isLocalPreviewOnly: boolean;
  }) => {
    const hub = payload.hubId ? hubs.find((h) => h.id === payload.hubId) : undefined;
    const newPost: PostItem = {
      id: makeSafeId('post'),
      authorId: me.uid,
      authorUsername: me.username,
      authorName: me.displayName,
      authorInitials: me.avatarInitials,
      authorTone: me.avatarTone,
      caption: payload.caption,
      mediaUrl: payload.mediaUrl,
      mediaType: payload.mediaType,
      hubId: hub?.id,
      hubName: hub?.name,
      likesCount: 0,
      likedByMe: false,
      comments: [],
      createdAtMs: Date.now(),
      isLocalPreviewOnly: payload.isLocalPreviewOnly,
    };

    if (hub) {
      setHubs((prev) =>
        prev.map((h) => (h.id === hub.id ? { ...h, posts: [newPost, ...h.posts] } : h)),
      );
      showToast(`Posted to ${hub.shortName} Hub.`);
    } else {
      setPosts((prev) => [newPost, ...prev]);
      showToast(
        payload.isLocalPreviewOnly
          ? 'Published with temporary local media preview.'
          : 'Post published to your feed.',
      );
    }

    if (firebaseUser && !payload.isLocalPreviewOnly && !hub) {
      try {
        await setDoc(doc(db, 'posts', newPost.id), {
          id: newPost.id,
          authorId: firebaseUser.uid,
          authorUsername: me.username,
          authorName: me.displayName,
          caption: newPost.caption,
          mediaUrl: newPost.mediaUrl || '',
          mediaType: newPost.mediaType,
          likesCount: 0,
          commentsCount: 0,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Could not sync post to Firestore:', err);
      }
    }
  };

  const handlePublishStory = (payload: {
    caption: string;
    mediaUrl?: string;
    mediaType: 'image' | 'video';
    isLocalPreviewOnly: boolean;
  }) => {
    const nowMs = Date.now();
    const newStory: StoryItem = {
      id: makeSafeId('story'),
      authorId: me.uid,
      authorUsername: me.username,
      authorName: me.displayName,
      authorInitials: me.avatarInitials,
      authorTone: me.avatarTone,
      caption: payload.caption,
      mediaUrl: payload.mediaUrl,
      mediaType: payload.mediaType,
      backdropTone: 'from-slate-800 via-sky-900 to-slate-900',
      createdAtMs: nowMs,
      expiresAtMs: nowMs + TWENTY_FOUR_HOURS_MS,
      viewed: false,
      isLocalPreviewOnly: payload.isLocalPreviewOnly,
    };
    setStories((prev) => [newStory, ...prev]);
    showToast('Story shared (expires in 24 hours).');
  };

  const handlePublishNote = (text: string) => {
    const nowMs = Date.now();
    const newNote: NoteItem = {
      id: makeSafeId('note'),
      authorId: me.uid,
      authorUsername: me.username,
      authorName: me.displayName,
      authorInitials: me.avatarInitials,
      authorTone: me.avatarTone,
      text,
      createdAtMs: nowMs,
      expiresAtMs: nowMs + TWENTY_FOUR_HOURS_MS,
    };
    setNotes((prev) => [newNote, ...prev.filter((n) => n.authorId !== me.uid)]);
    showToast('Note posted (expires in 24 hours).');
  };

  const handlePublishReel = (payload: {
    caption: string;
    mediaUrl?: string;
    isVideoFile: boolean;
    isLocalPreviewOnly: boolean;
  }) => {
    const newReel: ReelItem = {
      id: makeSafeId('reel'),
      authorId: me.uid,
      authorUsername: me.username,
      authorName: me.displayName,
      authorInitials: me.avatarInitials,
      authorTone: me.avatarTone,
      caption: payload.caption,
      audioLabel: `Original audio · @${me.username}`,
      mediaUrl: payload.mediaUrl || HUB_MEDIA.reelSunset,
      isVideoFile: payload.isVideoFile,
      backdropTone: 'from-slate-900 via-sky-950 to-slate-950',
      likesCount: 0,
      likedByMe: false,
      comments: [],
      createdAtMs: Date.now(),
      isLocalPreviewOnly: payload.isLocalPreviewOnly,
    };
    setReels((prev) => [newReel, ...prev]);
    setActiveOverlay(null);
    setActiveTab('reels');
    showToast(
      payload.isLocalPreviewOnly
        ? 'Reel added as local preview only.'
        : 'Reel added to feed.',
    );
  };

  const handleTogglePostLike = (postId: string, hubId?: string) => {
    const updater = (item: PostItem) =>
      item.id === postId
        ? {
            ...item,
            likedByMe: !item.likedByMe,
            likesCount: Math.max(0, item.likesCount + (item.likedByMe ? -1 : 1)),
          }
        : item;

    if (hubId) {
      setHubs((prev) =>
        prev.map((h) => (h.id === hubId ? { ...h, posts: h.posts.map(updater) } : h)),
      );
    } else {
      setPosts((prev) => prev.map(updater));
    }
    setInspectedPost((curr) => (curr && curr.id === postId ? updater(curr) : curr));
  };

  const handleAddPostComment = (postId: string, text: string, hubId?: string) => {
    const comment = {
      id: makeSafeId('comment'),
      authorId: me.uid,
      authorUsername: me.username,
      authorName: me.displayName,
      text,
      createdAtMs: Date.now(),
    };
    const updater = (item: PostItem) =>
      item.id === postId ? { ...item, comments: [...item.comments, comment] } : item;

    if (hubId) {
      setHubs((prev) =>
        prev.map((h) => (h.id === hubId ? { ...h, posts: h.posts.map(updater) } : h)),
      );
    } else {
      setPosts((prev) => prev.map(updater));
    }
    setInspectedPost((curr) => (curr && curr.id === postId ? updater(curr) : curr));
    showToast('Comment posted.');
  };

  const handleShare = async (label: string) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
      }
      showToast(`Link copied for ${label}.`);
    } catch {
      showToast(`Ready to share ${label}.`);
    }
  };

  const handleConfirmRepost = async (post: PostItem, optionalNote: string) => {
    const existing = reposts.find((r) => r.userId === me.uid && r.originalPostId === post.id);
    const localRepostId = makeRepostId(me.uid, post.id);
    const nowMs = Date.now();
    const targetCreatedAtMs = existing?.createdAtMs ?? nowMs;

    if (existing) {
      setReposts((prev) =>
        prev.map((r) =>
          r.id === existing.id
            ? { ...r, optionalNote: optionalNote || undefined }
            : r,
        ),
      );
      showToast('Repost note updated.');
    } else {
      const record: RepostRecord = {
        id: localRepostId,
        userId: me.uid,
        originalPostId: post.id,
        optionalNote: optionalNote || undefined,
        createdAtMs: nowMs,
      };
      setReposts((prev) => [record, ...prev.filter((r) => r.id !== localRepostId)]);
      showToast('Reposted to your profile.');
    }

    if (firebaseUser) {
      const remoteRepostId = makeRepostId(firebaseUser.uid, post.id);
      const ref = doc(db, 'reposts', remoteRepostId);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            optionalNote,
          });
        } else {
          await setDoc(ref, {
            id: remoteRepostId,
            userId: firebaseUser.uid,
            originalPostId: post.id,
            ...(optionalNote ? { optionalNote } : {}),
            createdAtMs: targetCreatedAtMs,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.warn('Could not sync repost to Firestore:', err);
        showToast('Repost saved locally — cloud sync unavailable.');
      }
    }
  };

  const handleUnrepost = async (post: PostItem) => {
    const localRepostId = makeRepostId(me.uid, post.id);
    setReposts((prev) =>
      prev.filter((r) => r.id !== localRepostId && !(r.userId === me.uid && r.originalPostId === post.id)),
    );
    showToast('Repost removed.');

    if (firebaseUser) {
      const remoteRepostId = makeRepostId(firebaseUser.uid, post.id);
      const ref = doc(db, 'reposts', remoteRepostId);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await deleteDoc(ref);
        }
      } catch (err) {
        console.warn('Could not remove repost from Firestore:', err);
        showToast('Removed locally — cloud sync unavailable.');
      }
    }
  };

  const handleVerifyHub = (
    hubId: string,
    method: VerificationMethod,
    status: 'verified' | 'pending',
  ) => {
    setHubs((prev) =>
      prev.map((h) => {
        if (h.id !== hubId) return h;
        const alreadyMember = h.members.some((m) => m.userId === me.uid);
        const nextMembers =
          status === 'verified' && !alreadyMember
            ? [
                {
                  userId: me.uid,
                  displayName: me.displayName,
                  username: me.username,
                  major: me.major || 'Student',
                  year: me.year || 'Member',
                  initials: me.avatarInitials,
                  tone: me.avatarTone,
                  status: 'verified' as const,
                  verificationMethod: method,
                },
                ...h.members,
              ]
            : h.members;
        return {
          ...h,
          myStatus: status,
          verificationMethod: method,
          membersCount: status === 'verified' && !alreadyMember ? h.membersCount + 1 : h.membersCount,
          verifiedCountLabel: `${
            status === 'verified' && !alreadyMember ? h.membersCount + 1 : h.membersCount
          } verified members`,
          members: nextMembers,
        };
      }),
    );

    if (status === 'verified') {
      const targetHub = hubs.find((h) => h.id === hubId);
      setNotifications((prev) => [
        {
          id: makeSafeId('notif'),
          type: 'hub',
          actorName: targetHub?.name || 'College Hub',
          actorUsername: targetHub?.id || 'hub',
          actorInitials: (targetHub?.shortName || 'HB').slice(0, 2).toUpperCase(),
          actorTone: 'from-slate-800 to-sky-700',
          text: 'Your membership is verified. You now have access to community posts and members.',
          createdAtMs: Date.now(),
          read: false,
          targetTab: 'hubs',
          targetId: hubId,
        },
        ...prev,
      ]);
      showToast('Membership verified! Welcome to the Hub.');
    } else {
      showToast('Join request submitted for administrator review.');
    }
  };

  const handleCreateHubPost = (hubId: string, caption: string) => {
    const hub = hubs.find((h) => h.id === hubId);
    if (!hub || !canAccessHubContent(hub.myStatus)) return;
    void handlePublishPost({
      caption,
      mediaType: 'none',
      hubId,
      isLocalPreviewOnly: false,
    });
  };

  const handleToggleReelLike = (reelId: string) => {
    setReels((prev) =>
      prev.map((r) =>
        r.id === reelId
          ? {
              ...r,
              likedByMe: !r.likedByMe,
              likesCount: Math.max(0, r.likesCount + (r.likedByMe ? -1 : 1)),
            }
          : r,
      ),
    );
  };

  const handleAddReelComment = (reelId: string, text: string) => {
    const comment = {
      id: makeSafeId('rcomment'),
      authorId: me.uid,
      authorUsername: me.username,
      authorName: me.displayName,
      text,
      createdAtMs: Date.now(),
    };
    setReels((prev) =>
      prev.map((r) => (r.id === reelId ? { ...r, comments: [...r.comments, comment] } : r)),
    );
  };

  const handleToggleFollow = (userId: string) => {
    const isCurrentlyFollowing = followingIds.includes(userId);
    setFollowingIds((prev) =>
      isCurrentlyFollowing ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
    setUsers((prev) =>
      prev.map((u) => {
        if (u.uid === userId) {
          return {
            ...u,
            followersCount: Math.max(0, u.followersCount + (isCurrentlyFollowing ? -1 : 1)),
          };
        }
        if (u.uid === me.uid) {
          return {
            ...u,
            followingCount: Math.max(0, u.followingCount + (isCurrentlyFollowing ? -1 : 1)),
          };
        }
        return u;
      }),
    );
  };

  const handleMessageUser = (target: UserProfile) => {
    const existing = conversations.find((c) => c.peerId === target.uid);
    if (existing) {
      setSelectedConversationId(existing.id);
      setActiveOverlay('messages');
      return;
    }

    const sharesVerifiedHub = hubs.some(
      (h) =>
        canAccessHubContent(h.myStatus) &&
        h.members.some((m) => m.userId === target.uid && m.status === 'verified'),
    );

    const route = resolveMessageRoute({
      isBlocked: blockedIds.includes(target.uid),
      isFollowing: followingIds.includes(target.uid),
      sharesVerifiedHub,
      recipientPermission: settings.messagePermission,
      minorSafeDefaults: settings.minorSafeDefaults,
    });

    if (route === 'blocked') {
      showToast('Unblock this account before messaging.');
      return;
    }

    const convId = makeSafeId('conv');
    const newConv: ConversationItem = {
      id: convId,
      peerId: target.uid,
      peerName: target.displayName,
      peerUsername: target.username,
      peerInitials: target.avatarInitials,
      peerTone: target.avatarTone,
      peerCollege: target.collegeName,
      status: route === 'direct' ? 'active' : 'request',
      unreadCount: 0,
      lastMessage: route === 'request' ? 'Sent as a message request' : 'Say hello',
      updatedAtMs: Date.now(),
      messages: [],
    };
    setConversations((prev) => [newConv, ...prev]);
    setSelectedConversationId(convId);
    setActiveOverlay('messages');
  };

  const handleSendMessage = (conversationId: string, text: string) => {
    const msg = {
      id: makeSafeId('msg'),
      senderId: me.uid,
      text,
      createdAtMs: Date.now(),
    };
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              lastMessage: text,
              updatedAtMs: msg.createdAtMs,
              unreadCount: 0,
              messages: [...c.messages, msg],
            }
          : c,
      ),
    );
  };

  const handleRespondRequest = (conversationId: string, action: 'accept' | 'decline') => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, status: action === 'accept' ? 'active' : 'declined', unreadCount: 0 }
          : c,
      ),
    );
    showToast(
      action === 'accept'
        ? 'Message request accepted.'
        : 'Message request declined.',
    );
  };

  const handleUpdateProfile = async (updates: {
    displayName: string;
    username: string;
    bio: string;
    website: string;
  }) => {
    const initials = updates.displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'HU';

    setUsers((prev) =>
      prev.map((u) =>
        u.uid === me.uid
          ? { ...u, ...updates, avatarInitials: initials }
          : u,
      ),
    );
    showToast('Profile updated.');

    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          displayName: updates.displayName,
          username: updates.username,
          bio: updates.bio,
          website: updates.website,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.warn('Could not sync profile update to Firestore:', err);
      }
    }
  };

  const handleToggleBlock = (userId: string) => {
    const isBlocked = blockedIds.includes(userId);
    setBlockedIds((prev) =>
      isBlocked ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
    if (!isBlocked) {
      setFollowingIds((prev) => prev.filter((id) => id !== userId));
    }
    showToast(isBlocked ? 'Account unblocked.' : 'Account blocked.');
  };

  const handleSubmitReport = (
    targetType: ReportRecord['targetType'],
    targetId: string,
    reason: string,
  ) => {
    const record: ReportRecord = {
      id: makeSafeId('report'),
      targetType,
      targetId,
      reason,
      status: 'open',
      createdAtMs: Date.now(),
    };
    setReports((prev) => [record, ...prev]);
    showToast('Report submitted for moderation review.');
  };

  const allPosts = useMemo(
    () => [...posts, ...hubs.flatMap((h) => h.posts)],
    [posts, hubs],
  );
  const usersById = useMemo(() => new Map(users.map((u) => [u.uid, u])), [users]);
  const verifiedHubIds = useMemo(() => verifiedHubs.map((h) => h.id), [verifiedHubs]);
  const verifiedHubIdSet = useMemo(() => new Set(verifiedHubIds), [verifiedHubIds]);
  const followingIdSet = useMemo(() => new Set(followingIds), [followingIds]);
  const blockedIdSet = useMemo(() => new Set(blockedIds), [blockedIds]);

  // Build home feed entries merging original posts with repost attributions (no duplicate posts)
  const homeFeedEntries = useMemo(() => {
    const latestRepostByPost = new Map<string, RepostRecord>();
    const eligibleReposts = reposts
      .filter((r) => (r.userId === me.uid || followingIdSet.has(r.userId)) && !blockedIdSet.has(r.userId))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    for (const r of eligibleReposts) {
      if (!latestRepostByPost.has(r.originalPostId)) {
        latestRepostByPost.set(r.originalPostId, r);
      }
    }

    const entries: {
      key: string;
      post: PostItem;
      repostAttribution?: RepostAttribution;
      sortTime: number;
    }[] = [];

    for (const post of visiblePosts) {
      if (
        !canViewPost({
          post,
          viewerId: me.uid,
          usersById,
          followingIds: followingIdSet,
          blockedIds: blockedIdSet,
          verifiedHubIds: verifiedHubIdSet,
        })
      ) {
        continue;
      }
      const rep = latestRepostByPost.get(post.id);
      const reposter = rep ? usersById.get(rep.userId) : undefined;
      entries.push({
        key: post.id,
        post,
        repostAttribution:
          rep && reposter
            ? {
                repostId: rep.id,
                reposter,
                optionalNote: rep.optionalNote,
                createdAtMs: rep.createdAtMs,
                isMe: rep.userId === me.uid,
              }
            : undefined,
        sortTime: rep ? Math.max(post.createdAtMs, rep.createdAtMs) : post.createdAtMs,
      });
    }

    return entries.sort((a, b) => b.sortTime - a.sortTime);
  }, [visiblePosts, reposts, me.uid, usersById, followingIdSet, blockedIdSet, verifiedHubIdSet]);

  const viewedProfile = users.find((u) => u.uid === viewedProfileId) || me;
  const profilePosts = allPosts.filter((p) => p.authorId === viewedProfile.uid);
  const profileReels = reels.filter(
    (r) => r.authorId === viewedProfile.uid && !blockedIdSet.has(r.authorId),
  );
  const profileRepostEntries = getUserRepostEntries({
    targetUserId: viewedProfile.uid,
    viewerId: me.uid,
    reposts,
    allPosts,
    users,
    followingIds,
    blockedIds,
    verifiedHubIds,
  });
  const viewedProfileIsHubVerified = hubs.some(
    (h) => h.members.some((m) => m.userId === viewedProfile.uid && m.status === 'verified'),
  );
  const blockedUsers = users.filter((u) => blockedIds.includes(u.uid));
  const activeRepostForModal = repostModalPost
    ? reposts.find((r) => r.userId === me.uid && r.originalPostId === repostModalPost.id) || null
    : null;

  const mobileTitle =
    activeOverlay === 'notifications'
      ? 'Notifications'
      : activeOverlay === 'messages'
        ? 'Messages'
        : activeOverlay === 'settings'
          ? 'Settings'
          : activeTab === 'hubs'
            ? 'Hubs'
            : activeTab === 'reels'
              ? 'Reels'
              : activeTab === 'search'
                ? 'Search'
                : activeTab === 'profile'
                  ? 'Profile'
                  : undefined;

  return (
    <div className="relative isolate min-h-screen text-slate-100">
      {/* Flowing Ice Glass liquid cyan / ice-blue / violet wave backdrop */}
      <LiquidIceBackdrop ambientTextureUrl={HUB_MEDIA.ambientBg} />

      {/* Subtle tap ripple layer */}
      <LiquidRippleLayer enabled={appearance.motionEffects} />

      {/* Desktop Left Sidebar */}
      <DesktopSidebar
        activeTab={activeTab}
        activeOverlay={activeOverlay}
        unreadNotifications={unreadNotifications}
        unreadMessages={unreadMessages}
        onSelectTab={handleSelectTab}
        onOpenOverlay={(overlay) => {
          setSelectedConversationId(null);
          setActiveOverlay(overlay);
        }}
        onOpenCreate={() => setCreateMode('post')}
      />

      {/* Mobile Top Header */}
      <MobileTopHeader
        title={mobileTitle}
        unreadNotifications={unreadNotifications}
        unreadMessages={unreadMessages}
        onLogoClick={() => handleSelectTab('home')}
        onOpenNotifications={() => setActiveOverlay('notifications')}
        onOpenMessages={() => {
          setSelectedConversationId(null);
          setActiveOverlay('messages');
        }}
        onOpenCreate={activeTab === 'home' && !activeOverlay ? () => setCreateMode('post') : undefined}
      />

      {/* Main Content Area */}
      <main className="lg:pl-[268px] min-h-screen pb-28 lg:pb-8">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-4 lg:pt-6">
          {!authReady ? (
            <div className="max-w-2xl mx-auto space-y-6 pt-4">
              <div className="flex items-end justify-between px-1">
                <div className="space-y-2">
                  <div className="h-3 w-28 rounded-full hub-skeleton" />
                  <div className="h-8 w-52 rounded-xl hub-skeleton" />
                </div>
                <div className="h-9 w-24 rounded-full hub-skeleton" />
              </div>
              <div className="flex items-center gap-4 px-1">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-14 w-14 rounded-full hub-skeleton shrink-0" />
                ))}
              </div>
              <div className="glass-panel rounded-[28px] p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full hub-skeleton" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-32 rounded-full hub-skeleton" />
                    <div className="h-3 w-20 rounded-full hub-skeleton" />
                  </div>
                </div>
                <div className="aspect-[16/10] w-full rounded-2xl hub-skeleton" />
              </div>
            </div>
          ) : activeOverlay === 'notifications' ? (
            <div className="max-w-2xl mx-auto">
              <NotificationsView
                notifications={notifications}
                onBack={() => setActiveOverlay(null)}
                onMarkAllRead={() =>
                  setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                }
                onSelectNotification={(item) => {
                  setNotifications((prev) =>
                    prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
                  );
                  if (item.type === 'request' || item.type === 'message') {
                    setActiveOverlay('messages');
                  } else if (item.targetTab === 'hubs' && item.targetId) {
                    handleOpenHub(item.targetId);
                  } else if (item.targetTab) {
                    handleSelectTab(item.targetTab);
                  }
                }}
              />
            </div>
          ) : activeOverlay === 'messages' ? (
            <div className="max-w-4xl mx-auto">
              <MessagesView
                myId={me.uid}
                conversations={conversations.filter((c) => !blockedIds.includes(c.peerId) && c.status !== 'declined')}
                initialConversationId={selectedConversationId}
                onBack={() => setActiveOverlay(null)}
                onSendMessage={handleSendMessage}
                onRespondRequest={handleRespondRequest}
                onBlockUser={handleToggleBlock}
              />
            </div>
          ) : activeOverlay === 'settings' ? (
            <div className="max-w-2xl mx-auto">
              <SettingsView
                me={me}
                settings={settings}
                appearance={appearance}
                blockedUsers={blockedUsers}
                reports={reports}
                authEmail={firebaseUser?.email || null}
                authLoading={authLoading}
                onBack={() => setActiveOverlay(null)}
                onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
                onSetTheme={setTheme}
                onSetGlassIntensity={setGlassIntensity}
                onUpdateAppearance={updateAppearance}
                onResetAppearance={resetAppearance}
                onTogglePrivateAccount={() =>
                  setUsers((prev) =>
                    prev.map((u) => (u.uid === me.uid ? { ...u, isPrivate: !u.isPrivate } : u)),
                  )
                }
                onUnblockUser={handleToggleBlock}
                onSubmitReport={handleSubmitReport}
                onSignInGoogle={() => void handleSignInGoogle()}
                onLogout={() => void handleLogout()}
              />
            </div>
          ) : activeTab === 'home' ? (
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_300px] gap-6 items-start">
              <div className="min-w-0 max-w-2xl w-full mx-auto xl:mx-0">
                <HomeView
                  me={me}
                  stories={activeStories}
                  notes={activeNotes}
                  posts={visiblePosts}
                  reposts={reposts}
                  feedEntries={homeFeedEntries}
                  onOpenStory={(idx) => setStoryViewerIndex(idx)}
                  onOpenCreate={(mode) => setCreateMode(mode)}
                  onToggleLike={handleTogglePostLike}
                  onAddComment={handleAddPostComment}
                  onOpenRepost={(post) => setRepostModalPost(post)}
                  onShare={(post) => void handleShare(`@${post.authorUsername}'s post`)}
                  onOpenAuthor={handleOpenAuthor}
                  onReportPost={(post) =>
                    handleSubmitReport('post', post.id, `Reported post by @${post.authorUsername}`)
                  }
                  onReportRepost={(repostId, reposterUsername) =>
                    handleSubmitReport('repost', repostId, `Reported repost by @${reposterUsername}`)
                  }
                />
              </div>

              {/* Desktop contextual right rail */}
              <aside className="hidden xl:flex flex-col gap-5 sticky top-6">
                <div className="glass-panel rounded-[26px] p-5 space-y-4 overflow-hidden">
                  <div className="flex items-center gap-3">
                    <Avatar
                      initials={me.avatarInitials}
                      tone={me.avatarTone}
                      alt={me.displayName}
                      size="md"
                      ring="active"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {me.displayName}
                      </p>
                      <p className="text-xs text-[var(--hub-muted)] truncate">@{me.username}</p>
                    </div>
                  </div>
                  {!firebaseUser ? (
                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={() => void handleSignInGoogle()}
                      className="w-full rounded-full hub-primary-btn py-2.5 text-xs font-semibold disabled:opacity-50 transition"
                    >
                      {authLoading ? 'Connecting...' : 'Sign in with Google'}
                    </button>
                  ) : (
                    <p className="text-xs text-[var(--hub-accent)] font-medium">
                      Connected to Cloud Firestore
                    </p>
                  )}
                </div>

                <div className="hub-solid-card rounded-[26px] p-5 space-y-3 overflow-hidden">
                  <div className="flex items-center justify-between">
                    <h2 className="font-[var(--font-display)] text-sm font-semibold text-white">
                      College Hubs
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('hubs')}
                      className="text-xs font-medium text-[var(--hub-accent)] hover:text-white transition"
                    >
                      See all
                    </button>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {hubs.map((hub) => {
                      const verified = canAccessHubContent(hub.myStatus);
                      return (
                        <button
                          key={hub.id}
                          type="button"
                          onClick={() => handleOpenHub(hub.id)}
                          aria-label={`${hub.name}, ${verified ? 'verified member' : 'verification required'}`}
                          className="w-full flex items-center justify-between gap-2 text-left py-2.5 first:pt-1 last:pb-0 hover:opacity-85 transition"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                              {hub.shortName}
                            </p>
                            <p className="text-xs text-[var(--hub-muted)] truncate">
                              {hub.verifiedCountLabel}
                            </p>
                          </div>
                          {verified ? (
                            <CheckCircle2 className="h-4 w-4 text-[var(--hub-accent)] shrink-0" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Compact Live Theme Switcher */}
                <div className="glass-panel rounded-[26px] p-4 space-y-3 overflow-hidden">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-xs font-semibold text-white">Atmosphere</span>
                    <button
                      type="button"
                      onClick={() => setActiveOverlay('settings')}
                      className="text-[11px] font-medium text-[var(--hub-muted)] hover:text-white transition"
                    >
                      Customize
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {THEME_ORDER.map((themeId) => {
                      const cfg = THEME_CONFIGS[themeId];
                      const active = appearance.theme === themeId;
                      return (
                        <button
                          key={themeId}
                          type="button"
                          onClick={() => setTheme(themeId)}
                          title={cfg.label}
                          aria-label={`Switch theme to ${cfg.label}`}
                          aria-pressed={active}
                          className={`group flex flex-col items-center gap-1.5 rounded-xl p-1.5 transition ${
                            active ? 'bg-white/[0.10] ring-1 ring-white/30' : 'hover:bg-white/[0.05]'
                          }`}
                        >
                          <span
                            className="h-6 w-6 rounded-full border border-white/25 transition-transform group-hover:scale-105"
                            style={{ background: cfg.swatch }}
                          />
                          <span className="text-[10px] text-slate-300 leading-none truncate w-full text-center">
                            {cfg.label.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </aside>
            </div>
          ) : activeTab === 'hubs' ? (
            <HubsView
              meId={me.uid}
              hubs={hubs}
              reposts={reposts}
              selectedHubId={selectedHubId}
              onSelectHub={setSelectedHubId}
              onVerifyHub={handleVerifyHub}
              onCreateHubPost={handleCreateHubPost}
              onToggleLike={handleTogglePostLike}
              onAddComment={handleAddPostComment}
              onOpenRepost={(post) => setRepostModalPost(post)}
              onShare={(post) => void handleShare(`${post.hubName || 'Hub'} post`)}
              onOpenAuthor={handleOpenAuthor}
              onReportPost={(post) =>
                handleSubmitReport('hub_post', post.id, `Reported Hub post by @${post.authorUsername}`)
              }
            />
          ) : activeTab === 'reels' ? (
            <ReelsView
              reels={reels.filter((r) => !blockedIds.includes(r.authorId))}
              initialReelId={focusedReelId}
              onToggleLike={handleToggleReelLike}
              onAddComment={handleAddReelComment}
              onShare={(reel) => void handleShare(`@${reel.authorUsername}'s reel`)}
              onOpenAuthor={handleOpenAuthor}
              onOpenUpload={() => setCreateMode('reel')}
            />
          ) : activeTab === 'search' ? (
            <div className="max-w-2xl mx-auto">
              <SearchView
                users={users}
                posts={visiblePosts}
                colleges={hubs}
                blockedIds={blockedIds}
                onOpenUser={handleOpenAuthor}
                onOpenHub={handleOpenHub}
                onOpenPost={(post) => setInspectedPost(post)}
              />
            </div>
          ) : (
            <div className="max-w-3xl mx-auto">
              <ProfileView
                profile={viewedProfile}
                isMe={viewedProfile.uid === me.uid}
                isFollowing={followingIds.includes(viewedProfile.uid)}
                isBlocked={blockedIds.includes(viewedProfile.uid)}
                isHubVerified={viewedProfileIsHubVerified}
                hideCollegePublicly={settings.hideCollegePublicly}
                posts={profilePosts}
                reels={profileReels}
                repostEntries={profileRepostEntries}
                onBack={viewedProfile.uid !== me.uid ? () => handleSelectTab('home') : undefined}
                onToggleFollow={handleToggleFollow}
                onMessageUser={handleMessageUser}
                onShareProfile={(u) => void handleShare(`@${u.username}'s profile`)}
                onUpdateProfile={(u) => void handleUpdateProfile(u)}
                onOpenSettings={() => setActiveOverlay('settings')}
                onToggleBlock={handleToggleBlock}
                onReportUser={(u) =>
                  handleSubmitReport('user', u.uid, `Reported profile @${u.username}`)
                }
                onSelectPost={(post) => setInspectedPost(post)}
                onSelectReel={(reel) => {
                  setFocusedReelId(reel.id);
                  setActiveOverlay(null);
                  setActiveTab('reels');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenAuthor={handleOpenAuthor}
              />
            </div>
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav
        activeTab={activeTab}
        activeOverlay={activeOverlay}
        onSelectTab={handleSelectTab}
      />

      {/* Story Viewer Modal */}
      {storyViewerIndex !== null && activeStories.length > 0 && (
        <StoryViewer
          stories={activeStories}
          initialIndex={storyViewerIndex}
          onClose={() => setStoryViewerIndex(null)}
          onMarkViewed={(storyId) =>
            setStories((prev) =>
              prev.map((s) => (s.id === storyId ? { ...s, viewed: true } : s)),
            )
          }
        />
      )}

      {/* Create Content Modal */}
      {createMode && (
        <CreateModal
          initialMode={createMode}
          verifiedHubs={verifiedHubs}
          onClose={() => setCreateMode(null)}
          onPublishPost={(p) => void handlePublishPost(p)}
          onPublishStory={handlePublishStory}
          onPublishReel={handlePublishReel}
          onPublishNote={handlePublishNote}
        />
      )}

      {/* Inspected Post Modal (from Search or Profile grid) */}
      {inspectedPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#03050d]/75 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Post by ${inspectedPost.authorName}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectedPost(null);
          }}
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-2 liquid-modal-in">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setInspectedPost(null)}
                aria-label="Close post view"
                className="h-10 w-10 rounded-full ice-orb-btn text-white flex items-center justify-center"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <PostCard
              post={inspectedPost}
              repostsCount={countPostReposts(inspectedPost.id, reposts)}
              repostedByMe={hasUserReposted(me.uid, inspectedPost.id, reposts)}
              onToggleLike={handleTogglePostLike}
              onAddComment={handleAddPostComment}
              onOpenRepost={(p) => setRepostModalPost(p)}
              onShare={(p) => void handleShare(`@${p.authorUsername}'s post`)}
              onOpenAuthor={handleOpenAuthor}
              onReportPost={(p) =>
                handleSubmitReport('post', p.id, `Reported post by @${p.authorUsername}`)
              }
            />
          </div>
        </div>
      )}

      {/* Repost Glass Popup */}
      {repostModalPost && (
        <RepostModal
          post={repostModalPost}
          existingRepost={activeRepostForModal}
          onClose={() => setRepostModalPost(null)}
          onConfirmRepost={(p, note) => void handleConfirmRepost(p, note)}
          onUnrepost={(p) => void handleUnrepost(p)}
          onReportPost={(p) =>
            handleSubmitReport('post', p.id, `Reported post by @${p.authorUsername}`)
          }
        />
      )}

      {/* Offline banner */}
      {!isOnline && (
        <div className="fixed bottom-20 lg:bottom-5 left-4 z-50 rounded-xl bg-amber-500/90 backdrop-blur-md border border-amber-300/30 px-3.5 py-2 text-xs font-medium text-white shadow-lg flex items-center gap-2">
          <WifiOff className="h-4 w-4" />
          Offline — showing cached view
        </div>
      )}

      {/* Toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[70] glass-panel-strong rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-lg max-w-[90vw] text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
