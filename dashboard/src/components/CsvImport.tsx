'use client';

import { useRef, useState } from 'react';
import { Transaction } from '@/lib/types';
import { parseCsv } from '@/lib/csvParser';
import { categorize } from '@/lib/categories';

interface Props {
  existing: Transaction[];
  onImport: (transactions: Transaction[]) => void;
}

interface FileResult {
  name: string;
  added: number;
  duplicates: number;
  sourceType: 'bank' | 'credit_card';
  error?: string;
}

const BANK_NAMES = [
  { value: 'みずほ銀行', label: 'みずほ銀行' },
  { value: '三菱UFJ銀行', label: '三菱UFJ銀行' },
  { value: '三井住友銀行', label: '三井住友銀行' },
  { value: '住信SBIネット銀行', label: '住信SBIネット銀行' },
  { value: 'auじぶん銀行', label: 'auじぶん銀行' },
  { value: '楽天銀行', label: '楽天銀行' },
  { value: '楽天カード', label: '楽天カード' },
  { value: '三井住友カード', label: '三井住友カード（クレカ）' },
  { value: 'JCBカード', label: 'JCBカード' },
  { value: 'イオンカード', label: 'イオンカード' },
  { value: 'その他', label: 'その他' },
];

export default function CsvImport({ existing, onImport }: Props) {
  const [dragging, setDragging] = useState(false);
  const [bankName, setBankName] = useState('みずほ銀行');
  const [results, setResults] = useState<FileResult[]>([]);
  const [processing, setProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function processFiles(files: File[]) {
    setProcessing(true);
    setResults([]);
    const allNew: Transaction[] = [];
    const fileResults: FileResult[] = [];
    let currentExisting = [...existing];

    for (const file of files) {
      try {
        const text = await readFile(file);
        const { transactions, duplicateCount, sourceType } = parseCsv(text, currentExisting, bankName);
        const categorized = transactions.map(t => ({ ...t, category: categorize(t.remarks) }));
        allNew.push(...categorized);
        currentExisting = [...currentExisting, ...categorized];
        fileResults.push({ name: file.name, added: transactions.length, duplicates: duplicateCount, sourceType });
      } catch (e) {
        fileResults.push({ name: file.name, added: 0, duplicates: 0, sourceType: 'bank', error: String(e) });
      }
    }

    setResults(fileResults);
    setProcessing(false);
    if (allNew.length > 0) onImport(allNew);
  }

  function readFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => resolve(e.target?.result as string);
      reader.onerror = reject;
      // 文字コードの自動判定（日本語CSVはShift-JISが多い）
      reader.readAsText(file, 'UTF-8');
    });
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    processFiles(Array.from(e.dataTransfer.files).filter(f => f.name.endsWith('.csv')));
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-gray-700 mb-1">CSVインポート</h2>
        <p className="text-xs text-gray-500">
          各行・クレカのCSVを複数まとめてドロップできます。重複は自動スキップされます。
        </p>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-xs text-gray-600 whitespace-nowrap">金融機関</label>
        <select
          value={bankName}
          onChange={e => setBankName(e.target.value)}
          className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-300"
        >
          {BANK_NAMES.map(b => (
            <option key={b.value} value={b.value}>{b.label}</option>
          ))}
        </select>
      </div>

      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          dragging ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-blue-300'
        }`}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <svg className="mx-auto mb-2 text-gray-400 w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
        </svg>
        <p className="text-sm text-gray-500 font-medium">CSVをここにドロップ</p>
        <p className="text-xs text-gray-400 mt-1">複数ファイル同時対応 · 銀行・クレカ自動判定</p>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          multiple
          className="hidden"
          onChange={e => {
            if (e.target.files) processFiles(Array.from(e.target.files));
          }}
        />
      </div>

      {processing && (
        <div className="flex items-center gap-2 text-xs text-blue-600">
          <div className="animate-spin rounded-full h-3 w-3 border-b border-blue-600" />
          処理中...
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-2">
          {results.map((r, i) => (
            <div key={i} className={`text-xs rounded-lg px-3 py-2 flex items-center justify-between ${
              r.error ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'
            }`}>
              <div className="flex items-center gap-2">
                <span className="font-medium truncate max-w-[200px]">{r.name}</span>
                <span className={`px-1.5 py-0.5 rounded text-white text-[10px] ${r.sourceType === 'credit_card' ? 'bg-purple-500' : 'bg-blue-500'}`}>
                  {r.sourceType === 'credit_card' ? 'クレカ' : '銀行'}
                </span>
              </div>
              {r.error ? (
                <span>{r.error}</span>
              ) : (
                <span>{r.added}件追加 {r.duplicates > 0 && `/ ${r.duplicates}件スキップ`}</span>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-500 space-y-1">
        <p className="font-medium text-gray-600">各銀行のCSVダウンロード場所</p>
        <ul className="space-y-0.5">
          <li>みずほ：みずほダイレクト → 入出金明細 → CSV出力</li>
          <li>三菱UFJ：三菱UFJダイレクト → 入出金明細 → ダウンロード</li>
          <li>三井住友：SMBCダイレクト/Olive → 明細照会 → CSV</li>
          <li>住信SBI：ログイン → 口座管理 → 入出金明細 → CSV</li>
          <li>楽天カード：カード明細 → 明細ダウンロード → CSV</li>
        </ul>
      </div>
    </div>
  );
}
