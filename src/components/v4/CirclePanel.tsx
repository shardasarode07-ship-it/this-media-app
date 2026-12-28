import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BellOff,
  Lock,
  Pin,
  Plus,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { UserProfile } from '../../types/hub';
import type { HubCircle } from '../../types/v4';

interface CirclePanelProps {
  circles: HubCircle[];
  currentUser: UserProfile;
  candidateUsers: UserProfile[];
  onCreateCircle: (name: string, purpose: string, invitedIds: string[]) => void;
  onDeleteCircle: (circleId: string) => void;
  onLeaveCircle: (circleId: string) => void;
  onToggleMute: (circleId: string) => void;
  onSendMessage: (circleId: string, text: string) => void;
  onTogglePinMessage: (circleId: string, messageId: string) => void;
  onCreatePoll: (circleId: string, question: string, options: string[]) => void;
  onVotePoll: (circleId: string, pollId: string, optionId: string) => void;
}

export const CirclePanel: React.FC<CirclePanelProps> = ({
  circles,
  currentUser,
  candidateUsers,
  onCreateCircle,
  onDeleteCircle,
  onLeaveCircle,
  onToggleMute,
  onSendMessage,
  onTogglePinMessage,
  onCreatePoll,
  onVotePoll,
}) => {
  const [activeCircleId, setActiveCircleId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [invitedIds, setInvitedIds] = useState<string[]>([]);

  const [msgDraft, setMsgDraft] = useState('');
  const [pollOpen, setPollOpen] = useState(false);
  const [pollQ, setPollQ] = useState('');
  const [pollA, setPollA] = useState('');
  const [pollB, setPollB] = useState('');
  const [circleError, setCircleError] = useState('');
  const [pollError, setPollError] = useState('');

  useEffect(() => {
    if (!createOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreateOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen]);

  const activeCircle = circles.find((c) => c.id === activeCircleId) ?? null;

  if (activeCircle) {
    const isOwner = activeCircle.ownerId === currentUser.uid;
    const isMuted = activeCircle.mutedByIds.includes(currentUser.uid);
    const pinned = activeCircle.messages.filter((m) => m.pinned);

    return (
      <div className="space-y-3.5">
        <div className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActiveCircleId(null);
                setConfirmDelete(false);
              }}
              aria-label="Back to circles"
              className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-violet-300 shrink-0" />
                <h3 className="font-[var(--font-display)] text-base font-bold text-white truncate">
                  {activeCircle.name}
                </h3>
              </div>
              <p className="text-[11px] text-[var(--hub-muted)] truncate">
                Private Circle · {activeCircle.memberIds.length} {activeCircle.memberIds.length === 1 ? 'member' : 'members'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleMute(activeCircle.id)}
              aria-label={isMuted ? 'Unmute circle' : 'Mute circle'}
              className={`h-8 w-8 ice-orb-btn flex items-center justify-center ${
                isMuted ? 'text-amber-300' : 'text-[#C5C1CE]'
              }`}
            >
              <BellOff className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPollOpen((v) => !v)}
              className="px-2.5 py-1.5 glass-control text-[11px] font-semibold text-white"
            >
              + Poll
            </button>
            {isOwner ? (
              confirmDelete ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCircle(activeCircle.id);
                    setActiveCircleId(null);
                    setConfirmDelete(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-[11px] font-semibold text-rose-200"
                >
                  Confirm
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="Delete circle"
                  className="h-8 w-8 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => {
                  onLeaveCircle(activeCircle.id);
                  setActiveCircleId(null);
                }}
                className="px-2.5 py-1.5 glass-control text-[11px] font-semibold text-rose-200"
              >
                Leave
              </button>
            )}
          </div>
        </div>

        {pollOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const opts = [pollA.trim(), pollB.trim()].filter(Boolean);
              if (!pollQ.trim() || opts.length < 2) {
                setPollError('Enter a question and both poll options.');
                return;
              }
              if (opts[0].toLowerCase() === opts[1].toLowerCase()) {
                setPollError('Poll options must be different.');
                return;
              }
              onCreatePoll(activeCircle.id, pollQ.trim(), opts);
              setPollQ('');
              setPollA('');
              setPollB('');
              setPollError('');
              setPollOpen(false);
            }}
            className="rounded-[18px] bg-[#0e1119]/95 border border-violet-400/25 p-3.5 space-y-2"
          >
            <input type="text" value={pollQ} onChange={(e) => setPollQ(e.target.value)} placeholder="Group poll question..." className="w-full glass-input rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-slate-500" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" value={pollA} onChange={(e) => setPollA(e.target.value)} placeholder="Option 1" className="glass-input rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-slate-500" />
              <input type="text" value={pollB} onChange={(e) => setPollB(e.target.value)} placeholder="Option 2" className="glass-input rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-slate-500" />
            </div>
            {pollError && <p role="alert" className="text-[11px] font-medium text-rose-300">{pollError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPollOpen(false)} className="text-[11px] text-[var(--hub-muted)]">Cancel</button>
              <button type="submit" className="px-3 py-1 hub-primary-btn text-[11px] font-semibold">Post poll</button>
            </div>
          </form>
        )}

        {activeCircle.polls.length > 0 && (
          <div className="space-y-2">
            {activeCircle.polls.map((poll) => {
              const total = poll.options.reduce((s, o) => s + o.voterIds.length, 0);
              return (
                <div key={poll.id} className="rounded-[16px] bg-[#0e1119]/95 border border-white/[0.08] p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-white">{poll.question}</p>
                  <div className="space-y-1.5">
                    {poll.options.map((opt) => {
                      const voted = opt.voterIds.includes(currentUser.uid);
                      const pct = total > 0 ? Math.round((opt.voterIds.length / total) * 100) : 0;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onVotePoll(activeCircle.id, poll.id, opt.id)}
                          className={`relative w-full overflow-hidden rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                            voted ? 'border-[var(--hub-accent)]/60 bg-cyan-500/[0.08]' : 'border-white/[0.08] bg-white/[0.03]'
                          }`}
                        >
                          <div className="absolute inset-y-0 left-0 bg-[var(--hub-accent)]/15" style={{ width: `${pct}%` }} aria-hidden="true" />
                          <div className="relative flex justify-between gap-2">
                            <span className="text-white">{opt.label}</span>
                            <span className="font-mono text-[10.5px] text-[var(--hub-accent)]">{pct}%</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {pinned.length > 0 && (
          <div className="rounded-xl bg-cyan-500/[0.08] border border-cyan-400/25 px-3.5 py-2 text-xs text-slate-200 flex items-center gap-2">
            <Pin className="h-3.5 w-3.5 text-[var(--hub-accent)] shrink-0" />
            <span className="truncate">{pinned[pinned.length - 1].text}</span>
          </div>
        )}

        <div className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-3.5 min-h-[200px] max-h-[340px] overflow-y-auto space-y-2.5">
          {activeCircle.messages.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--hub-muted)]">No updates yet in this private Circle.</p>
          ) : (
            activeCircle.messages.map((m) => (
              <div key={m.id} className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">{m.senderName}</span>
                  {(isOwner || m.senderId === currentUser.uid) && (
                    <button
                      type="button"
                      onClick={() => onTogglePinMessage(activeCircle.id, m.id)}
                      aria-label={m.pinned ? 'Unpin update' : 'Pin update'}
                      className={m.pinned ? 'text-[var(--hub-accent)]' : 'text-[#8E8A98] hover:text-white'}
                    >
                      <Pin className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <p className="text-xs text-[#E8E6EE] leading-relaxed">{m.text}</p>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!msgDraft.trim()) return;
            onSendMessage(activeCircle.id, msgDraft.trim());
            setMsgDraft('');
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={msgDraft}
            onChange={(e) => setMsgDraft(e.target.value)}
            placeholder={`Share an update with ${activeCircle.name}...`}
            className="flex-1 glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={!msgDraft.trim()}
            aria-label="Send circle update"
            className="h-10 w-10 hub-primary-btn flex items-center justify-center shrink-0 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-bold text-white flex items-center gap-2">
            <Users className="h-4 w-4 text-[var(--hub-accent)]" />
            HUB Circle
          </h2>
          <p className="text-xs text-[var(--hub-muted)]">
            Private invite-only spaces for friends, classmates, clubs &amp; project teams.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-3.5 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          Create Circle
        </button>
      </div>

      {circles.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center space-y-2.5">
          <Lock className="h-6 w-6 text-violet-300 mx-auto" />
          <p className="text-sm font-semibold text-white">No private Circles yet</p>
          <p className="text-xs text-[var(--hub-muted)] max-w-xs mx-auto">
            Create an invite-only Circle with group polls, pinned updates &amp; private conversation.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="mt-1 px-4 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Start a Circle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {circles.map((c) => (
            <div key={c.id} className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-violet-300 inline-flex items-center gap-1">
                  <Lock className="h-3 w-3" />
                  Private · {c.memberIds.length} {c.memberIds.length === 1 ? 'member' : 'members'}
                </span>
                <h3 className="font-[var(--font-display)] text-base font-bold text-white truncate">{c.name}</h3>
                {c.purpose && <p className="text-xs text-[#C5C1CE] line-clamp-2">{c.purpose}</p>}
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-[var(--hub-muted)] tabular-nums">
                  {c.polls.length} polls · {c.messages.length} updates
                </span>
                <button
                  type="button"
                  onClick={() => setActiveCircleId(c.id)}
                  className="px-3 py-1.5 hub-primary-btn text-xs font-semibold"
                >
                  Open
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#030710]/75 backdrop-blur-md p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create Circle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-md rounded-t-[26px] sm:rounded-[26px] p-5 space-y-4 max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-[var(--font-display)] text-lg font-bold text-white">Create private Circle</h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close create circle" className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) {
                  setCircleError('Enter a Circle name.');
                  return;
                }
                onCreateCircle(name.trim().slice(0, 50), purpose.trim().slice(0, 180), invitedIds);
                setName('');
                setPurpose('');
                setInvitedIds([]);
                setCircleError('');
                setCreateOpen(false);
              }}
              className="space-y-3"
            >
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} placeholder="Circle name" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500" />
              <input type="text" value={purpose} onChange={(e) => setPurpose(e.target.value)} maxLength={180} placeholder="Purpose (e.g. Finals study crew)" className="w-full glass-input rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500" />
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-[#C5C1CE] inline-flex items-center gap-1">
                  <UserPlus className="h-3 w-3 text-[var(--hub-accent)]" />
                  Invite people (optional)
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {candidateUsers.map((u) => {
                    const selected = invitedIds.includes(u.uid);
                    return (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() =>
                          setInvitedIds((prev) =>
                            prev.includes(u.uid) ? prev.filter((id) => id !== u.uid) : [...prev, u.uid],
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                          selected
                            ? 'bg-cyan-500/20 border-cyan-400/50 text-white'
                            : 'bg-white/[0.03] border-white/[0.08] text-[#B8B4C2]'
                        }`}
                      >
                        @{u.username}
                      </button>
                    );
                  })}
                </div>
              </div>
              {circleError && <p role="alert" className="text-xs font-medium text-rose-300">{circleError}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 glass-control text-xs font-semibold text-[#D8D5E0]">Cancel</button>
                <button type="submit" className="px-5 py-2 hub-primary-btn text-xs font-semibold">Create Circle</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
