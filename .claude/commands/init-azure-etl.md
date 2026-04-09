---
name: init-azure-etl
description: Bootstrap the lean Azure ETL scaffold for Logic Apps and Function Apps.
---

# /init-azure-etl

Initialize a repo for config-driven Azure ETL generation.

## Ask For

1. Project name
2. Source systems to enable first
3. Target systems to enable first
4. Runtime mode: `logic-apps-standard`, `logic-apps-consumption`, or `mixed`
5. Function language: `python` or `typescript`
6. Deployment mode: `bicep` or `bicep+apim`
7. Verification mode: `mock-first` or `live-sandbox`

## Then Create

- `.claude/` scaffold files
- `.claude/manifests/azure-etl-manifest.json`
- starter registry files under `.claude/starter/integrations/`
- starter canonical models and fixtures
- one sample generated pipeline

## Success Criteria

- repo has a valid Azure ETL manifest
- at least one source, target, entity, and mapping are registered
- one sample pipeline exists in `.claude/starter/generated/`
