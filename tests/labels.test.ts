import { describe, expect, it } from 'vitest';
import { channelKinds, countryName, countryNames, courseStatuses, makerspaceAccess, vendorKinds } from '../src/lib/labels';

describe('shared labels', () => {
  it('provides zh-TW labels for every requested enum group', () => {
    expect(channelKinds['brand-listed-reseller'].label).toBe('原廠名單列出的經銷商');
    expect(makerspaceAccess.certification.label).toBe('需完成認證或申請');
    expect(courseStatuses['in-progress']).toBe('進行中');
    expect(vendorKinds.hardware).toBe('五金／磁鐵');
  });

  it('formats ISO country codes in zh-TW', () => {
    expect(countryName('TW')).toMatch(/台灣|臺灣/);
    expect(countryNames(['TW', 'JP'])).toContain('日本');
    expect(countryNames(null)).toBe('未查到可靠資料');
  });
});

