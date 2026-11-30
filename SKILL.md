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
- **Prove you are in the right org, twice.** Credentials in `mcp.json` get rotated between engagements,
  and the live org may no longer be the session's org. Resolve the org from the API *and* from the
  capsule (`memory/Overview.md` records `Genesys Cloud org: <name> (<id>, <region>)`). If the two
  disagree, **stop** — deleting against the wrong org is unrecoverable. Do not infer the region from
  `AVA_HABITAT`: a value of `prod` carries no region, so probe the login hosts until one authenticates.
- **Never print credentials.** Use the AVA harness MCP entry in `~/.cursor/mcp.json` (or project
  `mcp.json`) for OAuth — same as other AXL skills.
- **Capsule-only is not enough for flows.** Bot/inbound/Navigator flow names often live in
  `memory/Agent-Notes.md`, `memory/Worklog.md`, `.ava-lifecycle/` handoffs, or post-review reports —
  cross-check with `list_resources` before delete. Session notes are frequently **wrong or stale** about
  flows; the authoritative source is dependency tracking (Step 2).
- **Stop on dependency errors.** If an AVA or flow delete fails because something still references it,
  report the blocker and ask — do not delete unrelated assets to force it.
- **Check for version drift before any destructive call.** The capsule is a snapshot; the AVA may have
  moved on since it was packaged. Compare the capsule's version against the live
  `latestSavedVersion` / `latestProductionReadyVersion` and **stop to ask** if they differ. Deleting
  Data Actions that a newer live version still binds will break a working agent. See Step 2.
- **Never trust `list_resources` as an exhaustive inventory.** It has been observed returning 57 AVAs in
  an org that held 72. Use it to search; confirm existence and absence by **ID** against the Platform API.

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
   - `*.gz` (a renamed tarball — the extractor checks the gzip magic bytes)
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

**Confirm the org before any lookup.** Resolve `GET /api/v2/organizations/me` and compare it with the org
recorded in the capsule's `memory/Overview.md`. Record both in the Provenance table and state whether they
agree. A mismatch halts the run.

**Cross-check in the org** (harness MCP `list_resources`, then confirm by ID):

- `ava` — filter by AVA name from spec / version definition
- `data_action` — each tool id or name from inventory
- `knowledge_base` / `knowledge_source` — each knowledge tool
- `botflow` — names from notes + any facilitator-supplied flow names

**Sweep for superseded siblings.** Version churn leaves orphaned mocks that appear in *no* version
definition, so a capsule-only inventory misses them. List all Data Actions and match the session's naming
prefix (e.g. `AXL_Lending_*`), then mark anything bound to no live AVA version as superseded.

**Find flow references authoritatively.** Do not rely on session notes. Ask Architect directly:

```text
GET /api/v2/architect/dependencytracking/consumingresources
      ?id=<agentId>&objectType=AGENTICVIRTUALAGENT&pageSize=50
```

Then, for each flow returned, list what *it* consumes — a flow often binds the session knowledge base in
its own `settingsKnowledge` block, independently of the AVA:

```text
GET /api/v2/architect/dependencytracking/consumedresources
      ?id=<flowId>&version=<publishedVersion>&objectType=BOTFLOW&pageSize=100
```

Record every referencing flow in `spec-objects.md`, and note whether each is **session-created** (safe to
delete) or a **reusable harness flow** that merely points at the AVA (edit, never delete). A flow whose
outcomes, queues and wrap-up codes belong to a *different* engagement is a harness flow.

**Version-drift check — do this before Step 3.** For the AVA, compare:

| Source | Field |
|--------|-------|
| Capsule | `version-definition.json` → `version` |
| Live org | `GET /api/v2/agentic/virtualagents/{id}` → `latestSavedVersion`, `latestProductionReadyVersion` |

If the live version is **higher** than the capsule's, work continued after packaging. Pull the tool list
from the *live* versions, not the capsule, and surface the drift to the facilitator in Step 3. Any Data
Action still bound by a live version must be called out as "deleting this breaks the running agent."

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

1. **Clear references first.** For each flow found in Step 2, either delete it (session-created and
   approved) or **edit out the reference** (reusable harness flow). Nothing downstream will delete while a
   flow still points at it. See `references/deletion-order.md` for the export → diff → import pattern.
2. Unpublish or delete **inbound call flows** that route to session bot flows (if approved)
3. Delete **bot flows** (Architect `DELETE /api/v2/flows/{id}` — pattern in `ava-bot-flow-builder`)
4. Delete **Navigator** bot + inbound pair if both are approved and listed
5. Remove the **AVA**. `DELETE /api/v2/agentic/virtualagents/{id}` returns **405 Method Not Allowed** —
   there is no delete verb for AVAs on this API. Hand the facilitator the org, AVA name and ID and ask
   them to delete it in the Admin UI. Plan for this: an AVA row can never be closed out by this skill
   alone.
6. Delete **Data Actions** — prefer **`axl-gc-functions`** `cleanup_gc_function.js` when an
   `ownership-manifest.json` exists; otherwise harness-documented DELETE on managed actions only.
   **Do these after the AVA is actually gone.** Deleting them while the AVA survives leaves a Published
   agent whose tools resolve to nothing.
7. Delete **knowledge bases** / detach **knowledge sources** per platform rules (sources may be shared —
   respect `recommended: no`)

After each batch, verify absence or deleted state via `list_resources` or GET returning 404.

On partial failure, write `cleanup-results.md` using
[references/cleanup-results-template.md](references/cleanup-results-template.md), and **do not** continue
to dependent deletes without facilitator direction.

Read error codes precisely before reacting — they mean different things and only one is worth retrying:

| Code | Meaning | Action |
|------|---------|--------|
| 403 | missing OAuth scope | stop, list the scope |
| 405 | no delete verb exists (AVAs) | hand off to the Admin UI; never retry |
| 409 | something still references it | find the referrer; retry only after it is cleared |
| 404 | already gone | treat as success |

### Step 5 — Cleanup summary

Report:

- Capsule file used and extract path
- Path to `spec-objects.md` and `cleanup-results.md` (if deletes ran)
- Counts deleted / skipped / failed by category
- **Outstanding work and its owner** — most runs end partial, because the AVA needs an Admin UI delete.
  Give the facilitator the org, region, AVA name and ID, and offer to verify the 404 afterwards.
- Any **side effects**: a surviving AVA whose Data Actions were deleted is now broken; an edited flow may
  answer differently. Say so plainly rather than reporting a clean count.
- Reminder: local `axl-sessions/` and `.ava-lifecycle/` folders are **not** removed unless the facilitator
  asks for local file cleanup (separate from org teardown)

## What's inside this skill

| Path | Contents |
|------|----------|
| `SKILL.md` | This workflow |
| `references/spec-objects-template.md` | `spec-objects.md` layout |
| `references/cleanup-results-template.md` | `cleanup-results.md` layout for partial or failed runs |
| `references/deletion-order.md` | Delete order, scopes, flow-edit pattern, sibling skill delegation |
| `scripts/extract-capsule.mjs` | Extract `.tar.gz` / `.tgz` / `.gz` / `.zip` (+ optional checksum verify) |
| `scripts/inventory-capsule.mjs` | JSON inventory from capsule workspace |

## Examples

**Inventory only from a tarball**

> "Run axl-cleanup on `axl-capsule-20261130-a1b2c3.tar.gz` in Downloads."

**Full teardown**

> "Use the capsule zip, list everything, then delete all recommended from the lab org."

**Session folder without tarball**

> "We never finalized the capsule — use `axl-sessions/AXL-acme/` and the published AVA only."