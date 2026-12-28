import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Flag,
  Heart,
  Lock,
  Plus,
  SkipForward,
  Sparkles,
  Trash2,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import type { CollegeHub, UserProfile } from '../../types/hub';
import type {
  DailyDropResponse,
  InterestKey,
  SpotlightCategory,
  SpotlightEntry,
  TimeCapsule,
  TimeCapsuleVisibility,
} from '../../types/v4';
import {
  INTEREST_OPTIONS,
  computeInterestMatches,
  getDailyDropPrompt,
  getLocalDateISO,
  isCapsuleUnlocked,
} from '../../utils/v4Logic';

/* ---------------- HUB Daily Drop ---------------- */

interface DailyDropPanelProps {
  responses: DailyDropResponse[];
  skippedIds: string[];
  currentUser: UserProfile;
  onRespond: (promptId: string, promptText: string, text: string) => void;
  onSkip: (promptId: string) => void;
  onToggleSave: (responseId: string) => void;
  onDelete: (responseId: string) => void;
}

export const DailyDropPanel: React.FC<DailyDropPanelProps> = ({
  responses,
  skippedIds,
  currentUser,
  onRespond,
  onSkip,
  onToggleSave,
  onDelete,
}) => {
  const prompt = getDailyDropPrompt();
  const promptInstanceId = `${prompt.id}_${getLocalDateISO()}`;
  const [draft, setDraft] = useState('');
  const skipped = skippedIds.includes(promptInstanceId) || skippedIds.includes(prompt.id);
  const answeredToday = responses.some(
    (r) =>
      (r.promptId === promptInstanceId || r.promptId === prompt.id) &&
      r.authorId === currentUser.uid,
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-[var(--font-display)] text-lg font-bold text-white flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--hub-accent)]" />
          HUB Daily Drop
        </h2>
        <p className="text-xs text-[var(--hub-muted)]">
          One thoughtful creative prompt each day — answer, save, or skip anytime. Zero streak pressure.
        </p>
      </div>

      <article className="rounded-[22px] bg-gradient-to-br from-cyan-500/[0.12] via-[#0e1119] to-violet-500/[0.12] border border-white/[0.1] p-5 space-y-3.5">
        <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-accent)]">
          Today’s Drop · {prompt.tag}
        </span>
        <h3 className="font-[var(--font-display)] text-xl font-bold text-white leading-snug">
          {prompt.prompt}
        </h3>

        {skipped ? (
          <p className="text-xs text-[var(--hub-muted)]">
            You skipped today’s drop. Come back tomorrow or revisit your saved notes below.
          </p>
        ) : answeredToday ? (
          <p className="text-xs text-emerald-300 font-medium inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5" />
            Response saved. No streaks or pressure — revisit anytime.
          </p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              onRespond(promptInstanceId, prompt.prompt, draft.trim().slice(0, 320));
              setDraft('');
            }}
            className="space-y-2.5"
          >
            <textarea
              rows={3}
              maxLength={320}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write your response..."
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 resize-none"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSkip(promptInstanceId)}
                className="glass-control px-3 py-1.5 text-xs font-medium text-[#C5C1CE] inline-flex items-center gap-1"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Skip today
              </button>
              <button
                type="submit"
                disabled={!draft.trim()}
                className="px-4 py-2 hub-primary-btn text-xs font-semibold disabled:opacity-40"
              >
                Share response
              </button>
            </div>
          </form>
        )}
      </article>

      {responses.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--hub-accent)]">
            Past responses ({responses.length})
          </h3>
          <div className="space-y-2.5">
            {responses.map((res) => (
              <article key={res.id} className="rounded-[18px] bg-[#0e1119]/95 border border-white/[0.08] p-4 space-y-2">
                <p className="text-[11px] text-[var(--hub-muted)]">{res.promptText}</p>
                <p className="text-sm text-[#F2F0F5] leading-relaxed">{res.text}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10.5px] font-mono text-[var(--hub-muted)]">
                    {res.authorName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleSave(res.id)}
                      aria-label={res.saved ? 'Unsave response' : 'Save response'}
                      className={`h-7 w-7 ice-orb-btn flex items-center justify-center ${
                        res.saved ? 'text-[var(--hub-accent)]' : 'text-[#9A96A3]'
                      }`}
                    >
                      <Bookmark className={`h-3 w-3 ${res.saved ? 'fill-current' : ''}`} />
                    </button>
                    {res.authorId === currentUser.uid && (
                      <button
                        type="button"
                        onClick={() => onDelete(res.id)}
                        aria-label="Delete response"
                        className="h-7 w-7 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

/* ---------------- HUB Spotlight ---------------- */

const SPOTLIGHT_CATEGORIES: { id: SpotlightCategory; label: string }[] = [
  { id: 'photography', label: 'Photography' },
  { id: 'art', label: 'Art' },
  { id: 'design', label: 'Design' },
  { id: 'music', label: 'Music' },
  { id: 'coding', label: 'Coding' },
  { id: 'sports', label: 'Sports' },
  { id: 'writing', label: 'Writing' },
  { id: 'fashion', label: 'Fashion' },
];

interface SpotlightPanelProps {
  entries: SpotlightEntry[];
  currentUser: UserProfile;
  onSubmit: (title: string, description: string, category: SpotlightCategory) => void;
  onModerate: (id: string, status: 'approved' | 'removed') => void;
  onToggleAppreciate: (id: string) => void;
  onDelete: (id: string) => void;
  onReport: (entry: SpotlightEntry) => void;
}

export const SpotlightPanel: React.FC<SpotlightPanelProps> = ({
  entries,
  currentUser,
  onSubmit,
  onModerate,
  onToggleAppreciate,
  onDelete,
  onReport,
}) => {
  const [view, setView] = useState<'showcase' | 'queue'>('showcase');
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SpotlightCategory>('design');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!createOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreateOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen]);

  const pendingCount = entries.filter((e) => e.status === 'pending').length;
  const shown = entries
    .filter((e) => e.status === (view === 'showcase' ? 'approved' : 'pending'))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-bold text-white">HUB Spotlight</h2>
          <p className="text-xs text-[var(--hub-muted)]">
            Celebrate student creativity across campus — moderated, attributed, never a ranked popularity contest.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-3.5 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          Submit work
        </button>
      </div>

      <div className="inline-flex items-center gap-1 p-1 hub-seg-track">
        <button
          type="button"
          onClick={() => setView('showcase')}
          className={`px-3 py-1.5 text-xs font-semibold transition-[transform,filter] duration-100 ${
            view === 'showcase' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2]'
          }`}
        >
          Showcase
        </button>
        <button
          type="button"
          onClick={() => setView('queue')}
          className={`px-3 py-1.5 text-xs font-semibold transition-[transform,filter] duration-100 ${
            view === 'queue' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2]'
          }`}
        >
          Review{pendingCount > 0 ? ` (${pendingCount})` : ''}
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center text-xs text-[var(--hub-muted)]">
          {view === 'showcase' ? 'No approved Spotlight showcases yet.' : 'No Spotlight submissions awaiting review.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {shown.map((item) => {
            const appreciated = item.appreciatedByIds.includes(currentUser.uid);
            const isOwner = item.authorId === currentUser.uid;
            return (
              <article key={item.id} className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-accent)]">
                    {item.category} · @{item.authorUsername}
                  </span>
                  <h3 className="font-[var(--font-display)] text-base font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-[#D0CCD9] leading-relaxed">{item.description}</p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  {view === 'queue' ? (
                    isOwner ? (
                      <span className="text-[10.5px] font-mono text-amber-300/90">
                        Awaiting reviewer
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onModerate(item.id, 'approved')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-[11px] font-semibold text-emerald-200"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onModerate(item.id, 'removed')}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-400/30 text-[11px] font-semibold text-rose-200"
                        >
                          Remove
                        </button>
                      </div>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleAppreciate(item.id)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition ${
                        appreciated
                          ? 'bg-rose-500/20 border-rose-400/40 text-rose-100'
                          : 'bg-white/[0.03] border-white/[0.08] text-[#C5C1CE]'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${appreciated ? 'fill-current' : ''}`} />
                      Appreciate
                    </button>
                  )}
                  {isOwner ? (
                    <button type="button" onClick={() => onDelete(item.id)} aria-label="Delete showcase" className="h-7 w-7 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  ) : (
                    <button type="button" onClick={() => onReport(item)} aria-label="Report showcase" className="h-7 w-7 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300">
                      <Flag className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030710]/75 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Submit Spotlight work"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full max-w-md rounded-[26px] p-5 space-y-4 max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-[var(--font-display)] text-lg font-bold text-white">Submit to Spotlight</h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close Spotlight form" className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !description.trim()) {
                  setFormError('Enter both a title and description.');
                  return;
                }
                onSubmit(title.trim().slice(0, 80), description.trim().slice(0, 360), category);
                setTitle('');
                setDescription('');
                setFormError('');
                setCreateOpen(false);
                setView('queue');
              }}
              className="space-y-3"
            >
              <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value as SpotlightCategory)} className="w-full glass-input rounded-xl px-3 py-2 text-xs text-white bg-[#0d111a]">
                {SPOTLIGHT_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Project or piece title" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500" />
              <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={360} placeholder="Share the story behind what you made..." className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 resize-none" />
              {formError && <p role="alert" className="text-xs font-medium text-rose-300">{formError}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 glass-control text-xs font-semibold text-[#D8D5E0]">Cancel</button>
                <button type="submit" className="px-5 py-2 hub-primary-btn text-xs font-semibold">Submit for review</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- HUB Time Capsule ---------------- */

interface TimeCapsulePanelProps {
  capsules: TimeCapsule[];
  currentUser: UserProfile;
  onCreate: (capsule: {
    title: string;
    message: string;
    recipientsLabel: string;
    visibility: TimeCapsuleVisibility;
    unlockDateISO: string;
    consentConfirmed: boolean;
  }) => void;
  onDelete: (id: string) => void;
}

export const TimeCapsulePanel: React.FC<TimeCapsulePanelProps> = ({
  capsules,
  currentUser,
  onCreate,
  onDelete,
}) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [recipientsLabel, setRecipientsLabel] = useState('Future me');
  const [visibility, setVisibility] = useState<TimeCapsuleVisibility>('private');
  const [unlockDateISO, setUnlockDateISO] = useState(() => {
    const d = new Date(Date.now() + 30 * 86_400_000);
    return getLocalDateISO(d);
  });
  const tomorrowISO = getLocalDateISO(new Date(Date.now() + 86_400_000));
  const [consent, setConsent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!createOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreateOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-bold text-white flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--hub-accent)]" />
            HUB Time Capsule
          </h2>
          <p className="text-xs text-[var(--hub-muted)]">
            Seal notes &amp; memories until a chosen future date. You stay in control of visibility and deletion.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-3.5 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          Seal capsule
        </button>
      </div>

      {capsules.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center space-y-2">
          <Lock className="h-6 w-6 text-violet-300 mx-auto" />
          <p className="text-sm font-semibold text-white">No Time Capsules sealed yet</p>
          <p className="text-xs text-[var(--hub-muted)]">Write a message for graduation, next semester, or your future Circle.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {capsules.map((cap) => {
            const unlocked = isCapsuleUnlocked(cap);
            return (
              <article key={cap.id} className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-[10.5px] uppercase tracking-wider inline-flex items-center gap-1 ${unlocked ? 'text-emerald-300' : 'text-violet-300'}`}>
                    {unlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                    {unlocked ? 'Unlocked' : `Opens ${cap.unlockDateISO}`}
                  </span>
                  {cap.ownerId === currentUser.uid && (
                    <button type="button" onClick={() => onDelete(cap.id)} aria-label={`Delete capsule ${cap.title}`} className="h-7 w-7 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <h3 className="font-[var(--font-display)] text-base font-bold text-white">{cap.title}</h3>
                {unlocked ? (
                  <p className="text-xs text-[#E8E6EE] leading-relaxed whitespace-pre-wrap">{cap.message}</p>
                ) : (
                  <p className="text-xs text-[var(--hub-muted)] italic">
                    Sealed until {cap.unlockDateISO}. Content stays hidden until the unlock date arrives.
                  </p>
                )}
                <p className="text-[10.5px] font-mono text-[var(--hub-muted)]">
                  For: {cap.recipientsLabel} · {cap.visibility}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030710]/75 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create Time Capsule"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full max-w-md rounded-[26px] p-5 space-y-4 max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-[var(--font-display)] text-lg font-bold text-white">Seal Time Capsule</h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close Time Capsule form" className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !message.trim()) {
                  setErrorMsg('Enter a title and message.');
                  return;
                }
                if (!unlockDateISO || unlockDateISO < tomorrowISO) {
                  setErrorMsg('Choose a future unlock date (tomorrow or later).');
                  return;
                }
                if (!consent) {
                  setErrorMsg('Confirm visibility and deletion rules before sealing.');
                  return;
                }
                onCreate({
                  title: title.trim().slice(0, 70),
                  message: message.trim().slice(0, 500),
                  recipientsLabel: recipientsLabel.trim().slice(0, 60) || 'Future me',
                  visibility,
                  unlockDateISO,
                  consentConfirmed: true,
                });
                setTitle('');
                setMessage('');
                setConsent(false);
                setErrorMsg('');
                setCreateOpen(false);
              }}
              className="space-y-3"
            >
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={70} placeholder="Capsule title" className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500" />
              <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} placeholder="Message to seal for the future..." className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 resize-none" />
              <div className="grid grid-cols-2 gap-2.5">
                <input type="text" value={recipientsLabel} onChange={(e) => setRecipientsLabel(e.target.value)} placeholder="Recipient(s)" className="glass-input rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500" />
                <select aria-label="Capsule visibility" value={visibility} onChange={(e) => setVisibility(e.target.value as TimeCapsuleVisibility)} className="glass-input rounded-xl px-3 py-2 text-xs text-white bg-[#0d111a]">
                  <option value="private">Private</option>
                  <option value="circle">My Circle</option>
                  <option value="college">College Hub</option>
                </select>
              </div>
              <label className="block space-y-1 text-xs text-[#C5C1CE]">
                <span>Unlock date</span>
                <input type="date" min={tomorrowISO} value={unlockDateISO} onChange={(e) => setUnlockDateISO(e.target.value)} className="w-full glass-input rounded-xl px-3 py-2 text-xs text-white" />
              </label>
              <label className="flex items-start gap-2 text-xs text-[#D8D5E0] cursor-pointer">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="accent-[var(--hub-accent)] mt-0.5" />
                <span>I confirm recipients/visibility and understand capsules can be deleted by the owner at any time.</span>
              </label>
              {errorMsg && <p role="alert" className="text-xs font-medium text-rose-300">{errorMsg}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 glass-control text-xs font-semibold text-[#D8D5E0]">Cancel</button>
                <button type="submit" className="px-5 py-2 hub-primary-btn text-xs font-semibold">Seal capsule</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- HUB Match by Interest ---------------- */

interface MatchByInterestPanelProps {
  currentUser: UserProfile;
  users: UserProfile[];
  hubs: CollegeHub[];
  blockedIds: string[];
  selectedInterests: InterestKey[];
  optIn: boolean;
  onToggleOptIn: (next: boolean) => void;
  onToggleInterest: (key: InterestKey) => void;
  onOpenUser: (userId: string) => void;
  onOpenHub: (hubId: string) => void;
}

export const MatchByInterestPanel: React.FC<MatchByInterestPanelProps> = ({
  currentUser,
  users,
  hubs,
  blockedIds,
  selectedInterests,
  optIn,
  onToggleOptIn,
  onToggleInterest,
  onOpenUser,
  onOpenHub,
}) => {
  const matches = useMemo(
    () =>
      computeInterestMatches({
        optIn,
        selectedInterests,
        currentUserId: currentUser.uid,
        users,
        hubs,
        blockedIds,
      }),
    [optIn, selectedInterests, currentUser.uid, users, hubs, blockedIds],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-bold text-white flex items-center gap-2">
            <Users className="h-4 w-4 text-[var(--hub-accent)]" />
            HUB Match by Interest
          </h2>
          <p className="text-xs text-[var(--hub-muted)]">
            Opt-in discovery based only on interests you choose — zero precise location or hidden profiling.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
          <input
            type="checkbox"
            checked={optIn}
            onChange={(e) => onToggleOptIn(e.target.checked)}
            className="accent-[var(--hub-accent)]"
          />
          Enable matching
        </label>
      </div>

      <div className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 space-y-2.5">
        <p className="text-xs font-medium text-[#D0CCD9]">Choose your interests</p>
        <div className="flex flex-wrap gap-1.5">
          {INTEREST_OPTIONS.map((opt) => {
            const active = selectedInterests.includes(opt.key);
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onToggleInterest(opt.key)}
                className={`px-3 py-1.5 text-xs font-semibold transition-[transform,filter] duration-100 ${
                  active ? 'hub-primary-btn' : 'glass-control text-[#C5C1CE]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {!optIn ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center text-xs text-[var(--hub-muted)]">
          Matching is turned off. Turn on <span className="text-white font-semibold">Enable matching</span> above whenever you want transparent interest-based suggestions.
        </div>
      ) : selectedInterests.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center text-xs text-[var(--hub-muted)]">
          Select at least one interest to discover matching people and College Hubs.
        </div>
      ) : matches.people.length === 0 && matches.hubs.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center text-xs text-[var(--hub-muted)]">
          No current matches for those interests yet. Try adding more topics above.
        </div>
      ) : (
        <div className="space-y-4">
          {matches.people.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--hub-accent)]">People with shared interests</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {matches.people.map(({ user, shared }) => (
                  <button
                    key={user.uid}
                    type="button"
                    onClick={() => onOpenUser(user.uid)}
                    className="rounded-[18px] bg-[#0e1119]/95 border border-white/[0.08] hover:border-[var(--hub-accent)]/40 p-3.5 text-left space-y-1 transition"
                  >
                    <p className="text-sm font-semibold text-white">{user.displayName}</p>
                    <p className="text-[11px] text-[var(--hub-muted)]">@{user.username}</p>
                    <p className="text-[11px] text-[var(--hub-accent)]">Shared: {shared.join(', ')}</p>
                  </button>
                ))}
              </div>
            </section>
          )}
          {matches.hubs.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--hub-accent)]">Matching College Hubs</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {matches.hubs.map(({ hub, shared }) => (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => onOpenHub(hub.id)}
                    className="rounded-[18px] bg-[#0e1119]/95 border border-white/[0.08] hover:border-[var(--hub-accent)]/40 p-3.5 text-left space-y-1 transition"
                  >
                    <p className="text-sm font-semibold text-white">{hub.name}</p>
                    <p className="text-[11px] text-[var(--hub-muted)]">{hub.city}</p>
                    <p className="text-[11px] text-[var(--hub-accent)]">Shared: {shared.join(', ')}</p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
