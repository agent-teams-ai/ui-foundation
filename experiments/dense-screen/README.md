# Dense desktop screen: Tamagui against plain DOM

A disposable stand for the [measurement in the plan](../../docs/architecture/ui-packages-plan.md#dense-screen-measurement).
It decides whether Agent Teams Frontend can move its dense screens to Tamagui. It
is not a component catalog, and it is deleted in stage 6 of the plan.

## The screen

One screen of 1600 × 1000 px. Its logic is shared ([Screen.tsx](src/Screen.tsx)).
Only the elements differ: [tamagui.tsx](src/tamagui.tsx) uses `Button` and
`TextField` of `@agent-teams/ui-tamagui` and Tamagui for the rest,
[dom.tsx](src/dom.tsx) uses React with plain elements and one style sheet. A third
variant, [mixed.tsx](src/mixed.tsx), checks the way out in the plan: only what
repeats in the table and the tree is on DOM, the rest stays on Tamagui.

- a table of 5,000 rows, 36 px each, with a state, five texts, two tags, a progress
  bar and two buttons per row. Only the visible rows and 6 more on each side exist;
- a tree of 1,260 nodes, 28 px each, also with visible nodes only;
- a filter field, five state buttons and a theme button;
- a splitter between the table and the editor;
- CodeMirror with 2,000 lines of TypeScript, the same DOM editor in both variants;
- ten updates per second during all actions. Each changes 50 rows, 10 of them visible.

The filter is not deferred: each key filters all rows and renders the result before
the next frame. Most rows are replaced, which is the worst case for a list.

## Limits

Written before the first measurement, in [thresholds.ts](thresholds.ts). They apply
with the CPU slowed down 2 times, because users have slower machines than the one
that measures. The factor 2 is an assumption, not a measured property of users'
machines. Numbers without the slowdown are reported next to them and decide nothing.

| Action | Limit | Reason |
| --- | --- | --- |
| Typing in the filter and in the editor, dragging the splitter: 95% of inputs painted within | 50 ms | These repeat many times per second. [RAIL](https://web.dev/articles/rail) gives 50 ms to process one input. Here it covers the frame as well, so it is stricter |
| Theme, tree node: 95% within | 100 ms | "0.1 second is about the limit for having the user feel that the system is reacting instantaneously" ([Nielsen](https://www.nngroup.com/articles/response-times-3-important-limits/)) |
| Opening the whole screen: 95% within | 200 ms | The bound of a good [INP](https://web.dev/articles/inp). A new screen may take longer than a change in place |
| Scrolling at 3,000 px/s: 95% of frames within | 33.4 ms | At most one missed frame of a 60 Hz display in a row |
| Scrolling: frames over 50 ms | at most 1% | The 6 spare rows are 216 px, or 72 ms at this speed. A longer frame shows an empty area, and 50 ms leaves a reserve |
| Main thread busy with updates alone | at most 25% | A quarter leaves room for the product's own work and for input between updates |

- An element fails when Tamagui is over the limit and DOM is not. Then its web part
  is written on DOM inside the shared library, as the plan says.
- When both are over the limit, the screen or the machine is the reason, and the
  element stays undecided.

## Results

Measured on 2026-12-25 with the packages of commit `8b4dd2d`, production builds,
five runs of each variant in turn. Linux server, Intel i5-13500, shared with other
work, no graphics card. Chromium 161 in its headless mode, and Electron 45.8.2 in
`electron-shell` with its strict content policy, on a virtual display and without
the Chromium sandbox. The raw samples are in [results](results).

CPU slowed down 2 times. **Bold** is over the limit. "Rows" is Tamagui with the rows on DOM.

| | Limit | Web: DOM | Tamagui | Rows | Electron: DOM | Tamagui | Rows |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Type in the filter, p95 ms | 50 | 26.1 | **75** | 32.4 | 29.9 | **72.1** | 34.2 |
| Type in the editor, p95 ms | 50 | 42.4 | 44.7 | 46.6 | **50.8** | 48.7 | 48.1 |
| Drag the splitter, p95 ms | 50 | 22.8 | 30.2 | 24.3 | 24.2 | 26.9 | 26.1 |
| Switch the theme, p95 ms | 100 | 31.6 | 42.5 | 45.8 | 33.2 | 36.9 | 42.2 |
| Tree node, p95 ms | 100 | 20.9 | 30.2 | 20.5 | 19.8 | 33.7 | 19.3 |
| Open the screen, p95 ms | 200 | 185.3 | **256.9** | **224.9** | **209.9** | **302.6** | 186 |
| Scroll, p95 frame, ms | 33.4 | 16.8 | 16.7 | 16.7 | 16.7 | 16.8 | 16.7 |
| Scroll, frames over 50 ms, % | 1 | 0 | 0 | 0 | 0 | 0.1 | 0 |
| Updates, main thread busy, % | 25 | 6 | 15.8 | 8.4 | 8.2 | 13.8 | 8.1 |
| Type in the filter, median ms | | 16.8 | 18.6 | 19.6 | 17.6 | 20.1 | 19.5 |
| Open the screen, median ms | | 54.3 | 131.9 | 90.3 | 65 | 133.9 | 80.2 |
| Scroll, main thread busy, % | | 39.7 | 59.7 | 34.2 | 37.1 | 67 | 44.5 |
| Memory of the page, MB | | 10.2 | 19.9 | 13.5 | 9.9 | 19.7 | 13.1 |

Without the slowdown everything is within the limits: Tamagui types in the filter in
32.4 and 32.8 ms (DOM 20.1 and 21.9) and opens the screen in 168.5 and 135.3 ms
(DOM 98.8 and 104.2). The Tamagui part of the bundle is 51 kB compressed.

### Historical conclusion for each element (superseded)

| Element | Conclusion |
| --- | --- |
| Rows of the table | **Tamagui fails.** 14% of the keys in web and 10% in Electron took longer than 50 ms, on DOM none. These are the keys that replace most rows. With the rows on DOM the filter is within the limit |
| Opening the whole screen | **Tamagui fails in web.** In Electron it is undecided, because DOM is over the limit too, but Tamagui is slower there as well. The slow one is mostly the first opening after a page load. Rows on DOM help but do not settle it: 224.9 ms in web |
| Scrolling and updates | Pass. The main thread works 1.5 to 2.6 times as much as on DOM |
| Tree, splitter, theme, filter field and buttons outside the rows | Pass |
| Embedded editor | Pass, close to the limit in all variants, so the editor and the updates use the time, not Tamagui |

The original recommendation was to replace the table row's web part with DOM.
That recommendation is superseded by the [current owning decision](../../docs/architecture/ui-packages-plan.md#dense-screen-measurement):
retain Tamagui and accept the measured performance risk until the real application
confirms it. Try a deferred filter and Tamagui compilation independently before
considering a DOM row inside the same library. The 2× limits and original failed
measurements above remain unchanged. A normal-CPU pass does not close them, and
rows on DOM alone did not close the web opening limit.

### Found on the way

- Tamagui turns a `transform` in `style` into a new CSS rule for each value. A list
  that places its rows this way went from 231 to 991 rules after 20 jumps. The stand
  uses `top`, which stays inline and adds none.
- The smallest shared button is 32 px, so rows with buttons cannot be lower.
- CodeMirror runs under the policy of `electron-shell` inside a shadow root.

### How far to trust the numbers

- The first opening has only five samples per variant and varies a lot, from 178 to
  349 ms for Tamagui in web. The filter has 210 samples per variant.
- The server was busy. Runs wait until its load is below the number of cores, but this rule
  was added after the web runs, one of which started at 20.5 of 20. A first pass in
  Electron ran under a load up to 29, so it was repeated. It is kept in
  [linux-electron-busy.json](results/linux-electron-busy.json): the filter took 29.3,
  **83.7** and 33.3 ms, and the opening 154.1, **334.1** and **208.9**.
  In that pass Tamagui was over the limit for opening even without the slowdown, 238 ms.
- The limits were committed before any run and have not changed. Short trial
  runs came before the full ones, and the variant with rows on DOM was added after them.

### Not measured

- macOS and Windows, a real display and a graphics card. A Mac was planned, but it was
  too loaded for a valid run. Repeat the stand there before the move.
- A packaged application, Firefox and WebKit.
- The compiler of Tamagui and a deferred filter (`useDeferredValue`). Either may bring
  the rows under the limit without a DOM part.
- An embedded terminal, rows of different heights, and hours of work.

## Completion measurement

The Mac repeat retains the original event-to-frame samples. It additionally
records filter text echo and the first painted frame with the correct rows for
each latest query. Its independent oracle matches titles/owners in the seeded
input without calling the screen's filter. The probe checks both the virtual
list's total height and every mounted row ID in order. A text echo with stale
rows does not count as completion. A superseded, missing or incorrect result
fails the run; raw records include the completed query sequence. The existing
100–149 ms key pauses are retained, so this is not a rapid-typing race test.
The observer adds the same row-validation work to all variants; its oracle also
occupies page memory. Compare the variants within this repeat rather than
attributing every difference from the earlier Linux run to the machine alone.

Opening samples are split into first opening after each navigation and four
subsequent openings. The former includes mounting after the bundle has loaded;
it is not browser startup, package launch or network time to interactive.
The scroll check also refuses CSS rule growth. Runs alternate the three variants
at both CPU rates, checkpoint raw data after each sample group and mark a host
complete only after all requested runs finish. GPU renderer, viewport, OS,
Node, CPU and memory accompany the raw data.

## Current source and historical measurements

The current stand follows the UI `0.2.0` contract: its one renderer configuration
uses `installThemeStyles("dense-screen", () => config.getCSS())`. The native lock
records the exact theme peer and the optional native safe-area peer from the
vendored package. Web does not install the native peers.

The recorded Linux results above retain their original packages and sampler.
The separate Mac baseline uses the released UI pair `0.1.1` and its original
one-argument style installer in an isolated fixture. Its partial checkpoints are
not completed qualification. Building this current stand does not update or
qualify those historical measurements, or establish performance for UI `0.2.0`.

## Run

```sh
pnpm vendor
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install --no-shell chromium
pnpm exec install-electron
pnpm build
pnpm measure
```

`pnpm vendor` builds the packages of this checkout, so run it on `8b4dd2d` to repeat
these numbers. Renovate skips `experiments`, and no workflow runs the stand.
