// 「支持開發者」, ported from the Taiwan Women's Safety Map project. Everything lives in src/config/sponsor.json.
// The site shows the owner's ORIGINAL receiving-code images: it never generates, edits or re-encodes a code,
// never calls a payment API and never records who pays. Nothing usable configured = no page and no link.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** Display order. `how` follows the providers' own help pages; no app menu names are invented. Names are plain text: no permission to use the logos. */
export const METHODS = {
  twqr: { name: 'TWQR 跨機構轉帳', how: '用銀行或電子支付 App 的 TWQR 掃碼轉帳功能' },
  jkopay: { name: '街口支付', how: '用街口支付 App 掃碼（只限街口帳戶付款）' },
  linepay: { name: 'LINE Pay（LINE Pay Money）', how: '用其他銀行或電子支付 App 的 TWQR 掃碼轉帳功能（LINE Pay Money 帳戶之間不能用這個碼轉帳）' },
};

const fileName = (v) => (typeof v === 'string' && /^[\w\u4e00-\u9fff-][\w\u4e00-\u9fff.-]{0,79}\.(png|jpe?g|webp)$/i.test(v.trim()) && !v.includes('..') ? v.trim() : null);
export const taipeiToday = (now = new Date()) => new Date(now.getTime() + 8 * 3600e3).toISOString().slice(0, 10);

/** Usable methods. `read(name)` returns the image bytes or null. The same image under two methods is one code and is shown once. */
export function sponsorMethods(config, read, today = taipeiToday()) {
  const cards = [];
  for (const [id, method] of Object.entries(METHODS)) {
    const c = config?.[id];
    if (c?.enabled !== true) continue;
    const image = fileName(c.image);
    const bytes = image && read(image);
    if (!bytes) { console.warn(`[sponsor] ${id} is enabled but its image is missing or not allowed: "${c.image}". Hidden.`); continue; }
    if (c.expires && !/^\d{4}-\d{2}-\d{2}$/.test(c.expires)) { console.warn(`[sponsor] ${id}: expires must be YYYY-MM-DD. Hidden.`); continue; }
    if (c.expires && c.expires < today) { console.warn(`[sponsor] ${id} expired on ${c.expires}. Hidden.`); continue; }
    const hash = createHash('sha256').update(bytes).digest('hex');
    const payee = typeof c.payee === 'string' ? c.payee.trim().slice(0, 30) : '';
    const same = cards.find((x) => x.hash === hash);
    if (same) {
      same.ids.push(id); same.name += `／${method.name}`; same.payee ||= payee;
      if (c.expires && (!same.expires || c.expires < same.expires)) same.expires = c.expires;
      // One code for TWQR and LINE Pay is LINE Pay Money's own TWQR code, so its limits apply.
      same.how = same.ids.includes('linepay') ? method.how : `${same.how}；或${method.how}`;
      if (same.ids.join() === 'twqr,linepay') same.name = 'TWQR 跨機構轉帳（LINE Pay Money 帳戶）';
    } else cards.push({ ids: [id], name: method.name, how: method.how, image, payee, expires: c.expires || '', hash });
  }
  return cards;
}

/** Methods for this build, read from the project folder. */
export function configuredMethods(root = process.cwd()) {
  const read = (name) => { const f = path.join(root, 'public/qr', name); return existsSync(f) ? readFileSync(f) : null; };
  return sponsorMethods(JSON.parse(readFileSync(path.join(root, 'src/config/sponsor.json'), 'utf8')), read);
}
