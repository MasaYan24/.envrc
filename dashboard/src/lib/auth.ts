import { createHmac, timingSafeEqual } from 'crypto';

const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30日

export function createSessionToken(): string {
  const secret = process.env.APP_JWT_SECRET!;
  const payload = JSON.stringify({ at: Date.now() });
  const sig = createHmac('sha256', secret).update(payload).digest('hex');
  return Buffer.from(JSON.stringify({ payload, sig })).toString('base64url');
}

export function verifySessionToken(token: string): boolean {
  try {
    const secret = process.env.APP_JWT_SECRET!;
    const { payload, sig } = JSON.parse(Buffer.from(token, 'base64url').toString());
    const expected = createHmac('sha256', secret).update(payload).digest('hex');
    const sigBuf = Buffer.from(sig, 'hex');
    const expBuf = Buffer.from(expected, 'hex');
    if (sigBuf.length !== expBuf.length) return false;
    if (!timingSafeEqual(sigBuf, expBuf)) return false;
    const { at } = JSON.parse(payload);
    return Date.now() - at < SESSION_DURATION_MS;
  } catch {
    return false;
  }
}

export const SESSION_COOKIE = 'bank_session';
