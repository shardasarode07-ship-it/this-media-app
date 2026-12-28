import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Calendar,
  Check,
  Clock,
  Flag,
  Globe,
  MapPin,
  Plus,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { CollegeHub, UserProfile } from '../../types/hub';
import type { HubEvent, HubEventCategory } from '../../types/v3';

const CATEGORIES: { id: HubEventCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'festival', label: 'Festival' },
  { id: 'workshop', label: 'Workshop' },
  { id: 'sports', label: 'Sports' },
  { id: 'competition', label: 'Competition' },
  { id: 'cultural', label: 'Cultural' },
  { id: 'meetup', label: 'Meetup' },
  { id: 'education', label: 'Education' },
  { id: 'community', label: 'Community' },
];

const COVER_TONES = [
  'from-cyan-500/35 via-slate-900 to-indigo-950',
  'from-violet-500/35 via-slate-900 to-fuchsia-950',
  'from-emerald-500/30 via-slate-900 to-teal-950',
  'from-amber-500/30 via-slate-900 to-rose-950',
];

interface EventsPanelProps {
  events: HubEvent[];
  currentUser: UserProfile;
  hubs: CollegeHub[];
  onCreateEvent: (event: Omit<HubEvent, 'id' | 'organizerId' | 'organizerName' | 'status' | 'goingIds' | 'interestedIds' | 'savedIds' | 'createdAtMs'>) => void;
  onToggleRsvp: (eventId: string, target: 'going' | 'interested') => void;
  onToggleSave: (eventId: string) => void;
  onCancelEvent: (eventId: string) => void;
  onDeleteEvent: (eventId: string) => void;
  onReportEvent: (event: HubEvent) => void;
}

export const EventsPanel: React.FC<EventsPanelProps> = ({
  events,
  currentUser,
  hubs,
  onCreateEvent,
  onToggleRsvp,
  onToggleSave,
  onCancelEvent,
  onDeleteEvent,
  onReportEvent,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<HubEventCategory | 'all'>('all');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HubEventCategory>('meetup');
  const [hubId, setHubId] = useState('');
  const [dateISO, setDateISO] = useState(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('19:00');
  const [venue, setVenue] = useState('');
  const [isOnline, setIsOnline] = useState(false);
  const [capacity, setCapacity] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'hub_only'>('public');
  const [formError, setFormError] = useState('');

  const filteredEvents = useMemo(() => {
    return events
      .filter((ev) => (categoryFilter === 'all' ? true : ev.category === categoryFilter))
      .filter((ev) => (showSavedOnly ? ev.savedIds.includes(currentUser.uid) : true))
      .sort((a, b) => a.dateISO.localeCompare(b.dateISO) || b.createdAtMs - a.createdAtMs);
  }, [events, categoryFilter, showSavedOnly, currentUser.uid]);

  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? null;

  useEffect(() => {
    if (!createOpen && !selectedEventId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCreateOpen(false);
        setSelectedEventId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen, selectedEventId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanVenue = venue.trim();
    if (!cleanTitle) {
      setFormError('Enter an event title.');
      return;
    }
    if (!cleanVenue) {
      setFormError(isOnline ? 'Enter an online link or meeting label.' : 'Enter a venue.');
      return;
    }
    const now = new Date();
    const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (!dateISO || dateISO < todayISO) {
      setFormError('Choose today or a future date for the event.');
      return;
    }
    if (startTime && endTime && startTime >= endTime) {
      setFormError('End time must be after start time.');
      return;
    }
    const rawCap = capacity.trim();
    let parsedCap: number | undefined;
    if (rawCap) {
      if (!/^\d+$/.test(rawCap)) {
        setFormError('Capacity must be a positive whole number.');
        return;
      }
      parsedCap = Number(rawCap);
      if (!Number.isSafeInteger(parsedCap) || parsedCap < 1) {
        setFormError('Capacity must be a positive whole number.');
        return;
      }
    }
    const selectedHub = hubs.find((h) => h.id === hubId);
    onCreateEvent({
      title: cleanTitle.slice(0, 90),
      description: description.trim().slice(0, 500),
      category,
      hubId: selectedHub?.id,
      hubName: selectedHub?.shortName,
      dateISO,
      startTime,
      endTime,
      venue: cleanVenue.slice(0, 120),
      isOnline,
      capacity: parsedCap,
      visibility,
      coverTone: COVER_TONES[Math.floor(Math.random() * COVER_TONES.length)],
    });
    setTitle('');
    setDescription('');
    setVenue('');
    setCapacity('');
    setFormError('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="font-[var(--font-display)] text-lg font-bold text-white">HUB Events</h2>
          <p className="text-xs text-[var(--hub-muted)]">
            Campus festivals, workshops, meetups &amp; competitions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSavedOnly((v) => !v)}
            className={`px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 transition-[transform,filter] duration-100 ${
              showSavedOnly ? 'hub-primary-btn' : 'glass-control text-[#D8D5E0]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Saved
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-3.5 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Create event
          </button>
        </div>
      </div>

      {/* Category filter strip */}
      <div className="flex items-center gap-1 p-1 hub-seg-track overflow-x-auto no-scrollbar max-w-full">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategoryFilter(cat.id)}
            className={`px-2.5 py-1.5 text-[11.5px] font-semibold transition-[transform,filter] duration-100 whitespace-nowrap shrink-0 ${
              categoryFilter === cat.id
                ? 'hub-primary-btn'
                : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {filteredEvents.length === 0 ? (
        <div className="rounded-[20px] bg-[#0e1119]/92 border border-white/[0.08] p-8 text-center space-y-2.5">
          <Calendar className="h-6 w-6 text-[var(--hub-accent)] mx-auto" />
          <p className="text-sm font-semibold text-white">
            {showSavedOnly ? 'No saved events yet' : 'No events posted yet'}
          </p>
          <p className="text-xs text-[var(--hub-muted)] max-w-xs mx-auto">
            {showSavedOnly
              ? 'Bookmark any event to keep track of dates and updates here.'
              : 'Be the first to list a real campus workshop, meetup, or tournament.'}
          </p>
          {!showSavedOnly && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-1 px-4 py-2 hub-primary-btn text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Host an event
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filteredEvents.map((ev) => {
            const isGoing = ev.goingIds.includes(currentUser.uid);
            const isInterested = ev.interestedIds.includes(currentUser.uid);
            const isSaved = ev.savedIds.includes(currentUser.uid);
            const isOwner = ev.organizerId === currentUser.uid;
            return (
              <article
                key={ev.id}
                className="rounded-[20px] bg-[#0e1119]/95 border border-white/[0.08] overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => setSelectedEventId(ev.id)}
                  className={`relative p-4 text-left bg-gradient-to-br ${ev.coverTone} border-b border-white/[0.07] space-y-2`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-accent)]">
                      {ev.category}
                      {ev.hubName ? ` · ${ev.hubName}` : ''}
                    </span>
                    {ev.status === 'cancelled' && (
                      <span className="text-[10.5px] font-semibold text-rose-300">Cancelled</span>
                    )}
                  </div>
                  <h3 className="font-[var(--font-display)] text-base font-bold text-white leading-snug line-clamp-2">
                    {ev.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-[var(--hub-accent)]" />
                      {ev.dateISO}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-[var(--hub-accent)]" />
                      {ev.startTime}–{ev.endTime}
                    </span>
                  </div>
                </button>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    {ev.description && (
                      <p className="text-xs text-[#C5C1CE] line-clamp-2 leading-relaxed">
                        {ev.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[var(--hub-muted)]">
                      <span className="inline-flex items-center gap-1 truncate max-w-full">
                        {ev.isOnline ? <Globe className="h-3 w-3 shrink-0" /> : <MapPin className="h-3 w-3 shrink-0" />}
                        <span className="truncate">{ev.venue}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="h-3 w-3 shrink-0" />
                        {ev.goingIds.length}
                        {ev.capacity ? `/${ev.capacity}` : ''} going
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={ev.status === 'cancelled'}
                      onClick={() => onToggleRsvp(ev.id, 'going')}
                      className={`px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 transition-[transform,filter] duration-100 disabled:opacity-40 ${
                        isGoing ? 'hub-primary-btn' : 'glass-control text-white'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {isGoing ? 'Going' : 'Go'}
                    </button>
                    <button
                      type="button"
                      disabled={ev.status === 'cancelled'}
                      onClick={() => onToggleRsvp(ev.id, 'interested')}
                      className={`px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1 transition-[transform,filter] duration-100 disabled:opacity-40 ${
                        isInterested
                          ? 'rounded-[10px_4px_10px_4px] bg-violet-500/25 border border-violet-400/40 text-violet-100'
                          : 'glass-control text-[#D0CCD9]'
                      }`}
                    >
                      <Star className="h-3 w-3" />
                      Interested
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSave(ev.id)}
                      aria-label={isSaved ? 'Remove saved event' : 'Save event'}
                      className={`h-8 w-8 ice-orb-btn flex items-center justify-center ml-auto ${
                        isSaved ? 'text-[var(--hub-accent)]' : 'text-[#C5C1CE]'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                    {!isOwner && (
                      <button
                        type="button"
                        onClick={() => onReportEvent(ev)}
                        aria-label={`Report ${ev.title}`}
                        className="h-8 w-8 ice-orb-btn flex items-center justify-center text-[#9A96A3] hover:text-rose-300"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {isOwner && (
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.06]">
                      {ev.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => onCancelEvent(ev.id)}
                          className="text-[11px] font-medium text-amber-300 hover:text-amber-200"
                        >
                          Cancel event
                        </button>
                      )}
                      {confirmDeleteId === ev.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteEvent(ev.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-[11px] font-semibold text-rose-300 hover:text-rose-200"
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] text-[var(--hub-muted)] hover:text-white"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ev.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-[#9A96A3] hover:text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Event Detail Modal */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030710]/75 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedEvent.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedEventId(null);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full max-w-md rounded-[26px] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-accent)]">
                  {selectedEvent.category} · Hosted by {selectedEvent.organizerName}
                </p>
                <h3 className="font-[var(--font-display)] text-lg font-bold text-white mt-0.5">
                  {selectedEvent.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEventId(null)}
                aria-label="Close event details"
                className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {selectedEvent.description && (
              <p className="text-sm text-[#D8D5E0] leading-relaxed whitespace-pre-wrap">
                {selectedEvent.description}
              </p>
            )}
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3.5 space-y-2 text-xs text-slate-200">
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
                <span>{selectedEvent.dateISO} ({selectedEvent.startTime} – {selectedEvent.endTime})</span>
              </div>
              <div className="flex items-center gap-2">
                {selectedEvent.isOnline ? <Globe className="h-3.5 w-3.5 text-[var(--hub-accent)]" /> : <MapPin className="h-3.5 w-3.5 text-[var(--hub-accent)]" />}
                <span>{selectedEvent.venue}</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums">
                <Users className="h-3.5 w-3.5 text-[var(--hub-accent)]" />
                <span>
                  {selectedEvent.goingIds.length} going · {selectedEvent.interestedIds.length} interested
                  {selectedEvent.capacity ? ` (limit ${selectedEvent.capacity})` : ''}
                </span>
              </div>
              <p className="text-[11px] text-[var(--hub-muted)] pt-1">
                Attendee identities are kept private. Visibility: {selectedEvent.visibility === 'hub_only' ? 'Hub members only' : 'Public'}.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Create Event Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#030710]/75 backdrop-blur-md p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create event"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-lg rounded-t-[26px] sm:rounded-[26px] p-5 space-y-4 max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-[var(--font-display)] text-lg font-bold text-white">Create event</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close create event"
                className="h-9 w-9 ice-orb-btn flex items-center justify-center text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={90}
                placeholder="Event title"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
                placeholder="Details, agenda, what to bring..."
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 resize-none"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  aria-label="Event category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as HubEventCategory)}
                  className="glass-input rounded-xl px-3 py-2.5 text-xs text-white bg-[#0d111a]"
                >
                  {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
                <select
                  aria-label="Participating Hub"
                  value={hubId}
                  onChange={(e) => setHubId(e.target.value)}
                  className="glass-input rounded-xl px-3 py-2.5 text-xs text-white bg-[#0d111a]"
                >
                  <option value="">All communities</option>
                  {hubs.map((h) => (
                    <option key={h.id} value={h.id}>{h.shortName}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="date"
                  aria-label="Event date"
                  value={dateISO}
                  onChange={(e) => setDateISO(e.target.value)}
                  className="glass-input rounded-xl px-2.5 py-2 text-xs text-white"
                />
                <input
                  type="time"
                  aria-label="Start time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="glass-input rounded-xl px-2.5 py-2 text-xs text-white"
                />
                <input
                  type="time"
                  aria-label="End time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="glass-input rounded-xl px-2.5 py-2 text-xs text-white"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsOnline(false)}
                  className={`flex-1 py-2 text-xs font-semibold transition-[transform,filter] duration-100 ${
                    !isOnline ? 'hub-primary-btn' : 'glass-control text-[#C5C1CE]'
                  }`}
                >
                  In person
                </button>
                <button
                  type="button"
                  onClick={() => setIsOnline(true)}
                  className={`flex-1 py-2 text-xs font-semibold transition-[transform,filter] duration-100 ${
                    isOnline ? 'hub-primary-btn' : 'glass-control text-[#C5C1CE]'
                  }`}
                >
                  Online
                </button>
              </div>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                maxLength={120}
                placeholder={isOnline ? 'Online platform or meeting link label' : 'Campus venue / room'}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min={1}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  placeholder="Capacity (optional)"
                  className="glass-input rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500"
                />
                <select
                  aria-label="Event visibility"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as 'public' | 'hub_only')}
                  className="glass-input rounded-xl px-3 py-2 text-xs text-white bg-[#0d111a]"
                >
                  <option value="public">Public event</option>
                  <option value="hub_only">Hub members only</option>
                </select>
              </div>
              {formError && <p role="alert" className="text-xs font-medium text-rose-300">{formError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 glass-control text-xs font-semibold text-[#D8D5E0]">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 hub-primary-btn text-xs font-semibold">
                  Publish event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
