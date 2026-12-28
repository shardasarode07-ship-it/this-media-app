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
 * Subtle theme-adaptive Aurora + interactive cursor light field behind frosted UI layers.
 */
export const LiquidIceBackdrop: React.FC<{ ambientTextureUrl: string }> = ({
  ambientTextureUrl,
}) => {
  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;
    let raf = 0;
    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const x = `${((e.clientX / Math.max(1, window.innerWidth)) * 100).toFixed(1)}%`;
        const y = `${((e.clientY / Math.max(1, window.innerHeight)) * 100).toFixed(1)}%`;
        document.documentElement.style.setProperty('--hub-cursor-x', x);
        document.documentElement.style.setProperty('--hub-cursor-y', y);
      });
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handleMove);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden transition-colors duration-500"
      style={{ backgroundColor: 'var(--hub-bg-base)' }}
      aria-hidden="true"
    >
      {/* Subtle interactive pointer light field */}
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            'radial-gradient(460px circle at var(--hub-cursor-x) var(--hub-cursor-y), rgba(var(--hub-accent-rgb), 0.08), transparent 65%)',
        }}
      />

      {/* Top midnight-violet ambient horizon wash */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[44vh]"
        style={{
          background:
            'radial-gradient(82% 95% at 50% -18%, var(--hub-orb-1) 0%, transparent 72%)',
        }}
      />

      {/* Subtle drifting aurora light pools driven by active theme CSS vars */}
      <div
        className="hub-aurora-orb hub-orb-1 -top-[18%] -left-[8%] h-[58vw] w-[58vw] max-h-[720px] max-w-[720px]"
        style={{ backgroundColor: 'var(--hub-orb-1)' }}
      />
      <div
        className="hub-aurora-orb hub-orb-2 -bottom-[24%] -right-[10%] h-[60vw] w-[60vw] max-h-[760px] max-w-[760px]"
        style={{ backgroundColor: 'var(--hub-orb-2)' }}
      />
      <div
        className="hub-aurora-orb hub-orb-3 top-[32%] left-[40%] h-[34vw] w-[34vw] max-h-[460px] max-w-[460px]"
        style={{ backgroundColor: 'var(--hub-orb-3)' }}
      />

      {/* Whisper-subtle geometric dot matrix for experimental depth */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage: 'radial-gradient(rgba(216,228,245,0.65) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 30%, black 20%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 65% at 50% 30%, black 20%, transparent 100%)',
        }}
      />

      {/* Very soft ambient texture for depth */}
      <img
        src={ambientTextureUrl}
        alt=""
        className="h-full w-full object-cover opacity-[0.028] mix-blend-screen"
      />

      {/* Whisper-subtle cyan/violet vector curves */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.26]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hubSilkA" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--hub-accent)" stopOpacity="0" />
            <stop offset="48%" stopColor="var(--hub-accent)" stopOpacity="0.26" />
            <stop offset="100%" stopColor="var(--hub-accent-2)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hubSilkB" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--hub-accent-2)" stopOpacity="0" />
            <stop offset="50%" stopColor="var(--hub-accent-2)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--hub-accent-3)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M -120 190 C 260 40, 580 310, 980 130 C 1220 20, 1380 110, 1560 55"
          fill="none"
          stroke="url(#hubSilkA)"
          strokeWidth="1.4"
        />
        <path
          d="M -80 640 C 300 440, 620 770, 1020 520 C 1260 370, 1410 470, 1580 400"
          fill="none"
          stroke="url(#hubSilkB)"
          strokeWidth="1.2"
        />
      </svg>

      {/* Restrained midnight-navy vignette for crisp editorial legibility */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_0%,rgba(8,11,18,0.46)_68%,rgba(5,7,12,0.82)_100%)]" />
    </div>
  );
};

/**
 * Signature HUB orbit loader for async states.
 */
export const HubLoader: React.FC<{ label?: string }> = ({ label = 'Loading' }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-8" role="status" aria-live="polite">
    <div className="hub-loader-orbit flex items-center justify-center">
      <span className="h-2 w-2 rounded-sm rotate-45 bg-[var(--hub-accent-3)]" />
    </div>
    <span className="font-mono text-[11px] tracking-wide text-[var(--hub-muted)]">{label}</span>
  </div>
);

/**
 * Premium shimmer skeleton matching HUB PostCard geometry.
 */
export const HubSkeletonCard: React.FC = () => (
  <div className="glass-panel rounded-[20px] p-5 space-y-4" aria-hidden="true">
    <div className="flex items-center gap-3">
      <div className="h-9 w-9 rounded-full hub-skeleton" />
      <div className="space-y-1.5 flex-1">
        <div className="h-3 w-32 rounded hub-skeleton" />
        <div className="h-2.5 w-20 rounded hub-skeleton" />
      </div>
    </div>
    <div className="h-48 w-full rounded-[14px] hub-skeleton" />
    <div className="space-y-2">
      <div className="h-3 w-4/5 rounded hub-skeleton" />
      <div className="h-3 w-2/3 rounded hub-skeleton" />
    </div>
  </div>
);
