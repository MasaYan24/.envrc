import { createClient } from '@supabase/supabase-js';
import { Transaction } from './types';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = !!(url && key);

export const supabase = isSupabaseConfigured
  ? createClient(url!, key!)
  : null;

export async function loadTransactions(): Promise<Transaction[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .order('transaction_date', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(rowToTransaction);
}

export async function upsertTransactions(txs: Transaction[]): Promise<void> {
  if (!supabase || txs.length === 0) return;
  const rows = txs.map(transactionToRow);
  const { error } = await supabase.from('transactions').upsert(rows, { onConflict: 'item_key' });
  if (error) throw new Error(error.message);
}

export async function getLineUsers(): Promise<{ lineUserId: string; displayName: string }[]> {
  if (!supabase) return [];
  const { data } = await supabase.from('line_users').select('line_user_id, display_name');
  return (data ?? []).map(r => ({ lineUserId: r.line_user_id, displayName: r.display_name }));
}

export async function upsertLineUser(lineUserId: string, displayName: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('line_users').upsert({ line_user_id: lineUserId, display_name: displayName }, { onConflict: 'line_user_id' });
}

function rowToTransaction(row: Record<string, unknown>): Transaction {
  return {
    transactionDate: String(row.transaction_date),
    valueDate: String(row.transaction_date),
    transactionType: String(row.transaction_type),
    amount: String(row.amount),
    remarks: String(row.remarks ?? ''),
    balance: String(row.balance ?? 0),
    itemKey: String(row.item_key),
    category: row.category ? String(row.category) : undefined,
    sourceType: (row.source_type as 'bank' | 'credit_card') ?? 'bank',
    bankName: row.bank_name ? String(row.bank_name) : undefined,
  };
}

function transactionToRow(t: Transaction): Record<string, unknown> {
  return {
    transaction_date: t.transactionDate,
    transaction_type: t.transactionType,
    amount: parseInt(t.amount),
    remarks: t.remarks,
    balance: parseInt(t.balance) || 0,
    item_key: t.itemKey,
    category: t.category ?? null,
    source_type: t.sourceType ?? 'bank',
    bank_name: t.bankName ?? null,
  };
}
