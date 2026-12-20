import React, { useState } from 'react';
import { ArrowLeft, Ban, Check, MessageCircle, Send, Shield, X } from 'lucide-react';
import type { ConversationItem } from '../types/hub';
import { FIELD_LIMITS, formatRelativeTime, sanitizeText } from '../utils/hubLogic';
import { Avatar } from './GlassUI';

interface MessagesViewProps {
  myId: string;
  conversations: ConversationItem[];
  initialConversationId: string | null;
  onBack: () => void;
  onSendMessage: (conversationId: string, text: string) => void;
  onRespondRequest: (conversationId: string, action: 'accept' | 'decline') => void;
  onBlockUser: (userId: string) => void;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  myId,
  conversations,
  initialConversationId,
  onBack,
  onSendMessage,
  onRespondRequest,
  onBlockUser,
}) => {
  const [boxTab, setBoxTab] = useState<'inbox' | 'requests'>('inbox');
  const [activeId, setActiveId] = useState<string | null>(initialConversationId);
  const [draft, setDraft] = useState('');

  const inboxItems = conversations.filter((c) => c.status === 'active');
  const requestItems = conversations.filter((c) => c.status === 'request');
  const displayedList = boxTab === 'inbox' ? inboxItems : requestItems;
  const activeConversation = conversations.find((c) => c.id === activeId) || null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation) return;
    const cleaned = sanitizeText(draft, FIELD_LIMITS.messageMax);
    if (!cleaned) return;
    onSendMessage(activeConversation.id, cleaned);
    setDraft('');
  };

  const renderThread = (conv: ConversationItem, showMobileBack = true) => {
    const isRequest = conv.status === 'request';
    return (
      <div className="glass-panel rounded-[28px] overflow-hidden flex flex-col min-h-[66vh] max-h-[76vh]">
        {/* Thread Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 bg-white/[0.02]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveId(null)}
              aria-label="Back to messages"
              className={`${showMobileBack ? 'flex' : 'flex md:hidden'} h-9 w-9 rounded-full ice-orb-btn items-center justify-center text-white shrink-0`}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <Avatar
              initials={conv.peerInitials}
              tone={conv.peerTone}
              alt={conv.peerName}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{conv.peerName}</p>
              <p className="text-xs text-[var(--hub-muted)] truncate">
                @{conv.peerUsername}
                {conv.peerCollege ? ` · ${conv.peerCollege}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onBlockUser(conv.peerId);
              setActiveId(null);
            }}
            aria-label={`Block ${conv.peerName}`}
            className="h-9 w-9 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-300 hover:bg-white/[0.08] transition shrink-0"
          >
            <Ban className="h-4 w-4" />
          </button>
        </div>

        {/* Message Stream with Subtle Theme Wash */}
        <div
          className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3"
          style={{
            background:
              'radial-gradient(ellipse at 80% 10%, rgba(var(--hub-accent-2-rgb), 0.08) 0%, transparent 55%), radial-gradient(ellipse at 15% 88%, rgba(var(--hub-accent-rgb), 0.07) 0%, transparent 55%)',
          }}
        >
          {conv.messages.map((msg) => {
            const mine = msg.senderId === myId;
            return (
              <div
                key={msg.id}
                className={`flex flex-col hub-msg-in ${mine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[82%] px-4 py-2.5 text-sm leading-relaxed ${
                    mine
                      ? 'hub-primary-btn rounded-[20px] rounded-br-md'
                      : 'bg-white/[0.08] backdrop-blur-md border border-white/12 text-slate-100 rounded-[20px] rounded-bl-md'
                  }`}
                >
                  {msg.text}
                </div>
                <span className="mt-1 px-1 text-[11px] text-[var(--hub-muted)] tabular-nums">
                  {formatRelativeTime(msg.createdAtMs)}
                </span>
              </div>
            );
          })}
        </div>

        {/* Request Gate OR Modern Composer */}
        {isRequest ? (
          <div className="p-4 sm:p-5 border-t border-white/10 bg-white/[0.03] space-y-3">
            <div className="flex items-start gap-2.5 text-xs text-slate-300">
              <Shield className="h-4 w-4 text-[var(--hub-accent)] shrink-0 mt-0.5" />
              <p>
                Message request from someone you don&rsquo;t follow. Accept to move this chat to your Inbox, or decline safely.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onRespondRequest(conv.id, 'accept')}
                className="flex-1 rounded-full hub-primary-btn py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Check className="h-4 w-4" />
                Accept
              </button>
              <button
                type="button"
                onClick={() => {
                  onRespondRequest(conv.id, 'decline');
                  setActiveId(null);
                }}
                className="flex-1 rounded-full glass-control py-2.5 text-sm font-medium text-slate-200 hover:text-rose-300 inline-flex items-center justify-center gap-1.5"
              >
                <X className="h-4 w-4" />
                Decline
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSend} className="p-3 sm:p-4 border-t border-white/10 bg-white/[0.02] flex items-center gap-2">
            <label htmlFor="chat-message-input" className="sr-only">
              Write a message
            </label>
            <input
              id="chat-message-input"
              type="text"
              maxLength={FIELD_LIMITS.messageMax}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 glass-input rounded-full px-4 py-2.5 text-sm text-white placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message"
              className="h-[42px] w-[42px] rounded-full hub-primary-btn flex items-center justify-center disabled:opacity-40 shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 pb-8 hub-view-enter">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="h-10 w-10 rounded-full ice-orb-btn flex items-center justify-center text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-[var(--font-display)] text-2xl sm:text-[26px] font-bold tracking-tight text-white leading-tight">
              Messages
            </h1>
            <p className="text-xs text-[var(--hub-muted)]">
              Safe messaging — strangers arrive as requests first.
            </p>
          </div>
        </div>
      </div>

      {/* Desktop Split-View / Mobile Single-Pane */}
      <div className="grid grid-cols-1 md:grid-cols-[310px_minmax(0,1fr)] gap-4 items-start">
        {/* Conversation List */}
        <div className={`space-y-3 ${activeConversation ? 'hidden md:block' : 'block'}`}>
          <div className="flex items-center gap-1 p-1 rounded-full glass-input w-full">
            <button
              type="button"
              onClick={() => setBoxTab('inbox')}
              className={`flex-1 px-3 py-2 rounded-full text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                boxTab === 'inbox' ? 'hub-primary-btn' : 'text-slate-300 hover:text-white'
              }`}
            >
              Inbox ({inboxItems.length})
            </button>
            <button
              type="button"
              onClick={() => setBoxTab('requests')}
              className={`flex-1 px-3 py-2 rounded-full text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                boxTab === 'requests' ? 'hub-primary-btn' : 'text-slate-300 hover:text-white'
              }`}
            >
              Requests ({requestItems.length})
            </button>
          </div>

          <section className="glass-panel rounded-[26px] divide-y divide-white/[0.08] overflow-hidden">
            {displayedList.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--hub-muted)]">
                {boxTab === 'inbox'
                  ? 'No active conversations yet.'
                  : 'No pending message requests.'}
              </div>
            ) : (
              displayedList.map((conv) => {
                const isSelected = activeConversation?.id === conv.id;
                return (
                  <div
                    key={conv.id}
                    className={`px-4 py-3.5 flex items-center justify-between gap-2.5 transition ${
                      isSelected
                        ? 'bg-white/[0.09]'
                        : conv.unreadCount > 0
                          ? 'bg-[var(--hub-accent)]/[0.06]'
                          : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveId(conv.id)}
                      className="flex-1 flex items-center gap-3 text-left min-w-0"
                    >
                      <Avatar
                        initials={conv.peerInitials}
                        tone={conv.peerTone}
                        alt={conv.peerName}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-white truncate">
                            {conv.peerName}
                          </span>
                          <span className="text-[11px] text-[var(--hub-muted)] tabular-nums shrink-0">
                            {formatRelativeTime(conv.updatedAtMs)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300/85 truncate mt-0.5">{conv.lastMessage}</p>
                      </div>
                    </button>

                    {boxTab === 'requests' && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRespondRequest(conv.id, 'accept')}
                          aria-label={`Accept request from ${conv.peerName}`}
                          className="rounded-full hub-primary-btn px-2.5 py-1 text-[11px] font-semibold"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondRequest(conv.id, 'decline')}
                          aria-label={`Decline request from ${conv.peerName}`}
                          className="rounded-full glass-control px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:text-rose-300"
                        >
                          Decline
                        </button>
                      </div>
                    )}

                    {boxTab === 'inbox' && conv.unreadCount > 0 && (
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: 'var(--hub-accent)' }}
                        aria-label="Unread messages"
                      />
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
            renderThread(activeConversation, true)
          ) : (
            <div className="hub-solid-card rounded-[28px] min-h-[60vh] flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="h-12 w-12 rounded-2xl glass-control flex items-center justify-center text-[var(--hub-accent)]">
                <MessageCircle className="h-5 w-5" />
              </div>
              <p className="font-[var(--font-display)] text-lg font-semibold text-white">
                Select a conversation
              </p>
              <p className="text-xs text-[var(--hub-muted)] max-w-xs">
                Pick a thread from your inbox or review pending message requests safely.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
