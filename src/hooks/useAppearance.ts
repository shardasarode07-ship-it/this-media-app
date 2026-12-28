import { useEffect, useState } from 'react';
import type { AppearanceSettings, GlassIntensity, HubThemeId } from '../types/hub';

const STORAGE_KEY = 'hub_appearance_v5';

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
    label: 'Futuristic Hybrid',
    tagline: 'Midnight Navy · Electric Cyan · Violet',
    description: 'Deep Midnight Navy canvas with crisp Deep Graphite cards, selective liquid-glass chrome, Electric Cyan actions, Subtle Violet hubs, and restrained Acid-Lime signals.',
    swatch: 'linear-gradient(135deg, #060913 0%, #0E1422 44%, #8B5CF6 76%, #00F0FF 100%)',
    bgBase: '#060913',
    surfaceTintRgb: '21, 29, 48',
    solidTintRgb: '14, 20, 34',
    accentHex: '#00f0ff',
    accentRgb: '0, 240, 255',
    accent2Hex: '#8b5cf6',
    accent2Rgb: '139, 92, 246',
    accent3Hex: '#c8ff00',
    accent3Rgb: '200, 255, 0',
    textMutedHex: '#8e9bb0',
    ringGradient: 'conic-gradient(from 0deg, #00f0ff, #8b5cf6, #00f0ff)',
    primaryGradient: 'linear-gradient(135deg, #00f0ff 0%, #00c8e8 100%)',
    ambientOrb1: 'rgba(139, 92, 246, 0.14)',
    ambientOrb2: 'rgba(0, 240, 255, 0.08)',
    ambientOrb3: 'rgba(200, 255, 0, 0.025)',
    chromeTint: 'rgba(0, 240, 255, 0.22)',
    prismRimGradient: 'linear-gradient(180deg, rgba(0,240,255,0.22) 0%, rgba(255,255,255,0.08) 42%, rgba(255,255,255,0.04) 100%)',
  },
  lavender: {
    id: 'lavender',
    label: 'Violet Drift',
    tagline: 'Deep Indigo · Soft Violet · Cyan',
    description: 'Smoky indigo glass infused with soft violet light, crisp cyan edge highlights, and silver typography.',
    swatch: 'linear-gradient(135deg, #0D0B18 0%, #5B438E 52%, #B59CFF 100%)',
    bgBase: '#0b0915',
    surfaceTintRgb: '24, 20, 38',
    solidTintRgb: '15, 13, 25',
    accentHex: '#b59cff',
    accentRgb: '181, 156, 255',
    accent2Hex: '#29e3ff',
    accent2Rgb: '41, 227, 255',
    accent3Hex: '#c8ff2e',
    accent3Rgb: '200, 255, 46',
    textMutedHex: '#9d98b2',
    ringGradient: 'conic-gradient(from 0deg, #b59cff, #29e3ff, #e6e3f5, #c8ff2e, #b59cff)',
    primaryGradient: 'linear-gradient(135deg, #c9b5ff 0%, #9b7ef5 100%)',
    ambientOrb1: 'rgba(138, 102, 202, 0.26)',
    ambientOrb2: 'rgba(41, 178, 210, 0.14)',
    ambientOrb3: 'rgba(200, 255, 46, 0.04)',
    chromeTint: 'rgba(226, 220, 245, 0.24)',
    prismRimGradient: 'linear-gradient(135deg, rgba(181,156,255,0.44) 0%, rgba(41,227,255,0.28) 38%, rgba(255,255,255,0.05) 62%, rgba(200,255,46,0.18) 100%)',
  },
  aurora: {
    id: 'aurora',
    label: 'Acid Noir',
    tagline: 'Charcoal · Acid Lime · Violet Haze',
    description: 'Deep matte charcoal with muted violet atmosphere, brushed silver edges, and punchy acid-lime primary controls.',
    swatch: 'linear-gradient(135deg, #09090D 0%, #3A2E44 58%, #C8FF2E 100%)',
    bgBase: '#09090d',
    surfaceTintRgb: '21, 19, 26',
    solidTintRgb: '14, 13, 18',
    accentHex: '#c8ff2e',
    accentRgb: '200, 255, 46',
    accent2Hex: '#a78bfa',
    accent2Rgb: '167, 139, 250',
    accent3Hex: '#29e3ff',
    accent3Rgb: '41, 227, 255',
    textMutedHex: '#9a96a3',
    ringGradient: 'conic-gradient(from 0deg, #c8ff2e, #29e3ff, #a78bfa, #30283d, #c8ff2e)',
    primaryGradient: 'linear-gradient(135deg, #d4ff52 0%, #b5f218 100%)',
    ambientOrb1: 'rgba(134, 98, 168, 0.20)',
    ambientOrb2: 'rgba(41, 165, 195, 0.10)',
    ambientOrb3: 'rgba(200, 255, 46, 0.05)',
    chromeTint: 'rgba(218, 222, 232, 0.22)',
    prismRimGradient: 'linear-gradient(138deg, rgba(200,255,46,0.34) 0%, rgba(167,139,250,0.24) 34%, rgba(255,255,255,0.04) 60%, rgba(41,227,255,0.22) 100%)',
  },
  minimal: {
    id: 'minimal',
    label: 'Raw Graphite',
    tagline: 'Obsidian · Silver · Quiet Cyan',
    description: 'Editorial monochrome graphite with brushed silver hairlines and restrained ice-cyan interactive accents.',
    swatch: 'linear-gradient(135deg, #08090C 0%, #262A34 56%, #DCE2EC 100%)',
    bgBase: '#07080b',
    surfaceTintRgb: '18, 20, 25',
    solidTintRgb: '12, 13, 17',
    accentHex: '#dce2ec',
    accentRgb: '220, 226, 236',
    accent2Hex: '#8d96aa',
    accent2Rgb: '141, 150, 170',
    accent3Hex: '#29e3ff',
    accent3Rgb: '41, 227, 255',
    textMutedHex: '#8f96a6',
    ringGradient: 'conic-gradient(from 0deg, #dce2ec, #29e3ff, #6b7280, #ffffff, #dce2ec)',
    primaryGradient: 'linear-gradient(135deg, #f0f3f8 0%, #cbd3e0 100%)',
    ambientOrb1: 'rgba(148, 163, 184, 0.08)',
    ambientOrb2: 'rgba(41, 227, 255, 0.05)',
    ambientOrb3: 'rgba(167, 139, 250, 0.04)',
    chromeTint: 'rgba(235, 238, 245, 0.28)',
    prismRimGradient: 'linear-gradient(135deg, rgba(240,244,250,0.44) 0%, rgba(160,170,188,0.20) 36%, rgba(255,255,255,0.04) 60%, rgba(41,227,255,0.18) 100%)',
  },
};

export const THEME_ORDER: HubThemeId[] = ['midnight', 'lavender', 'aurora', 'minimal'];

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
    description: 'Selective liquid glass on floating chrome with crisp Midnight Navy surfaces.',
    blurPx: 18,
    blurStrongPx: 22,
    saturatePct: 160,
    surfaceAlpha: 0.96,
    navAlpha: 0.72,
    strongAlpha: 0.90,
    borderAlpha: 0.08,
    highlightAlpha: 0.22,
    refractionAlpha: 0.45,
    shadowAlpha: 0.56,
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
  textScale: 'standard',
  highContrast: false,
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
      textScale:
        parsed.textScale === 'compact' || parsed.textScale === 'standard' || parsed.textScale === 'large'
          ? parsed.textScale
          : 'standard',
      highContrast:
        typeof parsed.highContrast === 'boolean' ? parsed.highContrast : false,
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
  root.dataset.contrast = prefs.highContrast ? 'high' : 'normal';
  const scalePct = prefs.textScale === 'compact' ? '92%' : prefs.textScale === 'large' ? '108%' : '100%';
  root.style.fontSize = scalePct;

  root.style.setProperty('--hub-bg-base', theme.bgBase);
  root.style.setProperty('--hub-surface-rgb', theme.surfaceTintRgb);
  root.style.setProperty('--hub-solid-rgb', theme.solidTintRgb);
  root.style.setProperty('--hub-accent', theme.accentHex);
  root.style.setProperty('--hub-accent-rgb', theme.accentRgb);
  root.style.setProperty('--hub-accent-2', theme.accent2Hex);
  root.style.setProperty('--hub-accent-2-rgb', theme.accent2Rgb);
  root.style.setProperty('--hub-accent-3', theme.accent3Hex);
  root.style.setProperty('--hub-accent-3-rgb', theme.accent3Rgb);
  root.style.setProperty('--hub-muted', prefs.highContrast ? '#cfd7e6' : theme.textMutedHex);
  root.style.setProperty('--hub-ring-grad', theme.ringGradient);
  root.style.setProperty('--hub-primary-grad', theme.primaryGradient);
  root.style.setProperty('--hub-orb-1', theme.ambientOrb1);
  root.style.setProperty('--hub-orb-2', theme.ambientOrb2);
  root.style.setProperty('--hub-orb-3', theme.ambientOrb3);
  root.style.setProperty('--hub-chrome', theme.chromeTint);
  root.style.setProperty('--hub-prism-rim', theme.prismRimGradient);
  root.style.setProperty('--hub-primary-ink', '#060913');
  root.style.setProperty('--hub-ink', '#f3f6fc');

  root.style.setProperty('--hub-blur', `${glass.blurPx}px`);
  root.style.setProperty('--hub-blur-strong', `${glass.blurStrongPx}px`);
  root.style.setProperty('--hub-saturate', `${glass.saturatePct}%`);
  root.style.setProperty('--hub-surface-alpha', `${prefs.highContrast ? Math.min(0.96, glass.surfaceAlpha + 0.22) : glass.surfaceAlpha}`);
  root.style.setProperty('--hub-nav-alpha', `${glass.navAlpha}`);
  root.style.setProperty('--hub-strong-alpha', `${glass.strongAlpha}`);
  root.style.setProperty('--hub-border-alpha', `${prefs.highContrast ? Math.min(0.36, glass.borderAlpha + 0.14) : glass.borderAlpha}`);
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
