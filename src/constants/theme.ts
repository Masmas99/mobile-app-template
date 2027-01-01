/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const BrandColors = {
  primary: '#2E74FA',
  primaryStrong: '#2563EB',
  primaryDome: '#3F87F6',
  primaryMid: '#4E91FC',
  primarySoft: '#81B6FA',
  primaryLight: '#CBE0FB',
  primaryTint: '#F2F7FD',
  toggleThumbActive: '#357AF6',
  white: '#FFFFFF',
  surfaceGlass: 'rgba(255, 255, 255, 0.16)',
  surfaceGlassFocused: 'rgba(255, 255, 255, 0.24)',
  surfaceToggleOff: 'rgba(255, 255, 255, 0.35)',
  borderGlass: 'rgba(255, 255, 255, 0.85)',
  textOnPrimary: '#FFFFFF',
  textOnPrimaryMuted: 'rgba(255, 255, 255, 0.92)',
  placeholderOnPrimary: 'rgba(255, 255, 255, 0.85)',
  errorSurface: 'rgba(239, 68, 68, 0.2)',
  errorBorder: 'rgba(254, 202, 202, 0.9)',
  errorBorderSoft: '#FECACA',
  errorTextLight: '#FEE2E2',
  error: '#EF4444',
  errorBg: '#FEF2F2',
  success: '#16A34A',
  successBg: '#DCFCE7',
  warning: '#D97706',
  warningBg: '#FEF3C7',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  borderSoft: '#E2ECFF',
  shadowPrimary: '#1E40AF',
} as const;

export const Gradients = {
  brandVertical: [
    BrandColors.primaryDome,
    BrandColors.primaryMid,
    BrandColors.primarySoft,
    BrandColors.primaryLight,
    BrandColors.primaryTint,
  ] as const,
  brandVerticalLocations: [0, 0.18, 0.48, 0.82, 1] as const,
  brandHeader: ['#1D5FE0', '#2E74FA', '#4B90FC', '#6CA8FF'] as const,
  brandHeaderLocations: [0, 0.35, 0.72, 1] as const,
  brandButton: [BrandColors.primaryMid, BrandColors.primary] as const,
} as const;

export const Radius = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 27,
  full: 999,
} as const;

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
    tint: BrandColors.primary,
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
    tint: BrandColors.primarySoft,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
