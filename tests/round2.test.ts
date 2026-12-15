import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadRuleset } from '../src/shared/ruleset.ts'
import { parseMaterial } from '../src/parse.ts'
import { runCheck } from '../src/check.ts'
import { buildView } from '../src/view.ts'
import type { Ruleset } from '../src/shared/rules.ts'

const here = dirname(fileURLToPath(import.meta.url))
const rulesPath = join(here, '..', 'rules', 'nurse-record.yaml')

function options(onlyRules: string[] = []) {
  return {
    plugin: 'dsh-nurse-record-check',
    checkedAt: '2026-12-14T00:00:00.000Z',
    disabledRules: [],
    onlyRules,
  }
}

async function loadPack(): Promise<Ruleset> {
  return loadRuleset(await readFile(rulesPath, 'utf8'))
}

async function run(material: unknown, onlyRules: string[] = []) {
  return runCheck(parseMaterial(JSON.stringify(material), 'inline'), await loadPack(), options(onlyRules))
}

const DELAYED_ORDER = {
  episode: { admittedAt: '2026-03-15 08:00', careLevel: 'level-2' },
  orders: [
    {
      id: 'O-1',
      type: 'temporary',
      orderedAt: '2026-03-15 10:00',
      execution: { executedAt: '2026-03-15 14:00', nurseId: 'N1' },
    },
  ],
}

describe('round 2: warnings, guard and NR-006 delay limit', () => {
  it('includes parser warnings in the report and view', async () => {
    const report = await run({
      episode: { admittedAt: '2026-03-15 08:00', careLevel: 'level-2' },
      records: [{ id: 'R-1', kind: 'general', recordedAt: '2026-03-15 10:00', nurseId: 'N1' }],
      orders: [{ id: 'O-1', orderedAt: 'not-a-time' }],
    })
    expect(report.warnings.length).toBeGreaterThan(0)
    const view = buildView(report)
    expect(view.warnings).toEqual(report.warnings)
    expect(view.markdown).toContain('材料解析提示')
  })

  it('guards generated labels but not material text', async () => {
    const report = await run(DELAYED_ORDER)
    const view = buildView({ ...report, target: '不合规材料', warnings: ['材料含违规字样'] })
    expect(view.markdown).toContain('不合规材料')
    expect(view.warnings).toEqual(['材料含违规字样'])
    const materialProbe = {
      id: 'material-probe',
      ruleId: 'PROBE-002',
      severity: 'warn' as const,
      locator: {},
      found: '材料原文含违规字样',
      expected: '字段应填写',
      basis: '依据说明',
    }
    const materialView = buildView({ ...report, issues: [...report.issues, materialProbe] })
    expect(materialView.markdown).toContain('材料原文含违规字样')
    const authorProbe = {
      id: 'author-probe',
      ruleId: 'PROBE-001',
      severity: 'warn' as const,
      locator: {},
      found: '材料原文',
      expected: '该材料构成违规',
      basis: '探针',
    }
    expect(() => buildView({ ...report, issues: [...report.issues, authorProbe] })).toThrow(/forbidden/)
    expect(() => buildView({ ...report, plugin: '违规插件' })).toThrow(/forbidden/)
  })

  it('appends skipNotes to disabled-rule skipped reasons like the other skipped entries', async () => {
    const report = await runCheck(
      parseMaterial(JSON.stringify(DELAYED_ORDER), 'inline'),
      await loadPack(),
      {
        plugin: 'dsh-nurse-record-check',
        checkedAt: '2026-12-14T00:00:00.000Z',
        disabledRules: ['NR-001'],
        onlyRules: [],
        skipNotes: '本机构实施细则',
      },
    )
    const disabled = report.skipped.find((entry) => entry.rule === 'NR-001')
    expect(disabled?.reason).toContain('本机构实施细则')
  })

  it('leaves the NR-006 delay limit off unless configured', async () => {
    const defaultReport = await run(DELAYED_ORDER, ['NR-006'])
    expect(defaultReport.issues.filter((issue) => issue.ruleId === 'NR-006')).toHaveLength(0)
    const pack = await loadPack()
    const ruleset: Ruleset = {
      ...pack,
      rules: pack.rules.map((rule) =>
        rule.id === 'NR-006' ? { ...rule, params: { ...rule.params, maxLagMinutes: 120 } } : rule,
      ),
    }
    const configuredReport = await runCheck(
      parseMaterial(JSON.stringify(DELAYED_ORDER), 'inline'),
      ruleset,
      options(['NR-006']),
    )
    expect(configuredReport.issues.filter((issue) => issue.ruleId === 'NR-006')).toHaveLength(1)
  })
})
