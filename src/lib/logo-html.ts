// One way to draw a logo everywhere (build time and browser). No official logo -> initials in a fixed style, never a made-up logo.
export interface LogoFile { file: string; w: number; h: number; dark?: boolean }
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const GENERIC = /^(?:台灣|臺灣|台中|臺中|台北|臺北|高雄|台南|臺南|桃園|新竹|彰化)(?=[\u4e00-\u9fff]{3})|股份有限公司|有限公司|企業社|【|】|「|」/g;
/** 振宇五金 -> 振宇, Bambu Lab -> BL, eSUN -> eS */
export function initials(name: string) {
  const n = name.normalize('NFKC').replace(GENERIC, '').trim() || name; const han = n.match(/[\u4e00-\u9fff]{1,2}/)?.[0]; if (han && !/^[A-Za-z]{2}/.test(n)) return han;
  const words = n.match(/[A-Za-z0-9]+/g) ?? []; return words.length > 1 ? (words[0]!.charAt(0) + words[1]!.charAt(0)).toUpperCase() : (words[0] ?? n)!.slice(0, 2);
}
const hue = (key: string) => [...key].reduce((a, c) => (a * 31 + c.codePointAt(0)!) % 360, 7);
/** The name always stands next to the logo, so the picture itself is hidden from screen readers. */
export function logoHtml(logo: LogoFile | null | undefined, name: string, base = '/', size = '', tone = name) {
  if (!logo) return `<span class="logo logo-text ${size}" style="--h:${hue(tone)}" aria-hidden="true">${esc(initials(name))}</span>`;
  return `<span class="logo${logo.dark ? ' logo-dark' : ''} ${size}" aria-hidden="true"><img src="${base}logos/${logo.file}" width="${logo.w}" height="${logo.h}" alt="" loading="lazy" decoding="async"></span>`;
}
