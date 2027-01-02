# Nursing Record Check (`dsh-nurse-record-check`)

An offline, local read-only DeepSeek Harness (DSH) plugin for nursing departments and head nurses. It reads a structured inpatient nursing export (`records`, `orders`, `assessments`, and `episode` in JSON or YAML) and runs versioned rules `NR-001` through `NR-012` (`rules/nurse-record.yaml`) to produce a line-by-line reviewable discrepancy list with public regulatory citations.

![Nursing record check tool card](assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## What It Checks

- **12 rules across four nursing streams (`NR-001`–`NR-012`)**: Covers traceable nurse signatures and IDs (`NR-001`), 24-hour timestamp parsing (`NR-002`), minute-precision rescue times and 6-hour post-rescue documentation limits (`NR-003`, `NR-004`), temporary-order execution/cancellation signatures and ordering (`NR-005`–`NR-007`), fall and pressure-injury risk assessment retention (`NR-009`), event-before-record chronology (`NR-010`), and tiered-care rounding intervals (`NR-011`).
- **No fabricated institutional deadlines (`NR-008`, `NR-012`)**: Initial nursing assessment deadline (`maxAfterAdmission`) and charting cadence (`intervalHours`) ship unset and report under `skipped` until configured by the hospital, avoiding misapplying physician 24-hour admission-note timelines.
- **8-document verbatim citation base**: Grounded in 8 public standards including `卫医政发〔2010〕11号`, `国卫办医发〔2017〕8号`, `国卫医发〔2018〕8号`, and `WS/T 431—2023`, with load-time enforcement of verbatim excerpts and severity caps.
- **Offline, read-only, deterministic core**: `src/check.ts` performs zero I/O, clock reads, or model calls; the plugin declares `network: false`, `writes: []`, and `external: []`.

## Try This First After Install

> Run this check with the bundled sample and tell me how many issues were found and their severity levels.

The bundled sample `samples/quickstart/input/NR-001-unsafe.yaml` produces `nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`, `skipped: 9` (expected output in `samples/quickstart/expected/result.json`).

![Quickstart run screenshot](assets/quickstart.png)

## Permissions, Boundaries & Companion Plugins

- **Permissions & input**: Reads only user-specified local JSON or YAML exports; binary `.docx` and `.xlsx` files are not parsed directly.
- **Clinical & QC boundary**: Surfaces literal discrepancies against cited clauses only; it does not evaluate clinical appropriateness, act as a nursing scorecard, or replace nursing-department review. Output includes a mandatory disclaimer.
- **Scope separation**: Covers inpatient nursing records only; pair with `dsh-medrec-qc` for medical-record front pages and `dsh-icd-rule-check` for ICD coding rules.
