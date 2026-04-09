# Azure ETL Scaffold Architecture

This scaffold is a narrow Claude Code plugin for enterprise integration generation on Azure.

## Core Flow

`connector config -> entity config -> mapping + procedure -> generator -> Logic Apps + Function Apps + Stored Procedures + Bicep`

## Runtime Split

- Logic Apps own orchestration, retries, branching, and trigger management
- Function Apps own extraction helpers, transformation, validation, and reusable load logic
- Stored Procedures own staging-to-destination merge, DDL, grants, and audit hooks in the target database

## Infrastructure

- Bicep owns resource provisioning, managed identities, Key Vault references, and Service Bus queues

## Governance

- registry files under `.claude/starter/integrations/` are the source of truth
- generated files under `.claude/starter/generated/` should be reproducible
- schemas under `.claude/schemas/` gate config quality
- hooks run on every Edit/Write with zero external dependencies
