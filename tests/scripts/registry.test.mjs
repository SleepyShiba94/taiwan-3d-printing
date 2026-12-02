import { describe, expect, it } from 'vitest';
import { deflateRawSync } from 'node:zlib';
import { addressKey, buildCompanyRecord, districtOf, parsePrcCsv, rocToIso, unzipFirst } from '../../scripts/lib/registry.mjs';
import { parseCsvRows } from '../../scripts/lib/courses.mjs';

/** Builds a minimal one-file deflated ZIP for testing. */
function makeZip(name, content) {
  const data = Buffer.from(content, 'utf8');
  const comp = deflateRawSync(data);
  const nameBuf = Buffer.from(name);
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8);
  local.writeUInt32LE(comp.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuf.length, 26);
  const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(8, 10);
  cd.writeUInt32LE(comp.length, 20); cd.writeUInt32LE(data.length, 24); cd.writeUInt16LE(nameBuf.length, 28); cd.writeUInt32LE(0, 42);
  const cdOffset = 30 + nameBuf.length + comp.length;
  const eocd = Buffer.alloc(22); eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(1, 8); eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(46 + nameBuf.length, 12); eocd.writeUInt32LE(cdOffset, 16);
  return Buffer.concat([local, nameBuf, comp, cd, nameBuf, eocd]);
}

describe('registry helpers', () => {
  it('unzips the first file of a deflated archive', () => {
    const out = unzipFirst(makeZip('11510.csv', '工廠名稱,統一編號\n甲廠,12345678\n'));
    expect(out.name).toBe('11510.csv');
    expect(out.data.toString('utf8')).toContain('甲廠');
  });

  it('converts ROC and Gregorian dates', () => {
    expect(rocToIso('0690411')).toBe('1980-04-11');
    expect(rocToIso('1150701')).toBe('2026-07-01');
    expect(rocToIso('20090702')).toBe('2009-07-02');
    expect(rocToIso('11509')).toBe('2026-09');
    expect(rocToIso('')).toBeNull();
  });

  it('normalises addresses so registry and factory spellings match', () => {
    const a = addressKey('桃園市平鎮區延平路3段223號(1樓)');
    expect(a).toBe('桃園市平鎮區|延平路3段|223');
    expect(addressKey('桃園市平鎮區廣仁里延平路三段223號')).toBe(a);
    expect(addressKey('桃園市平鎮區廣仁里12鄰延平路三段２２３號')).toBe(a);
    expect(addressKey('台中市北區頂厝里崇德路一段631號16樓之1')).toBe('臺中市北區|崇德路1段|631');
  });

  it('keeps 之/巷 numbers so neighbouring buildings do not match', () => {
    expect(addressKey('桃園市平鎮區廣仁里延平路三段223之1號')).not.toBe(addressKey('桃園市平鎮區延平路3段223號'));
    expect(addressKey('新北市中和區民利街118巷4號')).toBe('新北市中和區|民利街|118巷4');
  });

  it('extracts district without street detail', () => {
    expect(districtOf('桃園市平鎮區延平路3段223號')).toBe('桃園市平鎮區');
    expect(districtOf('新竹縣竹北市嘉興路338巷8號')).toBe('新竹縣竹北市');
    expect(districtOf('彰化縣員林市南平里員林大道五段151號')).toBe('彰化縣員林市');
  });

  it('parses the PRC list despite its malformed header quotes', () => {
    const csv = '""核准月年",陸資投資人名稱,投資型態,國內被投資事業名稱,統一編號,地址,"投資金額（新台幣）",行業分類,備註\n'
      + '09807,大陸商甲公司,設立分公司,大陸商甲公司,28982159, 臺北市 ," 500,000 ",運輸及倉儲業,\n';
    const rows = parsePrcCsv(csv, parseCsvRows);
    expect(rows).toHaveLength(1);
    expect(rows[0][4].trim()).toBe('28982159');
  });

  it('builds a record with legal-entity directors only and own vs same-address factories', () => {
    const factory = (name, no, addr) => ({ 工廠名稱: name, 工廠登記編號: '1', 工廠地址: addr, 統一編號: no, 產業類別: '22塑膠製品製造業  ', 主要產品: '220塑膠製品、' });
    const rec = buildCompanyRecord({
      no: '11111111',
      basic: { Company_Name: '甲股份有限公司', Company_Status_Desc: '核准設立', Company_Setup_Date: '0690411', Paid_In_Capital_Amount: 5000000, Equity_Amt: 500000, Company_Location: '桃園市平鎮區延平路3段223號' },
      directors: [
        { Person_Position_Name: '董事長', Person_Name: '王小明', Juristic_Person_Name: '', Person_Shareholding: 10 },
        { Person_Position_Name: '董事', Person_Name: '李大華', Juristic_Person_Name: '乙投資股份有限公司', Person_Shareholding: 900 },
      ],
      factories: [factory('甲廠', '11111111', '新竹縣湖口鄉中正路1號'), factory('丙公司中壢廠', '22222222', '桃園市平鎮區廣仁里延平路三段223號'), factory('丁廠', '33333333', '桃園市平鎮區延平路三段223之1號')],
      prcRows: [],
      foreignRows: [{ 統一編號: '11111111', 核准日期: '20090702' }],
    });
    expect(rec.setup_date).toBe('1980-04-11');
    expect(rec.district).toBe('桃園市平鎮區');
    expect(rec.corporate_directors).toEqual([{ position: '董事', entity: '乙投資股份有限公司', shares: 900, share_pct: 0.2 }]);
    expect(rec.issued_shares).toBe(500000);
    expect(JSON.stringify(rec)).not.toContain('王小明');
    expect(JSON.stringify(rec)).not.toContain('李大華');
    expect(rec.factories.map((f) => f.name)).toEqual(['甲廠']);
    expect(rec.factories[0].products).toEqual(['220塑膠製品']);
    expect(rec.same_address_factories.map((f) => f.name)).toEqual(['丙公司中壢廠']);
    expect(rec.foreign_investment_approved).toBe('2009-07-02');
    expect(rec.prc_investment).toEqual([]);
  });
});
