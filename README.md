<div align="center">

# Setline

**A fast, offline strength-training log for iOS and Android.**
Plan your week once, log every set in seconds, and watch your lifts go up.

![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-20232A?logo=react&logoColor=61DAFB)
![Platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20Android-lightgrey)
![Offline first](https://img.shields.io/badge/data-on%20device%20only-FF5A36)
![Status](https://img.shields.io/badge/status-in%20development-8FD3FF)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

<img src="docs/screenshots/week-dark.png" width="200" alt="This Week: today's workout, the week at a glance and the weekly program" />&nbsp;
<img src="docs/screenshots/workout-dark.png" width="200" alt="Active workout: the next set is outlined, ready to be ticked" />&nbsp;
<img src="docs/screenshots/summary-dark.png" width="200" alt="Workout summary after finishing a session" />&nbsp;
<img src="docs/screenshots/history-dark.png" width="200" alt="History: month calendar and logged sessions" />

</div>

---

## Contents

- [Why Setline](#why-setline)
- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Building locally](#building-locally)
- [Building with EAS](#building-with-eas)
- [Project structure](#project-structure)
- [Data and storage](#data-and-storage)
- [Design system](#design-system)
- [Roadmap](#roadmap)
- [License](#license)

## Why Setline

Most workout loggers ask you to build routines, sign up and sync. Setline is built around a simpler habit:
**each weekday has its own list of exercises.** You set the week up once, then show up, log your sets against what
you lifted last time, and let the app work out your personal records.

- **Fast enough to use between sets.** Numbers are prefilled from your last session; logging a set is a tick.
- **Private by design.** No account, no cloud, no tracking. Everything stays on your phone.
- **Progress is the payoff.** Personal records, estimated one-rep max and trend charts are computed from your whole history.

## Features

### Plan your week
- Give each weekday its own ordered list of exercises with target sets and reps; a day with nothing planned is a rest day.
- Exercise name suggestions come from everything you've logged before.
- History is kept per exercise name, so it survives program edits and is shared when the same exercise appears on several days.

### Log a workout
- Every set is prefilled from the last time you did the exercise. Adjust with the steppers or type, then tick the set.
- The next set to do is outlined, and focus moves on as you tick, so your eye lands in the right place after every rest.
- Tap a previous value to copy it, add sets on the fly, or swipe a set left to remove it.
- Log a workout you forgot by changing its date (future dates are blocked).
- Hide the workout and come back later: an in-progress workout is saved and restored even if the app closes.

### Rest timer
- Starts automatically when you tick a set (90 seconds by default).
- Adjust by ±15 seconds or skip; your last rest length becomes the new default.
- Based on an end timestamp, so it stays correct while the app is in the background.

### History and progress
- A month calendar marks every training day, with the mark sized by that day's volume.
- Every session shows its sets, top set, estimated 1RM, duration and volume.
- Per-exercise charts for **top weight**, **estimated 1RM** and **volume**; touch and drag to inspect a session.
- **Personal records** are detected automatically: a heavier top set or a higher estimated 1RM
  ([Epley formula](https://en.wikipedia.org/wiki/One-repetition_maximum#Epley_formula)). An exercise's first session counts as a first log, not a PR.

### Built for the phone in your hand
- Light and dark appearance, following the system setting.
- Large touch targets, haptic feedback and support for larger text sizes.
- Motion that never makes you wait, and that respects iOS Reduce Motion.
- On iPad, content sits in a centered, readable column.

## Screenshots

| Week | Workout | Exercise progress | Day plan |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/week-dark.png" width="190" alt="Week screen, dark" /> | <img src="docs/screenshots/workout-dark.png" width="190" alt="Active workout, dark" /> | <img src="docs/screenshots/exercise-dark.png" width="190" alt="Exercise progress chart, dark" /> | <img src="docs/screenshots/day-dark.png" width="190" alt="Day plan, dark" /> |

| Week (light) | Workout (light) | Summary | History |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/week-light.png" width="190" alt="Week screen, light" /> | <img src="docs/screenshots/workout-light.png" width="190" alt="Active workout, light" /> | <img src="docs/screenshots/summary-dark.png" width="190" alt="Workout summary" /> | <img src="docs/screenshots/history-dark.png" width="190" alt="History calendar" /> |

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | [Expo](https://expo.dev) SDK 58, React Native 0.88 (New Architecture, Hermes), React 19.3 |
| Navigation | [Expo Router](https://docs.expo.dev/router/introduction/) 58 with typed routes |
| Storage | [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) with versioned, non-destructive migrations |
| Animation & gestures | React Native Reanimated 4, React Native Gesture Handler 3 |
| Charts & graphics | react-native-svg (custom line chart, calendar and perforated panels) |
| Icons & type | SF Symbols via expo-symbols (Ionicons fallback), Chakra Petch via @expo-google-fonts |
| Compiler | React Compiler (enabled through Expo experiments) |
| Builds | Local Xcode and Gradle builds, or [EAS Build](https://docs.expo.dev/build/introduction/) |

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) 22.13+, 24.3+ or 26+ (even-numbered releases only), and npm
- One of the following to run the app:
  - Xcode 27 or newer with an iOS Simulator (macOS), or
  - Android Studio with an Android emulator, or
  - [Expo Go](https://expo.dev/go) for SDK 58 on a phone, once it's available in the app stores

### Install and run

```bash
git clone https://github.com/nik190780/Setline.git
cd Setline
npm install
npx expo start
```

Then press **`i`** for the iOS Simulator, **`a`** for an Android emulator, or scan the QR code with Expo Go.

### Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run ios` | Build and run the native iOS app (`expo run:ios`) |
| `npm run android` | Build and run the native Android app (`expo run:android`) |
| `npm run lint` | Lint the project with ESLint (`expo lint`) |

## Building locally

Release builds can be made on your own machine without Expo's cloud. The native `ios/` and `android/`
folders are generated (and gitignored), so create them first:

```bash
npx expo prebuild
```

### iOS (install on your iPhone)

Requires a paid Apple Developer account; a free account's builds expire after 7 days.

1. Set your team ID as `ios.appleTeamId` in [`app.json`](app.json).
2. Connect the iPhone, turn on **Developer Mode** (Settings → Privacy & Security), and select it once
   as the run destination in Xcode (`open ios/Setline.xcworkspace`) so it's registered to your account.
3. Build and install:

```bash
npx expo run:ios --device --configuration Release
```

### Android (installable APK)

```bash
cd android
./gradlew assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`. It's signed with the debug
keystore, which is fine for sharing with testers but not for Google Play.

## Building with EAS

Build profiles live in [`eas.json`](eas.json):

| Profile | Purpose |
| --- | --- |
| `development` | Development client, internal distribution |
| `preview` | Internal distribution; Android builds an installable **APK** |
| `production` | Store builds with automatically incremented build numbers |

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview   # shareable APK
eas build --platform ios --profile production    # App Store build
```

## Project structure

```
src/
├── app/                    # Screens (Expo Router, file-based routes)
│   ├── (tabs)/             # Week, History and Progress tabs
│   ├── day/[day]/          # A day's plan and the active workout (log)
│   ├── session/[id].jsx    # Finished-workout summary and session details
│   ├── exercise-form.jsx   # Add or edit an exercise (modal)
│   └── exercise-history.jsx
├── components/
│   ├── ui/                 # Buttons, badges, stepper, tab bar, light track, numerals
│   ├── workout/            # Set rows, exercise cards, rest timer, date field
│   ├── calendar/           # Month calendar
│   └── charts/             # SVG line chart
├── db/                     # SQLite schema, migrations and queries
├── hooks/                  # Active workout, rest timer, focus-aware data loading
├── lib/                    # Stats (PRs, e1RM, volume), haptics, navigation helpers
├── constants/              # Days, months and date helpers
└── theme/                  # Colour palettes, fonts and theming hooks
```

## Data and storage

All data lives in a local SQLite database on the device (`gym-tracker.db`). There is no server, no account and no
network sync.

| Table | Holds |
| --- | --- |
| `day_exercises` | The weekly program: exercises per weekday with target sets and reps |
| `sessions` | One row per finished workout (day, date, duration) |
| `set_logs` | Every logged set (exercise name, set number, weight, reps) |
| `active_workout` | The single workout in progress, restored if the app closes |
| `settings` | Small preferences, such as the default rest length |

Migrations run once per launch, before any screen renders. Each step runs in a transaction together with the
`user_version` bump, so a failed migration leaves the database at its previous version
(see [`src/db/schema.js`](src/db/schema.js)).

## Design system

The interface uses a custom visual system called **Light Line**: graphite and perforated-steel panels, and a single
line of light that shows where you are and what's next. Every colour has exactly one meaning:

| Colour | Means |
| --- | --- |
| Infrared | The action to take and what's happening now |
| Cold blue | Rest and recovery |
| White light | Done |
| Gold | Personal records |
| Red | Destructive actions only |

The colour tokens for both appearances live in [`src/theme/colors.js`](src/theme/colors.js).

## Roadmap

- [ ] Choose between kg and lb (weights are currently in lb)
- [ ] Release on the App Store and Google Play
- [ ] Explore an optional backup or export that keeps the app fully offline by default

## License

Setline is released under the [MIT License](LICENSE).

---

<div align="center">

Built by [Nikita Evtushenko](https://github.com/nik190780) with React Native and Expo.

</div>
