# Option B Design: Lean Claude Scaffold for Azure ETL Codegen

## 1. Objective

Build a purpose-built Claude Code scaffold for Azure ETL pipelines that generate:

- Azure Logic Apps workflows
- Azure Function Apps code and bindings
- Connector adapters for source systems such as Kyriba and Salesforce
- Mapping and transformation assets
- IaC for deployment through Bicep

This scaffold should optimize for repeatable delivery of enterprise integration pipelines, not general application development. The core pattern is:

`entity config -> scaffold planner -> generator -> validator -> Azure artifacts`

## 2. Why Option B

Your current pain points are consistent with a full no-code integration estate growing without a durable source of truth:

- each new entity or source system requires manual Logic App and Function App setup
- mappings drift after sprint changes
- templates multiply without versioned structure
- architecture grows by accretion instead of by governed scaffold rules

Option B should therefore avoid importing the entire general-purpose harness. Instead it should create a narrower Claude scaffold with:

- a config-first registry for entities, sources, targets, and mappings
- a smaller agent graph focused on ETL generation and validation
- Azure-specific commands, templates, and hooks
- deterministic generated outputs for Logic Apps, Functions, and deployment assets

## 3. System Scope

The scaffold should support these integration patterns:

- REST polling from Kyriba, Salesforce, Intacct, and similar SaaS APIs
- event-driven triggers from webhooks, queues, Event Grid, or Service Bus
- extraction with pagination, retries, auth renewal, and rate-limit handling
- transformation and canonical mapping into a shared integration schema
- delivery to downstream targets such as Snowflake, APIs, storage, or another enterprise app
- operational assets such as dead-letter routing, audit logging, and replay support

## 4. Recommended Architecture

### 4.1 Design Principles

- Entity-agnostic generation: new entities should mostly require config, not handwritten orchestration
- Split orchestration from compute: Logic Apps coordinate; Function Apps handle transformation, enrichment, and reusable connector logic
- Deterministic outputs: generated artifacts should be reproducible from config and templates
- Governed extension points: new connectors and mappings should fit explicit contracts
- Validation before output: schema, mapping, auth, and deployment checks should run before artifacts are accepted

### 4.2 Runtime Topology

```text
Source System
  -> Connector Adapter
  -> Extract Trigger
  -> Logic App Orchestrator
  -> Azure Function Transform/Validate Steps
  -> Target Writer
  -> Audit + Error + Replay Paths
```

Recommended Azure split:

- Logic Apps:
  - scheduling and event triggers
  - workflow branching and retries
  - connector invocation and orchestration
  - exception routing and notifications
- Function Apps:
  - pagination helpers
  - auth token management
  - payload normalization
  - field mapping and validation
  - custom business rules
  - target-specific load logic when Logic Apps expressions become too complex

## 5. Claude Scaffold Topology

Option B should use a leaner scaffold than the full GAN harness.

### 5.1 Agents

Use 4 agents instead of the original 7:

- `pipeline-planner`
  - reads entity registry and project manifest
  - selects scaffold templates and generation plan
- `pipeline-generator`
  - generates Logic Apps, Function Apps, mappings, tests, and IaC
- `data-validator`
  - validates contracts, field mappings, schemas, and golden test cases
- `deployment-reviewer`
  - validates Bicep, app settings, identities, secrets references, and deployment completeness

This keeps the useful generator/evaluator separation, but with lower orchestration overhead than the original harness.

### 5.2 Commands

Recommended command surface:

- `/init-azure-etl`
  - bootstrap the lean scaffold into a target repo
- `/register-entity`
  - create a new entity config from a template
- `/generate-pipeline`
  - generate artifacts for one entity or integration flow
- `/validate-pipeline`
  - run schema, mapping, and contract validation
- `/deploy-azure`
  - generate or validate deployment package
- `/sync-connectors`
  - add or refresh connector templates
- `/drift-check`
  - compare generated assets against config and template versions

### 5.3 Hooks

Recommended hooks:

- mapping schema validation
- Logic App workflow JSON schema validation
- Function App `function.json` and `host.json` validation
- Bicep lint and parameter completeness checks
- secrets and connection-reference checks
- naming convention and directory-scope enforcement

## 6. Config-Driven Registry

This is the center of the design. Every generated asset should derive from config under version control.

### 6.1 Registry Structure

```text
integrations/
  connectors/
    kyriba.yml
    salesforce.yml
    intacct.yml
  entities/
    company.yml
    bank-account.yml
    third-party.yml
  mappings/
    company-to-canonical.yml
    bank-account-to-canonical.yml
  targets/
    snowflake.yml
    api.yml
```

### 6.2 Entity Config Contract

Each entity config should define:

- source system
- source endpoint or event type
- extraction mode: `poll`, `webhook`, `queue`, `event_grid`
- auth profile reference
- pagination strategy
- rate-limit policy
- canonical schema reference
- mapping reference
- target reference
- trigger cadence or event subscription
- error handling and replay settings
- deployment tier and environment overrides

Example:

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
orchestration:
  trigger: recurrence
  interval: 15m
ops:
  dead_letter_queue: sbq-etl-dead-letter
  replay_supported: true
```

### 6.3 Connector Template Contract

Each connector template should encapsulate:

- auth type: OAuth2, client credentials, API key, signed requests
- token refresh flow
- pagination rules
- retry policy
- throttling behavior
- common error code mapping
- sample payloads
- test fixtures

This is critical for Kyriba and Salesforce, where auth and pagination behavior are part of the scaffold, not ad hoc code.

## 7. Generated Project Structure

```text
.claude/
  agents/
  commands/
  hooks/
  templates/
  settings.json
scaffold/
  manifests/
    azure-etl-manifest.json
  schemas/
    entity.schema.json
    connector.schema.json
    mapping.schema.json
integrations/
  connectors/
  entities/
  mappings/
  targets/
generated/
  logic-apps/
  function-apps/
  bicep/
  apim/
shared/
  canonical-models/
  fixtures/
  policies/
tests/
  contract/
  mappings/
  golden/
docs/
  architecture.md
  connector-guide.md
  operating-model.md
```

## 8. Generation Model

### 8.1 Pipeline Synthesis Flow

```text
entity config
  -> planner selects templates
  -> generator expands Logic App orchestration
  -> generator expands Function App handlers
  -> generator emits app settings and bindings
  -> validator checks schema and mapping coverage
  -> deployment reviewer checks IaC completeness
  -> generated artifacts committed
```

### 8.2 Artifact Rules

For each entity pipeline, generate:

- `workflow.json` for Logic App orchestration
- one or more Azure Functions for extract, transform, validate, or load helpers
- `function.json` bindings where needed
- source and target connector config
- test fixtures and golden payloads
- Bicep modules and parameter files
- optional APIM policy/config if an API façade is required

### 8.3 Decision Rule for Logic App vs Function App

Use Logic Apps when the step is:

- declarative orchestration
- branching, retry, scheduling, or callback handling
- built from native connectors with minimal shaping

Use Function Apps when the step requires:

- complex mapping logic
- reusable extraction helpers
- canonical model normalization
- custom deduplication or idempotency logic
- payload chunking or batch shaping
- target-specific loaders that exceed Logic App expression maintainability

## 9. Validation Strategy

Option B still needs quality gates, but they should be ETL-specific.

### 9.1 Pre-Generation Validation

- entity config schema valid
- referenced connector exists
- mapping file covers all required canonical fields
- target config compatible with load pattern

### 9.2 Post-Generation Validation

- Logic App JSON valid against expected schema
- Function App project builds
- generated bindings match code entry points
- Bicep compiles
- app settings and Key Vault references resolved structurally
- test fixtures match declared schemas

### 9.3 Functional Verification

Prefer contract-style verification over UI-heavy evaluation:

- mocked source API replay tests
- golden input to canonical output tests
- connector auth and pagination tests
- load contract tests for Snowflake or downstream APIs
- workflow simulation for failure, retry, and dead-letter behavior

Playwright is not central here unless you later add a configuration UI.

## 10. Recommended Scaffold Templates

Templates should be first-class assets, not generated ad hoc.

Template families:

- `logic-app-recurrence-pull`
- `logic-app-webhook-ingest`
- `logic-app-queue-consumer`
- `function-extract-rest`
- `function-transform-canonical`
- `function-load-snowflake`
- `function-load-rest`
- `bicep-function-app`
- `bicep-logic-app-standard`
- `bicep-observability`

Each template should expose a small parameter surface and be expanded by config merge, not free-form prompting.

## 11. Bootstrap Design for `/init-azure-etl`

`/init-azure-etl` should ask only for:

- project name
- source systems to enable
- target systems to enable
- runtime preference: Logic Apps Consumption, Logic Apps Standard, or mixed
- Function App language: Python or TypeScript
- deployment model: Bicep only or Bicep + APIM
- verification mode: mock-first or live-sandbox connectors

Then it should generate:

- `.claude/` lean plugin scaffold
- integration registry folders
- starter connector configs
- starter canonical schema
- sample entity configs for Company and Bank Account
- generated example pipeline for one source and one target
- test fixtures and validation scripts

## 12. Suggested Plugin Integration

From your original harness, keep only the plugins that directly help this narrower scaffold:

- `context7`
  - for current Azure SDK and Logic App schema references
- `security-guidance`
  - for secrets, auth flow, and unsafe config patterns
- `code-review`
  - for generated artifact review
- `commit-commands`
  - for controlled generation commits

Optional:

- `superpowers`
  - useful for debugging generation failures, but no longer the core architecture

Avoid making frontend-design or Playwright-heavy workflows central to Option B.

## 13. Migration Path from Your Existing Harness Repo

Do not fork the full general-purpose scaffold as-is. Instead:

1. Reuse the plugin packaging pattern:
   - `.claude/.claude-plugin/plugin.json`
   - `.claude/agents/`
   - `.claude/commands/`
   - `.claude/hooks/`
   - `.claude/settings.json`
2. Replace general app lifecycle commands with Azure ETL commands
3. Replace UI design evaluation with config and contract validation
4. Replace generic stack manifest with an Azure ETL manifest
5. Keep a reduced generator/evaluator split for artifact correctness

This gives you continuity with your current repo while avoiding architectural bloat.

## 14. First Implementation Slice

The best first slice is narrow and demonstrable:

- sources: Salesforce and Kyriba
- targets: Snowflake
- entities: Company and Bank Account
- trigger modes: recurrence poll and webhook
- generated outputs:
  - Logic App workflow
  - Python Function App transform/load helpers
  - Bicep deployment
  - mapping tests

This slice is enough to prove the scaffold pattern before adding more entities and connectors.

## 15. Recommendation

Build Option B as a new lean Claude plugin scaffold that borrows the packaging and command conventions from `claude_harness_eng_v1`, but not its full autonomous app-building workflow.

The center of gravity should be:

- config registry
- Azure template library
- pipeline generator
- ETL validator
- deployment reviewer

That is the right design for a repeatable enterprise migration platform where the work is mainly integration orchestration, transformation, and governed deployment rather than broad product application development.
