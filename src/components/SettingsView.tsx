import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  Check,
  Database,
  Eye,
  Flag,
  Info,
  Lock,
  LogOut,
  MessageCircle,
  Palette,
  RotateCcw,
  Shield,
  Sliders,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  AppearanceSettings,
  GlassIntensity,
  HubThemeId,
  MessagePermission,
  ReportRecord,
  TextScale,
  UserProfile,
  UserSettings,
} from '../types/hub';
import {
  GLASS_INTENSITY_CONFIGS,
  GLASS_INTENSITY_ORDER,
  THEME_CONFIGS,
  THEME_ORDER,
} from '../hooks/useAppearance';
import { FIELD_LIMITS, sanitizeText } from '../utils/hubLogic';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  me: UserProfile;
  settings: UserSettings;
  appearance: AppearanceSettings;
  blockedUsers: UserProfile[];
  candidateFriends?: UserProfile[];
  closeFriendIds?: string[];
  reports: ReportRecord[];
  authEmail: string | null;
  authLoading: boolean;
  onBack: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onSetTheme: (theme: HubThemeId) => void;
  onSetGlassIntensity: (intensity: GlassIntensity) => void;
  onUpdateAppearance: (patch: Partial<AppearanceSettings>) => void;
  onResetAppearance: () => void;
  onTogglePrivateAccount: () => void;
  onToggleCloseFriend?: (userId: string) => void;
  onOpenSaved?: () => void;
  onClearLocalCache?: () => void;
  onUnblockUser: (userId: string) => void;
  onSubmitReport: (targetType: ReportRecord['targetType'], targetId: string, reason: string) => void;
  onSignInGoogle: () => void;
  onLogout: () => void;
}

const ToggleRow: React.FC<{
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}> = ({ label, description, checked, onChange }) => (
  <div className="flex items-start justify-between gap-4 py-3.5">
    <div className="min-w-0">
      <p className="text-sm font-medium text-white">{label}</p>
      <p className="text-xs text-[var(--hub-muted)] leading-snug mt-0.5">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="hub-switch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/60"
    >
      <span className="hub-switch-thumb" />
    </button>
  </div>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  me,
  settings,
  appearance,
  blockedUsers,
  candidateFriends = [],
  closeFriendIds = [],
  reports,
  authEmail,
  authLoading,
  onBack,
  onUpdateSettings,
  onSetTheme,
  onSetGlassIntensity,
  onUpdateAppearance,
  onResetAppearance,
  onTogglePrivateAccount,
  onToggleCloseFriend,
  onOpenSaved,
  onClearLocalCache,
  onUnblockUser,
  onSubmitReport,
  onSignInGoogle,
  onLogout,
}) => {
  const [reportTargetType, setReportTargetType] = useState<ReportRecord['targetType']>('user');
  const [reportTargetId, setReportTargetId] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [confirmClearCache, setConfirmClearCache] = useState(false);

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedReason = sanitizeText(reportReason, FIELD_LIMITS.reportReasonMax);
    const cleanedTarget = sanitizeText(reportTargetId || 'general', 64);
    if (cleanedReason.length < FIELD_LIMITS.reportReasonMin) return;
    onSubmitReport(reportTargetType, cleanedTarget, cleanedReason);
    setReportTargetId('');
    setReportReason('');
    setReportSent(true);
    window.setTimeout(() => setReportSent(false), 3500);
  };

  return (
    <div className="space-y-6 pb-10 hub-view-enter">
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to profile"
            className="h-10 w-10 ice-orb-btn flex items-center justify-center text-[#F2F0F5]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-[var(--font-display)] text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#F2F0F5] leading-tight">
              Settings
            </h1>
            <p className="text-xs text-[var(--hub-muted)]">
              Themes, glass balance, privacy, and safety.
            </p>
          </div>
        </div>
      </div>

      {/* Theme & Glass Customization System */}
      <section className="glass-panel rounded-[20px] p-5 sm:p-6 space-y-5 overflow-hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F0F5]">
            <Palette className="h-4 w-4 text-[var(--hub-accent)]" />
            Theme customization
          </div>
          <button
            type="button"
            onClick={onResetAppearance}
            className="glass-control px-3.5 py-1.5 text-xs font-medium text-[#F2F0F5] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
            Reset
          </button>
        </div>

        {/* 4 Themes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {THEME_ORDER.map((themeId) => {
            const cfg = THEME_CONFIGS[themeId];
            const active = appearance.theme === themeId;
            return (
              <button
                key={themeId}
                type="button"
                aria-pressed={active}
                onClick={() => onSetTheme(themeId)}
                className={`group rounded-[16px_6px_16px_16px] p-3.5 text-left transition-all border ${
                  active
                    ? 'bg-[var(--hub-accent)]/[0.09] border-[var(--hub-accent)]/60 shadow-[0_8px_24px_rgba(0,0,0,0.38)]'
                    : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-[var(--hub-accent)]/30'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-10 w-10 rounded-xl shrink-0 border border-white/20 flex items-center justify-center shadow-inner"
                    style={{ background: cfg.swatch }}
                    aria-hidden="true"
                  >
                    {active && <Check className="h-4 w-4 text-white drop-shadow" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{cfg.label}</p>
                    <p className="text-[11px] text-[var(--hub-muted)] truncate">{cfg.tagline}</p>
                  </div>
                </div>
                <p className="mt-2.5 text-xs text-slate-300/80 leading-relaxed">
                  {cfg.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* 3-Tier Glass Intensity Selector */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Sliders className="h-3.5 w-3.5 text-[var(--hub-accent-2)]" />
              Glass intensity
            </div>
            <span className="text-xs text-[var(--hub-muted)] capitalize">
              {GLASS_INTENSITY_CONFIGS[appearance.glassIntensity].label}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Glass intensity"
            className="grid grid-cols-3 gap-1.5 p-1 hub-seg-track"
          >
            {GLASS_INTENSITY_ORDER.map((level) => {
              const cfg = GLASS_INTENSITY_CONFIGS[level];
              const active = appearance.glassIntensity === level;
              return (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSetGlassIntensity(level)}
                  className={`py-2 px-3 text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                    active ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[var(--hub-muted)]">
            {GLASS_INTENSITY_CONFIGS[appearance.glassIntensity].description}
          </p>
        </div>

        {/* Ambient Lighting & Motion */}
        <div className="divide-y divide-white/10 pt-2 border-t border-white/10">
          <ToggleRow
            label="Ambient lighting"
            description="Soft drifting aurora glow behind frosted surfaces."
            checked={appearance.ambientLighting}
            onChange={() => onUpdateAppearance({ ambientLighting: !appearance.ambientLighting })}
          />
          <ToggleRow
            label="Motion & tap feedback"
            description="Smooth view transitions, rotating story rings, and subtle press ripples."
            checked={appearance.motionEffects}
            onChange={() => onUpdateAppearance({ motionEffects: !appearance.motionEffects })}
          />
          <ToggleRow
            label="High contrast surfaces"
            description="Increase panel opacity, borders, and muted text contrast for readability."
            checked={Boolean(appearance.highContrast)}
            onChange={() => onUpdateAppearance({ highContrast: !appearance.highContrast })}
          />
        </div>

        {/* Accessibility: Text Scaling */}
        <div className="pt-4 border-t border-white/10 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <Eye className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
            Text scaling
          </div>
          <div
            role="radiogroup"
            aria-label="Text scaling"
            className="grid grid-cols-3 gap-1.5 p-1 hub-seg-track"
          >
            {(['compact', 'standard', 'large'] as TextScale[]).map((scale) => {
              const active = (appearance.textScale ?? 'standard') === scale;
              return (
                <button
                  key={scale}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdateAppearance({ textScale: scale })}
                  className={`py-2 px-3 text-xs font-semibold capitalize transition whitespace-nowrap ${
                    active ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
                  }`}
                >
                  {scale}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Account & Security */}
      <section className="hub-solid-card rounded-[26px] p-5 space-y-3 overflow-hidden">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <UserCheck className="h-4 w-4 text-[var(--hub-accent)]" />
          Account &amp; security
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div>
            <p className="text-sm font-medium text-white">
              {me.displayName} (@{me.username})
            </p>
            <p className="text-xs text-[var(--hub-muted)]">
              {authEmail
                ? `Signed in with Google · ${authEmail}`
                : 'Local preview session · Connect Google to sync with Cloud Firestore.'}
            </p>
          </div>
          {!authEmail ? (
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignInGoogle}
              className="hub-primary-btn px-4 py-2 text-sm disabled:opacity-50 whitespace-nowrap"
            >
              {authLoading ? 'Connecting...' : 'Sign in with Google'}
            </button>
          ) : (
            <span className="text-xs font-semibold text-[var(--hub-accent)] whitespace-nowrap">
              Connected
            </span>
          )}
        </div>
        <PWAInstallButton />
      </section>

      {/* Privacy settings */}
      <section className="glass-panel rounded-[26px] p-5 divide-y divide-white/10 overflow-hidden">
        <div className="flex items-center gap-2 text-sm font-semibold text-white pb-2">
          <Lock className="h-4 w-4 text-[var(--hub-accent)]" />
          Privacy &amp; safety
        </div>

        <ToggleRow
          label="Private account"
          description="Only approved followers can view your full profile details."
          checked={me.isPrivate}
          onChange={onTogglePrivateAccount}
        />
        <ToggleRow
          label="Hide college affiliation publicly"
          description="Keep your college name visible only inside verified Hubs."
          checked={settings.hideCollegePublicly}
          onChange={() =>
            onUpdateSettings({ hideCollegePublicly: !settings.hideCollegePublicly })
          }
        />
        <ToggleRow
          label="Safe defaults for younger users"
          description="Route all messages from people you do not follow into Message Requests."
          checked={settings.minorSafeDefaults}
          onChange={() =>
            onUpdateSettings({ minorSafeDefaults: !settings.minorSafeDefaults })
          }
        />
        <ToggleRow
          label="Show activity status"
          description="Let people you follow see when you are active."
          checked={settings.activityStatus ?? true}
          onChange={() =>
            onUpdateSettings({ activityStatus: !(settings.activityStatus ?? true) })
          }
        />
        <ToggleRow
          label="Send read receipts"
          description="Show when you have read direct messages."
          checked={settings.readReceipts ?? true}
          onChange={() =>
            onUpdateSettings({ readReceipts: !(settings.readReceipts ?? true) })
          }
        />
        <div className="py-3.5 space-y-1.5">
          <label htmlFor="story-replies-select" className="block text-sm font-medium text-white">
            Who can reply to my stories
          </label>
          <select
            id="story-replies-select"
            value={settings.storyReplies ?? 'everyone'}
            onChange={(e) =>
              onUpdateSettings({
                storyReplies: e.target.value as 'everyone' | 'followers' | 'off',
              })
            }
            className="w-full glass-input rounded-xl px-3.5 py-2 text-sm text-white"
          >
            <option className="bg-[#111016]" value="everyone">Everyone</option>
            <option className="bg-[#111016]" value="followers">Followers</option>
            <option className="bg-[#111016]" value="off">Replies off</option>
          </select>
        </div>
      </section>

      {/* Close Friends Management */}
      {onToggleCloseFriend && candidateFriends.length > 0 && (
        <section className="hub-solid-card rounded-[26px] p-5 space-y-3 overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Users className="h-4 w-4 text-[var(--hub-accent-3)]" />
              Close Friends ({closeFriendIds.length})
            </div>
            <span className="font-mono text-[10.5px] text-[var(--hub-muted)]">Notes &amp; Stories</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {candidateFriends.map((user) => {
              const selected = closeFriendIds.includes(user.uid);
              return (
                <button
                  key={user.uid}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onToggleCloseFriend(user.uid)}
                  className={`px-3 py-1.5 text-xs font-medium transition inline-flex items-center gap-1.5 ${
                    selected
                      ? 'rounded-[10px_3px_10px_10px] bg-[var(--hub-accent-3)]/15 border border-[var(--hub-accent-3)]/55 text-[var(--hub-accent-3)]'
                      : 'rounded-[10px_3px_10px_10px] bg-white/[0.04] border border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  <span>@{user.username}</span>
                  {selected && <Check className="h-3 w-3" />}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Hide Story From / Muted / Restricted Accounts */}
      {candidateFriends.length > 0 && (
        <section className="hub-solid-card rounded-[26px] p-5 space-y-4 overflow-hidden">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Shield className="h-4 w-4 text-[var(--hub-accent-2)]" />
            Story privacy &amp; account controls
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-300">
              Hide my stories from ({(settings.hiddenStoryFromIds ?? []).length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {candidateFriends.map((u) => {
                const active = (settings.hiddenStoryFromIds ?? []).includes(u.uid);
                return (
                  <button
                    key={`hide-${u.uid}`}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      const prev = settings.hiddenStoryFromIds ?? [];
                      onUpdateSettings({
                        hiddenStoryFromIds: prev.includes(u.uid)
                          ? prev.filter((id) => id !== u.uid)
                          : [...prev, u.uid],
                      });
                    }}
                    className={`px-2.5 py-1 text-[11.5px] font-medium rounded-lg border transition ${
                      active
                        ? 'bg-rose-500/15 border-rose-400/45 text-rose-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    @{u.username}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/[0.08]">
            <p className="text-xs font-medium text-slate-300">
              Muted accounts ({(settings.mutedIds ?? []).length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {candidateFriends.map((u) => {
                const active = (settings.mutedIds ?? []).includes(u.uid);
                return (
                  <button
                    key={`mute-${u.uid}`}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      const prev = settings.mutedIds ?? [];
                      onUpdateSettings({
                        mutedIds: prev.includes(u.uid)
                          ? prev.filter((id) => id !== u.uid)
                          : [...prev, u.uid],
                      });
                    }}
                    className={`px-2.5 py-1 text-[11.5px] font-medium rounded-lg border transition ${
                      active
                        ? 'bg-amber-500/15 border-amber-400/45 text-amber-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    @{u.username}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/[0.08]">
            <p className="text-xs font-medium text-slate-300">
              Restricted accounts ({(settings.restrictedIds ?? []).length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {candidateFriends.map((u) => {
                const active = (settings.restrictedIds ?? []).includes(u.uid);
                return (
                  <button
                    key={`restrict-${u.uid}`}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      const prev = settings.restrictedIds ?? [];
                      onUpdateSettings({
                        restrictedIds: prev.includes(u.uid)
                          ? prev.filter((id) => id !== u.uid)
                          : [...prev, u.uid],
                      });
                    }}
                    className={`px-2.5 py-1 text-[11.5px] font-medium rounded-lg border transition ${
                      active
                        ? 'bg-[var(--hub-accent-2)]/20 border-[var(--hub-accent-2)]/50 text-[var(--hub-accent-2)]'
                        : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    @{u.username}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-white/[0.08]">
            <label htmlFor="comment-perm-select" className="block text-xs font-medium text-slate-300">
              Who can comment on my posts
            </label>
            <select
              id="comment-perm-select"
              value={settings.commentPermission ?? 'everyone'}
              onChange={(e) =>
                onUpdateSettings({
                  commentPermission: e.target.value as 'everyone' | 'following' | 'off',
                })
              }
              className="w-full glass-input rounded-xl px-3.5 py-2 text-sm text-white"
            >
              <option className="bg-[#111016]" value="everyone">Everyone</option>
              <option className="bg-[#111016]" value="following">People I follow</option>
              <option className="bg-[#111016]" value="off">Comments off</option>
            </select>
          </div>
        </section>
      )}

      {/* Message permissions */}
      <section className="hub-solid-card rounded-[26px] p-5 space-y-3 overflow-hidden">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <MessageCircle className="h-4 w-4 text-[var(--hub-accent-2)]" />
          Message permissions
        </div>
        <label htmlFor="message-perm-select" className="sr-only">
          Who can message me directly
        </label>
        <select
          id="message-perm-select"
          value={settings.messagePermission}
          onChange={(e) =>
            onUpdateSettings({ messagePermission: e.target.value as MessagePermission })
          }
          className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white"
        >
          <option className="bg-[#111016]" value="following">People I follow only</option>
          <option className="bg-[#111016]" value="hub_members">Followers &amp; verified Hub members</option>
          <option className="bg-[#111016]" value="requests">Everyone (strangers routed to Requests)</option>
        </select>
      </section>

      {/* Notifications */}
      <section className="glass-panel rounded-[26px] p-5 divide-y divide-white/10 overflow-hidden">
        <div className="flex items-center gap-2 text-sm font-semibold text-white pb-2">
          <Bell className="h-4 w-4 text-[var(--hub-accent)]" />
          Notification preferences
        </div>
        <ToggleRow
          label="Likes"
          description="Alert when someone likes your post or reel."
          checked={settings.notifyLikes}
          onChange={() => onUpdateSettings({ notifyLikes: !settings.notifyLikes })}
        />
        <ToggleRow
          label="Comments"
          description="Alert on new replies to your posts."
          checked={settings.notifyComments}
          onChange={() => onUpdateSettings({ notifyComments: !settings.notifyComments })}
        />
        <ToggleRow
          label="New followers"
          description="Alert when someone starts following your profile."
          checked={settings.notifyFollows ?? true}
          onChange={() =>
            onUpdateSettings({ notifyFollows: !(settings.notifyFollows ?? true) })
          }
        />
        <ToggleRow
          label="College Hub updates"
          description="Alerts from your verified campus Hubs."
          checked={settings.notifyHubs}
          onChange={() => onUpdateSettings({ notifyHubs: !settings.notifyHubs })}
        />
        <ToggleRow
          label="Messages &amp; requests"
          description="Alert on direct messages and new requests."
          checked={settings.notifyMessages}
          onChange={() => onUpdateSettings({ notifyMessages: !settings.notifyMessages })}
        />
        <ToggleRow
          label="Stories &amp; reactions"
          description="Alert when someone reacts or replies to your story."
          checked={settings.notifyStories ?? true}
          onChange={() =>
            onUpdateSettings({ notifyStories: !(settings.notifyStories ?? true) })
          }
        />
        <ToggleRow
          label="Reels activity"
          description="Alert on likes and comments across your reels."
          checked={settings.notifyReels ?? true}
          onChange={() =>
            onUpdateSettings({ notifyReels: !(settings.notifyReels ?? true) })
          }
        />
      </section>

      {/* Saved Content & Data Storage */}
      <section className="hub-solid-card rounded-[26px] p-5 space-y-3 overflow-hidden">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Database className="h-4 w-4 text-[var(--hub-accent)]" />
          Saved content &amp; storage
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenSaved && (
            <button
              type="button"
              onClick={onOpenSaved}
              className="glass-control px-4 py-2 text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <Bookmark className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
              Manage saved collections
            </button>
          )}
          {onClearLocalCache && !confirmClearCache && (
            <button
              type="button"
              onClick={() => setConfirmClearCache(true)}
              className="glass-control px-4 py-2 text-xs font-semibold text-amber-200 hover:border-amber-300/45"
            >
              Clear local cache
            </button>
          )}
          {onClearLocalCache && confirmClearCache && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearLocalCache();
                  setConfirmClearCache(false);
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-500/20 border border-rose-400/40 text-xs font-semibold text-rose-200"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearCache(false)}
                className="text-xs text-[var(--hub-muted)] hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Blocked accounts */}
      <section className="hub-solid-card rounded-[26px] p-5 space-y-3 overflow-hidden">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Shield className="h-4 w-4 text-[var(--hub-accent)]" />
          Blocked accounts ({blockedUsers.length})
        </div>
        {blockedUsers.length === 0 ? (
          <p className="text-xs text-[var(--hub-muted)]">You have not blocked any accounts.</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {blockedUsers.map((user) => (
              <li key={user.uid} className="py-2.5 flex items-center justify-between gap-3">
                <div className="text-sm">
                  <span className="font-semibold text-white">{user.displayName}</span>{' '}
                  <span className="text-xs text-[var(--hub-muted)]">@{user.username}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onUnblockUser(user.uid)}
                  className="text-xs font-semibold text-[var(--hub-accent)] hover:underline"
                >
                  Unblock
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Report content or account */}
      <section className="glass-panel rounded-[26px] p-5 space-y-3 overflow-hidden">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Flag className="h-4 w-4 text-[var(--hub-accent)]" />
          Report content or account
        </div>
        <form onSubmit={handleReportSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="report-type" className="block text-xs font-medium text-slate-300 mb-1">
                Category
              </label>
              <select
                id="report-type"
                value={reportTargetType}
                onChange={(e) => setReportTargetType(e.target.value as ReportRecord['targetType'])}
                className="w-full glass-input rounded-xl px-3 py-2 text-sm text-white"
              >
                <option className="bg-[#111016]" value="user">Account</option>
                <option className="bg-[#111016]" value="post">Post</option>
                <option className="bg-[#111016]" value="hub_post">College Hub post</option>
                <option className="bg-[#111016]" value="reel">Reel</option>
                <option className="bg-[#111016]" value="message">Message</option>
              </select>
            </div>
            <div>
              <label htmlFor="report-target" className="block text-xs font-medium text-slate-300 mb-1">
                Username or reference
              </label>
              <input
                id="report-target"
                type="text"
                value={reportTargetId}
                onChange={(e) => setReportTargetId(e.target.value)}
                placeholder="@username or post ID"
                className="w-full glass-input rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />
            </div>
          </div>
          <div>
            <label htmlFor="report-reason" className="block text-xs font-medium text-slate-300 mb-1">
              Details
            </label>
            <textarea
              id="report-reason"
              rows={2}
              required
              minLength={FIELD_LIMITS.reportReasonMin}
              maxLength={FIELD_LIMITS.reportReasonMax}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Briefly describe the safety or moderation issue..."
              className="w-full glass-input rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-500 resize-none"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <button
              type="submit"
              className="hub-primary-btn px-5 py-2 text-sm whitespace-nowrap"
            >
              Submit report
            </button>
            {reportSent && (
              <span className="text-xs font-medium text-[var(--hub-accent)]">
                Report recorded for review.
              </span>
            )}
          </div>
        </form>
        {reports.length > 0 && (
          <p className="text-xs text-[var(--hub-muted)] tabular-nums pt-1">
            {reports.length} submitted {reports.length === 1 ? 'report' : 'reports'} in this session.
          </p>
        )}
      </section>

      {/* About HUB */}
      <section className="glass-panel rounded-[26px] p-5 space-y-2 overflow-hidden">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Info className="h-4 w-4 text-[var(--hub-accent-2)]" />
          About HUB
        </div>
        <p className="text-xs text-[var(--hub-muted)] leading-relaxed">
          Version <span className="font-mono text-slate-200">4.0.0-ecosystem</span> · College-verified social network with local preview persistence and optional Google + Cloud Firestore sync.
        </p>
        <p className="text-[11px] text-[var(--hub-muted)] leading-relaxed">
          Password changes, two-factor authentication, push notifications, and permanent cloud media uploads require server-side infrastructure not enabled in this client session.
        </p>
      </section>

      {/* Logout */}
      <button
        type="button"
        onClick={onLogout}
        className="w-full glass-panel rounded-2xl px-5 py-3.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/12 transition flex items-center justify-center gap-2"
      >
        <LogOut className="h-4 w-4" />
        Log out
      </button>
    </div>
  );
};
