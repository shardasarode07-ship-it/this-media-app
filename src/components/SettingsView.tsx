import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  Flag,
  Lock,
  LogOut,
  MessageCircle,
  Palette,
  RotateCcw,
  Shield,
  Sliders,
  UserCheck,
} from 'lucide-react';
import type {
  AppearanceSettings,
  GlassIntensity,
  HubThemeId,
  MessagePermission,
  ReportRecord,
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
      className={`relative shrink-0 h-7 w-12 rounded-full transition-all border backdrop-blur-md ${
        checked
          ? 'border-white/45 shadow-[0_0_16px_rgba(var(--hub-accent-2-rgb),0.32),inset_0_1px_0_rgba(255,255,255,0.55)]'
          : 'bg-white/[0.08] border-white/20 shadow-[inset_0_1px_3px_rgba(0,0,0,0.35),inset_0_-1px_0_rgba(255,255,255,0.12)]'
      }`}
      style={checked ? { background: 'var(--hub-primary-grad)' } : undefined}
    >
      <span
        className={`block h-5 w-5 rounded-full transition-transform ${
          checked
            ? 'translate-x-6 bg-[radial-gradient(circle_at_30%_24%,#ffffff_0%,#eef5ff_65%,#d7e7ff_100%)] shadow-[0_2px_6px_rgba(0,0,0,0.32),inset_0_1px_0_#ffffff]'
            : 'translate-x-1 bg-[radial-gradient(circle_at_30%_24%,#ffffff_0%,rgba(226,236,252,0.88)_100%)] shadow-[0_2px_5px_rgba(0,0,0,0.35)]'
        }`}
      />
    </button>
  </div>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  me,
  settings,
  appearance,
  blockedUsers,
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
  onUnblockUser,
  onSubmitReport,
  onSignInGoogle,
  onLogout,
}) => {
  const [reportTargetType, setReportTargetType] = useState<ReportRecord['targetType']>('user');
  const [reportTargetId, setReportTargetId] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [reportSent, setReportSent] = useState(false);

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
            className="h-10 w-10 rounded-full ice-orb-btn flex items-center justify-center text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-[var(--font-display)] text-2xl sm:text-[26px] font-bold tracking-tight text-white leading-tight">
              Settings
            </h1>
            <p className="text-xs text-[var(--hub-muted)]">
              Themes, glass balance, privacy, and safety.
            </p>
          </div>
        </div>
      </div>

      {/* Theme & Glass Customization System */}
      <section className="glass-panel rounded-[28px] p-5 sm:p-6 space-y-5 overflow-hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Palette className="h-4 w-4 text-[var(--hub-accent)]" />
            Theme customization
          </div>
          <button
            type="button"
            onClick={onResetAppearance}
            className="glass-control rounded-full px-3.5 py-1.5 text-xs font-medium text-white inline-flex items-center gap-1.5 whitespace-nowrap"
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
                className={`group rounded-[22px] p-3.5 text-left transition-all border ${
                  active
                    ? 'bg-white/[0.09] border-[var(--hub-accent)]/60 shadow-[0_8px_24px_rgba(2,6,18,0.34)]'
                    : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-white/20'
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
            className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl glass-input"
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
                  className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                    active ? 'hub-primary-btn' : 'text-slate-300 hover:text-white'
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
              className="rounded-full hub-primary-btn px-4 py-2 text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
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
      </section>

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
          <option className="bg-[#0b1020]" value="following">People I follow only</option>
          <option className="bg-[#0b1020]" value="hub_members">Followers &amp; verified Hub members</option>
          <option className="bg-[#0b1020]" value="requests">Everyone (strangers routed to Requests)</option>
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
                <option className="bg-[#0b1020]" value="user">Account</option>
                <option className="bg-[#0b1020]" value="post">Post</option>
                <option className="bg-[#0b1020]" value="hub_post">College Hub post</option>
                <option className="bg-[#0b1020]" value="reel">Reel</option>
                <option className="bg-[#0b1020]" value="message">Message</option>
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
              className="rounded-full hub-primary-btn px-5 py-2 text-sm font-semibold whitespace-nowrap"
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
