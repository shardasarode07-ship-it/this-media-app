import React, { useEffect, useState } from 'react';
import {
  Archive,
  Ban,
  Bell,
  BellOff,
  Bookmark,
  Clock,
  ExternalLink,
  FileText,
  Flag,
  Link2,
  Palette,
  Pin,
  Search,
  Shield,
  User,
  X,
} from 'lucide-react';
import type { ConversationItem, MessageAttachment } from '../types/hub';
import {
  CHAT_THEMES,
  DISAPPEARING_LABELS,
  extractConversationAssets,
  mergeChatSettings,
} from '../utils/chatThemes';
import { formatChatDateSeparator, formatFileSize, isSafeMediaUrl } from '../utils/hubLogic';
import { Avatar } from './GlassUI';
import type { ChatSettingsSection } from './ChatSettingsModal';

type InfoTab = 'media' | 'links' | 'files' | 'pinned' | 'saved';

interface ChatInfoSheetProps {
  conversation: ConversationItem;
  initialTab?: InfoTab;
  onClose: () => void;
  onViewProfile: () => void;
  onToggleMute: () => void;
  onTogglePinConv: () => void;
  onToggleArchive: () => void;
  onOpenSearch: () => void;
  onOpenSettings: (section: ChatSettingsSection) => void;
  onOpenAttachment: (att: MessageAttachment) => void;
  onBlockUser: () => void;
  onReportConversation: () => void;
}

export const ChatInfoSheet: React.FC<ChatInfoSheetProps> = ({
  conversation,
  initialTab = 'media',
  onClose,
  onViewProfile,
  onToggleMute,
  onTogglePinConv,
  onToggleArchive,
  onOpenSearch,
  onOpenSettings,
  onOpenAttachment,
  onBlockUser,
  onReportConversation,
}) => {
  const [tab, setTab] = useState<InfoTab>(initialTab);
  const settings = mergeChatSettings(conversation.settings);
  const isMuted = Boolean(conversation.muted || settings.notifications.muted);
  const assets = extractConversationAssets(conversation.messages);
  const activeTheme = CHAT_THEMES[settings.themeId] ?? CHAT_THEMES.midnight;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const tabItems: { id: InfoTab; label: string; count: number }[] = [
    { id: 'media', label: 'Media', count: assets.media.length },
    { id: 'links', label: 'Links', count: assets.links.length },
    { id: 'files', label: 'Files', count: assets.files.length },
    { id: 'pinned', label: 'Pinned', count: assets.pinnedMessages.length },
    { id: 'saved', label: 'Saved', count: assets.savedMessages.length },
  ];

  return (
    <div
      className="fixed inset-0 z-[71] flex items-end sm:items-center justify-center bg-[#101014]/82 backdrop-blur-lg p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Chat info for ${conversation.peerName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hub-chat-shell liquid-modal-in w-full sm:max-w-lg max-h-[90dvh] rounded-t-[28px] sm:rounded-[28px] flex flex-col overflow-hidden">
        <header className="hub-chat-header px-4 py-3 flex items-center justify-between shrink-0">
          <h2 className="font-[var(--font-display)] text-base font-bold text-[#F0EDF2]">
            Chat details
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat details"
            className="h-8 w-8 rounded-full hub-chat-orb flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5 overscroll-contain">
          {/* Identity Summary */}
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="relative">
              <Avatar
                initials={conversation.peerInitials}
                tone={conversation.peerTone}
                alt={conversation.peerName}
                size="lg"
              />
              {settings.privacy.onlineStatus && conversation.peerOnline && (
                <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-emerald-400 border-2 border-[#17151D]" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#F0EDF2] leading-tight">
                {conversation.peerName}
              </h3>
              <p className="text-xs text-[#F0EDF2]/55">
                @{conversation.peerUsername}
                {settings.privacy.onlineStatus && conversation.peerOnline ? ' · Active now' : ''}
              </p>
            </div>

            {/* Quick action row */}
            <div className="grid grid-cols-4 gap-2 w-full pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewProfile();
                }}
                className="flex flex-col items-center gap-1 py-2 rounded-2xl hub-chat-orb text-[10.5px] font-medium"
              >
                <User className="h-4 w-4 text-[var(--chat-accent)]" />
                Profile
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                className="flex flex-col items-center gap-1 py-2 rounded-2xl hub-chat-orb text-[10.5px] font-medium"
              >
                {isMuted ? (
                  <BellOff className="h-4 w-4 text-[var(--chat-accent)]" />
                ) : (
                  <Bell className="h-4 w-4 text-[var(--chat-accent)]" />
                )}
                {isMuted ? 'Unmute' : 'Mute'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSearch();
                }}
                className="flex flex-col items-center gap-1 py-2 rounded-2xl hub-chat-orb text-[10.5px] font-medium"
              >
                <Search className="h-4 w-4 text-[var(--chat-accent)]" />
                Search
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings('themes');
                }}
                className="flex flex-col items-center gap-1 py-2 rounded-2xl hub-chat-orb text-[10.5px] font-medium"
              >
                <Palette className="h-4 w-4 text-[var(--chat-accent)]" />
                Theme
              </button>
            </div>
          </div>

          {/* Chat Settings Shortcuts */}
          <div className="rounded-2xl bg-[#F0EDF2]/[0.03] border border-[#F0EDF2]/[0.08] divide-y divide-[#F0EDF2]/[0.06] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings('themes');
              }}
              className="w-full px-3.5 py-3 flex items-center justify-between text-xs hover:bg-[#F0EDF2]/[0.04] transition"
            >
              <span className="inline-flex items-center gap-2.5 font-medium text-[#F0EDF2]">
                <Palette className="h-4 w-4 text-[var(--chat-accent)]" />
                Chat theme
              </span>
              <span className="text-[#F0EDF2]/55">{activeTheme.label}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings('privacy');
              }}
              className="w-full px-3.5 py-3 flex items-center justify-between text-xs hover:bg-[#F0EDF2]/[0.04] transition"
            >
              <span className="inline-flex items-center gap-2.5 font-medium text-[#F0EDF2]">
                <Clock className="h-4 w-4 text-[var(--chat-accent)]" />
                Disappearing messages
              </span>
              <span className="text-[#F0EDF2]/55">{DISAPPEARING_LABELS[settings.privacy.disappearing]}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings('privacy');
              }}
              className="w-full px-3.5 py-3 flex items-center justify-between text-xs hover:bg-[#F0EDF2]/[0.04] transition"
            >
              <span className="inline-flex items-center gap-2.5 font-medium text-[#F0EDF2]">
                <Shield className="h-4 w-4 text-[var(--chat-accent)]" />
                Privacy &amp; controls
              </span>
              <span className="text-[#F0EDF2]/55">
                {settings.privacy.readReceipts ? 'Receipts on' : 'Receipts off'}
              </span>
            </button>
            <button
              type="button"
              onClick={onTogglePinConv}
              className="w-full px-3.5 py-3 flex items-center justify-between text-xs hover:bg-[#F0EDF2]/[0.04] transition"
            >
              <span className="inline-flex items-center gap-2.5 font-medium text-[#F0EDF2]">
                <Pin className="h-4 w-4 text-[var(--chat-accent)]" />
                {conversation.pinned ? 'Unpin conversation' : 'Pin conversation'}
              </span>
              <span className="text-[#F0EDF2]/55">{conversation.pinned ? 'Pinned' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleArchive();
                onClose();
              }}
              className="w-full px-3.5 py-3 flex items-center justify-between text-xs hover:bg-[#F0EDF2]/[0.04] transition"
            >
              <span className="inline-flex items-center gap-2.5 font-medium text-[#F0EDF2]">
                <Archive className="h-4 w-4 text-[var(--chat-accent)]" />
                {conversation.archived ? 'Unarchive conversation' : 'Archive conversation'}
              </span>
              <span className="text-[#F0EDF2]/55">{conversation.archived ? 'Archived' : 'Inbox'}</span>
            </button>
          </div>

          {/* Shared Media, Links, Files, Pinned, Saved */}
          <div className="space-y-3">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              {tabItems.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition border ${
                    tab === t.id
                      ? 'bg-[var(--chat-accent)]/20 border-[var(--chat-accent)]/40 text-[#F0EDF2]'
                      : 'border-transparent text-[#F0EDF2]/55 hover:text-[#F0EDF2] hover:bg-[#F0EDF2]/[0.05]'
                  }`}
                >
                  {t.label} ({t.count})
                </button>
              ))}
            </div>

            {tab === 'media' &&
              (assets.media.length === 0 ? (
                <p className="text-xs text-[#F0EDF2]/50 py-6 text-center">No shared photos or videos yet.</p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {assets.media.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onOpenAttachment(m)}
                      className="aspect-square rounded-xl overflow-hidden border border-[#F0EDF2]/10 bg-[#101014]/60"
                    >
                      {isSafeMediaUrl(m.url) && m.kind === 'image' ? (
                        <img
                          src={m.url}
                          alt={m.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover hover:scale-105 transition"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-[10px] text-[#F0EDF2]/60 px-1 truncate">
                          {m.name}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              ))}

            {tab === 'links' &&
              (assets.links.length === 0 ? (
                <p className="text-xs text-[#F0EDF2]/50 py-6 text-center">No shared links yet.</p>
              ) : (
                <div className="space-y-2">
                  {assets.links.map((l, i) => (
                    <a
                      key={`${l.messageId}-${i}`}
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F0EDF2]/[0.04] border border-[#F0EDF2]/[0.08] text-xs text-[#F0EDF2] hover:bg-[#F0EDF2]/[0.08] transition"
                    >
                      <Link2 className="h-4 w-4 text-[var(--chat-accent)] shrink-0" />
                      <span className="truncate flex-1">{l.url}</span>
                      <ExternalLink className="h-3.5 w-3.5 text-[#F0EDF2]/45 shrink-0" />
                    </a>
                  ))}
                </div>
              ))}

            {tab === 'files' &&
              (assets.files.length === 0 ? (
                <p className="text-xs text-[#F0EDF2]/50 py-6 text-center">No shared files yet.</p>
              ) : (
                <div className="space-y-2">
                  {assets.files.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F0EDF2]/[0.04] border border-[#F0EDF2]/[0.08] text-xs"
                    >
                      <FileText className="h-4 w-4 text-[var(--chat-accent)] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[#F0EDF2] font-medium truncate">{f.name}</p>
                        <p className="text-[10.5px] text-[#F0EDF2]/50">{formatFileSize(f.sizeBytes) || 'File'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ))}

            {tab === 'pinned' &&
              (assets.pinnedMessages.length === 0 ? (
                <p className="text-xs text-[#F0EDF2]/50 py-6 text-center">No pinned messages yet.</p>
              ) : (
                <div className="space-y-2">
                  {assets.pinnedMessages.map((pm) => (
                    <div
                      key={pm.id}
                      className="p-3 rounded-xl bg-[#F0EDF2]/[0.04] border border-[#F0EDF2]/[0.08] space-y-1"
                    >
                      <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--chat-accent)]">
                        <Pin className="h-3 w-3" />
                        <span>{formatChatDateSeparator(pm.createdAtMs)}</span>
                      </div>
                      <p className="text-xs text-[#F0EDF2]/88">{pm.text || 'Attachment / voice message'}</p>
                    </div>
                  ))}
                </div>
              ))}

            {tab === 'saved' &&
              (assets.savedMessages.length === 0 ? (
                <p className="text-xs text-[#F0EDF2]/50 py-6 text-center">No saved messages yet.</p>
              ) : (
                <div className="space-y-2">
                  {assets.savedMessages.map((sm) => (
                    <div
                      key={sm.id}
                      className="p-3 rounded-xl bg-[#F0EDF2]/[0.04] border border-[#F0EDF2]/[0.08] space-y-1"
                    >
                      <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--chat-accent)]">
                        <Bookmark className="h-3 w-3" />
                        <span>{formatChatDateSeparator(sm.createdAtMs)}</span>
                      </div>
                      <p className="text-xs text-[#F0EDF2]/88">{sm.text || 'Attachment / voice message'}</p>
                    </div>
                  ))}
                </div>
              ))}
          </div>

          {/* Safety */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                onReportConversation();
                onClose();
              }}
              className="rounded-xl hub-chat-orb py-2.5 text-xs font-medium inline-flex items-center justify-center gap-1.5"
            >
              <Flag className="h-3.5 w-3.5 text-amber-300" />
              Report
            </button>
            <button
              type="button"
              onClick={() => {
                onBlockUser();
                onClose();
              }}
              className="rounded-xl bg-rose-500/15 hover:bg-rose-500/24 border border-rose-400/25 py-2.5 text-xs font-medium text-rose-200 inline-flex items-center justify-center gap-1.5 transition"
            >
              <Ban className="h-3.5 w-3.5" />
              Block
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
