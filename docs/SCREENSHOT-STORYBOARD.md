# Screenshot Storyboard — `dsh-nurse-record-check`

## Existing Visual Assets (Preserved)

1. **`docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png`**
   - **Role**: Primary hero visual in `README*.md` and `docs/MARKET-{zh,en}.md`.
   - **Focus**: DSH Desktop tool card displaying `nurse_record_check` invocation on a structured inpatient nursing export, showing structured `issues` (`ruleId`, `severity`, `locator`, `basis`) and `skipped` summary.
2. **`docs/assets/quickstart.png`**
   - **Role**: Quickstart verification visual showing the bundled `samples/quickstart/input/NR-001-unsafe.yaml` run (`3 issue(s) — error 1, warn 2, info 0`, `skipped: 9`).
3. **`docs/assets/dsh-nurse-record-check-flow-v5-light.svg`**
   - **Role**: Architecture/workflow diagram illustrating JSON/YAML export ingestion (`records`, `orders`, `assessments`, `episode`), `rules/nurse-record.yaml` rule evaluation (`NR-001`–`NR-012`), phrasing guard, and read-only output.

## Planned Capture / Refresh Guidelines

- **Viewport**: 1440×900 desktop window, light theme, sanitized synthetic inpatient nursing data only (no real patient identifiers, medical record numbers, or staff names).
- **Shot A (Overview / Tool Card)**: Prompt `"用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。"` showing `NR-001`–`NR-012` summary, verbatim clause citations, and the mandatory clinical boundary disclaimer.
- **Shot B (Hospital Policy Customization)**: Show `rules/nurse-record.yaml` `params` (`maxHours`, `maxAfterAdmission`, `intervalHours`) alongside `skipped` explanation for `NR-008`, `NR-011`, and `NR-012`.
