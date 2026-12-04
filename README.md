<div align="center">

<img src="assets/icon.png" alt="Unscroll logo" width="112" height="112" />

# Unscroll

**Instagram, without the endless scroll.**

Keep your feed, Stories, DMs and posting. Lose Reels, Explore, ads and suggested posts.

[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)](https://docs.expo.dev/)
[![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)](https://reactnative.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Platform: iOS](https://img.shields.io/badge/platform-iOS-lightgrey?logo=apple)](#getting-started)
[![License: MIT](https://img.shields.io/badge/license-MIT-6A5AE0)](LICENSE)

<br />

<img src="docs/images/banner.png" alt="Unscroll banner" width="100%" />

</div>

---

## Overview

Unscroll is a mobile app for people who want to keep up with friends on Instagram without getting pulled into the recommendation feed. It loads Instagram's mobile website inside the app and filters it as it renders. The Reels feed, Explore, post search, suggested posts and ads are removed, and everything you open Instagram *for* keeps working: your feed, Stories, Direct Messages, profiles and posting.

A reel a friend sends you in a chat still plays. Only that one, though: swiping past it takes you back to the conversation instead of into an endless feed.

Your login stays on your phone. The app talks to Instagram and nothing else.

## Screens

<p align="center">
  <img src="docs/images/welcome.png" alt="Welcome screen" width="19%" />
  <img src="docs/images/modes.png" alt="Choosing a strictness mode" width="19%" />
  <img src="docs/images/quick-controls.png" alt="Quick controls in dark mode" width="19%" />
  <img src="docs/images/settings.png" alt="Settings with weekly usage" width="19%" />
  <img src="docs/images/lock-it-in.png" alt="Lock it in challenge" width="19%" />
</p>

<p align="center"><sub>Welcome · How strict? · Quick controls (dark mode) · Settings · Lock it in</sub></p>

## Features

### Blocking
- **No Reels feed, ever.** It's off in every mode and can't be switched on.
- **Explore and post search off.** People search still works, so you can find friends.
- **No ads or "Suggested for you" posts** in your feed.
- **Reels sent in DMs still play**, one at a time, then you're back in the chat.
- Reels on profiles can be allowed if you want them.

### Focus tools
- **Three modes:** *Light*, *Balanced* (recommended) and *Strict*, or set every switch yourself.
- **Hide Stories, comments, like counts or the whole feed.**
- **Messages only:** opens straight to your DMs and nothing else.
- **Grayscale** to make the feed less vivid.

### Limits and usage
- **Time limits** of 15, 30 or 60 minutes, per session or per day.
- **Scroll limits** of 20, 50 or 100 posts per session.
- **A floating pill** shows today's minutes, with a ring that fills toward your limit. Tap it for quick controls; drag it anywhere.
- **This week's usage:** average minutes a day, posts seen and sessions, kept on your phone for 7 days.

### Lock it in
Turn this on and every change that loosens a setting asks you to type a short commitment line and wait 60 seconds first. *Keep it as it is* is always the main button.

### Built with care
- Light and dark mode, following your system setting.
- Geist typography and a calm, single-accent design.
- Screen reader labels on controls.
- Links to other sites open in Safari. The real Instagram app is never launched.

## How it works

```
┌────────────────────────── Unscroll (React Native) ──────────────────────────┐
│                                                                             │
│   Settings ─► Filter config ─► Injected script ─► instagram.com (WebView)   │
│      ▲                                                  │                   │
│      └──────────── usage, route & "blocked" events ◄────┘                   │
└─────────────────────────────────────────────────────────────────────────────┘
```

1. **CSS rules** hide unwanted sections before the page draws.
2. **A feed watcher** checks each post as Instagram adds it, and removes ads and suggestions.
3. **A page guard** watches the address and blocks or redirects Reels, Explore and other pages you've turned off.

Rules match links and visible labels rather than Instagram's generated class names, so they keep working through most site updates. When settings change, the new config goes to the running page right away without a reload.

## Getting started

### Prerequisites
- [Node.js](https://nodejs.org/) (LTS)
- An iPhone with [Expo Go](https://apps.apple.com/app/expo-go/id982107779), or an Android emulator from [Android Studio](https://developer.android.com/studio)

### Install and run

```bash
git clone https://github.com/shrike99/unscroll.git
cd unscroll
npm install
npx expo start
```

Scan the QR code with your iPhone's Camera app to open the project in Expo Go. Press `a` to open it in a running Android emulator instead.

> **Tip:** If your phone can't connect, make sure it's on the same Wi-Fi as your computer, or run `npx expo start --tunnel`.

### First run
1. Tap **Continue with Instagram** and log in. Setup moves on by itself once you're in.
2. Pick a mode, and choose whether to **Lock it in**.
3. **Set Instagram's language to English** (Instagram settings → Language). A few rules look for English labels such as "Sponsored".
4. For the best results, move the real Instagram app off your home screen.

### Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run ios` / `npm run android` | Start and open on a simulator or emulator |
| `npm run typecheck` | Type-check the project with TypeScript |

## Project structure

```
unscroll/
├── App.tsx                      # Root: fonts, providers, onboarding vs. main screen
├── app.json                     # Expo config: icons, splash, permissions
├── assets/                      # App icon, splash and adaptive icons
├── docs/images/                 # README images
└── src/
    ├── filter/
    │   ├── runtime.ts           # Script injected into instagram.com: hide rules, feed watcher, page guard
    │   └── index.ts             # Turns app settings into the script's config
    ├── screens/
    │   ├── MainScreen.tsx       # Full-screen Instagram, the pill, time and scroll limits
    │   ├── Onboarding.tsx       # Three-step setup
    │   └── SettingsScreen.tsx   # All settings, grouped, with weekly usage
    ├── components/
    │   ├── InstagramView.tsx    # WebView: session storage, link handling, script injection
    │   ├── LitePill.tsx         # Floating, draggable usage pill
    │   ├── QuickSheet.tsx       # Quick controls opened from the pill
    │   ├── LimitOverlay.tsx     # "That's your time" and "See you later" screens
    │   ├── LockChallenge.tsx    # Type-then-wait check for Lock it in
    │   ├── ui.tsx               # Buttons, cards, toggles, segmented controls, ring
    │   └── Icon.tsx             # Icon set
    ├── settings.tsx             # Settings model, modes, and which changes count as loosening
    ├── guard.tsx                # Routes loosening changes through Lock it in
    ├── usage.tsx                # Minutes, posts seen and sessions (7-day history)
    └── theme.ts                 # Colours, type and radii for light and dark mode
```

## Fixing a rule that stopped working

Instagram changes its website from time to time, and a rule can stop matching.

1. In the app, open the pill → **All settings** → **Advanced** → turn on **Show what's hidden**. Hidden elements are now outlined in red instead of removed, so you can see what the rules catch and what they miss.
2. Edit the matching rule in [`src/filter/runtime.ts`](src/filter/runtime.ts). Every hiding rule lives in that file, with comments.
3. Save. Expo reloads the app and the new rules apply right away.

## Roadmap

- [ ] Installable builds through EAS Build, so Expo Go and a running dev server aren't needed
- [ ] Blocking the native Instagram app (requires an installed build)
- [ ] Notifications for new messages
- [ ] Posting extras the mobile website lacks, such as music and Close Friends

## Known limitations

- In Expo Go, the app only runs while `npx expo start` is running on your computer. The custom icon and splash screen also appear only in an installed build.
- Notifications aren't supported yet. Open the app to check your DMs.
- Some filters rely on English labels, so Instagram should be set to English.
- Posting is limited to what Instagram's mobile website supports.

## Contributing

Issues and pull requests are welcome. Before opening a PR:

```bash
npx tsc --noEmit   # type-check
npx expo-doctor    # check dependency and config health
```

For filter changes, mention which Instagram page or element the change targets and check it with **Show what's hidden** turned on.

## Disclaimer

Unscroll is an independent project. It is not affiliated with, endorsed by or sponsored by Instagram or Meta Platforms, Inc. "Instagram" is a trademark of its owner and is used here only to describe what the app works with. Unscroll changes only how content is displayed on your own device. Use it in line with Instagram's terms.

## License

Released under the [MIT License](LICENSE).
