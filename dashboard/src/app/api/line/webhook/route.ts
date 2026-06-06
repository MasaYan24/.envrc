import { NextRequest, NextResponse } from 'next/server';
import { createHmac } from 'crypto';
import { upsertLineUser } from '@/lib/supabaseClient';

// LINE Webhook: ユーザーがボットを友達追加した時にuser IDを記録する
export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('x-line-signature') ?? '';

  // 署名検証
  const secret = process.env.LINE_CHANNEL_SECRET;
  if (!secret) return NextResponse.json({ error: 'not configured' }, { status: 500 });

  const expected = createHmac('sha256', secret).update(body).digest('base64');
  if (signature !== expected) {
    return NextResponse.json({ error: 'invalid signature' }, { status: 403 });
  }

  const payload = JSON.parse(body);
  for (const event of payload.events ?? []) {
    if (event.type === 'follow' || event.type === 'message') {
      const userId = event.source?.userId;
      const displayName = event.source?.userId ?? '不明';
      if (userId) {
        await upsertLineUser(userId, displayName);
      }
    }
  }

  return NextResponse.json({ ok: true });
}
