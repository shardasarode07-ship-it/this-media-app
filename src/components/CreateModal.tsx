import React, { useEffect, useState } from 'react';
import { ImagePlus, Video, X } from 'lucide-react';
import type { CollegeHub, CreateContentMode } from '../types/hub';
import { FIELD_LIMITS, sanitizeText } from '../utils/hubLogic';

interface CreateModalProps {
  initialMode?: CreateContentMode;
  verifiedHubs: CollegeHub[];
  onClose: () => void;
  onPublishPost: (payload: {
    caption: string;
    mediaUrl?: string;
    mediaType: 'image' | 'video' | 'none';
    hubId?: string;
    isLocalPreviewOnly: boolean;
  }) => void;
  onPublishStory: (payload: {
    caption: string;
    mediaUrl?: string;
    mediaType: 'image' | 'video';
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
  const [selectedHubId, setSelectedHubId] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const [mediaKind, setMediaKind] = useState<'image' | 'video' | 'none'>('none');
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
  }, [mode]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    const isVideo = file.type.startsWith('video/');
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setMediaKind(isVideo ? 'video' : 'image');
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
      onPublishStory({
        caption: cleaned || 'Shared a story update.',
        mediaUrl: previewUrl,
        mediaType: mediaKind === 'video' ? 'video' : 'image',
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
    onPublishPost({
      caption: cleaned,
      mediaUrl: previewUrl,
      mediaType: mediaKind,
      hubId: selectedHubId || undefined,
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
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode selector tabs */}
        <div
          role="tablist"
          aria-label="Content type"
          className="grid grid-cols-4 gap-1 p-1 rounded-full glass-input mb-5"
        >
          {MODE_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={mode === item.id}
              onClick={() => setMode(item.id)}
              className={`py-2 text-xs sm:text-sm font-medium rounded-full transition whitespace-nowrap ${
                mode === item.id
                  ? 'hub-primary-btn text-white'
                  : 'text-slate-300 hover:text-white'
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
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm text-white"
              >
                <option value="" className="bg-[#0b1024]">Main followers feed</option>
                {verifiedHubs.map((hub) => (
                  <option key={hub.id} value={hub.id} className="bg-[#0b1024]">
                    {hub.name} (members only)
                  </option>
                ))}
              </select>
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

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full hub-primary-btn text-sm font-semibold whitespace-nowrap"
            >
              Publish {mode}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
