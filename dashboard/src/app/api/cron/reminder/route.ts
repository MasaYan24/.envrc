import { NextRequest, NextResponse } from 'next/server';
import { getLineUsers, loadTransactions } from '@/lib/supabaseClient';
import { sendReminderToUser, sendMonthlySummary } from '@/lib/line';
import { categorize } from '@/lib/categories';

// Vercel Cron から毎月1日 9:00 JST に呼ばれる
export async function GET(request: NextRequest) {
  // Vercel Cron の認証ヘッダーを確認
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://your-app.vercel.app';

  try {
    const [users, allTxs] = await Promise.all([getLineUsers(), loadTransactions()]);

    if (users.length === 0) {
      return NextResponse.json({ ok: true, message: 'LINE ユーザーが登録されていません' });
    }

    // 先月のサマリーを計算
    const now = new Date();
    const lastMonthYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    const lastMonthNum = now.getMonth() === 0 ? 12 : now.getMonth();
    const lastMonthPrefix = `${lastMonthYear}-${String(lastMonthNum).padStart(2, '0')}`;

    const lastMonthTxs = allTxs.filter(t => t.transactionDate.startsWith(lastMonthPrefix));
    const income = lastMonthTxs.filter(t => t.transactionType === '1').reduce((s, t) => s + parseInt(t.amount), 0);
    const expense = lastMonthTxs.filter(t => t.transactionType === '2').reduce((s, t) => s + parseInt(t.amount), 0);

    const catMap = new Map<string, number>();
    for (const t of lastMonthTxs.filter(t => t.transactionType === '2')) {
      const cat = t.category ?? categorize(t.remarks);
      catMap.set(cat, (catMap.get(cat) ?? 0) + parseInt(t.amount));
    }
    const topCategories = Array.from(catMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, amount]) => ({ name, amount }));

    const monthStr = `${lastMonthYear}年${lastMonthNum}月`;

    // 全ユーザーに送信
    const results = await Promise.allSettled(users.map(async user => {
      await sendReminderToUser(user.lineUserId, appUrl);
      if (lastMonthTxs.length > 0) {
        await sendMonthlySummary(user.lineUserId, { month: monthStr, income, expense, topCategories });
      }
    }));

    const errors = results.filter(r => r.status === 'rejected').map(r => (r as PromiseRejectedResult).reason);
    return NextResponse.json({ ok: true, sent: users.length, errors: errors.map(String) });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
