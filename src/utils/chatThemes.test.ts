import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAT_THEME_ORDER,
  DEFAULT_CHAT_SETTINGS,
  buildChatStyleVars,
  disappearingDurationToMs,
  escapeCssUrl,
  extractConversationAssets,
  extractUrlsFromText,
  filterActiveMessages,
  filterAndSortConversations,
  hexToRgbTuple,
  isSafeBgImageUrl,
  mergeChatSettings,
} from './chatThemes';
import type { ConversationItem, MessageItem } from '../types/hub';

test('chat themes define all 7 presets and produce real CSS custom properties', () => {
  assert.deepEqual(CHAT_THEME_ORDER, [
    'hub_default',
    'midnight',
    'violet_mist',
    'ice_crystal',
    'aurora',
    'minimal_black',
    'custom',
  ]);

  const vars = buildChatStyleVars({
    ...DEFAULT_CHAT_SETTINGS,
    themeId: 'violet_mist',
    glassTransparency: 0.72,
    bubbleTransparency: 0.65,
    blurIntensity: 28,
    borderIntensity: 0.22,
    glowIntensity: 0.18,
    ambientLighting: false,
    bubbleRoundness: 24,
    fontSize: 16,
    fontStyle: 'bricolage',
    density: 'spacious',
    outgoingColor: '#553377',
    backgroundId: 'plum_gradient',
  });

  assert.equal(vars['--chat-surface-alpha'], '0.72');
  assert.equal(vars['--chat-bubble-alpha'], '0.65');
  assert.equal(vars['--chat-blur'], '28px');
  assert.equal(vars['--chat-border-alpha'], '0.22');
  assert.equal(vars['--chat-glow-alpha'], '0.18');
  assert.equal(vars['--chat-ambient-alpha'], '0');
  assert.equal(vars['--chat-radius'], '24px');
  assert.equal(vars['--chat-font-size'], '16px');
  assert.match(vars['--chat-font-family'], /Bricolage/);
  assert.equal(vars['--chat-density-gap'], '16px');
  assert.equal(vars['--chat-out-rgb'], '85, 51, 119');
  assert.notEqual(vars['--chat-bg-image'], 'none');
});

test('chat style vars clamp extremes and block unsafe background URLs', () => {
  assert.equal(hexToRgbTuple('#abc', '0, 0, 0'), '170, 187, 204');
  assert.equal(hexToRgbTuple('invalid', '1, 2, 3'), '1, 2, 3');
  assert.equal(isSafeBgImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeBgImageUrl('data:text/html,<svg/>'), false);
  assert.equal(isSafeBgImageUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeBgImageUrl('data:image/png;base64,iVBOR'), true);
  assert.equal(isSafeBgImageUrl('https://example.com/bg.jpg'), true);
  assert.equal(escapeCssUrl('https://example.com/a"b\'c\\d\ne.jpg'), `https://example.com/a\\"b\\'c\\\\de.jpg`);

  const vars = buildChatStyleVars({
    ...DEFAULT_CHAT_SETTINGS,
    backgroundId: 'custom_image',
    customBackgroundUrl: 'javascript:alert(1)',
    blurIntensity: 999,
    fontSize: 4,
    bubbleRoundness: 100,
  });
  assert.equal(vars['--chat-bg-image'], 'none');
  assert.equal(vars['--chat-blur'], '36px');
  assert.equal(vars['--chat-font-size'], '12px');
  assert.equal(vars['--chat-radius'], '28px');

  const merged = mergeChatSettings({ notifications: { ...DEFAULT_CHAT_SETTINGS.notifications, muted: true } });
  assert.equal(merged.notifications.muted, true);
  assert.equal(merged.privacy.readReceipts, true);
});

test('disappearing messages filter expired entries accurately', () => {
  const now = 1_800_000_000_000;
  assert.equal(disappearingDurationToMs('off'), null);
  assert.equal(disappearingDurationToMs('24h'), 86_400_000);
  assert.equal(disappearingDurationToMs('7d'), 7 * 86_400_000);

  const msgs: MessageItem[] = [
    { id: 'keep', senderId: 'u1', text: 'Forever', createdAtMs: now - 10_000 },
    { id: 'fresh', senderId: 'u1', text: 'Soon', createdAtMs: now - 5_000, expiresAtMs: now + 5_000 },
    { id: 'gone', senderId: 'u1', text: 'Expired', createdAtMs: now - 90_000, expiresAtMs: now - 1 },
  ];
  assert.deepEqual(filterActiveMessages(msgs, now).map((m) => m.id), ['keep', 'fresh']);
});

test('conversation assets extract media, files, safe URLs, pinned, and saved messages', () => {
  assert.deepEqual(extractUrlsFromText('Check https://example.com/a and ftp://bad'), ['https://example.com/a']);

  const msgs: MessageItem[] = [
    {
      id: 'm1',
      senderId: 'u1',
      text: 'Notes here https://hub.example.edu/plan',
      createdAtMs: 1000,
      pinned: true,
      attachments: [
        { id: 'a1', kind: 'image', name: 'shot.jpg', url: 'https://example.com/1.jpg' },
        { id: 'a2', kind: 'file', name: 'brief.pdf', url: 'https://example.com/brief.pdf' },
      ],
    },
    {
      id: 'm2',
      senderId: 'u2',
      text: 'Saved quote',
      createdAtMs: 2000,
      saved: true,
    },
  ];
  const assets = extractConversationAssets(msgs);
  assert.equal(assets.media.length, 1);
  assert.equal(assets.files.length, 1);
  assert.equal(assets.links.length, 1);
  assert.equal(assets.pinnedMessages[0].id, 'm1');
  assert.equal(assets.savedMessages[0].id, 'm2');
});

test('inbox filter and sort prioritize pinned threads and respect unread/archived/requests', () => {
  const mk = (overrides: Partial<ConversationItem>): ConversationItem => ({
    id: 'c',
    peerId: 'p',
    peerName: 'Peer',
    peerUsername: 'peer',
    peerInitials: 'PR',
    peerTone: 'from-slate-700 to-slate-800',
    status: 'active',
    unreadCount: 0,
    lastMessage: 'Hello',
    updatedAtMs: 100,
    messages: [],
    ...overrides,
  });

  const convs: ConversationItem[] = [
    mk({ id: 'newer', peerName: 'Devon', updatedAtMs: 500 }),
    mk({ id: 'pinned-old', peerName: 'Maya', pinned: true, unreadCount: 2, updatedAtMs: 100 }),
    mk({ id: 'arch', peerName: 'Priya', archived: true, updatedAtMs: 900 }),
    mk({ id: 'req', peerName: 'Elena', status: 'request', unreadCount: 1, updatedAtMs: 800 }),
  ];

  assert.deepEqual(filterAndSortConversations(convs, 'all', '').map((c) => c.id), ['pinned-old', 'newer']);
  assert.deepEqual(filterAndSortConversations(convs, 'unread', '').map((c) => c.id), ['pinned-old']);
  assert.deepEqual(filterAndSortConversations(convs, 'pinned', '').map((c) => c.id), ['pinned-old']);
  assert.deepEqual(filterAndSortConversations(convs, 'archived', '').map((c) => c.id), ['arch']);
  assert.deepEqual(filterAndSortConversations(convs, 'requests', '').map((c) => c.id), ['req']);
  assert.deepEqual(filterAndSortConversations(convs, 'all', 'devon').map((c) => c.id), ['newer']);
});
