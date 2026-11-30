# AXL Cleanup Results — <session label>

**Org:** `<name>` (`<id>`), `<api host>`
**Capsule:** `<archive>` → `<capsule slug>`
**Run:** `<date>`
**Outcome:** `<N of M deleted; K blocked>` — one line, honest. Say "partial" when anything is outstanding.

## Final state

| Item | Result |
|------|--------|
| `<category>` | deleted, verified 404 / **still present** — reason |

## Succeeded

| Object | ID |
|--------|-----|
| | |

Each row must have been confirmed absent by read-back (`GET` → 404), not merely by a `2xx` on the delete.

## Failed or blocked

| Object | ID | Status | Diagnosis |
|--------|-----|--------|-----------|
| | | `<code>` | Distinguish **permission** (403), **missing verb** (405), **dependency** (409), and **gone already** (404). |

## Reference removals

*Flow edits made to clear dependencies — these changed the org and belong in the record.*

| Flow | ID | Version published | What was removed |
|------|-----|-------------------|------------------|
| | | | |

State the **behavioural consequence** of each removal, and whether the flow is reachable from a live
phone number or inbound flow.

## Side effects

Anything now in a worse state than before the run — a Published AVA whose tools no longer resolve, a demo
number that answers differently, a flow republished at a different billing tier. Be specific about cause,
and say plainly if the skill's own ordering or a stale capsule contributed.

## Remediation options

Numbered, each with the condition under which it is the right choice.

## Not attempted

Out-of-scope work the facilitator still owns, and local folders deliberately left alone
(`axl-sessions/`, `.ava-lifecycle/`).
