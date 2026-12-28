import React, { useEffect } from 'react';
import { Download, X } from 'lucide-react';
import type { MessageAttachment } from '../types/hub';
import { formatFileSize, isSafeMediaUrl } from '../utils/hubLogic';

interface ChatLightboxProps {
  attachment: MessageAttachment;
  onClose: () => void;
}

export const ChatLightbox: React.FC<ChatLightboxProps> = ({ attachment, onClose }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const safeUrl = isSafeMediaUrl(attachment.url) ? attachment.url : '';

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#101014]/92 backdrop-blur-xl p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${attachment.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl space-y-3 liquid-modal-in">
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#F0EDF2] truncate">{attachment.name}</p>
            {attachment.sizeBytes ? (
              <p className="text-xs text-[#F0EDF2]/55 tabular-nums">
                {formatFileSize(attachment.sizeBytes)}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {safeUrl && (
              <a
                href={safeUrl}
                download={attachment.name}
                className="h-10 px-3.5 rounded-full hub-chat-orb inline-flex items-center gap-1.5 text-xs font-medium text-[#F0EDF2]"
              >
                <Download className="h-3.5 w-3.5" />
                Save
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="h-10 w-10 rounded-full hub-chat-orb flex items-center justify-center text-[#F0EDF2]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-[24px] border border-white/15 bg-black/50 flex items-center justify-center max-h-[76vh]">
          {safeUrl && attachment.kind === 'video' ? (
            <video
              src={safeUrl}
              controls
              autoPlay
              className="max-h-[76vh] w-full object-contain"
            />
          ) : safeUrl ? (
            <img
              src={safeUrl}
              alt={attachment.name}
              referrerPolicy="no-referrer"
              className="max-h-[76vh] w-full object-contain"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};
