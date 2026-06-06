export interface Account {
  accountId: string;
  accountTypeCode: string;
  accountTypeName: string;
}

export interface Balance {
  accountId: string;
  accountTypeCode: string;
  accountTypeName: string;
  balance: string;
  withdrawableAmount: string;
  baseDate: string;
  baseTime: string;
  previousDayBalance: string;
  previousMonthBalance: string;
  currencyCode: string;
  currencyName: string;
}

export interface Transaction {
  transactionDate: string;
  valueDate: string;
  transactionType: string; // "1" = 入金, "2" = 出金
  amount: string;
  remarks: string;
  balance: string;
  itemKey: string;
  category?: string;
  sourceType?: 'bank' | 'credit_card';
  bankName?: string;
}

export interface MonthlyData {
  month: string;
  income: number;
  expense: number;
}

export interface CategoryData {
  name: string;
  value: number;
  color: string;
}
