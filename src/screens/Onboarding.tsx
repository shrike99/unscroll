import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon, { IconName } from '../components/Icon';
import InstagramView, { PageMessage } from '../components/InstagramView';
import { Button, Card, IconTile, StepBar, T, Toggle, shadow } from '../components/ui';
import { toFilterConfig } from '../filter';
import { MODE_ORDER, ModeId, MODES, modePatch, useSettings } from '../settings';
import { RADIUS, useTheme } from '../theme';

/** First-run setup: three screens, one decision each. */
export default function Onboarding() {
  const { settings, rev, replaceAll } = useSettings();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [mode, setMode] = useState<ModeId>('balanced');
  const [lock, setLock] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  // Move on by ourselves once Instagram says you're logged in.
  useEffect(() => {
    if (step !== 1 || !loggedIn) return;
    const id = setTimeout(() => setStep(2), 1200);
    return () => clearTimeout(id);
  }, [step, loggedIn]);

  const finish = () =>
    replaceAll({ ...settings, ...modePatch(mode, settings), hardMode: lock, onboarded: true, seenPillTip: false });

  if (step === 0) return <Welcome onNext={() => setStep(1)} />;
  if (step === 1)
    return (
      <Login
        config={toFilterConfig(settings, rev)}
        loggedIn={loggedIn}
        onLoggedIn={setLoggedIn}
        onBack={() => setStep(0)}
        onSkip={() => setStep(2)}
      />
    );
  return <PickMode mode={mode} setMode={setMode} lock={lock} setLock={setLock} onBack={() => setStep(1)} onStart={finish} />;
}

// ---------------------------------------------------------------------------
// 1 · Welcome
// ---------------------------------------------------------------------------

function Welcome({ onNext }: { onNext: () => void }) {
  const t = useTheme();
  const appear = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    Animated.stagger(
      90,
      appear.map((v) => Animated.timing(v, { toValue: 1, duration: 420, useNativeDriver: true })),
    ).start();
  }, [appear]);

  const items: { icon: IconName; label: string; status: string; gone?: boolean }[] = [
    { icon: 'photo', label: "Friends' posts", status: 'Stays' },
    { icon: 'messages', label: 'Messages and Stories', status: 'Stays' },
    { icon: 'reels', label: 'Reels feed', status: 'Gone', gone: true },
  ];

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: t.bg }]}>
      <View style={styles.welcome}>
        <Wordmark />
        <View style={styles.welcomeCards}>
          {items.map((it, i) => (
            <Animated.View
              key={it.label}
              style={{
                opacity: appear[i],
                transform: [{ translateY: appear[i].interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
              }}
            >
              <View
                style={[
                  styles.featureCard,
                  it.gone
                    ? { borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.border }
                    : { backgroundColor: t.surface, ...shadow(t, 0.04) },
                ]}
              >
                <IconTile name={it.icon} accent={!it.gone} size={40} />
                <T
                  v="heading"
                  tone={it.gone ? 'sub' : 'ink'}
                  style={[{ flex: 1 }, it.gone && { textDecorationLine: 'line-through' }]}
                >
                  {it.label}
                </T>
                <T v="label" tone={it.gone ? 'sub' : 'accent'}>{it.status}</T>
              </View>
            </Animated.View>
          ))}
        </View>
        <View style={{ gap: 12, paddingBottom: 28 }}>
          <T v="display" accessibilityRole="header">Instagram, without the endless scroll.</T>
          <T v="lead" tone="sub">Reels friends send you still play, one at a time.</T>
        </View>
        <View style={{ gap: 12 }}>
          <Button title="Continue with Instagram" onPress={onNext} />
          <View style={styles.lockLine}>
            <Icon name="lock" size={14} color={t.sub} />
            <T v="caption" tone="sub">Your login stays on this phone</T>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

export function Wordmark() {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessibilityLabel="Unscroll">
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.accent }} />
      <T v="heading" style={{ fontSize: 15, letterSpacing: -0.15 }}>unscroll</T>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 2 · Log in
// ---------------------------------------------------------------------------

function Header({ at, onBack, right }: { at: number; onBack: () => void; right?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.header}>
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" style={styles.back} hitSlop={8}>
        <Icon name="chevronLeft" size={22} color={t.ink} />
      </Pressable>
      <StepBar steps={3} at={at} />
      <View style={{ minWidth: 44, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

function Login({
  config,
  loggedIn,
  onLoggedIn,
  onBack,
  onSkip,
}: {
  config: ReturnType<typeof toFilterConfig>;
  loggedIn: boolean;
  onLoggedIn: (v: boolean) => void;
  onBack: () => void;
  onSkip: () => void;
}) {
  const t = useTheme();
  const stableConfig = useMemo(() => config, []); // eslint-disable-line react-hooks/exhaustive-deps
  const onMessage = useCallback(
    (msg: PageMessage) => {
      if (msg.type === 'route') onLoggedIn(msg.loggedIn && !msg.path.startsWith('/accounts/login'));
    },
    [onLoggedIn],
  );

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: t.bg }]}>
      <View style={{ paddingHorizontal: 16 }}>
        <Header
          at={2}
          onBack={onBack}
          right={
            <Pressable onPress={onSkip} accessibilityRole="button" hitSlop={10}>
              <T v="subStrong" tone="sub">Skip</T>
            </Pressable>
          }
        />
      </View>
      <View style={{ paddingHorizontal: 24, gap: 6, marginBottom: 16 }}>
        <T v="title2" accessibilityRole="header">Log in to Instagram</T>
        <View style={styles.lockLine}>
          <Icon name="lock" size={14} color={t.sub} />
          <T v="sub" tone="sub">Instagram's own page. Your login stays on this phone.</T>
        </View>
      </View>
      <View style={[styles.webCard, { backgroundColor: t.surface, borderColor: t.border }]}>
        <View style={[styles.urlBar, { borderBottomColor: t.line }]}>
          <Icon name="lock" size={12} color={t.sub} strokeWidth={2.4} />
          <T v="micro" tone="sub">instagram.com</T>
        </View>
        <InstagramView startPath="/accounts/login/" config={stableConfig} onPageMessage={onMessage} />
      </View>
      <View style={[styles.hint, { backgroundColor: t.accentTint }]}>
        <Icon name={loggedIn ? 'check' : 'info'} size={18} color={t.accentInk} />
        <T v="sub" tone="accentInk" style={{ flex: 1 }}>
          {loggedIn
            ? "You're in. Moving on…"
            : 'If Instagram asks to save your login, tap Save. We move on by ourselves once you’re in.'}
        </T>
      </View>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// 3 · Pick a mode
// ---------------------------------------------------------------------------

function PickMode({
  mode,
  setMode,
  lock,
  setLock,
  onBack,
  onStart,
}: {
  mode: ModeId;
  setMode: (m: ModeId) => void;
  lock: boolean;
  setLock: (v: boolean) => void;
  onBack: () => void;
  onStart: () => void;
}) {
  const t = useTheme();
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: t.bg }]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 16, gap: 20 }}>
        <Header at={3} onBack={onBack} />
        <View style={{ gap: 6 }}>
          <T v="title" accessibilityRole="header">How strict?</T>
          <T v="callout" tone="sub">The Reels feed is off in every mode.</T>
        </View>
        <View accessibilityRole="radiogroup" accessibilityLabel="Mode" style={{ gap: 10 }}>
          {MODE_ORDER.map((id) => {
            const on = id === mode;
            return (
              <Pressable
                key={id}
                onPress={() => setMode(id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={({ pressed }) => [
                  styles.modeCard,
                  {
                    backgroundColor: t.surface,
                    borderColor: on ? t.accent : t.surface,
                    transform: [{ scale: pressed ? 0.99 : 1 }],
                  },
                  on && { shadowColor: t.accent, shadowOpacity: t.dark ? 0 : 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <T v="heading">{MODES[id].title}</T>
                  {id === 'balanced' ? (
                    <View style={[styles.badge, { backgroundColor: t.accentTint }]}>
                      <T v="label" tone="accentInk" style={{ fontSize: 12, lineHeight: 16 }}>Recommended</T>
                    </View>
                  ) : null}
                </View>
                <T v="sub" tone="sub">{MODES[id].text}</T>
              </Pressable>
            );
          })}
        </View>
        <Card style={styles.lockCard}>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="heading" style={{ fontSize: 16 }}>Lock it in</T>
            <T v="caption" tone="sub">Loosening a setting later takes a typed line and 60 seconds.</T>
          </View>
          <Toggle value={lock} onChange={setLock} label="Lock it in" />
        </Card>
      </ScrollView>
      <View style={{ paddingHorizontal: 24, paddingBottom: 12, gap: 12 }}>
        <Button title="Start" onPress={onStart} />
        <T v="caption" tone="sub" style={{ textAlign: 'center' }}>Change anything later from the pill</T>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  welcome: { flex: 1, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 12 },
  welcomeCards: { flex: 1, justifyContent: 'center', gap: 12, paddingVertical: 24, paddingHorizontal: 8 },
  featureCard: { borderRadius: RADIUS.card, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  lockLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 52 },
  back: { width: 44, height: 44, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  webCard: { flex: 1, marginHorizontal: 16, borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  urlBar: { height: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderBottomWidth: 1 },
  hint: { margin: 16, marginBottom: 8, borderRadius: 16, padding: 14, flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  modeCard: { borderRadius: RADIUS.card, borderWidth: 2, paddingHorizontal: 18, paddingVertical: 16, gap: 4 },
  badge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  lockCard: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 14 },
});
