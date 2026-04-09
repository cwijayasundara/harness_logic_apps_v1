---
name: sync-connectors
description: Add or refresh connector templates for source systems.
---

# /sync-connectors

Synchronize connector profiles under `.claude/starter/integrations/connectors/`.

## Responsibilities

- List all registered connectors and their current config versions
- Add a new connector profile from a built-in template or from scratch
- Refresh auth, pagination, and resilience settings for an existing connector
- Re-validate connector configs against `.claude/schemas/connector.schema.json`
- Update sample payloads in `.claude/starter/shared/fixtures/`

## Inputs

- connector id (for targeted sync) or `all`
- optional: new auth credentials profile
- optional: updated pagination strategy

## Guardrails

- never overwrite connector configs without showing a diff first
- validate against connector schema after any change
- update linked entity configs if connector id changes
