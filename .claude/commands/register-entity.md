---
name: register-entity
description: Add a new ETL entity definition and link it to connector, mapping, and target configs.
---

# /register-entity

Create a new entity contract under `.claude/starter/integrations/entities/`.

## Required Inputs

- entity id
- source connector
- extraction mode
- source endpoint or event type
- mapping file
- target profile
- trigger strategy
- replay and dead-letter policy

## Output

- new entity config
- linked mapping stub if missing
- validation summary against `.claude/schemas/entity.schema.json`
