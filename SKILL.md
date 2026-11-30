---
name: axl-cleanup
description: >-
  Tear down Genesys Cloud objects created during a single AXL session: unpack an axl-capsule archive,
  inventory flows, bot flows, Data Actions, knowledge bases/sources, and AVAs into spec-objects.md,
  confirm removal with the facilitator, then delete only what they approve. Use after an AXL workshop,
  when cleaning a CX Activate or lab org, or when asked for AXL cleanup, org teardown, or capsule-based
  session removal.
disable-model-invocation: true
compatibility: >-
  Node.js 18+ for capsule extract/inventory scripts; user-ava-harness MCP (Genesys OAuth + AVA_HABITAT)
  for live lookups; Platform API credentials with architect/integrations/knowledge/assistant delete scopes
  for removal. Sibling skills axl-capsule (archive format), axl-gc-functions (managed Data Action delete),
  ava-bot-flow-builder (Architect flow delete patterns).
metadata:
  version: 1.0.0
---

# AXL Cleanup

Remove **only** the Genesys Cloud assets tied to **one** AXL engagement. The inventory comes from an
**axl-capsule** archive (the `.tar.gz` from `axl-capsule finalize`, or a `.zip` if the facilitator
delivered that instead). Nothing is deleted until the facilitator reviews `spec-objects.md` and names
what to remove.

## What this skill does — and doesn't

In scope:

- Ask for the capsule archive file name, extract it, optionally verify checksums.
- Build `spec-objects.md` listing session-created objects (flows, bots, Data Actions, knowledge, AVAs).
- Ask the facilitator to look over the list and confirm removal, including an **All recommended** choice.
- Delete approved objects in a safe dependency order, with plan-before-apply and read-back verification.

Out of scope:

- Packaging or exporting a capsule → **`axl-capsule`**.
- Running the lab or building AVAs → **`axl-lab-facilitator`** / **`ava-*`**.
- Deleting users, queues, divisions, or org-wide configuration unrelated to the session.
- Deleting wrap-up codes unless the facilitator explicitly includes them (codes are often shared).

## Guardrails

- **Default deny.** No Platform API delete without facilitator approval on the exact rows in
  `spec-objects.md`.
- **One session per run.** Never merge inventories from two capsules or orgs.
- **CX Activate / shared org.** State org name + region (`whoami` or harness equivalent) before any
  write. Prefer **inactive** or **unpublish** when the facilitator is unsure; full delete only when
  they opt in.
- **Never print credentials.** Use the AVA harness MCP entry in `~/.cursor/mcp.json` (or project
  `mcp.json`) for OAuth — same as other AXL skills.
- **Capsule-only is not enough for flows.** Bot/inbound/Navigator flow names often live in
  `memory/Agent-Notes.md`, `memory/Worklog.md`, `.ava-lifecycle/` handoffs, or post-review reports —
  cross-check with `list_resources` before delete.
- **Stop on dependency errors.** If an AVA or flow delete fails because something still references it,
  report the blocker and ask — do not delete unrelated assets to force it.

## Workflow

Copy this checklist and track progress:

```
- [ ] Step 1: Locate and extract the axl-capsule archive (ask for file name)
- [ ] Step 2: Build spec-objects.md (inventory + live org cross-check)
- [ ] Step 3: Facilitator review — what to remove from the org
- [ ] Step 4: Delete approved objects (plan → confirm → apply → verify)
- [ ] Step 5: Cleanup summary
```

### Step 1 — Locate and extract the archive

1. Greet the facilitator and state that this pass removes **Genesys org objects for one AXL session**
   using a packaged **axl-capsule**.

2. **Ask for the name of the file** (path or basename). Accept:

   - `*.tar.gz` / `*.tgz` (standard `axl-capsule finalize` output)
   - `*.zip` (if the customer repackaged the capsule)

   If they do not have an archive but still have the live session folder (`axl-sessions/AXL-<customer>/`
   plus capsule tree on disk), use that folder as `<capsule-root>` and skip extract — note
   `source: session-folder` in `spec-objects.md`.

3. Extract into a dedicated working directory under the active workspace, e.g.
   `axl-cleanup/<YYYYMMDD>-<short-id>/capsule/`:

   ```bash
   node "<SkillDir>/scripts/extract-capsule.mjs" \
     --archive "<path-to-archive>" \
     --dest "axl-cleanup/<run>/capsule"
   ```

   Optional: if `CHECKSUMS.txt` is present, run with `--verify` (script uses the same SHA-256 rules as
   `axl-capsule` finalize).

4. Confirm capsule shape: `MANIFEST.yaml`, `RESUME.md`, `workspace/`, `memory/`. If structure fails,
   stop and report — do not invent inventory.

### Step 2 — Build `spec-objects.md`

Write **`spec-objects.md`** next to the capsule root (same parent as `capsule/`, not inside the tarball).
Use [references/spec-objects-template.md](references/spec-objects-template.md).

**Seed inventory from the capsule** (read paths; do not guess IDs):

| Section | Primary sources |
|--------|------------------|
| **AVAs** | `workspace/ava/*version-definition*.json` (`agentId`, `name`, `version`), `design-artifact.json` `_meta` |
| **Data Actions** | Version definition `tools[]` where `type` is `DataAction`; `workspace/functions/**/ownership-manifest.json` or deployment README; mock action ids in design artifact |
| **Knowledge bases / sources** | Version definition `tools[]` (`KnowledgeBase`, `KnowledgeSource`); `workspace/knowledge/` file names; RESUME.md / Agent-Notes |
| **Bot flows** | Agent-Notes, Worklog, post-review / bot-flow plan JSON if copied into capsule `workspace/code/`; version definition does not list flows — treat as **needs live lookup** until named |
| **Inbound / call flows** | Same as bot flows; Navigator drafts often record `botFlowId` / `inboundCallFlowId` in lifecycle JSON if present under `workspace/` |

Run the inventory helper to collect structured JSON, then merge into the markdown:

```bash
node "<SkillDir>/scripts/inventory-capsule.mjs" --root "axl-cleanup/<run>/capsule" > inventory.json
```

**Cross-check in the org** (harness MCP `list_resources`):

- `ava` — filter by AVA name from spec / version definition
- `data_action` — each tool id or name from inventory
- `knowledge_base` / `knowledge_source` — each knowledge tool
- `botflow` — names from notes + any facilitator-supplied flow names

Mark each row:

- `recommended: yes` — created for this AXL prototype; safe to remove if the customer does not want to keep the POC
- `recommended: no` — shared org asset, pre-existing integration, or ambiguous match (explain in Notes)
- `verified_in_org: yes|no|missing` — result of live lookup

Add an **Optional session artifacts** subsection (still `recommended: yes` by default for lab orgs):

- Custom summary setting, wrap-up codes, flow outcomes/milestones from post-review (only if named in capsule/session notes)
- Customer intent category / Navigator taxonomy (if build_navigator ids were captured)
- Superseded mock Data Actions listed in function ownership manifests

Do **not** delete anything in this step.

### Step 3 — Facilitator review

Present `spec-objects.md` (path + concise table summary in chat).

**Asks user to look over the list and confirm if they should be removed from the org and provide a list of what to delete with All recommended.**

Use `AskQuestion` when available:

1. **Remove approved objects from this Genesys org?** — `Yes, proceed with deletion` / `No, inventory only`
2. **What should be deleted?** — allow_multiple where supported:
   - **All recommended** (every row with `recommended: yes`)
   - Per-category toggles: AVAs, Data Actions, Knowledge, Bot flows, Inbound flows
   - Individual object ids (facilitator pastes or selects)

If they choose **No**, stop after Step 5 with an inventory-only summary.

Record choices in `spec-objects.md` under **Facilitator decisions** (timestamp, org, selection).

### Step 4 — Delete approved objects

Read [references/deletion-order.md](references/deletion-order.md) for dependency order and API patterns.

**Always:** print a deletion plan (object type, name, id, API operation) and require an explicit
**yes** (or `--confirm-delete` / `--confirm-apply` on scripts) before each destructive batch.

Suggested order:

1. Unpublish or delete **inbound call flows** that route to session bot flows (if approved)
2. Delete **bot flows** (Architect `DELETE /api/v2/flows/{id}` — pattern in `ava-bot-flow-builder`)
3. Delete **Navigator** bot + inbound pair if both are approved and listed
4. Delete the **AVA** (`assistants` API — remove only approved `agentId`; delete versions first if required)
5. Delete **Data Actions** — prefer **`axl-gc-functions`** `cleanup_gc_function.js` when an
   `ownership-manifest.json` exists; otherwise harness-documented DELETE on managed actions only
6. Delete **knowledge bases** / detach **knowledge sources** per platform rules (sources may be shared —
   respect `recommended: no`)

After each batch, verify absence or deleted state via `list_resources` or GET returning 404.

On partial failure, write `cleanup-results.md` with succeeded / failed / skipped and **do not** continue
to dependent deletes without facilitator direction.

### Step 5 — Cleanup summary

Report:

- Capsule file used and extract path
- Path to `spec-objects.md` and `cleanup-results.md` (if deletes ran)
- Counts deleted / skipped / failed by category
- Reminder: local `axl-sessions/` and `.ava-lifecycle/` folders are **not** removed unless the facilitator
  asks for local file cleanup (separate from org teardown)

## What's inside this skill

| Path | Contents |
|------|----------|
| `SKILL.md` | This workflow |
| `references/spec-objects-template.md` | `spec-objects.md` layout |
| `references/deletion-order.md` | Delete order, scopes, sibling skill delegation |
| `scripts/extract-capsule.mjs` | Extract `.tar.gz` / `.zip` (+ optional checksum verify) |
| `scripts/inventory-capsule.mjs` | JSON inventory from capsule workspace |

## Examples

**Inventory only from a tarball**

> "Run axl-cleanup on `axl-capsule-20261130-a1b2c3.tar.gz` in Downloads."

**Full teardown**

> "Use the capsule zip, list everything, then delete all recommended from the lab org."

**Session folder without tarball**

> "We never finalized the capsule — use `axl-sessions/AXL-acme/` and the published AVA only."