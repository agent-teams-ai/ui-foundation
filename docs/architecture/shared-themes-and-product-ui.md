---
id: architecture.shared-themes
type: architecture
status: proposed
owner: ui/maintainers
summary: Model semantic theme roles, product ownership and independent consumption.
---

# Shared themes and product UI

## Scope and status

Use this repository as the shared, product-neutral owner. Each application
can consume only the parts it needs, choose a brand and ship on its own
schedule. The [ownership boundary](vision.md) is established. The concrete
package layout and API here remain proposals. The [research plan](../research/ui-foundation-plan.md)
continues to own renderer qualification and the separate Combobox study.

## Where to put a change

| Change | Owner | Example |
| --- | --- | --- |
| Stable meaning of a role or state | UI Foundation | A label on an accent surface uses `onAccent` |
| Product values and visual identity | Product design sources | Palette, fonts, density, icons, brand assets |
| Ordinary accessible control | Optional renderer adapter | A button handles focus, disabled and pending state |
| Product composition | Product UI | Save document, review transfer, authorize action |
| Privileged operation, session, I/O or replacement | Product Host | Grant checks, persistence, OS dialog, process isolation |
| Project creation and example wiring | Starter repository | Sample themes, tools and replaceable adapters |

A compact editor and a spacious review screen can both use a pending button.
Each application provides the label, handler, error message and business
rules. If one needs a countdown or extra confirmation, wrap the button
locally. A reusable button has no product identifier, permission lookup or
dependency on a feature store. A product can take just the theme contract
and render entirely different controls.

### Proposed source layout

Create a package after its boundary, consumers and release process are
qualified under [Bootstrap](../../BOOTSTRAP.md). These paths describe
responsibilities. Registry names remain open.

| Area | Source when extracted | Permitted dependencies |
| --- | --- | --- |
| Semantic inputs and types | `packages/theme/src/` | Plain data and validation usable without React or a DOM |
| Optional rendering | `packages/ui-tamagui/src/components/Button/` | Theme, selected peers, qualified primitives |
| Private behavior tests | `fixtures/controls/Button/` | User actions, state observations, per-Host assertions |
| Product outside this repository | `design/tokens/`, `ui/theme/`, `features/<feature>/ui/components/<Name>/` | Chosen releases and its own application ports |

Keep one directory per component. Start with `Button.tsx` and a colocated
test. Add `.web.tsx` and `.native.tsx` behind a common entry for a real
behavioral difference. Metro resolves these suffixes itself; a Vite Host must
list `.web.tsx` before `.tsx` in `resolve.extensions`, or it silently bundles
the base file. Group components by release and dependency needs.
Avoid a package per widget or a barrel that pulls a DOM renderer into Metro.
Keep React and provider identity under the consuming Host. Check a single
compatible React instance and the actual JS graph with each selected bundler.

The product composition root supplies application ports and a theme to a
screen. Its presenter reads the small interface needed for that action.
The domain has no dependency on a UI package. Keep product types out of the
neutral interface. Introduce a shared option when a second usage has compatible
behavior. Prefer existing styled controls with a local theme, then composition
or a slot. A custom visual treatment can use an unstyled primitive if it
preserves keyboard, focus and assistive behavior.

## Theme assembly

1. A product owns primitive values and brand assets. Map those to semantic
   roles in its DTCG source. Generate values with Style Dictionary in one
   place in the product build. The initial format accepts only opaque sRGB
   colors rendered as six-digit hex. Review wider color support separately.
2. Resolve appearance (`light`, `dark` or the current system preference)
   independently of brand. Contrast, reduced motion and density are separate
   inputs. A system preference selects a concrete mode at the Host. Avoid a
   theme file for every combination. Resolve precedence once and respect
   platform accessibility preferences. Only color roles are exercised here.
3. Supply a complete role map. `surface` and `panel` are backgrounds, `text`
   and `muted` are foregrounds, `accent` and `onAccent` form a pair, and
   `border`, `focus` and `danger` serve distinct purposes. A scoped override
   can replace known roles. A product-only role such as `diffAdded` belongs
   in a separate local object. Keep the shared map unchanged.
4. Check final values **after** all overrides. For a build-time override,
   materialize it before the product contrast check. For dynamic themes,
   select validated maps or validate resolved pairs at the point of entry.
   Setting `text` to `surface` can pass shape validation with contrast 1:1.
   Reject that selection and preserve the last valid palette. Also check
   disabled, focus, destructive and forced-color rendering on target.
5. Derive component styles locally. Scope providers to the application,
   request or subtree. Avoid a mutable global current brand. For SSR, provide
   the same non-sensitive initial choice for server and hydration. Test
   simultaneous requests with distinct themes and later preference changes.
   SPA, static export and desktop can share a client entry. Keep storage,
   OS listeners and browser access out of imports.

## Extraction and compatibility

| Option for the first color slice | Confidence /10 | Expected reliability /10 | Complexity /10 | Estimated production + test lines |
| --- | ---: | ---: | ---: | ---: |
| Keep independent shapes | 8 | 6 | 1 | 20–60 + 30–80 per product |
| Shared flat roles and validation, product rendering | 8 | 8 | 3 | 30–70 + 70–160 |
| Shared branded renderer and full theme resolver | 4 | 5 | 8 | 350–900 + 300–800 |

These estimates exclude generation, packaging, native tests and production
admission. Higher complexity means more work. The first critique is that
independent shapes can drift and admit invalid roles. The second is that
a shared renderer would force both products to coordinate dependencies and
still leave brand and accessibility decisions with their Hosts. Start with
the middle option. Extract a renderer after observing the same control
in two consumers with compatible interaction requirements.

- Install a single packed artifact in independent consumers, including one
  with no product dependencies. Check supported public imports, packed types
  with full declaration checking, import without browser globals, unsupported
  inputs, dependency closure, provenance and licensing.
- Each consumer pins its own version and can roll back its lock and matching
  theme. Adding a required role or changing a role's meaning breaks the
  contract. Provide an old-to-new mapping in the consuming adapter, migrate
  each product independently and remove the shim after its last usage.
- Keep the template runnable from its own lock. Adopt a released theme
  contract through its public entry point, remove the corresponding duplicate
  role list and keep token generation product-owned. Avoid sibling checkout
  links or regenerating active repositories.
- A theme is a value. A Host can replace it without creating a lifecycle for
  every component. For replaceable features, maintain a small compatible
  application port. The product Host owner keeps packaged restart as the
  fallback until the selected LMU profile demonstrates replacement with
  in-flight work, cleanup, cancellation, recovery and platform policy.
  Follow the [existing composition and extension owners](vision.md).

## Evidence to keep separate

The [private theme experiment](../../experiments/theme-contract/README.md)
checks a packed value contract, two installations and independent styling.
It cannot establish that any renderer is ready. For each claimed component,
check real keyboard and touch use, accessible naming, focus return, RTL,
text scaling, motion, repeated mounts, provider propagation through portals
and cleanup. Check browser hydration, desktop CSP and native builds in their
own Hosts. Use results only for the specific renderer and versions tested.
