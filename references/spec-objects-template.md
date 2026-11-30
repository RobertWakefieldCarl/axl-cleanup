# AXL Spec Objects — <session label>

*Produced by **axl-cleanup**. Inventory of Genesys Cloud objects created during this AXL session.*
*Do not delete from the org until the facilitator records decisions in **Facilitator decisions** below.*

## Provenance

| Field | Value |
|-------|--------|
| Capsule archive | `<file name or —>` |
| Capsule root | `<path>` |
| MANIFEST slug | `<from MANIFEST.yaml capsule.name>` |
| Customer (display only) | `<from MANIFEST.yaml if present>` |
| Org name / id / region | `<filled in Step 2 live check>` |
| Org recorded in capsule | `<memory/Overview.md>` — **agrees / MISMATCH (stop)** |
| Integrity | `<CHECKSUMS.txt: N ok, N failed, or "not present">` |
| AVA version — capsule vs live | `<capsule x.0>` vs `<latestSaved y.0 / productionReady z.0>` — **match / DRIFT** |
| Generated at | `<ISO-8601>` |

## Summary counts

| Category | Listed | Recommended remove | Verified in org |
|----------|--------|--------------------|-----------------|
| AVAs | | | |
| Data Actions | | | |
| Knowledge bases | | | |
| Knowledge sources | | | |
| Bot flows | | | |
| Inbound / call flows | | | |
| Other (optional) | | | |

---

## AVAs

| Name | Agent ID | Version(s) | recommended | verified_in_org | Notes |
|------|----------|------------|-------------|-----------------|-------|
| | | | yes | | |

## Data Actions

| Name | Action ID | Integration / mock | recommended | verified_in_org | Notes |
|------|-----------|-------------------|-------------|-----------------|-------|
| | | | yes | | |

## Knowledge bases

| Name | ID | recommended | verified_in_org | Notes |
|------|-----|-------------|-----------------|-------|
| | | yes | | |

## Knowledge sources

| Name | ID | recommended | verified_in_org | Notes |
|------|-----|-------------|-----------------|-------|
| | | yes | | |

## Flows referencing the AVA

*From dependency tracking, not session notes. **Disposition** is the key column: a flow created for this
session can be deleted; a reusable harness flow that merely points at the AVA must be **edited**.*

| Name | Flow ID | Type | Session-created? | Disposition | Reachable from | Notes |
|------|---------|------|------------------|-------------|----------------|-------|
| | | BOT | yes / no | delete / edit reference / leave | `<inbound flow + number, or —>` | |

## Bot flows

| Name | Flow ID | Type | recommended | verified_in_org | Notes |
|------|---------|------|-------------|-----------------|-------|
| | | BOT | yes | | |

## Inbound / call flows

| Name | Flow ID | Type | recommended | verified_in_org | Notes |
|------|---------|------|-------------|-----------------|-------|
| | | INBOUNDCALL / etc. | yes | | |

## Optional session artifacts

*Include only when captured in capsule or session notes. Default `recommended: yes` for dedicated lab orgs.*

| Kind | Name | ID | recommended | verified_in_org | Notes |
|------|------|-----|-------------|-----------------|-------|
| Wrap-up codes | | | no | | Often shared — default **no** |
| Summary setting | | | yes | | |
| Flow outcome | | | yes | | |
| Flow milestone | | | yes | | |
| Customer intent category | | | yes | | |
| Navigator CCA / schema refs | | | yes | | |

---

## Facilitator decisions

| Field | Value |
|-------|--------|
| Reviewed at | |
| Remove from org? | yes / no |
| Delete selection | All recommended · `<list categories/ids>` |
| Confirmed org | |

---

## Deletion log

*Filled during Step 4. Log reference removals (flow edits) here too — they are changes to the org.*

| Object | ID | Operation | Result | Timestamp |
|--------|-----|-----------|--------|-----------|
| | | DELETE / EDIT + PUBLISH vN | | |

## Outstanding

*A run is rarely "complete". List what the facilitator must finish by hand.*

| Item | Owner | Why it could not be automated |
|------|-------|-------------------------------|
| AVA `<name>` (`<id>`) | facilitator, Admin UI | `DELETE` returns 405 — no delete verb on this API |
| Orphaned Cloud Functions behind deleted mocks | `axl-gc-functions` | no `ownership-manifest.json` in capsule |