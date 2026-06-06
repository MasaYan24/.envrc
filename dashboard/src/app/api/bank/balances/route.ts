import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const token = request.headers.get('x-sunabar-token');
  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get('accountId');

  if (!token) {
    return NextResponse.json({ error: 'トークンが必要です' }, { status: 401 });
  }

  const params = new URLSearchParams();
  if (accountId) params.set('accountId', accountId);

  const response = await fetch(
    `https://api.sunabar.gmo-aozora.com/personal/v1/accounts/balances?${params}`,
    {
      headers: {
        'x-access-token': token,
        'accept': 'application/json;charset=UTF-8',
      },
    }
  );

  const data = await response.json();
  return NextResponse.json(data, { status: response.status });
}
