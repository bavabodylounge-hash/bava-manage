import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { createToken, loginReady, roleForPassword, SESSION_COOKIE, SESSION_DAYS } from '@/lib/session';

const LIMIT = 8;
const WINDOW = 10 * 60 * 1000;

/** 10분에 8번까지만 시도할 수 있다. 시도 횟수를 먼저 올려 동시 시도도 막는다. */
async function tooMany(id: string): Promise<boolean> {
  const db = getAdminDb();
  const ref = db.collection('bava_login_attempts').doc(id);
  return db.runTransaction(async tx => {
    const old = (await tx.get(ref)).data() as { n: number; until: number } | undefined;
    const live = old && old.until > Date.now() ? old : { n: 0, until: Date.now() + WINDOW };
    if (live.n >= LIMIT) return true;
    tx.set(ref, { n: live.n + 1, until: live.until });
    return false;
  });
}

export async function POST(req: NextRequest) {
  if (!loginReady()) {
    return NextResponse.json({ error: '아직 비밀번호가 설정되지 않았어요. Vercel에 STAFF_PASSWORD와 OWNER_PASSWORD를 넣어 주세요.' }, { status: 503 });
  }
  const body = await req.json().catch(() => null) as { password?: unknown } | null;
  const password = typeof body?.password === 'string' ? body.password.slice(0, 200) : '';
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  const id = createHash('sha256').update(ip).digest('hex').slice(0, 32);

  try {
    if (await tooMany(id)) {
      return NextResponse.json({ error: '여러 번 틀렸어요. 10분 뒤에 다시 해 주세요.' }, { status: 429 });
    }
  } catch (e) {
    console.error('[login]', e);
    return NextResponse.json({ error: '지금은 로그인할 수 없어요. 잠시 뒤 다시 해 주세요.' }, { status: 503 });
  }

  const role = roleForPassword(password);
  if (!role) return NextResponse.json({ error: '비밀번호가 맞지 않아요.' }, { status: 401 });

  await getAdminDb().collection('bava_login_attempts').doc(id).delete().catch(() => {});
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
