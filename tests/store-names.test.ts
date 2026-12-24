import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// Map data once listed a church (傳動教會), a cram school and adult doll shops (矽膠娃娃) as suppliers.
it('keeps places that are no suppliers out of the shop list', () => {
  const { stores } = JSON.parse(readFileSync('src/data/generated/stores.json', 'utf8')) as { stores: { name: string }[] };
  expect(stores.map((s) => s.name).filter((n) => /矽膠娃娃|人形美術館|情趣|教會|補習班|美睫|按摩|手藝茶|車床天地/.test(n))).toEqual([]);
  expect(stores.length).toBeGreaterThan(9000);
});
