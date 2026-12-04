import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FONT, useTheme } from '../theme';
import Icon from './Icon';
import { Button, Ring, T } from './ui';

export const PASSAGE = "I'm choosing to make this app easier to scroll. I set these limits for a reason.";
const WAIT_SECONDS = 60;

const norm = (s: string) => s.replace(/[‘’]/g, "'").toLowerCase();

/**
 * "Lock it in" check: type a line over the greyed-out text, then wait 60
 * seconds. "Keep it as it is" is always the main button.
 */
export default function LockChallenge({
  visible,
  title,
  onDone,
  onCancel,
}: {
  visible: boolean;
  /** A question, e.g. "Unblock Explore?" */
  title: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const t = useTheme();
  const [typed, setTyped] = useState('');
  const [left, setLeft] = useState<number | null>(null);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (!visible) {
      setTyped('');
      setLeft(null);
    }
  }, [visible]);

  useEffect(() => {
    if (left === null || left <= 0) return;
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  // Only accept keystrokes that match the line, so the text fills in as you type.
  const onType = (v: string) => {
    if (norm(PASSAGE).startsWith(norm(v))) setTyped(v);
  };

  const typedAll = typed.length >= PASSAGE.length;
  const phase: 'type' | 'wait' | 'ready' = left === null ? 'type' : left > 0 ? 'wait' : 'ready';
  const action = title.replace(/\?$/, '');

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onCancel}>
      <SafeAreaView style={[styles.fill, { backgroundColor: t.bg }]}>
        <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={[styles.chip, { backgroundColor: t.surface2 }]}>
              <Icon name="lock" size={13} color={t.accentInk} strokeWidth={2.4} />
              <T v="label" tone="accentInk">Locked in</T>
            </View>

            <T v="title">{title}</T>
            <T v="lead" tone="sub" style={{ marginTop: 10 }}>
              Type the line below, then wait a minute. If you still want it after that, it's yours.
            </T>

            <View style={styles.steps}>
              <View style={styles.step}>
                <View style={[styles.stepBar, { backgroundColor: t.accent }]} />
                <T v="label">1 · Type</T>
              </View>
              <View style={styles.step}>
                <View style={[styles.stepBar, { backgroundColor: phase === 'type' ? t.surface2 : t.accent }]} />
                <T v="label" tone={phase === 'type' ? 'faint' : 'ink'}>2 · Wait {WAIT_SECONDS} s</T>
              </View>
            </View>

            {phase === 'type' ? (
              <Pressable
                onPress={() => input.current?.focus()}
                style={[styles.passage, { backgroundColor: t.surface, borderColor: typedAll ? t.accent : t.border }]}
                accessibilityLabel={`Type this line: ${PASSAGE}`}
              >
                <T style={styles.mono}>
                  <T style={[styles.mono, { color: t.ink }]}>{PASSAGE.slice(0, typed.length)}</T>
                  {!typedAll ? <T style={[styles.mono, { color: t.accent }]}>|</T> : null}
                  <T style={[styles.mono, { color: t.faint }]}>{PASSAGE.slice(typed.length)}</T>
                </T>
                <View style={styles.counter}>
                  <T v="caption" tone="faint">Typed letters turn {t.dark ? 'white' : 'black'}</T>
                  <T v="caption" tone="faint">{typed.length} / {PASSAGE.length}</T>
                </View>
                <TextInput
                  ref={input}
                  value={typed}
                  onChangeText={onType}
                  autoFocus
                  autoCorrect={false}
                  autoCapitalize="none"
                  spellCheck={false}
                  contextMenuHidden
                  keyboardAppearance={t.dark ? 'dark' : 'light'}
                  style={styles.hiddenInput}
                  accessibilityLabel="Type the line"
                />
              </Pressable>
            ) : (
              <View style={styles.wait}>
                <View>
                  <Ring size={180} stroke={10} progress={(WAIT_SECONDS - (left ?? 0)) / WAIT_SECONDS} color={t.accent} track={t.surface2} />
                  <View style={[StyleSheet.absoluteFill, styles.center]}>
                    {phase === 'wait' ? (
                      <>
                        <T style={{ fontFamily: FONT.semibold, fontSize: 48, lineHeight: 52, color: t.ink }}>{left}</T>
                        <T v="sub" tone="sub">seconds</T>
                      </>
                    ) : (
                      <Icon name="check" size={48} color={t.accent} strokeWidth={2.4} />
                    )}
                  </View>
                </View>
                <T v="sub" tone="sub" style={{ textAlign: 'center' }}>
                  {phase === 'wait' ? 'Still want to? You can keep it as it is any time.' : "Time's up. Your call."}
                </T>
              </View>
            )}
          </ScrollView>

          <View style={styles.actions}>
            <Button title="Keep it as it is" onPress={onCancel} />
            {phase === 'type' ? (
              <Button title="Continue" kind="secondary" disabled={!typedAll} onPress={() => setLeft(WAIT_SECONDS)} />
            ) : phase === 'wait' ? (
              <Button title={`Wait ${left} s`} kind="secondary" disabled onPress={() => {}} />
            ) : (
              <Button title={`Yes, ${action.charAt(0).toLowerCase()}${action.slice(1)}`} kind="secondary" onPress={onDone} />
            )}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  body: { padding: 24, paddingTop: 28, gap: 0 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 28, paddingHorizontal: 10, borderRadius: 14, marginBottom: 20 },
  steps: { flexDirection: 'row', gap: 8, marginTop: 24, marginBottom: 20 },
  step: { flex: 1, gap: 6 },
  stepBar: { height: 4, borderRadius: 2 },
  passage: { borderRadius: 20, borderWidth: 1.5, padding: 20, gap: 14 },
  mono: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 17, lineHeight: 28 },
  counter: { flexDirection: 'row', justifyContent: 'space-between' },
  hiddenInput: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  wait: { alignItems: 'center', gap: 20, paddingVertical: 16 },
  actions: { padding: 24, paddingTop: 8, gap: 10 },
});
