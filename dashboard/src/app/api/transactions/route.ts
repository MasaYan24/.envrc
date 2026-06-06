import { NextRequest, NextResponse } from 'next/server';
import { loadTransactions, upsertTransactions } from '@/lib/supabaseClient';
import { Transaction } from '@/lib/types';

export async function GET() {
  try {
    const txs = await loadTransactions();
    return NextResponse.json({ transactions: txs });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { transactions }: { transactions: Transaction[] } = await request.json();
    await upsertTransactions(transactions);
    return NextResponse.json({ ok: true, count: transactions.length });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
