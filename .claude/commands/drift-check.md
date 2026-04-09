---
name: drift-check
description: Detect differences between registry intent and generated Azure artifacts.
---

# /drift-check

Compare `.claude/starter/integrations/` and `.claude/manifests/` inputs with the current contents of `.claude/starter/generated/`.

## Detect

- stale generated files
- missing generated outputs
- mismatched template versions
- registry references that no longer resolve
