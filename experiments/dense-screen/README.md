# Dense desktop screen: Tamagui against plain DOM

A disposable stand for the [measurement in the plan](../../docs/architecture/ui-packages-plan.md#dense-screen-measurement).
It decides whether Agent Teams Frontend can move its dense screens to Tamagui. It
is not a component catalog, and it is deleted in stage 6 of the plan.

## The screen

One screen of 1600 × 1000 px. Its logic is shared ([Screen.tsx](src/Screen.tsx)).
Only the elements differ: [tamagui.tsx](src/tamagui.tsx) uses `Button` and
`TextField` of `@agent-teams/ui-tamagui` and Tamagui for the rest,
[dom.tsx](src/dom.tsx) uses React with plain elements and one style sheet.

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
