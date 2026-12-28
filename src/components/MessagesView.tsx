import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Ban,
  Bell,
  BellOff,
  Check,
  ChevronRight,
  Clock,
  Flag,
  Image as ImageIcon,
  MailOpen,
  MessageCircle,
  MoreHorizontal,
  MoreVertical,
  Music,
  Phone,
  Pin,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  User,
  Video,
  X,
} from 'lucide-react';
import type {
  ChatReactionEmoji,
  ChatSettings,
  ConversationItem,
  MessageAttachment,
  MessageItem,
  MessagePermission,
  MessageReplyRef,
  NoteItem,
  UserProfile,
  VoiceMessageData,
} from '../types/hub';
import {
  CHAT_THEMES,
  DISAPPEARING_LABELS,
  buildChatStyleVars,
  filterActiveMessages,
  filterAndSortConversations,
  mergeChatSettings,
  type InboxFilter,
} from '../utils/chatThemes';
import {
  formatChatDateSeparator,
  formatRelativeTime,
  shouldShowDateSeparator,
} from '../utils/hubLogic';
import { ChatCallModal } from './ChatCallModal';
import { ChatComposer } from './ChatComposer';
import { ChatForwardModal } from './ChatForwardModal';
import { ChatInfoSheet } from './ChatInfoSheet';
import { ChatLightbox } from './ChatLightbox';
import { ChatMessageBubble } from './ChatMessageBubble';
import {
  ChatSettingsModal,
  type ChatSettingsSection,
} from './ChatSettingsModal';
import { Avatar } from './GlassUI';
import { ChamferButton, MicroLabel, PrecisionTileButton } from './GeometricControls';
import { NotesTray } from './NotesTray';

interface MessagesViewProps {
  me: UserProfile;
  myNote: NoteItem | null;
  notes: NoteItem[];
  conversations: ConversationItem[];
  blockedUsers: UserProfile[];
  messagePermission: MessagePermission;
  initialConversationId: string | null;
  typingPeerId?: string | null;
  showActivityStatus?: boolean;
  globalReadReceipts?: boolean;
  onBack: () => void;
  onSendMessage: (
    conversationId: string,
    payload: { text: string; attachments?: MessageAttachment[]; replyTo?: MessageReplyRef },
  ) => void;
  onSendVoice: (
    conversationId: string,
    voice: VoiceMessageData,
    replyTo?: MessageReplyRef,
  ) => void;
  onEditMessage: (conversationId: string, messageId: string, nextText: string) => void;
  onForwardMessage: (sourceConvId: string, targetConvId: string, message: MessageItem) => void;
  onTogglePinMessage: (conversationId: string, messageId: string) => void;
  onToggleSaveMessage: (conversationId: string, messageId: string) => void;
  onToggleReaction: (
    conversationId: string,
    messageId: string,
    emoji: ChatReactionEmoji,
  ) => void;
  onDeleteMessage: (conversationId: string, messageId: string) => void;
  onRespondRequest: (conversationId: string, action: 'accept' | 'decline') => void;
  onUpdateConversationMeta: (
    conversationId: string,
    patch: Partial<Pick<ConversationItem, 'pinned' | 'archived' | 'muted' | 'unreadCount'>>,
  ) => void;
  onUpdateChatSettings: (conversationId: string, patch: Partial<ChatSettings>) => void;
  onResetChatSettings: (conversationId: string) => void;
  onUpdateMessagePermission: (perm: MessagePermission) => void;
  onReportConversation: (conversationId: string, peerName: string) => void;
  onBlockUser: (userId: string) => void;
  onUnblockUser: (userId: string) => void;
  onOpenProfile?: (userId: string) => void;
  onOpenNoteComposer: () => void;
  onViewNote: (note: NoteItem) => void;
  onNotify?: (message: string) => void;
}

const INBOX_FILTER_LABELS: Array<{ id: InboxFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'archived', label: 'Archived' },
  { id: 'requests', label: 'Requests' },
];

export const MessagesView: React.FC<MessagesViewProps> = ({
  me,
  myNote,
  notes,
  conversations,
  blockedUsers,
  messagePermission,
  initialConversationId,
  typingPeerId = null,
  showActivityStatus = true,
  globalReadReceipts = true,
  onBack,
  onSendMessage,
  onSendVoice,
  onEditMessage,
  onForwardMessage,
  onTogglePinMessage,
  onToggleSaveMessage,
  onToggleReaction,
  onDeleteMessage,
  onRespondRequest,
  onUpdateConversationMeta,
  onUpdateChatSettings,
  onResetChatSettings,
  onUpdateMessagePermission,
  onReportConversation,
  onBlockUser,
  onUnblockUser,
  onOpenProfile,
  onOpenNoteComposer,
  onViewNote,
  onNotify,
}) => {
  const myId = me.uid;
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>('all');
  const [inboxQuery, setInboxQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(initialConversationId);
  const [replyTo, setReplyTo] = useState<MessageReplyRef | null>(null);
  const [editingMessage, setEditingMessage] = useState<MessageItem | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [manageExpanded, setManageExpanded] = useState(false);
  const [rowMenuId, setRowMenuId] = useState<string | null>(null);
  const [showCustomCard, setShowCustomCard] = useState(false);
  const [settingsModalSection, setSettingsModalSection] = useState<ChatSettingsSection | null>(null);
  const [infoSheetTab, setInfoSheetTab] = useState<'media' | 'links' | 'files' | 'pinned' | 'saved' | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [threadQuery, setThreadQuery] = useState('');
  const [forwardState, setForwardState] = useState<{ mode: 'forward' | 'share'; message: MessageItem } | null>(null);
  const [callMode, setCallMode] = useState<'voice' | 'video' | null>(null);
  const [lightboxAttachment, setLightboxAttachment] = useState<MessageAttachment | null>(null);
  const [pinnedCursor, setPinnedCursor] = useState(0);

  const streamRef = useRef<HTMLDivElement | null>(null);
  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;

  useEffect(() => {
    setActiveId(initialConversationId);
    setReplyTo(null);
    setEditingMessage(null);
    setMenuOpen(false);
    setManageExpanded(false);
    setShowCustomCard(false);
    setSearchOpen(false);
    setThreadQuery('');
    setPinnedCursor(0);
    if (initialConversationId) {
      const target = conversationsRef.current.find((c) => c.id === initialConversationId);
      if (target?.status === 'request') setInboxFilter('requests');
      else if (target?.archived) setInboxFilter('archived');
      else if (target?.status === 'active') setInboxFilter('all');
    }
  }, [initialConversationId]);

  const filterCounts = useMemo(() => {
    const active = conversations.filter((c) => c.status === 'active' && !c.archived);
    return {
      all: active.length,
      unread: active.filter((c) => c.unreadCount > 0).length,
      pinned: active.filter((c) => Boolean(c.pinned)).length,
      archived: conversations.filter((c) => c.status === 'active' && Boolean(c.archived)).length,
      requests: conversations.filter((c) => c.status === 'request').length,
    };
  }, [conversations]);

  const displayedList = useMemo(
    () => filterAndSortConversations(conversations, inboxFilter, inboxQuery),
    [conversations, inboxFilter, inboxQuery],
  );

  const activeConversation = conversations.find((c) => c.id === activeId) || null;
  const activeSettings = useMemo(
    () => mergeChatSettings(activeConversation?.settings),
    [activeConversation?.settings],
  );
  const activeMessages = useMemo(
    () => (activeConversation ? filterActiveMessages(activeConversation.messages) : []),
    [activeConversation],
  );
  const visibleMessages = useMemo(() => {
    const q = threadQuery.trim().toLowerCase();
    if (!q) return activeMessages;
    return activeMessages.filter(
      (m) =>
        m.text.toLowerCase().includes(q) ||
        m.attachments?.some((a) => a.name.toLowerCase().includes(q)),
    );
  }, [activeMessages, threadQuery]);

  const pinnedMessages = useMemo(
    () => activeMessages.filter((m) => m.pinned),
    [activeMessages],
  );

  const latestOutgoingId = useMemo(() => {
    for (let i = visibleMessages.length - 1; i >= 0; i -= 1) {
      if (visibleMessages[i].senderId === myId) return visibleMessages[i].id;
    }
    return null;
  }, [visibleMessages, myId]);

  const isPeerTyping = Boolean(
    activeConversation &&
      typingPeerId === activeConversation.peerId &&
      activeSettings.privacy.typingIndicator,
  );

  // Pin scroll to newest message when switching thread, sending, or opening customization card
  useEffect(() => {
    if (!activeConversation || searchOpen) return;
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [activeConversation?.id, activeMessages.length, isPeerTyping, searchOpen, showCustomCard]);

  // Close menus on Escape or outside click (rowMenuId)
  useEffect(() => {
    if (!menuOpen && !rowMenuId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setManageExpanded(false);
        setRowMenuId(null);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (rowMenuId && !(e.target as HTMLElement)?.closest('[data-row-menu="true"]')) {
        setRowMenuId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen, rowMenuId]);

  const handleOpenConversation = (conv: ConversationItem) => {
    setActiveId(conv.id);
    setReplyTo(null);
    setEditingMessage(null);
    setMenuOpen(false);
    setManageExpanded(false);
    setRowMenuId(null);
    setSearchOpen(false);
    setThreadQuery('');
    setPinnedCursor(0);
    if (conv.unreadCount > 0 && conv.status === 'active') {
      onUpdateConversationMeta(conv.id, { unreadCount: 0 });
    }
  };

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify?.('Message copied.');
    } catch {
      onNotify?.('Could not copy message.');
    }
  };

  const renderThread = (conv: ConversationItem) => {
    const isRequest = conv.status === 'request';
    const settings = activeSettings;
    const themePreset = CHAT_THEMES[settings.themeId] || CHAT_THEMES.hub_default;
    const peerNote = notes.find((n) => n.authorId === conv.peerId);
    const peerMusicStatus = peerNote?.music
      ? `${peerNote.music.title} · ${peerNote.music.artist}`
      : undefined;
    const styleVars = buildChatStyleVars(settings) as React.CSSProperties;
    const activePinned = pinnedMessages.length
      ? pinnedMessages[pinnedCursor % pinnedMessages.length]
      : null;

    return (
      <div
        style={styleVars}
        className="hub-chat-shell fixed inset-0 z-[55] h-[100dvh] rounded-none border-0 md:static md:inset-auto md:z-auto md:h-[clamp(440px,calc(100dvh-340px),650px)] md:rounded-[30px] md:border flex flex-col overflow-hidden"
        aria-label={`Chat with ${conv.peerName}`}
      >
        {/* Top Bar inside chat card: HUB Chat + Customization Gear (selective liquid glass) */}
        <div className="relative z-20 hub-glass-chrome px-4 pt-[max(0.65rem,env(safe-area-inset-top))] pb-2 flex items-center justify-between border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="font-[var(--font-display)] text-[15px] font-bold tracking-[-0.02em] text-[#F3F6FC]">
              HUB Chat
            </span>
            {settings.privacy.disappearing !== 'off' && (
              <span
                className="inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] border border-white/[0.1] bg-[#141B2D]"
                style={{ color: 'var(--chat-accent)' }}
                title={`Disappearing messages: ${DISAPPEARING_LABELS[settings.privacy.disappearing]}`}
              >
                <Clock className="h-2.5 w-2.5" />
                {DISAPPEARING_LABELS[settings.privacy.disappearing]}
              </span>
            )}
            {conv.muted && (
              <BellOff
                className="h-3.5 w-3.5 text-[#8E9BB0]"
                aria-label="Notifications muted"
              />
            )}
          </div>
          <PrecisionTileButton
            compact
            active={showCustomCard}
            tone="cyan"
            shape="square"
            onClick={() => setShowCustomCard((v) => !v)}
            aria-label="Chat customization"
            aria-pressed={showCustomCard}
            className="text-[#8E9BB0] hover:text-[#F3F6FC]"
          >
            <Settings className="h-4 w-4" />
          </PrecisionTileButton>
        </div>

        {/* Fixed Translucent Sub-Header */}
        <header className="hub-chat-header relative z-20 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2.5 shrink-0">
          {/* LEFT: Back arrow + Avatar + Online indicator */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <PrecisionTileButton
              compact
              tone="neutral"
              shape="square"
              onClick={() => {
                setActiveId(null);
                setReplyTo(null);
                setEditingMessage(null);
                setMenuOpen(false);
                setShowCustomCard(false);
              }}
              aria-label="Back to messages"
              className="text-[#F3F6FC] shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </PrecisionTileButton>

            <button
              type="button"
              onClick={() => setInfoSheetTab('media')}
              aria-label={`Open chat info for ${conv.peerName}`}
              className="flex items-center gap-2.5 min-w-0 text-left group"
            >
              <div className="relative shrink-0">
                <Avatar
                  initials={conv.peerInitials}
                  tone={conv.peerTone}
                  alt={conv.peerName}
                  size="sm"
                />
                {conv.peerOnline && showActivityStatus && settings.privacy.onlineStatus && (
                  <span
                    className="absolute bottom-0 right-0 z-20 h-2.5 w-2.5 rounded-full bg-[#C8FF00] border-2 border-[#0E1422]"
                    aria-label="Online"
                  />
                )}
              </div>

              {/* MIDDLE: Username + Activity + Music listening status */}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#F3F6FC] tracking-[-0.01em] group-hover:text-[#00F0FF] transition truncate leading-tight">
                  {conv.peerName}
                </p>
                <p className="text-[11px] text-[#8E9BB0] truncate leading-tight mt-0.5">
                  {showActivityStatus && settings.privacy.onlineStatus
                    ? conv.peerOnline
                      ? conv.peerActivity || 'Active now'
                      : conv.peerCollege || `@${conv.peerUsername}`
                    : `@${conv.peerUsername}`}
                </p>
                {peerMusicStatus && (
                  <p
                    className="inline-flex items-center gap-1 text-[10.5px] truncate max-w-full leading-tight mt-0.5"
                    style={{ color: 'var(--chat-accent)' }}
                  >
                    <Music className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">{peerMusicStatus}</span>
                  </p>
                )}
              </div>
            </button>
          </div>

          {/* RIGHT: Voice call + Video call + Three-dot menu */}
          <div className="relative flex items-center gap-1.5 shrink-0">
            <PrecisionTileButton
              compact
              tone="cyan"
              shape="square"
              onClick={() => setCallMode('voice')}
              aria-label={`Start voice call with ${conv.peerName}`}
              className="text-[#8E9BB0] hover:text-[#00F0FF]"
            >
              <Phone className="h-4 w-4" />
            </PrecisionTileButton>
            <PrecisionTileButton
              compact
              tone="cyan"
              shape="square"
              onClick={() => setCallMode('video')}
              aria-label={`Start video call with ${conv.peerName}`}
              className="text-[#8E9BB0] hover:text-[#00F0FF]"
            >
              <Video className="h-4 w-4" />
            </PrecisionTileButton>
            <PrecisionTileButton
              compact
              active={menuOpen}
              tone="cyan"
              shape="square"
              onClick={() => {
                setMenuOpen((v) => !v);
                setManageExpanded(false);
              }}
              aria-label="Conversation options"
              aria-expanded={menuOpen}
              className="text-[#8E9BB0] hover:text-[#F3F6FC]"
            >
              <MoreVertical className="h-4 w-4" />
            </PrecisionTileButton>

            {menuOpen && (
              <div
                className="absolute right-0 top-[calc(100%+6px)] z-30 hub-chat-popover rounded-[12px] p-1.5 min-w-[224px] liquid-modal-in"
                role="menu"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setSettingsModalSection('themes');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F3F6FC] hover:bg-white/[0.08] transition text-left"
                >
                  <Settings className="h-3.5 w-3.5" style={{ color: 'var(--chat-accent)' }} />
                  Chat settings
                </button>
                {onOpenProfile && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenProfile(conv.peerId);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F3F6FC] hover:bg-white/[0.08] transition text-left"
                  >
                    <User className="h-3.5 w-3.5" style={{ color: 'var(--chat-accent)' }} />
                    View profile
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setSearchOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F3F6FC] hover:bg-white/[0.08] transition text-left"
                >
                  <Search className="h-3.5 w-3.5" style={{ color: 'var(--chat-accent)' }} />
                  Search in conversation
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setInfoSheetTab('media');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F3F6FC] hover:bg-white/[0.08] transition text-left"
                >
                  <ImageIcon className="h-3.5 w-3.5" style={{ color: 'var(--chat-accent)' }} />
                  Media, links and files
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onUpdateConversationMeta(conv.id, { muted: !conv.muted });
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F3F6FC] hover:bg-white/[0.08] transition text-left"
                >
                  {conv.muted ? (
                    <Bell className="h-3.5 w-3.5" style={{ color: 'var(--chat-accent)' }} />
                  ) : (
                    <BellOff className="h-3.5 w-3.5" style={{ color: 'var(--chat-accent)' }} />
                  )}
                  {conv.muted ? 'Unmute notifications' : 'Mute notifications'}
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setManageExpanded((v) => !v)}
                  className="w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F3F6FC] hover:bg-white/[0.08] transition text-left"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--chat-accent)' }} />
                    Manage conversation
                  </span>
                  <ChevronRight
                    className={`h-3.5 w-3.5 text-[#8E9BB0] transition ${manageExpanded ? 'rotate-90' : ''}`}
                  />
                </button>
                {manageExpanded && (
                  <div className="pl-4 pr-1 py-0.5 space-y-0.5 border-l border-white/[0.1] ml-4 my-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onUpdateConversationMeta(conv.id, { pinned: !conv.pinned });
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] text-[#F3F6FC]/90 hover:bg-white/[0.07] text-left"
                    >
                      <Pin className="h-3 w-3" />
                      {conv.pinned ? 'Unpin chat' : 'Pin chat'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onUpdateConversationMeta(conv.id, { archived: !conv.archived });
                        if (!conv.archived) setActiveId(null);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] text-[#F3F6FC]/90 hover:bg-white/[0.07] text-left"
                    >
                      <Archive className="h-3 w-3" />
                      {conv.archived ? 'Unarchive chat' : 'Archive chat'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        const nextUnread = conv.unreadCount > 0 ? 0 : 1;
                        onUpdateConversationMeta(conv.id, { unreadCount: nextUnread });
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] text-[#F3F6FC]/90 hover:bg-white/[0.07] text-left"
                    >
                      <MailOpen className="h-3 w-3" />
                      {conv.unreadCount > 0 ? 'Mark as read' : 'Mark as unread'}
                    </button>
                  </div>
                )}

                <div className="my-1 border-t border-white/[0.08]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onReportConversation(conv.id, conv.peerName);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-amber-200 hover:bg-amber-500/15 transition text-left"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report conversation
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onBlockUser(conv.peerId);
                    setActiveId(null);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-200 hover:bg-rose-500/20 transition text-left"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Block user
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Search-in-conversation bar (solid Deep Graphite) */}
        {searchOpen && (
          <div className="px-3 sm:px-4 py-2 border-b border-white/[0.08] bg-[#0E1422] flex items-center gap-2 shrink-0">
            <Search className="h-3.5 w-3.5 text-[#8E9BB0] shrink-0" />
            <input
              type="text"
              value={threadQuery}
              onChange={(e) => setThreadQuery(e.target.value)}
              placeholder="Search messages or filenames…"
              autoFocus
              className="flex-1 bg-transparent text-xs text-[#F3F6FC] placeholder:text-[#8E9BB0] focus:outline-none"
            />
            {threadQuery && (
              <MicroLabel className="shrink-0">
                {visibleMessages.length} found
              </MicroLabel>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setThreadQuery('');
              }}
              aria-label="Close message search"
              className="h-7 w-7 rounded-[8px] flex items-center justify-center text-[#8E9BB0] hover:text-[#F3F6FC] hover:bg-white/[0.08]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Pinned message banner */}
        {activePinned && !searchOpen && (
          <button
            type="button"
            onClick={() => {
              if (pinnedMessages.length > 1) {
                setPinnedCursor((c) => (c + 1) % pinnedMessages.length);
              } else {
                setInfoSheetTab('pinned');
              }
            }}
            className="w-full px-4 py-2 border-b border-white/[0.08] bg-[#0E1422] hover:bg-[#151D30] transition flex items-center justify-between gap-2 text-left shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Pin className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--chat-accent)' }} />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--chat-accent)' }}>
                  Pinned message
                  {pinnedMessages.length > 1
                    ? ` · ${(pinnedCursor % pinnedMessages.length) + 1}/${pinnedMessages.length}`
                    : ''}
                </p>
                <p className="text-xs text-[#F3F6FC]/85 truncate">
                  {activePinned.text || (activePinned.voice ? 'Voice message' : 'Attachment')}
                </p>
              </div>
            </div>
            <ChevronRight className="h-3.5 w-3.5 text-[#8E9BB0] shrink-0" />
          </button>
        )}

        {/* Scrollable Message Stream */}
        <div
          ref={streamRef}
          onClick={() => menuOpen && setMenuOpen(false)}
          className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-2.5 overscroll-contain"
        >
          {visibleMessages.length === 0 && (
            <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center gap-2 px-6">
              <Avatar
                initials={conv.peerInitials}
                tone={conv.peerTone}
                alt={conv.peerName}
                size="lg"
              />
              <p className="font-[var(--font-display)] text-base font-semibold tracking-[-0.02em] text-[#F3F6FC] mt-1">
                {conv.peerName}
              </p>
              <p className="text-xs text-[#8E9BB0] max-w-xs">
                {threadQuery
                  ? `No messages match "${threadQuery}".`
                  : 'Say hello or share a photo, voice note, or file to start your conversation.'}
              </p>
            </div>
          )}

          {visibleMessages.map((msg, idx) => {
            const mine = msg.senderId === myId;
            const prevMsg = idx > 0 ? visibleMessages[idx - 1] : null;
            const nextMsg = idx < visibleMessages.length - 1 ? visibleMessages[idx + 1] : null;
            const showDate = shouldShowDateSeparator(prevMsg?.createdAtMs, msg.createdAtMs);
            const showPeerAvatar =
              !mine &&
              (!nextMsg ||
                nextMsg.senderId !== msg.senderId ||
                shouldShowDateSeparator(msg.createdAtMs, nextMsg.createdAtMs));

            return (
              <React.Fragment key={msg.id}>
                {showDate && (
                  <div className="flex justify-center py-2">
                    <span className="hub-date-pill rounded-[8px] px-3 py-1 hub-micro-label text-[#8E9BB0]">
                      {formatChatDateSeparator(msg.createdAtMs)}
                    </span>
                  </div>
                )}
                <ChatMessageBubble
                  message={msg}
                  isMine={mine}
                  isLatestOutgoing={msg.id === latestOutgoingId}
                  showReadReceipts={globalReadReceipts && settings.privacy.readReceipts}
                  myId={myId}
                  peerInitials={conv.peerInitials}
                  peerTone={conv.peerTone}
                  peerName={conv.peerName}
                  showPeerAvatar={showPeerAvatar}
                  onReact={(messageId, emoji) => onToggleReaction(conv.id, messageId, emoji)}
                  onReply={(target) => {
                    setEditingMessage(null);
                    setReplyTo({
                      messageId: target.id,
                      senderName: target.senderId === myId ? me.displayName : conv.peerName,
                      text:
                        target.text ||
                        (target.voice
                          ? 'Voice message'
                          : target.attachments?.length
                            ? `${target.attachments.length} attachment${target.attachments.length > 1 ? 's' : ''}`
                            : 'Message'),
                    });
                  }}
                  onEdit={(target) => {
                    setReplyTo(null);
                    setEditingMessage(target);
                  }}
                  onForward={(target) => setForwardState({ mode: 'forward', message: target })}
                  onShare={(target) => setForwardState({ mode: 'share', message: target })}
                  onTogglePin={(messageId) => onTogglePinMessage(conv.id, messageId)}
                  onToggleSave={(messageId) => onToggleSaveMessage(conv.id, messageId)}
                  onDelete={(messageId) => onDeleteMessage(conv.id, messageId)}
                  onCopy={(text) => void handleCopyText(text)}
                  onOpenAttachment={(att) => setLightboxAttachment(att)}
                />
              </React.Fragment>
            );
          })}

          {/* Animated Three-Dot Typing Indicator */}
          {isPeerTyping && (
            <div className="flex items-end gap-2 pt-1 hub-msg-in" aria-live="polite">
              <div className="w-7 shrink-0 flex justify-center mb-4">
                <Avatar
                  initials={conv.peerInitials}
                  tone={conv.peerTone}
                  alt={conv.peerName}
                  size="xs"
                />
              </div>
              <div className="space-y-1">
                <div className="hub-bubble-in rounded-[16px] rounded-bl-[4px] px-4 py-3 inline-flex items-center gap-1.5">
                  <span className="hub-typing-dot h-2 w-2 rounded-full bg-[#00F0FF]/80" />
                  <span className="hub-typing-dot h-2 w-2 rounded-full bg-[#00F0FF]/80" />
                  <span className="hub-typing-dot h-2 w-2 rounded-full bg-[#00F0FF]/80" />
                </div>
                <p className="px-1 text-[10.5px] text-[#8E9BB0]">
                  {conv.peerName.split(' ')[0]} is typing…
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Inline Chat Customization Card (toggleable via gear button) */}
        {showCustomCard && !isRequest && (
          <div className="px-3 sm:px-4 pb-2.5 shrink-0 liquid-modal-in">
            <div className="hub-chat-custom-card rounded-[16px] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-[#F3F6FC]">
                  Chat customization
                </h3>
                <button
                  type="button"
                  onClick={() => setSettingsModalSection('glass')}
                  aria-label="Open full chat settings"
                  className="h-7 w-7 rounded-[8px] flex items-center justify-center text-[#8E9BB0] hover:text-[#F3F6FC] hover:bg-white/[0.08] transition"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="divide-y divide-white/[0.06] text-[13px]">
                <button
                  type="button"
                  onClick={() => setSettingsModalSection('themes')}
                  className="w-full py-2 flex items-center justify-between gap-2 text-left hover:opacity-90 transition"
                >
                  <span className="text-[#F3F6FC]">Chat theme</span>
                  <span className="text-[#8E9BB0]">{themePreset.label}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsModalSection('glass')}
                  className="w-full py-2 flex items-center justify-between gap-2 text-left hover:opacity-90 transition"
                >
                  <span className="text-[#F3F6FC]">Transparency</span>
                  <span className="text-[#8E9BB0]">Adjustable</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsModalSection('notifications')}
                  className="w-full py-2 flex items-center justify-between gap-2 text-left hover:opacity-90 transition"
                >
                  <span className="text-[#F3F6FC]">Notifications</span>
                  <Bell className="h-4 w-4 text-[#8E9BB0]" />
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsModalSection('privacy')}
                  className="w-full py-2 flex items-center justify-between gap-2 text-left hover:opacity-90 transition"
                >
                  <span className="text-[#F3F6FC]">Privacy</span>
                  <Shield className="h-4 w-4 text-[#8E9BB0]" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Request Gate OR Reference 6-Control Composer */}
        {isRequest ? (
          <div className="p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/[0.08] bg-[#0E1422] space-y-3 shrink-0">
            <div className="flex items-start gap-2.5 text-xs text-[#8E9BB0]">
              <Shield className="h-4 w-4 shrink-0 mt-0.5 text-[#00F0FF]" />
              <p>
                Message request from someone you don&rsquo;t follow. Accept to move this chat to your Inbox, or decline safely.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <ChamferButton
                variant="primary"
                size="md"
                onClick={() => onRespondRequest(conv.id, 'accept')}
                className="flex-1"
              >
                <Check className="h-4 w-4" />
                Accept
              </ChamferButton>
              <ChamferButton
                variant="outlined"
                size="md"
                onClick={() => {
                  onRespondRequest(conv.id, 'decline');
                  setActiveId(null);
                }}
                className="flex-1"
              >
                <X className="h-4 w-4" />
                Decline
              </ChamferButton>
            </div>
          </div>
        ) : (
          <ChatComposer
            replyTo={replyTo}
            editingMessage={editingMessage}
            onClearReply={() => setReplyTo(null)}
            onCancelEdit={() => setEditingMessage(null)}
            onSaveEdit={(messageId, nextText) => {
              onEditMessage(conv.id, messageId, nextText);
              setEditingMessage(null);
            }}
            onSendMessage={(payload) => onSendMessage(conv.id, payload)}
            onSendVoice={(voice, ref) => onSendVoice(conv.id, voice, ref)}
            onNotice={onNotify}
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header (hidden on mobile when full-screen thread is open) */}
      <div
        className={`hub-view-enter items-center justify-between gap-3 px-1 ${
          activeConversation ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="flex items-center gap-3">
          <PrecisionTileButton
            tone="neutral"
            shape="square"
            onClick={onBack}
            aria-label="Back"
            className="text-[#F3F6FC]"
          >
            <ArrowLeft className="h-4 w-4" />
          </PrecisionTileButton>
          <div>
            <h1 className="font-[var(--font-display)] text-2xl sm:text-[26px] font-bold tracking-[-0.02em] text-[#F3F6FC] leading-tight">
              Messages
            </h1>
            <MicroLabel className="block mt-0.5">
              Safe messaging — strangers arrive as requests first
            </MicroLabel>
          </div>
        </div>
      </div>

      {/* Instagram-style horizontal Notes strip at the top of Messages */}
      <div className={activeConversation ? 'hidden md:block' : 'block'}>
        <NotesTray
          me={me}
          myNote={myNote}
          notes={notes}
          onOpenComposer={onOpenNoteComposer}
          onViewNote={onViewNote}
        />
      </div>

      {/* Desktop Split-View / Mobile Single-Pane */}
      <div className="grid grid-cols-1 md:grid-cols-[376px_minmax(0,1fr)] gap-4 items-start">
        {/* Conversation List */}
        <div className={`space-y-2.5 ${activeConversation ? 'hidden md:block' : 'block'}`}>
          {/* Inbox Search Bar (solid Deep Graphite) */}
          <div className="flex items-center gap-2 rounded-[12px] bg-[#0E1422] border border-white/[0.08] px-3.5 py-2.5 focus-within:border-[#00F0FF]/50 transition">
            <Search className="h-3.5 w-3.5 text-[#8E9BB0] shrink-0" />
            <input
              type="text"
              value={inboxQuery}
              onChange={(e) => setInboxQuery(e.target.value)}
              placeholder="Search chats…"
              aria-label="Search conversations"
              className="flex-1 bg-transparent text-xs text-[#F3F6FC] placeholder:text-[#8E9BB0] focus:outline-none"
            />
            {inboxQuery && (
              <button
                type="button"
                onClick={() => setInboxQuery('')}
                aria-label="Clear search"
                className="text-[#8E9BB0] hover:text-[#F3F6FC]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filter Tabs: All / Unread / Pinned / Archived / Requests */}
          <div className="flex flex-nowrap items-center gap-1.5 pb-0.5 overflow-x-auto no-scrollbar">
            {INBOX_FILTER_LABELS.map((tab) => {
              const count = filterCounts[tab.id];
              const isActive = inboxFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setInboxFilter(tab.id)}
                  className={`shrink-0 px-3 py-1.5 min-h-[34px] rounded-[8px] text-[10.5px] font-semibold uppercase tracking-[0.07em] transition whitespace-nowrap inline-flex items-center gap-1.5 border ${
                    isActive
                      ? 'bg-[#151D30] text-[#00F0FF] border-[#00F0FF]/45'
                      : 'bg-[#0E1422] text-[#8E9BB0] hover:text-[#F3F6FC] border-white/[0.08]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {count > 0 && (
                    <span
                      className={`text-[10px] font-mono tabular-nums ${
                        tab.id === 'unread' && count > 0
                          ? 'text-[#C8FF00]'
                          : isActive
                            ? 'text-[#00F0FF]'
                            : 'text-[#8E9BB0]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <section className="bg-[#0E1422] border border-white/[0.08] rounded-[18px] divide-y divide-white/[0.06] overflow-visible">
            {displayedList.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#8E9BB0]">
                {inboxQuery
                  ? `No chats matching "${inboxQuery}".`
                  : inboxFilter === 'unread'
                    ? 'All caught up — no unread chats.'
                    : inboxFilter === 'pinned'
                      ? 'No pinned conversations yet.'
                      : inboxFilter === 'archived'
                        ? 'No archived conversations.'
                        : inboxFilter === 'requests'
                          ? 'No pending message requests.'
                          : 'No active conversations yet.'}
              </div>
            ) : (
              displayedList.map((conv, idx) => {
                const isSelected = activeConversation?.id === conv.id;
                const convDisappearing = conv.settings?.privacy?.disappearing;
                const hasDisappearing = convDisappearing && convDisappearing !== 'off';
                const rowMenuOpen = rowMenuId === conv.id;
                const isFirst = idx === 0;
                const isLast = idx === displayedList.length - 1;

                return (
                  <div
                    key={conv.id}
                    className={`relative px-3.5 py-3 flex items-center justify-between gap-2 transition ${
                      isFirst ? 'rounded-t-[18px]' : ''
                    } ${isLast ? 'rounded-b-[18px]' : ''} ${
                      isSelected
                        ? 'bg-[#151D30] shadow-[inset_2px_0_0_#00F0FF]'
                        : conv.unreadCount > 0
                          ? 'bg-[#141B2D]/75'
                          : 'hover:bg-[#151D30]/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenConversation(conv)}
                      className="flex-1 flex items-center gap-3 text-left min-w-0"
                    >
                      <div className="relative shrink-0">
                        <Avatar
                          initials={conv.peerInitials}
                          tone={conv.peerTone}
                          alt={conv.peerName}
                          size="md"
                        />
                        {conv.peerOnline && showActivityStatus && (
                          <span
                            className="absolute bottom-0 right-0 z-20 h-3 w-3 rounded-full bg-[#C8FF00] border-2 border-[#0E1422]"
                            aria-label="Online"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1.5 min-w-0">
                            <span
                              className={`text-sm tracking-[-0.01em] truncate ${
                                conv.unreadCount > 0
                                  ? 'font-bold text-[#F3F6FC]'
                                  : 'font-semibold text-[#F3F6FC]'
                              }`}
                            >
                              {conv.peerName}
                            </span>
                            {conv.pinned && (
                              <Pin
                                className="h-3 w-3 text-[#8B5CF6] shrink-0"
                                aria-label="Pinned"
                              />
                            )}
                            {conv.muted && (
                              <BellOff
                                className="h-3 w-3 text-[#8E9BB0]/60 shrink-0"
                                aria-label="Muted"
                              />
                            )}
                            {hasDisappearing && (
                              <Clock
                                className="h-3 w-3 text-[#00F0FF]/80 shrink-0"
                                aria-label="Disappearing messages on"
                              />
                            )}
                          </span>
                          <MicroLabel className="shrink-0">
                            {formatRelativeTime(conv.updatedAtMs)}
                          </MicroLabel>
                        </div>
                        <p
                          className={`text-xs truncate mt-0.5 ${
                            conv.unreadCount > 0 ? 'text-[#F3F6FC] font-medium' : 'text-[#8E9BB0]'
                          }`}
                        >
                          {conv.lastMessage}
                        </p>
                      </div>
                    </button>

                    {inboxFilter === 'requests' ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <ChamferButton
                          variant="primary"
                          size="sm"
                          onClick={() => onRespondRequest(conv.id, 'accept')}
                          aria-label={`Accept request from ${conv.peerName}`}
                          className="px-3 py-1.5 min-h-[36px]"
                        >
                          Accept
                        </ChamferButton>
                        <button
                          type="button"
                          onClick={() => onRespondRequest(conv.id, 'decline')}
                          aria-label={`Decline request from ${conv.peerName}`}
                          className="rounded-[8px] bg-[#141B2D] border border-white/[0.08] px-2.5 py-1.5 min-h-[36px] text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#8E9BB0] hover:text-rose-200 hover:border-rose-400/40 transition"
                        >
                          Decline
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 shrink-0">
                        {conv.unreadCount > 0 && (
                          <span
                            className="inline-flex items-center gap-1.5"
                            aria-label={`${conv.unreadCount} unread messages`}
                          >
                            <span className="h-2 w-2 rounded-full bg-[#C8FF00] shadow-[0_0_8px_rgba(200,255,0,0.65)]" />
                            <span className="font-mono text-[10.5px] font-bold text-[#C8FF00] tabular-nums">
                              {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                            </span>
                          </span>
                        )}
                        <button
                          type="button"
                          data-row-menu="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRowMenuId(rowMenuOpen ? null : conv.id);
                          }}
                          aria-label={`Actions for ${conv.peerName}`}
                          className="h-8 w-8 rounded-[8px] flex items-center justify-center text-[#8E9BB0] hover:text-[#F3F6FC] hover:bg-white/[0.08] transition"
                        >
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    {rowMenuOpen && (
                      <div
                        data-row-menu="true"
                        className="absolute right-2 top-[calc(100%-4px)] z-30 hub-chat-popover rounded-[12px] p-1.5 min-w-[168px] liquid-modal-in"
                        role="menu"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setRowMenuId(null);
                            onUpdateConversationMeta(conv.id, { pinned: !conv.pinned });
                          }}
                          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-[#F3F6FC] hover:bg-white/[0.08] text-left"
                        >
                          <Pin className="h-3.5 w-3.5 text-[#8B5CF6]" />
                          {conv.pinned ? 'Unpin' : 'Pin chat'}
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setRowMenuId(null);
                            onUpdateConversationMeta(conv.id, { muted: !conv.muted });
                          }}
                          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-[#F3F6FC] hover:bg-white/[0.08] text-left"
                        >
                          {conv.muted ? (
                            <Bell className="h-3.5 w-3.5 text-[#00F0FF]" />
                          ) : (
                            <BellOff className="h-3.5 w-3.5 text-[#00F0FF]" />
                          )}
                          {conv.muted ? 'Unmute' : 'Mute'}
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setRowMenuId(null);
                            onUpdateConversationMeta(conv.id, { archived: !conv.archived });
                            if (!conv.archived && activeId === conv.id) setActiveId(null);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-[#F3F6FC] hover:bg-white/[0.08] text-left"
                        >
                          <Archive className="h-3.5 w-3.5 text-[#8B5CF6]" />
                          {conv.archived ? 'Unarchive' : 'Archive'}
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setRowMenuId(null);
                            onUpdateConversationMeta(conv.id, {
                              unreadCount: conv.unreadCount > 0 ? 0 : 1,
                            });
                          }}
                          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-[#F3F6FC] hover:bg-white/[0.08] text-left"
                        >
                          <MailOpen className="h-3.5 w-3.5 text-[#00F0FF]" />
                          {conv.unreadCount > 0 ? 'Mark as read' : 'Mark unread'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </section>
        </div>

        {/* Active Thread Panel */}
        <div className={activeConversation ? 'block' : 'hidden md:block'}>
          {activeConversation ? (
            renderThread(activeConversation)
          ) : (
            <div className="bg-[#0E1422] border border-white/[0.08] rounded-[24px] h-[clamp(440px,calc(100dvh-340px),650px)] flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="h-12 w-12 rounded-[12px] bg-[#141B2D] border border-white/[0.08] flex items-center justify-center text-[#00F0FF]">
                <MessageCircle className="h-5 w-5" />
              </div>
              <p className="font-[var(--font-display)] text-lg font-semibold tracking-[-0.02em] text-[#F3F6FC]">
                Select a conversation
              </p>
              <p className="text-xs text-[#8E9BB0] max-w-xs">
                Pick a thread from your inbox, check pinned or archived chats, or customize each conversation&rsquo;s theme.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Per-Chat Customization & Privacy Modal */}
      {settingsModalSection && activeConversation && (
        <ChatSettingsModal
          conversation={activeConversation}
          initialSection={settingsModalSection}
          messagePermission={messagePermission}
          blockedUsers={blockedUsers}
          onClose={() => setSettingsModalSection(null)}
          onUpdateSettings={(patch) => onUpdateChatSettings(activeConversation.id, patch)}
          onResetSettings={() => onResetChatSettings(activeConversation.id)}
          onUpdateMessagePermission={onUpdateMessagePermission}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenInfoTab={(tab) => setInfoSheetTab(tab)}
          onViewProfile={
            onOpenProfile ? () => onOpenProfile(activeConversation.peerId) : undefined
          }
          onBlockUser={(uid) => {
            onBlockUser(uid);
            setSettingsModalSection(null);
            setActiveId(null);
          }}
          onUnblockUser={onUnblockUser}
          onReportConversation={() => {
            onReportConversation(activeConversation.id, activeConversation.peerName);
            setSettingsModalSection(null);
          }}
          onNotify={onNotify}
        />
      )}

      {/* Chat Details / Media / Links / Files / Pinned / Saved Sheet */}
      {infoSheetTab && activeConversation && (
        <ChatInfoSheet
          conversation={activeConversation}
          initialTab={infoSheetTab}
          onClose={() => setInfoSheetTab(null)}
          onViewProfile={() => {
            setInfoSheetTab(null);
            onOpenProfile?.(activeConversation.peerId);
          }}
          onToggleMute={() =>
            onUpdateConversationMeta(activeConversation.id, { muted: !activeConversation.muted })
          }
          onTogglePinConv={() =>
            onUpdateConversationMeta(activeConversation.id, { pinned: !activeConversation.pinned })
          }
          onToggleArchive={() => {
            const nextArchived = !activeConversation.archived;
            onUpdateConversationMeta(activeConversation.id, { archived: nextArchived });
            setInfoSheetTab(null);
            if (nextArchived) setActiveId(null);
          }}
          onOpenSearch={() => {
            setInfoSheetTab(null);
            setSearchOpen(true);
          }}
          onOpenSettings={(section) => {
            setInfoSheetTab(null);
            setSettingsModalSection(section);
          }}
          onOpenAttachment={(att) => setLightboxAttachment(att)}
          onBlockUser={() => {
            onBlockUser(activeConversation.peerId);
            setInfoSheetTab(null);
            setActiveId(null);
          }}
          onReportConversation={() => {
            onReportConversation(activeConversation.id, activeConversation.peerName);
            setInfoSheetTab(null);
          }}
        />
      )}

      {/* Forward / Share within HUB Modal */}
      {forwardState && activeConversation && (
        <ChatForwardModal
          mode={forwardState.mode}
          message={forwardState.message}
          conversations={conversations}
          sourceConvId={activeConversation.id}
          onClose={() => setForwardState(null)}
          onSendToConversation={(targetConvId) => {
            onForwardMessage(activeConversation.id, targetConvId, forwardState.message);
          }}
          onCopyLink={() => {
            const preview = forwardState.message.text || 'HUB message';
            void handleCopyText(preview);
          }}
        />
      )}

      {/* Voice / Video Call Preview Overlay */}
      {callMode && activeConversation && (
        <ChatCallModal
          conversation={activeConversation}
          mode={callMode}
          onClose={() => setCallMode(null)}
        />
      )}

      {/* Full-Screen Media Lightbox */}
      {lightboxAttachment && (
        <ChatLightbox
          attachment={lightboxAttachment}
          onClose={() => setLightboxAttachment(null)}
        />
      )}
    </div>
  );
};
