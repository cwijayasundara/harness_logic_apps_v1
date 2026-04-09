---
name: deploy-azure
description: Prepare or validate deployment assets for Azure ETL pipelines.
---

# /deploy-azure

Prepare deployment artifacts for the selected environment.

## Responsibilities

- validate generated Bicep and parameters
- ensure identities, app settings, and connection references are present
- summarize required Azure resources before deployment

## Non-Goals

- do not apply live production deployment changes without explicit user instruction
