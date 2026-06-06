'use client';

import { useState } from 'react';
import { Transaction } from '@/lib/types';
import { CATEGORY_COLORS } from '@/lib/categories';

interface Props {
  transactions: Transaction[];
}

const PAGE_SIZE = 20;

export default function TransactionTable({ transactions }: Props) {
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [search, setSearch] = useState('');

  const filtered = transactions.filter(t => {
    if (filter === 'income' && t.transactionType !== '1') return false;
    if (filter === 'expense' && t.transactionType !== '2') return false;
    if (search && !t.remarks.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const pageData = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <h2 className="text-sm font-semibold text-gray-700">取引一覧</h2>
        <div className="flex gap-2 flex-wrap">
          {(['all', 'income', 'expense'] as const).map(f => (
            <button
              key={f}
              onClick={() => { setFilter(f); setPage(0); }}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                filter === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {f === 'all' ? 'すべて' : f === 'income' ? '入金' : '出金'}
            </button>
          ))}
          <input
            type="text"
            placeholder="摘要で検索..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(0); }}
            className="px-3 py-1 border border-gray-200 rounded-full text-xs focus:outline-none focus:ring-2 focus:ring-blue-300"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left py-2 px-2 text-xs text-gray-500 font-medium">日付</th>
              <th className="text-left py-2 px-2 text-xs text-gray-500 font-medium">摘要</th>
              <th className="text-left py-2 px-2 text-xs text-gray-500 font-medium">カテゴリ</th>
              <th className="text-right py-2 px-2 text-xs text-gray-500 font-medium">金額</th>
              <th className="text-right py-2 px-2 text-xs text-gray-500 font-medium hidden sm:table-cell">残高</th>
            </tr>
          </thead>
          <tbody>
            {pageData.map(t => {
              const isIncome = t.transactionType === '1';
              const cat = t.category ?? 'その他';
              const color = CATEGORY_COLORS[cat] ?? '#BDC3C7';
              return (
                <tr key={t.itemKey} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="py-2 px-2 text-gray-500 text-xs whitespace-nowrap">{t.transactionDate}</td>
                  <td className="py-2 px-2 text-gray-800 max-w-[180px] truncate">{t.remarks}</td>
                  <td className="py-2 px-2">
                    <span
                      className="px-2 py-0.5 rounded-full text-xs font-medium text-white"
                      style={{ backgroundColor: color }}
                    >
                      {cat}
                    </span>
                  </td>
                  <td className={`py-2 px-2 text-right font-medium tabular-nums ${isIncome ? 'text-green-600' : 'text-red-500'}`}>
                    {isIncome ? '+' : '-'}¥{parseInt(t.amount).toLocaleString('ja-JP')}
                  </td>
                  <td className="py-2 px-2 text-right text-gray-500 tabular-nums hidden sm:table-cell">
                    ¥{parseInt(t.balance).toLocaleString('ja-JP')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
          <span className="text-xs text-gray-500">{filtered.length}件中 {page * PAGE_SIZE + 1}〜{Math.min((page + 1) * PAGE_SIZE, filtered.length)}件</span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-3 py-1 text-xs rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
            >
              前へ
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="px-3 py-1 text-xs rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
            >
              次へ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
