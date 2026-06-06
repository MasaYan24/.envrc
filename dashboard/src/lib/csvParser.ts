import { Transaction } from './types';
import { createHash } from 'crypto';

interface CsvColumn {
  date: number;
  description: number;
  debit: number;
  credit: number;
  balance: number;
}

// 銀行CSVフォーマット検出
function detectBankFormat(headers: string[]): CsvColumn | null {
  const h = headers.map(s => s.trim().replace(/"/g, '').toLowerCase());
  if (h.some(s => s.includes('取引日') || s.includes('摘要') || s.includes('出金') || s.includes('入金'))) {
    return {
      date: h.findIndex(s => s.includes('取引日') || s.includes('日付') || s.includes('年月日')),
      description: h.findIndex(s => s.includes('摘要') || s.includes('内容') || s.includes('店名') || s.includes('備考')),
      debit: h.findIndex(s => s.includes('出金') || s.includes('支払') || s.includes('引出')),
      credit: h.findIndex(s => s.includes('入金') || s.includes('受取') || s.includes('預入')),
      balance: h.findIndex(s => s.includes('残高')),
    };
  }
  if (h.some(s => s.includes('date') || s.includes('debit') || s.includes('credit'))) {
    return {
      date: h.findIndex(s => s.includes('date')),
      description: h.findIndex(s => s.includes('description') || s.includes('memo') || s.includes('remark')),
      debit: h.findIndex(s => s.includes('debit') || s.includes('withdrawal')),
      credit: h.findIndex(s => s.includes('credit') || s.includes('deposit')),
      balance: h.findIndex(s => s.includes('balance')),
    };
  }
  return null;
}

interface CreditCardColumn {
  date: number;
  description: number;
  amount: number;
}

// クレジットカードCSVフォーマット検出
function detectCreditCardFormat(headers: string[]): CreditCardColumn | null {
  const h = headers.map(s => s.trim().replace(/"/g, '').toLowerCase());
  // 共通キーワードで判定
  const hasCardKeywords =
    h.some(s => s.includes('利用') || s.includes('ご利用') || s.includes('カード')) &&
    h.some(s => s.includes('金額') || s.includes('円'));

  if (!hasCardKeywords) return null;

  return {
    date: h.findIndex(s => s.includes('利用日') || s.includes('日付') || s.includes('取引日') || s.includes('年月日')),
    description: h.findIndex(s => s.includes('店名') || s.includes('加盟店') || s.includes('利用先') || s.includes('摘要') || s.includes('商品')),
    amount: h.findIndex(s => (s.includes('利用金額') || s.includes('ご利用金額') || s.includes('金額')) && !s.includes('支払')),
  };
}

function parseAmount(value: string): number {
  return parseInt(value.replace(/[,，"'\s\-－]/g, '').replace(/[^0-9]/g, '') || '0', 10);
}

function normalizeDate(date: string): string {
  const slash = date.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (slash) return `${slash[1]}-${slash[2].padStart(2, '0')}-${slash[3].padStart(2, '0')}`;
  const compact = date.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compact) return `${compact[1]}-${compact[2]}-${compact[3]}`;
  // 和暦: R05.01.15 や 令和05年01月15日
  const reiwa = date.match(/[Rr令和](\d{1,2})[年\.](\d{1,2})[月\.](\d{1,2})/);
  if (reiwa) {
    const year = 2018 + parseInt(reiwa[1]);
    return `${year}-${reiwa[2].padStart(2, '0')}-${reiwa[3].padStart(2, '0')}`;
  }
  return date;
}

function makeItemKey(date: string, amount: number, remarks: string): string {
  const raw = `${date}:${amount}:${remarks.trim()}`;
  return createHash('md5').update(raw).digest('hex');
}

export interface ParseResult {
  transactions: Transaction[];
  duplicateCount: number;
  sourceType: 'bank' | 'credit_card';
}

export function parseCsv(csvText: string, existing: Transaction[] = [], bankName?: string): ParseResult {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return { transactions: [], duplicateCount: 0, sourceType: 'bank' };

  const headers = lines[0].split(',');
  const existingKeys = new Set(existing.map(t => t.itemKey));

  // クレジットカード判定を先に試みる
  const ccCols = detectCreditCardFormat(headers);
  if (ccCols && ccCols.date >= 0 && ccCols.description >= 0 && ccCols.amount >= 0) {
    return parseCreditCardRows(lines.slice(1), ccCols, existingKeys, bankName);
  }

  // 銀行フォーマット
  const bankCols = detectBankFormat(headers);
  const cols = bankCols ?? { date: 0, description: 1, debit: 2, credit: 3, balance: 4 };
  return parseBankRows(lines.slice(1), cols, existingKeys, bankName);
}

function parseBankRows(rows: string[], cols: CsvColumn, existingKeys: Set<string>, bankName?: string): ParseResult {
  const transactions: Transaction[] = [];
  let duplicateCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const cells = rows[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
    if (cells.length < 3) continue;

    const date = normalizeDate(cells[cols.date] ?? '');
    const description = cells[cols.description] ?? '';
    const debit = cols.debit >= 0 ? parseAmount(cells[cols.debit] ?? '') : 0;
    const credit = cols.credit >= 0 ? parseAmount(cells[cols.credit] ?? '') : 0;
    const balance = cols.balance >= 0 ? parseAmount(cells[cols.balance] ?? '') : 0;

    if (!date || (!debit && !credit)) continue;

    const amount = debit > 0 ? debit : credit;
    const itemKey = makeItemKey(date, amount, description);

    if (existingKeys.has(itemKey)) { duplicateCount++; continue; }
    existingKeys.add(itemKey);

    transactions.push({
      transactionDate: date,
      valueDate: date,
      transactionType: debit > 0 ? '2' : '1',
      amount: String(amount),
      remarks: description,
      balance: String(balance),
      itemKey,
      sourceType: 'bank',
      bankName,
    });
  }

  return { transactions, duplicateCount, sourceType: 'bank' };
}

function parseCreditCardRows(rows: string[], cols: CreditCardColumn, existingKeys: Set<string>, bankName?: string): ParseResult {
  const transactions: Transaction[] = [];
  let duplicateCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const cells = rows[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
    if (cells.length < 3) continue;

    const date = normalizeDate(cells[cols.date] ?? '');
    const description = cells[cols.description] ?? '';
    const amount = parseAmount(cells[cols.amount] ?? '');

    if (!date || !amount) continue;

    const itemKey = makeItemKey(date, amount, description);

    if (existingKeys.has(itemKey)) { duplicateCount++; continue; }
    existingKeys.add(itemKey);

    transactions.push({
      transactionDate: date,
      valueDate: date,
      transactionType: '2', // クレカは全て出金
      amount: String(amount),
      remarks: description,
      balance: '0',
      itemKey,
      sourceType: 'credit_card',
      bankName,
    });
  }

  return { transactions, duplicateCount, sourceType: 'credit_card' };
}
