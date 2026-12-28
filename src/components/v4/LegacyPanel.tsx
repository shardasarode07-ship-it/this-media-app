import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Flag,
  GraduationCap,
  History,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { CollegeHub, UserProfile } from '../../types/hub';
import type { LegacyChapterCategory, LegacyEntry } from '../../types/v4';
import { groupLegacyByYear, validateLegacySubmission } from '../../utils/v4Logic';

const CHAPTERS: { id: LegacyChapterCategory; label: string }[] = [
  { id: 'festival', label: 'Festival' },
  { id: 'workshop', label: 'Workshop' },
  { id: 'sports', label: 'Sports' },
  { id: 'cultural', label: 'Cultural' },
  { id: 'club', label: 'Club' },
  { id: 'achievement', label: 'Achievement' },
  { id: 'creative', label: 'Creative' },
  { id: 'graduation', label: 'Graduation' },
];

interface LegacyPanelProps {
  entries: LegacyEntry[];
  hubs: CollegeHub[];
  currentUser: UserProfile;
  onSubmitEntry: (entry: {
    hubId: string;
    hubName: string;
    year: string;
    chapter: LegacyChapterCategory;
    title: string;
    story: string;
    creditPublicly: boolean;
    consentConfirmed: boolean;
    isGraduationNote: boolean;
  }) => void;
  onModerateEntry: (id: string, status: 'approved' | 'removed') => void;
  onDeleteEntry: (id: string) => void;
  onReportEntry: (entry: LegacyEntry) => void;
}

export const LegacyPanel: React.FC<LegacyPanelProps> = ({
  entries,
  hubs,
  currentUser,
  onSubmitEntry,
  onModerateEntry,
  onDeleteEntry,
  onReportEntry,
}) => {
  const [viewMode, setViewMode] = useState<'timeline' | 'yearbook' | 'queue'>('timeline');
  const [hubFilter, setHubFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [hubId, setHubId] = useState(hubs[0]?.id ?? 'general');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [chapter, setChapter] = useState<LegacyChapterCategory>('cultural');
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [creditPublicly, setCreditPublicly] = useState(true);
  const [isGraduationNote, setIsGraduationNote] = useState(false);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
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

  const filteredApproved = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries
      .filter((e) => e.status === 'approved')
      .filter((e) => (hubFilter === 'all' ? true : e.hubId === hubFilter))
      .filter((e) =>
        !q
          ? true
          : e.title.toLowerCase().includes(q) ||
            e.story.toLowerCase().includes(q) ||
            e.year.includes(q) ||
            e.chapter.includes(q),
      )
      .sort((a, b) => b.year.localeCompare(a.year) || b.createdAtMs - a.createdAtMs);
  }, [entries, hubFilter, query]);

  const yearbookGroups = useMemo(() => groupLegacyByYear(filteredApproved), [filteredApproved]);
  const queueEntries = useMemo(
    () => entries.filter((e) => e.status === 'pending').sort((a, b) => b.createdAtMs - a.createdAtMs),
    [entries],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateLegacySubmission({ title, story, year, consentConfirmed });
    if (!check.ok) {
      setFormError(check.error || 'Please check your submission.');
      return;
    }
    const targetHub = hubs.find((h) => h.id === hubId);
    onSubmitEntry({
      hubId: targetHub?.id ?? 'general',
      hubName: targetHub?.shortName ?? 'Campus',
      year: year.trim(),
      chapter: isGraduationNote ? 'graduation' : chapter,
      title: title.trim().slice(0, 90),
      story: story.trim().slice(0, 600),
      creditPublicly,
      consentConfirmed,
      isGraduationNote,
    });
    setTitle('');
    setStory('');
    setConsentConfirmed(false);
    setIsGraduationNote(false);
    setFormError('');
    setCreateOpen(false);
    setViewMode('queue');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-bold text-white flex items-center gap-2">
            <History className="h-4 w-4 text-[var(--hub-accent)]" />
            HUB Legacy
          </h2>
          <p className="text-xs text-[var(--hub-muted)]">
            Living college timelines, event chapters, graduating notes &amp; digital yearbooks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-3.5 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          Contribute
        </button>
      </div>

      {/* Honest archival & retention notice */}
      <div className="rounded-[16px] bg-cyan-500/[0.06] border border-cyan-400/20 p-3 flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 text-[var(--hub-accent)] shrink-0 mt-0.5" />
        <p className="text-[11.5px] text-slate-200/90 leading-relaxed">
          Participation is voluntary and requires consent from contributors. Entries stay editable or deletable by their author; current preview saves locally and is not guaranteed permanent storage.
        </p>
      </div>

      {/* View Mode Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 hub-seg-track">
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`px-3 py-1.5 text-xs font-semibold transition-[transform,filter] duration-100 ${
              viewMode === 'timeline' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
            }`}
          >
            Timeline
          </button>
          <button
            type="button"
            onClick={() => setViewMode('yearbook')}
            className={`px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 transition-[transform,filter] duration-100 ${
              viewMode === 'yearbook' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
            }`}
          >
            <BookOpen className="h-3 w-3" />
            Yearbook
          </button>
          <button
            type="button"
            onClick={() => setViewMode('queue')}
            className={`px-3 py-1.5 text-xs font-semibold transition-[transform,filter] duration-100 ${
              viewMode === 'queue' ? 'hub-primary-btn' : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
            }`}
          >
            Review{pendingCount > 0 ? ` (${pendingCount})` : ''}
          </button>
        </div>

        {viewMode !== 'queue' && (
          <select
            aria-label="Filter by college"
            value={hubFilter}
            onChange={(e) => setHubFilter(e.target.value)}
            className="glass-input rounded-xl px-3 py-1.5 text-xs text-white bg-[#0d111a]"
          >
            <option value="all">All colleges</option>
            {hubs.map((h) => (
              <option key={h.id} value={h.id}>{h.shortName}</option>
            ))}
          </select>
        )}
      </div>

      {viewMode !== 'queue' && (
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-[var(--hub-accent)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search year, chapter, fest, or story..."
            className="w-full glass-input rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500"
          />
        </div>
      )}

      {viewMode === 'queue' ? (
        queueEntries.length === 0 ? (
          <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center text-xs text-[var(--hub-muted)]">
            No Legacy submissions waiting for review.
          </div>
        ) : (
          <div className="space-y-3">
            {queueEntries.map((item) => (
              <article key={item.id} className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-amber-300">
                    Pending · {item.year} · {item.hubName} · {item.chapter}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {item.authorId === currentUser.uid ? (
                      <>
                        <span className="text-[10.5px] font-mono text-amber-300/90 px-1.5">
                          Awaiting reviewer
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="h-7 w-7 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onModerateEntry(item.id, 'approved')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-[11px] font-semibold text-emerald-200 inline-flex items-center gap-1"
                        >
                          <Check className="h-3 w-3" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onModerateEntry(item.id, 'removed')}
                          className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-400/30 text-[11px] font-semibold text-rose-200 inline-flex items-center gap-1"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <h3 className="font-[var(--font-display)] text-base font-bold text-white inline-flex items-center gap-1.5">
                  {item.isGraduationNote && <GraduationCap className="h-4 w-4 text-[var(--hub-accent)] shrink-0" />}
                  {item.title}
                </h3>
                <p className="text-xs text-[#D0CCD9] leading-relaxed whitespace-pre-wrap">{item.story}</p>
                <p className="text-[11px] text-[var(--hub-muted)]">
                  Credit: {item.creditPublicly ? `${item.authorName} (@${item.authorUsername})` : 'Anonymous contributor'}
                </p>
              </article>
            ))}
          </div>
        )
      ) : viewMode === 'yearbook' ? (
        yearbookGroups.length === 0 ? (
          <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center space-y-2">
            <BookOpen className="h-6 w-6 text-[var(--hub-accent)] mx-auto" />
            <p className="text-sm font-semibold text-white">No yearbook chapters published yet</p>
            <p className="text-xs text-[var(--hub-muted)]">Approved moments and graduation notes automatically form yearly digital yearbooks.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {yearbookGroups.map((group) => (
              <section key={group.year} className="rounded-[22px] bg-[#0e1119]/95 border border-white/[0.08] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                  <h3 className="font-[var(--font-display)] text-xl font-bold text-white tracking-tight">
                    Batch {group.year}
                  </h3>
                  <span className="font-mono text-[11px] text-[var(--hub-accent)]">
                    {group.entries.length} {group.entries.length === 1 ? 'chapter' : 'chapters'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {group.entries.map((entry) => (
                    <div key={entry.id} className="rounded-[16px] bg-white/[0.03] border border-white/[0.07] p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--hub-accent)] inline-flex items-center gap-1">
                          {entry.isGraduationNote && <GraduationCap className="h-3 w-3" />}
                          {entry.chapter} · {entry.hubName}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-white">{entry.title}</p>
                      <p className="text-xs text-[#C5C1CE] leading-relaxed">{entry.story}</p>
                      <p className="text-[10.5px] font-mono text-[var(--hub-muted)] pt-1">
                        — {entry.creditPublicly ? entry.authorName : 'Contributor (private credit)'}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )
      ) : filteredApproved.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center space-y-2.5">
          <History className="h-6 w-6 text-[var(--hub-accent)] mx-auto" />
          <p className="text-sm font-semibold text-white">Start your college’s Legacy timeline</p>
          <p className="text-xs text-[var(--hub-muted)] max-w-xs mx-auto">
            Submit event recaps, milestone memories, or graduating batch notes for review.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="mt-1 px-4 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add first entry
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredApproved.map((entry) => {
            const isOwner = entry.authorId === currentUser.uid;
            return (
              <article key={entry.id} className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-accent)] inline-flex items-center gap-1.5">
                    {entry.isGraduationNote && <GraduationCap className="h-3.5 w-3.5" />}
                    {entry.year} · {entry.hubName} · {entry.chapter}
                  </span>
                  <div className="flex items-center gap-1">
                    {isOwner ? (
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        aria-label={`Delete ${entry.title}`}
                        className="h-7 w-7 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onReportEntry(entry)}
                        aria-label={`Report ${entry.title}`}
                        className="h-7 w-7 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300"
                      >
                        <Flag className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="font-[var(--font-display)] text-base font-bold text-white">{entry.title}</h3>
                <p className="text-xs sm:text-sm text-[#D8D5E0] leading-relaxed whitespace-pre-wrap">{entry.story}</p>
                <p className="text-[11px] font-mono text-[var(--hub-muted)] pt-0.5">
                  Preserved by {entry.creditPublicly ? `${entry.authorName} (@${entry.authorUsername})` : 'Anonymous contributor'}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#030710]/75 backdrop-blur-md p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Submit Legacy entry"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-lg rounded-t-[26px] sm:rounded-[26px] p-5 space-y-4 max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-[var(--font-display)] text-lg font-bold text-white">Contribute to Legacy</h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close Legacy form" className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <select
                  aria-label="College Hub"
                  value={hubId}
                  onChange={(e) => setHubId(e.target.value)}
                  className="col-span-2 glass-input rounded-xl px-3 py-2 text-xs text-white bg-[#0d111a]"
                >
                  {hubs.length === 0 ? (
                    <option value="general">General Campus</option>
                  ) : (
                    hubs.map((h) => (
                      <option key={h.id} value={h.id}>{h.name}</option>
                    ))
                  )}
                </select>
                <input
                  type="text"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  maxLength={4}
                  placeholder="Year"
                  aria-label="Batch year"
                  className="glass-input rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <select
                aria-label="Chapter category"
                value={chapter}
                onChange={(e) => setChapter(e.target.value as LegacyChapterCategory)}
                disabled={isGraduationNote}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs text-white bg-[#0d111a] disabled:opacity-50"
              >
                {CHAPTERS.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={90}
                placeholder="Chapter or moment title"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
              <textarea
                rows={3}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                maxLength={600}
                placeholder="Share the memory, event recap, or advice for future batches..."
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 resize-none"
              />
              <div className="space-y-2 text-xs text-[#D8D5E0]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isGraduationNote} onChange={(e) => setIsGraduationNote(e.target.checked)} className="accent-[var(--hub-accent)]" />
                  Mark as graduating batch advice note
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={creditPublicly} onChange={(e) => setCreditPublicly(e.target.checked)} className="accent-[var(--hub-accent)]" />
                  Credit my name publicly in the yearbook
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={consentConfirmed} onChange={(e) => setConsentConfirmed(e.target.checked)} className="accent-[var(--hub-accent)] mt-0.5" />
                  <span>I have permission from contributors/people described and understand entries enter review before appearing.</span>
                </label>
              </div>
              {formError && <p role="alert" className="text-xs font-medium text-rose-300">{formError}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 glass-control text-xs font-semibold text-[#D8D5E0]">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 hub-primary-btn text-xs font-semibold">
                  Submit for review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
