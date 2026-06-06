'use client';

import { Transaction } from '@/lib/types';
import { CATEGORY_COLORS } from '@/lib/categories';
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

interface Props {
  transactions: Transaction[];
}

export default function CategoryPieChart({ transactions }: Props) {
  const expenses = transactions.filter(t => t.transactionType === '2');

  const map = new Map<string, number>();
  for (const t of expenses) {
    const cat = t.category ?? 'その他';
    map.set(cat, (map.get(cat) ?? 0) + parseInt(t.amount));
  }

  const data = Array.from(map.entries())
    .map(([name, value]) => ({ name, value, color: CATEGORY_COLORS[name] ?? '#BDC3C7' }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h2 className="text-sm font-semibold text-gray-700 mb-4">カテゴリ別支出</h2>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={90}
            paddingAngle={2}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip formatter={(v) => `¥${Number(v).toLocaleString('ja-JP')}`} />
          <Legend
            iconType="circle"
            iconSize={10}
            wrapperStyle={{ fontSize: 11 }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
