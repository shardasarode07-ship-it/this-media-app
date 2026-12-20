import React, { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { isSafeMediaUrl } from '../utils/hubLogic';

interface AvatarProps {
  initials: string;
  tone: string;
  src?: string;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'story' | 'lg' | 'xl';
  ring?: 'none' | 'active' | 'viewed' | 'ice';
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  story: 'h-14 w-14 text-base',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-24 w-24 sm:h-28 sm:w-28 text-2xl sm:text-3xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  initials,
  tone,
  src,
  alt,
  size = 'md',
  ring = 'none',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safeSrc = isSafeMediaUrl(src) ? src : undefined;
  const showImage = Boolean(safeSrc && !imgFailed);

  const ringWrapperClass =
    ring === 'active'
      ? 'hub-story-ring'
      : ring === 'viewed'
        ? 'hub-story-ring hub-story-ring-viewed'
        : ring === 'ice'
          ? 'p-[2.5px] rounded-full border border-[var(--hub-accent)]/60 shadow-[0_0_24px_rgba(var(--hub-accent-rgb),0.22)] bg-[var(--hub-accent)]/10'
          : '';

  return (
    <div className={`shrink-0 rounded-full ${ringWrapperClass}`}>
      <div
        className={`relative z-10 overflow-hidden rounded-full bg-gradient-to-br ${tone} text-white font-semibold flex items-center justify-center ${SIZE_CLASSES[size]} ${
          ring !== 'none'
            ? 'border-[2.5px] border-[#050b16]'
            : 'border border-white/20'
        }`}
        aria-hidden={!showImage}
      >
        {showImage ? (
          <img
            src={safeSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="select-none tracking-tight">{initials}</span>
        )}
      </div>
    </div>
  );
};

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  fallbackLabel?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);
  const safeSrc = isSafeMediaUrl(src) ? src : undefined;

  if (!safeSrc || failed) {
    return (
      <div
        className={`flex w-full items-center justify-center bg-gradient-to-br from-slate-900/90 via-indigo-950/60 to-slate-900/90 text-slate-400 ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex flex-col items-center gap-2 px-4 text-center">
          <ImageIcon className="h-6 w-6 opacity-55" />
          <span className="text-xs font-medium">{fallbackLabel || alt}</span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full object-cover ${aspectClass} ${className}`}
    />
  );
};
