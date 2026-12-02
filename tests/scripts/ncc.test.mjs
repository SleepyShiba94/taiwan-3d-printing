import { describe, expect, it } from 'vitest';
import { normBrand, selectApprovals, ymdToIso } from '../../scripts/lib/ncc.mjs';

const row = (o) => ({ 設備名稱: '3D Printer', 廠牌: 'bambulab', 型號: 'X', 申請廠商: '甲公司', 製造廠商: '', 審驗日期: '20250529', 填報貿易e網的認證號碼: 'CCAH25LP0001T1', 審定證明編號: '', 驗證明是否仍屬有效: 'Y', ...o });
const brands = new Map([['bambu-lab', ['bambulab', 'Bambu Lab']], ['creality', ['CREALITY創想三維', 'CREALITY']]]);

describe('NCC approvals', () => {
  it('normalises brand labels and dates', () => {
    expect(normBrand(' Bambu  Lab ')).toBe('bambulab');
    expect(ymdToIso('20250529')).toBe('2025-05-29');
    expect(ymdToIso('2025')).toBeNull();
  });

  it('matches brand labels exactly, not by substring of company names', () => {
    const out = selectApprovals([
      row({ 廠牌: 'Bambu Lab', 型號: 'PF003-D' }),
      row({ 廠牌: 'mto', 型號: 'D1', 製造廠商: '深圳市可為創想智慧科技有限公司', 填報貿易e網的認證號碼: 'C2' }),
      row({ 廠牌: 'CREALITY創想三維', 型號: 'K2 Plus', 填報貿易e網的認證號碼: 'C3' }),
    ], brands);
    expect(out.map((r) => [r.brand_id, r.model])).toEqual([['bambu-lab', 'PF003-D'], ['creality', 'K2 Plus']]);
  });

  it('keeps blank manufacturer as null, flags invalid certificates and drops duplicates', () => {
    const out = selectApprovals([
      row({ 型號: 'A1', 驗證明是否仍屬有效: 'N' }),
      row({ 型號: 'A1', 驗證明是否仍屬有效: 'N' }),
      row({ 型號: 'XYZ', 製造廠商: ' Cal-Comp Electronics (Thailand)\n Public Company Limited ', 填報貿易e網的認證號碼: 'C9' }),
    ], brands);
    expect(out).toHaveLength(2);
    expect(out.find((r) => r.model === 'A1')).toMatchObject({ manufacturer: null, valid: false, approved: '2025-05-29' });
    expect(out.find((r) => r.model === 'XYZ').manufacturer).toBe('Cal-Comp Electronics (Thailand) Public Company Limited');
  });
});
