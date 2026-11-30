# axl-cleanup

Cursor **Agent Skill** for tearing down Genesys Cloud objects created during a single **AXL (AI Agent eXperience Lab)** session.

**Version:** 1.0.0

## What it does

1. **Extract** an **axl-capsule** archive (`.tar.gz` / `.tgz` / `.gz` / `.zip`) — the agent asks for the file name.
2. **Inventory** session-created assets into `spec-objects.md`: AVAs, Data Actions, knowledge bases/sources, bot flows, inbound flows, and optional post-review artifacts.
3. **Confirm** with the facilitator what to remove from the org, including an **All recommended** option.
4. **Clear references** — edit the AVA out of any reusable Architect flow that points at it (export → diff → import).
5. **Delete** only approved objects in a safe dependency order, with plan-before-apply and verification.

Expect most runs to end **partial**: AVAs have no delete verb on the Platform API (`405`), so the
facilitator finishes that one in the Admin UI.

Nothing is removed from a Genesys org until the facilitator explicitly approves rows in `spec-objects.md`.

## Requirements

- [Node.js](https://nodejs.org) 18+ (`extract-capsule.mjs`, `inventory-capsule.mjs`)
- **AVA harness MCP** (Genesys OAuth + `AVA_HABITAT`) for `list_resources` cross-checks
- Platform API scopes for deletes (Architect flows, Data Actions, knowledge, assistants) — see [references/deletion-order.md](references/deletion-order.md)
- Sibling skills (not bundled): `axl-capsule`, `axl-gc-functions`, `ava-bot-flow-builder`, `axl-lab-facilitator` / `ava-*` as needed

## Quick start

### Install the skill

See [INSTALL.md](INSTALL.md) for Cursor, Claude Code, and project-scoped setup.

### Run in Cursor

Invoke by name or say:

> Use **axl-cleanup** on `my-axl-capsule.tar.gz`

### Scripts (optional)

```bash
# Extract capsule archive
node scripts/extract-capsule.mjs --archive path/to/capsule.tar.gz --dest ./work/capsule --verify

# JSON inventory from extracted root
node scripts/inventory-capsule.mjs --root ./work/capsule > inventory.json
```

The agent normally runs these during the skill workflow; you do not need to run them by hand.

## Workflow overview

```mermaid
flowchart LR
  archive["Capsule .tar.gz / .gz / .zip"] --> extract["extract-capsule.mjs"]
  extract --> invent["inventory + dependency tracking + drift check"]
  invent --> spec["spec-objects.md"]
  spec --> review["Facilitator: All recommended or subset"]
  review --> refs["Clear flow references"]
  refs --> delete["Delete in dependency order"]
  delete --> report["cleanup-results.md + Admin UI hand-off"]
```

Full steps and guardrails: [SKILL.md](SKILL.md).

## Repository layout

| Path | Purpose |
|------|---------|
| [SKILL.md](SKILL.md) | Agent workflow (source of truth) |
| [references/spec-objects-template.md](references/spec-objects-template.md) | `spec-objects.md` template |
| [references/cleanup-results-template.md](references/cleanup-results-template.md) | `cleanup-results.md` template for partial runs |
| [references/deletion-order.md](references/deletion-order.md) | Delete order, APIs, flow-edit pattern, sibling delegation |
| [scripts/extract-capsule.mjs](scripts/extract-capsule.mjs) | Unpack capsule archives |
| [scripts/inventory-capsule.mjs](scripts/inventory-capsule.mjs) | Capsule → JSON inventory |

## Safety

- **Default deny** on org deletes
- **One session per run** — never merge two capsules
- Shared-org assets are marked `recommended: no` unless verified
- Wrap-up codes default to **not** recommended (often org-wide)

## License

Internal Genesys AXL facilitator tooling unless your fork adds a LICENSE file.