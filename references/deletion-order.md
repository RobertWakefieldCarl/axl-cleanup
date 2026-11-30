# Deletion order and APIs

Read this during **Step 4** of `axl-cleanup`. Deletes are **destructive**; each batch needs facilitator
confirmation after a printed plan.

## Dependency order (typical)

```text
Clear flow references → Inbound/call flows → Bot flows (incl. Navigator bot) → AVA
  → Data Actions → Knowledge bases → Knowledge sources
```

**Delete the Data Actions last, and only once the AVA is actually gone.** They are the easiest objects to
remove and the most damaging to remove early: if the AVA survives (see the 405 below), you are left with a
Published agent whose every tool call fails.

Optional artifacts (outcomes, milestones, wrap-up codes, intent categories) usually come **after** flows
are gone. Delete wrap-up codes only when explicitly approved — they may be referenced outside the session.

## OAuth scopes (minimum)

Align the harness OAuth client with sibling skills:

| Area | Scopes (indicative) |
|------|---------------------|
| Architect flows | `architect:flow:view`, `architect:flow:delete` |
| Data Actions | `integrations:action:view`, `integrations:action:delete` (exact names per org) |
| Knowledge | `knowledge:knowledgebase:delete`, `knowledge:document:delete` as needed |
| AVAs | Assistant / agentic APIs per harness (`get_ava` / publish skills document required deletes) |

If a delete returns 403, stop and list missing scopes — do not retry with a different object.

## Delegation to sibling skills

| Object | Prefer |
|--------|--------|
| Managed function Data Actions with ownership manifest | `axl-gc-functions` → `scripts/cleanup_gc_function.js` with `--plan` then `--confirm-delete` |
| Bot / Architect flows | `ava-bot-flow-builder` → `scripts/lib/architect.js` `deleteFlow` pattern |
| Wrap-up codes | `gc-wrapup-codes` plan/apply (facilitator must opt in) |

## Platform patterns

### Architect flow

1. `GET /api/v2/flows/{flowId}` — confirm name matches the approved row
2. `DELETE /api/v2/flows/{flowId}` — use the same Genesys client as bot-flow-builder
3. Verify: `GET` returns 404 or flow in deleted state

### Data Action

1. Confirm no AVA version still references the action id (`get_ava` / version definition tools)
2. For harness mocks: DELETE managed action per `deployment_cleanup.js`
3. Verify with `list_resources` `data_action` + name or id

### AVA — not deletable by API

`DELETE /api/v2/agentic/virtualagents/{id}` returns **405 Method Not Allowed**. This is a missing verb,
not a scope problem — a permissions failure would be 403. Confirmed against a `Published` AVA with flow
references already cleared; the 405 is unconditional.

1. Remove flow references first (steps above)
2. **Hand off to the facilitator**: give them org name, region, AVA display name and ID, and ask them to
   delete it in the Admin UI. Published AVAs usually need unpublishing or deactivating there first.
3. Verify afterwards with `GET /api/v2/agentic/virtualagents/{id}` → 404. Do not rely on
   `list_resources`, which has been observed under-reporting (57 of 72 AVAs in one org).

The Admin UI blocks the delete while *any* flow references the agent, which is why reference clearing
comes first.

### Removing a reference from a reusable flow

When a flow is a **harness flow** — reused across engagements, pointing at the session AVA only
incidentally — edit it instead of deleting it. Tell-tale: its outcomes, queues and wrap-up codes belong to
a different engagement.

Use the `ava-bot-flow-builder` helpers (`scripts/lib/architect.js`):

```js
const { exportFlowYaml, importFlowYaml, getFlow } = require('<skills>/ava-bot-flow-builder/scripts/lib/architect.js');
```

1. `exportFlowYaml(client, flowId)` — exported YAML is small (~10 KB) even when the JSON configuration is
   500 KB, and it references the AVA **by display name**, not ID.
2. Copy the file, remove the `callAgenticVirtualAgent:` action block, and **diff the copy against the
   original**. The diff must show only the intended lines.
3. `importFlowYaml(client, yamlText)` — matches the existing flow by name and type, creating and
   publishing a new version on the **same flow id**.
4. Verify by fetching the new version's configuration and asserting the AVA id is absent.

**There is no dry run.** The import job validates, versions and publishes in one step. If the flow is
reachable from a live inbound flow or phone number, say so and get explicit confirmation before importing.

Removing the AVA action changes behaviour: any following `Flow.AvaExitReason` decision sees an unset
variable, so calls fall through the error branch. State the resulting behaviour before publishing, and
offer repointing the action at another AVA as the alternative.

**Billing.** Dropping the AVA action makes the import warn: *"Republish this flow to downgrade billing
from Agentic Virtual Agent to Virtual Agent."* The warning clears on the next publish. If the flow is
staying in the org, mention the saving — and if a second edit is pending anyway, it satisfies the
republish for free.

#### Flows bind knowledge bases independently

A bot flow can hold its own `settingsKnowledge:` block naming the session knowledge base, entirely
separate from the AVA's knowledge tool. This causes a **409 on the KB delete that survives removing the
AVA action**. Check `consumedresources` for the republished flow version; if `KNOWLEDGEBASE` is still
listed, remove the `settingsKnowledge` block and publish again.

#### Dependency tracking reports historical versions

After republishing, `consumingresources` still lists the flow, because v5.0 (say) still contains the AVA
while v6.0 does not. A completed `POST /api/v2/architect/dependencytracking/build` does **not** clear it.
Do not treat this as a failed edit — verify instead by inspecting the published version's configuration.

### Knowledge base

1. Remove AVA knowledge tool references first
2. Use Knowledge API delete for the approved base id
3. Verify listing

### Knowledge source

Often **shared** — set `recommended: no` unless the facilitator confirms the source was created only
for this lab. Detach from AVA before delete.

## Verification

After each batch:

- Update **Deletion log** in `spec-objects.md`
- On failure, append to `cleanup-results.md` with API status, error body (redact tokens), and suggested
  next step (manual Admin UI vs. retry)

## What not to delete

- Pre-existing org integrations (only session-created actions on the allowlist)
- Queues, users, divisions, phone numbers
- Another customer's assets or name collisions — if lookup is ambiguous, mark `verified_in_org: missing`
  and skip until the facilitator resolves