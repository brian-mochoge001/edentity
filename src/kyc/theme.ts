import { Platform, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  ink: '#0B1220',
  inkSoft: '#1E293B',
  slate: '#475569',
  muted: '#64748B',
  faint: '#94A3B8',
  line: '#E6EAF2',
  lineStrong: '#CBD5E1',
  bg: '#F4F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#F8FAFC',
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primarySoft: '#DBEAFE',
  accent: '#0891B2',
  accentSoft: '#CFFAFE',
  success: '#059669',
  successSoft: '#D1FAE5',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  white: '#FFFFFF',
  black: '#000000',
  scrim: 'rgba(3, 7, 18, 0.62)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  '2xl': 28,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: colors.ink,
  },
  h1: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: colors.ink,
  },
  h2: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: colors.ink,
  },
  h3: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: colors.ink,
  },
  body: { fontSize: 15, lineHeight: 22, color: colors.slate },
  small: { fontSize: 13, lineHeight: 19, color: colors.muted },
  tiny: { fontSize: 11, lineHeight: 15, color: colors.faint },
  label: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.faint,
  },
  mono: {
    fontSize: 12,
    lineHeight: 18,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    color: colors.slate,
  },
} satisfies Record<string, TextStyle>;

export const shadows = {
  card: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },
  floating: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 28,
    elevation: 8,
  },
} satisfies Record<string, ViewStyle>;

export const hairline = StyleSheet.hairlineWidth;
