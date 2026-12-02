---
name: docs-authoring
description: Create and maintain UI Foundation documentation using the portable Docs Protocol layout.
---

# Documentation authoring

Protocol declaration: agent-teams.docs-protocol/v1.

Read the local `docs.config.yaml` and data-only authority before changing docs.
Use `pnpm docs:info` and select the registered index, architecture or study type.
Search before creating a competing source with `pnpm docs:find -- --text QUERY`.
Preview new-document creation with `pnpm docs:new -- --type TYPE --id ID --title "TITLE" --owner ui/maintainers --summary "SUMMARY" --dry-run`.
Review the actual plan, then use the identical arguments with `--apply --expect sha256:PLAN_DIGEST_FROM_PREVIEW`.
Follow the returned manual index link; never overwrite an existing document or hand-edit mutation receipts. Use `pnpm docs:context` and `pnpm docs:protocol:check`.
Existing accepted architectural ownership, semantic checks and managed admission remain separate.
