// Shared by the Worker (validation) and the pages (labels). Keep ids stable: they are stored in the database.
export const MODEL_CATEGORIES = {
  home: '居家收納與裝飾', utility: '實用工具與修繕', printer: '印表機配件與測試件', gadgets: '3C 與電子外殼',
  toys: '玩具與公仔', fidgets: '可動與紓壓', games: '桌遊與遊戲', hobby: '模型、攝影與戶外', education: '教具與輔具', seasonal: '節慶與台灣文化', other: '其他',
} as const;
export type ModelCategory = keyof typeof MODEL_CATEGORIES;

/** Plain-language meaning first: most people do not know licence codes. */
export const LICENSES = {
  'CC BY 4.0': { short: '可自由使用，需標示作者', print: true, remix: true, sell: true },
  'CC BY-SA 4.0': { short: '可自由使用，需標示作者，改作要用相同授權', print: true, remix: true, sell: true },
  'CC BY-NC 4.0': { short: '限非商業使用，需標示作者', print: true, remix: true, sell: false },
  'CC BY-NC-SA 4.0': { short: '限非商業使用，需標示作者，改作要用相同授權', print: true, remix: true, sell: false },
  'CC BY-ND 4.0': { short: '可使用與販售，但不可散布改作版本', print: true, remix: false, sell: true },
  'CC BY-NC-ND 4.0': { short: '限非商業使用，不可散布改作版本', print: true, remix: false, sell: false },
  'CC0 1.0': { short: '放棄所有權利，任何人都能自由使用', print: true, remix: true, sell: true },
  'All rights reserved': { short: '保留所有權利，只供個人列印', print: true, remix: false, sell: false },
} as const;
export type License = keyof typeof LICENSES;

export const PRINT_MATERIALS = ['PLA', 'PETG', 'ABS', 'ASA', 'TPU', 'PA（尼龍）', 'PC', 'PLA-CF', 'PETG-CF', 'PA-CF', '其他'] as const;
export const SUPPORT_OPTIONS = { none: '不需要', some: '少量', needed: '需要' } as const;
export const REPORT_REASONS = { copyright: '侵犯著作權或盜用', prohibited: '違禁或違法內容', unsafe: '有安全疑慮', spam: '廣告或洗版', other: '其他' } as const;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_FILES = 10;
export const MAX_IMAGES = 8;
