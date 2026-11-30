---
name: axl-cleanup
description: >-
  Tear down Genesys Cloud objects created during a single AXL session: unpack an axl-capsule archive,
  inventory flows, bot flows, Data Actions, knowledge bases/sources, and AVAs into spec-objects.md,
  confirm removal with the facilitator, then delete only what they approve. Use after an AXL workshop,
  when cleaning a CX Activate or lab org, or when asked for AXL cleanup, org teardown, or capsule-based
  session removal.
disable-model-invocation: true
---

# AXL Cleanup (project install)

Resolve `<SkillDir>` as the **repository root** (parent of `scripts/` and `references/`), or as:

`../../` relative to this file (i.e. `AXL Cleanup/` when this repo is open as the workspace).

Follow the root [SKILL.md](../../SKILL.md) for the full workflow.