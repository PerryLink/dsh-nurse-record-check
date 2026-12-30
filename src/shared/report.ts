// Vendored from dsh-check-engine; legacy Report keeps `warnings` required.
export * from '@perrylink/dsh-core/check-engine'
import { makeReport as engineMakeReport } from '@perrylink/dsh-core/check-engine'
import type { MakeReportInput, Report as EngineReport } from '@perrylink/dsh-core/check-engine'
export type Report = EngineReport & { warnings: string[] }
export function makeReport(input: MakeReportInput): Report {
  return engineMakeReport(input) as Report
}
