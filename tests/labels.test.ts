import { describe, expect, it } from 'vitest';
import { channelKinds, countryName, countryNames, courseStatuses, makerspaceAccess, vendorKinds } from '../src/lib/labels';

describe('shared labels', () => {
  it('provides zh-TW labels for every requested enum group', () => {
    expect(channelKinds['brand-listed-reseller'].label).toBe('原廠名單列出的經銷商');
    expect(makerspaceAccess.certification.label).toBe('需完成認證或申請');
    expect(courseStatuses['in-progress']).toBe('進行中');
    expect(vendorKinds.hardware).toBe('五金');
    expect(vendorKinds.magnets).toBe('磁鐵');
  });

  it('formats ISO country codes in zh-TW', () => {
    expect(countryName('TW')).toMatch(/台灣|臺灣/);
    expect(countryNames(['TW', 'JP'])).toContain('日本');
    expect(countryNames(null)).toBe('未查到可靠資料');
  });
});


describe('community search links', () => {
  it('encodes the brand name and points only to search pages', async () => {
    const { communitySearchLinks } = await import('../src/lib/labels');
    const links = communitySearchLinks('印匠の糸 & Co');
    expect(links).toHaveLength(2);
    expect(links[0].url).toBe('https://www.ptt.cc/bbs/Printer3D/search?q=%E5%8D%B0%E5%8C%A0%E3%81%AE%E7%B3%B8%20%26%20Co');
    expect(links[1].url).toContain('youtube.com/results?search_query=');
    expect(links.every((l) => l.url.startsWith('https://'))).toBe(true);
  });
});
