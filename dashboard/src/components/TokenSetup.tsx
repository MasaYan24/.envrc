'use client';

import { useState } from 'react';

interface Props {
  onSave: (token: string) => void;
}

export default function TokenSetup({ onSave }: Props) {
  const [token, setToken] = useState('');

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 max-w-md w-full">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900 mb-2">銀行ダッシュボード</h1>
          <p className="text-sm text-gray-500">
            sunabar（GMOあおぞらネット銀行 API実験場）のアクセストークンを入力してください。
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-xs text-blue-700 space-y-1">
          <p className="font-medium">sunabar のトークン取得方法</p>
          <ol className="list-decimal list-inside space-y-1 text-blue-600">
            <li><a href="https://gmo-aozora.com/baas/sunabar/" target="_blank" rel="noreferrer" className="underline">sunabar ポータル</a>にアクセス・登録</li>
            <li>仮想口座を作成して入金テストデータを追加</li>
            <li>アクセストークンをコピーして下記に貼り付け</li>
          </ol>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">アクセストークン</label>
            <input
              type="password"
              value={token}
              onChange={e => setToken(e.target.value)}
              placeholder="sunabar のアクセストークンを貼り付け"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          <button
            onClick={() => { if (token.trim()) onSave(token.trim()); }}
            disabled={!token.trim()}
            className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors"
          >
            接続する
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2 text-gray-400">または</span>
            </div>
          </div>

          <button
            onClick={() => onSave('__MOCK__')}
            className="w-full border border-gray-200 text-gray-600 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            モックデータで試す
          </button>
        </div>
      </div>
    </div>
  );
}
