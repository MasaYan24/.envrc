'use client';

import { useRef, useState } from 'react';
import { Transaction } from '@/lib/types';
import { parseCsv } from '@/lib/csvParser';
import { categorize } from '@/lib/categories';

interface Props {
  onImport: (transactions: Transaction[]) => void;
}

export default function CsvImport({ onImport }: Props) {
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFile(file: File) {
    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      setMessage('CSVファイルを選択してください');
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      const text = e.target?.result as string;
      const transactions = parseCsv(text).map(t => ({
        ...t,
        category: categorize(t.remarks),
      }));
      if (transactions.length === 0) {
        setMessage('取引データが見つかりませんでした。ヘッダー行と列形式を確認してください。');
        return;
      }
      onImport(transactions);
      setMessage(`${transactions.length}件のデータをインポートしました`);
    };
    reader.readAsText(file, 'UTF-8');
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h2 className="text-sm font-semibold text-gray-700 mb-1">CSVインポート</h2>
      <p className="text-xs text-gray-500 mb-3">
        各行のネットバンキングからダウンロードしたCSVファイルをインポートできます。<br />
        対応フォーマット：みずほ・三菱UFJ・三井住友・住信SBI・汎用CSV
      </p>

      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
          dragging ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-blue-300'
        }`}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) handleFile(file);
        }}
        onClick={() => inputRef.current?.click()}
      >
        <svg className="mx-auto mb-2 text-gray-400 w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p className="text-xs text-gray-500">CSVファイルをドロップ、またはクリックして選択</p>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={e => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
      </div>

      {message && (
        <p className={`mt-2 text-xs ${message.includes('インポート') ? 'text-green-600' : 'text-red-500'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
