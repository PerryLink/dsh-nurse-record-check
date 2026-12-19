import { describe, it, expect } from 'vitest';
import { runNurseRecordCheckV2 } from '../src/v2-compliance-v2.js';

describe('dsh-nurse-record-check v2 compliance', () => {
  it('blocks high-alert medication missing dual signature and enforces offlineOnly', () => {
    const res = runNurseRecordCheckV2(
      { docId: 'NR-1', text: 'Ward log', fields: { highAlertMedication: true, dualNurseSigned: false } },
      undefined,
      { asOfDate: '2026-06-01' },
    );
    expect(res.offlineOnlyEnforced).toBe(true);
    expect(res.passedDeterministicGate).toBe(false);
  });
});
