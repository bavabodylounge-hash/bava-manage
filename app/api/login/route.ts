import { NextRequest, NextResponse } from 'next/server';
import { createToken, roleForKey, SESSION_COOKIE, SESSION_DAYS, sessionReady } from '@/lib/session';

export async function POST(req: NextRequest) {
  if (!sessionReady()) return NextResponse.json({ error: '서버 설정이 빠져 있어요. 관리자에게 알려 주세요.' }, { status: 503 });
  const body = await req.json().catch(() => null) as { key?: unknown } | null;
  const role = typeof body?.key === 'string' ? roleForKey(body.key.slice(0, 200)) : null;
  if (!role) return NextResponse.json({ error: '이 링크는 더 이상 쓸 수 없어요. 새 링크를 받아 주세요.' }, { status: 401 });

  const res = NextResponse.json({ role });
  res.cookies.set(SESSION_COOKIE, createToken(role), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SESSION_DAYS * 86400,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
