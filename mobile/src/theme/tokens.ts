import type { TextStyle } from 'react-native';

export const colors = {
  canvas: '#FAF6F0',
  mascotStage: '#F9F5EA',
  surfacePaper: '#FFFFFF',
  surfaceSand: '#F3ECE1',
  borderLinen: '#E8DFD3',
  textEspresso: '#2E2620',
  textCocoa: '#6B5E54',
  sageCta: '#4B6E56',
  sageCtaPressed: '#3D5B47',
  // Decorative only (timer ring, active borders); fails 4.5:1 behind small white text.
  sageAccent: '#6B8E76',
  // Always pair with textEspresso (#2E2620) to maintain 4.54:1 WCAG AA contrast.
  terracotta: '#C97B4B',
  errorClay: '#A63D2F',
  textOnSage: '#FFFFFF',
  textOnTerracotta: '#2E2620',
} as const;

export const fontFamilies = {
  displayMedium: 'Fraunces_500Medium',
  displaySemiBold: 'Fraunces_600SemiBold',
  bodyRegular: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemiBold: 'PlusJakartaSans_600SemiBold',
} as const;

// Static Google Font files encode weight in the family name; omit fontWeight so iOS does not fall back.
export const typography = {
  display: {
    fontFamily: fontFamilies.displaySemiBold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.4,
    color: colors.textEspresso,
  },
  screenTitle: {
    fontFamily: fontFamilies.displaySemiBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.25,
    color: colors.textEspresso,
  },
  sectionTitle: {
    fontFamily: fontFamilies.displaySemiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2,
    color: colors.textEspresso,
  },
  timerDigits: {
    fontFamily: fontFamilies.displayMedium,
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
    color: colors.textEspresso,
  },
  cardTitle: {
    fontFamily: fontFamilies.bodySemiBold,
    fontSize: 18,
    lineHeight: 24,
    color: colors.textEspresso,
  },
  body: {
    fontFamily: fontFamilies.bodyRegular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textEspresso,
  },
  button: {
    fontFamily: fontFamilies.bodySemiBold,
    fontSize: 16,
    lineHeight: 20,
    color: colors.textOnSage,
  },
  caption: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textCocoa,
  },
} as const satisfies Record<string, TextStyle>;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  gutter: 20,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  input: 20,
  card: 24,
  composer: 28,
  sheet: 32,
  pill: 999,
} as const;

export const layout = {
  screenGutter: 20,
  tabletGutter: 32,
  tabletBreakpoint: 600,
  largeTabletBreakpoint: 840,
  maxContentWidth: 540,
  wideContentWidth: 600,
  minTouchTarget: 48,
  minControlGap: 12,
  thumbZoneBottomInset: 16,
  hitSlop: 8,
} as const;

export const shadows = {
  none: 'none',
  elevated: '0 10px 24px rgba(46, 38, 32, 0.08)',
} as const;

export const motion = {
  fastMs: 150,
  baseMs: 260,
  slowMs: 400,
  breathMs: 4000,
  spring: {
    damping: 20,
    stiffness: 220,
    mass: 1,
  },
} as const;

export const tokens = {
  colors,
  fontFamilies,
  typography,
  spacing,
  radii,
  layout,
  shadows,
  motion,
} as const;

export type ColorToken = keyof typeof colors;
export type TypographyRole = keyof typeof typography;
