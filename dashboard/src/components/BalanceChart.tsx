'use client';

import { Transaction } from '@/lib/types';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

interface Props {
  transactions: Transaction[];
}

function fmt(v: number): string {
  return `¥${(v / 10000).toFixed(0)}万`;
}

export default function BalanceChart({ transactions }: Props) {
  const sorted = [...transactions].sort((a, b) => a.transactionDate.localeCompare(b.transactionDate));

  const data = sorted.map(t => ({
    date: t.transactionDate.slice(5),
    balance: parseInt(t.balance),
  }));

  // データ量が多い場合は間引く
  const step = Math.max(1, Math.floor(data.length / 30));
  const sampled = data.filter((_, i) => i % step === 0 || i === data.length - 1);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h2 className="text-sm font-semibold text-gray-700 mb-4">残高推移</h2>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={sampled} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
          <YAxis tickFormatter={fmt} tick={{ fontSize: 11 }} width={60} />
          <Tooltip formatter={(v) => [`¥${Number(v).toLocaleString('ja-JP')}`, '残高']} />
          <Line type="monotone" dataKey="balance" stroke="#3B82F6" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
