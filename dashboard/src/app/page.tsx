'use client';

import { useState, useEffect, useCallback } from 'react';
import { Transaction, Balance } from '@/lib/types';
import { categorize } from '@/lib/categories';
import { generateMockTransactions, mockBalance } from '@/lib/mockData';
import TokenSetup from '@/components/TokenSetup';
import SummaryCards from '@/components/SummaryCards';
import BalanceChart from '@/components/BalanceChart';
import MonthlyExpenseChart from '@/components/MonthlyExpenseChart';
import CategoryPieChart from '@/components/CategoryPieChart';
import TransactionTable from '@/components/TransactionTable';
import CsvImport from '@/components/CsvImport';

const TOKEN_KEY = 'sunabar_token';

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'csv'>('dashboard');

  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY);
    if (saved) setToken(saved);
  }, []);

  const fetchData = useCallback(async (t: string) => {
    setLoading(true);
    setError('');

    if (t === '__MOCK__') {
      const data = generateMockTransactions(3).map(tx => ({
        ...tx,
        category: categorize(tx.remarks),
      }));
      setTransactions(data);
      setBalance(mockBalance);
      setLoading(false);
      return;
    }

    try {
      const headers = { 'x-sunabar-token': t };

      const [accRes, balRes] = await Promise.all([
        fetch('/api/bank/accounts', { headers }),
        fetch('/api/bank/balances', { headers }),
      ]);

      if (!accRes.ok) throw new Error('口座情報の取得に失敗しました');

      const accData = await accRes.json();
      const accountId = accData.accounts?.[0]?.accountId;

      const balData = await balRes.json();
      setBalance(balData.balances?.[0] ?? null);

      const now = new Date();
      const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const dateFrom = threeMonthsAgo.toISOString().split('T')[0];
      const dateTo = now.toISOString().split('T')[0];

      const txParams = new URLSearchParams({ dateFrom, dateTo });
      if (accountId) txParams.set('accountId', accountId);

      const txRes = await fetch(`/api/bank/transactions?${txParams}`, { headers });
      const txData = await txRes.json();

      const txList: Transaction[] = (txData.transactions ?? []).map((tx: Transaction) => ({
        ...tx,
        category: categorize(tx.remarks),
      }));

      setTransactions(txList);
    } catch (e) {
      setError(e instanceof Error ? e.message : '取得エラーが発生しました');
    } finally {
      setLoading(false);
    }
  }, []);

  function handleTokenSave(t: string) {
    localStorage.setItem(TOKEN_KEY, t);
    setToken(t);
    fetchData(t);
  }

  function handleCsvImport(imported: Transaction[]) {
    setTransactions(prev => {
      const keys = new Set(imported.map(t => t.itemKey));
      const existing = prev.filter(t => !keys.has(t.itemKey));
      return [...imported, ...existing].sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
    });
    setActiveTab('dashboard');
  }

  if (!token) {
    return <TokenSetup onSave={handleTokenSave} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <h1 className="text-base font-bold text-gray-900">銀行ダッシュボード</h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchData(token)}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium"
          >
            更新
          </button>
          <button
            onClick={() => {
              localStorage.removeItem(TOKEN_KEY);
              setToken(null);
              setTransactions([]);
              setBalance(null);
            }}
            className="text-xs text-gray-400 hover:text-gray-600"
          >
            ログアウト
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <div className="flex gap-2 border-b border-gray-200">
          {(['dashboard', 'csv'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab === 'dashboard' ? 'ダッシュボード' : 'CSVインポート'}
            </button>
          ))}
        </div>

        {activeTab === 'csv' && <CsvImport onImport={handleCsvImport} />}

        {activeTab === 'dashboard' && (
          <>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-20 text-gray-400 text-sm">
                <p>取引データがありません</p>
                <p className="mt-1 text-xs">CSVインポートまたは sunabar 接続でデータを読み込んでください</p>
              </div>
            ) : (
              <>
                <SummaryCards transactions={transactions} balance={balance} />
                <BalanceChart transactions={transactions} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <MonthlyExpenseChart transactions={transactions} />
                  <CategoryPieChart transactions={transactions} />
                </div>
                <TransactionTable transactions={transactions} />
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
