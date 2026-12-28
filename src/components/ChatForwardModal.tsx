import React, { useEffect, useState } from 'react';
import { Forward, Send, Share2, X } from 'lucide-react';
import type { ConversationItem, MessageItem } from '../types/hub';
import { Avatar } from './GlassUI';

interface ChatForwardModalProps {
  mode: 'forward' | 'share';
  message: MessageItem;
  conversations: ConversationItem[];
  sourceConvId: string;
  onClose: () => void;
  onSendToConversation: (targetConvId: string) => void;
  onCopyLink?: () => void;
}

export const ChatForwardModal: React.FC<ChatForwardModalProps> = ({
  mode,
  message,
  conversations,
  sourceConvId,
  onClose,
  onSendToConversation,
  onCopyLink,
}) => {
  const [query, setQuery] = useState('');
  const [sentIds, setSentIds] = useState<string[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const targets = conversations
    .filter((c) => c.status === 'active' && c.id !== sourceConvId)
    .filter((c) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return c.peerName.toLowerCase().includes(q) || c.peerUsername.toLowerCase().includes(q);
    });

  return (
    <div
      className="fixed inset-0 z-[74] flex items-center justify-center bg-[#101014]/82 backdrop-blur-lg p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'share' ? 'Share within HUB' : 'Forward message'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hub-chat-shell liquid-modal-in w-full max-w-sm rounded-[26px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F0EDF2]">
            {mode === 'share' ? (
              <Share2 className="h-4 w-4 text-[var(--chat-accent)]" />
            ) : (
              <Forward className="h-4 w-4 text-[var(--chat-accent)]" />
            )}
            {mode === 'share' ? 'Share within HUB' : 'Forward message'}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 rounded-full hub-chat-orb flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl bg-[#101014]/55 border border-[#F0EDF2]/[0.08] px-3 py-2 text-xs text-[#F0EDF2]/75 line-clamp-2">
          {message.text || (message.voice ? 'Voice message' : 'Shared attachment')}
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search conversations…"
          className="w-full rounded-full bg-[#101014]/70 border border-[#F0EDF2]/12 px-3.5 py-2 text-xs text-[#F0EDF2] placeholder:text-[#F0EDF2]/40 focus:outline-none focus:border-[var(--chat-accent)]/45"
        />

        <div className="max-h-60 overflow-y-auto space-y-1">
          {targets.length === 0 ? (
            <p className="text-xs text-[#F0EDF2]/50 py-6 text-center">No matching chats.</p>
          ) : (
            targets.map((c) => {
              const sent = sentIds.includes(c.id);
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-[#F0EDF2]/[0.05] transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      initials={c.peerInitials}
                      tone={c.peerTone}
                      alt={c.peerName}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F0EDF2] truncate">{c.peerName}</p>
                      <p className="text-[10.5px] text-[#F0EDF2]/50 truncate">@{c.peerUsername}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={sent}
                    onClick={() => {
                      onSendToConversation(c.id);
                      setSentIds((prev) => [...prev, c.id]);
                    }}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-medium inline-flex items-center gap-1 transition ${
                      sent ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30' : 'hub-chat-accent-btn'
                    }`}
                  >
                    <Send className="h-3 w-3" />
                    {sent ? 'Sent' : 'Send'}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {mode === 'share' && onCopyLink && (
          <button
            type="button"
            onClick={() => {
              onCopyLink();
              onClose();
            }}
            className="w-full rounded-full hub-chat-orb py-2 text-xs font-medium"
          >
            Copy conversation link
          </button>
        )}
      </div>
    </div>
  );
};
