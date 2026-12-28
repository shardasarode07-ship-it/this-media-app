import type {
  ChatBackgroundId,
  ChatDensity,
  ChatFontStyle,
  ChatSettings,
  ChatThemeId,
  ConversationItem,
  DisappearingDuration,
  MessageAttachment,
  MessageItem,
} from '../types/hub';

export interface ChatThemePreset {
  id: ChatThemeId;
  label: string;
  description: string;
  bgBase: string;
  bgSecondary: string;
  incomingHex: string;
  outgoingHex: string;
  accentHex: string;
  amberHex: string;
  textHex: string;
  swatch: string;
}

export const CHAT_THEMES: Record<ChatThemeId, ChatThemePreset> = {
  hub_default: {
    id: 'hub_default',
    label: 'Midnight Graphite',
    description: 'Clean Midnight Navy and solid Deep Graphite bubbles with crisp Electric Cyan highlights.',
    bgBase: '#060913',
    bgSecondary: '#0E1422',
    incomingHex: '#151D30',
    outgoingHex: '#102438',
    accentHex: '#00F0FF',
    amberHex: '#8B5CF6',
    textHex: '#F3F6FC',
    swatch: 'linear-gradient(135deg, #060913 0%, #151D30 55%, #00F0FF 100%)',
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight Graphite',
    description: 'Ultra-clean solid Deep Graphite and Midnight Navy with Electric Cyan accents.',
    bgBase: '#060913',
    bgSecondary: '#0E1422',
    incomingHex: '#151D30',
    outgoingHex: '#102438',
    accentHex: '#00F0FF',
    amberHex: '#8B5CF6',
    textHex: '#F3F6FC',
    swatch: 'linear-gradient(135deg, #060913 0%, #151D30 52%, #00F0FF 100%)',
  },
  violet_mist: {
    id: 'violet_mist',
    label: 'Violet Mist',
    description: 'Layered dusk plum and soft iris glass.',
    bgBase: '#120E18',
    bgSecondary: '#1C1626',
    incomingHex: '#362D42',
    outgoingHex: '#4B3960',
    accentHex: '#C5B0EB',
    amberHex: '#7E5E68',
    textHex: '#F4EFF7',
    swatch: 'linear-gradient(135deg, #120E18 0%, #4B3960 60%, #C5B0EB 100%)',
  },
  ice_crystal: {
    id: 'ice_crystal',
    label: 'Ice Crystal',
    description: 'Muted frosted slate with calm ice-blue sheen.',
    bgBase: '#0D131C',
    bgSecondary: '#141D29',
    incomingHex: '#25313F',
    outgoingHex: '#213B4F',
    accentHex: '#8CC9E6',
    amberHex: '#6C737E',
    textHex: '#EFF4F8',
    swatch: 'linear-gradient(135deg, #0D131C 0%, #213B4F 58%, #8CC9E6 100%)',
  },
  aurora: {
    id: 'aurora',
    label: 'Aurora',
    description: 'Subtle teal-to-violet atmospheric twilight glass.',
    bgBase: '#0D1117',
    bgSecondary: '#151A26',
    incomingHex: '#272E3B',
    outgoingHex: '#2D3A4F',
    accentHex: '#9AC8D8',
    amberHex: '#7A6482',
    textHex: '#F0F2F6',
    swatch: 'linear-gradient(135deg, #0D1117 0%, #2D3A4F 50%, #7A6482 100%)',
  },
  minimal_black: {
    id: 'minimal_black',
    label: 'Minimal Black',
    description: 'True monochrome obsidian with whisper-thin hairline borders.',
    bgBase: '#070709',
    bgSecondary: '#0E0E12',
    incomingHex: '#222227',
    outgoingHex: '#2E2C34',
    accentHex: '#D0CAD8',
    amberHex: '#595450',
    textHex: '#F3F2F5',
    swatch: 'linear-gradient(135deg, #070709 0%, #222227 60%, #D0CAD8 100%)',
  },
  custom: {
    id: 'custom',
    label: 'Custom Theme',
    description: 'Dial in your own bubble, accent, blur, and glass settings.',
    bgBase: '#101014',
    bgSecondary: '#17151D',
    incomingHex: '#35313B',
    outgoingHex: '#393044',
    accentHex: '#A99BCB',
    amberHex: '#78604E',
    textHex: '#F0EDF2',
    swatch: 'conic-gradient(from 45deg, #393044, #A99BCB, #78604E, #213B4F, #393044)',
  },
};

export const CHAT_THEME_ORDER: ChatThemeId[] = [
  'hub_default',
  'midnight',
  'violet_mist',
  'ice_crystal',
  'aurora',
  'minimal_black',
  'custom',
];

export interface ChatBackgroundOption {
  id: Exclude<ChatBackgroundId, 'custom_image'>;
  label: string;
  category: 'built_in' | 'gradient' | 'texture';
  preview: string;
  cssOverlay: string;
}

export const CHAT_BACKGROUNDS: ChatBackgroundOption[] = [
  {
    id: 'default',
    label: 'Default Smoke',
    category: 'built_in',
    preview: 'linear-gradient(180deg, #17151D 0%, #101014 100%)',
    cssOverlay: 'none',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    category: 'built_in',
    preview: '#09090C',
    cssOverlay: 'linear-gradient(180deg, rgba(6,6,9,0.52) 0%, rgba(4,4,6,0.68) 100%)',
  },
  {
    id: 'vignette',
    label: 'Soft Vignette',
    category: 'built_in',
    preview: 'radial-gradient(circle, #272330 0%, #0D0C10 100%)',
    cssOverlay: 'radial-gradient(circle at 50% 40%, rgba(169,155,203,0.06) 0%, rgba(5,5,8,0.58) 100%)',
  },
  {
    id: 'grid',
    label: 'Hairline Grid',
    category: 'built_in',
    preview: 'repeating-linear-gradient(90deg, rgba(240,237,242,0.08) 0 1px, transparent 1px 22px), #131218',
    cssOverlay:
      'linear-gradient(rgba(240,237,242,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(240,237,242,0.03) 1px, transparent 1px)',
  },
  {
    id: 'plum_gradient',
    label: 'Charcoal Plum',
    category: 'gradient',
    preview: 'linear-gradient(155deg, #271E34 0%, #101014 55%, #2B211E 100%)',
    cssOverlay: 'linear-gradient(155deg, rgba(72,50,96,0.34) 0%, rgba(16,16,20,0.08) 52%, rgba(120,96,78,0.22) 100%)',
  },
  {
    id: 'dusk_gradient',
    label: 'Warm Dusk',
    category: 'gradient',
    preview: 'linear-gradient(155deg, #2E2326 0%, #14121A 60%, #4A3932 100%)',
    cssOverlay: 'linear-gradient(155deg, rgba(120,86,72,0.28) 0%, rgba(20,18,26,0.06) 55%, rgba(92,70,96,0.24) 100%)',
  },
  {
    id: 'ocean_gradient',
    label: 'Slate Tide',
    category: 'gradient',
    preview: 'linear-gradient(155deg, #162433 0%, #0E1016 58%, #212033 100%)',
    cssOverlay: 'linear-gradient(155deg, rgba(36,78,108,0.30) 0%, rgba(14,16,22,0.08) 55%, rgba(57,48,88,0.28) 100%)',
  },
  {
    id: 'rose_gradient',
    label: 'Muted Mauve',
    category: 'gradient',
    preview: 'linear-gradient(155deg, #32212E 0%, #121118 55%, #292238 100%)',
    cssOverlay: 'linear-gradient(155deg, rgba(126,76,102,0.26) 0%, rgba(18,17,24,0.08) 58%, rgba(72,56,104,0.26) 100%)',
  },
  {
    id: 'frost_texture',
    label: 'Smooth Frost',
    category: 'texture',
    preview: 'radial-gradient(ellipse at 20% 20%, rgba(240,237,242,0.22), #15141C 68%)',
    cssOverlay:
      'radial-gradient(90% 45% at 15% 10%, rgba(240,237,242,0.09) 0%, transparent 65%), radial-gradient(80% 45% at 85% 90%, rgba(169,155,203,0.10) 0%, transparent 65%)',
  },
  {
    id: 'grain_texture',
    label: 'Satin Sheen',
    category: 'texture',
    preview: 'repeating-linear-gradient(135deg, rgba(240,237,242,0.07) 0 2px, transparent 2px 10px), #16141C',
    cssOverlay: 'repeating-linear-gradient(135deg, rgba(240,237,242,0.025) 0 1px, transparent 1px 12px)',
  },
  {
    id: 'prism_texture',
    label: 'Prism Haze',
    category: 'texture',
    preview: 'linear-gradient(125deg, #1E182B 0%, #1A2736 50%, #2C2122 100%)',
    cssOverlay:
      'radial-gradient(60% 50% at 12% 18%, rgba(169,155,203,0.16) 0%, transparent 70%), radial-gradient(50% 45% at 88% 22%, rgba(120,164,196,0.12) 0%, transparent 70%), radial-gradient(60% 50% at 75% 88%, rgba(120,96,78,0.16) 0%, transparent 70%)',
  },
  {
    id: 'satin_texture',
    label: 'Velvet Wave',
    category: 'texture',
    preview: 'radial-gradient(circle at 80% 20%, rgba(169,155,203,0.22), #101014 60%)',
    cssOverlay:
      'radial-gradient(75% 40% at 0% 50%, rgba(120,96,78,0.14) 0%, transparent 65%), radial-gradient(65% 40% at 100% 35%, rgba(169,155,203,0.14) 0%, transparent 65%)',
  },
];

export const CHAT_FONT_STYLES: Record<ChatFontStyle, { label: string; cssFamily: string }> = {
  dm_sans: { label: 'DM Sans', cssFamily: '"DM Sans", ui-sans-serif, system-ui, sans-serif' },
  bricolage: { label: 'Bricolage', cssFamily: '"Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif' },
  system: { label: 'System Clean', cssFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif' },
  mono: { label: 'Mono Code', cssFamily: '"JetBrains Mono", ui-monospace, monospace' },
};

export const DISAPPEARING_LABELS: Record<DisappearingDuration, string> = {
  off: 'Off',
  '24h': '24 hours',
  '7d': '7 days',
  '30d': '30 days',
};

export function disappearingDurationToMs(duration: DisappearingDuration): number | null {
  switch (duration) {
    case '24h':
      return 24 * 60 * 60 * 1000;
    case '7d':
      return 7 * 24 * 60 * 60 * 1000;
    case '30d':
      return 30 * 24 * 60 * 60 * 1000;
    default:
      return null;
  }
}

export const DEFAULT_CHAT_SETTINGS: ChatSettings = {
  themeId: 'midnight',
  backgroundId: 'default',
  glassTransparency: 0.99,
  bubbleTransparency: 0.99,
  blurIntensity: 0,
  borderIntensity: 0.08,
  glowIntensity: 0,
  ambientLighting: false,
  bubbleRoundness: 16,
  fontSize: 14,
  fontStyle: 'dm_sans',
  density: 'comfortable',
  notifications: {
    muted: false,
    messages: true,
    calls: true,
    previews: true,
    sound: true,
  },
  privacy: {
    readReceipts: true,
    onlineStatus: true,
    typingIndicator: true,
    restricted: false,
    disappearing: 'off',
  },
};

export function mergeChatSettings(partial?: Partial<ChatSettings>): ChatSettings {
  if (!partial) return { ...DEFAULT_CHAT_SETTINGS, notifications: { ...DEFAULT_CHAT_SETTINGS.notifications }, privacy: { ...DEFAULT_CHAT_SETTINGS.privacy } };
  return {
    ...DEFAULT_CHAT_SETTINGS,
    ...partial,
    notifications: {
      ...DEFAULT_CHAT_SETTINGS.notifications,
      ...(partial.notifications ?? {}),
    },
    privacy: {
      ...DEFAULT_CHAT_SETTINGS.privacy,
      ...(partial.privacy ?? {}),
    },
  };
}

export function hexToRgbTuple(hex: string | undefined, fallback: string): string {
  if (!hex) return fallback;
  const cleaned = hex.trim().replace(/^#/, '');
  const expanded =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) return fallback;
  const r = parseInt(expanded.slice(0, 2), 16);
  const g = parseInt(expanded.slice(2, 4), 16);
  const b = parseInt(expanded.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function clamp(num: number, min: number, max: number): number {
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, num));
}

export function getDensityGapPx(density: ChatDensity): string {
  switch (density) {
    case 'compact':
      return '6px';
    case 'spacious':
      return '16px';
    default:
      return '10px';
  }
}

export function getDensityPadding(density: ChatDensity): string {
  switch (density) {
    case 'compact':
      return '6px 12px';
    case 'spacious':
      return '12px 16px';
    default:
      return '9px 14px';
  }
}

export function isSafeBgImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (/[\r\n\u0000]/.test(trimmed)) return false;
  if (trimmed.startsWith('blob:')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function escapeCssUrl(url: string): string {
  return url
    .trim()
    .replace(/[\r\n\u0000]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/'/g, "\\'")
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29');
}

export function buildChatStyleVars(rawSettings?: Partial<ChatSettings>): Record<string, string> {
  const s = mergeChatSettings(rawSettings);
  const theme = CHAT_THEMES[s.themeId] ?? CHAT_THEMES.midnight;

  const bgRgb = hexToRgbTuple(theme.bgBase, '16, 16, 20');
  const bg2Rgb = hexToRgbTuple(theme.bgSecondary, '23, 21, 29');
  const inHex = s.incomingColor || theme.incomingHex;
  const outHex = s.outgoingColor || theme.outgoingHex;
  const accentHex = s.accentColor || theme.accentHex;
  const inRgb = hexToRgbTuple(inHex, '53, 49, 59');
  const outRgb = hexToRgbTuple(outHex, '57, 48, 68');
  const accentRgb = hexToRgbTuple(accentHex, '169, 155, 203');
  const amberRgb = hexToRgbTuple(theme.amberHex, '120, 96, 78');

  const surfaceAlpha = clamp(s.glassTransparency, 0.35, 0.99);
  const bubbleAlpha = clamp(s.bubbleTransparency, 0.35, 0.99);
  const blurPx = Math.round(clamp(s.blurIntensity, 0, 36));
  const borderAlpha = clamp(s.borderIntensity, 0, 0.45);
  const glowAlpha = clamp(s.glowIntensity, 0, 0.4);
  const roundPx = Math.round(clamp(s.bubbleRoundness, 8, 28));
  const fontPx = Math.round(clamp(s.fontSize, 12, 18));
  const ambientFactor = s.ambientLighting ? 1 : 0;

  const fontMeta = CHAT_FONT_STYLES[s.fontStyle] ?? CHAT_FONT_STYLES.dm_sans;

  const vars: Record<string, string> = {
    '--chat-bg': theme.bgBase,
    '--chat-bg-2': theme.bgSecondary,
    '--chat-bg-rgb': bgRgb,
    '--chat-bg-2-rgb': bg2Rgb,
    '--chat-in': inHex,
    '--chat-in-rgb': inRgb,
    '--chat-out': outHex,
    '--chat-out-rgb': outRgb,
    '--chat-accent': accentHex,
    '--chat-accent-rgb': accentRgb,
    '--chat-amber-rgb': amberRgb,
    '--chat-text': theme.textHex,
    '--chat-surface-alpha': surfaceAlpha.toFixed(2),
    '--chat-bubble-alpha': bubbleAlpha.toFixed(2),
    '--chat-blur': `${blurPx}px`,
    '--chat-border-alpha': borderAlpha.toFixed(2),
    '--chat-glow-alpha': glowAlpha.toFixed(2),
    '--chat-ambient-alpha': ambientFactor.toFixed(0),
    '--chat-radius': `${roundPx}px`,
    '--chat-font-size': `${fontPx}px`,
    '--chat-font-family': fontMeta.cssFamily,
    '--chat-density-gap': getDensityGapPx(s.density),
    '--chat-bubble-pad': getDensityPadding(s.density),
  };

  // Resolve background layer
  if (s.backgroundId === 'custom_image' && isSafeBgImageUrl(s.customBackgroundUrl)) {
    const safeEscaped = escapeCssUrl(s.customBackgroundUrl!);
    vars['--chat-bg-image'] = `linear-gradient(180deg, rgba(${bgRgb}, 0.56) 0%, rgba(${bgRgb}, 0.72) 100%), url("${safeEscaped}")`;
    vars['--chat-bg-size'] = 'cover';
  } else {
    const preset = CHAT_BACKGROUNDS.find((b) => b.id === s.backgroundId);
    if (preset && preset.cssOverlay !== 'none') {
      vars['--chat-bg-image'] = preset.cssOverlay;
      vars['--chat-bg-size'] = preset.id === 'grid' ? '28px 28px' : 'cover';
    } else {
      vars['--chat-bg-image'] = 'none';
      vars['--chat-bg-size'] = 'cover';
    }
  }

  return vars;
}

export function extractUrlsFromText(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/gi);
  if (!matches) return [];
  return matches.filter((u) => {
    try {
      const parsed = new URL(u);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  });
}

export interface ConversationAssets {
  media: MessageAttachment[];
  files: MessageAttachment[];
  links: Array<{ url: string; messageId: string; createdAtMs: number; senderId: string }>;
  pinnedMessages: MessageItem[];
  savedMessages: MessageItem[];
}

export function extractConversationAssets(messages: MessageItem[]): ConversationAssets {
  const media: MessageAttachment[] = [];
  const files: MessageAttachment[] = [];
  const links: Array<{ url: string; messageId: string; createdAtMs: number; senderId: string }> = [];
  const pinnedMessages: MessageItem[] = [];
  const savedMessages: MessageItem[] = [];

  for (const m of messages) {
    if (m.pinned) pinnedMessages.push(m);
    if (m.saved) savedMessages.push(m);
    for (const att of m.attachments ?? []) {
      if (att.kind === 'image' || att.kind === 'video') media.push(att);
      else files.push(att);
    }
    for (const url of extractUrlsFromText(m.text)) {
      links.push({ url, messageId: m.id, createdAtMs: m.createdAtMs, senderId: m.senderId });
    }
  }

  return {
    media: media.reverse(),
    files: files.reverse(),
    links: links.reverse(),
    pinnedMessages: pinnedMessages.reverse(),
    savedMessages: savedMessages.reverse(),
  };
}

export function filterActiveMessages(messages: MessageItem[], nowMs: number = Date.now()): MessageItem[] {
  return messages.filter((m) => (typeof m.expiresAtMs === 'number' ? m.expiresAtMs > nowMs : true));
}

export type InboxFilter = 'all' | 'unread' | 'pinned' | 'archived' | 'requests';

export function filterAndSortConversations(
  conversations: ConversationItem[],
  filter: InboxFilter,
  rawQuery: string,
): ConversationItem[] {
  const q = rawQuery.trim().toLowerCase();

  let list = conversations.filter((c) => {
    if (c.status === 'declined') return false;
    if (filter === 'requests') return c.status === 'request';
    if (filter === 'archived') return Boolean(c.archived) && c.status === 'active';
    if (c.archived) return false;
    if (c.status !== 'active') return false;
    if (filter === 'unread') return c.unreadCount > 0;
    if (filter === 'pinned') return Boolean(c.pinned);
    return true;
  });

  if (q) {
    list = list.filter(
      (c) =>
        c.peerName.toLowerCase().includes(q) ||
        c.peerUsername.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q)),
    );
  }

  return [...list].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return b.updatedAtMs - a.updatedAtMs;
  });
}

export function playMessageChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
    osc.onended = () => void ctx.close();
  } catch {
    // Ignore autoplay/Web Audio restrictions
  }
}
