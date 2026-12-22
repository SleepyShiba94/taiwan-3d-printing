/** Words people type → words used on this site. Used by the site search when the typed words find too little. */
export const SYNONYMS: [RegExp, string][] = [
  [/銅螺母|銅柱|埋入螺母|嵌件|insert/i, '熱熔螺母'], [/強力磁鐵|吸鐵|neodymium/i, '釹鐵硼磁鐵'], [/耗材|料|filament/i, '線材'],
  [/噴嘴|nozzle/i, '噴頭'], [/熱床|床板|底板|build ?plate/i, '平台'], [/拉絲|毛邊|stringing/i, '牽絲'], [/翹邊|翹起|warp/i, '翹曲'],
  [/塞住|塞頭|堵塞|clog/i, '堵頭'], [/潮濕|濕氣|除濕|dry/i, '受潮'], [/錯層|層移|layer ?shift/i, '層偏移'], [/拓竹|竹子|bambu/i, 'Bambu Lab'],
  [/創想|creality/i, 'Creality'], [/三綠|sunlu/i, 'SUNLU'], [/易生|esun/i, 'eSUN'], [/補助|上課|教學/i, '課程'], [/代印|代工|創客|maker/i, '自造空間'],
  [/壞掉|維修|送修|repair/i, '維修'], [/便宜|多少錢|價錢/i, '價格'], [/螺絲|screw/i, 'M3 螺絲'], [/膠水|黏/i, '瞬間膠'],
];
export const alternatives = (q: string): string[] => [...new Set(SYNONYMS.filter(([re, to]) => re.test(q) && !q.includes(to)).map(([re, to]) => (q.replace(re, to).trim())))].slice(0, 2);
