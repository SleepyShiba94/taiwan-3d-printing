// Pure maths for the /tools/ calculators (unit-tested in tests/tools.test.ts).

/** Cross-section area of a filament in mm². */
const area = (diameterMm: number) => Math.PI * (diameterMm / 2) ** 2;

/** Filament length in metres for a given mass (g), density (g/cm³) and diameter (mm). */
export function filamentLengthM(massG: number, densityGcm3: number, diameterMm: number): number {
  if (!(massG > 0 && densityGcm3 > 0 && diameterMm > 0)) return NaN;
  const volumeMm3 = (massG / densityGcm3) * 1000; // cm³ -> mm³
  return volumeMm3 / area(diameterMm) / 1000; // mm -> m
}

/** Filament mass in grams for a given length (m), density (g/cm³) and diameter (mm). */
export function filamentMassG(lengthM: number, densityGcm3: number, diameterMm: number): number {
  if (!(lengthM > 0 && densityGcm3 > 0 && diameterMm > 0)) return NaN;
  const volumeCm3 = (area(diameterMm) * lengthM * 1000) / 1000; // mm³ -> cm³
  return volumeCm3 * densityGcm3;
}

export interface CostInput {
  grams: number;          // filament used per print (slicer estimate)
  pricePerKg: number;     // NT$/kg
  hours: number;          // print time
  watts: number;          // average printer power draw
  pricePerKwh: number;    // NT$ per kWh (user's own bill average)
  failureRate?: number;   // 0–100 %, inflates material + electricity
  machinePrice?: number;  // NT$, optional depreciation
  machineLifeHours?: number;
  quantity?: number;      // parts per print
}

export interface CostResult { material: number; electricity: number; depreciation: number; total: number; perPart: number; kwh: number }

const nonNeg = (n: number | undefined) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0);

/** Cost of one print job. Missing optional inputs count as zero; failure rate scales material and electricity. */
export function printCost(input: CostInput): CostResult {
  const kwh = (nonNeg(input.watts) * nonNeg(input.hours)) / 1000;
  const failureFactor = 1 / (1 - Math.min(nonNeg(input.failureRate), 90) / 100);
  const material = (nonNeg(input.grams) / 1000) * nonNeg(input.pricePerKg) * failureFactor;
  const electricity = kwh * nonNeg(input.pricePerKwh) * failureFactor;
  const life = nonNeg(input.machineLifeHours);
  const depreciation = life ? (nonNeg(input.machinePrice) / life) * nonNeg(input.hours) : 0;
  const total = material + electricity + depreciation;
  const quantity = Math.max(1, Math.floor(nonNeg(input.quantity)) || 1);
  return { material, electricity, depreciation, total, perPart: total / quantity, kwh };
}

/** Median of a list of numbers (null when empty). */
export function median(values: number[]): number | null {
  const v = values.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}
