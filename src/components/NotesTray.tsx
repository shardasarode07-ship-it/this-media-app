import React from 'react';
import { Music, Plus } from 'lucide-react';
import type { NoteItem, UserProfile } from '../types/hub';
import { Avatar } from './GlassUI';

interface NotesTrayProps {
  me: UserProfile;
  myNote: NoteItem | null;
  notes: NoteItem[];
  onOpenComposer: () => void;
  onViewNote: (note: NoteItem) => void;
}

export const NotesTray: React.FC<NotesTrayProps> = ({
  me,
  myNote,
  notes,
  onOpenComposer,
  onViewNote,
}) => {
  const othersNotes = notes.filter((n) => n.authorId !== me.uid);

  return (
    <section
      aria-label="Notes"
      className="pt-1 pb-2"
    >
      <div
        className="flex items-end gap-4 overflow-x-auto no-scrollbar px-1 pt-2 pb-1"
        style={{
          maskImage: 'linear-gradient(to right, black 94%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to right, black 94%, transparent 100%)',
        }}
      >
        {/* My Note Slot (always first, Instagram-style) */}
        <div className="relative flex flex-col items-center shrink-0 w-[86px]">
          <button
            type="button"
            onClick={() => (myNote ? onViewNote(myNote) : onOpenComposer())}
            aria-label={myNote ? 'View your note' : 'Create a note'}
            className="group relative flex flex-col items-center w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF]/55 rounded-2xl"
          >
            {/* Minimal solid bubble above avatar */}
            <div
              className={`relative w-full min-h-[40px] max-w-[92px] rounded-[14px] px-2.5 py-1.5 border flex flex-col items-center justify-center text-center transition-all duration-200 group-hover:-translate-y-0.5 ${
                myNote
                  ? myNote.audience === 'close_friends'
                    ? 'bg-[#151D30] border-[#C8FF00]/45'
                    : 'bg-[#151D30] border-[#00F0FF]/45'
                  : 'bg-[#0E1422] border-white/15 border-dashed group-hover:border-[#00F0FF]/50'
              }`}
            >
              {myNote ? (
                <>
                  {myNote.text && (
                    <span className="text-[10.5px] leading-tight font-medium text-[#F3F6FC] line-clamp-2 w-full">
                      {myNote.text}
                    </span>
                  )}
                  {myNote.music && (
                    <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9.5px] text-[#00F0FF] max-w-full truncate">
                      <Music className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">{myNote.music.title}</span>
                    </span>
                  )}
                </>
              ) : (
                <span className="text-[10.5px] leading-tight text-[#8E9BB0] group-hover:text-[#F3F6FC]">
                  Note...
                </span>
              )}
            </div>

            {/* Small thought-bubble dot */}
            <div
              className={`h-2 w-2 rounded-full -mt-0.5 self-start ml-5 border ${
                myNote
                  ? myNote.audience === 'close_friends'
                    ? 'bg-[#151D30] border-[#C8FF00]/45'
                    : 'bg-[#151D30] border-[#00F0FF]/45'
                  : 'bg-[#0E1422] border-white/15'
              }`}
              aria-hidden="true"
            />

            {/* Avatar */}
            <div className="relative mt-0.5">
              <Avatar
                initials={me.avatarInitials}
                tone={me.avatarTone}
                src={me.avatarUrl}
                alt={me.displayName}
                size="lg"
                ring={myNote ? (myNote.audience === 'close_friends' ? 'active' : 'ice') : 'none'}
              />
            </div>

            <span className="mt-1.5 text-[11px] font-medium text-[#F3F6FC] truncate w-full text-center">
              Your note
            </span>
          </button>

          {/* Sibling interactive button to avoid nested interactive elements */}
          <button
            type="button"
            onClick={onOpenComposer}
            aria-label="Add or edit note"
            className="absolute bottom-[22px] right-[10px] z-20 h-6 w-6 rounded-[6px_2px_6px_6px] border-2 border-[#060913] flex items-center justify-center text-[#060913] transition-transform hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3F6FC]"
            style={{ backgroundColor: '#C8FF00' }}
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.75]" />
          </button>
        </div>

        {/* Other Users' Active Notes */}
        {othersNotes.map((note) => {
          const isCloseFriends = note.audience === 'close_friends';
          return (
            <div key={note.id} className="flex flex-col items-center shrink-0 w-[86px]">
              <button
                type="button"
                onClick={() => onViewNote(note)}
                aria-label={`View note from ${note.authorName}`}
                className="group relative flex flex-col items-center w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF]/55 rounded-2xl"
              >
                {/* Minimal solid graphite bubble */}
                <div
                  className={`relative w-full min-h-[40px] max-w-[92px] rounded-[14px] px-2.5 py-1.5 border flex flex-col items-center justify-center text-center transition-all duration-200 group-hover:-translate-y-0.5 active:scale-95 ${
                    isCloseFriends
                      ? 'bg-[#151D30] border-[#C8FF00]/45'
                      : 'bg-[#151D30] border-[#00F0FF]/40'
                  }`}
                >
                  {note.text && (
                    <span className="text-[10.5px] leading-tight font-medium text-[#F3F6FC] line-clamp-2 w-full">
                      {note.text}
                    </span>
                  )}
                  {note.music && (
                    <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9.5px] text-[#00F0FF] max-w-full truncate">
                      <Music className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">{note.music.title}</span>
                    </span>
                  )}
                </div>

                {/* Bubble tail dot */}
                <div
                  className={`h-2 w-2 rounded-full -mt-0.5 self-start ml-5 border ${
                    isCloseFriends
                      ? 'bg-[#151D30] border-[#C8FF00]/45'
                      : 'bg-[#151D30] border-[#00F0FF]/40'
                  }`}
                  aria-hidden="true"
                />

                <div className="mt-0.5">
                  <Avatar
                    initials={note.authorInitials}
                    tone={note.authorTone}
                    alt={note.authorName}
                    size="lg"
                    ring={isCloseFriends ? 'active' : 'ice'}
                  />
                </div>

                <span className="mt-1.5 text-[11px] text-[#8E9BB0] group-hover:text-[#F3F6FC] transition-colors truncate w-full text-center">
                  {note.authorUsername}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
