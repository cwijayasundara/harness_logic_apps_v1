# Azure ETL Scaffold

Lean Claude scaffold for Azure Logic Apps and Function Apps ETL generation.

## Where To Look

- Architecture: `.claude/docs/architecture.md`
- Design rationale: `option-b-azure-scaffold-design.md`
- Azure ETL manifest: `.claude/manifests/azure-etl-manifest.json`
- Schemas: `.claude/schemas/`
- Starter registry: `.claude/starter/integrations/`
- Starter generated outputs: `.claude/starter/generated/` (logic-apps, function-apps, procedures, bicep)
- Starter contracts and fixtures: `.claude/starter/tests/` and `.claude/starter/shared/fixtures/`

## Primary Commands

- `/init-azure-etl`
- `/register-entity`
- `/generate-pipeline`
- `/validate-pipeline`
- `/deploy-azure`
- `/drift-check`
- `/sync-connectors`
