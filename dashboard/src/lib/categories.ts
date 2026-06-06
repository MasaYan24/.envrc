const RULES: { category: string; keywords: string[] }[] = [
  { category: '食費', keywords: ['スーパー', 'コンビニ', '飲食', 'レストラン', 'ランチ', 'マクドナルド', 'セブン', 'ローソン', 'ファミマ', 'ファミリーマート', '吉野家', 'すき家', '食堂', 'うどん', 'そば', 'カフェ', 'コーヒー', 'スタバ', 'ドトール', 'サイゼリヤ', '松屋', 'FOOD', 'GROCERY'] },
  { category: '交通費', keywords: ['交通', '電車', 'バス', 'JR', '鉄道', 'タクシー', 'SUICA', 'PASMO', '新幹線', '高速', 'ETC', 'UBER'] },
  { category: '医療費', keywords: ['病院', '薬局', 'クリニック', '医院', 'ドラッグ', '歯科', '診療', '調剤'] },
  { category: '住居費', keywords: ['家賃', '管理費', '不動産', '賃貸', '住宅', 'マンション', 'アパート'] },
  { category: '光熱費', keywords: ['電気', 'ガス', '水道', '電力', 'TEPCO', '東京電力', '東京ガス', '大阪ガス', '関西電力'] },
  { category: '娯楽費', keywords: ['映画', 'ゲーム', '音楽', 'NETFLIX', 'AMAZON', 'SPOTIFY', '旅行', 'ホテル', 'カラオケ', 'スポーツ', 'GYM', 'ジム'] },
  { category: '通信費', keywords: ['携帯', 'スマホ', 'NTT', 'ドコモ', 'AU', 'SOFTBANK', 'ソフトバンク', 'インターネット', '楽天モバイル', 'INTERNET'] },
  { category: '衣服費', keywords: ['ユニクロ', '洋服', 'ファッション', 'ZARA', 'H&M', 'アパレル', '靴', 'バッグ', 'UNIQLO'] },
  { category: '教育費', keywords: ['書籍', '本屋', '教育', '塾', '学習', '大学', 'セミナー', 'UDEMY', 'BOOK'] },
  { category: '保険', keywords: ['保険', '生命保険', '医療保険', '損保', 'INSURANCE'] },
];

export function categorize(remarks: string): string {
  const upper = remarks.toUpperCase();
  for (const rule of RULES) {
    for (const keyword of rule.keywords) {
      if (upper.includes(keyword.toUpperCase())) {
        return rule.category;
      }
    }
  }
  return 'その他';
}

export const CATEGORY_COLORS: Record<string, string> = {
  '食費': '#FF6B6B',
  '交通費': '#4ECDC4',
  '医療費': '#45B7D1',
  '住居費': '#96CEB4',
  '光熱費': '#FFD93D',
  '娯楽費': '#C77DFF',
  '通信費': '#6BCB77',
  '衣服費': '#F7B731',
  '教育費': '#A29BFE',
  '保険': '#74B9FF',
  'その他': '#B2BEC3',
};
