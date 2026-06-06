const PUSH_URL = 'https://api.line.me/v2/bot/message/push';

interface TextMessage { type: 'text'; text: string }

async function pushMessage(to: string, messages: TextMessage[]): Promise<void> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) throw new Error('LINE_CHANNEL_ACCESS_TOKEN が設定されていません');

  const res = await fetch(PUSH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ to, messages }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`LINE API エラー: ${res.status} ${body}`);
  }
}

export async function sendReminderToUser(lineUserId: string, appUrl: string): Promise<void> {
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const monthStr = `${lastMonth.getFullYear()}年${lastMonth.getMonth() + 1}月`;

  const text = [
    `📊 家計ダッシュボード【月次リマインド】`,
    ``,
    `${monthStr}の銀行・クレカのCSVデータをアップロードしてください。`,
    ``,
    `📁 アップロード手順`,
    `① 各行のネットバンキングにログイン`,
    `② 入出金明細 → CSV ダウンロード`,
    `③ アプリにドロップ`,
    ``,
    `💳 対象口座`,
    `・銀行：みずほ / 三菱UFJ / 三井住友 / 住信SBI`,
    `・クレカ：楽天カード / 三井住友カード / その他`,
    ``,
    `🔗 ${appUrl}`,
  ].join('\n');

  await pushMessage(lineUserId, [{ type: 'text', text }]);
}

export async function sendMonthlySummary(lineUserId: string, summary: {
  month: string;
  income: number;
  expense: number;
  topCategories: { name: string; amount: number }[];
}): Promise<void> {
  const topText = summary.topCategories
    .slice(0, 3)
    .map((c, i) => `${['1️⃣', '2️⃣', '3️⃣'][i]} ${c.name}：¥${c.amount.toLocaleString('ja-JP')}`)
    .join('\n');

  const net = summary.income - summary.expense;
  const netStr = net >= 0 ? `+¥${net.toLocaleString('ja-JP')}` : `-¥${Math.abs(net).toLocaleString('ja-JP')}`;

  const text = [
    `📊 ${summary.month} 家計サマリー`,
    ``,
    `💰 収入：¥${summary.income.toLocaleString('ja-JP')}`,
    `💸 支出：¥${summary.expense.toLocaleString('ja-JP')}`,
    `📈 収支：${netStr}`,
    ``,
    `🏆 支出ランキング`,
    topText,
  ].join('\n');

  await pushMessage(lineUserId, [{ type: 'text', text }]);
}
