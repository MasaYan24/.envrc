import { Transaction, Balance } from './types';

const remarks = [
  { text: 'イオンスーパーマーケット', type: '2', min: 3000, max: 12000 },
  { text: 'セブンイレブン', type: '2', min: 300, max: 1500 },
  { text: 'ローソン', type: '2', min: 200, max: 1200 },
  { text: 'JR東日本 交通費', type: '2', min: 200, max: 5000 },
  { text: 'タクシー乗車', type: '2', min: 700, max: 3000 },
  { text: 'サイゼリヤ', type: '2', min: 600, max: 1500 },
  { text: 'スターバックス', type: '2', min: 400, max: 800 },
  { text: 'ユニクロ', type: '2', min: 3000, max: 15000 },
  { text: 'Amazon購入', type: '2', min: 500, max: 8000 },
  { text: 'Netflix利用料', type: '2', min: 1490, max: 1490 },
  { text: 'Spotify Premium', type: '2', min: 980, max: 980 },
  { text: '東京電力 電気料金', type: '2', min: 4000, max: 9000 },
  { text: '東京ガス ガス料金', type: '2', min: 2000, max: 5000 },
  { text: '東京都 水道料金', type: '2', min: 2000, max: 3500 },
  { text: 'ドコモ 携帯料金', type: '2', min: 2500, max: 5000 },
  { text: '家賃振込', type: '2', min: 80000, max: 80000 },
  { text: '調剤薬局', type: '2', min: 500, max: 2000 },
  { text: '内科クリニック', type: '2', min: 1500, max: 4000 },
  { text: 'カラオケ', type: '2', min: 1500, max: 3000 },
  { text: '映画館', type: '2', min: 1800, max: 2200 },
  { text: '給与振込', type: '1', min: 280000, max: 280000 },
  { text: '副業収入', type: '1', min: 20000, max: 50000 },
];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function dateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function generateMockTransactions(months = 3): Transaction[] {
  const now = new Date();
  const transactions: Transaction[] = [];
  let balance = 350000;

  for (let m = months - 1; m >= 0; m--) {
    const year = now.getFullYear();
    const month = now.getMonth() + 1 - m;
    const adjustedYear = month <= 0 ? year - 1 : year;
    const adjustedMonth = month <= 0 ? month + 12 : month;
    const daysInMonth = new Date(adjustedYear, adjustedMonth, 0).getDate();

    // 給与 (月初)
    const salary = 280000;
    balance += salary;
    transactions.push({
      transactionDate: dateStr(adjustedYear, adjustedMonth, 25),
      valueDate: dateStr(adjustedYear, adjustedMonth, 25),
      transactionType: '1',
      amount: String(salary),
      remarks: '給与振込',
      balance: String(balance),
      itemKey: `salary-${adjustedYear}-${adjustedMonth}`,
    });

    // 固定費
    const fixed = [
      { text: '家賃振込', amount: 80000 },
      { text: '東京電力 電気料金', amount: randomInt(4000, 9000) },
      { text: '東京ガス ガス料金', amount: randomInt(2000, 5000) },
      { text: '東京都 水道料金', amount: randomInt(2000, 3500) },
      { text: 'ドコモ 携帯料金', amount: randomInt(2500, 5000) },
      { text: 'Netflix利用料', amount: 1490 },
      { text: 'Spotify Premium', amount: 980 },
    ];

    for (const item of fixed) {
      balance -= item.amount;
      transactions.push({
        transactionDate: dateStr(adjustedYear, adjustedMonth, randomInt(1, 10)),
        valueDate: dateStr(adjustedYear, adjustedMonth, randomInt(1, 10)),
        transactionType: '2',
        amount: String(item.amount),
        remarks: item.text,
        balance: String(balance),
        itemKey: `${item.text}-${adjustedYear}-${adjustedMonth}`,
      });
    }

    // 変動費 (15〜25件)
    const count = randomInt(15, 25);
    const variableRemarks = remarks.filter(r => r.type === '2' && !fixed.some(f => f.text === r.text));
    for (let i = 0; i < count; i++) {
      const item = variableRemarks[randomInt(0, variableRemarks.length - 1)];
      const amount = randomInt(item.min, item.max);
      balance -= amount;
      const day = randomInt(1, daysInMonth);
      transactions.push({
        transactionDate: dateStr(adjustedYear, adjustedMonth, day),
        valueDate: dateStr(adjustedYear, adjustedMonth, day),
        transactionType: '2',
        amount: String(amount),
        remarks: item.text,
        balance: String(balance),
        itemKey: `var-${i}-${adjustedYear}-${adjustedMonth}-${Math.random()}`,
      });
    }
  }

  return transactions.sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
}

export const mockBalance: Balance = {
  accountId: 'MOCK001',
  accountTypeCode: '01',
  accountTypeName: '普通預金',
  balance: '350000',
  withdrawableAmount: '350000',
  baseDate: new Date().toISOString().split('T')[0],
  baseTime: '12:00:00+09:00',
  previousDayBalance: '340000',
  previousMonthBalance: '320000',
  currencyCode: 'JPY',
  currencyName: '日本円',
};
