import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FONT, useTheme } from '../theme';
import Icon from './Icon';
import { Button, Ring, T } from './ui';

export type LimitKind = 'time' | 'posts';

function useFadeIn() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [v]);
  return v;
}

/** Full-screen "That's your time" when a limit is reached. */
export function TimesUp({
  kind,
  per,
  minutes,
  limit,
  posts,
  hardMode,
  onStop,
  onMore,
}: {
  kind: LimitKind;
  per: 'session' | 'day';
  minutes: number;
  limit: number;
  posts: number;
  hardMode: boolean;
  onStop: () => void;
  onMore: () => void;
}) {
  const t = useTheme();
  const fade = useFadeIn();
  const isTime = kind === 'time';
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.bg, opacity: fade }]}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.middle}>
          <View>
            <Ring size={200} stroke={12} progress={1} color={t.accent} track={t.surface2} />
            <View style={[StyleSheet.absoluteFill, styles.center]}>
              <T style={{ fontFamily: FONT.semibold, fontSize: 48, lineHeight: 52, letterSpacing: -2, color: t.ink }}>
                {isTime ? minutes : posts}
              </T>
              <T v="sub" tone="sub">{isTime ? `minutes ${per === 'day' ? 'today' : 'this session'}` : 'posts this session'}</T>
            </View>
          </View>
          <View style={{ alignItems: 'center', gap: 10 }}>
            <T v="title" accessibilityRole="header" style={{ textAlign: 'center' }}>
              {isTime ? "That's your time" : "That's your scroll"}
            </T>
            <T v="lead" tone="sub" style={{ textAlign: 'center', maxWidth: 290 }}>
              {isTime && per === 'day'
                ? `You set ${limit} minutes a day. Instagram will still be here tomorrow.`
                : 'Take a break. A new session starts after 5 minutes away.'}
            </T>
          </View>
        </View>
        <View style={styles.actions}>
          <Button title={isTime && per === 'day' ? 'Close for today' : 'Close for now'} onPress={onStop} />
          {!hardMode ? (
            <Button title={isTime ? '5 more minutes' : 'Keep going'} kind="secondary" onPress={onMore} />
          ) : (
            <T v="caption" tone="faint" style={{ textAlign: 'center', paddingTop: 6 }}>Lock it in is on, so there's no extra time.</T>
          )}
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

/** Covers Instagram after you close for now, until the limit resets. */
export function DoneScreen({ per, hardMode, onOverride }: { per: 'session' | 'day'; hardMode: boolean; onOverride: () => void }) {
  const t = useTheme();
  const fade = useFadeIn();
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.bg, opacity: fade }]}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.middle}>
          <View style={[styles.lockTile, { backgroundColor: t.accentTint }]}>
            <Icon name="lock" size={34} color={t.accent} strokeWidth={1.8} />
          </View>
          <View style={{ alignItems: 'center', gap: 10 }}>
            <T v="title" accessibilityRole="header">See you later</T>
            <T v="lead" tone="sub" style={{ textAlign: 'center', maxWidth: 290 }}>
              {per === 'day'
                ? 'Instagram opens again tomorrow. You can close the app now.'
                : 'Close the app. A new session starts after 5 minutes away.'}
            </T>
          </View>
        </View>
        {!hardMode ? (
          <View style={styles.actions}>
            <Button title="I need 5 minutes" kind="ghost" onPress={onOverride} />
          </View>
        ) : null}
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 36, paddingHorizontal: 24 },
  actions: { paddingHorizontal: 24, paddingBottom: 16, gap: 10 },
  lockTile: { width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
