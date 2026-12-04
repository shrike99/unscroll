import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Linking, StyleSheet } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';
import type {
  IOSWebViewProps,
  ShouldStartLoadRequest,
  WebViewMessageEvent,
  WebViewOpenWindowEvent,
} from 'react-native-webview/lib/WebViewTypes';
import { buildApplyScript, buildFilterScript, FilterConfig } from '../filter';
import { useInstagramBackground } from '../theme';

/**
 * Instagram's mobile website in a WebView, with the filter script injected.
 *
 * Login is kept in the WebView's own storage on the phone, so you stay
 * logged in between launches. Nothing is sent anywhere except to Instagram.
 */

// iPhone Safari's browser ID, so Instagram serves its normal mobile site.
const SAFARI_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';

// Sites allowed to load inside the app. Anything else opens in Safari.
const ALLOWED_HOSTS = ['instagram.com', 'cdninstagram.com', 'fbcdn.net', 'facebook.com', 'fbsbx.com', 'meta.com'];

export type PageMessage =
  | { type: 'route'; path: string; loggedIn: boolean }
  | { type: 'seen'; n: number }
  | { type: 'blocked'; what: string };

export type InstagramViewHandle = {
  reload: () => void;
  goTo: (path: string) => void;
};

type Props = {
  startPath: string;
  config: FilterConfig;
  onPageMessage?: (msg: PageMessage) => void;
};

// The library's combined iOS/Android/Windows prop types don't resolve cleanly,
// so use its iOS props and the two ref methods this app needs.
type WebViewRef = { injectJavaScript: (js: string) => void; reload: () => void };
const WebView = RNWebView as unknown as React.ComponentType<IOSWebViewProps & { ref?: React.Ref<WebViewRef> }>;

function hostOf(url: string): string | null {
  const m = url.match(/^https?:\/\/([^/?#:]+)/i);
  return m ? m[1].toLowerCase() : null;
}

function isAllowedHost(host: string): boolean {
  return ALLOWED_HOSTS.some((h) => host === h || host.endsWith('.' + h));
}

const InstagramView = forwardRef<InstagramViewHandle, Props>(function InstagramView(
  { startPath, config, onPageMessage },
  ref,
) {
  const web = useRef<WebViewRef>(null);
  const bg = useInstagramBackground();

  // Fixed at first render. Later settings reach the page through apply()
  // below, and the page remembers them across full reloads (see runtime.ts).
  const initial = useRef({
    script: buildFilterScript(config),
    source: {
      uri: 'https://www.instagram.com' + startPath,
      // Ask for English pages: some hiding rules match English labels.
      headers: { 'Accept-Language': 'en-GB,en;q=0.9' },
    },
  }).current;

  const onMessageRef = useRef(onPageMessage);
  onMessageRef.current = onPageMessage;

  // Send new settings to the open page.
  useEffect(() => {
    web.current?.injectJavaScript(buildApplyScript(config));
  }, [config]);

  useImperativeHandle(ref, () => ({
    reload: () => web.current?.reload(),
    goTo: (path: string) =>
      web.current?.injectJavaScript(`location.href = ${JSON.stringify('https://www.instagram.com' + path)}; true;`),
  }));

  const onShouldStartLoad = (req: ShouldStartLoadRequest): boolean => {
    const url = req.url;
    if (url === 'about:blank' || url.startsWith('blob:') || url.startsWith('data:')) return true;
    // Never hand off to the real Instagram app (instagram://) or any other app link.
    if (!/^https?:/i.test(url)) return false;
    if (req.isTopFrame === false) return true;
    const host = hostOf(url);
    if (host && isAllowedHost(host)) return true;
    Linking.openURL(url).catch(() => {});
    return false;
  };

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data) as PageMessage;
      onMessageRef.current?.(msg);
    } catch {
      // ignore anything that isn't ours
    }
  };

  return (
    <WebView
      ref={web}
      style={[styles.web, { backgroundColor: bg }]}
      source={initial.source}
      userAgent={SAFARI_UA}
      injectedJavaScriptBeforeContentLoaded={initial.script}
      injectedJavaScriptBeforeContentLoadedForMainFrameOnly
      onMessage={onMessage}
      onShouldStartLoadWithRequest={onShouldStartLoad}
      onOpenWindow={(e: WebViewOpenWindowEvent) => {
        const url = e.nativeEvent.targetUrl;
        const host = hostOf(url);
        if (host && isAllowedHost(host)) {
          web.current?.injectJavaScript(`location.href = ${JSON.stringify(url)}; true;`);
        } else if (/^https?:/i.test(url)) {
          Linking.openURL(url).catch(() => {});
        }
      }}
      onContentProcessDidTerminate={() => web.current?.reload()}
      sharedCookiesEnabled
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      allowsBackForwardNavigationGestures
      allowsLinkPreview={false}
      pullToRefreshEnabled
      decelerationRate="normal"
    />
  );
});

const styles = StyleSheet.create({
  web: { flex: 1 },
});

export default React.memo(InstagramView);
