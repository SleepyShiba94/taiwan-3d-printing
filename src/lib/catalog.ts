export interface PriceRecordLike {
  id: string;
  data: {
    source_id: string;
    price_twd: number;
    weight_g: number;
    captured_at: Date;
  };
}

export function pricePerKg(priceTwd: number, weightG: number): number {
  return Math.round((priceTwd / weightG) * 1000);
}

export function latestPricePerSource<T extends PriceRecordLike>(records: T[]): T[] {
  const latest = new Map<string, T>();
  for (const record of records) {
    const existing = latest.get(record.data.source_id);
    if (!existing || record.data.captured_at > existing.data.captured_at) latest.set(record.data.source_id, record);
  }
  return [...latest.values()];
}

export function previousPrice<T extends PriceRecordLike>(record: T, records: T[]): T | undefined {
  return records
    .filter((item) => item.data.source_id === record.data.source_id && item.data.captured_at < record.data.captured_at)
    .sort((a, b) => b.data.captured_at.getTime() - a.data.captured_at.getTime())[0];
}

const regions = {
  北部: ['基隆市', '臺北市', '新北市', '桃園市', '新竹市', '新竹縣', '宜蘭縣'],
  中部: ['苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣'],
  南部: ['嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣'],
  東部與離島: ['花蓮縣', '臺東縣', '澎湖縣', '金門縣', '連江縣'],
} as const;

export type TaiwanRegion = keyof typeof regions;

export function regionForCity(city: string): TaiwanRegion {
  return (Object.entries(regions).find(([, cities]) => (cities as readonly string[]).includes(city))?.[0] ?? '東部與離島') as TaiwanRegion;
}

export function groupByRegion<T extends { data: { city: string } }>(items: T[]): Record<TaiwanRegion, T[]> {
  const grouped: Record<TaiwanRegion, T[]> = { 北部: [], 中部: [], 南部: [], 東部與離島: [] };
  for (const item of items) grouped[regionForCity(item.data.city)].push(item);
  return grouped;
}

