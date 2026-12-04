import Constants from 'expo-constants';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon, { IconName } from '../components/Icon';
import { Card, Chips, Row, SectionLabel, Segmented, T, ToggleRow } from '../components/ui';
import { useGuardedSettings } from '../guard';
import { DEFAULT_SETTINGS, LimitPer, MODE_ORDER, ModeId, MODES, modeOf, modePatch, ScrollLimit, SessionLimit, Settings } from '../settings';
import { FONT, useTheme } from '../theme';
import { dayKey, useUsage } from '../usage';

type BoolKey = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];

export default function SettingsScreen({
  visible,
  onClose,
  onReload,
}: {
  visible: boolean;
  onClose: () => void;
  onReload: () => void;
}) {
  const t = useTheme();
  const { settings: s, request, challenge } = useGuardedSettings();
  const [advanced, setAdvanced] = useState(false);
  const mode = modeOf(s);

  /** A switch where ON means "blocked" or "hidden". */
  const sw = (key: BoolKey, icon: IconName, label: string, offTitle: string, opts: { caption?: string; accent?: boolean; last?: boolean; invert?: boolean } = {}) => {
    const value = opts.invert ? !s[key] : (s[key] as boolean);
    return (
      <ToggleRow
        icon={icon}
        accent={opts.accent}
        label={label}
        caption={opts.caption}
        last={opts.last}
        value={value}
        onChange={(v) => request({ [key]: opts.invert ? !v : v } as Partial<Settings>, offTitle)}
      />
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.fill, { backgroundColor: t.bg }]} edges={['bottom']}>
        <View style={styles.header}>
          <T v="title" accessibilityRole="header">Settings</T>
          <Pressable onPress={onClose} accessibilityRole="button" style={[styles.done, { backgroundColor: t.track }]}>
            <T v="subStrong" style={{ fontSize: 15 }}>Done</T>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={{ gap: 8 }}>
            <Segmented<ModeId>
              label="Mode"
              options={MODE_ORDER.map((id) => ({ value: id, label: MODES[id].title }))}
              value={mode}
              onChange={(id) => request(modePatch(id, s), `Switch to ${MODES[id].title}?`)}
            />
            <T v="caption" tone="sub" style={{ paddingHorizontal: 6 }}>
              {mode === null
                ? 'Custom. Pick a mode to reset the switches below.'
                : 'Change any switch below and the mode becomes Custom.'}
            </T>
          </View>

          <View>
            <SectionLabel>Blocked</SectionLabel>
            <Card>
              <Row
                icon="reelsOff"
                accent
                label="Reels feed"
                right={
                  <View style={styles.always}>
                    <Icon name="lock" size={13} color={t.sub} strokeWidth={2.4} />
                    <T v="sub" tone="sub">Always off</T>
                  </View>
                }
              />
              {sw('blockExplore', 'explore', 'Explore', 'Unblock Explore?', { accent: true })}
              {sw('blockPostSearch', 'search', 'Post search', 'Unblock post search?', { accent: true, caption: 'People search still works' })}
              {sw('hideSuggested', 'suggested', 'Suggested posts', 'Show suggested posts?', { accent: true })}
              {sw('hideAds', 'ads', 'Ads', 'Show ads?', { accent: true })}
              {sw('allowProfileReels', 'profile', 'Reels on profiles', 'Allow reels on profiles?', { accent: true, invert: true, last: true })}
            </Card>
          </View>

          <View>
            <SectionLabel>Hidden</SectionLabel>
            <Card>
              {sw('hideStories', 'stories', 'Stories', 'Show Stories again?', { caption: 'Stories sent to you still open' })}
              {sw('hideComments', 'messages', 'Comments', 'Show comments again?')}
              {sw('hideLikes', 'likes', 'Like counts', 'Show like counts again?')}
              {sw('hideFeed', 'feed', 'Whole feed', 'Show your feed again?')}
              {sw('messagesOnly', 'messages', 'Messages only', 'Turn off Messages only?', { caption: 'Opens on your DMs', last: true })}
            </Card>
          </View>

          <View>
            <SectionLabel>Limits</SectionLabel>
            <Card style={styles.limits}>
              <View style={{ gap: 10 }}>
                <View style={styles.limitHead}>
                  <T v="body">Time {s.limitPer === 'day' ? 'a day' : 'a session'}</T>
                  <T v="heading" style={{ fontSize: 16 }}>{s.sessionLimit ? `${s.sessionLimit} min` : 'Off'}</T>
                </View>
                <Chips<SessionLimit>
                  label="Time limit"
                  options={[
                    { value: 0, label: 'Off' },
                    { value: 15, label: '15' },
                    { value: 30, label: '30' },
                    { value: 60, label: '60' },
                  ]}
                  value={s.sessionLimit}
                  onChange={(v) => request({ sessionLimit: v }, v === 0 ? 'Turn off the time limit?' : 'Raise your time limit?')}
                />
                {s.sessionLimit > 0 ? (
                  <Segmented<LimitPer>
                    label="Counts"
                    options={[
                      { value: 'day', label: 'Per day' },
                      { value: 'session', label: 'Per session' },
                    ]}
                    value={s.limitPer}
                    onChange={(v) => request({ limitPer: v }, 'Count time per session instead?')}
                  />
                ) : null}
              </View>
              <View style={[styles.hr, { backgroundColor: t.line }]} />
              <View style={{ gap: 10 }}>
                <View style={styles.limitHead}>
                  <T v="body">Posts a session</T>
                  <T v="heading" style={{ fontSize: 16 }}>{s.scrollLimit || 'Off'}</T>
                </View>
                <Chips<ScrollLimit>
                  label="Scroll limit"
                  options={[
                    { value: 0, label: 'Off' },
                    { value: 20, label: '20' },
                    { value: 50, label: '50' },
                    { value: 100, label: '100' },
                  ]}
                  value={s.scrollLimit}
                  onChange={(v) => request({ scrollLimit: v }, v === 0 ? 'Turn off the scroll limit?' : 'Raise your scroll limit?')}
                />
              </View>
            </Card>
          </View>

          <Week />

          <Card>
            {sw('grayscale', 'grayscale', 'Grayscale', 'Turn off Grayscale?')}
            {sw('hardMode', 'lock', 'Lock it in', 'Turn off Lock it in?', { caption: 'Loosening takes a typed line and 60 s', last: true })}
          </Card>

          <Pressable onPress={() => setAdvanced((a) => !a)} accessibilityRole="button" style={styles.advancedToggle}>
            <T v="bodyMedium" tone="sub">{advanced ? 'Hide advanced' : 'Advanced'}</T>
          </Pressable>

          {advanced ? (
            <Card>
              {sw('showHidden', 'eye', "Show what's hidden", "Show what's hidden?", {
                caption: 'Outlines hidden parts in red, for fixing rules',
                invert: false,
              })}
              <Row icon="back" label="Reload Instagram" onPress={() => { onReload(); onClose(); }} />
              <Row icon="settings" label="Redo setup" onPress={() => request({ onboarded: false }, 'Redo setup?')} />
              <Row
                icon="hide"
                label="Reset all settings"
                last
                onPress={() => request({ ...DEFAULT_SETTINGS, onboarded: true, seenPillTip: true }, 'Reset all settings?')}
              />
            </Card>
          ) : null}

          <T v="caption" tone="faint" style={{ textAlign: 'center', marginTop: 4 }}>
            Unscroll {Constants.expoConfig?.version ?? ''} · To log out or switch accounts, use Instagram's own menu on your profile.
          </T>
        </ScrollView>
        {challenge}
      </SafeAreaView>
    </Modal>
  );
}

function Week() {
  const t = useTheme();
  const { history } = useUsage();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const k = dayKey(d);
    return { k, label: d.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2), seconds: history[k]?.seconds ?? 0, today: i === 6 };
  });
  const used = days.filter((d) => d.seconds > 0);
  const avg = used.length ? Math.round(used.reduce((a, d) => a + d.seconds, 0) / used.length / 60) : 0;
  const max = Math.max(60, ...days.map((d) => d.seconds));

  return (
    <View>
      <SectionLabel>This week</SectionLabel>
      <Card style={{ padding: 16, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <T style={{ fontFamily: FONT.semibold, fontSize: 26, letterSpacing: -0.5, color: t.ink }}>{avg} min</T>
          <T v="sub" tone="sub">a day on average</T>
        </View>
        <View style={styles.bars} accessibilityLabel={`Minutes per day this week, ${avg} on average`}>
          {days.map((d) => (
            <View key={d.k} style={styles.barCol}>
              <View
                style={{
                  height: Math.max(4, (d.seconds / max) * 90),
                  borderRadius: 6,
                  backgroundColor: d.today ? t.accent : t.border,
                }}
              />
            </View>
          ))}
        </View>
        <View style={styles.dayLabels}>
          {days.map((d) => (
            <T key={d.k} v="micro" tone={d.today ? 'ink' : 'sub'} style={{ flex: 1, textAlign: 'center' }}>
              {d.label}
            </T>
          ))}
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 12 },
  done: { height: 36, paddingHorizontal: 14, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingHorizontal: 16, paddingBottom: 48, gap: 22 },
  always: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  limits: { paddingHorizontal: 14, paddingVertical: 16, gap: 16 },
  limitHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hr: { height: 1 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 90 },
  barCol: { flex: 1, justifyContent: 'flex-end' },
  dayLabels: { flexDirection: 'row', gap: 8 },
  advancedToggle: { height: 44, alignItems: 'center', justifyContent: 'center' },
});
