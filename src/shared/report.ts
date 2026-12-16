// Vendored from dsh-check-engine; legacy Report keeps `warnings` required.
export * from './engine/index.js'
import { makeReport as engineMakeReport } from './engine/index.js'
import type { MakeReportInput, Report as EngineReport } from './engine/index.js'
export type Report = EngineReport & { warnings: string[] }
export function makeReport(input: MakeReportInput): Report {
  return engineMakeReport(input) as Report
}
