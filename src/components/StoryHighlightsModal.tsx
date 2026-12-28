import React, { useEffect, useState } from 'react';
import { Archive, Check, FolderPlus, Pencil, Sparkles, Trash2, X } from 'lucide-react';
import type { StoryHighlight, StoryItem } from '../types/hub';
import { sanitizeText } from '../utils/hubLogic';

const COVER_TONES = [
  'from-cyan-500/45 to-violet-600/45',
  'from-violet-500/45 to-fuchsia-600/45',
  'from-emerald-500/45 to-cyan-600/45',
  'from-amber-500/45 to-rose-600/45',
  'from-sky-500/45 to-indigo-700/45',
  'from-slate-500/45 to-slate-800/45',
] as const;

interface StoryHighlightsModalProps {
  meId: string;
  myStories: StoryItem[];
  highlights: StoryHighlight[];
  initialTab?: 'highlights' | 'archive';
  initialHighlightId?: string;
  onClose: () => void;
  onCreateHighlight: (title: string, coverTone: string, storyIds: string[]) => void;
  onRenameHighlight: (highlightId: string, title: string) => void;
  onUpdateHighlightCover: (highlightId: string, coverTone: string) => void;
  onToggleStoryInHighlight: (highlightId: string, storyId: string) => void;
  onDeleteHighlight: (highlightId: string) => void;
  onToggleArchiveStory: (storyId: string) => void;
  onDeleteStory: (storyId: string) => void;
  onPlayStory: (storyId: string) => void;
}

export const StoryHighlightsModal: React.FC<StoryHighlightsModalProps> = ({
  myStories,
  highlights,
  initialTab = 'highlights',
  initialHighlightId,
  onClose,
  onCreateHighlight,
  onRenameHighlight,
  onUpdateHighlightCover,
  onToggleStoryInHighlight,
  onDeleteHighlight,
  onToggleArchiveStory,
  onDeleteStory,
  onPlayStory,
}) => {
  const [tab, setTab] = useState<'highlights' | 'archive'>(initialTab);
  const [newTitle, setNewTitle] = useState('');
  const [newTone, setNewTone] = useState<string>(COVER_TONES[0]);
  const [selectedStoryIds, setSelectedStoryIds] = useState<string[]>([]);
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(() => {
    if (initialHighlightId && highlights.some((h) => h.id === initialHighlightId)) {
      return initialHighlightId;
    }
    return highlights[0]?.id ?? null;
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  useEffect(() => {
    if (initialHighlightId && highlights.some((h) => h.id === initialHighlightId)) {
      setActiveHighlightId(initialHighlightId);
    }
  }, [initialHighlightId, highlights]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeHighlight = highlights.find((h) => h.id === activeHighlightId) ?? null;
  const archivedStories = myStories.filter((s) => s.archived);

  const togglePick = (id: string) => {
    setSelectedStoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeText(newTitle, 28);
    if (!cleaned) return;
    onCreateHighlight(cleaned, newTone, selectedStoryIds);
    setNewTitle('');
    setSelectedStoryIds([]);
  };

  const commitRename = (id: string) => {
    const cleaned = sanitizeText(editDraft, 28);
    if (!cleaned) return;
    onRenameHighlight(id, cleaned);
    setEditingId(null);
    setEditDraft('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Story highlights and archive"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#03050d]/78 backdrop-blur-md p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-2xl rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 max-h-[88vh] flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--hub-accent)]" />
            <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
              Highlights &amp; archive
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close highlights modal"
            className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 hub-seg-track">
          <button
            type="button"
            onClick={() => setTab('highlights')}
            className={`py-2 text-xs font-semibold transition-[transform,filter] duration-100 ${
              tab === 'highlights'
                ? 'hub-primary-btn'
                : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
            }`}
          >
            Highlights ({highlights.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('archive')}
            className={`py-2 text-xs font-semibold transition-[transform,filter] duration-100 inline-flex items-center justify-center gap-1.5 ${
              tab === 'archive'
                ? 'hub-primary-btn'
                : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
            }`}
          >
            <Archive className="h-3.5 w-3.5" />
            Archive ({archivedStories.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-5 pr-1">
          {tab === 'highlights' ? (
            <>
              {/* Create new highlight */}
              <form
                onSubmit={handleCreate}
                className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-3"
              >
                <p className="text-xs font-semibold text-white">New highlight</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={28}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Highlight title (e.g. Studio, Finals)"
                    className="flex-1 glass-input rounded-[12px_4px_12px_12px] px-3.5 py-2 text-sm text-white placeholder:text-[#8E8A98]"
                  />
                  <button
                    type="submit"
                    disabled={!newTitle.trim()}
                    className="hub-primary-btn px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    Create
                  </button>
                </div>

                {/* Custom cover tone picker */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-mono text-[var(--hub-muted)]">Cover:</span>
                  {COVER_TONES.map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => setNewTone(tone)}
                      aria-label={`Select cover gradient ${tone}`}
                      className={`h-6 w-6 rounded-full bg-gradient-to-br ${tone} border-2 transition ${
                        newTone === tone ? 'border-white scale-110' : 'border-white/20'
                      }`}
                    />
                  ))}
                </div>

                {myStories.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-[var(--hub-muted)]">
                      Select stories to include ({selectedStoryIds.length} selected):
                    </p>
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                      {myStories.map((story) => {
                        const checked = selectedStoryIds.includes(story.id);
                        return (
                          <button
                            key={story.id}
                            type="button"
                            onClick={() => togglePick(story.id)}
                            className={`relative h-16 w-12 shrink-0 rounded-xl overflow-hidden border transition ${
                              checked
                                ? 'border-[var(--hub-accent)] ring-1 ring-[var(--hub-accent)]'
                                : 'border-white/15 opacity-75 hover:opacity-100'
                            }`}
                          >
                            {story.mediaUrl && story.mediaType === 'video' ? (
                              <video
                                src={story.mediaUrl}
                                muted
                                playsInline
                                className="h-full w-full object-cover"
                              />
                            ) : story.mediaUrl ? (
                              <img
                                src={story.mediaUrl}
                                alt={story.caption}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className={`h-full w-full bg-gradient-to-br ${story.backdropTone}`} />
                            )}
                            {checked && (
                              <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-[var(--hub-accent)] text-[#060911] flex items-center justify-center">
                                <Check className="h-2.5 w-2.5 stroke-[3]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </form>

              {/* Existing highlights */}
              {highlights.length === 0 ? (
                <p className="text-sm text-[var(--hub-muted)] text-center py-6">
                  No highlights yet. Save your favorite stories here permanently.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {highlights.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => setActiveHighlightId(h.id)}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 transition ${
                          activeHighlight?.id === h.id
                            ? 'border-[var(--hub-accent)] bg-white/[0.08] text-white'
                            : 'border-white/10 bg-white/[0.03] text-[#C5C1CE]'
                        }`}
                      >
                        <span className={`h-4 w-4 rounded-full bg-gradient-to-br ${h.coverTone} border border-white/30`} />
                        {h.title} ({h.storyIds.length})
                      </button>
                    ))}
                  </div>

                  {activeHighlight && (
                    <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        {editingId === activeHighlight.id ? (
                          <div className="flex-1 flex items-center gap-2">
                            <input
                              type="text"
                              maxLength={28}
                              value={editDraft}
                              onChange={(e) => setEditDraft(e.target.value)}
                              className="flex-1 glass-input rounded-lg px-2.5 py-1 text-xs text-white"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(activeHighlight.id)}
                              className="text-xs font-semibold text-[var(--hub-accent)]"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <h3 className="font-[var(--font-display)] text-sm font-bold text-white truncate">
                            {activeHighlight.title}
                          </h3>
                        )}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(activeHighlight.id);
                              setEditDraft(activeHighlight.title);
                            }}
                            aria-label="Rename highlight"
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/[0.08]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteHighlight(activeHighlight.id);
                              setActiveHighlightId(null);
                            }}
                            aria-label="Delete highlight"
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-rose-300 hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-mono text-[var(--hub-muted)] mr-1">
                          Cover tone:
                        </span>
                        {COVER_TONES.map((tone) => (
                          <button
                            key={tone}
                            type="button"
                            onClick={() => onUpdateHighlightCover(activeHighlight.id, tone)}
                            aria-label={`Change highlight cover to ${tone}`}
                            className={`h-5 w-5 rounded-full bg-gradient-to-br ${tone} border ${
                              activeHighlight.coverTone === tone ? 'border-white scale-110' : 'border-white/20'
                            }`}
                          />
                        ))}
                      </div>

                      {myStories.length === 0 ? (
                        <p className="text-xs text-[var(--hub-muted)]">
                          Publish a story first to add it to this highlight.
                        </p>
                      ) : (
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                          {myStories.map((story) => {
                            const inCol = activeHighlight.storyIds.includes(story.id);
                            return (
                              <div
                                key={story.id}
                                className={`relative aspect-[3/4] rounded-xl overflow-hidden border ${
                                  inCol ? 'border-[var(--hub-accent)]' : 'border-white/10 opacity-60'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => onPlayStory(story.id)}
                                  className="h-full w-full block"
                                >
                                  {story.mediaUrl && story.mediaType === 'video' ? (
                                    <video
                                      src={story.mediaUrl}
                                      muted
                                      playsInline
                                      className="h-full w-full object-cover"
                                    />
                                  ) : story.mediaUrl ? (
                                    <img
                                      src={story.mediaUrl}
                                      alt={story.caption}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className={`h-full w-full bg-gradient-to-br ${story.backdropTone} p-2 flex items-end`}>
                                      <span className="text-[10px] text-white line-clamp-2">{story.caption}</span>
                                    </div>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleStoryInHighlight(activeHighlight.id, story.id)}
                                  aria-label={inCol ? 'Remove from highlight' : 'Add to highlight'}
                                  className={`absolute top-1.5 right-1.5 h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold transition ${
                                    inCol
                                      ? 'bg-[var(--hub-accent)] text-[#060911]'
                                      : 'bg-black/65 text-white border border-white/25'
                                  }`}
                                >
                                  {inCol ? <Check className="h-3 w-3 stroke-[3]" /> : '+'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              {archivedStories.length === 0 ? (
                <p className="text-sm text-[var(--hub-muted)] text-center py-10">
                  No archived stories yet. Open one of your stories and tap Archive to store it privately.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {archivedStories.map((story) => (
                    <div
                      key={story.id}
                      className="rounded-2xl overflow-hidden border border-white/10 bg-[#0c1018] flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => onPlayStory(story.id)}
                        className="relative aspect-[3/4] w-full overflow-hidden text-left"
                      >
                        {story.mediaUrl && story.mediaType === 'video' ? (
                          <video
                            src={story.mediaUrl}
                            muted
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : story.mediaUrl ? (
                          <img
                            src={story.mediaUrl}
                            alt={story.caption}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className={`h-full w-full bg-gradient-to-br ${story.backdropTone}`} />
                        )}
                        <p className="absolute bottom-2 inset-x-2 text-[11px] text-white line-clamp-2 drop-shadow">
                          {story.caption}
                        </p>
                      </button>
                      <div className="p-2 flex items-center justify-between gap-1 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => onToggleArchiveStory(story.id)}
                          className="text-[11px] font-semibold text-[var(--hub-accent)] hover:underline"
                        >
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteStory(story.id)}
                          aria-label="Delete archived story"
                          className="text-[11px] text-rose-300 hover:text-rose-200"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
