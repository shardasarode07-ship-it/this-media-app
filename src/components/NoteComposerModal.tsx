import React, { useEffect, useState } from 'react';
import {
  Check,
  Music,
  Pause,
  Play,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  NoteAudience,
  NoteItem,
  NoteMusicAttachment,
  UserProfile,
} from '../types/hub';
import { getMusicTrackById } from '../data/musicCatalog';
import { FIELD_LIMITS, sanitizeText } from '../utils/hubLogic';
import { playMusicPreview, stopMusicPreview } from '../utils/musicPreview';
import { Avatar } from './GlassUI';
import { MusicPickerModal } from './MusicPickerModal';

interface NoteComposerModalProps {
  me: UserProfile;
  existingNote: NoteItem | null;
  candidateFriends: UserProfile[];
  closeFriendIds: string[];
  onToggleCloseFriend: (userId: string) => void;
  onClose: () => void;
  onPublish: (payload: {
    text: string;
    audience: NoteAudience;
    music?: NoteMusicAttachment;
  }) => void;
  onDelete?: (noteId: string) => void;
}

export const NoteComposerModal: React.FC<NoteComposerModalProps> = ({
  me,
  existingNote,
  candidateFriends,
  closeFriendIds,
  onToggleCloseFriend,
  onClose,
  onPublish,
  onDelete,
}) => {
  const [text, setText] = useState(existingNote?.text ?? '');
  const [audience, setAudience] = useState<NoteAudience>(existingNote?.audience ?? 'mutual_followers');
  const [music, setMusic] = useState<NoteMusicAttachment | undefined>(existingNote?.music);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [manageFriendsOpen, setManageFriendsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pickerOpen) {
        stopMusicPreview();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopMusicPreview();
    };
  }, [onClose, pickerOpen]);

  const handleTogglePreview = () => {
    if (!music) return;
    const track = getMusicTrackById(music.trackId);
    if (!track) return;
    if (isPlaying) {
      stopMusicPreview();
      setIsPlaying(false);
      return;
    }
    setIsPlaying(true);
    playMusicPreview(track, {
      startSec: music.clipStartSec,
      durationSec: music.clipDurationSec,
      onStop: () => setIsPlaying(false),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeText(text, FIELD_LIMITS.noteMax);
    if (!cleaned && !music) {
      setError('Write a short thought or attach a song.');
      return;
    }
    stopMusicPreview();
    onPublish({ text: cleaned, audience, music });
    onClose();
  };

  const canShare = Boolean(text.trim() || music);

  return (
    <>
      <div
        className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#080b12]/80 backdrop-blur-md p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label={existingNote ? 'Edit your note' : 'Create a note'}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            stopMusicPreview();
            onClose();
          }
        }}
      >
        <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-[400px] max-h-[90dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[var(--font-display)] text-base font-semibold text-white">
              {existingNote ? 'Update note' : 'New note'}
            </h2>
            <button
              type="button"
              onClick={() => {
                stopMusicPreview();
                onClose();
              }}
              aria-label="Close note composer"
              className="h-9 w-9 ice-orb-btn flex items-center justify-center text-[#D8D4DF] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Compact Instagram-style live bubble + avatar preview */}
            <div className="flex flex-col items-center pt-1 pb-0.5">
              <div className="relative flex flex-col items-center w-full max-w-[260px]">
                <div
                  className={`relative w-full rounded-[22px] px-3.5 py-2.5 border backdrop-blur-xl transition-all ${
                    audience === 'close_friends'
                      ? 'bg-emerald-500/[0.12] border-emerald-400/35'
                      : 'bg-[var(--hub-accent)]/[0.10] border-[var(--hub-accent)]/30'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <textarea
                      id="note-composer-input"
                      rows={2}
                      maxLength={FIELD_LIMITS.noteMax}
                      value={text}
                      onChange={(e) => {
                        setText(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Share a thought..."
                      aria-label="Note text"
                      className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-400/80 resize-none focus:outline-none leading-snug"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        stopMusicPreview();
                        setIsPlaying(false);
                        setPickerOpen(true);
                      }}
                      aria-label="Choose music for note"
                      className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 transition border ${
                        music
                          ? 'bg-[var(--hub-accent)]/20 border-[var(--hub-accent)]/50 text-[var(--hub-accent)]'
                          : 'bg-white/[0.08] border-white/15 text-slate-200 hover:text-[var(--hub-accent)] hover:border-[var(--hub-accent)]/40'
                      }`}
                    >
                      <Music className="h-4 w-4" />
                    </button>
                  </div>

                  {music && (
                    <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={handleTogglePreview}
                        className="flex items-center gap-1.5 min-w-0 text-left text-[11px] font-medium text-[var(--hub-accent)] hover:text-white transition"
                      >
                        {isPlaying ? (
                          <Pause className="h-3 w-3 shrink-0" />
                        ) : (
                          <Play className="h-3 w-3 shrink-0" />
                        )}
                        <span className="truncate">
                          {music.title} · {music.artist}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          stopMusicPreview();
                          setIsPlaying(false);
                          setMusic(undefined);
                        }}
                        aria-label="Remove attached song"
                        className="text-slate-400 hover:text-white shrink-0"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Small bubble pointer tail */}
                <div
                  className={`h-2.5 w-2.5 rounded-full mt-1 -ml-8 border ${
                    audience === 'close_friends'
                      ? 'bg-emerald-500/20 border-emerald-400/35'
                      : 'bg-[var(--hub-accent)]/15 border-[var(--hub-accent)]/30'
                  }`}
                  aria-hidden="true"
                />
                <div className="mt-1">
                  <Avatar
                    initials={me.avatarInitials}
                    tone={me.avatarTone}
                    src={me.avatarUrl}
                    alt={me.displayName}
                    size="lg"
                    ring="ice"
                  />
                </div>
                <span className="mt-1.5 text-[11px] text-[var(--hub-muted)] tabular-nums">
                  {text.length}/{FIELD_LIMITS.noteMax} · Expires in 24h
                </span>
              </div>
            </div>

            {/* Audience Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">Share with</span>
                {audience === 'close_friends' && (
                  <button
                    type="button"
                    onClick={() => setManageFriendsOpen((prev) => !prev)}
                    className="text-[11px] font-medium text-emerald-300 hover:text-emerald-200 transition"
                  >
                    {manageFriendsOpen ? 'Done' : `Edit list (${closeFriendIds.length})`}
                  </button>
                )}
              </div>

              <div
                role="radiogroup"
                aria-label="Note audience"
                className="grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={audience === 'mutual_followers'}
                  onClick={() => {
                    setAudience('mutual_followers');
                    setManageFriendsOpen(false);
                  }}
                  className={`rounded-2xl px-3 py-2.5 text-left border transition flex items-center gap-2 ${
                    audience === 'mutual_followers'
                      ? 'bg-[var(--hub-accent)]/14 border-[var(--hub-accent)]/45 text-white'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  <Users className={`h-4 w-4 shrink-0 ${audience === 'mutual_followers' ? 'text-[var(--hub-accent)]' : 'text-slate-400'}`} />
                  <span className="text-[11px] font-medium leading-tight">
                    Followers you follow back
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={audience === 'close_friends'}
                  onClick={() => setAudience('close_friends')}
                  className={`rounded-2xl px-3 py-2.5 text-left border transition flex items-center gap-2 ${
                    audience === 'close_friends'
                      ? 'bg-emerald-500/14 border-emerald-400/45 text-white'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  <Sparkles className={`h-4 w-4 shrink-0 ${audience === 'close_friends' ? 'text-emerald-300' : 'text-slate-400'}`} />
                  <span className="text-[11px] font-medium leading-tight">
                    Close Friends ({closeFriendIds.length})
                  </span>
                </button>
              </div>

              {audience === 'close_friends' && manageFriendsOpen && (
                <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-2.5 space-y-1 max-h-40 overflow-y-auto">
                  {candidateFriends.map((friend) => {
                    const checked = closeFriendIds.includes(friend.uid);
                    return (
                      <button
                        key={friend.uid}
                        type="button"
                        onClick={() => onToggleCloseFriend(friend.uid)}
                        className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl hover:bg-white/[0.05] text-left transition"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar
                            initials={friend.avatarInitials}
                            tone={friend.avatarTone}
                            alt={friend.displayName}
                            size="xs"
                          />
                          <span className="text-xs text-slate-100 truncate">
                            @{friend.username}
                          </span>
                        </div>
                        <span
                          className={`h-5 w-5 rounded-full flex items-center justify-center border shrink-0 transition ${
                            checked
                              ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                              : 'border-white/20 text-transparent'
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-300">
                {error}
              </p>
            )}

            {/* Action Bar */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                {existingNote && onDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      stopMusicPreview();
                      onDelete(existingNote.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-rose-200 bg-rose-500/12 border border-rose-400/25 hover:bg-rose-500/20 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stopMusicPreview();
                    onClose();
                  }}
                  className="glass-control px-4 py-2 text-xs font-medium text-[#D8D4DF] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canShare}
                  className="hub-primary-btn px-5 py-2 text-xs disabled:opacity-40 whitespace-nowrap"
                >
                  {existingNote ? 'Update' : 'Share'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {pickerOpen && (
        <MusicPickerModal
          initialSelection={music}
          onClose={() => setPickerOpen(false)}
          onSelectTrack={(attachment) => {
            setMusic(attachment);
            setError('');
            setPickerOpen(false);
          }}
          onRemoveTrack={() => {
            setMusic(undefined);
            setPickerOpen(false);
          }}
        />
      )}
    </>
  );
};
