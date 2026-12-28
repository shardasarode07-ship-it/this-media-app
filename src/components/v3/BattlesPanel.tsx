import React, { useEffect, useState } from 'react';
import { Flag, Lock, Plus, Trophy, X } from 'lucide-react';
import type { UserProfile } from '../../types/hub';
import type { HubBattle, HubBattleFormat } from '../../types/v3';

const FORMATS: { id: HubBattleFormat; label: string }[] = [
  { id: 'poll', label: 'Campus Poll' },
  { id: 'photo', label: 'Photo Challenge' },
  { id: 'creative', label: 'Creative' },
  { id: 'music', label: 'Music Taste' },
  { id: 'club', label: 'Club / Team' },
  { id: 'opinion', label: 'Friendly Opinion' },
];

interface BattlesPanelProps {
  battles: HubBattle[];
  currentUser: UserProfile;
  onCreateBattle: (battle: {
    title: string;
    prompt: string;
    format: HubBattleFormat;
    options: string[];
    resultsVisible: 'always' | 'after_vote' | 'when_closed';
    durationHours: number;
  }) => void;
  onVote: (battleId: string, optionId: string) => void;
  onCloseBattle: (battleId: string) => void;
  onReportBattle: (battle: HubBattle) => void;
}

export const BattlesPanel: React.FC<BattlesPanelProps> = ({
  battles,
  currentUser,
  onCreateBattle,
  onVote,
  onCloseBattle,
  onReportBattle,
}) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [format, setFormat] = useState<HubBattleFormat>('poll');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [resultsVisible, setResultsVisible] = useState<'always' | 'after_vote' | 'when_closed'>('after_vote');
  const [durationHours, setDurationHours] = useState(24);
  const [formError, setFormError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!createOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreateOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOptions = [optA, optB, optC].map((s) => s.trim()).filter(Boolean);
    if (!title.trim()) {
      setFormError('Enter a challenge title.');
      return;
    }
    if (cleanOptions.length < 2) {
      setFormError('Add at least two options to vote on.');
      return;
    }
    const lowerOptions = cleanOptions.map((o) => o.toLowerCase());
    if (new Set(lowerOptions).size !== lowerOptions.length) {
      setFormError('Options must be unique.');
      return;
    }
    onCreateBattle({
      title: title.trim().slice(0, 80),
      prompt: prompt.trim().slice(0, 220),
      format,
      options: cleanOptions,
      resultsVisible,
      durationHours,
    });
    setTitle('');
    setPrompt('');
    setOptA('');
    setOptB('');
    setOptC('');
    setFormError('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-bold text-white">HUB Battles</h2>
          <p className="text-xs text-[var(--hub-muted)]">
            Friendly community challenges &amp; polls — one vote per member, private voter identities.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-3.5 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          New battle
        </button>
      </div>

      {battles.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center space-y-2.5">
          <Trophy className="h-6 w-6 text-[var(--hub-accent)] mx-auto" />
          <p className="text-sm font-semibold text-white">No active battles yet</p>
          <p className="text-xs text-[var(--hub-muted)] max-w-xs mx-auto">
            Launch a respectful campus poll, music matchup, or creative challenge.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="mt-1 px-4 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Create battle
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {battles.map((battle) => {
            const totalVotes = battle.options.reduce((sum, o) => sum + o.voterIds.length, 0);
            const myVotedOptionId = battle.options.find((o) => o.voterIds.includes(currentUser.uid))?.id;
            const isClosed = battle.status === 'closed' || battle.closesAtMs <= nowMs;
            const showResults =
              battle.resultsVisible === 'always' ||
              (battle.resultsVisible === 'after_vote' && Boolean(myVotedOptionId)) ||
              (battle.resultsVisible === 'when_closed' && isClosed);
            const isOwner = battle.creatorId === currentUser.uid;

            return (
              <article key={battle.id} className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-accent)]">
                      {battle.format} · {isClosed ? 'Closed' : 'Live voting'}
                    </span>
                    <h3 className="font-[var(--font-display)] text-base font-bold text-white mt-0.5">
                      {battle.title}
                    </h3>
                    {battle.prompt && (
                      <p className="text-xs text-[#C5C1CE] mt-0.5">{battle.prompt}</p>
                    )}
                  </div>
                  {!isOwner && (
                    <button
                      type="button"
                      onClick={() => onReportBattle(battle)}
                      aria-label={`Report ${battle.title}`}
                      className="h-8 w-8 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300 shrink-0"
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {battle.options.map((opt) => {
                    const selected = myVotedOptionId === opt.id;
                    const pct = totalVotes > 0 ? Math.round((opt.voterIds.length / totalVotes) * 100) : 0;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isClosed}
                        onClick={() => onVote(battle.id, opt.id)}
                        className={`relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-left transition disabled:opacity-70 ${
                          selected
                            ? 'border-[var(--hub-accent)]/60 bg-cyan-500/[0.1]'
                            : 'border-white/[0.08] bg-white/[0.03] hover:border-white/20'
                        }`}
                      >
                        {showResults && (
                          <div
                            className="absolute inset-y-0 left-0 bg-[var(--hub-accent)]/15 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                            aria-hidden="true"
                          />
                        )}
                        <div className="relative flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-white">
                            {opt.label}
                            {selected && (
                              <span className="ml-1.5 font-mono text-[10.5px] text-[var(--hub-accent)]">Your vote</span>
                            )}
                          </span>
                          {showResults && (
                            <span className="font-mono tabular-nums text-[var(--hub-accent)] shrink-0">
                              {pct}% ({opt.voterIds.length})
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--hub-muted)] pt-1">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Lock className="h-3 w-3" />
                    {totalVotes} vote{totalVotes === 1 ? '' : 's'} · Voter IDs private
                  </span>
                  {isOwner && !isClosed && (
                    <button
                      type="button"
                      onClick={() => onCloseBattle(battle.id)}
                      className="text-amber-300 hover:text-amber-200 font-medium"
                    >
                      Close battle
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#030710]/75 backdrop-blur-md p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create battle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-md rounded-t-[26px] sm:rounded-[26px] p-5 space-y-4 max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-[var(--font-display)] text-lg font-bold text-white">Create battle</h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close create battle" className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
                placeholder="Battle / poll title"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                maxLength={220}
                placeholder="Short friendly prompt (optional)"
                className="w-full glass-input rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  aria-label="Battle format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as HubBattleFormat)}
                  className="glass-input rounded-xl px-3 py-2 text-xs text-white bg-[#0d111a]"
                >
                  {FORMATS.map((f) => (
                    <option key={f.id} value={f.id}>{f.label}</option>
                  ))}
                </select>
                <select
                  aria-label="Results visibility"
                  value={resultsVisible}
                  onChange={(e) => setResultsVisible(e.target.value as 'always' | 'after_vote' | 'when_closed')}
                  className="glass-input rounded-xl px-3 py-2 text-xs text-white bg-[#0d111a]"
                >
                  <option value="after_vote">Show after vote</option>
                  <option value="always">Always show</option>
                  <option value="when_closed">When closed</option>
                </select>
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  value={optA}
                  onChange={(e) => setOptA(e.target.value)}
                  placeholder="Option 1"
                  className="w-full glass-input rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500"
                />
                <input
                  type="text"
                  value={optB}
                  onChange={(e) => setOptB(e.target.value)}
                  placeholder="Option 2"
                  className="w-full glass-input rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500"
                />
                <input
                  type="text"
                  value={optC}
                  onChange={(e) => setOptC(e.target.value)}
                  placeholder="Option 3 (optional)"
                  className="w-full glass-input rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500"
                />
              </div>
              <select
                aria-label="Voting duration"
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs text-white bg-[#0d111a]"
              >
                <option value={6}>Closes in 6 hours</option>
                <option value={24}>Closes in 24 hours</option>
                <option value={72}>Closes in 3 days</option>
                <option value={168}>Closes in 7 days</option>
              </select>
              {formError && <p role="alert" className="text-xs font-medium text-rose-300">{formError}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 glass-control text-xs font-semibold text-[#D8D5E0]">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 hub-primary-btn text-xs font-semibold">
                  Launch battle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
