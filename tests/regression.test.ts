import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadRuleset } from '../src/shared/ruleset.ts'
import { parseMaterial } from '../src/parse.ts'
import { runCheck } from '../src/check.ts'
import type { Ruleset } from '../src/shared/rules.ts'

const here = dirname(fileURLToPath(import.meta.url))
const rulesPath = join(here, '..', 'rules', 'nurse-record.yaml')

async function loadPack(): Promise<Ruleset> {
  return loadRuleset(await readFile(rulesPath, 'utf8'))
}

function runOptions(overrides: { disabledRules?: string[]; onlyRules?: string[] } = {}) {
  return {
    plugin: 'dsh-nurse-record-check',
    checkedAt: '2026-12-14T00:00:00.000Z',
    disabledRules: overrides.disabledRules ?? [],
    onlyRules: overrides.onlyRules ?? [],
  }
}

async function run(material: unknown, overrides: Parameters<typeof runOptions>[0] = {}) {
  return runCheck(parseMaterial(JSON.stringify(material), 'inline'), await loadPack(), runOptions(overrides))
}

describe('regression: cancellation signature, timestamp parsing and rule selection', () => {
  it('requires a cancellation signature', async () => {
    const material = {
      episode: { admittedAt: '2026-03-15 08:00', careLevel: 'level-2' },
      orders: [
        {
          id: 'O-1',
          type: 'temporary',
          orderedAt: '2026-03-15 10:00',
          cancellation: { cancelledAt: '2026-03-15 10:10', reason: '患者外出检查' },
        },
      ],
    }
    const report = await run(material, { onlyRules: ['NR-007'] })
    const issues = report.issues.filter((issue) => issue.ruleId === 'NR-007')
    expect(issues).toHaveLength(1)
    expect(issues[0]?.found).toContain('取消人签名')
  })

  it('reports unparseable order and assessment timestamps', async () => {
    const material = {
      episode: { admittedAt: '2026-03-15 08:00', careLevel: 'level-2' },
      records: [{ id: 'R-1', kind: 'general', recordedAt: '2026-03-15 10:00', nurseId: 'N1' }],
      orders: [{ id: 'O-1', type: 'temporary', orderedAt: '2026-13-40 99:99' }],
      assessments: [{ kind: 'admission', completedAt: 'not-a-time' }],
    }
    const report = await run(material, { onlyRules: ['NR-002'] })
    const issues = report.issues.filter((issue) => issue.ruleId === 'NR-002')
    expect(issues).toHaveLength(2)
    expect(issues.every((issue) => issue.found.includes('无法解析'))).toBe(true)
  })

  it('does not execute a disabled rule', async () => {
    const material = {
      episode: { admittedAt: '2026-03-15 08:00', careLevel: 'level-2' },
      records: [{ id: 'R-1', kind: 'general', recordedAt: '2026-03-15 10:00' }],
    }
    const report = await run(material, { disabledRules: ['NR-001'] })
    expect(report.issues.filter((issue) => issue.ruleId === 'NR-001')).toHaveLength(0)
    expect(report.skipped.some((entry) => entry.rule === 'NR-001')).toBe(true)
  })

  it('runs only the selected rule', async () => {
    const material = {
      episode: { admittedAt: '2026-03-15 08:00', careLevel: 'level-2' },
      records: [{ id: 'R-1', kind: 'general', recordedAt: '2026-03-15 10:00' }],
    }
    const report = await run(material, { onlyRules: ['NR-001'] })
    expect(report.issues.length).toBeGreaterThan(0)
    expect(report.issues.every((issue) => issue.ruleId === 'NR-001')).toBe(true)
  })
})
