import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Bell,
  Check,
  Clock,
  FileText,
  Flag,
  Image as ImageIcon,
  ImagePlus,
  MessageSquare,
  Palette,
  Pin,
  RotateCcw,
  Search,
  Shield,
  Sliders,
  Type,
  User,
  Volume2,
  X,
} from 'lucide-react';
import type {
  ChatDensity,
  ChatFontStyle,
  ChatSettings,
  ChatThemeId,
  ConversationItem,
  DisappearingDuration,
  MessagePermission,
  UserProfile,
} from '../types/hub';
import {
  CHAT_BACKGROUNDS,
  CHAT_FONT_STYLES,
  CHAT_THEMES,
  CHAT_THEME_ORDER,
  DEFAULT_CHAT_SETTINGS,
  DISAPPEARING_LABELS,
  buildChatStyleVars,
  extractConversationAssets,
  mergeChatSettings,
  playMessageChime,
} from '../utils/chatThemes';

export type ChatSettingsSection = 'themes' | 'glass' | 'text' | 'notifications' | 'privacy' | 'conversation';

interface ChatSettingsModalProps {
  conversation: ConversationItem;
  initialSection?: ChatSettingsSection;
  messagePermission: MessagePermission;
  blockedUsers: UserProfile[];
  onClose: () => void;
  onUpdateSettings: (patch: Partial<ChatSettings>) => void;
  onResetSettings: () => void;
  onUpdateMessagePermission: (perm: MessagePermission) => void;
  onOpenSearch?: () => void;
  onOpenInfoTab?: (tab: 'media' | 'files' | 'pinned' | 'links' | 'saved') => void;
  onViewProfile?: () => void;
  onBlockUser: (userId: string) => void;
  onUnblockUser: (userId: string) => void;
  onReportConversation: () => void;
  onNotify?: (msg: string) => void;
}

const OUT_SWATCHES = ['#393044', '#4B3960', '#213B4F', '#2D3A4F', '#4A3138', '#2E2C34'];
const IN_SWATCHES = ['#35313B', '#282A35', '#25313F', '#272E3B', '#362D42', '#222227'];
const ACCENT_SWATCHES = ['#A99BCB', '#C5B0EB', '#8CC9E6', '#9AC8D8', '#D4A5A5', '#D0CAD8'];

const SwitchRow: React.FC<{
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}> = ({ label, description, checked, onChange }) => (
  <div className="flex items-start justify-between gap-4 py-3">
    <div className="min-w-0">
      <p className="text-sm font-medium text-[#F0EDF2]">{label}</p>
      <p className="text-xs text-[#F0EDF2]/52 leading-snug mt-0.5">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative shrink-0 h-6 w-11 rounded-full transition border ${
        checked
          ? 'bg-[var(--chat-accent)]/35 border-[var(--chat-accent)]/60'
          : 'bg-[#F0EDF2]/10 border-[#F0EDF2]/16'
      }`}
    >
      <span
        className={`block h-4.5 w-4.5 rounded-full bg-[#F0EDF2] shadow transition-transform ${
          checked ? 'translate-x-5.5' : 'translate-x-0.5'
        }`}
      />
    </button>
  </div>
);

const SliderRow: React.FC<{
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}> = ({ label, valueLabel, min, max, step, value, onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="font-medium text-[#F0EDF2]/88">{label}</span>
      <span className="text-[#F0EDF2]/55 tabular-nums">{valueLabel}</span>
    </div>
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-1.5 rounded-full appearance-none bg-[#F0EDF2]/14 accent-[#A99BCB] cursor-pointer"
    />
  </div>
);

export const ChatSettingsModal: React.FC<ChatSettingsModalProps> = ({
  conversation,
  initialSection = 'themes',
  messagePermission,
  blockedUsers,
  onClose,
  onUpdateSettings,
  onResetSettings,
  onUpdateMessagePermission,
  onOpenSearch,
  onOpenInfoTab,
  onViewProfile,
  onBlockUser,
  onUnblockUser,
  onReportConversation,
  onNotify,
}) => {
  const [section, setSection] = useState<ChatSettingsSection>(initialSection);
  const [bgCategory, setBgCategory] = useState<'built_in' | 'gradient' | 'texture'>('built_in');
  const [showBlocked, setShowBlocked] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const settings = mergeChatSettings(conversation.settings);
  const assets = extractConversationAssets(conversation.messages);
  const previewVars = buildChatStyleVars(settings) as React.CSSProperties;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSelectTheme = (themeId: ChatThemeId) => {
    const preset = CHAT_THEMES[themeId];
    if (themeId === 'custom') {
      onUpdateSettings({ themeId });
      return;
    }
    onUpdateSettings({
      themeId,
      incomingColor: preset.incomingHex,
      outgoingColor: preset.outgoingHex,
      accentColor: preset.accentHex,
    });
  };

  const handleBgUpload = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify?.('Please pick an image file for the chat background.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      onNotify?.('Background image must be smaller than 4 MB.');
      return;
    }
    const isLargeForLocalStorage = file.size > 1.5 * 1024 * 1024;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSettings({
          backgroundId: 'custom_image',
          customBackgroundUrl: reader.result,
        });
        onNotify?.(
          isLargeForLocalStorage
            ? 'Large background applied locally — images over 1.5 MB may not persist after reload.'
            : 'Custom background applied locally.',
        );
      }
    };
    reader.onerror = () => {
      onNotify?.('Could not read that image file. Try another image.');
    };
    reader.readAsDataURL(file);
  };

  const tabs: { id: ChatSettingsSection; label: string; icon: React.ReactNode }[] = [
    { id: 'themes', label: 'Themes', icon: <Palette className="h-3.5 w-3.5" /> },
    { id: 'glass', label: 'Colors & Glass', icon: <Sliders className="h-3.5 w-3.5" /> },
    { id: 'text', label: 'Text', icon: <Type className="h-3.5 w-3.5" /> },
    { id: 'notifications', label: 'Alerts', icon: <Bell className="h-3.5 w-3.5" /> },
    { id: 'privacy', label: 'Privacy', icon: <Shield className="h-3.5 w-3.5" /> },
    { id: 'conversation', label: 'Conversation', icon: <MessageSquare className="h-3.5 w-3.5" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-[72] flex items-end sm:items-center justify-center bg-[#101014]/82 backdrop-blur-lg p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Chat settings for ${conversation.peerName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="hub-chat-shell liquid-modal-in w-full sm:max-w-[620px] max-h-[92dvh] rounded-t-[28px] sm:rounded-[28px] flex flex-col overflow-hidden"
        style={previewVars}
      >
        {/* Header */}
        <header className="hub-chat-header px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-[var(--font-display)] text-base font-bold text-[#F0EDF2] truncate">
              Chat settings
            </h2>
            <p className="text-[11px] text-[#F0EDF2]/55 truncate">
              {conversation.peerName} · Only affects this conversation
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onResetSettings();
                onNotify?.('Chat appearance reset to default.');
              }}
              aria-label="Reset chat settings"
              className="h-8 px-2.5 rounded-full hub-chat-orb text-[11px] font-medium inline-flex items-center gap-1"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat settings"
              className="h-8 w-8 rounded-full hub-chat-orb flex items-center justify-center"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Live Mini Preview */}
        <div className="px-4 py-3 border-b border-[#F0EDF2]/[0.07] shrink-0 space-y-2">
          <div className="flex justify-start">
            <div
              className="hub-bubble-in max-w-[78%]"
              style={{
                padding: 'var(--chat-bubble-pad)',
                fontSize: 'var(--chat-font-size)',
              }}
            >
              Hey! Did you check the latest update?
            </div>
          </div>
          <div className="flex justify-end">
            <div
              className="hub-bubble-out max-w-[78%]"
              style={{
                padding: 'var(--chat-bubble-pad)',
                fontSize: 'var(--chat-font-size)',
              }}
            >
              Yes! It looks amazing.
            </div>
          </div>
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Chat settings sections"
          className="px-3 sm:px-4 pt-2.5 pb-2 border-b border-[#F0EDF2]/[0.06] flex items-center gap-1 overflow-x-auto no-scrollbar scroll-px-3 shrink-0"
        >
          {tabs.map((t) => {
            const active = section === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSection(t.id)}
                className={`px-2.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border ${
                  active
                    ? 'hub-chat-accent-btn'
                    : 'bg-transparent border-transparent text-[#F0EDF2]/58 hover:text-[#F0EDF2] hover:bg-[#F0EDF2]/[0.06]'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 overscroll-contain">
          {section === 'themes' && (
            <>
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#F0EDF2]/78">Chat theme</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CHAT_THEME_ORDER.map((themeId) => {
                    const t = CHAT_THEMES[themeId];
                    const active = settings.themeId === themeId;
                    return (
                      <button
                        key={themeId}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectTheme(themeId)}
                        className={`flex items-center gap-3 p-2.5 rounded-2xl border text-left transition ${
                          active
                            ? 'bg-[var(--chat-accent)]/14 border-[var(--chat-accent)]/45'
                            : 'bg-[#F0EDF2]/[0.03] border-[#F0EDF2]/[0.08] hover:bg-[#F0EDF2]/[0.06]'
                        }`}
                      >
                        <span
                          className="h-9 w-9 rounded-xl shrink-0 border border-[#F0EDF2]/15 flex items-center justify-center"
                          style={{ background: t.swatch }}
                        >
                          {active && <Check className="h-4 w-4 text-white drop-shadow" />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#F0EDF2] truncate">{t.label}</p>
                          <p className="text-[10.5px] text-[#F0EDF2]/50 truncate">{t.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-[#F0EDF2]/[0.08]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[#F0EDF2]/78">Chat background</h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-full hub-chat-orb px-2.5 py-1 text-[11px] font-medium inline-flex items-center gap-1"
                    >
                      <ImagePlus className="h-3 w-3" />
                      Upload
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ backgroundId: 'default', customBackgroundUrl: undefined })
                      }
                      className="rounded-full px-2.5 py-1 text-[11px] text-[#F0EDF2]/55 hover:text-[#F0EDF2] transition"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleBgUpload(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                <div className="flex items-center gap-1 p-1 rounded-full bg-[#101014]/55 border border-[#F0EDF2]/[0.08]">
                  {(
                    [
                      ['built_in', 'Built-in'],
                      ['gradient', 'Gradients'],
                      ['texture', 'Glass textures'],
                    ] as const
                  ).map(([cat, label]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setBgCategory(cat)}
                      className={`flex-1 py-1.5 rounded-full text-[11px] font-medium transition ${
                        bgCategory === cat
                          ? 'bg-[var(--chat-out)] text-[#F0EDF2]'
                          : 'text-[#F0EDF2]/55 hover:text-[#F0EDF2]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CHAT_BACKGROUNDS.filter((b) => b.category === bgCategory).map((bg) => {
                    const active = settings.backgroundId === bg.id;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpdateSettings({ backgroundId: bg.id })}
                        className={`rounded-xl overflow-hidden border text-left transition ${
                          active ? 'border-[var(--chat-accent)]/70' : 'border-[#F0EDF2]/10 hover:border-[#F0EDF2]/25'
                        }`}
                      >
                        <div className="h-12 w-full" style={{ background: bg.preview }} />
                        <p className="px-2 py-1.5 text-[10.5px] font-medium text-[#F0EDF2]/85 truncate bg-[#101014]/70">
                          {bg.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {section === 'glass' && (
            <div className="space-y-5">
              {/* Message Colours */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-[#F0EDF2]/78">Message colours</h3>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#F0EDF2]/72">
                    <span>Outgoing bubble</span>
                    <input
                      type="color"
                      aria-label="Outgoing bubble color"
                      value={settings.outgoingColor || CHAT_THEMES[settings.themeId].outgoingHex}
                      onChange={(e) =>
                        onUpdateSettings({ themeId: 'custom', outgoingColor: e.target.value })
                      }
                      className="h-6 w-8 rounded cursor-pointer bg-transparent border-0"
                    />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {OUT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Set outgoing color ${hex}`}
                        onClick={() => onUpdateSettings({ themeId: 'custom', outgoingColor: hex })}
                        className={`h-7 w-7 rounded-full border transition ${
                          settings.outgoingColor === hex ? 'border-[#F0EDF2] scale-110' : 'border-[#F0EDF2]/20'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#F0EDF2]/72">
                    <span>Incoming bubble</span>
                    <input
                      type="color"
                      aria-label="Incoming bubble color"
                      value={settings.incomingColor || CHAT_THEMES[settings.themeId].incomingHex}
                      onChange={(e) =>
                        onUpdateSettings({ themeId: 'custom', incomingColor: e.target.value })
                      }
                      className="h-6 w-8 rounded cursor-pointer bg-transparent border-0"
                    />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {IN_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Set incoming color ${hex}`}
                        onClick={() => onUpdateSettings({ themeId: 'custom', incomingColor: hex })}
                        className={`h-7 w-7 rounded-full border transition ${
                          settings.incomingColor === hex ? 'border-[#F0EDF2] scale-110' : 'border-[#F0EDF2]/20'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#F0EDF2]/72">
                    <span>Accent colour</span>
                    <input
                      type="color"
                      aria-label="Accent color"
                      value={settings.accentColor || CHAT_THEMES[settings.themeId].accentHex}
                      onChange={(e) =>
                        onUpdateSettings({ themeId: 'custom', accentColor: e.target.value })
                      }
                      className="h-6 w-8 rounded cursor-pointer bg-transparent border-0"
                    />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {ACCENT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Set accent color ${hex}`}
                        onClick={() => onUpdateSettings({ themeId: 'custom', accentColor: hex })}
                        className={`h-7 w-7 rounded-full border transition ${
                          settings.accentColor === hex ? 'border-[#F0EDF2] scale-110' : 'border-[#F0EDF2]/20'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Glass Effect Sliders */}
              <div className="space-y-4 pt-3 border-t border-[#F0EDF2]/[0.08]">
                <h3 className="text-xs font-semibold text-[#F0EDF2]/78">Glass effect controls</h3>

                <SliderRow
                  label="Glass transparency"
                  valueLabel={`${Math.round(settings.glassTransparency * 100)}%`}
                  min={0.45}
                  max={0.99}
                  step={0.02}
                  value={settings.glassTransparency}
                  onChange={(val) => onUpdateSettings({ glassTransparency: val })}
                />
                <SliderRow
                  label="Bubble transparency"
                  valueLabel={`${Math.round(settings.bubbleTransparency * 100)}%`}
                  min={0.45}
                  max={0.99}
                  step={0.02}
                  value={settings.bubbleTransparency}
                  onChange={(val) => onUpdateSettings({ bubbleTransparency: val })}
                />
                <SliderRow
                  label="Background blur intensity"
                  valueLabel={`${settings.blurIntensity}px`}
                  min={0}
                  max={36}
                  step={1}
                  value={settings.blurIntensity}
                  onChange={(val) => onUpdateSettings({ blurIntensity: val })}
                />
                <SliderRow
                  label="Border visibility"
                  valueLabel={`${Math.round(settings.borderIntensity * 100)}%`}
                  min={0}
                  max={0.35}
                  step={0.01}
                  value={settings.borderIntensity}
                  onChange={(val) => onUpdateSettings({ borderIntensity: val })}
                />
                <SliderRow
                  label="Glow intensity"
                  valueLabel={`${Math.round(settings.glowIntensity * 100)}%`}
                  min={0}
                  max={0.35}
                  step={0.01}
                  value={settings.glowIntensity}
                  onChange={(val) => onUpdateSettings({ glowIntensity: val })}
                />
                <SliderRow
                  label="Message bubble roundness"
                  valueLabel={`${settings.bubbleRoundness}px`}
                  min={8}
                  max={28}
                  step={1}
                  value={settings.bubbleRoundness}
                  onChange={(val) => onUpdateSettings({ bubbleRoundness: val })}
                />

                <SwitchRow
                  label="Ambient lighting"
                  description="Subtle smoky violet and warm amber depth behind glass surfaces."
                  checked={settings.ambientLighting}
                  onChange={() => onUpdateSettings({ ambientLighting: !settings.ambientLighting })}
                />
              </div>
            </div>
          )}

          {section === 'text' && (
            <div className="space-y-5">
              <SliderRow
                label="Message font size"
                valueLabel={`${settings.fontSize}px`}
                min={12}
                max={18}
                step={1}
                value={settings.fontSize}
                onChange={(val) => onUpdateSettings({ fontSize: val })}
              />

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#F0EDF2]/78">Font style</h3>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(CHAT_FONT_STYLES) as ChatFontStyle[]).map((styleId) => {
                    const meta = CHAT_FONT_STYLES[styleId];
                    const active = settings.fontStyle === styleId;
                    return (
                      <button
                        key={styleId}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpdateSettings({ fontStyle: styleId })}
                        className={`rounded-xl px-3 py-2.5 text-left border transition ${
                          active
                            ? 'bg-[var(--chat-accent)]/18 border-[var(--chat-accent)]/45 text-[#F0EDF2]'
                            : 'bg-[#F0EDF2]/[0.03] border-[#F0EDF2]/10 text-[#F0EDF2]/72 hover:bg-[#F0EDF2]/[0.06]'
                        }`}
                        style={{ fontFamily: meta.cssFamily }}
                      >
                        <span className="text-sm font-medium block">{meta.label}</span>
                        <span className="text-[11px] opacity-60">Aa Bb 123</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#F0EDF2]/78">Chat density</h3>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-[#101014]/55 border border-[#F0EDF2]/[0.08]">
                  {(['compact', 'comfortable', 'spacious'] as ChatDensity[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={settings.density === d}
                      onClick={() => onUpdateSettings({ density: d })}
                      className={`py-2 rounded-full text-xs font-medium capitalize transition ${
                        settings.density === d
                          ? 'bg-[var(--chat-out)] text-[#F0EDF2]'
                          : 'text-[#F0EDF2]/58 hover:text-[#F0EDF2]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    fontSize: DEFAULT_CHAT_SETTINGS.fontSize,
                    fontStyle: DEFAULT_CHAT_SETTINGS.fontStyle,
                    density: DEFAULT_CHAT_SETTINGS.density,
                  })
                }
                className="w-full rounded-full hub-chat-orb py-2.5 text-xs font-medium inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore default typography
              </button>
            </div>
          )}

          {section === 'notifications' && (
            <div className="divide-y divide-[#F0EDF2]/[0.07]">
              <SwitchRow
                label="Mute conversation"
                description="Silence message and call alerts for this chat."
                checked={settings.notifications.muted}
                onChange={() =>
                  onUpdateSettings({
                    notifications: {
                      ...settings.notifications,
                      muted: !settings.notifications.muted,
                    },
                  })
                }
              />
              <SwitchRow
                label="Message notifications"
                description="Notify when new messages arrive in this thread."
                checked={settings.notifications.messages}
                onChange={() =>
                  onUpdateSettings({
                    notifications: {
                      ...settings.notifications,
                      messages: !settings.notifications.messages,
                    },
                  })
                }
              />
              <SwitchRow
                label="Call notifications"
                description="Alert on incoming voice and video calls."
                checked={settings.notifications.calls}
                onChange={() =>
                  onUpdateSettings({
                    notifications: {
                      ...settings.notifications,
                      calls: !settings.notifications.calls,
                    },
                  })
                }
              />
              <SwitchRow
                label="Message previews"
                description="Show message snippet inside notification banners."
                checked={settings.notifications.previews}
                onChange={() =>
                  onUpdateSettings({
                    notifications: {
                      ...settings.notifications,
                      previews: !settings.notifications.previews,
                    },
                  })
                }
              />
              <div className="flex items-center justify-between gap-3 pt-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F0EDF2]">Notification sound</p>
                  <p className="text-xs text-[#F0EDF2]/52">Play a subtle glass chime on new messages.</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => playMessageChime()}
                    aria-label="Preview notification sound"
                    className="h-8 px-2.5 rounded-full hub-chat-orb text-[11px] inline-flex items-center gap-1"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Test
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.notifications.sound}
                    aria-label="Notification sound"
                    onClick={() =>
                      onUpdateSettings({
                        notifications: {
                          ...settings.notifications,
                          sound: !settings.notifications.sound,
                        },
                      })
                    }
                    className={`relative h-6 w-11 rounded-full transition border ${
                      settings.notifications.sound
                        ? 'bg-[var(--chat-accent)]/35 border-[var(--chat-accent)]/60'
                        : 'bg-[#F0EDF2]/10 border-[#F0EDF2]/16'
                    }`}
                  >
                    <span
                      className={`block h-4.5 w-4.5 rounded-full bg-[#F0EDF2] shadow transition-transform ${
                        settings.notifications.sound ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === 'privacy' && (
            <div className="space-y-4">
              <div className="divide-y divide-[#F0EDF2]/[0.07]">
                <SwitchRow
                  label="Read receipts"
                  description="Show Read status and double lavender checks when messages are viewed."
                  checked={settings.privacy.readReceipts}
                  onChange={() =>
                    onUpdateSettings({
                      privacy: {
                        ...settings.privacy,
                        readReceipts: !settings.privacy.readReceipts,
                      },
                    })
                  }
                />
                <SwitchRow
                  label="Online status visibility"
                  description="Display active status dot in this chat header and inbox."
                  checked={settings.privacy.onlineStatus}
                  onChange={() =>
                    onUpdateSettings({
                      privacy: {
                        ...settings.privacy,
                        onlineStatus: !settings.privacy.onlineStatus,
                      },
                    })
                  }
                />
                <SwitchRow
                  label="Typing indicator visibility"
                  description="Show animated typing dots in this conversation."
                  checked={settings.privacy.typingIndicator}
                  onChange={() =>
                    onUpdateSettings({
                      privacy: {
                        ...settings.privacy,
                        typingIndicator: !settings.privacy.typingIndicator,
                      },
                    })
                  }
                />
                <SwitchRow
                  label="Restrict conversation"
                  description="Keep this thread quiet without fully blocking the user."
                  checked={settings.privacy.restricted}
                  onChange={() =>
                    onUpdateSettings({
                      privacy: {
                        ...settings.privacy,
                        restricted: !settings.privacy.restricted,
                      },
                    })
                  }
                />
              </div>

              {/* Disappearing Messages */}
              <div className="space-y-2 pt-3 border-t border-[#F0EDF2]/[0.08]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F0EDF2]/80">
                  <Clock className="h-3.5 w-3.5 text-[var(--chat-accent)]" />
                  Disappearing messages
                </div>
                <div className="grid grid-cols-4 gap-1.5 p-1 rounded-full bg-[#101014]/55 border border-[#F0EDF2]/[0.08]">
                  {(['off', '24h', '7d', '30d'] as DisappearingDuration[]).map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      aria-pressed={settings.privacy.disappearing === dur}
                      onClick={() =>
                        onUpdateSettings({
                          privacy: { ...settings.privacy, disappearing: dur },
                        })
                      }
                      className={`py-1.5 rounded-full text-[11px] font-medium transition ${
                        settings.privacy.disappearing === dur
                          ? 'bg-[var(--chat-out)] text-[#F0EDF2]'
                          : 'text-[#F0EDF2]/55 hover:text-[#F0EDF2]'
                      }`}
                    >
                      {DISAPPEARING_LABELS[dur]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Request Routing */}
              <div className="space-y-2 pt-3 border-t border-[#F0EDF2]/[0.08]">
                <label htmlFor="chat-msg-perm" className="block text-xs font-semibold text-[#F0EDF2]/80">
                  Who can message you directly
                </label>
                <select
                  id="chat-msg-perm"
                  value={messagePermission}
                  onChange={(e) => onUpdateMessagePermission(e.target.value as MessagePermission)}
                  className="w-full rounded-xl bg-[#101014]/70 border border-[#F0EDF2]/12 px-3 py-2 text-xs text-[#F0EDF2] focus:outline-none focus:border-[var(--chat-accent)]/50"
                >
                  <option className="bg-[#101014]" value="following">People I follow only</option>
                  <option className="bg-[#101014]" value="hub_members">Followers &amp; verified Hub members</option>
                  <option className="bg-[#101014]" value="requests">Everyone (strangers routed to Requests)</option>
                </select>
              </div>

              {/* Manage Blocked Users + Actions */}
              <div className="space-y-2 pt-3 border-t border-[#F0EDF2]/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowBlocked((v) => !v)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#F0EDF2]/[0.04] hover:bg-[#F0EDF2]/[0.08] text-xs font-medium text-[#F0EDF2] transition"
                >
                  <span>Manage blocked users ({blockedUsers.length})</span>
                  <span className="text-[#F0EDF2]/50">{showBlocked ? 'Hide' : 'View'}</span>
                </button>
                {showBlocked && (
                  <div className="rounded-xl bg-[#101014]/60 border border-[#F0EDF2]/[0.08] p-3 space-y-2">
                    {blockedUsers.length === 0 ? (
                      <p className="text-xs text-[#F0EDF2]/50">No blocked users.</p>
                    ) : (
                      blockedUsers.map((u) => (
                        <div key={u.uid} className="flex items-center justify-between text-xs">
                          <span className="text-[#F0EDF2]">{u.displayName} (@{u.username})</span>
                          <button
                            type="button"
                            onClick={() => onUnblockUser(u.uid)}
                            className="text-[var(--chat-accent)] hover:underline font-medium"
                          >
                            Unblock
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onReportConversation();
                      onClose();
                    }}
                    className="rounded-xl hub-chat-orb py-2.5 text-xs font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <Flag className="h-3.5 w-3.5 text-amber-300" />
                    Report user
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onBlockUser(conversation.peerId);
                      onClose();
                    }}
                    className="rounded-xl bg-rose-500/15 hover:bg-rose-500/24 border border-rose-400/25 py-2.5 text-xs font-medium text-rose-200 inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Block user
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === 'conversation' && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F0EDF2]/45 px-1 pb-1">
                Conversation shortcuts
              </p>
              {onOpenSearch && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSearch();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl bg-[#F0EDF2]/[0.04] hover:bg-[#F0EDF2]/[0.08] border border-[#F0EDF2]/[0.07] text-xs font-medium text-[#F0EDF2] transition"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Search className="h-4 w-4 text-[var(--chat-accent)]" />
                    Search conversation
                  </span>
                  <span className="text-[#F0EDF2]/45">Find text</span>
                </button>
              )}
              {onOpenInfoTab && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenInfoTab('media');
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl bg-[#F0EDF2]/[0.04] hover:bg-[#F0EDF2]/[0.08] border border-[#F0EDF2]/[0.07] text-xs font-medium text-[#F0EDF2] transition"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <ImageIcon className="h-4 w-4 text-[var(--chat-accent)]" />
                      Shared media
                    </span>
                    <span className="text-[#F0EDF2]/50 tabular-nums">{assets.media.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenInfoTab('files');
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl bg-[#F0EDF2]/[0.04] hover:bg-[#F0EDF2]/[0.08] border border-[#F0EDF2]/[0.07] text-xs font-medium text-[#F0EDF2] transition"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-[var(--chat-accent)]" />
                      Shared files
                    </span>
                    <span className="text-[#F0EDF2]/50 tabular-nums">{assets.files.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenInfoTab('pinned');
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl bg-[#F0EDF2]/[0.04] hover:bg-[#F0EDF2]/[0.08] border border-[#F0EDF2]/[0.07] text-xs font-medium text-[#F0EDF2] transition"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Pin className="h-4 w-4 text-[var(--chat-accent)]" />
                      Pinned messages
                    </span>
                    <span className="text-[#F0EDF2]/50 tabular-nums">{assets.pinnedMessages.length}</span>
                  </button>
                </>
              )}
              {onViewProfile && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewProfile();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl bg-[#F0EDF2]/[0.04] hover:bg-[#F0EDF2]/[0.08] border border-[#F0EDF2]/[0.07] text-xs font-medium text-[#F0EDF2] transition"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <User className="h-4 w-4 text-[var(--chat-accent)]" />
                    View profile
                  </span>
                  <span className="text-[#F0EDF2]/50">@{conversation.peerUsername}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
