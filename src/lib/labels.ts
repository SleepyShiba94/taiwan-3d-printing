export const evidenceLabels = {
  verified: '已查證',
  claim: '廠商宣稱',
  community: '社群回報',
  unknown: '未查到可靠資料',
} as const;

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
  filament: '線材',
  fasteners: '螺絲／螺母',
  magnets: '磁鐵',
  electronics: '電子零件',
  motion: '軸承／皮帶／線軌',
  parts: '印表機零件',
  hardware: '五金',
  adhesives: '膠水／樹脂',
  finishing: '打磨／上色',
  tools: '工具',
  storage: '防潮／收納',
  dryer: '烘乾設備',
  extrusion: '鋁擠型',
  materials: '板材／原料',
  crafts: '美術／模型',
  printers: '列印機',
  repair: '維修',
  services: '代印／加工',
} as const;
export const vendorKindKeys = Object.keys(vendorKinds) as [keyof typeof vendorKinds, ...(keyof typeof vendorKinds)[]];

export const substituteGroups = {
  fastener: '螺絲與固定', magnet: '磁鐵', motion: '軸承與傳動', hotend: '噴頭', bed: '平台', adhesive: '膠水',
  storage: '防潮收納', finishing: '後處理', filament: '線材', tool: '工具', electronics: '電子',
} as const;

const countryDisplayNames = new Intl.DisplayNames('zh-TW', { type: 'region' });

export function countryName(code: string): string {
  return countryDisplayNames.of(code.toUpperCase()) ?? code;
}

export function countryNames(codes: string[] | null | undefined): string {
  return codes?.map(countryName).join('、') || '未查到可靠資料';
}


export const reviewAuthorTypes = {
  individual: { label: '個人使用者', note: '' },
  vendor: { label: '賣家／品牌發布', note: '由販售者發布，有利益關係，不是獨立評測。' },
  sponsored: { label: '試用品／合作', note: '作者揭露取得免費試料或合作，請留意立場。' },
  unknown: { label: '身分不明', note: '' },
} as const;

export const reviewSentiments = {
  positive: '整體正面',
  mixed: '有條件好用',
  negative: '整體負面',
  question: '提問與回覆',
} as const;

export const reviewAspects = {
  'print-quality': '列印品質', consistency: '品質穩定度', diameter: '線徑', moisture: '受潮', smell: '氣味',
  spool: '線盤／繞線', color: '顏色／外觀', strength: '強度', value: '價格', support: '售後', availability: '供貨',
  adhesion: '平台附著', stringing: '牽絲', clogging: '堵頭／出料', heat: '耐熱',
} as const;
export const reviewAspectKeys = Object.keys(reviewAspects) as [keyof typeof reviewAspects, ...(keyof typeof reviewAspects)[]];

export const reviewSourceTypes = {
  customer: { label: '使用者經驗', note: '個人在自己的機器與環境下的經驗。' },
  'independent-test': { label: '獨立測試', note: '同條件比較或實測，樣本通常只有一捲。' },
  editorial: { label: '媒體試用', note: '媒體或部落格的試用文章。' },
  manufacturer: { label: '廠商說法', note: '品牌或賣家自己的說法，不是獨立評價。' },
} as const;

/** Community search entry points: links only (reference use), we do not scrape or summarise these sites. */
export function communitySearchLinks(name: string) {
  const q = encodeURIComponent(name);
  return [
    { label: 'PTT Printer3D 板搜尋', url: `https://www.ptt.cc/bbs/Printer3D/search?q=${q}` },
    { label: 'YouTube 搜尋（線材）', url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} 線材`)}` },
  ];
}
