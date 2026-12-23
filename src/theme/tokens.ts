export type ThemePalette = {
  // Canvas & Surfaces
  canvasWarm: string;
  canvasSky: string;
  surface: string;
  surfaceLip: string;
  surfaceMuted: string;

  // Primary Action (Dopamine)
  primary: string;
  primaryLip: string;
  primarySoft: string;
  primaryText: string;
  primaryTextOnLight: string; // WCAG AA >= 4.5:1 on white/warm cream

  // Mastery / Success
  success: string;
  successLip: string;
  successSoft: string;
  successText: string;
  successSoftText: string;
  successTextOnLight: string; // WCAG AA >= 4.5:1 on white

  // Play & Combo Energy
  play: string;
  playLip: string;
  playSoft: string;
  playText: string;
  playSoftText: string;
  playTextOnLight: string; // WCAG AA >= 4.5:1 on white

  // Audio / Voiceover / Logic (sky darkened for >= 4.95:1 white text; skyAccent preserves brand #2D9CDB)
  sky: string;
  skyAccent: string;
  skyLip: string;
  skySoft: string;
  skyText: string;
  skySoftText: string;
  skyTextOnLight: string; // WCAG AA >= 4.5:1 on white/skySoft

  // Spaced Repetition & Magic (magic darkened for >= 5.5:1 white text; magicAccent preserves brand #9B51E0)
  magic: string;
  magicAccent: string;
  magicLip: string;
  magicSoft: string;
  magicText: string;
  magicSoftText: string;

  // Bedtime / Sleepy Jiggy
  bedtimeStart: string;
  bedtimeEnd: string;
  bedtimeSurface: string;
  bedtimeText: string;

  // Text & Neutrals (never pure black)
  text: string;
  textMuted: string;
  borderSubtle: string;
  disabledSurface: string;
  disabledLip: string;
  disabledText: string;
  onAccent: string;
  guideStroke: string;
  scrim: string;
  bannerWarmText: string;
  bannerHighlight: string;
  specularTop: string;
  overlayBorderLight: string;
  overlaySurfaceLight: string;
  overlaySurfaceDim: string;

  // Mascot accent fallbacks
  foxFur: string;
  foxFurDark: string;
  foxBelly: string;
  foxNose: string;
  foxBlush: string;
};

/**
 * V1 3D Claymorphic Toy-Box palette locked to Stitch DESIGN.md with WCAG AA
 * verified foreground/background pairs (>= 4.5:1 normal text, >= 3:1 large).
 */
export const palette: ThemePalette = {
  canvasWarm: '#FFF9F0',
  canvasSky: '#F0F8FF',
  surface: '#FFFFFF',
  surfaceLip: '#CBD5E1',
  surfaceMuted: '#E2E8F0',

  primary: '#FFD000',
  primaryLip: '#E09F00',
  primarySoft: '#FFF3BF',
  primaryText: '#1E293B',
  primaryTextOnLight: '#854D0E', // ~6.8:1 on white

  success: '#2ECC71',
  successLip: '#219653',
  successSoft: '#DCFCE7',
  successText: '#1E293B',
  successSoftText: '#14532D',
  successTextOnLight: '#166534', // ~7.1:1 on white

  play: '#FF6B4A',
  playLip: '#D94A2B',
  playSoft: '#FFE4DE',
  playText: '#1E293B',
  playSoftText: '#7C2D12',
  playTextOnLight: '#9A3412', // ~6.7:1 on white

  sky: '#1B76AD', // darkened for >= 4.9:1 with white text on buttons
  skyAccent: '#2D9CDB', // exact Stitch decorative accent (non-small-text)
  skyLip: '#135782',
  skySoft: '#E0F2FE',
  skyText: '#FFFFFF',
  skySoftText: '#0C4A6E',
  skyTextOnLight: '#075985', // ~6.6:1 on #E0F2FE

  magic: '#8B42D1', // >= 5.5:1 with white text
  magicAccent: '#9B51E0', // exact Stitch decorative accent
  magicLip: '#6A2DA6',
  magicSoft: '#F3E8FF',
  magicText: '#FFFFFF',
  magicSoftText: '#4C1D95',

  bedtimeStart: '#1E293B',
  bedtimeEnd: '#312E81',
  bedtimeSurface: '#252A54',
  bedtimeText: '#F8FAFC',

  text: '#1E293B',
  textMuted: '#475569',
  borderSubtle: '#CBD5E1',
  disabledSurface: '#E2E8F0',
  disabledLip: '#CBD5E1',
  disabledText: '#475569', // >= 5.7:1 on #E2E8F0
  onAccent: '#FFFFFF',
  guideStroke: '#94A3B8',
  scrim: 'rgba(30, 41, 59, 0.55)',
  bannerWarmText: '#FEF3C7',
  bannerHighlight: '#FEF08A',
  specularTop: 'rgba(255,255,255,0.65)',
  overlayBorderLight: 'rgba(255,255,255,0.45)',
  overlaySurfaceLight: 'rgba(255,255,255,0.2)',
  overlaySurfaceDim: 'rgba(30,41,59,0.28)',

  foxFur: '#FF8552',
  foxFurDark: '#D95D39',
  foxBelly: '#FFF3E2',
  foxNose: '#1E293B',
  foxBlush: '#FFB5A7',
};

/**
 * Muted, low-arousal sensory-safe palette activated by Calm Focus Mode.
 * Every text/background pair verified >= 4.5:1 WCAG AA.
 */
export const calmPalette: ThemePalette = {
  canvasWarm: '#F5F2EC',
  canvasSky: '#EEF3F7',
  surface: '#FCFBF8',
  surfaceLip: '#D7D2C8',
  surfaceMuted: '#E5E7EB',

  primary: '#E6C96E',
  primaryLip: '#C2A64F',
  primarySoft: '#F6EECF',
  primaryText: '#1E293B',
  primaryTextOnLight: '#714E0A',

  success: '#7AB893',
  successLip: '#5B9673',
  successSoft: '#E1EFE6',
  successText: '#1E293B',
  successSoftText: '#234A34',
  successTextOnLight: '#234A34',

  play: '#D99482',
  playLip: '#B57363',
  playSoft: '#F2E3DF',
  playText: '#1E293B',
  playSoftText: '#5F352A',
  playTextOnLight: '#5F352A',

  sky: '#7EA9C4',
  skyAccent: '#7EA9C4',
  skyLip: '#5D87A3',
  skySoft: '#E2EDF4',
  skyText: '#1E293B',
  skySoftText: '#224156',
  skyTextOnLight: '#224156',

  magic: '#6B5282', // muted plum with >= 6.4:1 contrast vs white text
  magicAccent: '#6B5282',
  magicLip: '#503B63',
  magicSoft: '#ECE6F2',
  magicText: '#FFFFFF',
  magicSoftText: '#3A2B4B',

  bedtimeStart: '#1E293B',
  bedtimeEnd: '#283052',
  bedtimeSurface: '#2D374E',
  bedtimeText: '#F1F5F9',

  text: '#1E293B',
  textMuted: '#4E5C6B',
  borderSubtle: '#DDD8CE',
  disabledSurface: '#DFE5EA',
  disabledLip: '#C5CFD8',
  disabledText: '#4E5C6B',
  onAccent: '#FFFFFF',
  guideStroke: '#94A3B8',
  scrim: 'rgba(30, 41, 59, 0.5)',
  bannerWarmText: '#F6EECF',
  bannerHighlight: '#F6EECF',
  specularTop: 'rgba(255,255,255,0.45)',
  overlayBorderLight: 'rgba(255,255,255,0.4)',
  overlaySurfaceLight: 'rgba(255,255,255,0.18)',
  overlaySurfaceDim: 'rgba(30,41,59,0.24)',

  foxFur: '#D48A6A',
  foxFurDark: '#B36C4E',
  foxBelly: '#F4EDE2',
  foxNose: '#1E293B',
  foxBlush: '#E0BEB8',
};

export function getThemePalette(calmFocusMode: boolean): ThemePalette {
  return calmFocusMode ? calmPalette : palette;
}

export const fonts = {
  headline: 'Fredoka_700Bold',
  headlineSemi: 'Fredoka_600SemiBold',
  body: 'Nunito_600SemiBold',
  bodyBold: 'Nunito_700Bold',
  mono: 'DMMono_500Medium',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 20,
  xl: 24,
  section: 32,
  touchMin: 56,
} as const;

export const radius = {
  sm: 12,
  DEFAULT: 16,
  md: 20,
  lg: 24,
  xl: 32,
  full: 9999,
  pill: 9999,
  modal: 32,
} as const;

export const touchTarget = {
  min: 56,
  comfortable: 64,
  jumbo: 76,
} as const;

export const clay = {
  lipDepth: 6,
  lipDepthSm: 4,
  lipDepthLarge: 6,
  lipDepthTrail: 8,
  cardShadow: '0 6px 0 rgba(203, 213, 225, 0.7)',
  buttonShadow: '0 6px 14px rgba(30, 41, 59, 0.12)',
  modalShadow: '0 18px 40px rgba(30, 41, 59, 0.24)',
} as const;

export const pdfPalette = {
  paperBorder: '#E5DCCD',
  paperCardSky: '#D8E8F5',
  paperNoteText: '#334155',
} as const;

export const typography = {
  displayLg: {
    fontFamily: fonts.headline,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -0.5,
  },
  display: {
    fontFamily: fonts.headline,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.25,
  },
  hero: {
    fontFamily: fonts.headline,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.25,
  },
  title: {
    fontFamily: fonts.headline,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.2,
  },
  heading: {
    fontFamily: fonts.headlineSemi,
    fontSize: 20,
    lineHeight: 26,
  },
  button: {
    fontFamily: fonts.headline,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: 0.2,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyLg: {
    fontFamily: fonts.body,
    fontSize: 18,
    lineHeight: 26,
  },
  bodyBold: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    lineHeight: 22,
  },
  caption: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.3,
  },
  labelMd: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.2,
  },
  mono: {
    fontFamily: fonts.mono,
    fontSize: 24,
    lineHeight: 28,
  },
} as const;

export function getDyslexiaTextStyle(enabled: boolean, baseLineHeight?: number) {
  return enabled
    ? {
        letterSpacing: 1.4,
        lineHeight: baseLineHeight ? Math.round(baseLineHeight * 1.28) : 28,
      }
    : undefined;
}

export const motion = {
  pressDurationMs: 100,
  fastMs: 150,
  baseMs: 240,
  slowMs: 320,
  toyBounce: {
    duration: 300,
    dampingRatio: 0.72,
  },
  claySpring: {
    duration: 240,
    dampingRatio: 0.78,
  },
  calmSpring: {
    duration: 180,
    dampingRatio: 1,
  },
} as const;
