import { Transaction } from './types';

// 各行のCSV形式に対応したパーサー
// 現時点では汎用フォーマットと主要銀行のフォーマットをサポート

interface CsvColumn {
  date: number;
  description: number;
  debit: number;
  credit: number;
  balance: number;
}

function detectFormat(headers: string[]): CsvColumn | null {
  const h = headers.map(h => h.trim().replace(/"/g, '').toLowerCase());

  // みずほ銀行
  if (h.includes('取引日') || h.includes('摘要')) {
    return {
      date: h.findIndex(x => x.includes('取引日') || x.includes('日付')),
      description: h.findIndex(x => x.includes('摘要') || x.includes('内容')),
      debit: h.findIndex(x => x.includes('出金') || x.includes('支払')),
      credit: h.findIndex(x => x.includes('入金') || x.includes('受取')),
      balance: h.findIndex(x => x.includes('残高')),
    };
  }

  // 三菱UFJ / 三井住友 など
  if (h.includes('date') || h.includes('description')) {
    return {
      date: h.findIndex(x => x.includes('date')),
      description: h.findIndex(x => x.includes('description') || x.includes('memo')),
      debit: h.findIndex(x => x.includes('debit') || x.includes('withdrawal')),
      credit: h.findIndex(x => x.includes('credit') || x.includes('deposit')),
      balance: h.findIndex(x => x.includes('balance')),
    };
  }

  return null;
}

function parseAmount(value: string): number {
  return parseInt(value.replace(/[,，"'\s]/g, '').replace(/[^0-9-]/g, '') || '0', 10);
}

export function parseCsv(csvText: string): Transaction[] {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',');
  const cols = detectFormat(headers);

  if (!cols) {
    // フォールバック: 最初の列=日付, 2番目=説明, 3番目=出金, 4番目=入金, 5番目=残高
    const fallback: CsvColumn = { date: 0, description: 1, debit: 2, credit: 3, balance: 4 };
    return parseRows(lines.slice(1), fallback);
  }

  return parseRows(lines.slice(1), cols);
}

function parseRows(rows: string[], cols: CsvColumn): Transaction[] {
  const transactions: Transaction[] = [];

  for (let i = 0; i < rows.length; i++) {
    const cells = rows[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
    if (cells.length < 3) continue;

    const date = cells[cols.date] ?? '';
    const description = cells[cols.description] ?? '';
    const debit = cols.debit >= 0 ? parseAmount(cells[cols.debit] ?? '') : 0;
    const credit = cols.credit >= 0 ? parseAmount(cells[cols.credit] ?? '') : 0;
    const balance = cols.balance >= 0 ? parseAmount(cells[cols.balance] ?? '') : 0;

    if (!date || (!debit && !credit)) continue;

    // 日付を YYYY-MM-DD 形式に正規化
    const normalizedDate = normalizeDate(date);

    transactions.push({
      transactionDate: normalizedDate,
      valueDate: normalizedDate,
      transactionType: debit > 0 ? '2' : '1',
      amount: String(debit > 0 ? debit : credit),
      remarks: description,
      balance: String(balance),
      itemKey: `csv-${i}-${normalizedDate}`,
    });
  }

  return transactions.sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
}

function normalizeDate(date: string): string {
  // YYYY/MM/DD → YYYY-MM-DD
  const slashFormat = date.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (slashFormat) {
    return `${slashFormat[1]}-${slashFormat[2].padStart(2, '0')}-${slashFormat[3].padStart(2, '0')}`;
  }
  // YYYYMMDD → YYYY-MM-DD
  const compact = date.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compact) {
    return `${compact[1]}-${compact[2]}-${compact[3]}`;
  }
  return date;
}
