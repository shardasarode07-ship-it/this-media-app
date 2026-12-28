import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  BellOff,
  Lock,
  MessageSquare,
  Pin,
  Plus,
  Reply,
  Send,
  Users,
  X,
} from 'lucide-react';
import type { UserProfile } from '../../types/hub';
import type { HubRoom, HubRoomCategory } from '../../types/v3';

const ROOM_CATEGORIES: { id: HubRoomCategory; label: string }[] = [
  { id: 'technology', label: 'Technology' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'education', label: 'Education' },
  { id: 'exam_prep', label: 'Exam Prep' },
  { id: 'automobiles', label: 'Automobiles' },
  { id: 'photography', label: 'Photography' },
  { id: 'music', label: 'Music' },
  { id: 'college', label: 'College' },
  { id: 'general', label: 'General' },
  { id: 'hobbies', label: 'Hobbies' },
];

const QUICK_REACTIONS = ['🔥', '👍', '❤️', '😂'];

interface RoomsPanelProps {
  rooms: HubRoom[];
  currentUser: UserProfile;
  onCreateRoom: (room: {
    name: string;
    description: string;
    rules: string;
    category: HubRoomCategory;
    isPrivate: boolean;
    maxMembers?: number;
  }) => void;
  onToggleJoin: (roomId: string) => void;
  onToggleMute: (roomId: string) => void;
  onArchiveRoom: (roomId: string) => void;
  onSendMessage: (roomId: string, text: string, replyToId?: string) => void;
  onReactMessage: (roomId: string, messageId: string, emoji: string) => void;
  onTogglePinMessage: (roomId: string, messageId: string) => void;
}

export const RoomsPanel: React.FC<RoomsPanelProps> = ({
  rooms,
  currentUser,
  onCreateRoom,
  onToggleJoin,
  onToggleMute,
  onArchiveRoom,
  onSendMessage,
  onReactMessage,
  onTogglePinMessage,
}) => {
  const [catFilter, setCatFilter] = useState<HubRoomCategory | 'all'>('all');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [rules, setRules] = useState('Be respectful. No spam or personal attacks.');
  const [category, setCategory] = useState<HubRoomCategory>('technology');
  const [isPrivate, setIsPrivate] = useState(false);
  const [maxMembers, setMaxMembers] = useState('');
  const [formError, setFormError] = useState('');

  const [draftMsg, setDraftMsg] = useState('');
  const [replyToId, setReplyToId] = useState<string | null>(null);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? null;

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => (catFilter === 'all' ? true : r.category === catFilter));
  }, [rooms, catFilter]);

  useEffect(() => {
    if (!createOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreateOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setFormError('Enter a room name.');
      return;
    }
    const rawMax = maxMembers.trim();
    let parsedMax: number | undefined;
    if (rawMax) {
      if (!/^\d+$/.test(rawMax)) {
        setFormError('Member limit must be a whole number of at least 2.');
        return;
      }
      parsedMax = Number(rawMax);
      if (!Number.isSafeInteger(parsedMax) || parsedMax < 2) {
        setFormError('Member limit must be a whole number of at least 2.');
        return;
      }
    }
    onCreateRoom({
      name: cleanName.slice(0, 60),
      description: description.trim().slice(0, 240),
      rules: rules.trim().slice(0, 300),
      category,
      isPrivate,
      maxMembers: parsedMax,
    });
    setName('');
    setDescription('');
    setMaxMembers('');
    setFormError('');
    setCreateOpen(false);
  };

  if (activeRoom) {
    const isMember = activeRoom.memberIds.includes(currentUser.uid);
    const isOwner = activeRoom.ownerId === currentUser.uid;
    const isMuted = activeRoom.mutedByIds.includes(currentUser.uid);
    const pinned = activeRoom.messages.filter((m) => m.pinned);
    const replyTarget = replyToId ? activeRoom.messages.find((m) => m.id === replyToId) : null;

    return (
      <div className="space-y-3.5">
        <div className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActiveRoomId(null);
                setReplyToId(null);
              }}
              aria-label="Back to rooms"
              className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                {activeRoom.isPrivate && <Lock className="h-3.5 w-3.5 text-[var(--hub-accent)] shrink-0" />}
                <h3 className="font-[var(--font-display)] text-base font-bold text-white truncate">
                  {activeRoom.name}
                </h3>
                {activeRoom.status === 'archived' && (
                  <span className="text-[10.5px] font-mono text-amber-300">Archived</span>
                )}
              </div>
              <p className="text-[11.5px] text-[var(--hub-muted)] truncate">
                {activeRoom.memberIds.length}
                {activeRoom.maxMembers ? `/${activeRoom.maxMembers}` : ''} members · {activeRoom.category.replace('_', ' ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleMute(activeRoom.id)}
              aria-label={isMuted ? 'Unmute room' : 'Mute room'}
              className={`h-8 w-8 ice-orb-btn flex items-center justify-center ${
                isMuted ? 'text-amber-300' : 'text-[#C5C1CE]'
              }`}
            >
              <BellOff className="h-3.5 w-3.5" />
            </button>
            {isOwner && activeRoom.status === 'open' && (
              <button
                type="button"
                onClick={() => onArchiveRoom(activeRoom.id)}
                aria-label="Archive room"
                className="h-8 w-8 ice-orb-btn flex items-center justify-center text-[#C5C1CE] hover:text-amber-300"
              >
                <Archive className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              disabled={isOwner}
              onClick={() => onToggleJoin(activeRoom.id)}
              className={`px-3 py-1.5 text-xs font-semibold disabled:opacity-70 disabled:cursor-default ${
                isMember ? 'glass-control text-[#D8D5E0]' : 'hub-primary-btn'
              }`}
            >
              {isOwner ? 'Owner' : isMember ? 'Leave' : 'Join'}
            </button>
          </div>
        </div>

        {activeRoom.rules && (
          <p className="text-[11.5px] text-[var(--hub-muted)] px-1">
            Rules: {activeRoom.rules}
          </p>
        )}

        {pinned.length > 0 && (
          <div className="rounded-xl bg-cyan-500/[0.08] border border-cyan-400/25 px-3.5 py-2.5 space-y-1">
            <p className="text-[10.5px] font-mono uppercase tracking-wider text-[var(--hub-accent)] inline-flex items-center gap-1">
              <Pin className="h-3 w-3" />
              Pinned
            </p>
            <p className="text-xs text-slate-200">{pinned[pinned.length - 1].text}</p>
          </div>
        )}

        <div className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-3.5 min-h-[240px] max-h-[420px] overflow-y-auto space-y-3">
          {activeRoom.messages.length === 0 ? (
            <div className="py-14 text-center space-y-1.5">
              <MessageSquare className="h-5 w-5 text-[var(--hub-muted)] mx-auto" />
              <p className="text-xs text-[var(--hub-muted)]">No messages in this room yet. Start the topic.</p>
            </div>
          ) : (
            activeRoom.messages.map((msg) => {
              const parent = msg.replyToId ? activeRoom.messages.find((m) => m.id === msg.replyToId) : null;
              return (
                <div key={msg.id} className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      {msg.senderName}{' '}
                      <span className="font-normal text-[var(--hub-muted)]">@{msg.senderUsername}</span>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setReplyToId(msg.id)}
                        aria-label="Reply to message"
                        className="p-1 text-[#9A96A3] hover:text-white"
                      >
                        <Reply className="h-3 w-3" />
                      </button>
                      {(isOwner || msg.senderId === currentUser.uid) && (
                        <button
                          type="button"
                          onClick={() => onTogglePinMessage(activeRoom.id, msg.id)}
                          aria-label={msg.pinned ? 'Unpin message' : 'Pin message'}
                          className={`p-1 ${msg.pinned ? 'text-[var(--hub-accent)]' : 'text-[#9A96A3] hover:text-white'}`}
                        >
                          <Pin className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  {parent && (
                    <p className="text-[11px] text-[var(--hub-muted)] border-l-2 border-[var(--hub-accent)]/50 pl-2 truncate">
                      Replying to {parent.senderName}: {parent.text}
                    </p>
                  )}
                  <p className="text-sm text-[#E8E6EE] leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {QUICK_REACTIONS.map((emoji) => {
                      const entry = msg.reactions.find((r) => r.emoji === emoji);
                      const reacted = entry?.userIds.includes(currentUser.uid) ?? false;
                      const count = entry?.userIds.length ?? 0;
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => onReactMessage(activeRoom.id, msg.id, emoji)}
                          className={`px-2 py-0.5 rounded-full text-[11px] border transition ${
                            reacted
                              ? 'bg-cyan-500/20 border-cyan-400/40 text-white'
                              : 'bg-white/[0.03] border-white/[0.08] text-[#B8B4C2] hover:text-white'
                          }`}
                        >
                          {emoji}
                          {count > 0 ? ` ${count}` : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = draftMsg.trim();
            if (!clean || !isMember || activeRoom.status === 'archived') return;
            onSendMessage(activeRoom.id, clean, replyToId ?? undefined);
            setDraftMsg('');
            setReplyToId(null);
          }}
          className="space-y-1.5"
        >
          {replyTarget && (
            <div className="flex items-center justify-between text-[11.5px] text-[var(--hub-muted)] px-2">
              <span className="truncate">Replying to {replyTarget.senderName}: {replyTarget.text}</span>
              <button type="button" onClick={() => setReplyToId(null)} className="text-white ml-2">
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={draftMsg}
              disabled={!isMember || activeRoom.status === 'archived'}
              onChange={(e) => setDraftMsg(e.target.value)}
              placeholder={
                activeRoom.status === 'archived'
                  ? 'Room is archived'
                  : isMember
                    ? `Message #${activeRoom.name}`
                    : 'Join this room to message'
              }
              className="flex-1 glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!isMember || activeRoom.status === 'archived' || !draftMsg.trim()}
              aria-label="Send room message"
              className="h-10 w-10 hub-primary-btn flex items-center justify-center shrink-0 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-bold text-white">HUB Rooms</h2>
          <p className="text-xs text-[var(--hub-muted)]">
            Topic-based spaces for tech, exam prep, music, gaming &amp; campus life.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-3.5 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          New room
        </button>
      </div>

      <div className="flex items-center gap-1 p-1 hub-seg-track overflow-x-auto no-scrollbar max-w-full">
        <button
          type="button"
          onClick={() => setCatFilter('all')}
          className={`px-2.5 py-1.5 text-[11.5px] font-semibold transition-[transform,filter] duration-100 whitespace-nowrap shrink-0 ${
            catFilter === 'all' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
          }`}
        >
          All
        </button>
        {ROOM_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCatFilter(cat.id)}
            className={`px-2.5 py-1.5 text-[11.5px] font-semibold transition-[transform,filter] duration-100 whitespace-nowrap shrink-0 ${
              catFilter === cat.id ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {filteredRooms.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center space-y-2.5">
          <MessageSquare className="h-6 w-6 text-[var(--hub-accent)] mx-auto" />
          <p className="text-sm font-semibold text-white">No rooms in this category yet</p>
          <p className="text-xs text-[var(--hub-muted)] max-w-xs mx-auto">
            Create a public or private topic room with rules and member limits.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="mt-1 px-4 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Create room
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredRooms.map((room) => {
            const isMember = room.memberIds.includes(currentUser.uid);
            return (
              <div
                key={room.id}
                className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-accent)]">
                      {room.category.replace('_', ' ')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--hub-muted)] tabular-nums">
                      {room.isPrivate && <Lock className="h-3 w-3 text-violet-300" />}
                      <Users className="h-3 w-3" />
                      {room.memberIds.length}
                      {room.maxMembers ? `/${room.maxMembers}` : ''}
                    </span>
                  </div>
                  <h3 className="font-[var(--font-display)] text-base font-bold text-white truncate">
                    {room.name}
                  </h3>
                  {room.description && (
                    <p className="text-xs text-[#C5C1CE] line-clamp-2">{room.description}</p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[var(--hub-muted)] tabular-nums">
                    {room.messages.length} msg{room.messages.length === 1 ? '' : 's'}
                    {room.status === 'archived' ? ' · Archived' : ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {!isMember && room.status === 'open' && !room.isPrivate && (
                      <button
                        type="button"
                        onClick={() => onToggleJoin(room.id)}
                        className="px-3 py-1.5 glass-control text-xs font-semibold text-white"
                      >
                        Join
                      </button>
                    )}
                    {room.isPrivate && !isMember ? (
                      <span className="px-3 py-1.5 rounded-[10px_4px_10px_4px] border border-white/10 text-xs font-medium text-[var(--hub-muted)] inline-flex items-center gap-1">
                        <Lock className="h-3 w-3" />
                        Invite only
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveRoomId(room.id)}
                        className="px-3 py-1.5 hub-primary-btn text-xs font-semibold"
                      >
                        Open
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#030710]/75 backdrop-blur-md p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create room"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-md rounded-t-[26px] sm:rounded-[26px] p-5 space-y-4 max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-[var(--font-display)] text-lg font-bold text-white">Create room</h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close create room" className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                placeholder="Room name"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={240}
                placeholder="What is this room about?"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 resize-none"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  aria-label="Room category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as HubRoomCategory)}
                  className="glass-input rounded-xl px-3 py-2 text-xs text-white bg-[#0d111a]"
                >
                  {ROOM_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={2}
                  value={maxMembers}
                  onChange={(e) => setMaxMembers(e.target.value)}
                  placeholder="Max members (opt)"
                  className="glass-input rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500"
                />
              </div>
              <input
                type="text"
                value={rules}
                onChange={(e) => setRules(e.target.value)}
                maxLength={300}
                placeholder="Room rules"
                className="w-full glass-input rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500"
              />
              <label className="flex items-center gap-2 text-xs text-[#D8D5E0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="accent-[var(--hub-accent)]"
                />
                Private room (invite / member controlled)
              </label>
              {formError && <p role="alert" className="text-xs font-medium text-rose-300">{formError}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 glass-control text-xs font-semibold text-[#D8D5E0]">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 hub-primary-btn text-xs font-semibold">
                  Create room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
