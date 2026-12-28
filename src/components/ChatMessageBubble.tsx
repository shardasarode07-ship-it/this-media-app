import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCheck,
  Clock,
  Copy,
  CornerUpLeft,
  Download,
  FileText,
  Forward,
  Music,
  Pencil,
  Pin,
  Play,
  Share2,
  SmilePlus,
  Trash2,
} from 'lucide-react';
import type { ChatReactionEmoji, MessageAttachment, MessageItem } from '../types/hub';
import {
  CHAT_REACTIONS,
  formatChatTime,
  formatFileSize,
  isSafeMediaUrl,
} from '../utils/hubLogic';
import { ChatVoiceBubble } from './ChatVoiceBubble';
import { Avatar } from './GlassUI';

interface ChatMessageBubbleProps {
  message: MessageItem;
  isMine: boolean;
  isLatestOutgoing?: boolean;
  showReadReceipts?: boolean;
  myId: string;
  peerInitials: string;
  peerTone: string;
  peerName: string;
  showPeerAvatar: boolean;
  onReact: (messageId: string, emoji: ChatReactionEmoji) => void;
  onReply: (message: MessageItem) => void;
  onEdit: (message: MessageItem) => void;
  onForward: (message: MessageItem) => void;
  onShare: (message: MessageItem) => void;
  onTogglePin: (messageId: string) => void;
  onToggleSave: (messageId: string) => void;
  onDelete: (messageId: string) => void;
  onCopy: (text: string) => void;
  onOpenAttachment: (attachment: MessageAttachment) => void;
}

export const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({
  message,
  isMine,
  isLatestOutgoing = false,
  showReadReceipts = true,
  myId,
  peerInitials,
  peerTone,
  peerName,
  showPeerAvatar,
  onReact,
  onReply,
  onEdit,
  onForward,
  onShare,
  onTogglePin,
  onToggleSave,
  onDelete,
  onCopy,
  onOpenAttachment,
}) => {
  const [actionsOpen, setActionsOpen] = useState(false);

  const attachments = message.attachments ?? [];
  const images = attachments.filter((a) => a.kind === 'image');
  const videos = attachments.filter((a) => a.kind === 'video');
  const files = attachments.filter((a) => a.kind === 'file');

  const hasText = message.text.trim().length > 0;
  const reactions = (message.reactions ?? []).filter((r) => r.userIds.length > 0);
  const status = message.status ?? 'sent';

  const renderDeliveryIcon = () => {
    if (!isMine) return null;
    if (status === 'read' && showReadReceipts) {
      return <CheckCheck className="h-3.5 w-3.5 text-[#00F0FF]" aria-label="Read" />;
    }
    if (status === 'delivered' || (status === 'read' && !showReadReceipts)) {
      return <CheckCheck className="h-3.5 w-3.5 text-[#8E9BB0]/70" aria-label="Delivered" />;
    }
    return <Check className="h-3.5 w-3.5 text-[#8E9BB0]/70" aria-label="Sent" />;
  };

  return (
    <div
      className={`group relative flex items-end gap-2 hub-msg-in ${
        isMine ? 'justify-end' : 'justify-start'
      }`}
      onMouseLeave={() => setActionsOpen(false)}
    >
      {/* Incoming peer avatar aligned to last bubble in group */}
      {!isMine && (
        <div className="w-7 shrink-0 flex justify-center mb-5">
          {showPeerAvatar ? (
            <Avatar
              initials={peerInitials}
              tone={peerTone}
              alt={peerName}
              size="xs"
            />
          ) : null}
        </div>
      )}

      <div className={`flex flex-col max-w-[84%] sm:max-w-[72%] ${isMine ? 'items-end' : 'items-start'}`}>
        {/* Contextual Quick Action Toolbar (hover desktop / tap mobile) */}
        <div
          className={`mb-1 flex items-center gap-0.5 flex-wrap max-w-[calc(100vw-44px)] rounded-2xl px-1.5 py-1 hub-date-pill transition-opacity duration-150 ${
            actionsOpen
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto'
          }`}
          role="toolbar"
          aria-label="Message actions"
        >
          {CHAT_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                onReact(message.id, emoji);
                setActionsOpen(false);
              }}
              aria-label={`React with ${emoji}`}
              className="h-7 w-7 rounded-full hover:bg-white/14 flex items-center justify-center text-sm transition active:scale-90"
            >
              {emoji}
            </button>
          ))}
          <span className="h-3.5 w-px bg-white/15 mx-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              onReply(message);
              setActionsOpen(false);
            }}
            aria-label="Reply to message"
            className="h-7 w-7 rounded-full hover:bg-white/14 flex items-center justify-center text-slate-300 hover:text-white transition"
          >
            <CornerUpLeft className="h-3.5 w-3.5" />
          </button>
          {isMine && hasText && (
            <button
              type="button"
              onClick={() => {
                onEdit(message);
                setActionsOpen(false);
              }}
              aria-label="Edit message"
              className="h-7 w-7 rounded-full hover:bg-white/14 flex items-center justify-center text-slate-300 hover:text-white transition"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onForward(message);
              setActionsOpen(false);
            }}
            aria-label="Forward message"
            className="h-7 w-7 rounded-full hover:bg-white/14 flex items-center justify-center text-slate-300 hover:text-white transition"
          >
            <Forward className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              onTogglePin(message.id);
              setActionsOpen(false);
            }}
            aria-label={message.pinned ? 'Unpin message' : 'Pin message'}
            className={`h-7 w-7 rounded-full hover:bg-white/14 flex items-center justify-center transition ${
              message.pinned ? 'text-[var(--chat-accent)]' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Pin className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              onToggleSave(message.id);
              setActionsOpen(false);
            }}
            aria-label={message.saved ? 'Unsave message' : 'Save message'}
            className={`h-7 w-7 rounded-full hover:bg-white/14 flex items-center justify-center transition ${
              message.saved ? 'text-[var(--chat-accent)]' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              onShare(message);
              setActionsOpen(false);
            }}
            aria-label="Share within HUB"
            className="h-7 w-7 rounded-full hover:bg-white/14 flex items-center justify-center text-slate-300 hover:text-white transition"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
          {hasText && (
            <button
              type="button"
              onClick={() => {
                onCopy(message.text);
                setActionsOpen(false);
              }}
              aria-label="Copy message"
              className="h-7 w-7 rounded-full hover:bg-white/14 flex items-center justify-center text-slate-300 hover:text-white transition"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          )}
          {isMine && (
            <button
              type="button"
              onClick={() => {
                onDelete(message.id);
                setActionsOpen(false);
              }}
              aria-label="Delete message"
              className="h-7 w-7 rounded-full hover:bg-rose-500/25 flex items-center justify-center text-slate-300 hover:text-rose-200 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Note reply quote context */}
        {(message.replyToNoteText || message.replyToNoteMusic) && (
          <div
            className={`mb-1 px-3 py-1.5 rounded-[12px] bg-[#0E1422] border border-white/[0.08] text-[11px] text-[#8E9BB0] max-w-full ${
              isMine ? 'text-right' : 'text-left'
            }`}
          >
            <span className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[#00F0FF]">
              Replied to note
            </span>
            {message.replyToNoteText && (
              <span className="block truncate text-[#F3F6FC]/85">&ldquo;{message.replyToNoteText}&rdquo;</span>
            )}
            {message.replyToNoteMusic && (
              <span className="inline-flex items-center gap-1 truncate max-w-full text-[10px]">
                <Music className="h-2.5 w-2.5 shrink-0" />
                {message.replyToNoteMusic}
              </span>
            )}
          </div>
        )}

        {/* Main Solid Graphite / Midnight Bubble (NO blur) */}
        <div
          onClick={() => setActionsOpen((prev) => !prev)}
          className={`relative overflow-hidden space-y-2 transition-transform duration-150 ${
            isMine ? 'hub-bubble-out rounded-br-[4px]' : 'hub-bubble-in rounded-bl-[4px]'
          }`}
          style={{
            padding:
              hasText || message.voice || files.length > 0 || message.replyTo
                ? 'var(--chat-bubble-pad)'
                : '6px',
          }}
        >
          {/* Forwarded attribution */}
          {message.forwardedFrom && (
            <p className="inline-flex items-center gap-1 text-[10.5px] italic text-[#8E9BB0]">
              <Forward className="h-3 w-3 shrink-0" />
              Forwarded from {message.forwardedFrom}
            </p>
          )}

          {/* Quoted reply to an earlier message */}
          {message.replyTo && (
            <div className="rounded-[10px] bg-[#060913]/65 border border-white/[0.08] border-l-2 border-l-[#00F0FF]/70 px-2.5 py-1.5 text-[11px] text-[#8E9BB0] max-w-full">
              <p className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#00F0FF] truncate">
                {message.replyTo.senderName}
              </p>
              <p className="truncate text-[#F3F6FC]/85">{message.replyTo.text}</p>
            </div>
          )}

          {/* Photo / Multiple-image collage preview */}
          {images.length > 0 && (
            <div
              className={`grid gap-1.5 overflow-hidden rounded-[14px] ${
                images.length === 1
                  ? 'grid-cols-1 max-w-[280px]'
                  : 'grid-cols-2 w-[260px] sm:w-[300px]'
              }`}
            >
              {images.slice(0, 4).map((img, idx) => {
                const safeSrc = isSafeMediaUrl(img.url) ? img.url : '';
                const isHeroThird = images.length === 3 && idx === 0;
                const extraCount = idx === 3 && images.length > 4 ? images.length - 4 : 0;
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenAttachment(img);
                    }}
                    aria-label={`Open ${img.name}`}
                    className={`relative overflow-hidden rounded-[12px] bg-slate-900/70 border border-white/10 ${
                      isHeroThird ? 'col-span-2 aspect-[16/9]' : images.length === 1 ? 'aspect-[4/3]' : 'aspect-square'
                    }`}
                  >
                    {safeSrc ? (
                      <img
                        src={safeSrc}
                        alt={img.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover hover:scale-[1.03] transition-transform duration-200"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xs text-slate-400">
                        Photo unavailable
                      </div>
                    )}
                    {extraCount > 0 && (
                      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center text-base font-semibold text-white">
                        +{extraCount}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Video previews */}
          {videos.map((vid) => {
            const safeSrc = isSafeMediaUrl(vid.url) ? vid.url : '';
            return (
              <div
                key={vid.id}
                onClick={(e) => e.stopPropagation()}
                className="relative overflow-hidden rounded-[14px] bg-black/45 border border-white/10 w-[240px] sm:w-[290px]"
              >
                {safeSrc ? (
                  <video
                    src={safeSrc}
                    controls
                    preload="metadata"
                    className="w-full max-h-[240px] object-cover rounded-[14px]"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenAttachment(vid)}
                    className="h-36 w-full flex flex-col items-center justify-center gap-1.5 text-slate-300"
                  >
                    <Play className="h-6 w-6" />
                    <span className="text-xs truncate px-3">{vid.name}</span>
                  </button>
                )}
              </div>
            );
          })}

          {/* File attachment cards */}
          {files.map((file) => {
            const safeSrc = isSafeMediaUrl(file.url) ? file.url : '';
            return (
              <div
                key={file.id}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-2.5 rounded-[12px] bg-[#060913]/65 border border-white/[0.08] px-3 py-2.5 min-w-[215px] max-w-[290px]"
              >
                <div className="h-9 w-9 rounded-[10px] bg-[#141B2D] border border-white/[0.08] flex items-center justify-center text-[#00F0FF] shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#F3F6FC] truncate">{file.name}</p>
                  <p className="text-[10.5px] font-mono text-[#8E9BB0] tabular-nums truncate">
                    {formatFileSize(file.sizeBytes) || 'Document'}
                    {file.isLocalPreviewOnly ? ' · Local preview' : ''}
                  </p>
                </div>
                {safeSrc && (
                  <a
                    href={safeSrc}
                    download={file.name}
                    aria-label={`Download ${file.name}`}
                    className="h-8 w-8 rounded-[8px] bg-[#141B2D] border border-white/[0.08] hover:border-[#00F0FF]/45 flex items-center justify-center text-[#8E9BB0] hover:text-[#00F0FF] shrink-0 transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            );
          })}

          {/* Voice message waveform player */}
          {message.voice && (
            <div onClick={(e) => e.stopPropagation()}>
              <ChatVoiceBubble voice={message.voice} isMine={isMine} />
            </div>
          )}

          {/* Text body */}
          {hasText && (
            <p
              className="leading-relaxed whitespace-pre-wrap break-words"
              style={{ fontSize: 'var(--chat-font-size)' }}
            >
              {message.text}
            </p>
          )}
        </div>

        {/* Reaction chips + Metadata + Timestamp/Read status */}
        <div
          className={`mt-1 flex items-center gap-2 px-1 flex-wrap ${
            isMine ? 'justify-end' : 'justify-start'
          }`}
        >
          {reactions.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              {reactions.map((r) => {
                const reactedByMe = r.userIds.includes(myId);
                return (
                  <button
                    key={r.emoji}
                    type="button"
                    onClick={() => onReact(message.id, r.emoji)}
                    aria-label={`${r.emoji} reaction (${r.userIds.length})`}
                    className={`inline-flex items-center gap-1 rounded-[8px] px-2 py-0.5 text-[11px] border transition active:scale-95 ${
                      reactedByMe
                        ? 'bg-[#00F0FF]/15 border-[#00F0FF]/45 text-[#F3F6FC]'
                        : 'bg-[#141B2D] border-white/[0.08] text-[#F3F6FC]/85 hover:border-white/20'
                    }`}
                  >
                    <span>{r.emoji}</span>
                    {r.userIds.length > 1 && (
                      <span className="tabular-nums text-[10px] font-mono">{r.userIds.length}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.06em] font-mono text-[#8E9BB0] tabular-nums">
            {message.pinned && <Pin className="h-2.5 w-2.5 text-[#00F0FF]" aria-label="Pinned" />}
            {message.saved && <Bookmark className="h-2.5 w-2.5 text-[#00F0FF]" aria-label="Saved" />}
            {message.expiresAtMs && <Clock className="h-2.5 w-2.5 text-[#8E9BB0]" aria-label="Disappearing" />}
            {message.editedAtMs && <span className="italic">edited</span>}
            {isMine && isLatestOutgoing && showReadReceipts && status === 'read' ? (
              <span className="text-[#00F0FF]">Read · {formatChatTime(message.createdAtMs)}</span>
            ) : (
              <>
                <span>{formatChatTime(message.createdAtMs)}</span>
                {renderDeliveryIcon()}
              </>
            )}
            <button
              type="button"
              onClick={() => setActionsOpen((prev) => !prev)}
              aria-label="Message actions"
              className="opacity-70 sm:opacity-0 sm:group-hover:opacity-75 hover:!opacity-100 focus-visible:opacity-100 ml-0.5 transition text-[#8E9BB0] hover:text-[#F3F6FC]"
            >
              <SmilePlus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
