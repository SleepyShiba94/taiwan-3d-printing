import { describe, expect, it } from 'vitest';
import { classifyTopic, normalizeCity, parseCsv, parseDate, parseFeeSplit, toCourse } from '../../scripts/lib/courses.mjs';

describe('classifyTopic', () => {
  it.each([
    ['Blender建模與3D列印智慧製造技術應用班', 'printing'],
    ['FDM 3D列印智慧製造設備班', 'printing'],
    ['積層製造實務', 'printing'],
    ['9031 Solidworks初階_產品造型設計暨3D列印實務班', 'printing'],
    ['SolidWorks電腦繪圖(夜間)', 'modeling'],
    ['9005 Blender 3D基礎入門A班', 'modeling'],
    ['Fusion 360 產品設計', 'modeling'],
    ['Webcam×GAI影像式3D掃描與模型重建實務班', 'scanning'],
  ])('%s → %s', (name, topic) => expect(classifyTopic(name)).toBe(topic));

  it.each([
    '3D室內空間設計與居家住宅風水格局規劃班',
    '3D無人機整合拆組飛行操作班',
    '3D光固化開發香氛文創商品製作班',
    '室內設計3D繪圖及AI渲染(假日班)(宜蘭)',
    '9007 BIM建模基礎A班',
    '西門子S7-1200可程式控制器PLC應用技術培訓班',
  ])('excludes %s', (name) => expect(classifyTopic(name)).toBeNull());
});

describe('normalizeCity', () => {
  it('maps 台 to official 臺 and keeps official names', () => {
    expect(normalizeCity('台北市')).toBe('臺北市');
    expect(normalizeCity('臺中市')).toBe('臺中市');
    expect(normalizeCity('新北市')).toBe('新北市');
    expect(normalizeCity('台東縣')).toBe('臺東縣');
  });
  it('returns 其他 for unknown', () => expect(normalizeCity('線上')).toBe('其他'));
});

describe('parseDate', () => {
  it('parses YYYYMMDD and ROC dates, rejects invalid', () => {
    expect(parseDate('20261205')).toBe('2026-12-05');
    expect(parseDate('1151205')).toBe('2026-12-05');
    expect(parseDate('20261332')).toBeNull();
    expect(parseDate('')).toBeNull();
  });
});

describe('parseCsv', () => {
  it('handles quoted fields, commas, escaped quotes, CRLF and BOM', () => {
    const csv = '﻿名稱,說明\r\n"甲,乙","他說""好"""\r\n丙,丁\r\n';
    expect(parseCsv(csv)).toEqual([
      { 名稱: '甲,乙', 說明: '他說"好"' },
      { 名稱: '丙', 說明: '丁' },
    ]);
  });
});

describe('parseFeeSplit', () => {
  it('reads student and government shares', () => {
    expect(parseFeeSplit('學員負擔：1840;政府負擔：3061')).toEqual({ student: 1840, government: 3061 });
    expect(parseFeeSplit('')).toEqual({ student: null, government: null });
  });
});

describe('toCourse', () => {
  const ctx = { today: '2026-12-02', source: { url: 'https://data.gov.tw/dataset/59296', title: 't', accessed: '2026-12-02' }, url: 'https://ojt.wda.gov.tw/ClassSearch' };
  const row = { 訓練單位名稱: '國立高雄科技大學', 縣市別辦訓地: '高雄市', 課程代碼: '171410', 課程名稱: 'Blender建模與3D列印智慧製造技術應用班', 訓練時數: '42', 每人訓練費用: '11000', 開訓日期: '20261205', 結訓日期: '20270123' };

  it('builds an industry-programme course', () => {
    expect(toCourse(row, 'industry', ctx)).toMatchObject({
      id: 'mol-171410', city: '高雄市', hours: 42, fee_twd: 11000, start: '2026-12-05', end: '2027-01-23', topic: 'printing', program: '產業人才投資方案',
    });
  });
  it('drops courses that already ended', () => {
    expect(toCourse({ ...row, 結訓日期: '20261201' }, 'industry', ctx)).toBeNull();
  });
  it('builds a branch course with fee split', () => {
    const b = toCourse({ 辦理單位: '勞動力發展署桃竹苗分署', 訓練地點: '桃園市', 課程代碼: '1', 課程名稱: '3D列印商品創意製作(週六)', 訓練時數: '60', 負擔費用: '學員負擔：1860;政府負擔：2793', 開訓日期: '20270116', 結訓日期: '20270410' }, 'branch', ctx);
    expect(b).toMatchObject({ id: 'mol-b1', fee_twd: 4653, student_fee_twd: 1860, provider: '勞動力發展署桃竹苗分署', program: '分署自辦在職訓練' });
  });
});
