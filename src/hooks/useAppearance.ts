import { useEffect, useState } from 'react';
import type { AppearanceSettings, GlassIntensity, HubThemeId } from '../types/hub';

const STORAGE_KEY = 'hub_appearance_v3';

export interface ThemeConfig {
  id: HubThemeId;
  label: string;
  tagline: string;
  description: string;
  swatch: string;
  bgBase: string;
  surfaceTintRgb: string;
  solidTintRgb: string;
  accentHex: string;
  accentRgb: string;
  accent2Hex: string;
  accent2Rgb: string;
  accent3Hex: string;
  accent3Rgb: string;
  textMutedHex: string;
  ringGradient: string;
  primaryGradient: string;
  ambientOrb1: string;
  ambientOrb2: string;
  ambientOrb3: string;
  chromeTint: string;
  prismRimGradient: string;
}

export const THEME_CONFIGS: Record<HubThemeId, ThemeConfig> = {
  midnight: {
    id: 'midnight',
    label: 'Midnight Glass',
    tagline: 'Deep Navy · Ice Blue · Frost',
    description: 'Deep midnight blue glass paired with delicate ice-cyan reflections and quiet frosted edges.',
    swatch: 'linear-gradient(135deg, #071426 0%, #14375a 55%, #5ad1f6 100%)',
    bgBase: '#050b16',
    surfaceTintRgb: '10, 22, 42',
    solidTintRgb: '8, 17, 32',
    accentHex: '#63d2f8',
    accentRgb: '99, 210, 248',
    accent2Hex: '#8bb8e8',
    accent2Rgb: '139, 184, 232',
    accent3Hex: '#a5d8ff',
    accent3Rgb: '165, 216, 255',
    textMutedHex: '#94a9c4',
    ringGradient: 'conic-gradient(from 0deg, #63d2f8, #3b82b8, #a5d8ff, #275b88, #63d2f8)',
    primaryGradient: 'linear-gradient(135deg, rgba(24, 92, 152, 0.92) 0%, rgba(36, 128, 198, 0.88) 100%)',
    ambientOrb1: 'rgba(56, 168, 228, 0.16)',
    ambientOrb2: 'rgba(28, 96, 168, 0.15)',
    ambientOrb3: 'rgba(120, 206, 248, 0.10)',
    chromeTint: 'rgba(195, 232, 252, 0.24)',
    prismRimGradient: 'linear-gradient(135deg, rgba(165,228,255,0.44) 0%, rgba(99,210,248,0.28) 28%, rgba(255,255,255,0.06) 56%, rgba(139,184,232,0.22) 82%, rgba(200,238,255,0.34) 100%)',
  },
  aurora: {
    id: 'aurora',
    label: 'Aurora Dreams',
    tagline: 'Blue · Purple · Ice Cyan',
    description: 'Liquid-glass prism edges with cobalt blue, ice cyan, violet, and soft orchid refraction.',
    swatch: 'linear-gradient(135deg, #2ee7ff 0%, #4b7dff 40%, #9b6dff 74%, #f472b6 100%)',
    bgBase: '#050812',
    surfaceTintRgb: '12, 19, 36',
    solidTintRgb: '9, 14, 28',
    accentHex: '#67e8f9',
    accentRgb: '103, 232, 249',
    accent2Hex: '#a78bfa',
    accent2Rgb: '167, 139, 250',
    accent3Hex: '#f472b6',
    accent3Rgb: '244, 114, 182',
    textMutedHex: '#9bb1cc',
    ringGradient: 'conic-gradient(from 0deg, #67e8f9, #4f8dff, #a78bfa, #f472b6, #93c5fd, #67e8f9)',
    primaryGradient: 'linear-gradient(130deg, #29b6f6 0%, #5872fa 46%, #9b6ef3 78%, #d969c7 100%)',
    ambientOrb1: 'rgba(56, 189, 248, 0.24)',
    ambientOrb2: 'rgba(155, 110, 243, 0.22)',
    ambientOrb3: 'rgba(244, 114, 182, 0.14)',
    chromeTint: 'rgba(215, 244, 255, 0.30)',
    prismRimGradient: 'linear-gradient(132deg, rgba(255,255,255,0.68) 0%, rgba(103,232,249,0.52) 18%, rgba(79,141,255,0.34) 38%, rgba(255,255,255,0.08) 56%, rgba(167,139,250,0.44) 78%, rgba(244,114,182,0.42) 100%)',
  },
  lavender: {
    id: 'lavender',
    label: 'Lavender Haze',
    tagline: 'Soft Lavender · Plum · Pearl',
    description: 'Velvet twilight plum softened with airy lavender haze, rose orchid, and pearl highlights.',
    swatch: 'linear-gradient(135deg, #1b132b 0%, #7d66b8 46%, #c9b6ff 78%, #f5b3e6 100%)',
    bgBase: '#0a0714',
    surfaceTintRgb: '24, 17, 40',
    solidTintRgb: '18, 13, 31',
    accentHex: '#c4b5fd',
    accentRgb: '196, 181, 253',
    accent2Hex: '#f0abfc',
    accent2Rgb: '240, 171, 252',
    accent3Hex: '#8ab4ff',
    accent3Rgb: '138, 180, 255',
    textMutedHex: '#b2a6c9',
    ringGradient: 'conic-gradient(from 0deg, #c4b5fd, #f0abfc, #8ab4ff, #fce7f3, #c4b5fd)',
    primaryGradient: 'linear-gradient(132deg, #7c67f5 0%, #a97cf2 54%, #e28ae2 100%)',
    ambientOrb1: 'rgba(167, 139, 250, 0.24)',
    ambientOrb2: 'rgba(240, 171, 252, 0.16)',
    ambientOrb3: 'rgba(125, 162, 255, 0.14)',
    chromeTint: 'rgba(242, 232, 255, 0.28)',
    prismRimGradient: 'linear-gradient(132deg, rgba(255,255,255,0.65) 0%, rgba(196,181,253,0.48) 22%, rgba(255,255,255,0.08) 52%, rgba(240,171,252,0.42) 78%, rgba(138,180,255,0.40) 100%)',
  },
  minimal: {
    id: 'minimal',
    label: 'Minimal Frost',
    tagline: 'Graphite · Silver · Mist',
    description: 'Ultra-clean graphite minimalism with crisp translucent silver and subtle optical sheen.',
    swatch: 'linear-gradient(135deg, #141820 0%, #374151 55%, #dbe4f0 100%)',
    bgBase: '#0b0d12',
    surfaceTintRgb: '22, 26, 33',
    solidTintRgb: '19, 22, 28',
    accentHex: '#d7e3f4',
    accentRgb: '215, 227, 244',
    accent2Hex: '#93b8f5',
    accent2Rgb: '147, 184, 245',
    accent3Hex: '#b8c4d4',
    accent3Rgb: '184, 196, 212',
    textMutedHex: '#9aa3b2',
    ringGradient: 'conic-gradient(from 0deg, #e5edf8, #93b8f5, #c7d2e2, #ffffff, #e5edf8)',
    primaryGradient: 'linear-gradient(135deg, #d7e2f2 0%, #b9cbed 100%)',
    ambientOrb1: 'rgba(196, 214, 240, 0.14)',
    ambientOrb2: 'rgba(148, 163, 184, 0.10)',
    ambientOrb3: 'rgba(147, 184, 245, 0.10)',
    chromeTint: 'rgba(235, 240, 248, 0.28)',
    prismRimGradient: 'linear-gradient(132deg, rgba(255,255,255,0.58) 0%, rgba(196,214,240,0.28) 26%, rgba(255,255,255,0.06) 54%, rgba(147,184,245,0.24) 80%, rgba(255,255,255,0.40) 100%)',
  },
};

export const THEME_ORDER: HubThemeId[] = ['midnight', 'aurora', 'lavender', 'minimal'];

export interface GlassIntensityConfig {
  id: GlassIntensity;
  label: string;
  description: string;
  blurPx: number;
  blurStrongPx: number;
  saturatePct: number;
  surfaceAlpha: number;
  navAlpha: number;
  strongAlpha: number;
  borderAlpha: number;
  highlightAlpha: number;
  refractionAlpha: number;
  shadowAlpha: number;
}

export const GLASS_INTENSITY_CONFIGS: Record<GlassIntensity, GlassIntensityConfig> = {
  subtle: {
    id: 'subtle',
    label: 'Subtle',
    description: 'Clean, near-solid surfaces with a quiet optical edge.',
    blurPx: 10,
    blurStrongPx: 16,
    saturatePct: 128,
    surfaceAlpha: 0.84,
    navAlpha: 0.88,
    strongAlpha: 0.94,
    borderAlpha: 0.11,
    highlightAlpha: 0.18,
    refractionAlpha: 0.34,
    shadowAlpha: 0.38,
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    description: 'Calm translucent ice-glass depth with crisp thin cyan borders.',
    blurPx: 18,
    blurStrongPx: 26,
    saturatePct: 148,
    surfaceAlpha: 0.56,
    navAlpha: 0.62,
    strongAlpha: 0.84,
    borderAlpha: 0.14,
    highlightAlpha: 0.22,
    refractionAlpha: 0.52,
    shadowAlpha: 0.42,
  },
  crystal: {
    id: 'crystal',
    label: 'Crystal',
    description: 'Airy optical translucency with brighter ice-glass rim reflections.',
    blurPx: 26,
    blurStrongPx: 34,
    saturatePct: 168,
    surfaceAlpha: 0.38,
    navAlpha: 0.46,
    strongAlpha: 0.68,
    borderAlpha: 0.20,
    highlightAlpha: 0.34,
    refractionAlpha: 0.78,
    shadowAlpha: 0.48,
  },
};

export const GLASS_INTENSITY_ORDER: GlassIntensity[] = ['subtle', 'balanced', 'crystal'];

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: 'midnight',
  glassIntensity: 'balanced',
  ambientLighting: true,
  motionEffects: true,
};

function isValidTheme(value: unknown): value is HubThemeId {
  return value === 'midnight' || value === 'aurora' || value === 'lavender' || value === 'minimal';
}

function isValidIntensity(value: unknown): value is GlassIntensity {
  return value === 'subtle' || value === 'balanced' || value === 'crystal';
}

function loadAppearance(): AppearanceSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
    return {
      theme: isValidTheme(parsed.theme) ? parsed.theme : DEFAULT_APPEARANCE.theme,
      glassIntensity: isValidIntensity(parsed.glassIntensity)
        ? parsed.glassIntensity
        : DEFAULT_APPEARANCE.glassIntensity,
      ambientLighting:
        typeof parsed.ambientLighting === 'boolean'
          ? parsed.ambientLighting
          : DEFAULT_APPEARANCE.ambientLighting,
      motionEffects:
        typeof parsed.motionEffects === 'boolean'
          ? parsed.motionEffects
          : DEFAULT_APPEARANCE.motionEffects,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function applyAppearanceToRoot(prefs: AppearanceSettings): void {
  const root = document.documentElement;
  const theme = THEME_CONFIGS[prefs.theme];
  const glass = GLASS_INTENSITY_CONFIGS[prefs.glassIntensity];

  root.dataset.hubTheme = prefs.theme;
  root.dataset.glassIntensity = prefs.glassIntensity;
  root.dataset.ambient = prefs.ambientLighting ? 'on' : 'off';
  root.dataset.motion = prefs.motionEffects ? 'on' : 'off';

  root.style.setProperty('--hub-bg-base', theme.bgBase);
  root.style.setProperty('--hub-surface-rgb', theme.surfaceTintRgb);
  root.style.setProperty('--hub-solid-rgb', theme.solidTintRgb);
  root.style.setProperty('--hub-accent', theme.accentHex);
  root.style.setProperty('--hub-accent-rgb', theme.accentRgb);
  root.style.setProperty('--hub-accent-2', theme.accent2Hex);
  root.style.setProperty('--hub-accent-2-rgb', theme.accent2Rgb);
  root.style.setProperty('--hub-accent-3', theme.accent3Hex);
  root.style.setProperty('--hub-accent-3-rgb', theme.accent3Rgb);
  root.style.setProperty('--hub-muted', theme.textMutedHex);
  root.style.setProperty('--hub-ring-grad', theme.ringGradient);
  root.style.setProperty('--hub-primary-grad', theme.primaryGradient);
  root.style.setProperty('--hub-orb-1', theme.ambientOrb1);
  root.style.setProperty('--hub-orb-2', theme.ambientOrb2);
  root.style.setProperty('--hub-orb-3', theme.ambientOrb3);
  root.style.setProperty('--hub-chrome', theme.chromeTint);
  root.style.setProperty('--hub-prism-rim', theme.prismRimGradient);
  root.style.setProperty('--hub-primary-ink', prefs.theme === 'minimal' ? '#0d1118' : '#ffffff');

  root.style.setProperty('--hub-blur', `${glass.blurPx}px`);
  root.style.setProperty('--hub-blur-strong', `${glass.blurStrongPx}px`);
  root.style.setProperty('--hub-saturate', `${glass.saturatePct}%`);
  root.style.setProperty('--hub-surface-alpha', `${glass.surfaceAlpha}`);
  root.style.setProperty('--hub-nav-alpha', `${glass.navAlpha}`);
  root.style.setProperty('--hub-strong-alpha', `${glass.strongAlpha}`);
  root.style.setProperty('--hub-border-alpha', `${glass.borderAlpha}`);
  root.style.setProperty('--hub-highlight-alpha', `${glass.highlightAlpha}`);
  root.style.setProperty('--hub-refraction-alpha', `${glass.refractionAlpha}`);
  root.style.setProperty('--hub-shadow-alpha', `${glass.shadowAlpha}`);
}

export function useAppearance() {
  const [appearance, setAppearance] = useState<AppearanceSettings>(() =>
    typeof window === 'undefined' ? DEFAULT_APPEARANCE : loadAppearance(),
  );

  useEffect(() => {
    applyAppearanceToRoot(appearance);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
    } catch {
      // Ignore storage quota errors
    }
  }, [appearance]);

  const setTheme = (theme: HubThemeId) => {
    setAppearance((prev) => ({ ...prev, theme }));
  };

  const setGlassIntensity = (glassIntensity: GlassIntensity) => {
    setAppearance((prev) => ({ ...prev, glassIntensity }));
  };

  const updateAppearance = (patch: Partial<AppearanceSettings>) => {
    setAppearance((prev) => ({ ...prev, ...patch }));
  };

  const resetAppearance = () => {
    setAppearance(DEFAULT_APPEARANCE);
  };

  return {
    appearance,
    setTheme,
    setGlassIntensity,
    updateAppearance,
    resetAppearance,
  };
}
