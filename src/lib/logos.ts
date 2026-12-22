// Official logos collected by scripts/fetch_logos.py. Keys: brand:esun, printer:prusa, vendor:icshop, chain:zhenyu, shop:<id>.
import data from '../data/generated/logos.json';
import type { LogoFile } from './logo-html';
interface Item extends LogoFile { source: string; page: string; method: string; accessed: string }
const items = data.items as unknown as Record<string, Item>; const ids = data.ids as Record<string, string>;
export const logoFor = (key: string): Item | null => items[ids[key]] ?? null;
export const logoFiles = items;
export const logoNote = data.note;
