# dsh-nurse-record-check

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Axis 1 Execution: Plugin Local-Only (zero plugin egress) · Axis 2 E2E Boundary: `Egress: Unknown (Host-Managed)` (not an `E2E-Airgapped` guarantee)
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **6,847** (2026-10-07 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-nurse-record-check); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

## Overview

`dsh-nurse-record-check` is an offline, local read-only DeepSeek Harness (DSH) plugin for nursing departments and head nurses. It reads a structured inpatient nursing export (`records`, `orders`, `assessments`, and `episode` in JSON or YAML) and evaluates rules `NR-001` through `NR-012` in `rules/nurse-record.yaml` covering nurse signatures and IDs, 24-hour timestamp parsing, minute-precision rescue timestamps and 6-hour post-rescue documentation limits, temporary-order execution and cancellation signatures, fall/pressure-injury risk assessment retention, and tiered-care rounding intervals.

![dsh-nurse-record-check tool card screenshot](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## Quick Start

1. Install and enable the plugin in DSH:

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

### Try this first after install

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

*(Bundled sample: `samples/quickstart/input/NR-001-unsafe.yaml`)*


2. Run the bundled quickstart sample (`samples/quickstart/input/NR-001-unsafe.yaml`) in chat:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. To reproduce the expected output offline from the repository directory:

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

Expected summary: `nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`, `skipped: 9` (full output in `samples/quickstart/expected/result.json`).

![Quickstart screenshot](docs/assets/quickstart.png)

## Core Capabilities

- **12 rules across four nursing data streams (`NR-001`–`NR-012`)**: Checks traceable nurse IDs/timestamps (`NR-001`), 24-hour date/time parsing (`NR-002`), minute-precision rescue times and 6-hour documentation window (`NR-003`, `NR-004`), temporary-order execution/cancellation signatures and ordering (`NR-005`–`NR-007`), fall/pressure-injury risk assessments (`NR-009`), event-before-record chronology (`NR-010`), and care-level rounding intervals (`NR-011`).
- **No fabricated institutional thresholds (`NR-008`, `NR-012`)**: Initial nursing assessment deadline (`maxAfterAdmission`) and charting cadence (`intervalHours`) ship unset and report under `skipped` until configured by the hospital, avoiding misapplying physician admission-note timelines.
- **8-document verbatim citation base**: Grounded in NHC/MOH regulations including `卫医政发〔2010〕11号`, `国卫办医发〔2017〕8号`, `国卫医发〔2018〕8号`, and `WS/T 431—2023`, with load-time enforcement of verbatim excerpts and severity caps.
- **Pure-function checker core**: `src/check.ts` performs zero I/O, clock reads, or model calls, ensuring reproducible output alongside parse `warnings`.
- **Zero side effects**: Completely offline and read-only; source exports are never modified.

## How It Works

![dsh-nurse-record-check workflow diagram](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

The plugin registers a single tool, `nurse_record_check`. It loads a JSON or YAML inpatient nursing export (`records`, `orders`, `assessments`, `episode`), evaluates all 12 rules in `rules/nurse-record.yaml`, and returns structured `issues` (with `ruleId`, `severity`, `locator`, `found`, `expected`, and `basis`), `skipped` items with reasons, and parse `warnings`.

## Commands, Tools & UI

| Tool | Purpose | Key Parameters |
|---|---|---|
| `nurse_record_check` | Run `NR-001`–`NR-012` checks on inpatient nursing records, orders, and assessments | `file`, `material` |

See [docs/configuration.md](docs/configuration.md) for all plugin keys, the 12-rule table, all 8 cited standards, and the full YAML input schema. The plugin renders through standard DSH tool cards without adding custom UI panels or slash commands.

## Configuration

All 5 plugin keys (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) can be configured in `cordis.yml` / profile patches. Rule-level thresholds (`NR-004` `maxHours`, `NR-008` `maxAfterAdmission`, `NR-012` `intervalHours`) are stored in `rules/nurse-record.yaml` under `params`. See [docs/configuration.md](docs/configuration.md) for full details.

## Security Boundaries, Permissions & Known Limitations

- **Permissions**: Reads only user-specified local exports (`writes: []`, `network: false`, `external: []`). Makes no network requests, calls no models, and writes nothing to disk.
- **Clinical & QC boundary**: Surfaces literal discrepancies against cited clauses only; it does not judge clinical appropriateness, act as a nursing scorecard, or replace nursing-department review. Output passes through a phrasing guard with a mandatory disclaimer.
- **Clear scope separation**: Covers inpatient nursing records only; use [dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc) for medical-record front pages and [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) for ICD coding rules.
- **Input format limit**: Binary `.docx` and `.xlsx` files are not parsed directly; export to structured JSON or YAML first.

## Compatibility

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25 || >=26.13.1`
- **Package Manager**: `pnpm@11.7.0`
- **Runtime**: Fully offline local execution on Windows, macOS, and Linux

## Extensions & Advanced Usage

- **Configure hospital assessment & charting policies**: Copy `rules/nurse-record.yaml`, set `maxAfterAdmission` for `NR-008` and `intervalHours` for `NR-012`, and point `rulesFile` to the updated file.
- **Focused rule subsets**: Use `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` or `disabledRules` in your profile patch to tailor checks per ward.

## FAQ

**Q: Why do `NR-008`, `NR-011`, or `NR-012` appear in `skipped`?**
A: `NR-008` and `NR-012` ship with empty thresholds until configured by your hospital; `NR-011` skips special-level care (which has no fixed interval in the guidance) or datasets with fewer than two `rounds` entries.

**Q: Does an unparseable timestamp cause cascading deadline errors?**
A: No. `NR-002` flags the unparseable value and excludes that record from downstream timing comparisons to prevent duplicate noise.

**Q: Does `NR-005` apply to long-term orders?**
A: No. `NR-005` checks `temporary` orders only and does not enforce a post-execution signature window.

## Ecosystem & Interoperability

`dsh-nurse-record-check` is part of the PerryLink DeepSeek Harness plugin family (99 Apache-2.0 plugins) and pairs with [dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc) and [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) for inpatient documentation QC. See the full catalog in [docs/family.md](docs/family.md).

## Development & License

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` runs `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained`, and `check:lockfile`. See [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md), and [SECURITY.md](SECURITY.md) for more details. Licensed under [Apache-2.0](LICENSE).

<!-- automd:footer -->
© PerryLink · [Apache-2.0](LICENSE)
<!-- automd:footer -->
