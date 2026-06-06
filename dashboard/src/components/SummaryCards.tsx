'use client';

import { Transaction, Balance } from '@/lib/types';

interface Props {
  transactions: Transaction[];
  balance: Balance | null;
}

function fmt(n: number): string {
  return `¥${n.toLocaleString('ja-JP')}`;
}

export default function SummaryCards({ transactions, balance }: Props) {
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const monthly = transactions.filter(t => t.transactionDate.startsWith(thisMonth));
  const income = monthly.filter(t => t.transactionType === '1').reduce((s, t) => s + parseInt(t.amount), 0);
  const expense = monthly.filter(t => t.transactionType === '2').reduce((s, t) => s + parseInt(t.amount), 0);
  const net = income - expense;
  const currentBalance = balance ? parseInt(balance.balance) : 0;

  const cards = [
    { label: '現在残高', value: fmt(currentBalance), color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' },
    { label: '今月の収入', value: fmt(income), color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' },
    { label: '今月の支出', value: fmt(expense), color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-200' },
    { label: '今月の収支', value: fmt(net), color: net >= 0 ? 'text-green-600' : 'text-red-500', bg: net >= 0 ? 'bg-green-50' : 'bg-red-50', border: net >= 0 ? 'border-green-200' : 'border-red-200' },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(card => (
        <div key={card.label} className={`rounded-xl border p-4 ${card.bg} ${card.border}`}>
          <p className="text-xs text-gray-500 mb-1">{card.label}</p>
          <p className={`text-xl font-bold ${card.color}`}>{card.value}</p>
        </div>
      ))}
    </div>
  );
}
