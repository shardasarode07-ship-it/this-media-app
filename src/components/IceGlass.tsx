import React, { useEffect, useState } from 'react';

interface RippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
}

/**
 * Lightweight, restrained circular tap feedback anchored at pointer location.
 */
export const LiquidRippleLayer: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const [ripples, setRipples] = useState<RippleItem[]>([]);

  useEffect(() => {
    if (!enabled) {
      setRipples([]);
      return;
    }

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let seq = 1;
    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest('button, a, [role="button"], [role="tab"], [role="switch"]');
      if (!interactive) return;

      const id = seq++;
      const rect = interactive.getBoundingClientRect();
      const size = Math.max(44, Math.min(96, Math.max(rect.width, rect.height) * 0.72));
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY, size }]);

      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 540);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [enabled]);

  if (!enabled || ripples.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden" aria-hidden="true">
      {ripples.map((r) => (
        <span
          key={r.id}
          className="ice-ripple-burst"
          style={{ left: r.x, top: r.y, width: r.size, height: r.size }}
        >
          <span className="ice-ripple-ring-outer" />
        </span>
      ))}
    </div>
  );
};

/**
 * Retained as a lightweight holographic corner sheen accent on hero surfaces.
 * Intentionally minimal to avoid visual clutter or neon noise.
 */
export const DropletAccents: React.FC<{
  variant?: 'card' | 'dock' | 'corner';
  className?: string;
}> = () => null;

/**
 * Soft theme-adaptive Aurora lighting canvas sitting behind frosted UI layers.
 */
export const LiquidIceBackdrop: React.FC<{ ambientTextureUrl: string }> = ({
  ambientTextureUrl,
}) => (
  <div
    className="fixed inset-0 -z-10 overflow-hidden transition-colors duration-500"
    style={{ backgroundColor: 'var(--hub-bg-base)' }}
    aria-hidden="true"
  >
    {/* Subtle drifting aurora light pools driven by active theme CSS vars */}
    <div
      className="hub-aurora-orb hub-orb-1 -top-[18%] -left-[8%] h-[62vw] w-[62vw] max-h-[760px] max-w-[760px]"
      style={{ backgroundColor: 'var(--hub-orb-1)' }}
    />
    <div
      className="hub-aurora-orb hub-orb-2 -bottom-[22%] -right-[10%] h-[64vw] w-[64vw] max-h-[820px] max-w-[820px]"
      style={{ backgroundColor: 'var(--hub-orb-2)' }}
    />
    <div
      className="hub-aurora-orb hub-orb-3 top-[28%] left-[34%] h-[42vw] w-[42vw] max-h-[560px] max-w-[560px]"
      style={{ backgroundColor: 'var(--hub-orb-3)' }}
    />

    {/* Very soft ambient texture for depth */}
    <img
      src={ambientTextureUrl}
      alt=""
      className="h-full w-full object-cover opacity-[0.045] mix-blend-screen"
    />

    {/* Delicate flowing ice-blue light ribbons (very restrained, water-like) */}
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.34]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hubSilkA" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--hub-accent)" stopOpacity="0" />
          <stop offset="45%" stopColor="var(--hub-accent)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--hub-accent-2)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hubSilkB" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--hub-accent-3)" stopOpacity="0" />
          <stop offset="50%" stopColor="var(--hub-accent)" stopOpacity="0.16" />
          <stop offset="100%" stopColor="var(--hub-accent-2)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M -120 180 C 260 40, 560 320, 960 140 C 1220 20, 1380 120, 1560 60"
        fill="none"
        stroke="url(#hubSilkA)"
        strokeWidth="2.2"
      />
      <path
        d="M -80 620 C 280 420, 620 760, 1020 510 C 1260 360, 1410 470, 1580 390"
        fill="none"
        stroke="url(#hubSilkB)"
        strokeWidth="1.6"
      />
      <path
        d="M 80 -60 C 220 220, 80 540, 320 960"
        fill="none"
        stroke="url(#hubSilkB)"
        strokeWidth="1.4"
      />
    </svg>

    {/* Gentle dark vignette for editorial legibility */}
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_0%,rgba(4,9,20,0.34)_68%,rgba(4,9,20,0.68)_100%)]" />
  </div>
);
