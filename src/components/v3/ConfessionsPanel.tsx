import React, { useEffect, useMemo, useState } from 'react';
import { Check, Flag, MessageCircle, ShieldAlert, Trash2 } from 'lucide-react';
import type { CollegeHub, UserProfile } from '../../types/hub';
import type { HubConfession } from '../../types/v3';
import { checkConfessionRateLimit } from '../../utils/v3Logic';

const CONFESSION_EMOJIS = ['❤️', '😮', '🤝', '💡'];

interface ConfessionsPanelProps {
  confessions: HubConfession[];
  hubs: CollegeHub[];
  currentUser: UserProfile;
  lastSubmittedAtMs: number | null;
  onSubmitConfession: (hubId: string, hubName: string, text: string) => void;
  onReactConfession: (id: string, emoji: string) => void;
  onCommentConfession: (id: string, text: string) => void;
  onModerateConfession: (id: string, status: 'approved' | 'removed') => void;
  onReportConfession: (id: string) => void;
}

export const ConfessionsPanel: React.FC<ConfessionsPanelProps> = ({
  confessions,
  hubs,
  currentUser,
  lastSubmittedAtMs,
  onSubmitConfession,
  onReactConfession,
  onCommentConfession,
  onModerateConfession,
  onReportConfession,
}) => {
  const [selectedHubId, setSelectedHubId] = useState(hubs[0]?.id || 'general');
  const [draft, setDraft] = useState('');
  const [viewMode, setViewMode] = useState<'approved' | 'pending'>('approved');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [mySubmittedIds, setMySubmittedIds] = useState<string[]>([]);
  const [hiddenReplyIds, setHiddenReplyIds] = useState<string[]>([]);

  useEffect(() => {
    if (!lastSubmittedAtMs) return;
    const check = checkConfessionRateLimit(lastSubmittedAtMs, nowMs);
    if (check.allowed) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [lastSubmittedAtMs, nowMs]);

  const rate = checkConfessionRateLimit(lastSubmittedAtMs, nowMs);

  const visibleList = useMemo(() => {
    return confessions
      .filter((c) => c.status === viewMode)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [confessions, viewMode]);

  const pendingCount = confessions.filter((c) => c.status === 'pending').length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (clean.length < 6) {
      setErrorMsg('Write at least 6 characters.');
      return;
    }
    const check = checkConfessionRateLimit(lastSubmittedAtMs);
    if (!check.allowed) {
      setErrorMsg(`Please wait ${check.waitSec}s before posting again.`);
      return;
    }
    const hub = hubs.find((h) => h.id === selectedHubId);
    onSubmitConfession(hub?.id || 'general', hub?.shortName || 'Campus', clean.slice(0, 400));
    setNowMs(Date.now());
    setDraft('');
    setErrorMsg('');
    setViewMode('pending');
  };

  useEffect(() => {
    if (!lastSubmittedAtMs) return;
    const mine = confessions.find((c) => c.createdAtMs === lastSubmittedAtMs);
    if (mine && !mySubmittedIds.includes(mine.id)) {
      setMySubmittedIds((prev) => [...prev, mine.id]);
    }
  }, [confessions, lastSubmittedAtMs, mySubmittedIds]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-[var(--font-display)] text-lg font-bold text-white">HUB Confessions</h2>
        <p className="text-xs text-[var(--hub-muted)]">
          Moderated anonymous campus notes — separate from the Home feed.
        </p>
      </div>

      {/* Honest Privacy & Moderation Notice */}
      <div className="rounded-[18px] bg-violet-500/[0.08] border border-violet-400/25 p-3.5 flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 text-violet-300 shrink-0 mt-0.5" />
        <p className="text-[11.5px] text-violet-100/90 leading-relaxed">
          Author names are never shown publicly. Submissions enter moderation before appearing in Approved. Absolute anonymity is not guaranteed if safety or abuse records are required on a production server. No harassment, threats, or doxxing.
        </p>
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <select
            aria-label="Select college community"
            value={selectedHubId}
            onChange={(e) => setSelectedHubId(e.target.value)}
            className="glass-input rounded-xl px-3 py-1.5 text-xs text-white bg-[#0d111a]"
          >
            {hubs.map((h) => (
              <option key={h.id} value={h.id}>{h.shortName}</option>
            ))}
            <option value="general">General Campus</option>
          </select>
          <span className="text-[11px] font-mono text-[var(--hub-muted)]">
            {rate.allowed ? 'Ready to submit' : `Cooldown: ${rate.waitSec}s`}
          </span>
        </div>
        <textarea
          rows={3}
          maxLength={400}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Share an anonymous campus thought for moderation..."
          className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 resize-none"
        />
        {errorMsg && <p role="alert" className="text-xs font-medium text-rose-300">{errorMsg}</p>}
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono text-[var(--hub-muted)] tabular-nums">{draft.length}/400</span>
          <button
            type="submit"
            disabled={!rate.allowed}
            className="px-4 py-2 hub-primary-btn text-xs font-semibold disabled:opacity-40"
          >
            Submit anonymously
          </button>
        </div>
      </form>

      {/* Moderation queue toggle */}
      <div className="inline-flex items-center gap-1 p-1 hub-seg-track">
        <button
          type="button"
          onClick={() => setViewMode('approved')}
          className={`px-3 py-1.5 text-xs font-semibold transition-[transform,filter] duration-100 ${
            viewMode === 'approved' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
          }`}
        >
          Approved
        </button>
        <button
          type="button"
          onClick={() => setViewMode('pending')}
          className={`px-3 py-1.5 text-xs font-semibold transition-[transform,filter] duration-100 ${
            viewMode === 'pending' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
          }`}
        >
          Moderation queue{pendingCount > 0 ? ` (${pendingCount})` : ''}
        </button>
      </div>

      {visibleList.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center">
          <p className="text-sm font-medium text-white">
            {viewMode === 'approved' ? 'No approved confessions yet' : 'Moderation queue is clear'}
          </p>
          <p className="text-xs text-[var(--hub-muted)] mt-1">
            {viewMode === 'approved'
              ? 'Submissions appear here only after moderation approval.'
              : 'New anonymous submissions wait here for review.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleList.map((item) => (
            <article key={item.id} className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-accent)]">
                  Anonymous · {item.hubName}
                </span>
                <div className="flex items-center gap-1.5">
                  {viewMode === 'pending' && (
                    mySubmittedIds.includes(item.id) ? (
                      <span className="text-[10.5px] font-mono text-amber-300/90 px-1.5">
                        Awaiting reviewer
                      </span>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onModerateConfession(item.id, 'approved')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-[11px] font-semibold text-emerald-200 inline-flex items-center gap-1"
                        >
                          <Check className="h-3 w-3" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onModerateConfession(item.id, 'removed')}
                          className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-400/30 text-[11px] font-semibold text-rose-200 inline-flex items-center gap-1"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </button>
                      </>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => onReportConfession(item.id)}
                    aria-label="Report confession"
                    className="h-7 w-7 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300"
                  >
                    <Flag className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#F2F0F5] leading-relaxed whitespace-pre-wrap">{item.text}</p>

              <div className="flex flex-wrap items-center gap-1.5">
                {CONFESSION_EMOJIS.map((emoji) => {
                  const r = item.reactions.find((x) => x.emoji === emoji);
                  const active = r?.userIds.includes(currentUser.uid) ?? false;
                  const count = r?.userIds.length ?? 0;
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => onReactConfession(item.id, emoji)}
                      className={`px-2.5 py-0.5 rounded-full text-xs border transition ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400/40 text-white'
                          : 'bg-white/[0.03] border-white/[0.08] text-[#B8B4C2]'
                      }`}
                    >
                      {emoji}
                      {count > 0 ? ` ${count}` : ''}
                    </button>
                  );
                })}
                {item.reportsCount > 0 && (
                  <span className="ml-auto text-[10.5px] font-mono text-rose-300">
                    {item.reportsCount} report{item.reportsCount === 1 ? '' : 's'}
                  </span>
                )}
              </div>

              {item.status === 'approved' && (
                <div className="pt-2 border-t border-white/[0.06] space-y-2">
                  {item.comments
                    .filter((c) => !hiddenReplyIds.includes(c.id))
                    .map((c) => (
                      <div key={c.id} className="text-xs text-[#D0CCD9] flex items-start gap-1.5 group">
                        <MessageCircle className="h-3 w-3 mt-0.5 text-[var(--hub-accent)] shrink-0" />
                        <span className="flex-1 min-w-0 break-words">{c.text}</span>
                        <button
                          type="button"
                          onClick={() => {
                            onReportConfession(item.id);
                            setHiddenReplyIds((prev) => (prev.includes(c.id) ? prev : [...prev, c.id]));
                          }}
                          aria-label="Report and hide reply"
                          className="text-[#9A96A3] hover:text-rose-300 shrink-0 opacity-70 hover:opacity-100"
                        >
                          <Flag className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const text = (commentDrafts[item.id] || '').trim().slice(0, 280);
                      if (!text) return;
                      onCommentConfession(item.id, text);
                      setCommentDrafts((prev) => ({ ...prev, [item.id]: '' }));
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      maxLength={280}
                      value={commentDrafts[item.id] || ''}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Add an anonymous reply (max 280 chars)..."
                      className="flex-1 glass-input rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-slate-500"
                    />
                    <button type="submit" className="px-3 py-1.5 glass-control text-xs font-semibold text-white">
                      Reply
                    </button>
                  </form>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
