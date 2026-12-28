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
} from './lib/firebase';
import {
  syncBlockRecord,
  syncChatSettings,
  syncMessageCreate,
  syncMessageDelete,
  syncMessageUpdate,
  syncReportRecord,
} from './lib/chatSync';
import type {
  ChatReactionEmoji,
  ChatSettings,
  CollegeHub,
  ConversationItem,
  CreateContentMode,
  MessageAttachment,
  MessageItem,
  MessagePermission,
  MessageReplyRef,
  NoteAudience,
  NoteItem,
  NoteMusicAttachment,
  NotificationItem,
  OverlayScreen,
  PostItem,
  PrimaryNavTab,
  ReelItem,
  ReportRecord,
  RepostRecord,
  SavedCollection,
  StoryHighlight,
  StoryItem,
  UserProfile,
  UserSettings,
  VerificationMethod,
  VoiceMessageData,
} from './types/hub';
import {
  DEFAULT_CHAT_SETTINGS,
  disappearingDurationToMs,
  mergeChatSettings,
} from './utils/chatThemes';
import {
  TWENTY_FOUR_HOURS_MS,
  canAccessHubContent,
  canViewPost,
  countPostReposts,
  filterActiveEphemeral,
  filterStoriesForViewer,
  getUserRepostEntries,
  getVisibleNotes,
  hasUserReposted,
  makeRepostId,
  makeSafeId,
  resolveMessageRoute,
  toggleIdInList,
  toggleMessageReaction,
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
import { NoteComposerModal } from './components/NoteComposerModal';
import { NoteViewerModal } from './components/NoteViewerModal';
import { NotificationsView } from './components/NotificationsView';
import { PostCard, type RepostAttribution } from './components/PostCard';
import { ProfileView } from './components/ProfileView';
import { ReelsView } from './components/ReelsView';
import { RepostModal } from './components/RepostModal';
import { SavedCollectionsModal } from './components/SavedCollectionsModal';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { StoryHighlightsModal } from './components/StoryHighlightsModal';
import { StoryViewer } from './components/StoryViewer';
import { V3EcosystemView } from './components/v3/V3EcosystemView';
import type {
  HubBattle,
  HubBattleFormat,
  HubConfession,
  HubEvent,
  HubRoom,
  HubRoomCategory,
  ProfileMoodState,
  SharedAlbum,
} from './types/v3';
import type {
  DiscoverSectionId,
  HubV4State,
  LegacyEntry,
  SpotlightEntry,
} from './types/v4';
import { toggleCirclePollVote } from './utils/v4Logic';
import {
  castBattleVote,
  checkConfessionRateLimit,
  toggleEventRsvp,
  toggleRoomMembership,
} from './utils/v3Logic';

const REPOSTS_STORAGE_KEY = 'hub_reposts_v1';
const NOTES_STORAGE_KEY = 'hub_notes_v2';
const CLOSE_FRIENDS_STORAGE_KEY = 'hub_close_friends_v1';
const CONVERSATIONS_STORAGE_KEY = 'hub_conversations_v2';
const SAVED_STORAGE_KEY = 'hub_saved_v1';
const HIGHLIGHTS_STORAGE_KEY = 'hub_highlights_v1';
const HIDDEN_POSTS_KEY = 'hub_hidden_posts_v1';
const V3_STORAGE_KEY = 'hub_v3_state_v1';
const V4_STORAGE_KEY = 'hub_v4_state_v1';
const SETTINGS_STORAGE_KEY = 'hub_settings_v1';
const FOLLOWING_STORAGE_KEY = 'hub_following_v1';
const BLOCKED_STORAGE_KEY = 'hub_blocked_v1';
const DEFAULT_FOLLOWING_IDS = ['user-maya', 'user-devon', 'user-priya'];

function loadStoredSettings(): UserSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return INITIAL_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return { ...INITIAL_SETTINGS, ...parsed };
  } catch {
    return INITIAL_SETTINGS;
  }
}

function loadStoredIdList(key: string, fallback: string[]): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return fallback;
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return fallback;
  }
}

const EMPTY_V4_STATE: HubV4State = {
  legacyEntries: [],
  circles: [],
  dailyDropResponses: [],
  skippedDropIds: [],
  spotlightEntries: [],
  timeCapsules: [],
  selectedInterests: [],
  matchOptIn: false,
  hiddenPulseTopics: [],
};

function loadStoredV4State(): HubV4State {
  try {
    const raw = window.localStorage.getItem(V4_STORAGE_KEY);
    if (!raw) return EMPTY_V4_STATE;
    const parsed = JSON.parse(raw) as Partial<HubV4State>;
    return {
      legacyEntries: Array.isArray(parsed.legacyEntries) ? parsed.legacyEntries : [],
      circles: Array.isArray(parsed.circles) ? parsed.circles : [],
      dailyDropResponses: Array.isArray(parsed.dailyDropResponses) ? parsed.dailyDropResponses : [],
      skippedDropIds: Array.isArray(parsed.skippedDropIds) ? parsed.skippedDropIds : [],
      spotlightEntries: Array.isArray(parsed.spotlightEntries) ? parsed.spotlightEntries : [],
      timeCapsules: Array.isArray(parsed.timeCapsules) ? parsed.timeCapsules : [],
      selectedInterests: Array.isArray(parsed.selectedInterests) ? parsed.selectedInterests : [],
      matchOptIn: Boolean(parsed.matchOptIn),
      hiddenPulseTopics: Array.isArray(parsed.hiddenPulseTopics) ? parsed.hiddenPulseTopics : [],
    };
  } catch {
    return EMPTY_V4_STATE;
  }
}

interface HubV3State {
  events: HubEvent[];
  rooms: HubRoom[];
  confessions: HubConfession[];
  battles: HubBattle[];
  albums: SharedAlbum[];
  mood: ProfileMoodState | null;
  lastConfessionAtMs: number | null;
  radarLocationEnabled: boolean;
}

const EMPTY_V3_STATE: HubV3State = {
  events: [],
  rooms: [],
  confessions: [],
  battles: [],
  albums: [],
  mood: null,
  lastConfessionAtMs: null,
  radarLocationEnabled: false,
};

function loadStoredV3State(): HubV3State {
  try {
    const raw = window.localStorage.getItem(V3_STORAGE_KEY);
    if (!raw) return EMPTY_V3_STATE;
    const parsed = JSON.parse(raw) as Partial<HubV3State>;
    return {
      events: Array.isArray(parsed.events) ? parsed.events : [],
      rooms: Array.isArray(parsed.rooms) ? parsed.rooms : [],
      confessions: Array.isArray(parsed.confessions) ? parsed.confessions : [],
      battles: Array.isArray(parsed.battles) ? parsed.battles : [],
      albums: Array.isArray(parsed.albums) ? parsed.albums : [],
      mood: parsed.mood ?? null,
      lastConfessionAtMs: typeof parsed.lastConfessionAtMs === 'number' ? parsed.lastConfessionAtMs : null,
      radarLocationEnabled: Boolean(parsed.radarLocationEnabled),
    };
  } catch {
    return EMPTY_V3_STATE;
  }
}
const DEFAULT_CLOSE_FRIENDS = ['user-maya', 'user-devon'];
// Starter accounts who also follow Alex back (mutual followers)
const STARTER_MUTUAL_IDS = ['user-maya', 'user-devon', 'user-priya'];
// Starter authors whose Close Friends list includes Alex
const STARTER_CLOSE_FRIEND_AUTHORS = ['user-maya'];

function loadStoredConversations(): ConversationItem[] {
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    if (!raw) return SEED_CONVERSATIONS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_CONVERSATIONS;
    return parsed.filter(
      (item): item is ConversationItem =>
        Boolean(item) &&
        typeof (item as ConversationItem).id === 'string' &&
        typeof (item as ConversationItem).peerId === 'string' &&
        Array.isArray((item as ConversationItem).messages),
    );
  } catch {
    return SEED_CONVERSATIONS;
  }
}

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

function loadStoredNotes(): NoteItem[] {
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return SEED_NOTES;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return SEED_NOTES;
    return parsed
      .filter(
        (item): item is NoteItem =>
          Boolean(item) &&
          typeof (item as NoteItem).id === 'string' &&
          typeof (item as NoteItem).authorId === 'string' &&
          typeof (item as NoteItem).createdAtMs === 'number' &&
          typeof (item as NoteItem).expiresAtMs === 'number',
      )
      .map((item) => ({
        ...item,
        audience: item.audience === 'close_friends' ? 'close_friends' : 'mutual_followers',
      }));
  } catch {
    return SEED_NOTES;
  }
}

function loadStoredCloseFriends(): string[] {
  try {
    const raw = window.localStorage.getItem(CLOSE_FRIENDS_STORAGE_KEY);
    if (!raw) return DEFAULT_CLOSE_FRIENDS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_CLOSE_FRIENDS;
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return DEFAULT_CLOSE_FRIENDS;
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
  const [v3InitialSection, setV3InitialSection] = useState<DiscoverSectionId>('pulse');
  const [v3State, setV3State] = useState<HubV3State>(() =>
    typeof window === 'undefined' ? EMPTY_V3_STATE : loadStoredV3State(),
  );
  const [v4State, setV4State] = useState<HubV4State>(() =>
    typeof window === 'undefined' ? EMPTY_V4_STATE : loadStoredV4State(),
  );

  // Modals & toast
  const [createMode, setCreateMode] = useState<CreateContentMode | null>(null);
  const [noteComposerOpen, setNoteComposerOpen] = useState(false);
  const [viewedNote, setViewedNote] = useState<NoteItem | null>(null);
  const [storyViewerIndex, setStoryViewerIndex] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());

  // Core social state
  const [users, setUsers] = useState<UserProfile[]>(SEED_USERS);
  const [settings, setSettings] = useState<UserSettings>(() =>
    typeof window === 'undefined' ? INITIAL_SETTINGS : loadStoredSettings(),
  );
  const [posts, setPosts] = useState<PostItem[]>(SEED_POSTS);
  const [reposts, setReposts] = useState<RepostRecord[]>(() =>
    typeof window === 'undefined' ? SEED_REPOSTS : loadStoredReposts(),
  );
  const [stories, setStories] = useState<StoryItem[]>(SEED_STORIES);
  const [notes, setNotes] = useState<NoteItem[]>(() =>
    typeof window === 'undefined' ? SEED_NOTES : loadStoredNotes(),
  );
  const [closeFriendIds, setCloseFriendIds] = useState<string[]>(() =>
    typeof window === 'undefined' ? DEFAULT_CLOSE_FRIENDS : loadStoredCloseFriends(),
  );
  const [reels, setReels] = useState<ReelItem[]>(SEED_REELS);
  const [hubs, setHubs] = useState<CollegeHub[]>(SEED_COLLEGES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(SEED_NOTIFICATIONS);
  const [conversations, setConversations] = useState<ConversationItem[]>(() =>
    typeof window === 'undefined' ? SEED_CONVERSATIONS : loadStoredConversations(),
  );
  const [followingIds, setFollowingIds] = useState<string[]>(() =>
    typeof window === 'undefined'
      ? DEFAULT_FOLLOWING_IDS
      : loadStoredIdList(FOLLOWING_STORAGE_KEY, DEFAULT_FOLLOWING_IDS),
  );
  const [blockedIds, setBlockedIds] = useState<string[]>(() =>
    typeof window === 'undefined' ? [] : loadStoredIdList(BLOCKED_STORAGE_KEY, []),
  );
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [savedPostIds, setSavedPostIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as { postIds?: unknown };
      return Array.isArray(parsed.postIds) ? parsed.postIds.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [savedReelIds, setSavedReelIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as { reelIds?: unknown };
      return Array.isArray(parsed.reelIds) ? parsed.reelIds.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [collections, setCollections] = useState<SavedCollection[]>(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as { collections?: unknown };
      return Array.isArray(parsed.collections) ? (parsed.collections as SavedCollection[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SAVED_STORAGE_KEY,
        JSON.stringify({ postIds: savedPostIds, reelIds: savedReelIds, collections }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [savedPostIds, savedReelIds, collections]);

  const [highlightsModalOpen, setHighlightsModalOpen] = useState(false);
  const [initialHighlightId, setInitialHighlightId] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<StoryHighlight[]>(() => {
    try {
      const raw = window.localStorage.getItem(HIGHLIGHTS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as StoryHighlight[]) : [];
    } catch {
      return [];
    }
  });
  const [hiddenPostIds, setHiddenPostIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(HIDDEN_POSTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(HIGHLIGHTS_STORAGE_KEY, JSON.stringify(highlights));
    } catch {
      // Ignore storage quota errors
    }
  }, [highlights]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HIDDEN_POSTS_KEY, JSON.stringify(hiddenPostIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [hiddenPostIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(V3_STORAGE_KEY, JSON.stringify(v3State));
    } catch {
      // Ignore storage quota errors
    }
  }, [v3State]);

  useEffect(() => {
    try {
      window.localStorage.setItem(V4_STORAGE_KEY, JSON.stringify(v4State));
    } catch {
      // Ignore storage quota errors
    }
  }, [v4State]);

  // Persist reposts, notes, close friends, and conversations locally so sessions survive refresh
  useEffect(() => {
    try {
      window.localStorage.setItem(REPOSTS_STORAGE_KEY, JSON.stringify(reposts));
    } catch {
      // Ignore storage quota errors
    }
  }, [reposts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Ignore storage quota errors
    }
  }, [notes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CLOSE_FRIENDS_STORAGE_KEY, JSON.stringify(closeFriendIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [closeFriendIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FOLLOWING_STORAGE_KEY, JSON.stringify(followingIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [followingIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BLOCKED_STORAGE_KEY, JSON.stringify(blockedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [blockedIds]);

  useEffect(() => {
    const buildSerializable = (stripCustomBg: boolean) =>
      conversations.map((c) => ({
        ...c,
        settings:
          stripCustomBg && c.settings?.customBackgroundUrl?.startsWith('data:')
            ? { ...c.settings, backgroundId: 'default' as const, customBackgroundUrl: undefined }
            : c.settings,
        messages: c.messages.map((m) => ({
          ...m,
          attachments: m.attachments?.filter((a) => !a.url.startsWith('blob:')),
          voice: m.voice?.url?.startsWith('blob:')
            ? { ...m.voice, url: undefined }
            : m.voice,
        })),
      }));

    try {
      // Avoid persisting ephemeral session-only blob URLs across reloads
      window.localStorage.setItem(
        CONVERSATIONS_STORAGE_KEY,
        JSON.stringify(buildSerializable(false)),
      );
    } catch {
      try {
        // Fallback: preserve all messages and chat theme settings without large uploaded background data URLs
        window.localStorage.setItem(
          CONVERSATIONS_STORAGE_KEY,
          JSON.stringify(buildSerializable(true)),
        );
      } catch {
        // Storage unavailable or blocked
      }
    }
  }, [conversations]);

  // Automatic 24-hour expiration clock tick (every 60s)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTickMs(Date.now());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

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

  // Boot Firebase auth listener
  useEffect(() => {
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

          // Hydrate signed-in user's active Note from Firestore
          try {
            const noteSnap = await getDoc(doc(db, 'notes', user.uid));
            if (noteSnap.exists()) {
              const d = noteSnap.data();
              if (typeof d.createdAtMs === 'number' && typeof d.expiresAtMs === 'number' && d.expiresAtMs > Date.now()) {
                const remoteNote: NoteItem = {
                  id: user.uid,
                  authorId: INITIAL_ME.uid,
                  authorUsername: typeof d.authorUsername === 'string' ? d.authorUsername : INITIAL_ME.username,
                  authorName: user.displayName || INITIAL_ME.displayName,
                  authorInitials: INITIAL_ME.avatarInitials,
                  authorTone: INITIAL_ME.avatarTone,
                  text: typeof d.text === 'string' ? d.text : '',
                  audience: d.audience === 'close_friends' ? 'close_friends' : 'mutual_followers',
                  music:
                    typeof d.musicTrackId === 'string' &&
                    typeof d.musicTitle === 'string' &&
                    typeof d.musicArtist === 'string'
                      ? {
                          trackId: d.musicTrackId,
                          title: d.musicTitle,
                          artist: d.musicArtist,
                          clipStartSec: typeof d.musicClipStartSec === 'number' ? d.musicClipStartSec : 0,
                          clipDurationSec: typeof d.musicClipDurationSec === 'number' ? d.musicClipDurationSec : 15,
                        }
                      : undefined,
                  createdAtMs: d.createdAtMs,
                  expiresAtMs: d.expiresAtMs,
                };
                setNotes((prev) => [remoteNote, ...prev.filter((n) => n.authorId !== INITIAL_ME.uid)]);
              }
            }
          } catch (err) {
            console.warn('Could not load note from Firestore:', err);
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
    () =>
      filterStoriesForViewer(
        stories,
        me.uid,
        blockedIds,
        settings.mutedIds ?? [],
        nowTickMs,
        STARTER_CLOSE_FRIEND_AUTHORS,
      ),
    [stories, me.uid, blockedIds, settings.mutedIds, nowTickMs],
  );

  const mutualFollowerIds = useMemo(
    () => followingIds.filter((id) => STARTER_MUTUAL_IDS.includes(id)),
    [followingIds],
  );

  const activeNotes = useMemo(
    () =>
      getVisibleNotes({
        notes,
        viewerId: me.uid,
        mutualFollowerIds,
        closeFriendAuthorIds: STARTER_CLOSE_FRIEND_AUTHORS,
        blockedIds,
        nowMs: nowTickMs,
      }),
    [notes, me.uid, mutualFollowerIds, blockedIds, nowTickMs],
  );

  const myActiveNote = useMemo(
    () => activeNotes.find((n) => n.authorId === me.uid) || null,
    [activeNotes, me.uid],
  );

  const visiblePosts = useMemo(
    () =>
      posts.filter(
        (p) =>
          !blockedIds.includes(p.authorId) &&
          !(settings.mutedIds ?? []).includes(p.authorId) &&
          !hiddenPostIds.includes(p.id),
      ),
    [posts, blockedIds, settings.mutedIds, hiddenPostIds],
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

  const persistPrivateSettings = async (uid: string, email: string, nextSettings: UserSettings) => {
    const privatePath = `users/${uid}/private/settings`;
    try {
      await setDoc(
        doc(db, 'users', uid, 'private', 'settings'),
        {
          uid,
          email,
          messagePermission: nextSettings.messagePermission,
          minorSafeDefaults: nextSettings.minorSafeDefaults,
          hideCollegePublicly: nextSettings.hideCollegePublicly,
          notifyLikes: nextSettings.notifyLikes,
          notifyComments: nextSettings.notifyComments,
          notifyFollows: nextSettings.notifyFollows,
          notifyHubs: nextSettings.notifyHubs,
          notifyMessages: nextSettings.notifyMessages,
          notifyStories: nextSettings.notifyStories ?? true,
          notifyReels: nextSettings.notifyReels ?? true,
          activityStatus: nextSettings.activityStatus ?? true,
          readReceipts: nextSettings.readReceipts ?? true,
          storyReplies: nextSettings.storyReplies ?? 'everyone',
          commentPermission: nextSettings.commentPermission ?? 'everyone',
          hiddenStoryFromIds: nextSettings.hiddenStoryFromIds ?? [],
          mutedIds: nextSettings.mutedIds ?? [],
          restrictedIds: nextSettings.restrictedIds ?? [],
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, privatePath);
    }
  };

  const handleSignInGoogle = async () => {
    setAuthLoading(true);
    let user: FirebaseUser;
    try {
      user = await signInWithGoogle();
    } catch {
      showToast('Sign-in was cancelled or blocked. Continuing in local preview.');
      setAuthLoading(false);
      return;
    }

    try {
      // Persist public profile safely without overwriting existing createdAt
      const userRef = doc(db, 'users', user.uid);
      const existingSnap = await getDoc(userRef);
      const profilePayload: Record<string, unknown> = {
        uid: user.uid,
        username: me.username,
        displayName: user.displayName || me.displayName,
        bio: me.bio,
        collegeName: settings.hideCollegePublicly ? '' : me.collegeName || '',
        isPrivate: me.isPrivate,
        followersCount: me.followersCount,
        followingCount: me.followingCount,
        postsCount: me.postsCount,
        updatedAt: new Date().toISOString(),
      };
      if (!existingSnap.exists()) {
        profilePayload.createdAt = new Date().toISOString();
      }
      await setDoc(userRef, profilePayload, { merge: true });
      await persistPrivateSettings(user.uid, user.email || '', settings);
      showToast(
        user.emailVerified
          ? 'Signed in with Google. Cloud sync enabled.'
          : 'Signed in. Verify your email to enable full account security.',
      );
    } catch (err) {
      console.warn('Signed in, but cloud profile sync failed:', err);
      showToast('Signed in, but cloud profile sync failed. Changes remain saved locally.');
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
    location?: string;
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
      location: payload.location,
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
      setUsers((prev) =>
        prev.map((u) => (u.uid === me.uid ? { ...u, postsCount: u.postsCount + 1 } : u)),
      );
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
    audience?: 'everyone' | 'close_friends';
    location?: string;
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
      audience: payload.audience ?? 'everyone',
      location: payload.location,
      backdropTone: 'from-slate-800 via-sky-900 to-slate-900',
      createdAtMs: nowMs,
      expiresAtMs: nowMs + TWENTY_FOUR_HOURS_MS,
      viewed: false,
      isLocalPreviewOnly: payload.isLocalPreviewOnly,
    };
    setStories((prev) => [newStory, ...prev]);
    showToast('Story shared (expires in 24 hours).');
  };

  const handlePublishNote = async (payload: {
    text: string;
    audience: NoteAudience;
    music?: NoteMusicAttachment;
  }) => {
    const nowMs = Date.now();
    const noteId = firebaseUser ? firebaseUser.uid : makeSafeId('note');
    const newNote: NoteItem = {
      id: noteId,
      authorId: me.uid,
      authorUsername: me.username,
      authorName: me.displayName,
      authorInitials: me.avatarInitials,
      authorTone: me.avatarTone,
      text: payload.text,
      audience: payload.audience,
      music: payload.music,
      createdAtMs: nowMs,
      expiresAtMs: nowMs + TWENTY_FOUR_HOURS_MS,
    };
    const isReplacing = notes.some((n) => n.authorId === me.uid && n.expiresAtMs > nowMs);
    setNotes((prev) => [newNote, ...prev.filter((n) => n.authorId !== me.uid)]);
    showToast(
      isReplacing
        ? 'Note updated (expires in 24 hours).'
        : 'Note shared (expires in 24 hours).',
    );

    if (firebaseUser) {
      const ref = doc(db, 'notes', firebaseUser.uid);
      const docPayload = {
        id: firebaseUser.uid,
        authorId: firebaseUser.uid,
        authorUsername: me.username,
        text: payload.text,
        audience: payload.audience,
        ...(payload.music
          ? {
              musicTrackId: payload.music.trackId,
              musicTitle: payload.music.title,
              musicArtist: payload.music.artist,
              musicClipStartSec: payload.music.clipStartSec,
              musicClipDurationSec: payload.music.clipDurationSec,
            }
          : {}),
        createdAtMs: nowMs,
        expiresAtMs: nowMs + TWENTY_FOUR_HOURS_MS,
      };
      try {
        await setDoc(ref, docPayload);
      } catch (err) {
        console.warn('Could not sync note to Firestore:', err);
        showToast('Note saved locally — cloud sync unavailable.');
      }
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId && n.authorId !== me.uid));
    setViewedNote((curr) => (curr && (curr.id === noteId || curr.authorId === me.uid) ? null : curr));
    showToast('Note deleted.');

    if (firebaseUser) {
      const ref = doc(db, 'notes', firebaseUser.uid);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await deleteDoc(ref);
        }
      } catch (err) {
        console.warn('Could not delete note from Firestore:', err);
        showToast('Deleted locally — cloud sync unavailable.');
      }
    }
  };

  const handleToggleCloseFriend = (userId: string) => {
    setCloseFriendIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const handleReplyToNote = (note: NoteItem, replyText: string) => {
    const nowMs = Date.now();
    const noteMusicLabel = note.music ? `${note.music.title} · ${note.music.artist}` : undefined;
    const msg = {
      id: makeSafeId('msg'),
      senderId: me.uid,
      text: replyText,
      createdAtMs: nowMs,
      status: 'sent' as const,
      replyToNoteText: note.text || undefined,
      replyToNoteMusic: noteMusicLabel,
    };

    const existing = conversations.find((c) => c.peerId === note.authorId);
    if (existing) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === existing.id
            ? {
                ...c,
                status: c.status === 'declined' ? 'active' : c.status,
                lastMessage: replyText,
                updatedAtMs: nowMs,
                unreadCount: 0,
                messages: [...c.messages, msg],
              }
            : c,
        ),
      );
      setSelectedConversationId(existing.id);
    } else {
      const peer = users.find((u) => u.uid === note.authorId);
      const convId = makeSafeId('conv');
      const newConv: ConversationItem = {
        id: convId,
        peerId: note.authorId,
        peerName: peer?.displayName || note.authorName,
        peerUsername: peer?.username || note.authorUsername,
        peerInitials: peer?.avatarInitials || note.authorInitials,
        peerTone: peer?.avatarTone || note.authorTone,
        peerCollege: peer?.collegeName,
        status: 'active',
        unreadCount: 0,
        lastMessage: replyText,
        updatedAtMs: nowMs,
        messages: [msg],
      };
      setConversations((prev) => [newConv, ...prev]);
      setSelectedConversationId(convId);
    }
    setActiveOverlay('messages');
    showToast(`Reply sent to ${note.authorName.split(' ')[0]}.`);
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
    setUsers((prev) =>
      prev.map((u) => (u.uid === me.uid ? { ...u, postsCount: u.postsCount + 1 } : u)),
    );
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

  const handleAddPostComment = (
    postId: string,
    text: string,
    hubId?: string,
    parentCommentId?: string,
  ) => {
    const comment = {
      id: makeSafeId('comment'),
      authorId: me.uid,
      authorUsername: me.username,
      authorName: me.displayName,
      text,
      createdAtMs: Date.now(),
      likesCount: 0,
      likedByMe: false,
      ...(parentCommentId ? { parentCommentId } : {}),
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
    showToast(parentCommentId ? 'Reply posted.' : 'Comment posted.');
  };

  const handleToggleCommentLike = (postId: string, commentId: string, hubId?: string) => {
    const updater = (item: PostItem) =>
      item.id === postId
        ? {
            ...item,
            comments: item.comments.map((c) => {
              if (c.id !== commentId) return c;
              const nextLiked = !c.likedByMe;
              return {
                ...c,
                likedByMe: nextLiked,
                likesCount: Math.max(0, (c.likesCount ?? 0) + (nextLiked ? 1 : -1)),
              };
            }),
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

  const handleDeletePost = (postId: string, hubId?: string) => {
    const targetPost = hubId
      ? hubs.find((h) => h.id === hubId)?.posts.find((p) => p.id === postId)
      : posts.find((p) => p.id === postId);
    if (hubId) {
      setHubs((prev) =>
        prev.map((h) => (h.id === hubId ? { ...h, posts: h.posts.filter((p) => p.id !== postId) } : h)),
      );
    } else {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      if (targetPost && targetPost.authorId === me.uid) {
        setUsers((prev) =>
          prev.map((u) =>
            u.uid === me.uid ? { ...u, postsCount: Math.max(0, u.postsCount - 1) } : u,
          ),
        );
      }
    }
    setInspectedPost((curr) => (curr?.id === postId ? null : curr));
    setSavedPostIds((prev) => prev.filter((id) => id !== postId));
    setCollections((prev) =>
      prev.map((col) => ({ ...col, postIds: col.postIds.filter((id) => id !== postId) })),
    );
    setReposts((prev) => prev.filter((r) => r.originalPostId !== postId));
    showToast('Post deleted.');
  };

  const handleToggleSavePost = (postId: string) => {
    const wasSaved = savedPostIds.includes(postId);
    setSavedPostIds((prev) => toggleIdInList(prev, postId));
    if (wasSaved) {
      setCollections((prev) =>
        prev.map((col) => ({ ...col, postIds: col.postIds.filter((id) => id !== postId) })),
      );
    }
    showToast(wasSaved ? 'Removed from saved.' : 'Post saved.');
  };

  const handleToggleSaveReel = (reelId: string) => {
    const wasSaved = savedReelIds.includes(reelId);
    setSavedReelIds((prev) => toggleIdInList(prev, reelId));
    if (wasSaved) {
      setCollections((prev) =>
        prev.map((col) => ({ ...col, reelIds: col.reelIds.filter((id) => id !== reelId) })),
      );
    }
    showToast(wasSaved ? 'Reel removed from saved.' : 'Reel saved.');
  };

  const handleCreateCollection = (name: string) => {
    setCollections((prev) => [
      { id: makeSafeId('col'), name, postIds: [], reelIds: [], createdAtMs: Date.now() },
      ...prev,
    ]);
    showToast(`Created collection “${name}”.`);
  };

  const handleRenameCollection = (collectionId: string, name: string) => {
    setCollections((prev) => prev.map((c) => (c.id === collectionId ? { ...c, name } : c)));
    showToast('Collection renamed.');
  };

  const handleDeleteCollection = (collectionId: string) => {
    setCollections((prev) => prev.filter((c) => c.id !== collectionId));
    showToast('Collection deleted.');
  };

  const handleTogglePostInCollection = (collectionId: string, postId: string) => {
    setSavedPostIds((prev) => (prev.includes(postId) ? prev : [...prev, postId]));
    setCollections((prev) =>
      prev.map((c) =>
        c.id === collectionId ? { ...c, postIds: toggleIdInList(c.postIds, postId) } : c,
      ),
    );
    showToast('Updated collection.');
  };

  const handleStoryReaction = (story: StoryItem, emoji: string) => {
    setStories((prev) =>
      prev.map((s) =>
        s.id === story.id
          ? {
              ...s,
              reactions: [
                ...(s.reactions ?? []),
                { userId: me.uid, emoji, createdAtMs: Date.now() },
              ],
            }
          : s,
      ),
    );
    showToast(`Reacted ${emoji} to ${story.authorName.split(' ')[0]}'s story.`);
  };

  const handleStoryReply = (story: StoryItem, text: string) => {
    if ((settings.storyReplies ?? 'everyone') === 'off') {
      showToast('Story replies are turned off in your privacy settings.');
      return;
    }
    const nowMs = Date.now();
    const msg: MessageItem = {
      id: makeSafeId('msg'),
      senderId: me.uid,
      text: `Replied to your story: ${text}`,
      createdAtMs: nowMs,
      status: 'sent',
    };
    const existing = conversations.find((c) => c.peerId === story.authorId);
    if (existing) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === existing.id
            ? {
                ...c,
                status: c.status === 'declined' ? 'active' : c.status,
                lastMessage: msg.text,
                updatedAtMs: nowMs,
                messages: [...c.messages, msg],
              }
            : c,
        ),
      );
      setSelectedConversationId(existing.id);
    } else {
      const peer = users.find((u) => u.uid === story.authorId);
      const convId = makeSafeId('conv');
      setConversations((prev) => [
        {
          id: convId,
          peerId: story.authorId,
          peerName: peer?.displayName || story.authorName,
          peerUsername: peer?.username || story.authorUsername,
          peerInitials: peer?.avatarInitials || story.authorInitials,
          peerTone: peer?.avatarTone || story.authorTone,
          peerCollege: peer?.collegeName,
          status: 'active',
          unreadCount: 0,
          lastMessage: msg.text,
          updatedAtMs: nowMs,
          messages: [msg],
        },
        ...prev,
      ]);
      setSelectedConversationId(convId);
    }
    showToast(`Reply sent to ${story.authorName.split(' ')[0]}.`);
  };

  const handleEditComment = (postId: string, commentId: string, text: string, hubId?: string) => {
    const updatePost = (p: PostItem) =>
      p.id === postId
        ? {
            ...p,
            comments: p.comments.map((c) =>
              c.id === commentId && c.authorId === me.uid ? { ...c, text } : c,
            ),
          }
        : p;
    if (hubId) {
      setHubs((prev) => prev.map((h) => (h.id === hubId ? { ...h, posts: h.posts.map(updatePost) } : h)));
    } else {
      setPosts((prev) => prev.map(updatePost));
    }
    setInspectedPost((curr) => (curr && curr.id === postId ? updatePost(curr) : curr));
    showToast('Comment updated.');
  };

  const handleDeleteComment = (postId: string, commentId: string, hubId?: string) => {
    const removeFromPost = (p: PostItem) =>
      p.id === postId
        ? {
            ...p,
            comments: p.comments.filter(
              (c) => !(c.id === commentId && c.authorId === me.uid) && c.parentCommentId !== commentId,
            ),
          }
        : p;
    if (hubId) {
      setHubs((prev) => prev.map((h) => (h.id === hubId ? { ...h, posts: h.posts.map(removeFromPost) } : h)));
    } else {
      setPosts((prev) => prev.map(removeFromPost));
    }
    setInspectedPost((curr) => (curr && curr.id === postId ? removeFromPost(curr) : curr));
    showToast('Comment deleted.');
  };

  const handleHidePost = (postId: string) => {
    setHiddenPostIds((prev) => (prev.includes(postId) ? prev : [...prev, postId]));
    showToast('Post hidden from your feed.');
  };

  const handleRemoveFollower = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.uid === me.uid ? { ...u, followersCount: Math.max(0, u.followersCount - 1) } : u,
      ),
    );
    showToast('Follower removed.');
    void userId;
  };

  const handleLeaveHub = (hubId: string) => {
    setHubs((prev) =>
      prev.map((h) =>
        h.id === hubId ? { ...h, myStatus: 'none', verificationMethod: undefined } : h,
      ),
    );
    showToast('You left the College Hub.');
  };

  const handleCreateHighlight = (title: string, coverTone: string, storyIds: string[]) => {
    const h: StoryHighlight = {
      id: makeSafeId('hl'),
      ownerId: me.uid,
      title,
      coverTone,
      storyIds,
      createdAtMs: Date.now(),
    };
    setHighlights((prev) => [h, ...prev]);
    showToast(`Created highlight “${title}”.`);
  };

  const handleRenameHighlight = (highlightId: string, title: string) => {
    setHighlights((prev) => prev.map((h) => (h.id === highlightId ? { ...h, title } : h)));
    showToast('Highlight renamed.');
  };

  const handleUpdateHighlightCover = (highlightId: string, coverTone: string) => {
    setHighlights((prev) => prev.map((h) => (h.id === highlightId ? { ...h, coverTone } : h)));
  };

  const handleToggleStoryInHighlight = (highlightId: string, storyId: string) => {
    setHighlights((prev) =>
      prev.map((h) =>
        h.id === highlightId ? { ...h, storyIds: toggleIdInList(h.storyIds, storyId) } : h,
      ),
    );
    showToast('Updated highlight.');
  };

  const handleDeleteHighlight = (highlightId: string) => {
    setHighlights((prev) => prev.filter((h) => h.id !== highlightId));
    showToast('Highlight deleted.');
  };

  const handleToggleArchiveStory = (storyId: string) => {
    setStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, archived: !s.archived } : s)),
    );
    showToast('Story archive updated.');
  };

  const handleClearLocalCache = () => {
    try {
      [
        REPOSTS_STORAGE_KEY,
        NOTES_STORAGE_KEY,
        CLOSE_FRIENDS_STORAGE_KEY,
        CONVERSATIONS_STORAGE_KEY,
        SAVED_STORAGE_KEY,
        HIGHLIGHTS_STORAGE_KEY,
        HIDDEN_POSTS_KEY,
        V3_STORAGE_KEY,
        V4_STORAGE_KEY,
        SETTINGS_STORAGE_KEY,
        FOLLOWING_STORAGE_KEY,
        BLOCKED_STORAGE_KEY,
        'hub_appearance_v5',
        'hub_recent_searches_v1',
        'hub_create_drafts_v1',
      ].forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
    setSavedPostIds([]);
    setSavedReelIds([]);
    setCollections([]);
    setHighlights([]);
    setHiddenPostIds([]);
    setSettings(INITIAL_SETTINGS);
    setFollowingIds(DEFAULT_FOLLOWING_IDS);
    setBlockedIds([]);
    resetAppearance();
    setV3State(EMPTY_V3_STATE);
    setV4State(EMPTY_V4_STATE);
    setReposts(SEED_REPOSTS);
    setNotes(SEED_NOTES);
    setCloseFriendIds(DEFAULT_CLOSE_FRIENDS);
    setConversations(SEED_CONVERSATIONS);
    showToast('Local cache reset to defaults.');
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

    if (status === 'verified' && settings.notifyHubs) {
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
      recipientPermission: 'requests',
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

  // Do not simulate fake delivery/read receipts with client-side timers.
  // Status advances from 'sent' only when confirmed by the backend/recipient.

  const handleSendMessage = (
    conversationId: string,
    payload: { text: string; attachments?: MessageAttachment[]; replyTo?: MessageReplyRef },
  ) => {
    const msgId = makeSafeId('msg');
    const createdAtMs = Date.now();
    const targetConv = conversations.find((c) => c.id === conversationId);
    const disappearMs = disappearingDurationToMs(
      targetConv?.settings?.privacy?.disappearing ?? 'off',
    );
    const expiresAtMs = disappearMs ? createdAtMs + disappearMs : undefined;
    const preview =
      payload.text ||
      (payload.attachments && payload.attachments.length > 0
        ? payload.attachments.length === 1
          ? `Sent ${payload.attachments[0].kind === 'file' ? payload.attachments[0].name : `a ${payload.attachments[0].kind}`}`
          : `Sent ${payload.attachments.length} attachments`
        : 'Message');

    const msg: MessageItem = {
      id: msgId,
      senderId: me.uid,
      text: payload.text,
      createdAtMs,
      status: 'sent',
      ...(expiresAtMs ? { expiresAtMs } : {}),
      attachments: payload.attachments,
      replyTo: payload.replyTo,
    };
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              lastMessage: preview,
              updatedAtMs: createdAtMs,
              unreadCount: 0,
              messages: [...c.messages, msg],
            }
          : c,
      ),
    );
    if (firebaseUser) {
      void syncMessageCreate(conversationId, firebaseUser.uid, msg, targetConv?.peerId);
    }
  };

  const handleSendVoice = (
    conversationId: string,
    voice: VoiceMessageData,
    replyTo?: MessageReplyRef,
  ) => {
    const msgId = makeSafeId('msg');
    const createdAtMs = Date.now();
    const targetConv = conversations.find((c) => c.id === conversationId);
    const disappearMs = disappearingDurationToMs(
      targetConv?.settings?.privacy?.disappearing ?? 'off',
    );
    const expiresAtMs = disappearMs ? createdAtMs + disappearMs : undefined;
    const msg: MessageItem = {
      id: msgId,
      senderId: me.uid,
      text: '',
      createdAtMs,
      status: 'sent',
      ...(expiresAtMs ? { expiresAtMs } : {}),
      voice,
      replyTo,
    };
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              lastMessage: 'Voice message',
              updatedAtMs: createdAtMs,
              unreadCount: 0,
              messages: [...c.messages, msg],
            }
          : c,
      ),
    );
    if (firebaseUser) {
      void syncMessageCreate(conversationId, firebaseUser.uid, msg, targetConv?.peerId);
    }
    showToast('Voice message sent.');
  };

  const handleEditMessage = (conversationId: string, messageId: string, nextText: string) => {
    const trimmed = nextText.trim().slice(0, 1000);
    if (!trimmed) return;
    const editedAtMs = Date.now();
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== conversationId) return c;
        const nextMessages = c.messages.map((m) =>
          m.id === messageId && m.senderId === me.uid ? { ...m, text: trimmed, editedAtMs } : m,
        );
        const last = nextMessages[nextMessages.length - 1];
        return {
          ...c,
          messages: nextMessages,
          lastMessage: last && last.id === messageId ? trimmed : c.lastMessage,
        };
      }),
    );
    if (firebaseUser) {
      void syncMessageUpdate(conversationId, messageId, { text: trimmed, editedAtMs });
    }
    showToast('Message updated.');
  };

  const handleForwardMessage = (
    sourceConvId: string,
    targetConvId: string,
    message: MessageItem,
  ) => {
    const sourceConv = conversations.find((c) => c.id === sourceConvId);
    const targetConv = conversations.find((c) => c.id === targetConvId);
    if (!targetConv || targetConv.status === 'declined' || blockedIds.includes(targetConv.peerId)) {
      showToast('Cannot forward to this conversation.');
      return;
    }
    const rawFrom =
      message.forwardedFrom ||
      (message.senderId === me.uid ? me.displayName : sourceConv?.peerName || 'HUB user');
    const forwardedFrom = rawFrom.slice(0, 60);
    const createdAtMs = Date.now();
    const disappearMs = disappearingDurationToMs(
      targetConv.settings?.privacy?.disappearing ?? 'off',
    );
    const msgId = makeSafeId('msg');
    const copy: MessageItem = {
      id: msgId,
      senderId: me.uid,
      text: message.text,
      createdAtMs,
      status: 'sent',
      forwardedFrom,
      ...(disappearMs ? { expiresAtMs: createdAtMs + disappearMs } : {}),
      ...(message.attachments ? { attachments: message.attachments } : {}),
      ...(message.voice ? { voice: message.voice } : {}),
    };
    const preview =
      copy.text || (copy.voice ? 'Voice message' : copy.attachments?.length ? 'Attachment' : 'Forwarded message');
    setConversations((prev) =>
      prev.map((c) =>
        c.id === targetConvId
          ? {
              ...c,
              lastMessage: `Forwarded: ${preview}`,
              updatedAtMs: createdAtMs,
              messages: [...c.messages, copy],
            }
          : c,
      ),
    );
    if (firebaseUser) {
      void syncMessageCreate(targetConvId, firebaseUser.uid, copy, targetConv.peerId);
    }
    showToast(`Forwarded to ${targetConv.peerName}.`);
  };

  const handleTogglePinMessage = (conversationId: string, messageId: string) => {
    const conv = conversations.find((c) => c.id === conversationId);
    const targetMsg = conv?.messages.find((m) => m.id === messageId);
    if (!targetMsg) return;
    const nextPinned = !targetMsg.pinned;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId ? { ...m, pinned: nextPinned } : m,
              ),
            }
          : c,
      ),
    );
    showToast(nextPinned ? 'Message pinned.' : 'Message unpinned.');
  };

  const handleToggleSaveMessage = (conversationId: string, messageId: string) => {
    const conv = conversations.find((c) => c.id === conversationId);
    const targetMsg = conv?.messages.find((m) => m.id === messageId);
    if (!targetMsg) return;
    const nextSaved = !targetMsg.saved;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId ? { ...m, saved: nextSaved } : m,
              ),
            }
          : c,
      ),
    );
    showToast(nextSaved ? 'Message saved.' : 'Removed from saved.');
  };

  const handleToggleMessageReaction = (
    conversationId: string,
    messageId: string,
    emoji: ChatReactionEmoji,
  ) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId
                  ? { ...m, reactions: toggleMessageReaction(m.reactions, emoji, me.uid) }
                  : m,
              ),
            }
          : c,
      ),
    );
  };

  const handleDeleteMessage = (conversationId: string, messageId: string) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== conversationId) return c;
        const remaining = c.messages.filter((m) => m.id !== messageId);
        const last = remaining[remaining.length - 1];
        return {
          ...c,
          messages: remaining,
          updatedAtMs: Date.now(),
          lastMessage: last
            ? last.text || (last.voice ? 'Voice message' : last.attachments?.length ? 'Attachment' : 'Message')
            : 'No messages yet',
        };
      }),
    );
    if (firebaseUser) {
      void syncMessageDelete(conversationId, messageId);
    }
    showToast('Message deleted.');
  };

  const handleUpdateConversationMeta = (
    conversationId: string,
    patch: Partial<Pick<ConversationItem, 'pinned' | 'archived' | 'muted' | 'unreadCount'>>,
  ) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, ...patch } : c)),
    );
    if (patch.pinned !== undefined) showToast(patch.pinned ? 'Chat pinned.' : 'Chat unpinned.');
    else if (patch.archived !== undefined) showToast(patch.archived ? 'Chat archived.' : 'Chat moved back to inbox.');
    else if (patch.muted !== undefined) showToast(patch.muted ? 'Notifications muted.' : 'Notifications unmuted.');
  };

  const handleUpdateChatSettings = (conversationId: string, patch: Partial<ChatSettings>) => {
    const conv = conversations.find((c) => c.id === conversationId);
    const current = mergeChatSettings(conv?.settings);
    const merged: ChatSettings = mergeChatSettings({
      ...current,
      ...patch,
      notifications: patch.notifications
        ? { ...current.notifications, ...patch.notifications }
        : current.notifications,
      privacy: patch.privacy
        ? { ...current.privacy, ...patch.privacy }
        : current.privacy,
    });
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              settings: merged,
              muted: merged.notifications.muted,
            }
          : c,
      ),
    );
    if (firebaseUser) {
      void syncChatSettings(conversationId, firebaseUser.uid, merged);
    }
  };

  const handleResetChatSettings = (conversationId: string) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              settings: DEFAULT_CHAT_SETTINGS,
              muted: false,
            }
          : c,
      ),
    );
    if (firebaseUser) {
      void syncChatSettings(conversationId, firebaseUser.uid, DEFAULT_CHAT_SETTINGS);
    }
    showToast('Chat theme & settings reset to defaults.');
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
        await setDoc(
          doc(db, 'users', firebaseUser.uid),
          {
            displayName: updates.displayName,
            username: updates.username,
            bio: updates.bio,
            website: updates.website,
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
      } catch (err) {
        console.warn('Could not sync profile update to Firestore:', err);
        showToast('Saved locally — cloud profile sync unavailable.');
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
    if (firebaseUser) {
      void syncBlockRecord(firebaseUser.uid, userId, !isBlocked);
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
    if (firebaseUser) {
      void syncReportRecord(firebaseUser.uid, record.id, targetType, targetId, reason);
    }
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
  const profilePosts = allPosts.filter(
    (p) =>
      p.authorId === viewedProfile.uid &&
      canViewPost({
        post: p,
        viewerId: me.uid,
        usersById,
        followingIds: followingIdSet,
        blockedIds: blockedIdSet,
        verifiedHubIds: verifiedHubIdSet,
      }),
  );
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
    activeOverlay === 'discover'
      ? 'Discover'
      : activeOverlay === 'notifications'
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
          if (overlay === 'discover') {
            setV3InitialSection('pulse');
          }
          setActiveOverlay(overlay);
        }}
      />

      {/* Mobile Top Header */}
      <MobileTopHeader
        title={mobileTitle}
        unreadNotifications={unreadNotifications}
        unreadMessages={unreadMessages}
        onLogoClick={() => handleSelectTab('home')}
        onOpenDiscover={() => {
          setV3InitialSection('pulse');
          setActiveOverlay('discover');
        }}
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
          ) : activeOverlay === 'discover' ? (
            <div className="max-w-3xl mx-auto">
              <V3EcosystemView
                key={v3InitialSection}
                initialSection={v3InitialSection}
                currentUser={me}
                users={users}
                followingIds={followingIds}
                blockedIds={blockedIds}
                hubs={hubs}
                posts={visiblePosts}
                reels={reels}
                stories={stories}
                savedPostCount={savedPostIds.length}
                events={v3State.events}
                rooms={v3State.rooms}
                confessions={v3State.confessions}
                battles={v3State.battles}
                albums={v3State.albums}
                v4State={v4State}
                lastConfessionAtMs={v3State.lastConfessionAtMs}
                radarLocationEnabled={v3State.radarLocationEnabled}
                onToggleRadarLocation={(enabled) =>
                  setV3State((prev) => ({ ...prev, radarLocationEnabled: enabled }))
                }
                onBack={() => setActiveOverlay(null)}
                onOpenUser={handleOpenAuthor}
                onOpenHub={handleOpenHub}
                onOpenPost={(post) => setInspectedPost(post)}
                onCreateEvent={(payload) => {
                  const newEvent: HubEvent = {
                    ...payload,
                    id: makeSafeId('evt'),
                    organizerId: me.uid,
                    organizerName: me.displayName,
                    status: 'active',
                    goingIds: [me.uid],
                    interestedIds: [],
                    savedIds: [],
                    createdAtMs: Date.now(),
                  };
                  setV3State((prev) => ({ ...prev, events: [newEvent, ...prev.events] }));
                  showToast('Event published.');
                }}
                onToggleEventRsvp={(eventId, target) => {
                  const targetEvent = v3State.events.find((ev) => ev.id === eventId);
                  if (!targetEvent) return;
                  const res = toggleEventRsvp(targetEvent, me.uid, target);
                  if (res.error) showToast(res.error);
                  setV3State((prev) => ({
                    ...prev,
                    events: prev.events.map((ev) => (ev.id === eventId ? res.event : ev)),
                  }));
                }}
                onToggleEventSave={(eventId) => {
                  setV3State((prev) => ({
                    ...prev,
                    events: prev.events.map((ev) =>
                      ev.id === eventId
                        ? { ...ev, savedIds: toggleIdInList(ev.savedIds, me.uid) }
                        : ev,
                    ),
                  }));
                }}
                onCancelEvent={(eventId) => {
                  setV3State((prev) => ({
                    ...prev,
                    events: prev.events.map((ev) =>
                      ev.id === eventId && ev.organizerId === me.uid
                        ? { ...ev, status: 'cancelled' }
                        : ev,
                    ),
                  }));
                  showToast('Event cancelled.');
                }}
                onDeleteEvent={(eventId) => {
                  setV3State((prev) => ({
                    ...prev,
                    events: prev.events.filter(
                      (ev) => !(ev.id === eventId && ev.organizerId === me.uid),
                    ),
                  }));
                  showToast('Event deleted.');
                }}
                onReportEvent={(ev) =>
                  handleSubmitReport('post', ev.id, `Reported event: ${ev.title}`)
                }
                onCreateRoom={(payload: {
                  name: string;
                  description: string;
                  rules: string;
                  category: HubRoomCategory;
                  isPrivate: boolean;
                  maxMembers?: number;
                }) => {
                  const newRoom: HubRoom = {
                    id: makeSafeId('room'),
                    ...payload,
                    ownerId: me.uid,
                    status: 'open',
                    memberIds: [me.uid],
                    mutedByIds: [],
                    messages: [],
                    createdAtMs: Date.now(),
                  };
                  setV3State((prev) => ({ ...prev, rooms: [newRoom, ...prev.rooms] }));
                  showToast('Room created.');
                }}
                onToggleRoomJoin={(roomId) => {
                  const targetRoom = v3State.rooms.find((r) => r.id === roomId);
                  if (!targetRoom) return;
                  const res = toggleRoomMembership(targetRoom, me.uid);
                  if (res.error) showToast(res.error);
                  setV3State((prev) => ({
                    ...prev,
                    rooms: prev.rooms.map((r) => (r.id === roomId ? res.room : r)),
                  }));
                }}
                onToggleRoomMute={(roomId) => {
                  setV3State((prev) => ({
                    ...prev,
                    rooms: prev.rooms.map((r) =>
                      r.id === roomId
                        ? { ...r, mutedByIds: toggleIdInList(r.mutedByIds, me.uid) }
                        : r,
                    ),
                  }));
                }}
                onArchiveRoom={(roomId) => {
                  setV3State((prev) => ({
                    ...prev,
                    rooms: prev.rooms.map((r) =>
                      r.id === roomId && r.ownerId === me.uid
                        ? { ...r, status: 'archived' }
                        : r,
                    ),
                  }));
                  showToast('Room archived.');
                }}
                onSendRoomMessage={(roomId, text, replyToId) => {
                  setV3State((prev) => ({
                    ...prev,
                    rooms: prev.rooms.map((r) =>
                      r.id === roomId && r.memberIds.includes(me.uid) && r.status === 'open'
                        ? {
                            ...r,
                            messages: [
                              ...r.messages,
                              {
                                id: makeSafeId('rmsg'),
                                senderId: me.uid,
                                senderName: me.displayName,
                                senderUsername: me.username,
                                text,
                                replyToId,
                                reactions: [],
                                createdAtMs: Date.now(),
                              },
                            ],
                          }
                        : r,
                    ),
                  }));
                }}
                onReactRoomMessage={(roomId, messageId, emoji) => {
                  setV3State((prev) => ({
                    ...prev,
                    rooms: prev.rooms.map((r) => {
                      if (r.id !== roomId || !r.memberIds.includes(me.uid) || r.status !== 'open') return r;
                      return {
                        ...r,
                        messages: r.messages.map((m) => {
                          if (m.id !== messageId) return m;
                          const existing = m.reactions.find((x) => x.emoji === emoji);
                          if (!existing) {
                            return { ...m, reactions: [...m.reactions, { emoji, userIds: [me.uid] }] };
                          }
                          const nextIds = toggleIdInList(existing.userIds, me.uid);
                          return {
                            ...m,
                            reactions: nextIds.length
                              ? m.reactions.map((x) => (x.emoji === emoji ? { ...x, userIds: nextIds } : x))
                              : m.reactions.filter((x) => x.emoji !== emoji),
                          };
                        }),
                      };
                    }),
                  }));
                }}
                onTogglePinRoomMessage={(roomId, messageId) => {
                  setV3State((prev) => ({
                    ...prev,
                    rooms: prev.rooms.map((r) =>
                      r.id === roomId && r.memberIds.includes(me.uid)
                        ? {
                            ...r,
                            messages: r.messages.map((m) =>
                              m.id === messageId && (r.ownerId === me.uid || m.senderId === me.uid)
                                ? { ...m, pinned: !m.pinned }
                                : m,
                            ),
                          }
                        : r,
                    ),
                  }));
                }}
                onSubmitConfession={(hubId, hubName, text) => {
                  const check = checkConfessionRateLimit(v3State.lastConfessionAtMs);
                  if (!check.allowed) {
                    showToast(`Please wait ${check.waitSec}s before posting again.`);
                    return;
                  }
                  const now = Date.now();
                  const entry: HubConfession = {
                    id: makeSafeId('conf'),
                    hubId,
                    hubName,
                    text,
                    authorHash: makeSafeId('anon'),
                    status: 'pending',
                    reactions: [],
                    comments: [],
                    reportsCount: 0,
                    createdAtMs: now,
                  };
                  setV3State((prev) => ({
                    ...prev,
                    confessions: [entry, ...prev.confessions],
                    lastConfessionAtMs: now,
                  }));
                  showToast('Submitted to moderation queue.');
                }}
                onReactConfession={(id, emoji) => {
                  setV3State((prev) => ({
                    ...prev,
                    confessions: prev.confessions.map((c) => {
                      if (c.id !== id) return c;
                      const existing = c.reactions.find((x) => x.emoji === emoji);
                      if (!existing) {
                        return { ...c, reactions: [...c.reactions, { emoji, userIds: [me.uid] }] };
                      }
                      const nextIds = toggleIdInList(existing.userIds, me.uid);
                      return {
                        ...c,
                        reactions: nextIds.length
                          ? c.reactions.map((x) => (x.emoji === emoji ? { ...x, userIds: nextIds } : x))
                          : c.reactions.filter((x) => x.emoji !== emoji),
                      };
                    }),
                  }));
                }}
                onCommentConfession={(id, text) => {
                  setV3State((prev) => ({
                    ...prev,
                    confessions: prev.confessions.map((c) =>
                      c.id === id
                        ? {
                            ...c,
                            comments: [...c.comments, { id: makeSafeId('cc'), text, createdAtMs: Date.now() }],
                          }
                        : c,
                    ),
                  }));
                }}
                onModerateConfession={(id, status) => {
                  setV3State((prev) => ({
                    ...prev,
                    confessions: prev.confessions.map((c) =>
                      c.id === id ? { ...c, status } : c,
                    ),
                  }));
                  showToast(status === 'approved' ? 'Confession approved.' : 'Confession removed.');
                }}
                onReportConfession={(id) => {
                  setV3State((prev) => ({
                    ...prev,
                    confessions: prev.confessions.map((c) =>
                      c.id === id ? { ...c, reportsCount: c.reportsCount + 1 } : c,
                    ),
                  }));
                  handleSubmitReport('post', id, 'Reported anonymous confession');
                }}
                onCreateBattle={(payload: {
                  title: string;
                  prompt: string;
                  format: HubBattleFormat;
                  options: string[];
                  resultsVisible: 'always' | 'after_vote' | 'when_closed';
                  durationHours: number;
                }) => {
                  const now = Date.now();
                  const newBattle: HubBattle = {
                    id: makeSafeId('btl'),
                    title: payload.title,
                    prompt: payload.prompt,
                    format: payload.format,
                    creatorId: me.uid,
                    creatorName: me.displayName,
                    options: payload.options.map((label, idx) => ({
                      id: `opt_${now}_${idx}`,
                      label,
                      submittedBy: me.displayName,
                      voterIds: [],
                    })),
                    resultsVisible: payload.resultsVisible,
                    status: 'open',
                    closesAtMs: now + payload.durationHours * 3_600_000,
                    createdAtMs: now,
                  };
                  setV3State((prev) => ({ ...prev, battles: [newBattle, ...prev.battles] }));
                  showToast('Battle launched.');
                }}
                onVoteBattle={(battleId, optionId) => {
                  const targetBattle = v3State.battles.find((b) => b.id === battleId);
                  if (!targetBattle) return;
                  const res = castBattleVote(targetBattle, optionId, me.uid);
                  if (res.error) showToast(res.error);
                  setV3State((prev) => ({
                    ...prev,
                    battles: prev.battles.map((b) => (b.id === battleId ? res.battle : b)),
                  }));
                }}
                onCloseBattle={(battleId) => {
                  setV3State((prev) => ({
                    ...prev,
                    battles: prev.battles.map((b) =>
                      b.id === battleId && b.creatorId === me.uid
                        ? { ...b, status: 'closed' }
                        : b,
                    ),
                  }));
                  showToast('Battle closed.');
                }}
                onReportBattle={(battle) =>
                  handleSubmitReport('post', battle.id, `Reported battle: ${battle.title}`)
                }
                onCreateAlbum={(title, description, isPrivate) => {
                  const newAlbum: SharedAlbum = {
                    id: makeSafeId('alb'),
                    title,
                    description,
                    ownerId: me.uid,
                    contributorIds: [me.uid],
                    isPrivate,
                    items: [],
                    createdAtMs: Date.now(),
                  };
                  setV3State((prev) => ({ ...prev, albums: [newAlbum, ...prev.albums] }));
                  showToast('Shared album created.');
                }}
                onAddAlbumItem={(albumId, caption, tone) => {
                  setV3State((prev) => ({
                    ...prev,
                    albums: prev.albums.map((a) =>
                      a.id === albumId && a.contributorIds.includes(me.uid)
                        ? {
                            ...a,
                            items: [
                              ...a.items,
                              {
                                id: makeSafeId('aiti'),
                                contributorId: me.uid,
                                contributorName: me.displayName,
                                caption,
                                tone,
                                reactions: [],
                                createdAtMs: Date.now(),
                              },
                            ],
                          }
                        : a,
                    ),
                  }));
                }}
                onDeleteAlbumItem={(albumId, itemId) => {
                  setV3State((prev) => ({
                    ...prev,
                    albums: prev.albums.map((a) =>
                      a.id === albumId
                        ? {
                            ...a,
                            items: a.items.filter(
                              (i) => !(i.id === itemId && (a.ownerId === me.uid || i.contributorId === me.uid)),
                            ),
                          }
                        : a,
                    ),
                  }));
                }}
                onDeleteAlbum={(albumId) => {
                  setV3State((prev) => ({
                    ...prev,
                    albums: prev.albums.filter((a) => !(a.id === albumId && a.ownerId === me.uid)),
                  }));
                  showToast('Album deleted.');
                }}
                onSubmitLegacy={(payload) => {
                  const entry: LegacyEntry = {
                    id: makeSafeId('leg'),
                    ...payload,
                    authorId: me.uid,
                    authorName: me.displayName,
                    authorUsername: me.username,
                    status: 'pending',
                    reportsCount: 0,
                    createdAtMs: Date.now(),
                  };
                  setV4State((prev) => ({ ...prev, legacyEntries: [entry, ...prev.legacyEntries] }));
                  showToast('Legacy entry submitted for review.');
                }}
                onModerateLegacy={(id, status) => {
                  const target = v4State.legacyEntries.find((e) => e.id === id);
                  if (!target) return;
                  if (target.authorId === me.uid) {
                    showToast('Another reviewer must approve or remove your own submission.');
                    return;
                  }
                  setV4State((prev) => ({
                    ...prev,
                    legacyEntries: prev.legacyEntries.map((e) => (e.id === id ? { ...e, status } : e)),
                  }));
                  showToast(status === 'approved' ? 'Published to Legacy timeline & yearbook.' : 'Submission removed.');
                }}
                onDeleteLegacy={(id) => {
                  setV4State((prev) => ({
                    ...prev,
                    legacyEntries: prev.legacyEntries.filter((e) => !(e.id === id && e.authorId === me.uid)),
                  }));
                  showToast('Legacy entry deleted.');
                }}
                onReportLegacy={(entry) =>
                  handleSubmitReport('post', entry.id, `Reported Legacy entry: ${entry.title}`)
                }
                onHidePulseTopic={(topic) => {
                  const clean = topic.toLowerCase();
                  setV4State((prev) => ({
                    ...prev,
                    hiddenPulseTopics: prev.hiddenPulseTopics.includes(clean)
                      ? prev.hiddenPulseTopics
                      : [...prev.hiddenPulseTopics, clean],
                  }));
                  showToast(`Hid #${clean} from Pulse.`);
                }}
                onResetPulseTopics={() => {
                  setV4State((prev) => ({ ...prev, hiddenPulseTopics: [] }));
                  showToast('Hidden topics restored.');
                }}
                onCreateCircle={(name, purpose, invitedIds) => {
                  const members = Array.from(new Set([me.uid, ...invitedIds]));
                  setV4State((prev) => ({
                    ...prev,
                    circles: [
                      {
                        id: makeSafeId('circ'),
                        name,
                        purpose,
                        ownerId: me.uid,
                        memberIds: members,
                        mutedByIds: [],
                        polls: [],
                        messages: [],
                        createdAtMs: Date.now(),
                      },
                      ...prev.circles,
                    ],
                  }));
                  showToast('Private Circle created.');
                }}
                onDeleteCircle={(circleId) => {
                  setV4State((prev) => ({
                    ...prev,
                    circles: prev.circles.filter((c) => !(c.id === circleId && c.ownerId === me.uid)),
                  }));
                  showToast('Circle deleted.');
                }}
                onLeaveCircle={(circleId) => {
                  setV4State((prev) => ({
                    ...prev,
                    circles: prev.circles.map((c) =>
                      c.id === circleId
                        ? { ...c, memberIds: c.memberIds.filter((id) => id !== me.uid) }
                        : c,
                    ),
                  }));
                  showToast('Left Circle.');
                }}
                onToggleCircleMute={(circleId) => {
                  setV4State((prev) => ({
                    ...prev,
                    circles: prev.circles.map((c) =>
                      c.id === circleId ? { ...c, mutedByIds: toggleIdInList(c.mutedByIds, me.uid) } : c,
                    ),
                  }));
                }}
                onSendCircleMessage={(circleId, text) => {
                  setV4State((prev) => ({
                    ...prev,
                    circles: prev.circles.map((c) =>
                      c.id === circleId && c.memberIds.includes(me.uid)
                        ? {
                            ...c,
                            messages: [
                              ...c.messages,
                              { id: makeSafeId('cmsg'), senderId: me.uid, senderName: me.displayName, text, createdAtMs: Date.now() },
                            ],
                          }
                        : c,
                    ),
                  }));
                }}
                onTogglePinCircleMessage={(circleId, messageId) => {
                  setV4State((prev) => ({
                    ...prev,
                    circles: prev.circles.map((c) =>
                      c.id === circleId && c.memberIds.includes(me.uid)
                        ? {
                            ...c,
                            messages: c.messages.map((m) =>
                              m.id === messageId && (c.ownerId === me.uid || m.senderId === me.uid)
                                ? { ...m, pinned: !m.pinned }
                                : m,
                            ),
                          }
                        : c,
                    ),
                  }));
                }}
                onCreateCirclePoll={(circleId, question, options) => {
                  const now = Date.now();
                  setV4State((prev) => ({
                    ...prev,
                    circles: prev.circles.map((c) =>
                      c.id === circleId && c.memberIds.includes(me.uid)
                        ? {
                            ...c,
                            polls: [
                              {
                                id: makeSafeId('cpoll'),
                                question,
                                options: options.map((label, idx) => ({ id: `co_${now}_${idx}`, label, voterIds: [] })),
                                createdAtMs: now,
                              },
                              ...c.polls,
                            ],
                          }
                        : c,
                    ),
                  }));
                }}
                onVoteCirclePoll={(circleId, pollId, optionId) => {
                  setV4State((prev) => ({
                    ...prev,
                    circles: prev.circles.map((c) =>
                      c.id === circleId && c.memberIds.includes(me.uid)
                        ? {
                            ...c,
                            polls: c.polls.map((p) =>
                              p.id === pollId ? toggleCirclePollVote(p, optionId, me.uid) : p,
                            ),
                          }
                        : c,
                    ),
                  }));
                }}
                onRespondDailyDrop={(promptId, promptText, text) => {
                  setV4State((prev) => ({
                    ...prev,
                    dailyDropResponses: [
                      {
                        id: makeSafeId('ddr'),
                        promptId,
                        promptText,
                        authorId: me.uid,
                        authorName: me.displayName,
                        text,
                        saved: false,
                        createdAtMs: Date.now(),
                      },
                      ...prev.dailyDropResponses,
                    ],
                  }));
                  showToast('Daily Drop response saved.');
                }}
                onSkipDailyDrop={(promptId) => {
                  setV4State((prev) => ({
                    ...prev,
                    skippedDropIds: prev.skippedDropIds.includes(promptId)
                      ? prev.skippedDropIds
                      : [...prev.skippedDropIds, promptId],
                  }));
                  showToast('Skipped today’s drop.');
                }}
                onToggleSaveDailyDrop={(responseId) => {
                  setV4State((prev) => ({
                    ...prev,
                    dailyDropResponses: prev.dailyDropResponses.map((r) =>
                      r.id === responseId ? { ...r, saved: !r.saved } : r,
                    ),
                  }));
                }}
                onDeleteDailyDrop={(responseId) => {
                  setV4State((prev) => ({
                    ...prev,
                    dailyDropResponses: prev.dailyDropResponses.filter((r) => r.id !== responseId),
                  }));
                }}
                onSubmitSpotlight={(title, description, category) => {
                  const entry: SpotlightEntry = {
                    id: makeSafeId('spot'),
                    title,
                    description,
                    category,
                    authorId: me.uid,
                    authorName: me.displayName,
                    authorUsername: me.username,
                    status: 'pending',
                    appreciatedByIds: [],
                    reportsCount: 0,
                    createdAtMs: Date.now(),
                  };
                  setV4State((prev) => ({ ...prev, spotlightEntries: [entry, ...prev.spotlightEntries] }));
                  showToast('Submitted to Spotlight review.');
                }}
                onModerateSpotlight={(id, status) => {
                  const target = v4State.spotlightEntries.find((s) => s.id === id);
                  if (!target) return;
                  if (target.authorId === me.uid) {
                    showToast('Another reviewer must moderate your own Spotlight submission.');
                    return;
                  }
                  setV4State((prev) => ({
                    ...prev,
                    spotlightEntries: prev.spotlightEntries.map((s) => (s.id === id ? { ...s, status } : s)),
                  }));
                  showToast(status === 'approved' ? 'Published to Spotlight.' : 'Submission removed.');
                }}
                onToggleAppreciateSpotlight={(id) => {
                  setV4State((prev) => ({
                    ...prev,
                    spotlightEntries: prev.spotlightEntries.map((s) =>
                      s.id === id ? { ...s, appreciatedByIds: toggleIdInList(s.appreciatedByIds, me.uid) } : s,
                    ),
                  }));
                }}
                onDeleteSpotlight={(id) => {
                  setV4State((prev) => ({
                    ...prev,
                    spotlightEntries: prev.spotlightEntries.filter((s) => !(s.id === id && s.authorId === me.uid)),
                  }));
                }}
                onReportSpotlight={(entry) =>
                  handleSubmitReport('post', entry.id, `Reported Spotlight: ${entry.title}`)
                }
                onCreateTimeCapsule={(cap) => {
                  setV4State((prev) => ({
                    ...prev,
                    timeCapsules: [
                      {
                        id: makeSafeId('cap'),
                        ...cap,
                        ownerId: me.uid,
                        ownerName: me.displayName,
                        createdAtMs: Date.now(),
                      },
                      ...prev.timeCapsules,
                    ],
                  }));
                  showToast(`Time Capsule sealed until ${cap.unlockDateISO}.`);
                }}
                onDeleteTimeCapsule={(id) => {
                  setV4State((prev) => ({
                    ...prev,
                    timeCapsules: prev.timeCapsules.filter((c) => !(c.id === id && c.ownerId === me.uid)),
                  }));
                  showToast('Time Capsule deleted.');
                }}
                onToggleMatchOptIn={(next) => {
                  setV4State((prev) => ({ ...prev, matchOptIn: next }));
                }}
                onToggleInterest={(key) => {
                  setV4State((prev) => ({
                    ...prev,
                    selectedInterests: prev.selectedInterests.includes(key)
                      ? prev.selectedInterests.filter((k) => k !== key)
                      : [...prev.selectedInterests, key],
                  }));
                }}
              />
            </div>
          ) : activeOverlay === 'notifications' ? (
            <div className="max-w-2xl mx-auto">
              <NotificationsView
                notifications={notifications}
                onBack={() => setActiveOverlay(null)}
                onMarkAllRead={() =>
                  setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                }
                onDeleteNotification={(id) =>
                  setNotifications((prev) => prev.filter((n) => n.id !== id))
                }
                onSelectNotification={(item) => {
                  setNotifications((prev) =>
                    prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
                  );
                  if (item.type === 'request' || item.type === 'message') {
                    const conv =
                      (item.targetId && conversations.find((c) => c.id === item.targetId)) ||
                      conversations.find((c) => c.peerUsername === item.actorUsername) ||
                      null;
                    setSelectedConversationId(conv ? conv.id : null);
                    setActiveOverlay('messages');
                  } else if (
                    (item.type === 'like' || item.type === 'comment' || item.type === 'repost') &&
                    item.targetId
                  ) {
                    const matchedPost = allPosts.find((p) => p.id === item.targetId);
                    if (matchedPost) {
                      setActiveOverlay(null);
                      setInspectedPost(matchedPost);
                      return;
                    }
                    const matchedReel = reels.find((r) => r.id === item.targetId);
                    if (matchedReel) {
                      setFocusedReelId(matchedReel.id);
                      setActiveOverlay(null);
                      setActiveTab('reels');
                      return;
                    }
                    if (item.targetTab) handleSelectTab(item.targetTab);
                  } else if (item.targetTab === 'hubs' && item.targetId) {
                    handleOpenHub(item.targetId);
                  } else if (item.targetTab) {
                    handleSelectTab(item.targetTab);
                  }
                }}
              />
            </div>
          ) : activeOverlay === 'messages' ? (
            <div className="max-w-5xl mx-auto">
              <MessagesView
                me={me}
                myNote={myActiveNote}
                notes={activeNotes}
                conversations={conversations.filter((c) => !blockedIds.includes(c.peerId) && c.status !== 'declined')}
                blockedUsers={blockedUsers}
                messagePermission={settings.messagePermission}
                showActivityStatus={settings.activityStatus ?? true}
                globalReadReceipts={settings.readReceipts ?? true}
                initialConversationId={selectedConversationId}
                onBack={() => setActiveOverlay(null)}
                onSendMessage={handleSendMessage}
                onSendVoice={handleSendVoice}
                onEditMessage={handleEditMessage}
                onForwardMessage={handleForwardMessage}
                onTogglePinMessage={handleTogglePinMessage}
                onToggleSaveMessage={handleToggleSaveMessage}
                onToggleReaction={handleToggleMessageReaction}
                onDeleteMessage={handleDeleteMessage}
                onRespondRequest={handleRespondRequest}
                onUpdateConversationMeta={handleUpdateConversationMeta}
                onUpdateChatSettings={handleUpdateChatSettings}
                onResetChatSettings={handleResetChatSettings}
                onUpdateMessagePermission={(perm: MessagePermission) =>
                  setSettings((prev) => ({ ...prev, messagePermission: perm }))
                }
                onReportConversation={(convId, peerName) =>
                  handleSubmitReport('message', convId, `Reported conversation with ${peerName}`)
                }
                onBlockUser={handleToggleBlock}
                onUnblockUser={handleToggleBlock}
                onOpenProfile={handleOpenAuthor}
                onOpenNoteComposer={() => setNoteComposerOpen(true)}
                onViewNote={(note) => setViewedNote(note)}
                onNotify={showToast}
              />
            </div>
          ) : activeOverlay === 'settings' ? (
            <div className="max-w-2xl mx-auto">
              <SettingsView
                me={me}
                settings={settings}
                appearance={appearance}
                blockedUsers={blockedUsers}
                candidateFriends={users.filter((u) => u.uid !== me.uid)}
                closeFriendIds={closeFriendIds}
                reports={reports}
                authEmail={firebaseUser?.email || null}
                authLoading={authLoading}
                onBack={() => setActiveOverlay(null)}
                onUpdateSettings={(patch) => {
                  const next = { ...settings, ...patch };
                  setSettings(next);
                  if (firebaseUser) {
                    void persistPrivateSettings(firebaseUser.uid, firebaseUser.email || '', next).catch(
                      () => {
                        showToast('Settings saved locally — cloud sync unavailable.');
                      },
                    );
                  }
                }}
                onSetTheme={setTheme}
                onSetGlassIntensity={setGlassIntensity}
                onUpdateAppearance={updateAppearance}
                onResetAppearance={resetAppearance}
                onTogglePrivateAccount={() =>
                  setUsers((prev) =>
                    prev.map((u) => (u.uid === me.uid ? { ...u, isPrivate: !u.isPrivate } : u)),
                  )
                }
                onToggleCloseFriend={handleToggleCloseFriend}
                onOpenSaved={() => setSavedModalOpen(true)}
                onClearLocalCache={handleClearLocalCache}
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
                  posts={visiblePosts}
                  reposts={reposts}
                  savedPostIds={savedPostIds}
                  followingIds={followingIds}
                  collections={collections}
                  feedEntries={homeFeedEntries}
                  onOpenStory={(idx) => setStoryViewerIndex(idx)}
                  onOpenCreate={(mode) => {
                    if (mode === 'note') {
                      setNoteComposerOpen(true);
                    } else {
                      setCreateMode(mode);
                    }
                  }}
                  onToggleLike={handleTogglePostLike}
                  onAddComment={handleAddPostComment}
                  onToggleCommentLike={handleToggleCommentLike}
                  onEditComment={handleEditComment}
                  onDeleteComment={handleDeleteComment}
                  onToggleSave={handleToggleSavePost}
                  onAddToCollection={handleTogglePostInCollection}
                  onToggleFollow={handleToggleFollow}
                  onHidePost={handleHidePost}
                  onDeletePost={handleDeletePost}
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
                <div className="glass-panel rounded-[20px] p-5 space-y-4 overflow-hidden">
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
                      className="w-full glass-control py-2.5 text-xs font-semibold text-[#F2F0F5] hover:border-[var(--hub-accent)]/45 disabled:opacity-50"
                    >
                      {authLoading ? 'Connecting...' : 'Sign in with Google'}
                    </button>
                  ) : (
                    <p className="text-xs text-[var(--hub-accent)] font-medium">
                      Connected to Cloud Firestore
                    </p>
                  )}
                </div>

                <div className="hub-solid-card rounded-[20px] p-5 space-y-3 overflow-hidden">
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
                <div className="glass-panel rounded-[20px] p-4 space-y-3 overflow-hidden">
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
              savedPostIds={new Set(savedPostIds)}
              followingIds={followingIdSet}
              collections={collections}
              selectedHubId={selectedHubId}
              onSelectHub={setSelectedHubId}
              onVerifyHub={handleVerifyHub}
              onLeaveHub={handleLeaveHub}
              onCreateHubPost={handleCreateHubPost}
              onToggleLike={handleTogglePostLike}
              onAddComment={handleAddPostComment}
              onToggleCommentLike={handleToggleCommentLike}
              onEditComment={handleEditComment}
              onDeleteComment={handleDeleteComment}
              onToggleSave={handleToggleSavePost}
              onAddToCollection={handleTogglePostInCollection}
              onToggleFollow={handleToggleFollow}
              onHidePost={handleHidePost}
              onDeletePost={handleDeletePost}
              onOpenRepost={(post) => setRepostModalPost(post)}
              onShare={(post) => void handleShare(`${post.hubName || 'Hub'} post`)}
              onOpenAuthor={handleOpenAuthor}
              onReportPost={(post) =>
                handleSubmitReport('hub_post', post.id, `Reported Hub post by @${post.authorUsername}`)
              }
              onReportRepost={(repostId) =>
                handleSubmitReport('repost', repostId, 'Reported repost in College Hub')
              }
            />
          ) : activeTab === 'reels' ? (
            <ReelsView
              reels={reels.filter((r) => !blockedIds.includes(r.authorId))}
              currentUserId={me.uid}
              followingIds={followingIds}
              savedReelIds={savedReelIds}
              initialReelId={focusedReelId}
              onToggleLike={handleToggleReelLike}
              onAddComment={handleAddReelComment}
              onToggleSave={handleToggleSaveReel}
              onToggleFollow={handleToggleFollow}
              onReportReel={(reel) =>
                handleSubmitReport('reel', reel.id, `Reported reel by @${reel.authorUsername}`)
              }
              onShare={(reel) => void handleShare(`@${reel.authorUsername}'s reel`)}
              onOpenAuthor={handleOpenAuthor}
              onOpenUpload={() => setCreateMode('reel')}
            />
          ) : activeTab === 'search' ? (
            <div className="max-w-2xl mx-auto">
              <SearchView
                users={users}
                posts={visiblePosts}
                reels={reels}
                colleges={hubs}
                blockedIds={blockedIds}
                onOpenUser={handleOpenAuthor}
                onOpenHub={handleOpenHub}
                onOpenPost={(post) => setInspectedPost(post)}
                onOpenReel={(reel) => {
                  setFocusedReelId(reel.id);
                  setActiveOverlay(null);
                  setActiveTab('reels');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenV3={(sec) => {
                  setV3InitialSection(sec);
                  setActiveOverlay('discover');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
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
                allUsers={users.filter((u) => !blockedIds.includes(u.uid))}
                followingIds={followingIds}
                highlights={viewedProfile.uid === me.uid ? highlights : []}
                mood={viewedProfile.uid === me.uid ? v3State.mood : null}
                onSaveMood={(nextMood) => {
                  setV3State((prev) => ({ ...prev, mood: nextMood }));
                  showToast('Profile mood updated.');
                }}
                onClearMood={() => {
                  setV3State((prev) => ({ ...prev, mood: null }));
                  showToast('Profile mood removed.');
                }}
                onOpenHighlights={(highlightId) => {
                  setInitialHighlightId(highlightId ?? null);
                  setHighlightsModalOpen(true);
                }}
                onOpenSaved={() => setSavedModalOpen(true)}
                onRemoveFollower={handleRemoveFollower}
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
          currentUserId={me.uid}
          users={users}
          highlights={highlights}
          onClose={() => setStoryViewerIndex(null)}
          onMarkViewed={(storyId) =>
            setStories((prev) => {
              const target = prev.find((s) => s.id === storyId);
              if (!target) return prev;
              const viewers = target.viewers ?? [];
              const alreadyListed = viewers.includes(me.uid);
              if (target.viewed && alreadyListed) return prev;
              return prev.map((s) =>
                s.id === storyId
                  ? { ...s, viewed: true, viewers: alreadyListed ? viewers : [...viewers, me.uid] }
                  : s,
              );
            })
          }
          onReact={handleStoryReaction}
          onReply={handleStoryReply}
          onToggleArchive={handleToggleArchiveStory}
          onAddToHighlight={handleToggleStoryInHighlight}
          onCreateHighlightWithStory={(title, storyId) =>
            handleCreateHighlight(title, 'from-cyan-500/45 to-violet-600/45', [storyId])
          }
          onDelete={(storyId) => {
            setStories((prev) => prev.filter((s) => s.id !== storyId));
            showToast('Story deleted.');
          }}
        />
      )}

      {/* Story Highlights & Archive Modal */}
      {highlightsModalOpen && (
        <StoryHighlightsModal
          meId={me.uid}
          myStories={stories.filter((s) => s.authorId === me.uid)}
          highlights={highlights}
          initialHighlightId={initialHighlightId ?? undefined}
          onClose={() => {
            setHighlightsModalOpen(false);
            setInitialHighlightId(null);
          }}
          onCreateHighlight={handleCreateHighlight}
          onRenameHighlight={handleRenameHighlight}
          onUpdateHighlightCover={handleUpdateHighlightCover}
          onToggleStoryInHighlight={handleToggleStoryInHighlight}
          onDeleteHighlight={handleDeleteHighlight}
          onToggleArchiveStory={handleToggleArchiveStory}
          onDeleteStory={(storyId) => {
            setStories((prev) => prev.filter((s) => s.id !== storyId));
            showToast('Story deleted.');
          }}
          onPlayStory={(storyId) => {
            const idx = activeStories.findIndex((s) => s.id === storyId);
            if (idx >= 0) {
              setHighlightsModalOpen(false);
              setStoryViewerIndex(idx);
            } else {
              showToast('Restore this archived story to replay it in the viewer.');
            }
          }}
        />
      )}

      {/* Saved Posts & Collections Modal */}
      {savedModalOpen && (
        <SavedCollectionsModal
          collections={collections}
          savedPostIds={savedPostIds}
          savedReelIds={savedReelIds}
          posts={allPosts}
          reels={reels}
          onClose={() => setSavedModalOpen(false)}
          onCreateCollection={handleCreateCollection}
          onRenameCollection={handleRenameCollection}
          onDeleteCollection={handleDeleteCollection}
          onSelectPost={(post) => setInspectedPost(post)}
          onSelectReel={(reel) => {
            setFocusedReelId(reel.id);
            setActiveOverlay(null);
            setActiveTab('reels');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onUnsavePost={handleToggleSavePost}
          onUnsaveReel={handleToggleSaveReel}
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
          onPublishNote={(text) => void handlePublishNote({ text, audience: 'mutual_followers' })}
        />
      )}

      {/* Instagram-style Note Composer Modal (with Music & Audience) */}
      {noteComposerOpen && (
        <NoteComposerModal
          me={me}
          existingNote={myActiveNote}
          candidateFriends={users.filter((u) => u.uid !== me.uid)}
          closeFriendIds={closeFriendIds}
          onToggleCloseFriend={handleToggleCloseFriend}
          onClose={() => setNoteComposerOpen(false)}
          onPublish={(payload) => void handlePublishNote(payload)}
          onDelete={(noteId) => void handleDeleteNote(noteId)}
        />
      )}

      {/* Note Viewer Modal (with Music Preview, DM Reply, Edit & Delete) */}
      {viewedNote && (
        <NoteViewerModal
          note={viewedNote}
          isMine={viewedNote.authorId === me.uid}
          onClose={() => setViewedNote(null)}
          onReply={handleReplyToNote}
          onEdit={() => {
            setViewedNote(null);
            setNoteComposerOpen(true);
          }}
          onDelete={(noteId) => void handleDeleteNote(noteId)}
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
              currentUserId={me.uid}
              repostsCount={countPostReposts(inspectedPost.id, reposts)}
              repostedByMe={hasUserReposted(me.uid, inspectedPost.id, reposts)}
              isSaved={savedPostIds.includes(inspectedPost.id)}
              isFollowingAuthor={followingIds.includes(inspectedPost.authorId)}
              collections={collections}
              onToggleLike={handleTogglePostLike}
              onAddComment={handleAddPostComment}
              onToggleCommentLike={handleToggleCommentLike}
              onEditComment={handleEditComment}
              onDeleteComment={handleDeleteComment}
              onToggleSave={handleToggleSavePost}
              onAddToCollection={handleTogglePostInCollection}
              onToggleFollow={handleToggleFollow}
              onHidePost={handleHidePost}
              onDeletePost={handleDeletePost}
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
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[70] glass-panel-strong hub-toast-in rounded-[4px_14px_4px_14px] border-t border-t-[var(--hub-accent)]/60 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#F2F4F8] shadow-2xl max-w-[90vw] text-center flex items-center gap-2"
        >
          <span className="h-1.5 w-1.5 rounded-[2px] rotate-45 bg-[var(--hub-accent-3)] shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
