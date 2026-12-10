# v0.2.1 mobile design corrections

Baseline `b826d77`. This review build uses Android version code 5 with application ID `com.gambitlab.app`.

[Signed Android review APK](../../../artifacts/GambitLab-0.2.1-review-debug.apk) · [Native Android screenshots](android/) · [Viewport screenshots](after/)

## Before and after

Each comparison uses the same 360 × 568 CSS px profile. Analysis shows the real local engine result for the position open in each capture.

- [Home dashboard](comparisons/home.png)
- [Opponent variations and controls](comparisons/variations.png)
- [Position analysis and suggestion arrow](comparisons/analysis.png)

## Changes

| Review | Result |
| --- | --- |
| DR-01 | Home uses a compact Stafford learning dashboard with the actual lesson count, start/resume, four shortcuts, and local learning activity. |
| DR-02 | Home, Library, Practice and Progress use matching line icons, labels and a selected marker. Focused boards hide tabs. Bottom padding and scroll padding account for the navigation bar and safe area. |
| DR-03 | The library and detail screen identify Black, C42, Petrov Defense and the three available lessons. Details separate fundamentals, variations, traps and defence and have a start/resume action. |
| DR-04 | A read-only guided demonstration steps through the authored SAN with the original teaching notes. Drills reuse those positions and keep legal move selection, hints and completion. Watching a line does not award progress. |
| DR-05 | The board surface shows step, completed moves, playing side, opponent, turn and recent SAN. The last move marks its origin and destination. Hint arrows resolve the authored SAN against the current valid moves and orient with the board. |
| DR-06 | The board stage scales to the space between the briefing and controls. A long briefing can scroll independently. Essential controls have a 48 CSS px minimum, with compact one-row analysis and variation actions. Android system insets, native bars and system text zoom are handled separately from panel layout. |
| DR-07 | Legal off-line moves appear as **Lesson deviations**. Existing local records still load and replay from their exact FEN. The storage key and old field name are retained for compatibility. |
| DR-08 | Both themes use green for primary actions and gold for hints and tactical overlays. Navigation, field, list and board control patterns are reused. |
| DR-09 | Suggest Move displays the actual legal source and destination returned by the local worker. The screen labels its two-ply, single-suggestion scope. Evaluations, classifications, rankings and principal variations remain outside this increment. |

## Verification

- **Automated checks.** Seven tests passed, including the three existing chess regressions. The mobile browser suite passed five profiles spanning both themes, 360 × 568, 412 × 843 and 320 × 480 at 130% text. It verifies selected navigation, demonstration stepping, drill hints, legal deviations, reload restoration of both a checkpoint and a reviewed position, the live engine arrow, and that essential actions stay inside both viewport edges with at least 48 px height. The harness blocked external traffic and observed no external requests.
- **Android small profile.** The 720 × 1280 Android 15 profile passed at system font scales 1.0 and 1.3 with airplane mode enabled and Wi-Fi disabled. With the 360 × 568 CSS viewport, the variations board was approximately 273 px square at normal text and 241 px at 130%. The controls ended at 560 px vertically, and each button stayed between the viewport edges. An in-place APK installation retained the byte-identical native preferences file for progress and themes. The app returned a real engine suggestion in airplane mode.
- **Android standard profile.** The 1080 × 2400 Android 15 profile used gesture navigation in airplane mode. In the 412 × 867 CSS viewport, the variations controls ended at about 859 px, with three 48 px buttons fully inside the available area. Both native profiles exercised Android Back. Screenshots show the contrasting system bars in three-button and gesture navigation. The native treatment follows Android's edge-to-edge system-bar behavior. [Android edge-to-edge guidance](https://developer.android.com/develop/ui/views/layout/edge-to-edge)
- **Package checks.** The updated APK is debug-signed. All bundled chess artwork, Staunty notices and the engine worker match the original prototype APK byte for byte. Physical-device, older WebView and OEM-specific behavior remain unverified.

## Re-run browser checks

Install project dependencies with `npm ci`. To use Playwright's Chromium, run `npx playwright-core install chromium`, then `npm run test:ux`. To use an installed Chromium browser, set `GAMBITLAB_CHROMIUM_PATH` to its executable. Setting `GAMBITLAB_UX_SCREENSHOTS` writes profile screenshots to that directory. `npm test` runs both the original chess regressions and the added unit tests.
