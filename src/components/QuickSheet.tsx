import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGuardedSettings } from '../guard';
import { MODE_ORDER, ModeId, MODES, modeOf, modePatch, Settings } from '../settings';
import { FONT, RADIUS, useTheme } from '../theme';
import { useUsage } from '../usage';
import Icon, { IconName } from './Icon';
import { Ring, Segmented, T } from './ui';

/**
 * Quick controls, opened from the pill: today's usage, the mode, three
 * one-tap switches, and a way into all settings.
 */
export default function QuickSheet({
  visible,
  onClose,
  onOpenSettings,
}: {
  visible: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { settings: s, request, challenge } = useGuardedSettings();
  const { today, sessionSeconds } = useUsage();

  // Slide in/out ourselves so the backdrop fades rather than slides.
  const [mounted, setMounted] = useState(visible);
  const y = useRef(new Animated.Value(height)).current;
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.parallel([
        Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 220 }),
        Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(y, { toValue: height, duration: 220, useNativeDriver: true }),
        Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => setMounted(false));
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  // Drag the sheet down to close it.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const drag = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_e, g) => y.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_e, g) => {
        if (g.dy > 90 || g.vy > 0.8) onCloseRef.current();
        else Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 220 }).start();
      },
    }),
  ).current;

  const limit = s.sessionLimit;
  // With a per-session limit, show this session's time; otherwise today's.
  const usedSeconds = limit && s.limitPer === 'session' ? sessionSeconds : today.seconds;
  const minutes = Math.round(usedSeconds / 60);
  const mode = modeOf(s);

  const tile = (key: keyof Settings, icon: IconName, label: string, offTitle: string) => {
    const on = s[key] as boolean;
    return (
      <Pressable
        key={key}
        onPress={() => request({ [key]: !on } as Partial<Settings>, offTitle)}
        accessibilityRole="switch"
        accessibilityState={{ checked: on }}
        accessibilityLabel={label}
        style={({ pressed }) => [
          styles.tile,
          { backgroundColor: on ? t.accent : t.surface, transform: [{ scale: pressed ? 0.97 : 1 }] },
        ]}
      >
        <Icon name={icon} size={22} color={on ? t.onAccent : t.ink} />
        <T v="subStrong" style={{ color: on ? t.onAccent : t.ink }}>{label}</T>
      </Pressable>
    );
  };

  if (!mounted) return null;

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim, opacity: fade }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close quick controls" />
      </Animated.View>
      <Animated.View
        {...drag.panHandlers}
        style={[styles.sheet, { backgroundColor: t.bg, paddingBottom: insets.bottom + 20, transform: [{ translateY: y }] }]}
      >
        <View style={[styles.grabber, { backgroundColor: t.toggleOff }]} />

        <View style={styles.usage}>
          <Ring size={76} stroke={8} progress={limit ? usedSeconds / (limit * 60) : 0} color={t.accent} track={t.border} />
          <View style={{ flex: 1, gap: 4 }}>
            <T style={{ fontFamily: FONT.semibold, fontSize: 30, lineHeight: 34, letterSpacing: -0.9, color: t.ink }}>
              {minutes} min
              {limit ? <T v="bodyMedium" tone="sub">{`  of ${limit}${s.limitPer === 'session' ? ' this session' : ''}`}</T> : null}
            </T>
            <T v="sub" tone="sub">
              {today.posts} posts seen · {today.sessions} {today.sessions === 1 ? 'session' : 'sessions'} today
            </T>
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Segmented<ModeId>
            label="Mode"
            options={MODE_ORDER.map((id) => ({ value: id, label: MODES[id].title }))}
            value={mode}
            onChange={(id) => request(modePatch(id, s), `Switch to ${MODES[id].title}?`)}
          />
          {mode === null ? (
            <T v="caption" tone="sub" style={{ paddingHorizontal: 6 }}>Custom: you've changed some switches.</T>
          ) : null}
        </View>

        <View style={styles.tiles}>
          {tile('messagesOnly', 'messages', 'Messages only', 'Turn off Messages only?')}
          {tile('grayscale', 'grayscale', 'Grayscale', 'Turn off Grayscale?')}
          {tile('hideFeed', 'hide', 'Hide feed', 'Show your feed again?')}
        </View>

        <Pressable
          onPress={onOpenSettings}
          accessibilityRole="button"
          style={({ pressed }) => [styles.allRow, { backgroundColor: t.surface, opacity: pressed ? 0.7 : 1 }]}
        >
          <Icon name="settings" size={20} color={t.ink} />
          <T v="bodyMedium" style={{ flex: 1 }}>All settings</T>
          <Icon name="chevronRight" size={18} color={t.faint} />
        </Pressable>
      </Animated.View>
      {challenge}
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 18,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3 },
  usage: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 4, paddingTop: 4 },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, height: 104, borderRadius: RADIUS.tile, padding: 14, justifyContent: 'space-between' },
  allRow: { height: 56, borderRadius: 18, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
});
