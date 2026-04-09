---
name: generate-pipeline
description: Generate Logic App, Function App, and Bicep assets for an ETL pipeline.
---

# /generate-pipeline

Generate pipeline artifacts for one entity or one source-to-target flow.

## Inputs

- entity id or integration id
- environment
- generation scope: `logic-app`, `functions`, `bicep`, `procedures`, or `all`

## Output Targets

- `.claude/starter/generated/logic-apps/<entity>/workflow.json`
- `.claude/starter/generated/function-apps/<entity>/`
- `.claude/starter/generated/bicep/<entity>/`
- `.claude/starter/generated/procedures/<entity>/` (staging DDL, destination DDL, merge proc)
- contract fixtures under `.claude/starter/tests/`

## Guardrails

- fail if registry inputs are invalid
- fail if required canonical fields are not mapped
- emit deterministic file names and metadata
