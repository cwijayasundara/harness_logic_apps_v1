---
name: validate-pipeline
description: Validate ETL configs and generated Azure artifacts.
---

# /validate-pipeline

Run config and artifact validation for Azure ETL pipelines.

## Checks

- connector schema validation
- entity schema validation
- mapping coverage validation
- procedure schema validation
- generated Logic App JSON structure
- Function App metadata structure
- Bicep structural completeness
- stored procedure SQL structure (staging DDL, destination DDL, merge proc)
- procedure column alignment with canonical model fields

## Report

Return failures with file path, contract, and specific missing fields.
