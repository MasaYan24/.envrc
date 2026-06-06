'use client';

import { useState, useEffect, useCallback } from 'react';
import { Transaction, Balance } from '@/lib/types';
import { categorize } from '@/lib/categories';
import { generateMockTransactions, mockBalance } from '@/lib/mockData';
import SummaryCards from '@/components/SummaryCards';
import BalanceChart from '@/components/BalanceChart';
import MonthlyExpenseChart from '@/components/MonthlyExpenseChart';
import CategoryPieChart from '@/components/CategoryPieChart';
import TransactionTable from '@/components/TransactionTable';
import CsvImport from '@/components/CsvImport';

const LS_KEY = 'bank_transactions_v2';
const SUNABAR_TOKEN_KEY = 'sunabar_token';

function saveLocal(txs: Transaction[]) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(txs)); } catch { /* quota exceeded */ }
}

function loadLocal(): Transaction[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) ?? '[]'); } catch { return []; }
}

type Tab = 'dashboard' | 'csv' | 'sunabar';

export default function Home() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [sunabarToken, setSunabarToken] = useState('');
  const [useSupabase, setUseSupabase] = useState(false);

  // 初期ロード
  useEffect(() => {
    async function init() {
      setLoading(true);
      // Supabase が設定されているか確認
      const hasSupabase = !!(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      );
      setUseSupabase(hasSupabase);

      if (hasSupabase) {
        try {
          const res = await fetch('/api/transactions');
          if (res.ok) {
            const { transactions: txs } = await res.json();
            setTransactions(txs);
            setLoading(false);
            return;
          }
        } catch { /* fall through to localStorage */ }
      }

      // localStorage から読み込み
      const local = loadLocal();
      setTransactions(local);
      setLoading(false);
    }
    init();
    setSunabarToken(localStorage.getItem(SUNABAR_TOKEN_KEY) ?? '');
  }, []);

  // Supabase に保存（debounce 不要 - インポート時のみ呼ぶ）
  const syncToSupabase = useCallback(async (txs: Transaction[]) => {
    if (!useSupabase) return;
    setSyncing(true);
    try {
      await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactions: txs }),
      });
    } catch { /* silent */ } finally {
      setSyncing(false);
    }
  }, [useSupabase]);

  function addTransactions(imported: Transaction[]) {
    setTransactions(prev => {
      const keys = new Set(imported.map(t => t.itemKey));
      const merged = [...imported, ...prev.filter(t => !keys.has(t.itemKey))]
        .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
      saveLocal(merged);
      syncToSupabase(imported);
      return merged;
    });
    setActiveTab('dashboard');
  }

  async function loadMockData() {
    const data = generateMockTransactions(3).map(tx => ({ ...tx, category: categorize(tx.remarks) }));
    setTransactions(data);
    setBalance(mockBalance);
    saveLocal(data);
  }

  async function fetchSunabar(token: string) {
    setLoading(true);
    setError('');
    try {
      const headers = { 'x-sunabar-token': token };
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
      const dateFrom = new Date(now.getFullYear(), now.getMonth() - 2, 1).toISOString().split('T')[0];
      const dateTo = now.toISOString().split('T')[0];
      const params = new URLSearchParams({ dateFrom, dateTo });
      if (accountId) params.set('accountId', accountId);

      const txRes = await fetch(`/api/bank/transactions?${params}`, { headers });
      const txData = await txRes.json();
      const txList: Transaction[] = (txData.transactions ?? []).map((t: Transaction) => ({
        ...t, category: categorize(t.remarks), sourceType: 'bank' as const,
      }));
      addTransactions(txList);
    } catch (e) {
      setError(e instanceof Error ? e.message : '取得エラーが発生しました');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'dashboard', label: 'ダッシュボード' },
    { id: 'csv', label: 'CSVインポート' },
    { id: 'sunabar', label: 'sunabar API' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <h1 className="text-base font-bold text-gray-900">家計ダッシュボード</h1>
          {syncing && <span className="text-[10px] text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full">保存中...</span>}
          {useSupabase && !syncing && <span className="text-[10px] text-green-500 bg-green-50 px-2 py-0.5 rounded-full">DB連携中</span>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400">{transactions.length}件</span>
          <button onClick={handleLogout} className="text-xs text-gray-400 hover:text-gray-600">ログアウト</button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>
        )}

        <div className="flex gap-0 border-b border-gray-200">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* CSVインポートタブ */}
        {activeTab === 'csv' && (
          <CsvImport existing={transactions} onImport={addTransactions} />
        )}

        {/* sunabar APIタブ */}
        {activeTab === 'sunabar' && (
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-gray-700 mb-1">sunabar API（GMOあおぞらネット銀行 実験場）</h2>
              <p className="text-xs text-gray-500">アクセストークンを入力して取引データを取得します。</p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
              <p className="font-medium mb-1">アクセストークンの取得方法</p>
              <ol className="list-decimal list-inside space-y-0.5 text-blue-600">
                <li>gmo-aozora.com/baas/sunabar/ で登録</li>
                <li>仮想口座を作成して入金データを追加</li>
                <li>ポータルからアクセストークンをコピー</li>
              </ol>
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                value={sunabarToken}
                onChange={e => setSunabarToken(e.target.value)}
                placeholder="アクセストークン"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <button
                onClick={() => {
                  localStorage.setItem(SUNABAR_TOKEN_KEY, sunabarToken);
                  fetchSunabar(sunabarToken);
                }}
                disabled={!sunabarToken}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-40 hover:bg-blue-700"
              >
                取得
              </button>
            </div>
            <div className="relative flex items-center">
              <div className="flex-1 border-t border-gray-200" />
              <span className="mx-3 text-xs text-gray-400">または</span>
              <div className="flex-1 border-t border-gray-200" />
            </div>
            <button
              onClick={loadMockData}
              className="w-full border border-gray-200 text-gray-600 py-2 rounded-lg text-sm hover:bg-gray-50"
            >
              モックデータで試す
            </button>
          </div>
        )}

        {/* ダッシュボードタブ */}
        {activeTab === 'dashboard' && (
          <>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-20 text-gray-400 text-sm space-y-3">
                <p>取引データがありません</p>
                <div className="flex gap-3 justify-center">
                  <button onClick={() => setActiveTab('csv')} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">
                    CSVをインポート
                  </button>
                  <button onClick={loadMockData} className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm">
                    モックで試す
                  </button>
                </div>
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
