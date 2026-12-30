/**
 * Model-facing projection of a {@link Report}, delegated to `@perrylink/dsh-core/rule/runner`.
 */
import { buildCheckReportView } from '@perrylink/dsh-core/rule/runner'
import type { CheckReportView } from '@perrylink/dsh-core/rule/runner'
import { canonicalJson } from './shared/report.ts'
import { DISCLAIMER, findForbiddenWording } from './shared/wording.ts'
import type { Report } from './shared/report.ts'

export type ReportView = CheckReportView

export function buildView(report: Report): ReportView {
  return buildCheckReportView(report, {
    canonicalJson,
    disclaimer: DISCLAIMER,
    findForbiddenWording,
  })
}
