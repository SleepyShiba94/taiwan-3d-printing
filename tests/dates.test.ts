import { describe, expect, it } from 'vitest';
import { fmtDate } from '../src/lib/dates';

describe('fmtDate', () => {
  it('formats dates and ISO strings the same way, in Taiwan time', () => {
    expect(fmtDate(new Date('2026-12-03T00:00:00Z'))).toBe('2026/12/3');
    expect(fmtDate('2026-11-24')).toBe('2026/11/24');
    // 20:00 UTC on 3 Dec is already 4 Dec in Taipei.
    expect(fmtDate(new Date('2026-12-03T20:00:00Z'))).toBe('2026/12/4');
  });
});
