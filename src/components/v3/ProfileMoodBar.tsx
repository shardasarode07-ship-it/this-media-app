import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Compass,
  Headphones,
  Smile,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ProfileMoodKey, ProfileMoodState } from '../../types/v3';
import { getActiveMood } from '../../utils/v3Logic';

const MOOD_PRESETS: {
  key: ProfileMoodKey;
  label: string;
  accentHex: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'studying', label: 'Studying', accentHex: '#22d3ee', icon: BookOpen },
  { key: 'available', label: 'Available', accentHex: '#34d399', icon: Sparkles },
  { key: 'busy', label: 'Busy', accentHex: '#fbbf24', icon: Smile },
  { key: 'exploring', label: 'Exploring', accentHex: '#60a5fa', icon: Compass },
  { key: 'listening', label: 'Listening', accentHex: '#c084fc', icon: Headphones },
  { key: 'event', label: 'At an event', accentHex: '#fb7185', icon: Calendar },
];

const EXPIRY_OPTIONS = [
  { hours: 1, label: '1h' },
  { hours: 4, label: '4h' },
  { hours: 12, label: '12h' },
  { hours: 24, label: '24h' },
];

interface ProfileMoodBarProps {
  mood: ProfileMoodState | null;
  isMe: boolean;
  onSaveMood: (next: ProfileMoodState) => void;
  onClearMood: () => void;
}

export const ProfileMoodBar: React.FC<ProfileMoodBarProps> = ({
  mood,
  isMe,
  onSaveMood,
  onClearMood,
}) => {
  const [open, setOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);
  const active = getActiveMood(mood, nowMs);

  const [selectedKey, setSelectedKey] = useState<ProfileMoodKey>(active?.mood ?? 'studying');
  const [message, setMessage] = useState(active?.message ?? '');
  const [hours, setHours] = useState(4);

  if (!active && !isMe) return null;

  const activePreset = active ? MOOD_PRESETS.find((p) => p.key === active.mood) : null;
  const ActiveIcon = activePreset?.icon ?? Sparkles;

  return (
    <div className="px-1">
      {active ? (
        <div
          className="inline-flex flex-wrap items-center gap-2 rounded-[12px_4px_12px_4px] bg-white/[0.04] border px-3 py-1.5 text-xs"
          style={{ borderColor: `${active.accentHex}55` }}
        >
          <ActiveIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="font-semibold text-white">{activePreset?.label ?? active.mood}</span>
          {active.message && (
            <span className="text-[#C5C1CE]">· {active.message}</span>
          )}
          <span className="font-mono text-[10px] text-[var(--hub-muted)]">
            until {new Date(active.expiresAtMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          {isMe && (
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedKey(active.mood);
                  setMessage(active.message);
                  setOpen(true);
                }}
                className="text-[11px] font-medium text-[var(--hub-accent)] hover:underline"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={onClearMood}
                aria-label="Clear mood"
                className="text-[#9A96A3] hover:text-rose-300"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[12px_4px_12px_4px] bg-white/[0.03] border border-dashed border-white/20 hover:border-[var(--hub-accent)]/50 px-3 py-1.5 text-xs text-[#C5C1CE] hover:text-white transition"
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
          Set Profile Mood (optional)
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030710]/75 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Set profile mood"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full max-w-sm rounded-[26px] p-5 space-y-4 max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-[var(--font-display)] text-base font-bold text-white">Profile Mood</h3>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close mood editor" className="h-8 w-8 ice-orb-btn flex items-center justify-center text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {MOOD_PRESETS.map((preset) => {
                const Icon = preset.icon;
                const isSel = selectedKey === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => setSelectedKey(preset.key)}
                    className={`rounded-xl p-2.5 flex flex-col items-center gap-1 border text-[11px] font-medium transition ${
                      isSel
                        ? 'bg-white/[0.1] border-[var(--hub-accent)] text-white'
                        : 'bg-white/[0.03] border-white/[0.08] text-[#B8B4C2]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              maxLength={60}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Short status note (optional)"
              className="w-full glass-input rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500"
            />
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[var(--hub-muted)] mr-1">Expires in:</span>
              {EXPIRY_OPTIONS.map((opt) => (
                <button
                  key={opt.hours}
                  type="button"
                  onClick={() => setHours(opt.hours)}
                  className={`px-2.5 py-1 text-xs font-semibold transition-[transform,filter] duration-100 ${
                    hours === opt.hours ? 'hub-primary-btn' : 'glass-control text-[#C5C1CE]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              {active && (
                <button
                  type="button"
                  onClick={() => {
                    onClearMood();
                    setOpen(false);
                  }}
                  className="mr-auto text-xs font-medium text-rose-300 hover:text-rose-200"
                >
                  Remove
                </button>
              )}
              <button type="button" onClick={() => setOpen(false)} className="px-3.5 py-2 glass-control text-xs font-semibold text-[#D8D5E0]">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const preset = MOOD_PRESETS.find((p) => p.key === selectedKey) ?? MOOD_PRESETS[0];
                  const now = Date.now();
                  onSaveMood({
                    mood: selectedKey,
                    message: message.trim().slice(0, 60),
                    accentHex: preset.accentHex,
                    expiresAtMs: now + hours * 3_600_000,
                    visible: true,
                    updatedAtMs: now,
                  });
                  setOpen(false);
                }}
                className="px-4 py-2 hub-primary-btn text-xs font-semibold"
              >
                Save mood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
