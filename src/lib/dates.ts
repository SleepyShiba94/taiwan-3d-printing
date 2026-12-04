// One date format for the whole UI (e.g. 2026/12/3), always in Taiwan time so builds on a UTC runner and on a
// Taipei laptop render the same day. ISO strings stay in machine-readable places (JSON-LD, feed).

/** Formats a Date, or a YYYY-MM-DD string, as zh-TW 2026/12/3. */
export function fmtDate(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(`${value.slice(0, 10)}T00:00:00Z`) : value;
  return date.toLocaleDateString('zh-TW', { timeZone: 'Asia/Taipei' });
}
