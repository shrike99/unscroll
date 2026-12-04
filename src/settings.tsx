import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type SessionLimit = 0 | 15 | 30 | 60;
export type ScrollLimit = 0 | 20 | 50 | 100;
export type LimitPer = 'session' | 'day';

export type Settings = {
  onboarded: boolean;

  // Blocking (Block Reels itself is always on and has no setting)
  allowProfileReels: boolean;
  blockExplore: boolean;
  blockPostSearch: boolean;
  hideSuggested: boolean;
  hideAds: boolean;

  // Feed
  hideStories: boolean;
  hideComments: boolean;
  hideLikes: boolean;
  hideFeed: boolean;
  messagesOnly: boolean;

  // Limits
  sessionLimit: SessionLimit; // minutes, 0 = off
  limitPer: LimitPer;
  scrollLimit: ScrollLimit; // posts, 0 = off

  // Appearance and strictness
  grayscale: boolean;
  hardMode: boolean;

  // Advanced
  showHidden: boolean;

  // First-run tip pointing at the pill
  seenPillTip: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  allowProfileReels: false,
  blockExplore: true,
  blockPostSearch: true,
  hideSuggested: true,
  hideAds: true,
  hideStories: false,
  hideComments: false,
  hideLikes: false,
  hideFeed: false,
  messagesOnly: false,
  sessionLimit: 0,
  limitPer: 'session',
  scrollLimit: 0,
  grayscale: false,
  hardMode: false,
  showHidden: false,
  seenPillTip: false,
};

export type ModeId = 'light' | 'balanced' | 'strict';

/** The switches a mode decides. Quick toggles (Messages only, Grayscale, Hide feed) stay separate. */
type ModeKeys = 'blockExplore' | 'blockPostSearch' | 'hideSuggested' | 'hideAds' | 'hideStories' | 'hideComments';
const MODE_KEYS: ModeKeys[] = ['blockExplore', 'blockPostSearch', 'hideSuggested', 'hideAds', 'hideStories', 'hideComments'];

export const MODES: Record<ModeId, { title: string; text: string; values: Pick<Settings, ModeKeys> }> = {
  light: {
    title: 'Light',
    text: 'No Reels feed, ads or suggested posts.',
    values: { blockExplore: false, blockPostSearch: false, hideSuggested: true, hideAds: true, hideStories: false, hideComments: false },
  },
  balanced: {
    title: 'Balanced',
    text: 'Light, plus Explore and post search off.',
    values: { blockExplore: true, blockPostSearch: true, hideSuggested: true, hideAds: true, hideStories: false, hideComments: false },
  },
  strict: {
    title: 'Strict',
    text: 'Balanced, plus Stories and comments hidden and 30 minutes a day.',
    values: { blockExplore: true, blockPostSearch: true, hideSuggested: true, hideAds: true, hideStories: true, hideComments: true },
  },
};

export const MODE_ORDER: ModeId[] = ['light', 'balanced', 'strict'];

/** Which mode the current switches match, or null for Custom. */
export function modeOf(s: Settings): ModeId | null {
  for (const id of MODE_ORDER) {
    if (MODE_KEYS.every((k) => s[k] === MODES[id].values[k])) return id;
  }
  return null;
}

/** The settings change that switching to a mode makes. Strict also caps time at 30 minutes a day. */
export function modePatch(id: ModeId, s: Settings): Partial<Settings> {
  const patch: Partial<Settings> = { ...MODES[id].values };
  if (id === 'strict' && (s.sessionLimit === 0 || s.sessionLimit > 30 || s.limitPer !== 'day')) {
    patch.sessionLimit = 30;
    patch.limitPer = 'day';
  }
  return patch;
}

// ---------------------------------------------------------------------------
// Hard Mode: which changes make the app looser?
// ---------------------------------------------------------------------------

/** Settings where turning them OFF makes the app looser. */
const STRICT_WHEN_ON: (keyof Settings)[] = [
  'blockExplore', 'blockPostSearch', 'hideSuggested', 'hideAds', 'hideStories',
  'hideComments', 'hideLikes', 'hideFeed', 'messagesOnly', 'grayscale', 'hardMode',
];
/** Settings where turning them ON makes the app looser. */
const LOOSE_WHEN_ON: (keyof Settings)[] = ['allowProfileReels', 'showHidden'];

function limitLoosens(prev: number, next: number) {
  return prev > 0 && (next === 0 || next > prev);
}

/** True when going from prev to next removes or weakens any protection. */
export function loosens(prev: Settings, next: Settings): boolean {
  for (const k of STRICT_WHEN_ON) if (prev[k] && !next[k]) return true;
  for (const k of LOOSE_WHEN_ON) if (!prev[k] && next[k]) return true;
  if (limitLoosens(prev.sessionLimit, next.sessionLimit)) return true;
  if (limitLoosens(prev.scrollLimit, next.scrollLimit)) return true;
  if (prev.sessionLimit > 0 && prev.limitPer === 'day' && next.limitPer === 'session') return true;
  if (prev.onboarded && !next.onboarded) return true;
  return false;
}

// ---------------------------------------------------------------------------
// Storage and React context
// ---------------------------------------------------------------------------

const KEY = 'il-settings-v1';

type Ctx = {
  ready: boolean;
  settings: Settings;
  /** Increases on every change; passed to the page so the newest settings win. */
  rev: number;
  /** Apply a change straight away. Hard Mode checks happen in the screens. */
  update: (patch: Partial<Settings>) => void;
  replaceAll: (next: Settings) => void;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const [rev, setRev] = useState(() => Date.now());
  const latest = useRef(settings);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const loaded = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } as Settings;
          latest.current = loaded;
          setSettings(loaded);
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const save = useCallback((next: Settings) => {
    latest.current = next;
    setSettings(next);
    setRev(Date.now());
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const update = useCallback((patch: Partial<Settings>) => save({ ...latest.current, ...patch }), [save]);
  const replaceAll = useCallback((next: Settings) => save(next), [save]);

  const value = useMemo(() => ({ ready, settings, rev, update, replaceAll }), [ready, settings, rev, update, replaceAll]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
