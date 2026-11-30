# Deletion order and APIs

Read this during **Step 4** of `axl-cleanup`. Deletes are **destructive**; each batch needs facilitator
confirmation after a printed plan.

## Dependency order (typical)

```text
Inbound/call flows → Bot flows (incl. Navigator bot) → AVA → Data Actions → Knowledge bases → Knowledge sources
```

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

### AVA

1. Remove flow references first (steps above)
2. Delete or deprecate via harness-supported assistant APIs for the org's AVA product generation
3. Verify with `list_resources` `ava` — approved agent should be absent or inactive per facilitator choice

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