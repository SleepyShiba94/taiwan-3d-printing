import { describe, expect, it } from 'vitest';
import { filamentLengthM, filamentMassG, median, printCost } from '../src/lib/tools';

describe('filament length/mass', () => {
  it('1 kg of 1.75 mm PLA (1.24 g/cm³) is about 335 m', () => {
    expect(filamentLengthM(1000, 1.24, 1.75)).toBeCloseTo(335.3, 0);
  });
  it('is the inverse of mass for length', () => {
    const m = filamentLengthM(250, 1.27, 2.85);
    expect(filamentMassG(m, 1.27, 2.85)).toBeCloseTo(250, 6);
  });
  it('rejects non-positive inputs', () => {
    expect(filamentLengthM(0, 1.24, 1.75)).toBeNaN();
    expect(filamentMassG(10, -1, 1.75)).toBeNaN();
  });
});

describe('print cost', () => {
  it('adds material, electricity and depreciation', () => {
    const r = printCost({ grams: 50, pricePerKg: 400, hours: 3, watts: 150, pricePerKwh: 3, machinePrice: 30000, machineLifeHours: 3000 });
    expect(r.material).toBeCloseTo(20);
    expect(r.kwh).toBeCloseTo(0.45);
    expect(r.electricity).toBeCloseTo(1.35);
    expect(r.depreciation).toBeCloseTo(30);
    expect(r.total).toBeCloseTo(51.35);
  });
  it('scales material and electricity by failure rate and splits per part', () => {
    const r = printCost({ grams: 100, pricePerKg: 500, hours: 0, watts: 0, pricePerKwh: 0, failureRate: 20, quantity: 4 });
    expect(r.material).toBeCloseTo(62.5);
    expect(r.perPart).toBeCloseTo(15.625);
  });
  it('treats missing optional values as zero', () => {
    const r = printCost({ grams: 10, pricePerKg: 300, hours: 1, watts: NaN, pricePerKwh: 3 });
    expect(r.electricity).toBe(0);
    expect(r.depreciation).toBe(0);
  });
});

describe('median', () => {
  it('handles odd, even and empty lists', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});
