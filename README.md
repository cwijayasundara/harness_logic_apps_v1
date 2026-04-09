# Azure ETL Scaffold for Claude Code

A config-driven Claude Code plugin that generates Azure Logic Apps, Function Apps, and Bicep deployment assets for enterprise ETL pipelines.

Inspired by [claude_harness_eng_v1](https://github.com/cwijayasundara/claude_harness_eng_v1), narrowed to a repeatable integration codegen workflow instead of general-purpose application development.

## What It Does

You define **what** to integrate (entities, connectors, mappings, targets, procedures) in YAML config files. The scaffold generates **how** — Logic App workflows, Python Function Apps, stored procedures, Bicep IaC, and test fixtures — deterministically from those configs.

## Architecture

### Scaffold Design Overview

```
 ┌─────────────────────────────────────────────────────────────────────────┐
 │                            USER COMMANDS                                │
 │  /register-entity  /generate-pipeline  /validate-pipeline  /deploy-azure│
 └────────────────────────────────┬────────────────────────────────────────┘
                                  │
                                  v
 ┌─────────────────────── AGENT PIPELINE ─────────────────────────────────┐
 │                                                                         │
 │  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────────────┐  │
 │  │ Pipeline │───>│ Pipeline │───>│  Data    │───>│   Deployment     │  │
 │  │ Planner  │    │Generator │    │Validator │    │   Reviewer       │  │
 │  └────┬─────┘    └────┬─────┘    └────┬─────┘    └──────────────────┘  │
 │       │               │               │                                 │
 └───────┼───────────────┼───────────────┼─────────────────────────────────┘
         │ reads         │ expands       │ validates against
         v               v               v
 ┌───────────────┐ ┌───────────┐ ┌──────────────────────────────────────┐
 │  CONFIG       │ │ TEMPLATES │ │  SCHEMA CONTRACTS (.claude/schemas/) │
 │  REGISTRY     │ │ (.claude/ │ │                                      │
 │  (.claude/    │ │ templates)│ │  entity.schema.json                  │
 │  starter/     │ │           │ │  connector.schema.json               │
 │  integrations)│ │  LA pull  │ │  mapping.schema.json                 │
 │               │ │  Fn xform │ │  procedure.schema.json               │
 │  entities/    │ │  Fn load  │ └──────────────────────────────────────┘
 │  connectors/  │ │  SP merge │
 │  mappings/    │ │  DDL stg  │
 │  procedures/  │ │  DDL dest │
 │  targets/     │ └───────────┘
 └───────────────┘
         :                               ┌─────────────────────────────┐
         : validated by                  │  GENERATED ARTIFACTS        │
         v                               │  (.claude/starter/generated)│
 ┌───────────────────────────────┐       │                             │
 │  QUALITY GATES (hooks/)       │       │  logic-apps/   workflow.json│
 │  PostToolUse on Edit/Write    │<......│  function-apps/ *.py *.json │
 │                               │       │  procedures/   *.sql        │
 │  validate-registry.js         │       │  bicep/        main.bicep   │
 │    Schema validation          │       └─────────────────────────────┘
 │  check-generated-drift.js     │
 │    Staleness detection        │       ┌─────────────────────────────┐
 └───────────────────────────────┘       │  VERIFICATION (tests/)      │
                                         │                             │
                                         │  golden/     Expected output│
                                         │  contract/   Fixture-schema │
                                         │  fixtures/   Sample payload │
                                         └─────────────────────────────┘
```

### Pipeline Synthesis Flow

```
 ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
 │  Entity  │    │ Planner  │    │Generator │    │Validator │    │Deployment│    │Generated │
 │  Config  │───>│ selects  │───>│ expands  │───>│ checks   │───>│ Reviewer │───>│Artifacts │
 │          │    │templates │    │artifacts │    │ schemas  │    │checks IaC│    │committed │
 └──────────┘    └──────────┘    └──────────┘    └──────────┘    └──────────┘    └──────────┘
```

### Azure Runtime Topology

```
 SOURCE SYSTEMS              AZURE RUNTIME                          TARGET SYSTEMS
 ──────────────              ─────────────                          ──────────────

 ┌────────────┐     ┌──────────────────────────────────────┐     ┌──────────────────┐
 │            │     │                                      │     │                  │
 │ Salesforce │────>│  ┌───────────┐    ┌───────────────┐  │     │  Snowflake       │
 │            │     │  │ Logic App │    │ Function App  │  │     │                  │
 └────────────┘     │  │           │───>│   Extract     │  │     │  ┌────────────┐  │
                    │  │Orchestrate│    │ Auth, Paginate│  │     │  │  Staging   │  │
 ┌────────────┐     │  │ Trigger   │    └───────┬───────┘  │     │  │ STG_*      │  │
 │            │     │  │ Retry     │            │          │     │  └─────┬──────┘  │
 │   Kyriba   │────>│  │ Branch    │    ┌───────v───────┐  │     │        │         │
 │            │     │  │ Route err │    │ Function App  │  │     │  ┌─────v──────┐  │
 └────────────┘     │  └─────┬─────┘    │  Transform   │  │     │  │  Stored    │  │
                    │        :          │ Map, Validate │  │     │  │  Procedure │  │
                    │        :          └───────┬───────┘  │     │  │ SP_MERGE_* │  │
                    │        : errors           │          │     │  └─────┬──────┘  │
                    │  ┌─────v─────┐    ┌───────v───────┐  │     │        │         │
                    │  │  Service  │    │ Function App  │  │────>│  ┌─────v──────┐  │
                    │  │   Bus     │    │    Load       │  │     │  │Destination │  │
                    │  │Dead Letter│    │ Batch, Write  │  │     │  │  RAW.*     │  │
                    │  └───────────┘    └───────────────┘  │     │  └────────────┘  │
                    │                                      │     │                  │
                    │  ┌───────────┐                       │     └──────────────────┘
                    │  │ Key Vault │ secrets                │
                    │  └───────────┘                       │
                    └──────────────────────────────────────┘
```

### Hook Execution Model

```
 User/Claude          Edit/Write Tool      validate-registry.js    check-generated-drift.js
      │                     │                       │                        │
      │   Modify file       │                       │                        │
      │────────────────────>│                       │                        │
      │                     │  PostToolUse trigger  │                        │
      │                     │──────────────────────>│                        │
      │                     │                       │  Parse YAML configs    │
      │                     │                       │  Validate vs schemas   │
      │                     │                       │                        │
      │                     │    [if fails]         │                        │
      │                     │<──── exit(1) + errors │                        │
      │                     │                       │                        │
      │                     │    [if passes]        │                        │
      │                     │<──── exit(0)          │                        │
      │                     │                       │                        │
      │                     │  PostToolUse trigger  │                        │
      │                     │───────────────────────────────────────────────>│
      │                     │                       │   Compare configs vs   │
      │                     │                       │   generated outputs    │
      │                     │                       │   Check stale/missing  │
      │                     │<──────────────────────────── exit(0) + warnings│
      │                     │                       │                        │
      │  Operation complete │                       │                        │
      │<────────────────────│                       │                        │
```

### Runtime Split Decision Rules

```
                  What does the step do?
                          │
          ┌───────────────┼───────────────────┬─────────────────┐
          │               │                   │                 │
          v               v                   v                 v
  ┌───────────────┐ ┌──────────────┐ ┌────────────────┐ ┌────────────┐
  │  LOGIC APP    │ │ FUNCTION APP │ │    STORED       │ │   BICEP    │
  │               │ │              │ │   PROCEDURE     │ │            │
  │ - Scheduling  │ │ - Complex    │ │                 │ │ - Resource │
  │ - Triggers    │ │   mapping    │ │ - DDL (staging  │ │   provision│
  │ - Retries     │ │ - Normalize  │ │   + destination)│ │ - Identity │
  │ - Branching   │ │ - Paginate   │ │ - MERGE upsert  │ │ - Key Vault│
  │ - Orchestrate │ │ - Auth mgmt  │ │ - Grants        │ │ - Service  │
  │ - Callbacks   │ │ - Batch shape│ │ - Audit hooks   │ │   Bus      │
  │ - Error route │ │ - Deduplicate│ │ - Soft delete   │ │ - App      │
  │               │ │              │ │                 │ │   settings │
  └───────────────┘ └──────────────┘ └────────────────┘ └────────────┘
```

### Runtime Split

| Layer | Technology | Responsibility |
|-------|-----------|----------------|
| Orchestration | Azure Logic Apps | Scheduling, triggers, retries, branching, error routing |
| Compute | Azure Function Apps (Python) | Extraction, transformation, validation, loading |
| Database | Stored Procedures (Snowflake SQL) | Staging DDL, destination DDL, MERGE procs, grants, audit hooks |
| Infrastructure | Bicep | Resource provisioning, identities, Key Vault, Service Bus |

## Installation

### As a Claude Code Plugin

```bash
# From your target project directory:
claude plugin add /path/to/this/repo
```

### Standalone Setup

```bash
git clone <this-repo-url>
cd harness_logic_apps_v1
```

No `npm install` required. All hooks use pure Node.js with zero external dependencies, matching the [reference harness](https://github.com/cwijayasundara/claude_harness_eng_v1) convention.

## Quick Start

### 1. Initialize the scaffold

```
/init-azure-etl
```

Prompts for project name, source/target systems, runtime mode, and language preference. Generates the full scaffold structure.

### 2. Register an entity

```
/register-entity
```

Creates a new entity config under `.claude/starter/integrations/entities/`. Each entity defines its source, extraction mode, mapping, target, trigger cadence, and error handling.

Example entity config (`entities/company.yml`):

```yaml
id: company
source: salesforce
extract:
  mode: poll
  endpoint: /services/data/v61.0/sobjects/Account
  pagination: nextRecordsUrl
  watermark_field: SystemModstamp
transform:
  mapping: mappings/company-to-canonical.yml
  function_profile: standard-transform
load:
  target: snowflake-company
  procedure: procedures/company-merge.yml    # optional — generates stored procs
orchestration:
  trigger: recurrence
  interval: 15m
ops:
  dead_letter_queue: sbq-etl-dead-letter
  replay_supported: true
```

### 3. Generate pipeline artifacts

```
/generate-pipeline
```

Generates for one entity or all:
- Logic App `workflow.json` with extract/transform/load chain, error branching, and dead-letter routing
- Python Function App with field mapping, canonical validation, and ETL metadata
- `function.json` bindings
- Stored procedures: staging table DDL, destination table DDL, and MERGE proc with grants and audit hooks
- Bicep module with Function App, Logic App, managed identity, Key Vault references, and Service Bus

### 4. Validate

```
/validate-pipeline
```

Runs schema validation on all registry configs, checks mapping coverage, and verifies generated artifact structure.

### 5. Check for drift

```
/drift-check
```

Compares registry configs against generated outputs. Detects stale generated files, missing outputs, and orphaned artifacts.

### 6. Deploy

```
/deploy-azure
```

Validates Bicep, parameters, identities, and connection references before deployment. Does not deploy without explicit user instruction.

### 7. Sync connectors

```
/sync-connectors
```

Add or refresh connector profiles (auth, pagination, resilience settings) for source systems.

## Project Structure

```
.claude/
  agents/                        # 4 specialized agents (see individual files for responsibilities)
    pipeline-planner.md
    pipeline-generator.md
    data-validator.md
    deployment-reviewer.md
  commands/                      # 7 slash commands (see above)
  hooks/                         # PostToolUse validation hooks
    validate-registry.js         #   YAML + JSON Schema validation on every edit
    check-generated-drift.js     #   config-vs-generated staleness detection
  templates/                     # Deterministic generation templates
    logic-app-recurrence-pull.json
    function-transform-canonical.py
    function-load-snowflake.py
    procedure-snowflake-merge.sql
    staging-table-ddl.sql
    destination-table-ddl.sql
  schemas/                       # JSON Schemas for config contracts
    entity.schema.json
    connector.schema.json
    mapping.schema.json
    procedure.schema.json
  manifests/
    azure-etl-manifest.json      # Project manifest with entity tracking
  docs/
    architecture.md
    connector-guide.md
    operating-model.md
  starter/                       # Starter examples (Company + Bank Account)
    integrations/
      connectors/                # Source system profiles (Salesforce, Kyriba)
      entities/                  # Entity definitions
      mappings/                  # Field mapping configs
      procedures/                # Stored procedure definitions (merge, DDL)
      targets/                   # Target profiles (Snowflake)
    generated/
      logic-apps/                # Generated Logic App workflows
      function-apps/             # Generated Python Function Apps
      procedures/                # Generated SQL (staging DDL, destination DDL, merge procs)
      bicep/                     # Generated Bicep IaC
    shared/
      canonical-models/          # Canonical JSON Schemas
      fixtures/                  # Sample source payloads
    tests/
      contract/                  # Fixture -> mapping -> schema contracts
      golden/                    # Expected transformation outputs
```

## Config-Driven Registry

Everything generated derives from config files under version control.

### Entity Config

Defines what to extract, how to transform it, where to load it, and how to orchestrate it. See `.claude/schemas/entity.schema.json` for the full contract.

### Connector Config

Captures reusable source-system behavior: auth strategy, pagination, retry policy, rate limiting, and sample payloads. See `.claude/schemas/connector.schema.json`.

### Mapping Config

Defines field-level source-to-canonical mappings with required field validation. See `.claude/schemas/mapping.schema.json`.

### Procedure Config

Defines stored procedure contracts: target database, staging/destination tables, merge keys, column definitions (name + type + nullable), pre/post hooks (SQL), soft delete settings, and role grants. See `.claude/schemas/procedure.schema.json`.

Example (`procedures/company-merge.yml`):

```yaml
id: company-merge
target_db: snowflake
staging_table: STAGING.STG_COMPANY
destination_table: RAW.COMPANY
merge_key:
  - company_id
columns:
  - name: company_id
    type: VARCHAR(50)
    nullable: false
  - name: company_name
    type: VARCHAR(255)
    nullable: false
  - name: last_modified_at
    type: TIMESTAMP_NTZ
    nullable: false
pre_hooks:
  - "TRUNCATE TABLE IF EXISTS STAGING.STG_COMPANY"
post_hooks:
  - "INSERT INTO AUDIT.ETL_LOG (...) SELECT ..."
soft_delete:
  enabled: true
  column: _etl_is_deleted
  value: "TRUE"
grants:
  - role: ETL_READER
    privileges: SELECT
  - role: ETL_WRITER
    privileges: SELECT,INSERT,UPDATE
```

Generated output per entity (when `load.procedure` is set):
- `staging_ddl.sql` — transient staging table with ETL batch columns
- `destination_ddl.sql` — destination table with ETL audit columns
- `merge_proc.sql` — MERGE procedure with pre/post hooks and grants

### Target Config

Defines destination profiles (e.g., Snowflake table, write mode, batch size, idempotency key).

## Validation Hooks

Two hooks run automatically on every file edit/write in Claude Code:

1. **Registry validation** — Parses all YAML configs and validates against JSON Schemas. Blocks on errors.
2. **Drift detection** — Compares entity configs against generated outputs. Warns on stale or missing artifacts.

Run manually:

```bash
node .claude/hooks/validate-registry.js    # Schema validation
node .claude/hooks/check-generated-drift.js # Staleness detection
```

## Starter Examples

The scaffold ships with two complete entity flows:

| Entity | Source | Extract Mode | Target | Trigger |
|--------|--------|-------------|--------|---------|
| Company | Salesforce | Poll (REST) | Snowflake | Recurrence (15m) |
| Bank Account | Kyriba | Webhook | Snowflake | Event Grid |

Company has full generated outputs (Logic App, Function App, Stored Procedures, Bicep). Bank Account has config only — generate it with `/generate-pipeline` to see the scaffold in action.

## Design Rationale

See `option-b-azure-scaffold-design.md` for the full design document, including:

- Why this scaffold exists (pain points with manual no-code setup)
- Option A (extend existing harness) vs Option B (lean purpose-built scaffold)
- Runtime topology and Logic App vs Function App decision rules
- Validation strategy and contract-based testing approach
- Template families and generation model
