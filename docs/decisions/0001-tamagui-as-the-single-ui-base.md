---
id: ADR-0001
type: adr
status: accepted
owner: ui/maintainers
summary: Use Tamagui for web, desktop and mobile on one tested version line, and check types from a packed consumer.
---

# ADR-0001: Tamagui as the single UI base

Accepted by the owner on 2026-12-25.

## Context

Products need the same fields, dialogs and buttons in web, Electron and Expo
applications. Earlier research preferred DOM libraries (Zag with Ark) for the
web and a separate native implementation. That means two implementations of
each control. The [form and dialog experiment](https://github.com/agent-teams-ai/ui-foundation/blob/5ac2089f1eb64ccc4e61e913aed4b6966c5df6b8/experiments/form-dialog/README.md)
showed one Tamagui adapter working in two independent products across these
targets, within the limits listed there.

## Decision

- **Base:** Tamagui for all three targets in all products. There is no second
  UI library. If a dense desktop screen turns out too slow, the web part of that
  component uses the DOM inside this library.
- **One tested version line.** For `0.1` it is Expo 58: React `~19.3.0`, React
  Native `~0.88.2`, `tamagui` and `@tamagui/config` `~3.3.3`. The matrix runs
  on the exact versions in the lock files. The ranges also accept later patch
  releases, which are not tested one by one, so that products can take fixes. A
  range is widened only after the full matrix passes. The library does not support several
  Expo versions at once. Expo 59 follows as a minor release once it is `latest`
  on npm.
- **Public types** contain no Tamagui or React Native types. The only exception
  is the `/config` entry.
- **Type checks.** `ui-tamagui` is built with `skipLibCheck: true`, because the
  declarations of Tamagui and React Native have 80 errors of their own. A
  separate consumer of the packed archive checks every other entry with
  `skipLibCheck: false` and `exactOptionalPropertyTypes: true`, and includes
  wrong prop values that must not compile. `/config` is checked with
  `skipLibCheck: true`. `ui-theme` has no exception.

## Consequences

- A product on an older Expo stays on an older library version and gets no fixes
  until it upgrades.
- Public types hide Tamagui, but the provider, config and themes stay in product
  code. Replacing Tamagui would affect every product.
- The strict content policy setup depends on Tamagui internals, so CI checks it.
- The organization standard asks libraries for full declaration checking. The
  exception above has to be agreed there before central admission.
- Lists, trees and embedded editors are not proven yet. A separate measurement
  is required before Agent Teams Frontend moves to the library.
