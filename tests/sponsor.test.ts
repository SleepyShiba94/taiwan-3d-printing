import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sponsorMethods } from '../src/lib/sponsor.mjs';

const files: Record<string, Buffer> = { 'a.png': Buffer.from('a'), 'copy.png': Buffer.from('a'), 'b.jpg': Buffer.from('b') };
const read = (n: string) => files[n] ?? null;
const on = (image: string, more = {}) => ({ enabled: true, image, payee: '', expires: '', ...more });
beforeEach(() => { vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); });

describe('sponsorMethods', () => {
  it('shows nothing when nothing is configured', () => {
    expect(sponsorMethods({}, read)).toEqual([]);
    expect(sponsorMethods({ twqr: { enabled: false, image: 'a.png' } }, read)).toEqual([]);
  });
  it('shows only configured methods, in order', () => {
    expect(sponsorMethods({ linepay: on('b.jpg'), twqr: on('a.png') }, read).map((m) => m.ids)).toEqual([['twqr'], ['linepay']]);
  });
  it('hides a missing file, a path outside the folder, a wrong date and an expired code', () => {
    for (const c of [on('none.png'), on('../secret.png'), on('https://example.com/a.png'), on('a.svg'), on('a.png', { expires: '2026/12/31' }), on('a.png', { expires: '2026-12-23' })])
      expect(sponsorMethods({ twqr: c }, read, '2026-12-24')).toEqual([]);
    expect(sponsorMethods({ twqr: on('a.png', { expires: '2026-12-24' }) }, read, '2026-12-24')).toHaveLength(1);
  });
  it('shows one code once, even under two file names, with the earliest expiry', () => {
    const [m, ...rest] = sponsorMethods({ twqr: on('a.png'), linepay: on('copy.png', { payee: '王〇明', expires: '2027-01-01' }) }, read, '2026-12-24');
    expect(rest).toEqual([]);
    expect(m).toMatchObject({ ids: ['twqr', 'linepay'], payee: '王〇明', expires: '2027-01-01' });
    expect(m.how).toContain('LINE Pay Money 帳戶之間不能');
  });
});
