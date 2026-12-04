import React, { useRef } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { FONT, useTheme } from '../theme';
import { Ring, T } from './ui';

const H = 38;
const EDGE = 16;
export const PILL_BOTTOM = 62; // clears Instagram's own bottom bar

/**
 * The pill: today's minutes, with a ring that fills toward your limit.
 * Tap for quick controls; drag it anywhere and it snaps to the nearest side.
 */
export default function LitePill({
  minutes,
  progress,
  area,
  onPress,
}: {
  minutes: number;
  /** 0..1 toward the time limit, or null when there is no limit. */
  progress: number | null;
  /** Size of the area the pill floats in. */
  area: { w: number; h: number };
  onPress: () => void;
}) {
  const t = useTheme();
  const right = useRef(new Animated.Value(EDGE)).current;
  const bottom = useRef(new Animated.Value(PILL_BOTTOM)).current;
  const at = useRef({ right: EDGE, bottom: PILL_BOTTOM });
  const width = useRef(76);
  const onPressRef = useRef(onPress);
  onPressRef.current = onPress;
  const areaRef = useRef(area);
  areaRef.current = area;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) + Math.abs(g.dy) > 4,
      onPanResponderMove: (_e, g) => {
        right.setValue(at.current.right - g.dx);
        bottom.setValue(at.current.bottom - g.dy);
      },
      onPanResponderRelease: (_e, g) => {
        if (Math.abs(g.dx) + Math.abs(g.dy) < 6) {
          right.setValue(at.current.right);
          bottom.setValue(at.current.bottom);
          onPressRef.current();
          return;
        }
        const { w, h } = areaRef.current;
        const r = at.current.right - g.dx;
        const centreX = w - r - width.current / 2;
        const snapRight = centreX < w / 2 ? w - width.current - EDGE : EDGE;
        const b = Math.min(Math.max(at.current.bottom - g.dy, PILL_BOTTOM), h - H - 24);
        at.current = { right: snapRight, bottom: b };
        Animated.parallel([
          Animated.spring(right, { toValue: snapRight, useNativeDriver: false, friction: 7 }),
          Animated.spring(bottom, { toValue: b, useNativeDriver: false, friction: 7 }),
        ]).start();
      },
    }),
  ).current;

  return (
    <Animated.View
      {...pan.panHandlers}
      onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`Unscroll controls, ${minutes} minutes today`}
      style={[styles.pill, { right, bottom, backgroundColor: t.dark ? 'rgba(40,40,48,0.94)' : 'rgba(17,17,20,0.88)' }]}
    >
      {progress === null ? (
        <View style={[styles.dot, { backgroundColor: '#9D92FF' }]} />
      ) : (
        <Ring size={16} stroke={2} progress={progress} color="#9D92FF" track="rgba(255,255,255,0.3)" />
      )}
      <T style={{ fontFamily: FONT.semibold, fontSize: 14, color: '#FFFFFF', fontVariant: ['tabular-nums'] }}>{minutes}m</T>
    </Animated.View>
  );
}

/** One-time tip above the pill on first launch. */
export function PillTip({ onDismiss }: { onDismiss: () => void }) {
  const t = useTheme();
  const bg = t.dark ? '#26262E' : '#111114';
  return (
    <View style={[styles.tip, { backgroundColor: bg, bottom: PILL_BOTTOM + H + 12 }]} accessibilityLiveRegion="polite">
      <T v="heading" style={{ color: '#FFFFFF', fontSize: 15 }}>Your controls live here</T>
      <T v="caption" style={{ color: '#C9C9D1' }}>Tap for quick switches. Drag it anywhere.</T>
      <Pressable onPress={onDismiss} accessibilityRole="button" style={styles.tipButton}>
        <T v="label" style={{ color: '#111114' }}>Got it</T>
      </Pressable>
      <View style={[styles.tipArrow, { backgroundColor: bg }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    height: H,
    borderRadius: H / 2,
    paddingLeft: 11,
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#111114',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  dot: { width: 8, height: 8, borderRadius: 4, margin: 4 },
  tip: {
    position: 'absolute',
    right: EDGE,
    width: 236,
    borderRadius: 16,
    padding: 16,
    gap: 6,
    shadowColor: '#111114',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  tipButton: {
    alignSelf: 'flex-start',
    marginTop: 6,
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipArrow: { position: 'absolute', right: 30, bottom: -6, width: 12, height: 12, transform: [{ rotate: '45deg' }] },
});
