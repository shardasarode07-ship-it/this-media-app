import React from 'react';

type ChamferVariant = 'primary' | 'outlined' | 'violet' | 'danger';
type ChamferSize = 'sm' | 'md' | 'icon';

export interface ChamferButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  type?: 'button' | 'submit' | 'reset';
  variant?: ChamferVariant;
  size?: ChamferSize;
  active?: boolean;
}

const SIZE_MAP: Record<ChamferSize, string> = {
  sm: 'min-h-[44px] sm:min-h-[38px] px-4 py-2 text-[11px] tracking-[0.07em]',
  md: 'min-h-[44px] px-5 py-2.5 text-xs tracking-[0.06em]',
  icon: 'h-11 w-11 sm:h-10 sm:w-10 p-0',
};

/**
 * Experimental chamfered/cut-corner primary action control.
 * Supports Electric Cyan solid fill, dark graphite neon-edged outline,
 * subtle violet secondary, and destructive variants with crisp clip-path geometry.
 */
export const ChamferButton = React.forwardRef<HTMLButtonElement, ChamferButtonProps>(
  (
    {
      type = 'button',
      variant = 'primary',
      size = 'md',
      active = false,
      className = '',
      children,
      disabled,
      ...rest
    },
    ref,
  ) => {
    const variantClass =
      variant === 'primary'
        ? 'hub-chamfer-primary'
        : variant === 'violet'
          ? 'hub-chamfer-violet'
          : variant === 'danger'
            ? 'hub-chamfer-danger'
            : 'hub-chamfer-outline';

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        data-active={active ? 'true' : undefined}
        className={`hub-chamfer-btn ${variantClass} ${SIZE_MAP[size]} inline-flex items-center justify-center gap-2 font-semibold uppercase whitespace-nowrap shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/70 disabled:opacity-40 disabled:pointer-events-none ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
  },
);
ChamferButton.displayName = 'ChamferButton';

export interface PrecisionTileButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  type?: 'button' | 'submit' | 'reset';
  active?: boolean;
  tone?: 'cyan' | 'violet' | 'danger' | 'neutral';
  shape?: 'angled' | 'square';
  compact?: boolean;
}

/**
 * Asymmetric precision-framed dark tile (#141B2D) for secondary & icon actions.
 * Maintains >= 44px touch targets on mobile and illuminates cyan/violet on active/hover.
 */
export const PrecisionTileButton = React.forwardRef<
  HTMLButtonElement,
  PrecisionTileButtonProps
>(
  (
    {
      type = 'button',
      active = false,
      tone = 'cyan',
      shape = 'angled',
      compact = false,
      className = '',
      children,
      ...rest
    },
    ref,
  ) => {
    const toneClass =
      tone === 'violet'
        ? 'hub-tile-violet'
        : tone === 'danger'
          ? 'hub-tile-danger'
          : tone === 'neutral'
            ? 'hub-tile-neutral'
            : 'hub-tile-cyan';

    const shapeClass = shape === 'square' ? 'rounded-[10px]' : 'hub-tile-angled';
    const sizeClass = compact
      ? 'min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px]'
      : 'min-h-[44px] min-w-[44px]';

    return (
      <button
        ref={ref}
        type={type}
        data-active={active ? 'true' : undefined}
        className={`hub-tile-btn ${toneClass} ${shapeClass} ${sizeClass} inline-flex items-center justify-center gap-1.5 text-[#F3F6FC] transition-[background-color,border-color,color,transform,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hub-accent)]/60 disabled:opacity-40 disabled:pointer-events-none ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
  },
);
PrecisionTileButton.displayName = 'PrecisionTileButton';

export interface MicroLabelProps {
  children: React.ReactNode;
  className?: string;
  tone?: 'muted' | 'cyan' | 'violet' | 'lime';
}

/**
 * Clean unboxed uppercase micro-label (10–11px, +0.08em tracking) for timestamps & metadata.
 */
export const MicroLabel: React.FC<MicroLabelProps> = ({
  children,
  className = '',
  tone = 'muted',
}) => {
  const toneClass =
    tone === 'cyan'
      ? 'text-[var(--hub-accent)]'
      : tone === 'violet'
        ? 'text-[var(--hub-accent-2)]'
        : tone === 'lime'
          ? 'text-[var(--hub-accent-3)]'
          : 'text-[var(--hub-muted)]';

  return (
    <span className={`hub-micro-label ${toneClass} ${className}`}>
      {children}
    </span>
  );
};
