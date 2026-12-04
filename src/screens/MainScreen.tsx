import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import InstagramView, { InstagramViewHandle, PageMessage } from '../components/InstagramView';
import { DoneScreen, LimitKind, TimesUp } from '../components/LimitOverlay';
import LitePill, { PillTip } from '../components/LitePill';
import QuickSheet from '../components/QuickSheet';
import { toFilterConfig } from '../filter';
import { useSettings } from '../settings';
import { useInstagramBackground } from '../theme';
import { dayKey, useUsage } from '../usage';
import SettingsScreen from './SettingsScreen';

/**
 * Instagram full screen, with the pill floating on top, quick controls,
 * all settings, and the Time's up screen when a limit is reached.
 */
export default function MainScreen() {
  const { settings, rev, update } = useSettings();
  const usage = useUsage();
  const bg = useInstagramBackground();
  const ig = useRef<InstagramViewHandle>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);

  const config = useMemo(() => toFilterConfig(settings, rev), [settings, rev]);

  const { addPosts } = usage;
  const onPageMessage = useCallback(
    (msg: PageMessage) => {
      if (msg.type === 'seen') addPosts(msg.n);
    },
    [addPosts],
  );

  // ---- Limits: extra time from "5 more minutes", and the closed state. Reset each session/day.
  const [extraSeconds, setExtraSeconds] = useState(0);
  const [extraPosts, setExtraPosts] = useState(0);
  const [stopped, setStopped] = useState(false);
  const resetKey = settings.limitPer === 'day' ? dayKey() : `s${usage.sessionId}`;
  const lastReset = useRef(resetKey);
  useEffect(() => {
    if (lastReset.current !== resetKey) {
      lastReset.current = resetKey;
      setExtraSeconds(0);
      setExtraPosts(0);
      setStopped(false);
    }
  }, [resetKey]);

  const usedSeconds = settings.limitPer === 'day' ? usage.today.seconds : usage.sessionSeconds;
  const limitSeconds = settings.sessionLimit * 60;
  const timeUp = settings.sessionLimit > 0 && usedSeconds >= limitSeconds + extraSeconds;
  const postsUp = settings.scrollLimit > 0 && usage.sessionPosts >= settings.scrollLimit + extraPosts;
  const limitKind: LimitKind | null = timeUp ? 'time' : postsUp ? 'posts' : null;
  const per = settings.sessionLimit > 0 && settings.limitPer === 'day' ? 'day' : 'session';

  // Close the sheets when a limit takes over the screen.
  useEffect(() => {
    if (limitKind || stopped) {
      setSheetOpen(false);
      setSettingsOpen(false);
    }
  }, [limitKind, stopped]);

  const startPath = useRef(settings.messagesOnly ? '/direct/inbox/' : '/').current;
  const showTip = !settings.seenPillTip && !limitKind && !stopped;

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: bg }]} edges={['top', 'bottom']}>
      <View style={styles.fill} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        <InstagramView ref={ig} startPath={startPath} config={config} onPageMessage={onPageMessage} />

        {stopped ? (
          <DoneScreen
            per={per}
            hardMode={settings.hardMode}
            onOverride={() => {
              setExtraSeconds(Math.max(0, usedSeconds - limitSeconds) + 5 * 60);
              setExtraPosts(usage.sessionPosts);
              setStopped(false);
            }}
          />
        ) : limitKind ? (
          <TimesUp
            kind={limitKind}
            per={per}
            minutes={Math.round(usedSeconds / 60)}
            limit={settings.sessionLimit}
            posts={usage.sessionPosts}
            hardMode={settings.hardMode}
            onStop={() => setStopped(true)}
            onMore={() => {
              if (limitKind === 'time') setExtraSeconds(usedSeconds - limitSeconds + 5 * 60);
              else setExtraPosts(usage.sessionPosts);
            }}
          />
        ) : area ? (
          <>
            {showTip ? <PillTip onDismiss={() => update({ seenPillTip: true })} /> : null}
            <LitePill
              area={area}
              minutes={Math.round(usage.today.seconds / 60)}
              progress={settings.sessionLimit > 0 ? usedSeconds / (limitSeconds + extraSeconds) : null}
              onPress={() => {
                if (showTip) update({ seenPillTip: true });
                setSheetOpen(true);
              }}
            />
          </>
        ) : null}
      </View>

      <QuickSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onOpenSettings={() => {
          setSheetOpen(false);
          // Let the sheet finish closing before the settings page opens.
          setTimeout(() => setSettingsOpen(true), 450);
        }}
      />
      <SettingsScreen visible={settingsOpen} onClose={() => setSettingsOpen(false)} onReload={() => ig.current?.reload()} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
