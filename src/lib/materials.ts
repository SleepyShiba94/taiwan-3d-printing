// Material quick-reference for /tools/. Values transcribed from manufacturer pages (accessed 2026-12-02);
// they are that manufacturer's recommendations for its own filament, not universal rules.

const accessed = new Date('2026-12-02');

export const MATERIAL_SOURCES = {
  bambuDry: { url: 'https://wiki.bambulab.com/en/filament-acc/filament/dry-filament', title: 'Bambu Lab Wiki — Filament drying recommendations', publisher: 'Bambu Lab', accessed, quote: 'Convection oven Drying temperature (°C) and time (H)' },
  // Re-checked 2026-12-04: the enclosure table now lists PLA/PETG/TPU and their CF/GF variants as "Open-frame or enclosed printer".
  bambuTable: { url: 'https://wiki.bambulab.com/en/general/filament-guide-material-table', title: 'Bambu Lab Wiki — Filament guide material table', publisher: 'Bambu Lab', accessed: new Date('2026-12-04'), quote: 'Open-frame or enclosed printer' },
  prusaPla: { url: 'https://storage.googleapis.com/prusa3d-content-prod-14e8-wordpress-prusament-prod/2024/08/50ad5a54-24_08_20_sds_prusament-pla-by-prusa-polymers_en.pdf', title: 'Prusament PLA — Safety Data Sheet', publisher: 'Prusa Polymers', accessed, quote: '1,24 g/cm³' },
  prusaPetg: { url: 'https://storage.googleapis.com/prusa3d-content-prod-14e8-wordpress-prusament-prod/2023/10/9f8d2165-tds_prusament-petg_n_en.pdf', title: 'Prusament PETG — Technical Data Sheet', publisher: 'Prusa Polymers', accessed, quote: '1.27 ISO 1183' },
  prusaAsa: { url: 'https://storage.googleapis.com/prusa3d-content-prod-14e8-wordpress-prusament-prod/2024/05/bc8551ef-tds_prusament-asa_2024_en.pdf', title: 'Prusament ASA — Technical Data Sheet', publisher: 'Prusa Polymers', accessed, quote: '1.07 ISO 1183' },
  prusaPc: { url: 'https://prusament.com/wp-content/uploads/2022/10/PCBlend_Prusament_TDS_2022_16_EN.pdf', title: 'Prusament PC Blend — Technical Data Sheet', publisher: 'Prusa Polymers', accessed, quote: '1.22' },
};

/** Density presets (g/cm³) for the weight/length converter, each from a manufacturer data sheet. */
export const DENSITY_PRESETS = [
  { id: 'pla', label: 'PLA（Prusament）', density: 1.24, source: MATERIAL_SOURCES.prusaPla },
  { id: 'petg', label: 'PETG（Prusament）', density: 1.27, source: MATERIAL_SOURCES.prusaPetg },
  { id: 'asa', label: 'ASA（Prusament）', density: 1.07, source: MATERIAL_SOURCES.prusaAsa },
  { id: 'pc', label: 'PC Blend（Prusament）', density: 1.22, source: MATERIAL_SOURCES.prusaPc },
] as const;

export interface MaterialRow {
  material: string;
  nozzle: string;          // °C range
  hardenedNozzle: boolean; // Bambu: "Required"
  enclosure: 'recommended' | 'optional';
  dryRequired: boolean;    // Bambu: "Required" vs "Recommended"
  ovenDry: string;         // convection oven temperature & time
}

/** Bambu Lab's recommendations for its own filaments (material table + drying table). */
export const MATERIAL_ROWS: MaterialRow[] = [
  { material: 'PLA', nozzle: '190–240', hardenedNozzle: false, enclosure: 'optional', dryRequired: false, ovenDry: '50°C，8 小時' },
  { material: 'PLA-CF／GF', nozzle: '210–240', hardenedNozzle: true, enclosure: 'optional', dryRequired: false, ovenDry: '50–60°C，8 小時' },
  { material: 'PETG', nozzle: '240–270', hardenedNozzle: false, enclosure: 'optional', dryRequired: false, ovenDry: '60–65°C，8 小時' },
  { material: 'PETG-CF', nozzle: '240–270', hardenedNozzle: true, enclosure: 'optional', dryRequired: false, ovenDry: '60–65°C，8 小時' },
  { material: 'TPU（95A HF）', nozzle: '200–250', hardenedNozzle: false, enclosure: 'optional', dryRequired: true, ovenDry: '70°C，8 小時' },
  { material: 'ABS', nozzle: '240–280', hardenedNozzle: false, enclosure: 'recommended', dryRequired: false, ovenDry: '75–85°C，8 小時' },
  { material: 'ASA', nozzle: '240–280', hardenedNozzle: false, enclosure: 'recommended', dryRequired: false, ovenDry: '75–85°C，8 小時' },
  { material: 'PC', nozzle: '260–290', hardenedNozzle: false, enclosure: 'recommended', dryRequired: true, ovenDry: '75–85°C，8 小時' },
  { material: 'PA-CF／GF（尼龍纖維）', nozzle: '260–300', hardenedNozzle: true, enclosure: 'recommended', dryRequired: true, ovenDry: '75–85°C，8–12 小時' },
  { material: 'PVA（水溶支撐）', nozzle: '190–240', hardenedNozzle: false, enclosure: 'optional', dryRequired: true, ovenDry: '75–85°C，8–12 小時' },
];
