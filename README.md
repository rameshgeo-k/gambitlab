# GambitLab

GambitLab is an offline Android opening trainer. The first slice includes the Stafford Gambit catalogue entry, three guided lessons and a board for exploring the opening with a local move suggestion. The app runs from packaged assets and saves completed lessons in Android SharedPreferences through Capacitor Preferences.

## Android APK downloads

All installable builds are in [`artifacts/`](artifacts/).

| Build | APK |
| --- | --- |
| **Latest · v0.2.1 design review corrections** | [Download](artifacts/GambitLab-0.2.1-review-debug.apk) |
| v0.2.1 interactive design prototype | [Download](artifacts/GambitLab-0.2.1-prototype-debug.apk) |
| v0.1.1 Staunty and board themes | [Download](artifacts/GambitLab-0.1.1-debug.apk) |
| v0.1.0 Stafford Gambit baseline | [Download](artifacts/GambitLab-0.1.0-debug.apk) |

Open the latest APK on a device running Android 6.0 or newer with WebView 90 or newer, or install it over USB:

```powershell
adb install -r artifacts/GambitLab-0.2.1-review-debug.apk
```

The APK uses the Android debug signing key. Keep the application ID `com.gambitlab.app` and use the same signing key for in-place test updates. Increment the Android version code for each new build intended for distribution. An in-place update retains progress. Uninstalling clears app data.

## Build from source

Use Node.js 22.12 or newer, JDK 21, and Android SDK Platform 35 with Build Tools 34.0.0. Set `JAVA_HOME` and `ANDROID_HOME` for the build environment. Dependency installation may require internet access during the build.

```powershell
npm ci
npm test
npm run android:apk
```

Gradle writes the APK to `android/app/build/outputs/apk/debug/app-debug.apk`. For browser development, run `npm run build` to generate local license texts and then `npm run dev`.

## Component choices

| Component | Qualification |
| --- | --- |
| chess.js 1.4.0 | BSD-2-Clause. Generates and validates legal moves, replays SAN and recognizes terminal positions. The test suite replays the curriculum and checks the Stafford mate. |
| Capacitor 7 and Preferences | MIT. Packages the web assets in Android, exposes app lifecycle and back events, and writes completion to native preferences. |
| React and React DOM | MIT. Renders the touch board and navigation using packaged code. |
| GambitLab move engine | Project code. Uses chess.js legal move generation with a two-ply material search, move ordering and mate detection. It runs in a dedicated worker. Suggestions are intended for basic exploration. |
| Board and curriculum | Project code, original lesson text and Unicode chess characters. |

The APK bundles the application dependency license texts and makes them available on the Licenses screen.

## Board and piece themes

Open **Themes** from the catalogue to select Green or Blue Gray independently of Staunty or GambitLab Custom. The app remembers both choices locally.

The default Staunty pieces are unmodified SVGs by sadsnake1, licensed under CC BY-NC-SA 4.0. The artwork and its license are isolated in [`public/pieces/staunty`](public/pieces/staunty/ATTRIBUTION.txt) and the attribution and license are available offline in the app. The GambitLab Custom set is a separate set of project assets. A commercial build must exclude the Staunty files or obtain separate permission.

## Android smoke test

The Android 15 emulator passed airplane-mode launch, touch interaction, engine suggestions, Back navigation, and progress retention after a force-stop and an update from version code 1 to 2.

1. Install the APK, enable airplane mode before opening it, and launch GambitLab.
2. Open Stafford Gambit and finish a lesson by tapping each piece and destination. Return to the catalogue and confirm the completed count.
3. Open **Explore the position**, request a suggestion and check that the controls respond while it runs. Use Android Back to return to the opening and then the catalogue.
4. Force-stop and reopen the app. Confirm the count. Install an update with the same signing key and confirm the count again.
