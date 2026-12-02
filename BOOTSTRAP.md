# Repository bootstrap and documentation adoption

Status: architecture-only initial documentation; production bootstrap and
managed Docs Protocol admission are pending. The owner selected this repository
boundary on 2026-12-02. Do not infer a qualified library or service from this
checkpoint.

## Canonical routes

- [Organization admission](https://github.com/agent-teams-ai/.github/blob/main/docs/repository-admission.md#new-repository-bootstrap)
- [Docs admission contract](https://github.com/agent-teams-ai/.github/blob/main/docs/repository-admission.md#admission-contract)
- [Cohort registry](https://github.com/agent-teams-ai/.github/blob/main/governance/docs-qualified-cohorts.json)
- [Central Docs policy](https://github.com/agent-teams-ai/.github/blob/main/governance/docs-protocol-policy-v2.json)
- [Engineering Quality Standard](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md)
- [Immutable FMS v1.1](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/feature-module-standard/v1.1.md)
- [Get Modular consumer guidance](https://github.com/agent-teams-ai/get-modular/blob/main/docs/guides/consumer-quickstart.md)
- [Foundation consumer adoption](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/development/consumer-adoption.md)

Reference implementations: [Sync Foundation](https://github.com/agent-teams-ai/sync-foundation/blob/main/BOOTSTRAP.md)
for independent reusable library admission; [Identity](https://github.com/agent-teams-ai/identity/blob/main/BOOTSTRAP.md)
for owner-local source/contract boundaries. Read their current status; do not
copy old pins or unrelated backend dependencies into a frontend library.

## Docs Protocol admission — current observation (2026-12-02)

This is an intended organization-owned Docs consumer. No managed consumer
profile, package install, lockfile, trusted caller, qualification or required
check has been installed. Central admission remains pending. At the observed
central registry revision, the sole RECOMMENDED cohort is
`docs-2026-10-03-stable31` (Docs 0.6.2, adapter 0.3.2, Foundation 1.7.2).
The newer qualified generation-3 cohort
`docs-2026-11-29-orchestrator-v6` (Docs 0.7.0, adapter 0.9.0,
Foundation 4.2.1) is not RECOMMENDED and has an exact canary repository
allowlist that does not contain `ui-foundation`. Qualification of another
repository does not admit this one. Do not install an old or unqualified
cohort merely to mark bootstrap complete. Refresh the registry, live
workflow/source binding and policy compatibility before selection. This
observation is not an authoritative version pin or a release decision.

The exact new-consumer onboarding is tracked in [Central #515](https://github.com/agent-teams-ai/.github/issues/515). The 0.6.2 recommended cohort workflow blob differs from current Central main; the newer 0.7.0 cohort matches the current workflow but is not eligible for this repository. See the existing generation-2 compatibility issue [#477](https://github.com/agent-teams-ai/.github/issues/477). No install or central admission is claimed.

Follow the existing owner route:
1. Classify/register the exact repository ID as a pending Docs consumer
   through Central's existing admission workflow. Select an eligible current
   recommended compatible cohort; newer qualification alone is insufficient.
2. Review exact packages, native runtime/manager, registry integrity and
   approved reusable workflow revision; create strict owner/type/path schema,
   templates and reachability rules for this repository's actual documents.
3. Install exact cohort packages development-only with scripts disabled;
   retain a genuine generated native lock. Use published integration check,
   plan, reviewed digest-bound apply and post-apply check. Never copy
   another repository's managed state, qualification receipts or caller pin.
4. Use the resulting Docs authoring route for indexing, search/context,
   safe create/edit and validation; wire the fixed `pnpm docs:protocol:check`
   command and actual positive/negative profile fixtures and inputless
   trusted caller. Verify the genuine consumer and central checks.
5. Record default-branch exact-head evidence, bind admission and install/read
   back the real required check through the owner-controlled route. Until then
   keep status pending; do not silently report documentation as qualified.

If policy promotion or the current trusted source is not ready, retain this
documentation-only state and route the dependency to Central/Engineering
Foundation instead of introducing a second Docs engine or bypass.

## First production admission

Select a real bounded first capability, its public contract and independent
fixture consumers, then the exact compatible FMS/CMS/Engineering Foundation
profile, toolchain and native package-manager lock using the organization
admission route. TypeScript JavaScript-runtime source follows the current
organization strict TypeScript 7+ policy. No placeholder packages or
ceremonial architecture layers; no blanket install of the backend catalog.
Separate public independently consumed contracts from implementations at the
actual public boundary. Build/pack/install, conformance, native renderer or
client-target evidence as appropriate, complete quality checks, owner identity
and required CI are separate evidence from documentation initialization.
