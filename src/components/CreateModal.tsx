import React, { useEffect, useRef, useState } from 'react';
import { FileText, ImagePlus, MapPin, Trash2, Video, X } from 'lucide-react';
import type { CollegeHub, ContentDraft, CreateContentMode } from '../types/hub';
import { FIELD_LIMITS, sanitizeText, validateCreateMediaFile } from '../utils/hubLogic';

const DRAFTS_KEY = 'hub_create_drafts_v1';

interface CreateModalProps {
  initialMode?: CreateContentMode;
  verifiedHubs: CollegeHub[];
  onClose: () => void;
  onPublishPost: (payload: {
    caption: string;
    mediaUrl?: string;
    mediaType: 'image' | 'video' | 'none';
    hubId?: string;
    location?: string;
    isLocalPreviewOnly: boolean;
  }) => void;
  onPublishStory: (payload: {
    caption: string;
    mediaUrl?: string;
    mediaType: 'image' | 'video';
    audience?: 'everyone' | 'close_friends';
    location?: string;
    isLocalPreviewOnly: boolean;
  }) => void;
  onPublishReel: (payload: {
    caption: string;
    mediaUrl?: string;
    isVideoFile: boolean;
    isLocalPreviewOnly: boolean;
  }) => void;
  onPublishNote: (text: string) => void;
}

const MODE_LABELS: { id: CreateContentMode; label: string }[] = [
  { id: 'post', label: 'Post' },
  { id: 'story', label: 'Story' },
  { id: 'reel', label: 'Reel' },
  { id: 'note', label: 'Note' },
];

export const CreateModal: React.FC<CreateModalProps> = ({
  initialMode = 'post',
  verifiedHubs,
  onClose,
  onPublishPost,
  onPublishStory,
  onPublishReel,
  onPublishNote,
}) => {
  const [mode, setMode] = useState<CreateContentMode>(initialMode);
  const [text, setText] = useState('');
  const [location, setLocation] = useState('');
  const [audience, setAudience] = useState<'everyone' | 'close_friends'>('everyone');
  const [selectedHubId, setSelectedHubId] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const [mediaKind, setMediaKind] = useState<'image' | 'video' | 'none'>('none');
  const [error, setError] = useState('');
  const [draftSavedNotice, setDraftSavedNotice] = useState(false);
  const [drafts, setDrafts] = useState<ContentDraft[]>(() => {
    try {
      const raw = window.localStorage.getItem(DRAFTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as ContentDraft[]).slice(0, 6) : [];
    } catch {
      return [];
    }
  });

  const previewUrlRef = useRef<string | undefined>(undefined);
  const submittedRef = useRef(false);
  previewUrlRef.current = previewUrl;

  useEffect(() => {
    setError('');
  }, [mode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (!submittedRef.current && previewUrlRef.current?.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
    } catch {
      // Ignore storage quota errors
    }
  }, [drafts]);

  const handleSaveDraft = () => {
    const cleaned = sanitizeText(text, FIELD_LIMITS.captionMax);
    if (!cleaned && !location.trim()) {
      setError('Write a caption or location before saving a draft.');
      return;
    }
    const nextDraft: ContentDraft = {
      id: `draft_${Date.now()}`,
      mode,
      text: cleaned,
      location: sanitizeText(location, 60) || undefined,
      hubId: selectedHubId || undefined,
      audience,
      updatedAtMs: Date.now(),
    };
    setDrafts((prev) => [nextDraft, ...prev].slice(0, 6));
    setDraftSavedNotice(true);
    window.setTimeout(() => setDraftSavedNotice(false), 1800);
    setError('');
  };

  const handleLoadDraft = (draft: ContentDraft) => {
    setMode(draft.mode);
    setText(draft.text);
    setLocation(draft.location || '');
    setSelectedHubId(draft.hubId || '');
    setAudience(draft.audience || 'everyone');
    setError('');
  };

  const handleDeleteDraft = (draftId: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== draftId));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateCreateMediaFile(file, mode);
    if (!validation.ok || !validation.kind) {
      setError(validation.error || 'Unsupported file.');
      return;
    }
    if (previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setMediaKind(validation.kind);
    setError('');
  };

  const clearMedia = () => {
    if (previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(undefined);
    setMediaKind('none');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'note') {
      const cleaned = sanitizeText(text, FIELD_LIMITS.noteMax);
      if (!cleaned) {
        setError('Enter a short note up to 60 characters.');
        return;
      }
      onPublishNote(cleaned);
      onClose();
      return;
    }

    if (mode === 'story') {
      const cleaned = sanitizeText(text, FIELD_LIMITS.storyCaptionMax);
      if (!previewUrl && !cleaned) {
        setError('Add a photo, video, or caption for your 24-hour story.');
        return;
      }
      submittedRef.current = true;
      onPublishStory({
        caption: cleaned || 'Shared a story update.',
        mediaUrl: previewUrl,
        mediaType: mediaKind === 'video' ? 'video' : 'image',
        audience,
        location: sanitizeText(location, 60) || undefined,
        isLocalPreviewOnly: Boolean(previewUrl?.startsWith('blob:')),
      });
      onClose();
      return;
    }

    if (mode === 'reel') {
      const cleaned = sanitizeText(text, FIELD_LIMITS.reelCaptionMax);
      if (!cleaned && !previewUrl) {
        setError('Add a short video or caption for your reel.');
        return;
      }
      submittedRef.current = true;
      onPublishReel({
        caption: cleaned || 'New short clip on hub.',
        mediaUrl: previewUrl,
        isVideoFile: mediaKind === 'video',
        isLocalPreviewOnly: Boolean(previewUrl?.startsWith('blob:')),
      });
      onClose();
      return;
    }

    const cleaned = sanitizeText(text, FIELD_LIMITS.captionMax);
    if (!cleaned && !previewUrl) {
      setError('Write a caption or choose a photo/video preview.');
      return;
    }
    submittedRef.current = true;
    onPublishPost({
      caption: cleaned,
      mediaUrl: previewUrl,
      mediaType: mediaKind,
      hubId: selectedHubId || undefined,
      location: sanitizeText(location, 60) || undefined,
      isLocalPreviewOnly: Boolean(previewUrl?.startsWith('blob:')),
    });
    onClose();
  };

  const maxLen =
    mode === 'note'
      ? FIELD_LIMITS.noteMax
      : mode === 'story'
        ? FIELD_LIMITS.storyCaptionMax
        : mode === 'reel'
          ? FIELD_LIMITS.reelCaptionMax
          : FIELD_LIMITS.captionMax;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#03050d]/70 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Create content"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-panel-strong liquid-modal-in w-full sm:max-w-lg rounded-t-[30px] sm:rounded-[30px] p-5 sm:p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-[var(--font-display)] text-xl font-bold text-white">
            Create
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create dialog"
            className="h-9 w-9 ice-orb-btn flex items-center justify-center text-[#dce4f0] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode selector tabs */}
        <div
          role="tablist"
          aria-label="Content type"
          className="grid grid-cols-4 gap-1 p-1 hub-seg-track mb-5"
        >
          {MODE_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={mode === item.id}
              onClick={() => setMode(item.id)}
              className={`py-2 text-xs sm:text-sm font-medium transition-[transform,filter] duration-100 whitespace-nowrap ${
                mode === item.id
                  ? 'hub-primary-btn'
                  : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="create-text" className="block text-xs font-medium text-slate-300 mb-1.5">
              {mode === 'note' ? 'Short note (expires in 24h)' : 'Caption'}
            </label>
            <textarea
              id="create-text"
              rows={mode === 'note' ? 2 : 3}
              maxLength={maxLen}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                mode === 'note'
                  ? 'Studying at the atrium, grabbing coffee...'
                  : mode === 'story'
                    ? 'Add a note to your 24-hour story...'
                    : mode === 'reel'
                      ? 'Describe your short video...'
                      : 'Share something with your followers...'
              }
              className="w-full glass-input rounded-2xl px-4 py-3 text-sm text-white placeholder:text-slate-400 resize-none"
            />
            <div className="mt-1 flex justify-end text-[11px] text-slate-400 tabular-nums">
              {text.length} / {maxLen}
            </div>
          </div>

          {mode === 'post' && verifiedHubs.length > 0 && (
            <div>
              <label htmlFor="create-hub-select" className="block text-xs font-medium text-slate-300 mb-1.5">
                Destination
              </label>
              <select
                id="create-hub-select"
                value={selectedHubId}
                onChange={(e) => setSelectedHubId(e.target.value)}
                className="w-full glass-input rounded-[12px] px-3.5 py-2.5 text-sm text-[#F2F0F5]"
              >
                <option value="" className="bg-[#111016]">Main followers feed</option>
                {verifiedHubs.map((hub) => (
                  <option key={hub.id} value={hub.id} className="bg-[#111016]">
                    {hub.name} (members only)
                  </option>
                ))}
              </select>
            </div>
          )}

          {mode === 'story' && (
            <div>
              <span className="block text-xs font-medium text-slate-300 mb-1.5">Story audience</span>
              <div className="grid grid-cols-2 gap-1 p-1 hub-seg-track">
                <button
                  type="button"
                  onClick={() => setAudience('everyone')}
                  className={`py-1.5 text-xs font-semibold transition-[transform,filter] duration-100 ${
                    audience === 'everyone'
                      ? 'hub-primary-btn'
                      : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
                  }`}
                >
                  Everyone
                </button>
                <button
                  type="button"
                  onClick={() => setAudience('close_friends')}
                  className={`py-1.5 text-xs font-semibold transition-[transform,filter] duration-100 ${
                    audience === 'close_friends'
                      ? 'hub-primary-btn'
                      : 'rounded-[8px_3px_8px_3px] text-[#B8B4C2] hover:text-white'
                  }`}
                >
                  Close Friends
                </button>
              </div>
            </div>
          )}

          {(mode === 'post' || mode === 'story') && (
            <div>
              <label htmlFor="create-location" className="block text-xs font-medium text-slate-300 mb-1.5">
                Location <span className="text-slate-500 font-normal">(optional)</span>
              </label>
              <div className="relative">
                <MapPin className="h-3.5 w-3.5 text-[var(--hub-accent)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="create-location"
                  type="text"
                  maxLength={60}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Northbridge Library, Seattle..."
                  className="w-full glass-input rounded-xl pl-9 pr-3.5 py-2 text-sm text-white placeholder:text-slate-500"
                />
              </div>
            </div>
          )}

          {mode !== 'note' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer glass-control rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-100 flex items-center gap-2">
                  {mode === 'reel' ? (
                    <Video className="h-4 w-4 text-sky-300" />
                  ) : (
                    <ImagePlus className="h-4 w-4 text-sky-300" />
                  )}
                  <span>{mode === 'reel' ? 'Choose short video' : 'Choose image or video'}</span>
                  <input
                    type="file"
                    accept={mode === 'reel' ? 'video/*,image/*' : 'image/*,video/*'}
                    onChange={handleFileSelect}
                    className="sr-only"
                  />
                </label>
                {previewUrl && (
                  <button
                    type="button"
                    onClick={clearMedia}
                    className="text-xs font-medium text-slate-300 hover:text-white px-2 py-1"
                  >
                    Remove media
                  </button>
                )}
              </div>

              {previewUrl && (
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950/60">
                  {mediaKind === 'video' ? (
                    <video
                      src={previewUrl}
                      controls
                      playsInline
                      className="w-full max-h-64 object-cover"
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt="Selected preview"
                      className="w-full max-h-64 object-cover"
                    />
                  )}
                </div>
              )}

              <p className="text-xs text-slate-400 leading-relaxed">
                Selected device media renders as a temporary local preview until cloud media storage is configured for permanent uploads.
              </p>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-200 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          {drafts.length > 0 && (
            <div className="pt-2 border-t border-white/[0.08] space-y-2">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--hub-muted)]">
                Saved drafts ({drafts.length})
              </p>
              <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                {drafts.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadDraft(d)}
                      className="flex-1 text-left min-w-0 flex items-center gap-2 text-xs text-slate-200 hover:text-white"
                    >
                      <FileText className="h-3.5 w-3.5 text-[var(--hub-accent)] shrink-0" />
                      <span className="truncate">
                        [{d.mode}] {d.text || d.location || 'Untitled draft'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDraft(d.id)}
                      aria-label="Delete draft"
                      className="p-1 text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {draftSavedNotice && (
            <p className="text-xs font-medium text-[var(--hub-accent)]">Draft saved locally.</p>
          )}

          <div className="flex items-center justify-between gap-2 pt-2 flex-wrap">
            <button
              type="button"
              onClick={handleSaveDraft}
              className="px-3.5 py-2.5 glass-control text-xs font-semibold text-slate-200 hover:text-white"
            >
              Save draft
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 glass-control text-sm font-medium text-[#D8D4DF] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 hub-primary-btn text-sm whitespace-nowrap"
              >
                Publish {mode}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
