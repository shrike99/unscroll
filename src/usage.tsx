import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Usage stats: time in the app, posts scrolled past, sessions.
 * A new session starts on launch, or when you come back after 5+ minutes away.
 */

export type DayStats = { seconds: number; posts: number; sessions: number };
type History = Record<string, DayStats>;

const KEY = 'il-usage-v1';
const NEW_SESSION_AFTER_MS = 5 * 60 * 1000;
const KEEP_DAYS = 7;

export function dayKey(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function trim(history: History): History {
  const keys = Object.keys(history).sort().slice(-KEEP_DAYS);
  const out: History = {};
  for (const k of keys) out[k] = history[k];
  return out;
}

type Ctx = {
  today: DayStats;
  history: History;
  sessionSeconds: number;
  sessionPosts: number;
  /** Changes whenever a new session starts. */
  sessionId: number;
  addPosts: (n: number) => void;
};

const UsageContext = createContext<Ctx | null>(null);

export function UsageProvider({ children }: { children: React.ReactNode }) {
  const history = useRef<History>({});
  const session = useRef({ id: 1, seconds: 0, posts: 0 });
  const leftAt = useRef<number | null>(null);
  const active = useRef(AppState.currentState === 'active');
  const [, setTick] = useState(0);
  const rerender = useCallback(() => setTick((t) => t + 1), []);

  const todayRef = () => {
    const k = dayKey();
    if (!history.current[k]) history.current[k] = { seconds: 0, posts: 0, sessions: 0 };
    return history.current[k];
  };

  const persist = useCallback(() => {
    history.current = trim(history.current);
    AsyncStorage.setItem(KEY, JSON.stringify(history.current)).catch(() => {});
  }, []);

  // Load saved history, then count this launch as a session.
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const saved = JSON.parse(raw) as History;
          // Merge anything counted before loading finished.
          for (const [k, v] of Object.entries(history.current)) {
            const s = saved[k] ?? { seconds: 0, posts: 0, sessions: 0 };
            saved[k] = { seconds: s.seconds + v.seconds, posts: s.posts + v.posts, sessions: s.sessions + v.sessions };
          }
          history.current = saved;
        }
      })
      .catch(() => {})
      .finally(() => {
        todayRef().sessions += 1;
        persist();
        rerender();
      });
  }, [persist, rerender]);

  // Track foreground time and new sessions.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        active.current = true;
        if (leftAt.current !== null && Date.now() - leftAt.current >= NEW_SESSION_AFTER_MS) {
          session.current = { id: session.current.id + 1, seconds: 0, posts: 0 };
          todayRef().sessions += 1;
          persist();
        }
        leftAt.current = null;
        rerender();
      } else {
        if (active.current) leftAt.current = Date.now();
        active.current = false;
        persist();
      }
    });
    const timer = setInterval(() => {
      if (!active.current) return;
      todayRef().seconds += 1;
      session.current.seconds += 1;
      if (session.current.seconds % 15 === 0) persist();
      rerender();
    }, 1000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [persist, rerender]);

  const addPosts = useCallback(
    (n: number) => {
      todayRef().posts += n;
      session.current.posts += n;
      rerender();
    },
    [rerender],
  );

  const today = todayRef();
  const value = useMemo<Ctx>(
    () => ({
      today: { ...today },
      history: { ...history.current },
      sessionSeconds: session.current.seconds,
      sessionPosts: session.current.posts,
      sessionId: session.current.id,
      addPosts,
    }),
    // Recomputed on every tick on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [today.seconds, today.posts, today.sessions, session.current.seconds, session.current.posts, session.current.id, addPosts],
  );
  return <UsageContext.Provider value={value}>{children}</UsageContext.Provider>;
}

export function useUsage(): Ctx {
  const ctx = useContext(UsageContext);
  if (!ctx) throw new Error('useUsage must be used inside UsageProvider');
  return ctx;
}
