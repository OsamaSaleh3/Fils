export const colors = {
  bg: '#F6F5F2',
  surface: '#FFFFFF',

  ink: '#17191C',
  inkSoft: '#4A4E54',
  muted: '#6B7077',
  faint: '#7A7F86',
  disabled: '#A3A7AD',

  brand: '#1E5E4A',
  brandInk: '#17493A',
  brandSoft: '#E3EEE9',
  brandTint: '#D3E0DA',

  warn: '#C26A12',
  warnInk: '#9A4A0A',
  warnDeep: '#6E3405',
  warnSoft: '#FBEEE0',

  danger: '#B42318',
  dangerInk: '#A3261B',
  dangerSoft: '#FBECEA',

  info: '#1D4E89',
  infoSoft: '#E4ECF7',

  track: '#E6E4DE',
  chip: '#F1F0EC',
  segment: '#EAE8E3',
  divider: '#F0EEEA',
  hairline: '#E8E6E1',
  navBorder: '#ECEAE5',
  handle: '#DAD7D0',
  switchOff: '#C9CCD0',
  scrim: 'rgba(23,25,28,0.4)',
} as const;

export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 16,
  xl: 20,
  sheet: 24,
  pill: 999,
} as const;

export type FontWeight = '400' | '500' | '600' | '700';

export const fontFamily: Record<FontWeight, string> = {
  '400': 'IBMPlexSansArabic_400Regular',
  '500': 'IBMPlexSansArabic_500Medium',
  '600': 'IBMPlexSansArabic_600SemiBold',
  '700': 'IBMPlexSansArabic_700Bold',
};

export const monoFamily = 'IBMPlexMono_400Regular';

export const layout = {
  screenPadding: space.xl,
  tabBarHeight: 64,
  headerHeight: 48,
  minTouch: 44,
} as const;
