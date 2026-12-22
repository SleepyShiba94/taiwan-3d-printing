export const SITE_NAME = '台灣 3D 列印資訊網';
export const MODELS_NAME = 'STLFormosa 模型分享';
export const modelsEnabled = import.meta.env.PUBLIC_MODELS !== '0';

/** Navigation follows what people want to do, not how the data is stored. */
export const navGroups: { label: string; items: [string, string, string][] }[] = [
  { label: '線材', items: [
    ['線材評價', '/reviews/', '好不好印、常見問題、適合誰'], ['比線材價格', '/prices/', '每週更新的 NT$/kg'],
    ['品牌目錄', '/filaments/', '公司、材料、台灣通路'], ['品牌產地比較', '/filaments/compare/', '誰的品牌、在哪裡做'],
  ] },
  { label: '買東西', items: [
    ['去哪裡買', '/buy/', '螺絲、磁鐵、電子、工具、上色'], ['附近實體店', '/stores/', '依縣市找店、看地圖'], ['零件規格與單價', '/parts/', '選購重點與單價比較'],
    ['替代方案', '/substitutes/', '買不到或太貴時可以用什麼'], ['印表機與保固', '/printers/', '通路、維修、NCC 型號'],
  ] },
  ...(modelsEnabled ? [{ label: '模型', items: [
    ['找模型', '/models/', '瀏覽、預覽、下載'], ['分享模型', '/models/upload/', '三步驟上傳'], ['創作者', '/creators/', '看看誰在分享'], ['我的模型與收藏', '/account/', '登入、管理、個人頁'],
  ] as [string, string, string][] }] : []),
  { label: '學習', items: [
    ['印壞了怎麼辦', '/troubleshooting/', '依症狀找原因'], ['入門與指南', '/guides/', '從第一次列印開始'], ['課程與補助', '/learn/', '政府補助課程'],
    ['自造空間', '/makerspaces/', '不用買機器也能印'], ['活動展覽', '/events/', '近期活動'], ['社群', '/community/', '發問與交流'],
  ] },
];
