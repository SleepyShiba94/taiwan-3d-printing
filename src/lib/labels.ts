export const channelKinds = {
  'official-store': { label: '官方商店', explanation: '由品牌自行營運或由品牌官方明確指定的商店。' },
  'brand-listed-reseller': { label: '原廠名單列出的經銷商', explanation: '可在品牌官方經銷商名單中交叉確認的銷售通路。' },
  'seller-claimed-agent': { label: '店家自稱代理', explanation: '代理或授權身分目前只見於店家自己的說明，尚未由品牌名單確認。' },
  retailer: { label: '零售通路', explanation: '店家有販售商品，但不代表取得品牌授權或承接原廠保固。' },
  platform: { label: '電商平台刊登', explanation: '商品出現在電商平台；賣家、來源與保固仍須逐筆確認。' },
} as const;

export const makerspaceAccess = {
  bookable: { label: '可預約／租用機台', explanation: '公開資訊顯示一般使用者可依規則預約或付費使用。' },
  certification: { label: '需完成認證或申請', explanation: '使用前須完成訓練、認證、資格審查或場地申請。' },
  workshops: { label: '僅限課程與活動', explanation: '目前只確認可參加公開課程或活動，未確認能自由預約機台。' },
  restricted: { label: '主要供校內或學校', explanation: '設備主要服務校內師生或特定學校對象，校外使用須另行確認。' },
  contact: { label: '規則未公告，請先聯絡', explanation: '公開資料不足以確認一般民眾的使用條件，前往前應先詢問。' },
} as const;

export const courseStatuses = {
  registering: '報名中',
  upcoming: '即將開課',
  'in-progress': '進行中',
  ended: '已結束',
  cancelled: '已停開',
  available: '隨時可上',
  unknown: '請見官網',
} as const;

export const vendorKinds = {
  printers: '列印機',
  filament: '線材',
  parts: '零件',
  electronics: '電子',
  extrusion: '鋁擠型',
  hardware: '五金／磁鐵',
  dryer: '烘乾設備',
  repair: '維修',
} as const;

const countryDisplayNames = new Intl.DisplayNames('zh-TW', { type: 'region' });

export function countryName(code: string): string {
  return countryDisplayNames.of(code.toUpperCase()) ?? code;
}

export function countryNames(codes: string[] | null | undefined): string {
  return codes?.map(countryName).join('、') || '未查到可靠資料';
}

