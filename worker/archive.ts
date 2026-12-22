// Checks an uploaded file from a few small range reads, so even large files cost almost no CPU or memory.
export type Reader = (offset: number, length: number) => Promise<Uint8Array>;

const BLOCKED = /\.(exe|bat|cmd|com|scr|ps1|vbs|js|jse|wsf|msi|dll|lnk|jar|hta|reg|sh|apk|app|dmg|iso)$/i;
const MODEL_ENTRY = /\.(stl|3mf|step|stp|obj|scad|f3d|fcstd|amf|ply|igs|iges|blend|sldprt|sldasm)$/i;
export const MODEL_FILE = /\.(stl|3mf|zip|step|stp)$/i;
const MAX_ENTRIES = 3000;
const MAX_UNPACKED = 600 * 1024 * 1024;

const u16 = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8);
const u32 = (b: Uint8Array, o: number) => (u16(b, o) | (u16(b, o + 2) << 16)) >>> 0;

/** Returns a zh-TW reason when the file must be refused, else null. */
export async function inspectFile(filename: string, size: number, read: Reader): Promise<string | null> {
  const ext = filename.toLowerCase().split('.').pop() ?? '';
  const head = await read(0, Math.min(size, 1024));
  const ascii = new TextDecoder('latin1').decode(head);
  if (ext === 'stl') {
    const triangles = size >= 84 ? u32(head, 80) : 0;
    if (triangles > 0 && size >= 84 + 50 * triangles) return null; // some exporters append trailing bytes
    if (size === 84 && triangles === 0) return 'STL 檔裡沒有任何面，請重新匯出。';
    if (/^\s*solid/i.test(ascii) && /facet\s+normal/i.test(ascii)) return null;
    return '這不是完整的 STL 檔，可能是匯出或上傳中斷。請從建模或切片軟體重新匯出。';
  }
  if (ext === 'step' || ext === 'stp') return ascii.trimStart().startsWith('ISO-10303-21') ? null : '這不是有效的 STEP 檔。';
  if (ext !== 'zip' && ext !== '3mf') return '只接受 STL、3MF、STEP 或 ZIP 檔。';
  if (u32(head, 0) !== 0x04034b50) return `這不是有效的 ${ext.toUpperCase()} 檔，請重新匯出。`;

  const tailLength = Math.min(size, 65_557);
  const tail = await read(size - tailLength, tailLength);
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i -= 1) if (u32(tail, i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return '壓縮檔不完整，請重新匯出或重新壓縮。';
  const count = u16(tail, eocd + 10);
  const dirSize = u32(tail, eocd + 12);
  const dirOffset = u32(tail, eocd + 16);
  if (count > MAX_ENTRIES || dirSize > 2_000_000 || dirOffset + dirSize > size) return '壓縮檔內的檔案過多或結構異常。';
  const dir = await read(dirOffset, dirSize);
  let at = 0; let unpacked = 0; let packed = 0; let usable = false;
  for (let i = 0; i < count; i += 1) {
    if (at + 46 > dir.length || u32(dir, at) !== 0x02014b50) return '壓縮檔目錄損毀，請重新壓縮。';
    if (u16(dir, at + 8) & 1) return '不接受有密碼的壓縮檔。';
    packed += u32(dir, at + 20); unpacked += u32(dir, at + 24);
    const nameLength = u16(dir, at + 28);
    const name = new TextDecoder().decode(dir.subarray(at + 46, at + 46 + nameLength));
    if (/(^|[\\/])\.\.([\\/]|$)|^[\\/]|^[a-z]:/i.test(name)) return '壓縮檔包含不安全的路徑。';
    if (BLOCKED.test(name)) return `壓縮檔裡有不允許的檔案（${name.split(/[\\/]/).pop()}）。請移除執行檔與腳本後再上傳。`;
    if (ext === '3mf' ? /\.model$/i.test(name) : MODEL_ENTRY.test(name)) usable = true;
    at += 46 + nameLength + u16(dir, at + 30) + u16(dir, at + 32);
  }
  if (unpacked > MAX_UNPACKED || (unpacked > 50_000_000 && unpacked > packed * 200)) return '壓縮檔解開後過大，無法接受。';
  if (!usable) return ext === '3mf' ? '這個 3MF 裡沒有模型資料。' : 'ZIP 裡沒有找到 STL、3MF、STEP 等模型檔。';
  return null;
}

/** Image type from its first bytes; null when it is not JPEG, PNG or WebP. */
export function sniffImage(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (u32(b, 0) === 0x474e5089) return 'image/png';
  if (u32(b, 0) === 0x46464952 && u32(b, 8) === 0x50424557) return 'image/webp';
  return null;
}
