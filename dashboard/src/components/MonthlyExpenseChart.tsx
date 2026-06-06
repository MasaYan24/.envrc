'use client';

import { Transaction, MonthlyData } from '@/lib/types';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

interface Props {
  transactions: Transaction[];
}

function fmt(v: number): string {
  return `¥${(v / 10000).toFixed(0)}万`;
}

export default function MonthlyExpenseChart({ transactions }: Props) {
  const map = new Map<string, MonthlyData>();

  for (const t of transactions) {
    const month = t.transactionDate.slice(0, 7);
    if (!map.has(month)) {
      map.set(month, { month, income: 0, expense: 0 });
    }
    const entry = map.get(month)!;
    const amount = parseInt(t.amount);
    if (t.transactionType === '1') {
      entry.income += amount;
    } else {
      entry.expense += amount;
    }
  }

  const data = Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h2 className="text-sm font-semibold text-gray-700 mb-4">月別収支</h2>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
          <XAxis dataKey="month" tick={{ fontSize: 11 }} />
          <YAxis tickFormatter={fmt} tick={{ fontSize: 11 }} width={60} />
          <Tooltip formatter={(v) => `¥${Number(v).toLocaleString('ja-JP')}`} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="income" name="収入" fill="#4ADE80" radius={[4, 4, 0, 0]} />
          <Bar dataKey="expense" name="支出" fill="#F87171" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
