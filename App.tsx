import {
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
  Geist_700Bold,
  useFonts,
} from '@expo-google-fonts/geist';
import { setAudioModeAsync } from 'expo-audio';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import MainScreen from './src/screens/MainScreen';
import Onboarding from './src/screens/Onboarding';
import { SettingsProvider, useSettings } from './src/settings';
import { useInstagramBackground } from './src/theme';
import { UsageProvider } from './src/usage';

function Root() {
  const { ready, settings } = useSettings();
  const bg = useInstagramBackground();
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
        <ActivityIndicator />
      </View>
    );
  }
  return settings.onboarded ? <MainScreen /> : <Onboarding />;
}

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold });
  const ready = fontsLoaded || !!fontError;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // Let post music and video sound play when the phone is on silent, like the real app.
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {});
  }, []);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <UsageProvider>
          <StatusBar style="auto" />
          <Root />
        </UsageProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
