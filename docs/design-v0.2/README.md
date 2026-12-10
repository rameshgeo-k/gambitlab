# GambitLab v0.2.1 design prototype

Baseline `2f8b1ff` · Android-first · Stafford Gambit only

[Installable Android prototype](../../artifacts/GambitLab-0.2.1-prototype-debug.apk) · [Small dark](screenshots/small/dark/) · [Small light](screenshots/small/light/) · [Standard dark](screenshots/standard/dark/) · [Standard light](screenshots/standard/light/) · [Native Android evidence](screenshots/android/)

## Navigation and screen inventory

Home, Library, Practice and Progress are the primary destinations. Settings is reachable from the header, including during board work. Board screens hide the bottom bar to give feedback and actions room. The Android Back action and header Back follow the same route stack. Back dismisses promotion first.

| # | Screen and entry | Interaction and evidence file prefix |
| --- | --- | --- |
| 01 | Home | Start the first lesson, resume a saved step, open Stafford or get a practice suggestion. `01-home`, `25-home` |
| 02 | Library | Search local names and ECO and filter by lesson status. Clear an empty search. `02-library`, `19-empty` |
| 03 | Gambit details | Opening objective, SAN, existing lesson list, variants and analysis. `03-details` |
| 04 | Guided lesson | Aim at f2 with selectable legal targets, hints, restart and distinct feedback for illegal versus legal off-line moves. `04-guided`, `21–23` |
| 05 | Opponent variations | Step through accepted and declined Stafford positions. Explore the accepted line or analyse the declined move. `05-variations`, `20-opponent` |
| 06 | Trap training | Existing queen-bait lesson, displayed with the opponent’s scripted reply and highlighted last move. `06-trap`, `24-correct` |
| 07 | Defensive training | Existing White development lesson. `07-defensive` |
| 08 | Lesson completion | Takeaway, next lesson where available, replay and progress. `08-lesson-complete` |
| 09 | Practice configuration | Choose accepted or declined position and a playing side. `09-practice` |
| 10 | Computer practice | Play against the existing local worker, undo a turn, restart or retry a failed request. `10-computer`, `26-computer-reply` |
| 11 | Position analysis | Play both sides, undo/reset and request a real shallow suggestion. `11-position`, `27–29` |
| 12 | Unexpected move analysis | Inspect White’s actual reference deviation, or replay a learner’s saved legal off-line move and try a reply or query the engine. `12-unexpected`, `30-opponent-deviation-analysis` |
| 13 | Gambit comparison | Compare accepted and declined Stafford responses and open either board. Cross-gambit comparison is explicitly unavailable. `13-comparison` |
| 14 | Gambit recommendation | Choose an attack or defence goal and see a deterministic suggestion from available lessons. The screen explains the single-gambit limit. `14-recommendation` |
| 15 | Learning progress | Local count and status of completed lessons, with access to saved mistakes. `15-progress-empty`, `15-progress-partial`, `31-progress-complete` |
| 16 | Mistake review | Empty state and real saved positions, each linked to its replay. `16-mistakes-empty`, `16-mistakes-saved` |
| 17 | Settings | Persistent Dark and Light appearance, board and piece settings, and the existing local licenses surface. `17-settings` |
| 18 | Board and piece customization | Live board preview with independent selections for both approved boards and both existing piece sets. `18-customization` |

## Interaction and design specification

- **Learning path.** Start in Library, read the Stafford objective, complete Aim at f2, inspect accepted and declined responses, practise the queen bait, then defend as White. Review a legal move outside the lesson or the declined `Nf3` reference position in Unexpected Move Analysis. Progress shows verified completion and real saved mistakes. It makes no mastery claim.
- **Board hierarchy.** Turn, check, feedback or the current objective sit above the board. Hint, restart, replay and engine actions sit directly below it. Board size uses the available viewport height as well as width, with a fallback for older WebViews. Selected squares, legal targets and last moves remain distinct. Promotion retains all four choices.
- **Screen patterns.** Compact required actions use 44 px minimum controls. List rows and labelled form controls replace decorative cards. Board screens share the same coordinate layout and input model. Light and dark are CSS token sets. Staunty SVGs and the Green and Blue Gray board palettes use the existing local assets and settings.
- **Reusable code.** `src/board.tsx` contains the shared responsive board and piece renderer. `src/prototype.tsx` contains navigation types, headings, list rows, sections and compact product screens. `src/learning.ts` stores appearance, a resume checkpoint and up to 50 distinct saved positions through Capacitor Preferences. Existing completion and board/piece preference keys remain in use.
- **Practice and rules.** The existing chess.js move validation, authored Stafford lessons, worker protocol and engine implementation are reused. Accepted and declined reference positions are sandbox entries, with no additional scored lesson. Computer moves are actual worker results. There are no synthetic statistics, rankings, scores or engine recommendations.

## Verification and boundaries

- **Build and automated chess regression.** TypeScript/Vite and Gradle succeeded. `npm test` passed all 3 tests covering opening replay, canonical lesson lines, checkmate and legal engine moves. The APK’s piece files, Staunty notices and engine worker matched the baseline APK byte for byte.
- **Interactive browser runs.** All 18 screen designs were exercised across both appearances and both viewports, producing 132 screenshots. Each run completed the three Stafford lessons, reviewed a real saved move, replayed an opponent deviation, received an actual computer move, recovered from a worker-load failure and restored saved state after reload. A separate check rendered and undid all four promotions. No external request was observed.
- **Android 15 emulator.** An in-place upgrade from version code 3 to 4 retained the lesson completed in the baseline APK. In airplane mode with Wi-Fi disabled, both native profiles returned real engine moves or suggestions. The small profile also retained appearance and a lesson checkpoint after a force-stop. It measured 360 × 568 CSS px, with the board at 333 × 333 and lesson controls ending at 519.5 px. Six native screenshots document the two Android profiles.

The screenshots under `small/` and `standard/` use mobile Chromium viewports of **360 × 568** and **412 × 843** CSS pixels, respectively, corresponding to the earlier Android profiles. The `android/` folder contains full-device emulator screenshots. The pending-engine and engine-unavailable browser captures delay or abort the worker request in the verification harness. The prototype itself shows its real loading/error UI, and the retry uses the real worker.

## Proposed implementation work

1. Validate tap targets, system bars and large text on a physical phone. The compact 360 px board is square and the tested actions fit. Native status-bar contrast, very short screens and enlarged text still need validation.
2. Add authored decision nodes and teaching explanations for more real deviations once design review approves content work. The current explorer has two reference responses and live legal play, but no adaptive authored lesson branches.
3. Define evidence for mastery before adding a score. Completion and saved positions are available now. Spaced review and recall measurement would require agreed criteria and local event data.
4. Keep computer practice as shallow moves until product requirements justify skill levels, clock rules or deeper analysis. The existing engine emits one suggestion and has no variation/evaluation interface.
5. Cross-gambit comparisons and broad recommendations require another approved gambit. This prototype uses Stafford responses and a transparent goal-based route to existing lessons.
