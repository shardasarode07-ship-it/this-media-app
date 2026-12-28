import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  Calendar,
  Clock,
  Compass,
  History,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import type { CollegeHub, PostItem, ReelItem, StoryItem, UserProfile } from '../../types/hub';
import type {
  HubBattle,
  HubBattleFormat,
  HubConfession,
  HubEvent,
  HubRoom,
  HubRoomCategory,
  SharedAlbum,
} from '../../types/v3';
import type {
  DiscoverSectionId,
  HubV4State,
  InterestKey,
  LegacyChapterCategory,
  SpotlightCategory,
  SpotlightEntry,
  TimeCapsuleVisibility,
  LegacyEntry,
} from '../../types/v4';
import { EventsPanel } from './EventsPanel';
import { RoomsPanel } from './RoomsPanel';
import { ConfessionsPanel } from './ConfessionsPanel';
import { BattlesPanel } from './BattlesPanel';
import { InsightsPanel, MemoriesPanel, SharedAlbumsPanel } from './MemoriesAlbumsInsights';
import { LegacyPanel } from '../v4/LegacyPanel';
import { PulsePanel } from '../v4/PulsePanel';
import { CirclePanel } from '../v4/CirclePanel';
import {
  DailyDropPanel,
  MatchByInterestPanel,
  SpotlightPanel,
  TimeCapsulePanel,
} from '../v4/GenZExperiencePanels';

const SECTIONS: {
  id: DiscoverSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'pulse', label: 'Pulse', icon: Zap },
  { id: 'legacy', label: 'Legacy', icon: History },
  { id: 'circle', label: 'Circle', icon: Users },
  { id: 'daily_drop', label: 'Daily Drop', icon: Sparkles },
  { id: 'spotlight', label: 'Spotlight', icon: Star },
  { id: 'time_capsule', label: 'Capsule', icon: Clock },
  { id: 'match', label: 'Match', icon: Users },
  { id: 'radar', label: 'Radar', icon: Compass },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'rooms', label: 'Rooms', icon: MessageSquare },
  { id: 'confessions', label: 'Confessions', icon: Shield },
  { id: 'battles', label: 'Battles', icon: Trophy },
  { id: 'memories', label: 'Memories', icon: Clock },
  { id: 'albums', label: 'Albums', icon: ImageIcon },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
];

interface V3EcosystemViewProps {
  initialSection?: DiscoverSectionId;
  currentUser: UserProfile;
  users: UserProfile[];
  followingIds: string[];
  blockedIds: string[];
  hubs: CollegeHub[];
  posts: PostItem[];
  reels: ReelItem[];
  stories: StoryItem[];
  savedPostCount: number;
  events: HubEvent[];
  rooms: HubRoom[];
  confessions: HubConfession[];
  battles: HubBattle[];
  albums: SharedAlbum[];
  v4State: HubV4State;
  lastConfessionAtMs: number | null;
  radarLocationEnabled: boolean;
  onToggleRadarLocation: (enabled: boolean) => void;
  onBack: () => void;
  onOpenUser: (userId: string) => void;
  onOpenHub: (hubId: string) => void;
  onOpenPost: (post: PostItem) => void;
  onCreateEvent: (event: Omit<HubEvent, 'id' | 'organizerId' | 'organizerName' | 'status' | 'goingIds' | 'interestedIds' | 'savedIds' | 'createdAtMs'>) => void;
  onToggleEventRsvp: (eventId: string, target: 'going' | 'interested') => void;
  onToggleEventSave: (eventId: string) => void;
  onCancelEvent: (eventId: string) => void;
  onDeleteEvent: (eventId: string) => void;
  onReportEvent: (event: HubEvent) => void;
  onCreateRoom: (room: {
    name: string;
    description: string;
    rules: string;
    category: HubRoomCategory;
    isPrivate: boolean;
    maxMembers?: number;
  }) => void;
  onToggleRoomJoin: (roomId: string) => void;
  onToggleRoomMute: (roomId: string) => void;
  onArchiveRoom: (roomId: string) => void;
  onSendRoomMessage: (roomId: string, text: string, replyToId?: string) => void;
  onReactRoomMessage: (roomId: string, messageId: string, emoji: string) => void;
  onTogglePinRoomMessage: (roomId: string, messageId: string) => void;
  onSubmitConfession: (hubId: string, hubName: string, text: string) => void;
  onReactConfession: (id: string, emoji: string) => void;
  onCommentConfession: (id: string, text: string) => void;
  onModerateConfession: (id: string, status: 'approved' | 'removed') => void;
  onReportConfession: (id: string) => void;
  onCreateBattle: (battle: {
    title: string;
    prompt: string;
    format: HubBattleFormat;
    options: string[];
    resultsVisible: 'always' | 'after_vote' | 'when_closed';
    durationHours: number;
  }) => void;
  onVoteBattle: (battleId: string, optionId: string) => void;
  onCloseBattle: (battleId: string) => void;
  onReportBattle: (battle: HubBattle) => void;
  onCreateAlbum: (title: string, description: string, isPrivate: boolean) => void;
  onAddAlbumItem: (albumId: string, caption: string, tone: string) => void;
  onDeleteAlbumItem: (albumId: string, itemId: string) => void;
  onDeleteAlbum: (albumId: string) => void;
  // HUB V4 handlers
  onSubmitLegacy: (entry: {
    hubId: string;
    hubName: string;
    year: string;
    chapter: LegacyChapterCategory;
    title: string;
    story: string;
    creditPublicly: boolean;
    consentConfirmed: boolean;
    isGraduationNote: boolean;
  }) => void;
  onModerateLegacy: (id: string, status: 'approved' | 'removed') => void;
  onDeleteLegacy: (id: string) => void;
  onReportLegacy: (entry: LegacyEntry) => void;
  onHidePulseTopic: (topic: string) => void;
  onResetPulseTopics: () => void;
  onCreateCircle: (name: string, purpose: string, invitedIds: string[]) => void;
  onDeleteCircle: (circleId: string) => void;
  onLeaveCircle: (circleId: string) => void;
  onToggleCircleMute: (circleId: string) => void;
  onSendCircleMessage: (circleId: string, text: string) => void;
  onTogglePinCircleMessage: (circleId: string, messageId: string) => void;
  onCreateCirclePoll: (circleId: string, question: string, options: string[]) => void;
  onVoteCirclePoll: (circleId: string, pollId: string, optionId: string) => void;
  onRespondDailyDrop: (promptId: string, promptText: string, text: string) => void;
  onSkipDailyDrop: (promptId: string) => void;
  onToggleSaveDailyDrop: (responseId: string) => void;
  onDeleteDailyDrop: (responseId: string) => void;
  onSubmitSpotlight: (title: string, description: string, category: SpotlightCategory) => void;
  onModerateSpotlight: (id: string, status: 'approved' | 'removed') => void;
  onToggleAppreciateSpotlight: (id: string) => void;
  onDeleteSpotlight: (id: string) => void;
  onReportSpotlight: (entry: SpotlightEntry) => void;
  onCreateTimeCapsule: (cap: {
    title: string;
    message: string;
    recipientsLabel: string;
    visibility: TimeCapsuleVisibility;
    unlockDateISO: string;
    consentConfirmed: boolean;
  }) => void;
  onDeleteTimeCapsule: (id: string) => void;
  onToggleMatchOptIn: (next: boolean) => void;
  onToggleInterest: (key: InterestKey) => void;
}

export const V3EcosystemView: React.FC<V3EcosystemViewProps> = ({
  initialSection = 'pulse',
  currentUser,
  users,
  followingIds,
  blockedIds,
  hubs,
  posts,
  reels,
  stories,
  savedPostCount,
  events,
  rooms,
  confessions,
  battles,
  albums,
  v4State,
  lastConfessionAtMs,
  radarLocationEnabled,
  onToggleRadarLocation,
  onBack,
  onOpenUser,
  onOpenHub,
  onOpenPost,
  onCreateEvent,
  onToggleEventRsvp,
  onToggleEventSave,
  onCancelEvent,
  onDeleteEvent,
  onReportEvent,
  onCreateRoom,
  onToggleRoomJoin,
  onToggleRoomMute,
  onArchiveRoom,
  onSendRoomMessage,
  onReactRoomMessage,
  onTogglePinRoomMessage,
  onSubmitConfession,
  onReactConfession,
  onCommentConfession,
  onModerateConfession,
  onReportConfession,
  onCreateBattle,
  onVoteBattle,
  onCloseBattle,
  onReportBattle,
  onCreateAlbum,
  onAddAlbumItem,
  onDeleteAlbumItem,
  onDeleteAlbum,
  onSubmitLegacy,
  onModerateLegacy,
  onDeleteLegacy,
  onReportLegacy,
  onHidePulseTopic,
  onResetPulseTopics,
  onCreateCircle,
  onDeleteCircle,
  onLeaveCircle,
  onToggleCircleMute,
  onSendCircleMessage,
  onTogglePinCircleMessage,
  onCreateCirclePoll,
  onVoteCirclePoll,
  onRespondDailyDrop,
  onSkipDailyDrop,
  onToggleSaveDailyDrop,
  onDeleteDailyDrop,
  onSubmitSpotlight,
  onModerateSpotlight,
  onToggleAppreciateSpotlight,
  onDeleteSpotlight,
  onReportSpotlight,
  onCreateTimeCapsule,
  onDeleteTimeCapsule,
  onToggleMatchOptIn,
  onToggleInterest,
}) => {
  const [section, setSection] = useState<DiscoverSectionId>(initialSection);
  const [radarHubFilter, setRadarHubFilter] = useState<string>('all');

  const radarPosts = useMemo(() => {
    return posts
      .filter((p) => (radarHubFilter === 'all' ? true : p.hubId === radarHubFilter))
      .sort((a, b) => b.likesCount + b.comments.length * 2 - (a.likesCount + a.comments.length * 2))
      .slice(0, 6);
  }, [posts, radarHubFilter]);

  const upcomingEvents = useMemo(
    () => events.filter((e) => e.status === 'active').slice(0, 3),
    [events],
  );

  return (
    <div className="space-y-5 pb-10 hub-view-enter">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back from Discover"
            className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-accent)]">
              More than social. A generation in motion.
            </p>
            <h1 className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.03em] text-white truncate">
              Discover
            </h1>
          </div>
        </div>
      </div>

      {/* Scrollable ecosystem segmented nav */}
      <div
        role="tablist"
        aria-label="HUB V4 ecosystem sections"
        className="flex items-center gap-1 p-1 hub-seg-track overflow-x-auto no-scrollbar max-w-full"
      >
        {SECTIONS.map(({ id, label, icon: Icon }) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSection(id)}
              className={`px-2.5 sm:px-3 py-1.5 text-[11.5px] sm:text-xs font-semibold inline-flex items-center gap-1.5 transition-[transform,filter] duration-100 whitespace-nowrap shrink-0 ${
                active ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Section */}
      {section === 'pulse' && (
        <PulsePanel
          currentUser={currentUser}
          posts={posts}
          reels={reels}
          hubs={hubs}
          events={events}
          followingIds={followingIds}
          hiddenTopics={v4State.hiddenPulseTopics}
          onHideTopic={onHidePulseTopic}
          onResetHiddenTopics={onResetPulseTopics}
          onOpenPost={onOpenPost}
          onOpenEvents={() => setSection('events')}
        />
      )}

      {section === 'legacy' && (
        <LegacyPanel
          entries={v4State.legacyEntries}
          hubs={hubs}
          currentUser={currentUser}
          onSubmitEntry={onSubmitLegacy}
          onModerateEntry={onModerateLegacy}
          onDeleteEntry={onDeleteLegacy}
          onReportEntry={onReportLegacy}
        />
      )}

      {section === 'circle' && (
        <CirclePanel
          circles={v4State.circles}
          currentUser={currentUser}
          candidateUsers={users.filter((u) => u.uid !== currentUser.uid && !blockedIds.includes(u.uid))}
          onCreateCircle={onCreateCircle}
          onDeleteCircle={onDeleteCircle}
          onLeaveCircle={onLeaveCircle}
          onToggleMute={onToggleCircleMute}
          onSendMessage={onSendCircleMessage}
          onTogglePinMessage={onTogglePinCircleMessage}
          onCreatePoll={onCreateCirclePoll}
          onVotePoll={onVoteCirclePoll}
        />
      )}

      {section === 'daily_drop' && (
        <DailyDropPanel
          responses={v4State.dailyDropResponses}
          skippedIds={v4State.skippedDropIds}
          currentUser={currentUser}
          onRespond={onRespondDailyDrop}
          onSkip={onSkipDailyDrop}
          onToggleSave={onToggleSaveDailyDrop}
          onDelete={onDeleteDailyDrop}
        />
      )}

      {section === 'spotlight' && (
        <SpotlightPanel
          entries={v4State.spotlightEntries}
          currentUser={currentUser}
          onSubmit={onSubmitSpotlight}
          onModerate={onModerateSpotlight}
          onToggleAppreciate={onToggleAppreciateSpotlight}
          onDelete={onDeleteSpotlight}
          onReport={onReportSpotlight}
        />
      )}

      {section === 'time_capsule' && (
        <TimeCapsulePanel
          capsules={v4State.timeCapsules}
          currentUser={currentUser}
          onCreate={onCreateTimeCapsule}
          onDelete={onDeleteTimeCapsule}
        />
      )}

      {section === 'match' && (
        <MatchByInterestPanel
          currentUser={currentUser}
          users={users}
          hubs={hubs}
          blockedIds={blockedIds}
          selectedInterests={v4State.selectedInterests}
          optIn={v4State.matchOptIn}
          onToggleOptIn={onToggleMatchOptIn}
          onToggleInterest={onToggleInterest}
          onOpenUser={onOpenUser}
          onOpenHub={onOpenHub}
        />
      )}

      {section === 'radar' && (
        <div className="space-y-4">
          <div className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <h2 className="font-[var(--font-display)] text-lg font-bold text-white flex items-center gap-2">
                <Compass className="h-4 w-4 text-[var(--hub-accent)]" />
                HUB Radar
              </h2>
              <p className="text-xs text-[var(--hub-muted)]">
                Community activity without mandatory GPS. Precise location is never exposed by default.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#D8D5E0] cursor-pointer shrink-0">
              <MapPin className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
              <span>Approximate location</span>
              <input
                type="checkbox"
                checked={radarLocationEnabled}
                onChange={(e) => onToggleRadarLocation(e.target.checked)}
                className="accent-[var(--hub-accent)]"
              />
            </label>
          </div>

          {/* College Hub filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setRadarHubFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-[transform,filter] duration-100 ${
                radarHubFilter === 'all' ? 'hub-primary-btn' : 'glass-control text-[#C5C1CE]'
              }`}
            >
              All communities
            </button>
            {hubs.map((hub) => (
              <button
                key={hub.id}
                type="button"
                onClick={() => setRadarHubFilter(hub.id)}
                className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-[transform,filter] duration-100 ${
                  radarHubFilter === hub.id ? 'hub-primary-btn' : 'glass-control text-[#C5C1CE]'
                }`}
              >
                {hub.shortName}
              </button>
            ))}
          </div>

          {/* Active communities strip */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--hub-accent)]">
              Participating hubs
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {hubs
                .filter((h) => (radarHubFilter === 'all' ? true : h.id === radarHubFilter))
                .map((hub) => (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => onOpenHub(hub.id)}
                    className="rounded-[18px] bg-[#0e1119]/95 border border-white/[0.08] hover:border-[var(--hub-accent)]/40 p-3.5 flex items-center justify-between gap-3 text-left transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-9 w-9 ice-orb-btn flex items-center justify-center text-[var(--hub-accent)] shrink-0">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{hub.name}</p>
                        <p className="text-[11px] text-[var(--hub-muted)] truncate">
                          {hub.city} · {hub.verifiedCountLabel}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[var(--hub-accent)] shrink-0">Open</span>
                  </button>
                ))}
            </div>
          </section>

          {/* Quick Jump to Upcoming Events & Live Rooms */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button type="button" onClick={() => setSection('events')} className="rounded-[16px] bg-[#0e1119]/95 border border-white/[0.08] hover:border-[var(--hub-accent)]/40 p-3.5 text-left transition">
              <div className="font-[var(--font-display)] text-xl font-bold text-white tabular-nums">{events.length}</div>
              <div className="text-[11px] text-[var(--hub-muted)]">Events</div>
            </button>
            <button type="button" onClick={() => setSection('rooms')} className="rounded-[16px] bg-[#0e1119]/95 border border-white/[0.08] hover:border-[var(--hub-accent)]/40 p-3.5 text-left transition">
              <div className="font-[var(--font-display)] text-xl font-bold text-white tabular-nums">{rooms.length}</div>
              <div className="text-[11px] text-[var(--hub-muted)]">Rooms</div>
            </button>
            <button type="button" onClick={() => setSection('battles')} className="rounded-[16px] bg-[#0e1119]/95 border border-white/[0.08] hover:border-[var(--hub-accent)]/40 p-3.5 text-left transition">
              <div className="font-[var(--font-display)] text-xl font-bold text-white tabular-nums">{battles.length}</div>
              <div className="text-[11px] text-[var(--hub-muted)]">Battles</div>
            </button>
            <button type="button" onClick={() => setSection('confessions')} className="rounded-[16px] bg-[#0e1119]/95 border border-white/[0.08] hover:border-[var(--hub-accent)]/40 p-3.5 text-left transition">
              <div className="font-[var(--font-display)] text-xl font-bold text-white tabular-nums">{confessions.filter((c) => c.status === 'approved').length}</div>
              <div className="text-[11px] text-[var(--hub-muted)]">Confessions</div>
            </button>
          </section>

          {upcomingEvents.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--hub-accent)]">Upcoming events</h3>
                <button type="button" onClick={() => setSection('events')} className="text-xs text-[var(--hub-accent)] hover:underline">
                  View all
                </button>
              </div>
              <div className="space-y-2">
                {upcomingEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSection('events')}
                    className="w-full rounded-[16px] bg-[#0e1119]/95 border border-white/[0.08] p-3 flex items-center justify-between gap-3 text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{ev.title}</p>
                      <p className="text-[11px] text-[var(--hub-muted)]">{ev.dateISO} · {ev.venue}</p>
                    </div>
                    <span className="font-mono text-[11px] text-[var(--hub-accent)] shrink-0 tabular-nums">
                      {ev.goingIds.length} going
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Trending real public posts */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--hub-accent)]">
              Active public discussions
            </h3>
            {radarPosts.length === 0 ? (
              <div className="rounded-[18px] bg-[#0e1119]/92 border border-white/[0.08] p-6 text-center text-xs text-[var(--hub-muted)]">
                No public posts match this community filter yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {radarPosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => onOpenPost(post)}
                    className="rounded-[18px] bg-[#0e1119]/95 border border-white/[0.08] hover:border-white/20 p-3.5 text-left space-y-1.5 transition"
                  >
                    <p className="text-[11px] font-semibold text-[var(--hub-accent)]">
                      @{post.authorUsername}
                      {post.hubName ? ` · ${post.hubName}` : ''}
                    </p>
                    <p className="text-xs text-[#E8E6EE] line-clamp-2 leading-relaxed">{post.caption}</p>
                    <p className="text-[10.5px] font-mono text-[var(--hub-muted)] tabular-nums">
                      {post.likesCount} {post.likesCount === 1 ? 'like' : 'likes'} · {post.comments.length} {post.comments.length === 1 ? 'comment' : 'comments'}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {section === 'events' && (
        <EventsPanel
          events={events}
          currentUser={currentUser}
          hubs={hubs}
          onCreateEvent={onCreateEvent}
          onToggleRsvp={onToggleEventRsvp}
          onToggleSave={onToggleEventSave}
          onCancelEvent={onCancelEvent}
          onDeleteEvent={onDeleteEvent}
          onReportEvent={onReportEvent}
        />
      )}

      {section === 'rooms' && (
        <RoomsPanel
          rooms={rooms}
          currentUser={currentUser}
          onCreateRoom={onCreateRoom}
          onToggleJoin={onToggleRoomJoin}
          onToggleMute={onToggleRoomMute}
          onArchiveRoom={onArchiveRoom}
          onSendMessage={onSendRoomMessage}
          onReactMessage={onReactRoomMessage}
          onTogglePinMessage={onTogglePinRoomMessage}
        />
      )}

      {section === 'confessions' && (
        <ConfessionsPanel
          confessions={confessions}
          hubs={hubs}
          currentUser={currentUser}
          lastSubmittedAtMs={lastConfessionAtMs}
          onSubmitConfession={onSubmitConfession}
          onReactConfession={onReactConfession}
          onCommentConfession={onCommentConfession}
          onModerateConfession={onModerateConfession}
          onReportConfession={onReportConfession}
        />
      )}

      {section === 'battles' && (
        <BattlesPanel
          battles={battles}
          currentUser={currentUser}
          onCreateBattle={onCreateBattle}
          onVote={onVoteBattle}
          onCloseBattle={onCloseBattle}
          onReportBattle={onReportBattle}
        />
      )}

      {section === 'memories' && (
        <MemoriesPanel
          posts={[...posts, ...hubs.flatMap((h) => h.posts)]}
          stories={stories}
          currentUserId={currentUser.uid}
        />
      )}

      {section === 'albums' && (
        <SharedAlbumsPanel
          albums={albums}
          currentUser={currentUser}
          onCreateAlbum={onCreateAlbum}
          onAddAlbumItem={onAddAlbumItem}
          onDeleteAlbumItem={onDeleteAlbumItem}
          onDeleteAlbum={onDeleteAlbum}
        />
      )}

      {section === 'insights' && (
        <InsightsPanel
          currentUser={currentUser}
          posts={[...posts, ...hubs.flatMap((h) => h.posts)]}
          reels={reels}
          stories={stories}
          events={events}
          rooms={rooms}
          albums={albums}
          savedPostCount={savedPostCount}
        />
      )}
    </div>
  );
};
