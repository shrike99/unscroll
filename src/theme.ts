import { useColorScheme } from 'react-native';

/**
 * Unscroll's look: calm greys, one lilac accent, Geist type.
 * Every screen takes its colours from here, so light and dark mode match.
 */
export type Theme = {
  dark: boolean;
  bg: string; // screen background
  surface: string; // cards, sheets
  surface2: string; // secondary buttons, chips
  track: string; // segmented control track
  ink: string; // main text
  sub: string; // secondary text
  faint: string; // hints, untyped text
  line: string; // dividers inside cards
  border: string; // outlines
  accent: string; // lilac
  accentTint: string; // lilac background wash
  accentInk: string; // text on the lilac wash
  primary: string; // main button
  onPrimary: string;
  onAccent: string;
  toggleOff: string;
  scrim: string; // dimmed backdrop behind sheets
};

const light: Theme = {
  dark: false,
  bg: '#F5F5F7',
  surface: '#FFFFFF',
  surface2: '#EDEDF0',
  track: '#E8E8EC',
  ink: '#111114',
  sub: '#5E5E68',
  faint: '#8A8A94',
  line: '#F0F0F2',
  border: '#E4E4E9',
  accent: '#6A5AE0',
  accentTint: '#EEEBFD',
  accentInk: '#4B3DC4',
  primary: '#111114',
  onPrimary: '#FFFFFF',
  onAccent: '#FFFFFF',
  toggleOff: '#DCDCE1',
  scrim: 'rgba(17,17,20,0.35)',
};

const dark: Theme = {
  dark: true,
  bg: '#0C0C0E',
  surface: '#16161A',
  surface2: '#1E1E24',
  track: '#1E1E24',
  ink: '#F4F4F6',
  sub: '#A3A3AD',
  faint: '#8A8A94',
  line: '#222228',
  border: '#2E2E36',
  accent: '#9D92FF',
  accentTint: '#221F3D',
  accentInk: '#C2BBFF',
  primary: '#F4F4F6',
  onPrimary: '#0C0C0E',
  onAccent: '#0C0C0E',
  toggleOff: '#3A3A44',
  scrim: 'rgba(0,0,0,0.55)',
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Background behind Instagram's own page, so the edges match it. */
export function useInstagramBackground(): string {
  return useColorScheme() === 'dark' ? '#000000' : '#FFFFFF';
}

/** Geist, loaded in App.tsx. On iOS each weight is its own font family. */
export const FONT = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  bold: 'Geist_700Bold',
} as const;

export const RADIUS = { card: 20, sheet: 28, button: 16, tile: 20, chip: 12, icon: 10 } as const;
